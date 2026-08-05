import { Router, type IRouter } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  db,
  domainsTable,
  hostingServicesTable,
  invoicesTable,
  hostingProductPricesTable,
  ticketMessagesTable,
  ticketsTable,
} from "@workspace/db";
import { getClerkUserForAdmin, getPrimaryEmail, listClerkUsersForAdmin, requireAdmin } from "../middlewares/requireAuth";
import { getHostingProducts, hostingProducts } from "./hosting";
import {
  DeliverAdminServiceBody,
  UpdateAdminDomainBody,
  UpdateAdminInvoiceBody,
  UpdateAdminServiceBody,
  UpdateAdminHostingProductPriceBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/admin/overview", requireAdmin, async (_req, res): Promise<void> => {
  const [domains, services, tickets, invoices, users] = await Promise.all([
    db.select().from(domainsTable).orderBy(desc(domainsTable.id)),
    db.select().from(hostingServicesTable).orderBy(desc(hostingServicesTable.id)),
    db.select().from(ticketsTable).orderBy(desc(ticketsTable.updatedAt)),
    db.select().from(invoicesTable).orderBy(desc(invoicesTable.issuedAt)),
    listClerkUsersForAdmin(),
  ]);
  const revenue = invoices.reduce((total, invoice) => total + Number(invoice.total), 0);
  res.json({
    stats: {
      domains: domains.length,
      services: services.length,
      customers: users.length,
      ticketsOpen: tickets.filter((ticket) => ticket.status !== "Résolu").length,
      revenue: Number(revenue.toFixed(2)),
    },
    customers: users.map((user) => ({
      id: user.id,
      email: getPrimaryEmail(user),
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || "Client Kelvhost",
      imageUrl: user.imageUrl,
      createdAt: new Date(user.createdAt).toISOString(),
    })),
    domains: domains.slice(0, 100).map((domain) => ({
      id: domain.id,
      userId: domain.userId,
      domain: domain.domain,
      status: domain.status,
      expiresAt: domain.expiresAt,
    })),
    services: services.slice(0, 100).map((service) => ({
      id: service.id,
      userId: service.userId,
      name: service.name,
      category: service.category,
      status: service.status,
      price: Number(service.price),
    })),
    tickets: tickets.slice(0, 100).map((ticket) => ({
      id: ticket.id,
      userId: ticket.userId,
      subject: ticket.subject,
      status: ticket.status,
      priority: ticket.priority,
      updatedAt: ticket.updatedAt.toISOString(),
    })),
    invoices: invoices.slice(0, 100).map((invoice) => ({
      id: invoice.id,
      userId: invoice.userId,
      invoiceNumber: invoice.invoiceNumber,
      customerEmail: invoice.customerEmail,
      total: Number(invoice.total),
      status: invoice.status,
      issuedAt: invoice.issuedAt.toISOString(),
    })),
  });
});

router.get("/admin/hosting/products", requireAdmin, async (_req, res): Promise<void> => {
  const products = await getHostingProducts();
  res.json(products.map((product) => ({ ...product, available: true })));
});

router.patch("/admin/hosting/products/:productId", requireAdmin, async (req, res): Promise<void> => {
  const productId = String(req.params.productId);
  const parsed = UpdateAdminHostingProductPriceBody.safeParse(req.body);
  const product = hostingProducts.find((candidate) => candidate.id === productId);
  if (!product || !parsed.success) {
    res.status(400).json({ error: "Produit ou prix invalide." });
    return;
  }
  const [saved] = await db
    .insert(hostingProductPricesTable)
    .values({ productId, price: parsed.data.price.toFixed(2) })
    .onConflictDoUpdate({
      target: hostingProductPricesTable.productId,
      set: { price: parsed.data.price.toFixed(2), updatedAt: new Date() },
    })
    .returning();
  const products = await getHostingProducts();
  const updated = products.find((candidate) => candidate.id === productId);
  if (!saved || !updated) {
    res.status(500).json({ error: "Le prix n'a pas pu être enregistré." });
    return;
  }
  res.json({ ...updated, available: true });
});

