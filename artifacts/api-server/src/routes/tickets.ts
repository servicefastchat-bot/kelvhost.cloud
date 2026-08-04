import { Router, type IRouter } from "express";
import { asc, desc, eq } from "drizzle-orm";
import { db, ticketMessagesTable, ticketsTable } from "@workspace/db";
import {
  CreateTicketBody,
  CreateTicketMessageBody,
  CreateTicketMessageParams,
  CreateTicketMessageResponse,
  CreateTicketResponse,
  GetTicketParams,
  GetTicketResponse,
  ListTicketsResponse,
  UpdateTicketStatusBody,
  UpdateTicketStatusParams,
  UpdateTicketStatusResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function ticketSummary(ticket: typeof ticketsTable.$inferSelect) {
  return {
    id: ticket.id,
    subject: ticket.subject,
    status: ticket.status,
    priority: ticket.priority,
    serviceId: ticket.serviceId,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
  };
}

async function getTicketDetail(id: number) {
  const [ticket] = await db.select().from(ticketsTable).where(eq(ticketsTable.id, id));
  if (!ticket) return undefined;
  const messages = await db
    .select()
    .from(ticketMessagesTable)
    .where(eq(ticketMessagesTable.ticketId, id))
    .orderBy(asc(ticketMessagesTable.id));
  return {
    ...ticketSummary(ticket),
    messages: messages.map((message) => ({
      id: message.id,
      ticketId: message.ticketId,
      author: message.author,
      message: message.message,
      createdAt: message.createdAt.toISOString(),
    })),
  };
}

router.get("/tickets", async (_req, res): Promise<void> => {
  const tickets = await db.select().from(ticketsTable).orderBy(desc(ticketsTable.updatedAt));
  res.json(ListTicketsResponse.parse(tickets.map(ticketSummary)));
});

router.post("/tickets", async (req, res): Promise<void> => {
  const parsed = CreateTicketBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [ticket] = await db
    .insert(ticketsTable)
    .values({
      subject: parsed.data.subject,
      priority: parsed.data.priority ?? "Normale",
      serviceId: parsed.data.serviceId ?? null,
    })
    .returning();
  await db.insert(ticketMessagesTable).values({
    ticketId: ticket.id,
    author: "Vous",
    message: parsed.data.message,
  });
  const detail = await getTicketDetail(ticket.id);
  res.status(201).json(CreateTicketResponse.parse(detail));
});

router.get("/tickets/:ticketId", async (req, res): Promise<void> => {
  const parsed = GetTicketParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const detail = await getTicketDetail(parsed.data.ticketId);
  if (!detail) {
    res.status(404).json({ error: "Ticket introuvable." });
    return;
  }
  res.json(GetTicketResponse.parse(detail));
});

router.patch("/tickets/:ticketId", async (req, res): Promise<void> => {
  const params = UpdateTicketStatusParams.safeParse(req.params);
  const body = UpdateTicketStatusBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Statut de ticket invalide." });
    return;
  }
  const [ticket] = await db
    .update(ticketsTable)
    .set({ status: body.data.status, updatedAt: new Date() })
    .where(eq(ticketsTable.id, params.data.ticketId))
    .returning();
  if (!ticket) {
    res.status(404).json({ error: "Ticket introuvable." });
    return;
  }
  res.json(UpdateTicketStatusResponse.parse(ticketSummary(ticket)));
});

router.post("/tickets/:ticketId/messages", async (req, res): Promise<void> => {
  const params = CreateTicketMessageParams.safeParse(req.params);
  const body = CreateTicketMessageBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Message invalide." });
    return;
  }
  const [ticket] = await db
    .select({ id: ticketsTable.id })
    .from(ticketsTable)
    .where(eq(ticketsTable.id, params.data.ticketId));
  if (!ticket) {
    res.status(404).json({ error: "Ticket introuvable." });
    return;
  }
  const [message] = await db
    .insert(ticketMessagesTable)
    .values({ ticketId: ticket.id, author: "Vous", message: body.data.message })
    .returning();
  await db.update(ticketsTable).set({ updatedAt: new Date() }).where(eq(ticketsTable.id, ticket.id));
  res.status(201).json(
    CreateTicketMessageResponse.parse({
      id: message.id,
      ticketId: message.ticketId,
      author: message.author,
      message: message.message,
      createdAt: message.createdAt.toISOString(),
    }),
  );
});

export default router;