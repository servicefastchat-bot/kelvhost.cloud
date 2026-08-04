import { Router, type IRouter } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  db,
  domainsTable,
  hostingServicesTable,
  invoicesTable,
  ticketMessagesTable,
  ticketsTable,
} from "@workspace/db";
import { getUserId, requireAdmin } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/admin/overview", requireAdmin, async (_req, res): Promise<void> => {
  const [domains, services, tickets, invoices] = await Promise.all([
    db.select().from(domainsTable).orderBy(desc(domainsTable.id)),
    db.select().from(hostingServicesTable).orderBy(desc(hostingServicesTable.id)),
    db.select().from(ticketsTable).orderBy(desc(ticketsTable.updatedAt)),
    db.select().from(invoicesTable).orderBy(desc(invoicesTable.issuedAt)),
  ]);
  const revenue = invoices.reduce((total, invoice) => total + Number(invoice.total), 0);
  res.json({
    stats: {
      domains: domains.length,
      services: services.length,
      ticketsOpen: tickets.filter((ticket) => ticket.status !== "Résolu").length,
      revenue: Number(revenue.toFixed(2)),
    },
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