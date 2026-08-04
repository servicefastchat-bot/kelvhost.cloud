import { createInsertSchema } from "drizzle-zod";
import { jsonb, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const invoicesTable = pgTable(
  "invoices",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    checkoutId: text("checkout_id").notNull(),
    invoiceNumber: text("invoice_number").notNull(),
    customerEmail: text("customer_email").notNull(),
    items: jsonb("items").notNull(),
    total: text("total").notNull(),
    currency: text("currency").notNull().default("EUR"),
    status: text("status").notNull().default("Payée"),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    checkoutUnique: uniqueIndex("invoices_checkout_unique").on(table.checkoutId),
    numberUnique: uniqueIndex("invoices_number_unique").on(table.invoiceNumber),
  }),
);

export const insertInvoiceSchema = createInsertSchema(invoicesTable).omit({ id: true, issuedAt: true });
export type InsertInvoice = typeof invoicesTable.$inferInsert;
export type Invoice = typeof invoicesTable.$inferSelect;