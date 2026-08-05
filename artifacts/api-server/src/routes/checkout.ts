import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db, checkoutSessionsTable, dnsRecordsTable, domainsTable, hostingServicesTable, invoicesTable } from "@workspace/db";
import {
  CreateCheckoutBody,
  CreateCheckoutResponse,
  GetCheckoutStatusParams,
  GetCheckoutStatusResponse,
} from "@workspace/api-zod";
import { getWhopClient } from "../lib/whopClient";
import { extensionPrices } from "./domains";
import { getHostingProducts } from "./hosting";
import { getUserEmail, getUserId, requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

function getOrigin(req: { protocol: string; get(name: string): string | undefined }) {
  const configuredOrigin = process.env.PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (configuredOrigin) return configuredOrigin;
  const forwardedProto = req.get("x-forwarded-proto");
  const forwardedHost = req.get("x-forwarded-host");
  const host = forwardedHost ?? req.get("host");
  return `${forwardedProto ?? req.protocol}://${host}`;
}

router.post("/checkout", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateCheckoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let items: CheckoutItem[];
  try {
    const hostingProducts = await getHostingProducts();
    items = parsed.data.items.map((item) => {
      if (item.kind === "domain") {
        const name = item.name.trim().toLowerCase();
        const extension = name.split(".").pop() ?? "";
        const unitPrice = extensionPrices[extension];
        if (!unitPrice) {
          throw new Error(`Extension de domaine non prise en charge : .${extension}`);
        }
        return {
          kind: item.kind,
          productId: name,
          name,
          price: unitPrice,
          quantity: 1,
          years: item.years ?? 1,
        };
      }

      const product = hostingProducts.find((candidate) => candidate.id === item.productId);
      if (!product) {
        throw new Error("Offre d’hébergement introuvable.");
      }
      const requestedMonths = item.months ?? 1;
      const billingOption = product.billingOptions?.find((option) => option.months === requestedMonths);
      const supportsBillingOptions = Boolean(product.billingOptions?.length);
      if (item.months !== undefined && supportsBillingOptions && !billingOption) {
        throw new Error("Période de facturation invalide pour cette offre.");
      }
      if (item.months !== undefined && !supportsBillingOptions && requestedMonths !== 1) {
        throw new Error("Cette offre est uniquement disponible au mois.");
      }
      const months = billingOption?.months ?? 1;
      const discount = billingOption?.discount ?? 0;
      return {
        kind: item.kind,
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        months,
        discount,
        setupFee: product.setupFee ?? 0,
      };
    });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : "Article de commande invalide." });
    return;
  }
  const total = Number(items.reduce((sum, item) => {
    const periodMultiplier = item.kind === "hosting" ? (item.months ?? 1) : (item.years ?? 1);
    return sum + item.price * item.quantity * periodMultiplier * (1 - (item.discount ?? 0)) + (item.setupFee ?? 0);
  }, 0).toFixed(2));
  if (!Number.isFinite(total) || total < 0) {
    res.status(400).json({ error: "Montant de commande invalide." });
    return;
  }

  const checkoutIdForFreeOrder = `free-${randomUUID()}`;
  if (total === 0) {
    await db.insert(checkoutSessionsTable).values({
      checkoutId: checkoutIdForFreeOrder,
      userId: getUserId(req),
      domains: items,
      total: "0",
      status: "paid",
    });
    await activateHostingItems(items, getUserId(req));
    await createInvoiceForCheckout(req, checkoutIdForFreeOrder, items, total);
    res.status(201).json(CreateCheckoutResponse.parse({
      purchaseUrl: `${getOrigin(req)}/checkout/success?checkout_id=${encodeURIComponent(checkoutIdForFreeOrder)}`,
      checkoutId: checkoutIdForFreeOrder,
    }));
    return;
  }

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
      title: "Kelvhost — Domaine",
      description: items.map((item) => `${item.name} × ${item.quantity}`).join(", "),
      unlimited_stock: true,
      force_create_new_plan: true,
      metadata: { source: "kelvhost", products: items.map((item) => item.productId).join(",") },
    },
    redirect_url: `${getOrigin(req)}/checkout/success`,
    metadata: { source: "kelvhost", items: JSON.stringify(items), total: String(total) },
    "Idempotency-Key": `kelvhost-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  });
  const purchaseUrl = checkout.purchase_url;
  if (!purchaseUrl) {
    res.status(502).json({ error: "Whop n'a pas fourni de lien de paiement." });
    return;
  }

  await db.insert(checkoutSessionsTable).values({
    checkoutId: checkout.id,
    userId: getUserId(req),
    domains: items,
    total: String(total),
  });
  res.status(201).json(CreateCheckoutResponse.parse({ purchaseUrl, checkoutId: checkout.id }));
});

async function createInvoiceForCheckout(
  req: Parameters<typeof getUserEmail>["0"],
  checkoutId: string,
  items: CheckoutItem[],
  total: number,
) {
  const [existing] = await db.select({ id: invoicesTable.id }).from(invoicesTable).where(eq(invoicesTable.checkoutId, checkoutId));
  if (existing) return;
  const email = await getUserEmail(req);
  await db.insert(invoicesTable).values({
    userId: getUserId(req),
    checkoutId,
    invoiceNumber: `KELV-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`,
    customerEmail: email || "client@kelvhost.local",
    items,
    total: total.toFixed(2),
    currency: "EUR",
    status: "Payée",
  });
}

type CheckoutItem = {
  kind: "domain" | "hosting";
  productId: string;
  name: string;
  price: number;
  quantity: number;
  years?: number;
  months?: number;
  discount?: number;
  setupFee?: number;
};

async function activateHostingItems(items: CheckoutItem[], userId: string) {
  const hostingProducts = await getHostingProducts();
  for (const item of items) {
    if (item.kind !== "hosting") continue;
    const [existing] = await db
      .select({ id: hostingServicesTable.id })
      .from(hostingServicesTable)
      .where(and(eq(hostingServicesTable.productId, item.productId), eq(hostingServicesTable.userId, userId)));
    if (existing) continue;
    const product = hostingProducts.find((candidate) => candidate.id === item.productId);
    if (!product) continue;
    await db.insert(hostingServicesTable).values({
      productId: product.id,
      userId,
      name: product.name,
      category: product.category,
      price: String(product.price),
      billing: product.billing,
      specifications: product.specs,
      status: product.price === 0 ? "Actif" : "Activation en cours",
    });
  }
}

router.get("/checkout/:checkoutId/status", requireAuth, async (req, res): Promise<void> => {
  const params = GetCheckoutStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [session] = await db
    .select()
    .from(checkoutSessionsTable)
    .where(and(eq(checkoutSessionsTable.checkoutId, params.data.checkoutId), eq(checkoutSessionsTable.userId, getUserId(req))));
  if (!session) {
    res.status(404).json({ error: "Session de paiement introuvable." });
    return;
  }

  let paid = session.status === "paid";
  if (!paid) {
    const client = await getWhopClient();
    const payments = await client.payments.list({
      company_id: process.env.WHOP_COMPANY_ID,
      checkout_configuration_ids: [session.checkoutId],
      first: 10,
    });
    const paymentItems = payments.data ?? [];
    paid = paymentItems.some((payment) => payment.status === "paid");
  }

  if (paid && session.status !== "paid") {
    const purchasedItems = session.domains as CheckoutItem[];
    for (const item of purchasedItems) {
      if (item.kind === "domain") {
        const [existing] = await db
          .select({ id: domainsTable.id })
          .from(domainsTable)
          .where(eq(domainsTable.domain, item.name));
        if (existing) continue;
        const expires = new Date();
        expires.setFullYear(expires.getFullYear() + (item.years ?? 1));
        const expiresAt = expires.toISOString().slice(0, 10);
        const [domain] = await db
          .insert(domainsTable)
          .values({ userId: getUserId(req), domain: item.name, expiresAt, status: "Actif", whoisPrivacy: true })
          .returning();
        await db.insert(dnsRecordsTable).values({
          domainId: domain.id,
          type: "A",
          name: "@",
          value: "185.212.44.10",
          ttl: 3600,
        });
      } else {
        await activateHostingItems([item], getUserId(req));
      }
    }
    await db
      .update(checkoutSessionsTable)
      .set({ status: "paid" })
      .where(eq(checkoutSessionsTable.checkoutId, session.checkoutId));
    await createInvoiceForCheckout(req, session.checkoutId, purchasedItems, Number(session.total));
  }

  const status = paid ? "paid" : session.status;
  res.json(GetCheckoutStatusResponse.parse({
    checkoutId: session.checkoutId,
    status,
    verified: paid,
  }));
});

export default router;