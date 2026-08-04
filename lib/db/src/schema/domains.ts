import { createInsertSchema } from "drizzle-zod";
import { date, integer, jsonb, pgTable, serial, text, timestamp, boolean, uniqueIndex } from "drizzle-orm/pg-core";

export const domainsTable = pgTable(
  "domains",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id"),
    domain: text("domain").notNull(),
    status: text("status").notNull().default("Actif"),
    expiresAt: date("expires_at", { mode: "string" }).notNull(),
    whoisPrivacy: boolean("whois_privacy").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    domainUnique: uniqueIndex("domains_domain_unique").on(table.domain),
  }),
);

export const dnsRecordsTable = pgTable("dns_records", {
  id: serial("id").primaryKey(),
  domainId: integer("domain_id").notNull().references(() => domainsTable.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  name: text("name").notNull(),
  value: text("value").notNull(),
  ttl: integer("ttl").notNull().default(3600),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const checkoutSessionsTable = pgTable("checkout_sessions", {
  id: serial("id").primaryKey(),
  checkoutId: text("checkout_id").notNull().unique(),
  userId: text("user_id"),
  domains: jsonb("domains").notNull(),
  total: text("total").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDomainSchema = createInsertSchema(domainsTable).omit({ id: true, createdAt: true });
export const insertDnsRecordSchema = createInsertSchema(dnsRecordsTable).omit({ id: true, createdAt: true });
export type InsertDomain = typeof domainsTable.$inferInsert;
export type InsertDnsRecord = typeof dnsRecordsTable.$inferInsert;
export type Domain = typeof domainsTable.$inferSelect;
export type DnsRecord = typeof dnsRecordsTable.$inferSelect;