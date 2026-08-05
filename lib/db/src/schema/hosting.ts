import { createInsertSchema } from "drizzle-zod";
import { integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const hostingServicesTable = pgTable("hosting_services", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  productId: text("product_id").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  status: text("status").notNull().default("Actif"),
  price: text("price").notNull(),
  billing: text("billing").notNull(),
  specifications: jsonb("specifications").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const hostingProductPricesTable = pgTable("hosting_product_prices", {
  productId: text("product_id").primaryKey(),
  price: text("price").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const ticketsTable = pgTable("tickets", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  subject: text("subject").notNull(),
  status: text("status").notNull().default("Ouvert"),
  priority: text("priority").notNull().default("Normale"),
  serviceId: integer("service_id").references(() => hostingServicesTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const ticketMessagesTable = pgTable("ticket_messages", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  ticketId: integer("ticket_id").notNull().references(() => ticketsTable.id, { onDelete: "cascade" }),
  author: text("author").notNull().default("Vous"),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertHostingServiceSchema = createInsertSchema(hostingServicesTable).omit({ id: true, createdAt: true });
export const insertTicketSchema = createInsertSchema(ticketsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTicketMessageSchema = createInsertSchema(ticketMessagesTable).omit({ id: true, createdAt: true });
export type HostingService = typeof hostingServicesTable.$inferSelect;
export type Ticket = typeof ticketsTable.$inferSelect;
export type TicketMessage = typeof ticketMessagesTable.$inferSelect;