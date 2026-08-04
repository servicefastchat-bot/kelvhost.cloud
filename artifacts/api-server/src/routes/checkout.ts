import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, checkoutSessionsTable, dnsRecordsTable, domainsTable } from "@workspace/db";
import {
  CreateCheckoutBody,
  CreateCheckoutResponse,
  GetCheckoutStatusParams,
  GetCheckoutStatusResponse,
} from "@workspace/api-zod";
import { getWhopClient } from "../lib/whopClient";

const router: IRouter = Router();

function getOrigin(req: { protocol: string; get(name: string): string | undefined }) {
  const forwardedProto = req.get("x-forwarded-proto");
  const forwardedHost = req.get("x-forwarded-host");
  const host = forwardedHost ?? req.get("host");
  return `${forwardedProto ?? req.protocol}://${host}`;
}

router.post("/checkout", async (req, res): Promise<void> => {
  const parsed = CreateCheckoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const domains = parsed.data.domains.map((item) => ({
    domain: item.domain.trim().toLowerCase(),
    years: item.years,
    price: Number(item.price.toFixed(2)),
  }));
  const total = Number(domains.reduce((sum, item) => sum + item.price * item.years, 0).toFixed(2));
  const companyId = process.env.WHOP_COMPANY_ID;
  if (!companyId) {
    res.status(503).json({ error: "Le paiement n'est pas configuré." });
    return;
  }

  const client = await getWhopClient();
  const checkout = await client.checkoutConfigurations.create({
    account_id: companyId,
    mode: "payment",
    currency: "eur",
    plan: {
      account_id: companyId,
      plan_type: "one_time",
      initial_price: total,
      currency: "eur",
      title: "Kelvhost — Enregistrement de domaine",
      description: domains.map((item) => `${item.domain} (${item.years} an${item.years > 1 ? "s" : ""})`).join(", "),
      unlimited_stock: true,
      force_create_new_plan: true,
      metadata: { source: "kelvhost", domains: domains.map((item) => item.domain).join(",") },
    },
    redirect_url: `${getOrigin(req)}/checkout/success`,
    metadata: { source: "kelvhost", domains: JSON.stringify(domains), total: String(total) },
    "Idempotency-Key": `kelvhost-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  });
  const purchaseUrl = checkout.purchase_url;
  if (!purchaseUrl) {
    res.status(502).json({ error: "Whop n'a pas fourni de lien de paiement." });
    return;
  }

  await db.insert(checkoutSessionsTable).values({
    checkoutId: checkout.id,
    domains,
    total: String(total),
  });
  res.status(201).json(CreateCheckoutResponse.parse({ purchaseUrl, checkoutId: checkout.id }));
});

router.get("/checkout/:checkoutId/status", async (req, res): Promise<void> => {
  const params = GetCheckoutStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [session] = await db
    .select()
    .from(checkoutSessionsTable)
    .where(eq(checkoutSessionsTable.checkoutId, params.data.checkoutId));
  if (!session) {
    res.status(404).json({ error: "Session de paiement introuvable." });
    return;
  }

  const client = await getWhopClient();
  const payments = await client.payments.list({
    company_id: process.env.WHOP_COMPANY_ID,
    checkout_configuration_ids: [session.checkoutId],
    first: 10,
  });
  const paymentItems = payments.data ?? [];
  const paid = paymentItems.some((payment) => payment.status === "paid");

  if (paid && session.status !== "paid") {
    const purchasedDomains = session.domains as Array<{ domain: string; years: number; price: number }>;
    for (const item of purchasedDomains) {
      const [existing] = await db
        .select({ id: domainsTable.id })
        .from(domainsTable)
        .where(eq(domainsTable.domain, item.domain));
      if (existing) continue;
      const expires = new Date();
      expires.setFullYear(expires.getFullYear() + item.years);
      const expiresAt = expires.toISOString().slice(0, 10);
      const [domain] = await db
        .insert(domainsTable)
        .values({ domain: item.domain, expiresAt, status: "Actif", whoisPrivacy: true })
        .returning();
      await db.insert(dnsRecordsTable).values({
        domainId: domain.id,
        type: "A",
        name: "@",
        value: "185.212.44.10",
        ttl: 3600,
      });
    }
    await db
      .update(checkoutSessionsTable)
      .set({ status: "paid" })
      .where(eq(checkoutSessionsTable.checkoutId, session.checkoutId));
  }

  const status = paid ? "paid" : session.status;
  res.json(GetCheckoutStatusResponse.parse({
    checkoutId: session.checkoutId,
    status,
    verified: paid,
  }));
});

export default router;