import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { assetUrl } from "./asset-url";
import { drawFittedSingleLine, drawFittedTextBox } from "./pdf-fit";

export type Spo010PdfData = {
  agency: string;
  paymentNumber: string;
  procurementDate: string;
  projectNumber: string;
  recordBasis?: "under5" | "fiveToFifteen" | "contract" | "unsure";
  contractNumber?: string;
  description: string;
  quoteCount: number;
  quotes: Array<{ vendor: string; representative: string; phone: string; date: string; amount: string }>;
  awardIndex: number | null;
  lowestResponsive: "" | "yes" | "no";
  fewerQuotesJustification: string;
  nonLowestJustification: string;
  employeeName: string;
  employeeSignature: string;
  employeeDate?: string;
  officerName: string;
  officerSignature: string;
  officerDate?: string;
};

function formatDate(value: string) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${month}/${day}/${year}`;
}

function formatAmount(value: string) {
  const number = Number(value.replace(/[$,\s]/g, ""));
  if (!Number.isFinite(number)) return value;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(number);
}

export async function generateSpo010Pdf(data: Spo010PdfData) {
  const templateBytes = await fetch(assetUrl("spo-010-blank.pdf")).then((response) => {
    if (!response.ok) throw new Error("We couldn't load the current blank SPO-010. Check your connection and try again.");
    return response.arrayBuffer();
  });
  const pdf = await PDFDocument.load(templateBytes);
  const [page] = pdf.getPages();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const signature = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const black = rgb(0.035, 0.047, 0.055);
  const line = (field: string, value: string, x: number, y: number, maxWidth: number, preferredSize = 9.25, minSize = 8) =>
    drawFittedSingleLine({ page, font: regular, field, value, x, y, maxWidth, preferredSize, minSize });
  const box = (field: string, value: string, x: number, y: number, maxWidth: number, maxHeight: number, preferredSize = 10, minSize = 9) =>
    drawFittedTextBox({ page, font: regular, field, value, x, firstBaselineY: y, maxWidth, maxHeight, preferredSize, minSize });
  const mark = (x: number, y: number) => page.drawText("X", { x, y, size: 8, font: bold, color: black });

  pdf.setTitle(`SPO-010 - ${data.agency || "Record of Procurement"}`);
  pdf.setSubject("Prepared SPO-010 Record of Procurement (official listing updated 08/10/2023)");
  pdf.setCreator("HTDC Hawaiʻi Small Purchase Forms");

  line("Agency", data.agency, 101, 666, 145, 10.8, 10);
  line("PO or pCard number", data.paymentNumber, 411, 666, 138);
  line("Record date", formatDate(data.procurementDate), 95, 644, 103);
  line("Project, requisition, or work order number", data.projectNumber, 411, 644, 138);

  const basis = data.recordBasis;
  if (basis === "under5") mark(100, 622);
  if (basis === "fiveToFifteen") mark(100, 599);
  if (basis === "contract") {
    mark(100, 555);
    line("SPO contract number", data.contractNumber ?? "", 306, 558, 84, 8.75, 8);
  }

  box("Part A description", data.description, 41, 493, 532, 56, 10, 9);
  const rowY = [396, 371.5, 347, 322.5, 298];
  data.quotes.slice(0, data.quoteCount).forEach((quote, index) => {
    const y = rowY[index];
    if (y === undefined) return;
    if (data.awardIndex === index) mark(42, y + 0.5);
    box(`Quote ${index + 1} vendor`, quote.vendor, 109, y, 118, 22.25, 9.2, 9);
    box(`Quote ${index + 1} representative`, quote.representative, 233, y, 111, 22.25, 9.2, 9);
    line(`Quote ${index + 1} phone`, quote.phone, 349, y, 77, 9.2, 9);
    line(`Quote ${index + 1} date`, formatDate(quote.date), 433, y, 66, 9.2, 9);
    line(`Quote ${index + 1} amount`, formatAmount(quote.amount), 510, y, 60, 9.2, 9);
  });

  box("Part C justification", data.quoteCount < 3 ? data.fewerQuotesJustification : "N/A - three or more quotations recorded.", 41, 268, 532, 59, 9.5, 9);
  box("Part D justification", data.lowestResponsive === "no" ? data.nonLowestJustification : "N/A - awardee identified as the lowest responsive, responsible vendor.", 41, 169, 532, 58, 9.5, 9);
  line("Employee printed name", data.employeeName, 196, 100, 90, 9, 8);
  line("Procurement officer printed name", data.officerName, 441, 100, 128, 9, 8);
  drawFittedSingleLine({ page, font: signature, field: "Employee electronic signature", value: data.employeeSignature ?? "", x: 100, y: 72, maxWidth: 112, preferredSize: 9.5, minSize: 8 });
  if (data.employeeSignature) line("Employee signature date", formatDate(data.employeeDate ?? ""), 245, 72, 45, 8, 8);
  drawFittedSingleLine({ page, font: signature, field: "Procurement officer electronic signature", value: data.officerSignature ?? "", x: 366, y: 72, maxWidth: 100, preferredSize: 9.5, minSize: 8 });
  if (data.officerSignature) line("Procurement officer signature date", formatDate(data.officerDate ?? ""), 500, 72, 65, 8, 8);

  return pdf.save();
}
