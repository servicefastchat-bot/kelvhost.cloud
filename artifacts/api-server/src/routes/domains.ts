import { Router, type IRouter } from "express";
import { and, asc, eq } from "drizzle-orm";
import { db, dnsRecordsTable, domainsTable } from "@workspace/db";
import {
  CreateDnsRecordBody,
  CreateDnsRecordParams,
  CreateDnsRecordResponse,
  DeleteDnsRecordParams,
  ListDnsRecordsParams,
  ListDnsRecordsResponse,
  ListDomainsResponse,
  SearchDomainsQueryParams,
  SearchDomainsResponse,
  UpdateDomainWhoisBody,
  UpdateDomainWhoisParams,
  UpdateDomainWhoisResponse,
} from "@workspace/api-zod";
import { getUserId, requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

const extensionPrices: Record<string, number> = {
  com: 9.99,
  fr: 6.99,
  net: 11.99,
  org: 12.49,
  io: 29.99,
  tech: 4.99,
  cloud: 8.99,
};

function cleanDomain(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^(https?:\/\/)?(www\.)?/, "")
    .split("/")[0]
    .replace(/[^a-z0-9.-]/g, "");
}

function getSearchBase(value: string): string {
  const cleaned = cleanDomain(value);
  return cleaned.split(".")[0] || "monprojet";
}

async function isAvailable(domain: string): Promise<boolean> {
  try {
    const [aResponse, nsResponse] = await Promise.all([
      fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=A`),
      fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=NS`),
    ]);
    const [aData, nsData] = (await Promise.all([
      aResponse.json(),
      nsResponse.json(),
    ])) as Array<{ Status?: number; Answer?: unknown[] }>;
    const hasAnswers = (data: { Status?: number; Answer?: unknown[] }) =>
      data.Status === 0 && Array.isArray(data.Answer) && data.Answer.length > 0;
    return !hasAnswers(aData) && !hasAnswers(nsData);
  } catch {
    return false;
  }
}

function formatDomain(domain: typeof domainsTable.$inferSelect, dnsRecords: typeof dnsRecordsTable.$inferSelect[]) {
  return {
    id: domain.id,
    domain: domain.domain,
    status: domain.status,
    expiresAt: domain.expiresAt,
    whoisPrivacy: domain.whoisPrivacy,
    dnsRecords: dnsRecords.map((record) => ({
      id: record.id,
      type: record.type,
      name: record.name,
      value: record.value,
      ttl: record.ttl,
    })),
  };
}

async function getDomainWithRecords(id: number, userId: string) {
  const [domain] = await db
    .select()
    .from(domainsTable)
    .where(and(eq(domainsTable.id, id), eq(domainsTable.userId, userId)));
  if (!domain) return undefined;
  const records = await db
    .select()
    .from(dnsRecordsTable)
    .where(eq(dnsRecordsTable.domainId, id))
    .orderBy(asc(dnsRecordsTable.id));
  return formatDomain(domain, records);
}

router.get("/domains/search", async (req, res): Promise<void> => {
  const parsed = SearchDomainsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const base = getSearchBase(parsed.data.q);
  const requested = cleanDomain(parsed.data.q);
  const requestedExtension = requested.includes(".")
    ? requested.slice(requested.indexOf(".") + 1)
    : "com";
  const extensions = Object.keys(extensionPrices);
  const orderedExtensions = [
    extensionPrices[requestedExtension] ? requestedExtension : "com",
    ...extensions.filter((extension) => extension !== requestedExtension),
  ];

  const results = await Promise.all(
    orderedExtensions.map(async (extension) => {
      const domain = `${base}.${extension}`;
      return {
        domain,
        extension: `.${extension}`,
        available: await isAvailable(domain),
        price: extensionPrices[extension],
      };
    }),
  );

  res.json(SearchDomainsResponse.parse(results));
});