router.post("/admin/services/deliver", requireAdmin, async (req, res): Promise<void> => {
  const parsed = DeliverAdminServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Client ou produit invalide.", details: parsed.error.flatten() });
    return;
  }
  const { userId, productId } = parsed.data;
  if (!/^user_[A-Za-z0-9]+$/.test(userId)) {
    res.status(400).json({ error: "Identifiant client Clerk invalide." });
    return;
  }
  const products = await getHostingProducts();
  const product = products.find((candidate) => candidate.id === productId);
  if (!product) {
    res.status(404).json({ error: "Produit introuvable dans le catalogue." });
    return;
  }
  try {
    await getClerkUserForAdmin(userId);
  } catch {
    res.status(404).json({ error: "Client Clerk introuvable." });
    return;
  }
  const [existing] = await db
    .select()
    .from(hostingServicesTable)
    .where(and(eq(hostingServicesTable.userId, userId), eq(hostingServicesTable.productId, product.id)));
  if (existing) {
    res.status(409).json({ error: "Ce client possède déjà ce produit." });
    return;
  }
  const [service] = await db.insert(hostingServicesTable).values({
    userId,
    productId: product.id,
    name: product.name,
    category: product.category,
    status: parsed.data.status ?? (product.price === 0 ? "Actif" : "Activation en cours"),
    price: String(product.price),
    billing: product.billing,
    specifications: product.specs,
  }).returning();
  res.status(201).json({
    id: service.id,
    userId: service.userId,
    name: service.name,
    category: service.category,
    status: service.status,
    price: Number(service.price),
  });
});

router.patch("/admin/services/:serviceId", requireAdmin, async (req, res): Promise<void> => {
  const serviceId = Number(req.params.serviceId);
  const parsed = UpdateAdminServiceBody.safeParse(req.body);
  if (!Number.isInteger(serviceId) || !parsed.success) {
    res.status(400).json({ error: "État de service invalide." });
    return;
  }
  const [service] = await db.update(hostingServicesTable)
    .set({ status: parsed.data.status })
    .where(eq(hostingServicesTable.id, serviceId))
    .returning();
  if (!service) {
    res.status(404).json({ error: "Service introuvable." });
    return;
  }
  res.json({ id: service.id, userId: service.userId, name: service.name, category: service.category, status: service.status, price: Number(service.price) });
});

router.patch("/admin/domains/:domainId", requireAdmin, async (req, res): Promise<void> => {
  const domainId = Number(req.params.domainId);
  const parsed = UpdateAdminDomainBody.safeParse(req.body);
  if (!Number.isInteger(domainId) || !parsed.success) {
    res.status(400).json({ error: "État de domaine invalide." });
    return;
  }
  const [domain] = await db.update(domainsTable)
    .set({ status: parsed.data.status })
    .where(eq(domainsTable.id, domainId))
    .returning();
  if (!domain) {
    res.status(404).json({ error: "Domaine introuvable." });
    return;
  }
  res.json({ id: domain.id, userId: domain.userId, domain: domain.domain, status: domain.status, expiresAt: domain.expiresAt });
});

router.patch("/admin/invoices/:invoiceId", requireAdmin, async (req, res): Promise<void> => {
  const invoiceId = Number(req.params.invoiceId);
  const parsed = UpdateAdminInvoiceBody.safeParse(req.body);
  if (!Number.isInteger(invoiceId) || !parsed.success) {
    res.status(400).json({ error: "État de facture invalide." });
    return;
  }
  const [invoice] = await db.update(invoicesTable)
    .set({ status: parsed.data.status })
    .where(eq(invoicesTable.id, invoiceId))
    .returning();
  if (!invoice) {
    res.status(404).json({ error: "Facture introuvable." });
    return;
  }
  res.json({ id: invoice.id, userId: invoice.userId, invoiceNumber: invoice.invoiceNumber, customerEmail: invoice.customerEmail, total: Number(invoice.total), status: invoice.status, issuedAt: invoice.issuedAt.toISOString() });
});

router.patch("/admin/tickets/:ticketId", requireAdmin, async (req, res): Promise<void> => {
  const ticketId = Number(req.params.ticketId);
  const status = req.body?.status;
  if (!Number.isInteger(ticketId) || !["Ouvert", "En cours", "Résolu"].includes(status)) {
    res.status(400).json({ error: "Statut de ticket invalide." });
    return;
  }
  const [ticket] = await db
    .update(ticketsTable)
    .set({ status, updatedAt: new Date() })
    .where(eq(ticketsTable.id, ticketId))
    .returning();
  if (!ticket) {
    res.status(404).json({ error: "Ticket introuvable." });
    return;
  }
  await db.insert(ticketMessagesTable).values({
    userId: ticket.userId,
    ticketId,
    author: "Support Kelvhost",
    message: `Statut mis à jour : ${status}`,
  });
  res.json({
    id: ticket.id,
    subject: ticket.subject,
    status: ticket.status,
    priority: ticket.priority,
    serviceId: ticket.serviceId,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
  });
});

export default router;