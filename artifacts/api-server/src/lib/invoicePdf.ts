import type { Invoice } from "@workspace/db";

type InvoiceItem = {
  name?: string;
  price?: number;
  quantity?: number;
  years?: number;
  kind?: string;
};

function escapePdfText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7e]/g, "");
}

function money(value: string | number): string {
  return `${Number(value).toFixed(2).replace(".", ",")} EUR`;
}

export function buildInvoicePdf(invoice: Invoice): Buffer {
  const items = Array.isArray(invoice.items) ? (invoice.items as InvoiceItem[]) : [];
  const lines = [
    "KELVHOST",
    "Facture",
    `Numero : ${invoice.invoiceNumber}`,
    `Date : ${invoice.issuedAt.toISOString().slice(0, 10)}`,
    `Client : ${invoice.customerEmail}`,
    "",
    "Articles",
    ...items.map((item) => {
      const quantity = item.quantity ?? 1;
      const years = item.years ? ` - ${item.years} an${item.years > 1 ? "s" : ""}` : "";
      return `${item.name ?? "Service"} x${quantity}${years} - ${money((item.price ?? 0) * quantity * (item.years ?? 1))}`;
    }),
    "",
    `Total TTC : ${money(invoice.total)}`,
    `Statut : ${invoice.status}`,
    "",
    "Merci pour votre confiance.",
    "Kelvhost - domaines, VPS et support en francais.",
  ];

  const content = [
    "BT",
    "/F1 16 Tf",
    "50 780 Td",
    ...lines.flatMap((line, index) => [
      index === 0 ? `(${escapePdfText(line)}) Tj` : `0 -22 Td (${escapePdfText(line)}) Tj`,
    ]),
    "ET",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(content, "ascii")} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets[index + 1] = Buffer.byteLength(pdf, "ascii");
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, "ascii");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index <= objects.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, "ascii");
}