import { Router, type IRouter } from "express";
import { and, asc, eq } from "drizzle-orm";
import { db, invoicesTable } from "@workspace/db";
import { getUserId, requireAuth } from "../middlewares/requireAuth";
import { buildInvoicePdf } from "../lib/invoicePdf";

const router: IRouter = Router();

function invoiceResponse(invoice: typeof invoicesTable.$inferSelect) {
  return {
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    checkoutId: invoice.checkoutId,
    customerEmail: invoice.customerEmail,
    total: Number(invoice.total),
    currency: invoice.currency,
    status: invoice.status,
    issuedAt: invoice.issuedAt.toISOString(),
    items: invoice.items,
  };
}

router.get("/invoices", requireAuth, async (req, res): Promise<void> => {
  const invoices = await db
    .select()
    .from(invoicesTable)
    .where(eq(invoicesTable.userId, getUserId(req)))
    .orderBy(asc(invoicesTable.id));
  res.json(invoices.map(invoiceResponse));
});

router.get("/invoices/:invoiceId.pdf", requireAuth, async (req, res): Promise<void> => {
  const invoiceId = Number(req.params.invoiceId);
  if (!Number.isInteger(invoiceId)) {
    res.status(400).json({ error: "Facture invalide." });
    return;
  }
  const [invoice] = await db
    .select()
    .from(invoicesTable)
    .where(and(eq(invoicesTable.id, invoiceId), eq(invoicesTable.userId, getUserId(req))));
  if (!invoice) {
    res.status(404).json({ error: "Facture introuvable." });
    return;
  }
  res
    .status(200)
    .type("application/pdf")
    .setHeader("Content-Disposition", `attachment; filename="${invoice.invoiceNumber}.pdf"`)
    .send(buildInvoicePdf(invoice));
});

export default router;