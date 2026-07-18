import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { assetUrl } from "./asset-url";
import { drawFittedSingleLine, drawFittedTextBox } from "./pdf-fit";

export type Spo10aItem = { itemNo: string; description: string; quantity: string; unitPrice: string };
export type Spo10aPdfData = {
  mode: "" | "request" | "completed"; date: string; company: string; vendorPhone: string; vendorFax: string;
  vendorAddress: string; vendorCityStateZip: string; vendorRepresentative: string; specificationMode: "" | "describe" | "attached";
  specification: string; returnMethods: Array<"mail" | "email" | "fax">; quoteDueDate: string; quoteDueTime: string;
  departmentAgency: string; agencyAddress: string; agencyCityStateZip: string; contactPerson: string; agencyPhone: string;
  agencyFax: string; agencyEmail: string; items: Spo10aItem[]; additionalTerms: string; shippingHandling: string; stateTax: string;
  quoteNumber: string; priceFirmDays: string; vendorSignerName: string; vendorSignerDate?: string; vendorSignerTitle: string;
};

const number = (value: string) => Number(value.replace(/[$,\s]/g, "")) || 0;
const currency = (value: number | string) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(typeof value === "number" ? value : number(value));
const formatDate = (value: string) => value ? `${value.slice(5, 7)}/${value.slice(8, 10)}/${value.slice(0, 4)}` : "";
const lineTotal = (item: Spo10aItem) => number(item.quantity) * number(item.unitPrice);

export async function generateSpo10aPdf(data: Spo10aPdfData) {
  const templateBytes = await fetch(assetUrl("spo-10a-blank.pdf")).then((response) => {
    if (!response.ok) throw new Error("We couldn't load the current blank SPO-10A. Check your connection and try again.");
    return response.arrayBuffer();
  });
  const pdf = await PDFDocument.load(templateBytes);
  const [page] = pdf.getPages();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const signature = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const black = rgb(0.035, 0.047, 0.055);
  const line = (field: string, value: string, x: number, y: number, maxWidth: number, preferredSize = 8, minSize = 7) =>
    drawFittedSingleLine({ page, font: regular, field, value, x, y, maxWidth, preferredSize, minSize });
  const box = (field: string, value: string, x: number, y: number, maxWidth: number, maxHeight: number, preferredSize = 8.5, minSize = 8) =>
    drawFittedTextBox({ page, font: regular, field, value, x, firstBaselineY: y, maxWidth, maxHeight, preferredSize, minSize });
  const mark = (x: number, y: number) => page.drawText("X", { x, y, size: 7.2, font: bold, color: black });

  pdf.setTitle(`SPO-10A - ${data.company || data.departmentAgency || "Written Quotation"}`);
  pdf.setSubject("Prepared SPO-10A Small Purchase Written Quotation (official listing updated 03/14/2024)");
  pdf.setCreator("HTDC Hawaiʻi Small Purchase Forms");

  line("Form date", formatDate(data.date), 86, 684, 188, 8.4);
  line("Vendor company", data.company, 108, 661, 216, 8.2);
  line("Vendor phone", data.vendorPhone, 401, 661, 90);
  line("Vendor fax", data.vendorFax, 500, 661, 67);
  line("Vendor address", data.vendorAddress, 108, 639, 216);
  line("Vendor city, state, and ZIP", data.vendorCityStateZip, 401, 639, 166);
  line("Vendor representative", data.vendorRepresentative, 171, 617, 396);
  if (data.specificationMode === "attached") mark(419.4, 597.4);
  box("Requirement description", data.specification, 58, 578, 510, 126);
  if (data.returnMethods.includes("mail")) mark(214.5, 443.4);
  if (data.returnMethods.includes("email")) mark(247.35, 443.4);
  if (data.returnMethods.includes("fax")) mark(285.15, 443.4);
  line("Quotation due date", formatDate(data.quoteDueDate), 339, 439, 57, 7.4);
  line("Quotation due time", data.quoteDueTime, 410, 439, 53, 7.4);
  line("Department or agency", data.departmentAgency, 131, 410, 431);
  line("Agency address", data.agencyAddress, 108, 383, 207);
  line("Agency city, state, and ZIP", data.agencyCityStateZip, 420, 383, 142);
  line("Contact person", data.contactPerson, 135, 360, 189);
  line("Agency phone", data.agencyPhone, 396, 360, 90);
  line("Agency fax", data.agencyFax, 495, 360, 67);
  line("Agency email", data.agencyEmail, 103, 348, 459);

  if (data.mode === "completed") {
    const rowY = [279, 254, 229];
    data.items.slice(0, 3).forEach((item, index) => {
      if (!item.description.trim() && !item.quantity.trim() && !item.unitPrice.trim()) return;
      const y = rowY[index];
      line(`Item ${index + 1} number`, item.itemNo, 55, y, 61, 7.3);
      line(`Item ${index + 1} description`, item.description, 127, y, 254, 7.3);
      line(`Item ${index + 1} quantity`, item.quantity, 392, y, 30, 7.3);
      if (item.unitPrice.trim()) line(`Item ${index + 1} unit price`, currency(item.unitPrice), 432, y, 53, 7.1);
      if (item.quantity.trim() && item.unitPrice.trim()) line(`Item ${index + 1} total`, currency(lineTotal(item)), 495, y, 76, 7.1);
    });
    box("Additional terms", data.additionalTerms, 58, 189, 360, 49, 8, 8);
    if (data.shippingHandling.trim()) line("Shipping and handling", currency(data.shippingHandling), 495, 198, 76, 7.1);
    if (data.stateTax.trim()) line("State tax", currency(data.stateTax), 495, 173, 76, 7.1);
    const total = data.items.reduce((sum, item) => sum + lineTotal(item), 0) + number(data.shippingHandling) + number(data.stateTax);
    drawFittedSingleLine({ page, font: bold, field: "Total sum price", value: currency(total), x: 495, y: 143, maxWidth: 76, preferredSize: 7.2, minSize: 7 });
    line("Quote number", data.quoteNumber, 122, 118, 67, 7.7);
    line("Price firm days", data.priceFirmDays, 360, 118, 31, 7.7);
    drawFittedSingleLine({ page, font: signature, field: "Vendor electronic signature", value: data.vendorSignerName, x: 189, y: 91, maxWidth: 171, preferredSize: 8.5, minSize: 7 });
    if (data.vendorSignerName) line("Vendor signature date", formatDate(data.vendorSignerDate ?? ""), 392, 91, 87, 7.7, 7);
    line("Vendor title", data.vendorSignerTitle, 189, 59, 171, 8);
  }
  return pdf.save();
}