router.get("/domains", requireAuth, async (req, res): Promise<void> => {

  const domains = await db
    .select()
    .from(domainsTable)
    .where(eq(domainsTable.userId, getUserId(req)))
    .orderBy(asc(domainsTable.id));
  const results = await Promise.all(
    domains.map(async (domain) => {
      const records = await db
        .select()
        .from(dnsRecordsTable)
        .where(eq(dnsRecordsTable.domainId, domain.id))
        .orderBy(asc(dnsRecordsTable.id));
      return formatDomain(domain, records);
    }),
  );
  res.json(ListDomainsResponse.parse(results));
});

router.use("/domains/:domainId", requireAuth);

router.patch("/domains/:domainId/whois", async (req, res): Promise<void> => {
  const params = UpdateDomainWhoisParams.safeParse(req.params);
  const body = UpdateDomainWhoisBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Données WHOIS invalides." });
    return;
  }

  const [ownedDomain] = await db
    .select({ id: domainsTable.id })
    .from(domainsTable)
    .where(and(eq(domainsTable.id, params.data.domainId), eq(domainsTable.userId, getUserId(req))));
  if (!ownedDomain) {
    res.status(404).json({ error: "Domaine introuvable." });
    return;
  }
  await db
    .update(domainsTable)
    .set({ whoisPrivacy: body.data.enabled })
    .where(eq(domainsTable.id, params.data.domainId));
  const domain = await getDomainWithRecords(params.data.domainId, getUserId(req));
  if (!domain) {
    res.status(404).json({ error: "Domaine introuvable." });
    return;
  }
  res.json(UpdateDomainWhoisResponse.parse(domain));
});

router.get("/domains/:domainId/dns", async (req, res): Promise<void> => {
  const params = ListDnsRecordsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [ownedDomain] = await db
    .select({ id: domainsTable.id })
    .from(domainsTable)
    .where(and(eq(domainsTable.id, params.data.domainId), eq(domainsTable.userId, getUserId(req))));
  if (!ownedDomain) {
    res.status(404).json({ error: "Domaine introuvable." });
    return;
  }
  const records = await db
    .select()
    .from(dnsRecordsTable)
    .where(eq(dnsRecordsTable.domainId, params.data.domainId))
    .orderBy(asc(dnsRecordsTable.id));
  res.json(ListDnsRecordsResponse.parse(records));
});

router.post("/domains/:domainId/dns", async (req, res): Promise<void> => {
  const params = CreateDnsRecordParams.safeParse(req.params);
  const body = CreateDnsRecordBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Enregistrement DNS invalide." });
    return;
  }
  const [domain] = await db
    .select({ id: domainsTable.id })
    .from(domainsTable)
    .where(and(eq(domainsTable.id, params.data.domainId), eq(domainsTable.userId, getUserId(req))));
  if (!domain) {
    res.status(404).json({ error: "Domaine introuvable." });
    return;
  }

  const [record] = await db
    .insert(dnsRecordsTable)
    .values({ domainId: params.data.domainId, ...body.data })
    .returning();
  res.status(201).json(CreateDnsRecordResponse.parse(record));
});

router.delete("/domains/:domainId/dns/:recordId", async (req, res): Promise<void> => {
  const params = DeleteDnsRecordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [ownedDomain] = await db
    .select({ id: domainsTable.id })
    .from(domainsTable)
    .where(and(eq(domainsTable.id, params.data.domainId), eq(domainsTable.userId, getUserId(req))));
  if (!ownedDomain) {
    res.status(404).json({ error: "Domaine introuvable." });
    return;
  }
  const deleted = await db
    .delete(dnsRecordsTable)
    .where(
      and(
        eq(dnsRecordsTable.id, params.data.recordId),
        eq(dnsRecordsTable.domainId, params.data.domainId),
      ),
    )
    .returning({ id: dnsRecordsTable.id });
  if (!deleted.length) {
    res.status(404).json({ error: "Enregistrement DNS introuvable." });
    return;
  }
  res.sendStatus(204);
});

export { extensionPrices };
export default router;