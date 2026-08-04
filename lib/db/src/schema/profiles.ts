import { createInsertSchema } from "drizzle-zod";
import { pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const billingProfilesTable = pgTable(
  "billing_profiles",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    company: text("company").notNull().default(""),
    address: text("address").notNull().default(""),
    postalCode: text("postal_code").notNull().default(""),
    city: text("city").notNull().default(""),
    country: text("country").notNull().default("France"),
    vatNumber: text("vat_number").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userUnique: uniqueIndex("billing_profiles_user_unique").on(table.userId),
  }),
);

export const insertBillingProfileSchema = createInsertSchema(billingProfilesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBillingProfile = typeof billingProfilesTable.$inferInsert;
export type BillingProfile = typeof billingProfilesTable.$inferSelect;