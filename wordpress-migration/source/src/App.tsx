"use client";

/* eslint-disable @next/next/no-img-element -- Exact form artwork must render as an unmodified page background. */

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { assetUrl } from "./asset-url";
import { SPO_VENDOR_DATA_REFRESHED_AT, SPO_VENDOR_ENTRY_COUNT, SPO_VENDOR_GROUPS, SPO_VENDOR_INDEX_URL, SPO_VENDOR_NAMES, SPO_VENDOR_SOURCE_COUNT } from "./vendor-data";

const HTDC_AGENCY = "HTDC";
const LEGACY_HTDC_AGENCY = "Hawaii Technology Development Corporation";
const DESCRIPTION_MAX_LENGTH = 320;
const PART_C_MAX_LENGTH = 560;
const PART_D_MAX_LENGTH = 460;

type FormType = "" | "spo010" | "spo10a";
type EntryMode = "" | "guided" | "direct";
type PurchaseType = "" | "goods" | "services" | "both";
type ProcurementVehicle = "" | "small-purchase" | "rfp" | "exemption" | "bid-list" | "unsure";
type AgreementType = "" | "contract" | "loa" | "moa" | "mou" | "unsure";
type AlohaAccess = "" | "authorized" | "viewer" | "unsure";
type YesNo = "" | "yes" | "no";
type QuoteMode = "" | "request" | "completed";
type ReturnMethod = "mail" | "email" | "fax";
type VendorChoice = { name: string; address: string; cityStateZip: string };

type Quote = {
  vendor: string;
  representative: string;
  phone: string;
  date: string;
  amount: string;
};

type Spo010State = {
  agency: string;
  paymentType: "" | "PO" | "pCard";
  paymentNumber: string;
  procurementDate: string;
  projectNumber: string;
  recordBasis: "" | "under5" | "fiveToFifteen" | "contract" | "unsure";
  contractNumber: string;
  description: string;
  quoteCount: number;
  quotes: Quote[];
  awardIndex: number | null;
  lowestResponsive: YesNo;
  fewerQuotesJustification: string;
  nonLowestJustification: string;
  employeeName: string;
  employeeSignature: string;
  employeeDate: string;
  officerName: string;
  officerSignature: string;
  officerDate: string;
};

type IntakeState = {
  purchaseType: PurchaseType;
  procurementVehicle: ProcurementVehicle;
  agreementType: AgreementType;
  aggregateAmount: string;
  alohaAccess: AlohaAccess;
};

type Spo10aItem = {
  itemNo: string;
  description: string;
  quantity: string;
  unitPrice: string;
};

type Spo10aState = {
  mode: QuoteMode;
  date: string;
  company: string;
  vendorPhone: string;
  vendorFax: string;
  vendorAddress: string;
  vendorCityStateZip: string;
  vendorRepresentative: string;
  specificationMode: "" | "describe" | "attached";
  specification: string;
  returnMethods: ReturnMethod[];
  quoteDueDate: string;
  quoteDueTime: string;
  departmentAgency: string;
  agencyAddress: string;
  agencyCityStateZip: string;
  contactPerson: string;
  agencyPhone: string;
  agencyFax: string;
  agencyEmail: string;
  items: Spo10aItem[];
  additionalTerms: string;
  shippingHandling: string;
  stateTax: string;
  quoteNumber: string;
  priceFirmDays: string;
  vendorSignerName: string;
  vendorSignerDate: string;
  vendorSignerTitle: string;
};

type AppState = {
  entryMode: EntryMode;
  formType: FormType;
  intake: IntakeState;
  spo010: Spo010State;
  spo10a: Spo10aState;
};

type StoredDraft = {
  id: string;
  title: string;
  customName?: string;
  updatedAt: string;
  data: AppState;
  stepIndex: number;
  furthestStepIndex: number;
};

type DraftCollection = {
  activeDraftId: string;
  drafts: StoredDraft[];
};

const emptyQuote = (): Quote => ({
  vendor: "",
  representative: "",
  phone: "",
  date: "",
  amount: "",
});

const emptyItem = (): Spo10aItem => ({
  itemNo: "",
  description: "",
  quantity: "",
  unitPrice: "",
});

function hawaiiDateToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Pacific/Honolulu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

const createSpo010 = (): Spo010State => ({
  agency: HTDC_AGENCY,
  paymentType: "",
  paymentNumber: "",
  procurementDate: "",
  projectNumber: "",
  recordBasis: "",
  contractNumber: "",
  description: "",
  quoteCount: 3,
  quotes: Array.from({ length: 5 }, emptyQuote),
  awardIndex: null,
  lowestResponsive: "",
  fewerQuotesJustification: "",
  nonLowestJustification: "",
  employeeName: "",
  employeeSignature: "",
  employeeDate: "",
  officerName: "",
  officerSignature: "",
  officerDate: "",
});

const createSpo10a = (): Spo10aState => ({
  mode: "",
  date: "",
  company: "",
  vendorPhone: "",
  vendorFax: "",
  vendorAddress: "",
  vendorCityStateZip: "",
  vendorRepresentative: "",
  specificationMode: "",
  specification: "",
  returnMethods: [],
  quoteDueDate: "",
  quoteDueTime: "",
  departmentAgency: "",
  agencyAddress: "",
  agencyCityStateZip: "",
  contactPerson: "",
  agencyPhone: "",
  agencyFax: "",
  agencyEmail: "",
  items: Array.from({ length: 3 }, emptyItem),
  additionalTerms: "",
  shippingHandling: "",
  stateTax: "",
  quoteNumber: "",
  priceFirmDays: "",
  vendorSignerName: "",
  vendorSignerDate: "",
  vendorSignerTitle: "",
});

const createInitialState = (): AppState => ({
  entryMode: "",
  formType: "",
  intake: { purchaseType: "", procurementVehicle: "", agreementType: "", aggregateAmount: "", alohaAccess: "" },
  spo010: createSpo010(),
  spo10a: createSpo10a(),
});

const DRAFT_LIBRARY_KEY = "spo-form-drafts-v2";
const PREVIOUS_DRAFT_LIBRARY_KEY = "spo-form-drafts-v1";
const LEGACY_DRAFT_KEY = "spo010-helper-v1";

type LegacyDraftData = Partial<AppState> & Partial<Spo010State> & {
  eligibility?: { category?: string; aggregateAmount?: string };
};

function normalizeRecordBasis(value: unknown): Spo010State["recordBasis"] {
  if (value === "under5" || value === "fiveToFifteen" || value === "contract" || value === "unsure") return value;
  return value ? "unsure" : "";
}

function normalizeAppState(parsed: LegacyDraftData): AppState {
  const savedSpo010 = parsed.spo010 ?? parsed;
  const savedSpo10a = parsed.spo10a;
  const savedIntake = parsed.intake;
  const legacyCategory = parsed.eligibility?.category;
  return {
    entryMode: parsed.entryMode ?? (parsed.formType ? "guided" : ""),
    formType: parsed.formType ?? "",
    intake: {
      ...createInitialState().intake,
      ...savedIntake,
      purchaseType: savedIntake?.purchaseType ?? (legacyCategory === "goods" ? "both" : ""),
      aggregateAmount: savedIntake?.aggregateAmount ?? parsed.eligibility?.aggregateAmount ?? "",
    },
    spo010: {
      ...createSpo010(),
      ...savedSpo010,
      recordBasis: normalizeRecordBasis(savedSpo010.recordBasis),
      agency: !savedSpo010.agency?.trim() || savedSpo010.agency.trim() === LEGACY_HTDC_AGENCY ? HTDC_AGENCY : savedSpo010.agency,
      procurementDate: savedSpo010.procurementDate || "",
      description: (savedSpo010.description ?? "").slice(0, DESCRIPTION_MAX_LENGTH),
      fewerQuotesJustification: (savedSpo010.fewerQuotesJustification ?? "").slice(0, PART_C_MAX_LENGTH),
      nonLowestJustification: (savedSpo010.nonLowestJustification ?? "").slice(0, PART_D_MAX_LENGTH),
      employeeDate: savedSpo010.employeeDate || "",
      officerDate: savedSpo010.officerDate || "",
      quotes: Array.from({ length: 5 }, (_, index) => ({
        ...emptyQuote(),
        ...(savedSpo010.quotes?.[index] ?? {}),
        date: savedSpo010.quotes?.[index]?.date || "",
      })),
    },
    spo10a: {
      ...createSpo10a(),
      ...savedSpo10a,
      date: savedSpo10a?.date || "",
      quoteDueDate: savedSpo10a?.quoteDueDate || "",
      vendorSignerDate: savedSpo10a?.vendorSignerDate || "",
      returnMethods: savedSpo10a?.returnMethods ?? [],
      items: Array.from({ length: 3 }, (_, index) => ({
        ...emptyItem(),
        ...(savedSpo10a?.items?.[index] ?? {}),
      })),
    },
  };
}

function createDraftId() {
  return globalThis.crypto?.randomUUID?.() ?? `draft-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function draftTitle(data: AppState) {
  if (data.formType === "spo010") {
    const detail = data.spo010.projectNumber.trim() || data.spo010.paymentNumber.trim();
    return detail ? `SPO-010 · ${detail}` : "SPO-010 · Untitled";
  }
  if (data.formType === "spo10a") {
    const detail = data.spo10a.company.trim() || data.spo10a.departmentAgency.trim();
    return detail ? `SPO-10A · ${detail}` : "SPO-10A · Untitled";
  }
  return "New form";
}

function displayDraftTitle(draft: StoredDraft) {
  const customName = draft.customName?.trim();
  if (!customName) return draft.title || draftTitle(draft.data);
  const formLabel = draft.data.formType === "spo010"
    ? "SPO-010"
    : draft.data.formType === "spo10a"
      ? "SPO-10A"
      : "New form";
  return `${formLabel} · ${customName}`;
}

function blankDraft(): StoredDraft {
  const data = createInitialState();
  return {
    id: createDraftId(),
    title: draftTitle(data),
    updatedAt: new Date().toISOString(),
    data,
    stepIndex: 0,
    furthestStepIndex: 0,
  };
}

function parseDraftCollection(saved: string): DraftCollection | null {
  try {
    const parsed = JSON.parse(saved) as Partial<DraftCollection>;
    if (!Array.isArray(parsed.drafts) || !parsed.drafts.length) return null;
    const drafts = parsed.drafts.map((draft) => {
      const legacyWorkflow = !(draft.data as Partial<AppState> | undefined)?.intake;
      const normalizedData = normalizeAppState(draft.data);
      return {
        ...draft,
        title: draft.title || draftTitle(normalizedData),
        customName: typeof draft.customName === "string" && draft.customName.trim() ? draft.customName.trim().slice(0, 80) : undefined,
        data: normalizedData,
        stepIndex: legacyWorkflow ? 0 : Math.max(0, Number(draft.stepIndex) || 0),
        furthestStepIndex: legacyWorkflow ? 0 : Math.max(0, Number(draft.furthestStepIndex) || 0),
      };
    }) as StoredDraft[];
    const activeDraftId = drafts.some((draft) => draft.id === parsed.activeDraftId)
      ? parsed.activeDraftId as string
      : drafts[0].id;
    return { activeDraftId, drafts };
  } catch {
    return null;
  }
}

function readDraftCollection(): DraftCollection | null {
  for (const key of [DRAFT_LIBRARY_KEY, PREVIOUS_DRAFT_LIBRARY_KEY]) {
    const saved = window.localStorage.getItem(key);
    if (!saved) continue;
    const collection = parseDraftCollection(saved);
    if (collection) return collection;
  }
  return null;
}

function writeDraftCollection(collection: DraftCollection) {
  try {
    window.localStorage.setItem(DRAFT_LIBRARY_KEY, JSON.stringify(collection));
    return true;
  } catch {
    return false;
  }
}

const PROCUREMENT_SOURCES = {
  forms: {
    label: "SPO all forms — current SPO-010 and SPO-10A listings",
    url: "https://spo.hawaii.gov/all-forms/",
    effective: "SPO-010 updated 08/10/2023 · SPO-10A updated 03/14/2024",
  },
  smallPurchaseCircular: {
    label: "Procurement Circular 2026-14 — Small Purchases",
    url: "https://spo.hawaii.gov/wp-content/uploads/2026/05/PC-2026-14-Small-Purchases-Procurement-Signed.pdf",
    effective: "May 19, 2026",
  },
  alohaEBuysCircular: {
    label: "Procurement Circular 2026-11 — Aloha eBuy",
    url: "https://spo.hawaii.gov/wp-content/uploads/2026/03/PC-2026-11_Implementation-of-Aloha-eBUYS-for-Small-Purchases-signed.pdf",
    effective: "July 1, 2026",
  },
  complianceCircular: {
    label: "Procurement Circular 2026-12 — Vendor compliance procedures",
    url: "https://spo.hawaii.gov/wp-content/uploads/2023/04/PC-2026-12_Updated-HCE-Procedures-signed.pdf",
    effective: "April 7, 2026",
  },
  priceVendorLists: {
    label: "SPO price and vendor lists",
    url: "https://spo.hawaii.gov/for-vendors/contract-awards/price-vendor-lists/",
    effective: "Verify the selected contract before purchase",
  },
  electronicSignatureRecognition: {
    label: "HRS §489E-7 — Legal recognition of electronic signatures",
    url: "https://data.capitol.hawaii.gov/hrscurrent/Vol11_Ch0476-0490/HRS0489E/HRS_0489E-0007.htm",
    effective: "Current statute",
  },
} as const;

const SOURCE_PAGE = "https://spo.hawaii.gov/wp-content/uploads/2023/04/SPO-010-revised-08-10-23.docx";
const PRICE_VENDOR_PAGE = "https://spo.hawaii.gov/for-vendors/contract-awards/price-vendor-lists/";
const RULE_PAGE = PROCUREMENT_SOURCES.smallPurchaseCircular.url;
const SPO10A_DOCUMENT = "https://spo.hawaii.gov/wp-content/uploads/2023/04/spo-010A.docx";
const HTDC_LOGO = assetUrl("htdc-logo.png");
const ALOHA_EBUYS = "https://alohaebuys.hawaii.gov/bso/";

const SPO_VENDOR_NAME_SET = new Set<string>(SPO_VENDOR_NAMES);
const SPO_VENDOR_OPTIONS = SPO_VENDOR_GROUPS.flatMap((group, groupIndex) =>
  group.vendors.map((vendor, vendorIndex) => ({
    ...vendor,
    id: `${groupIndex}:${vendorIndex}`,
  })),
);
const SPO_VENDOR_OPTION_BY_ID = new Map(SPO_VENDOR_OPTIONS.map((vendor) => [vendor.id, vendor]));

function cleanAmount(value: string) {
  return Number(value.replace(/[$,\s]/g, ""));
}

function formatAmountInput(value: string) {
  const sanitized = value.replace(/[^\d.]/g, "");
  const decimalIndex = sanitized.indexOf(".");
  const wholePart = (decimalIndex >= 0 ? sanitized.slice(0, decimalIndex) : sanitized)
    .replace(/^0+(?=\d)/, "");
  const groupedWhole = (wholePart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (decimalIndex < 0) return sanitized ? groupedWhole : "";
  const decimalPart = sanitized.slice(decimalIndex + 1).replace(/\./g, "").slice(0, 2);
  return `${groupedWhole}.${decimalPart}`;
}

function money(value: string | number) {
  if (typeof value === "string" && !value.trim()) return "—";
  const amount = typeof value === "number" ? value : cleanAmount(value);
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function fittedPreviewFontSize(value: string, maxWidth: number, preferredSize: number, minimumSize: number) {
  const estimatedUnits = Array.from(value).reduce((total, character) => {
    if (/[MW@#%&]/.test(character)) return total + 0.86;
    if (/[A-Z0-9]/.test(character)) return total + 0.66;
    if (/\s/.test(character)) return total + 0.3;
    if (/[.,'’()\-/]/.test(character)) return total + 0.28;
    return total + 0.52;
  }, 0);
  return Math.max(minimumSize, Math.min(preferredSize, maxWidth / Math.max(estimatedUnits, 1)));
}

function timelineStepLabel(step: string) {
  const labels: Record<string, string> = {
    welcome: "Welcome",
    "purchase-type": "Purchase type",
    "procurement-vehicle": "Procurement vehicle",
    "agreement-type": "Agreement type",
    "purchase-amount": "Amount",
    "route-summary": "Preparation summary",
    "aloha-access": "Posting access",
    agency: "Agency",
    payment: "Purchase number",
    date: "Record date",
    project: "Project number",
    description: "Part A description",
    "quote-count": "Quote count",
    award: "Award vendor",
    lowest: "Lowest quote check",
    "part-c": "Part C",
    "part-d": "Part D",
    signatures: "Names and dates",
    review: "Final review",
    "10a-mode": "Quotation type",
    "10a-vendor": "Vendor",
    "10a-specification": "Specifications",
    "10a-return": "Return instructions",
    "10a-agency": "Agency",
    "10a-items": "Quoted items",
    "10a-costs": "Costs",
    "10a-signature": "Vendor signature",
    "10a-review": "Final review",
  };
  if (labels[step]) return labels[step];
  if (/^quote-\d+$/.test(step)) return `Quote ${Number(step.split("-")[1]) + 1}`;
  return step;
}

function prettyDate(value: string) {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function lineTotal(item: Spo10aItem) {
  const quantity = cleanAmount(item.quantity);
  const price = cleanAmount(item.unitPrice);
  return Number.isFinite(quantity) && Number.isFinite(price) ? quantity * price : 0;
}

function quoteTotal(data: Spo10aState) {
  return (
    data.items.reduce((sum, item) => sum + lineTotal(item), 0) +
    (cleanAmount(data.shippingHandling) || 0) +
    (cleanAmount(data.stateTax) || 0)
  );
}

function purchaseTypeLabel(value: PurchaseType) {
  if (!value) return "Needs staff review";
  return { goods: "Goods", services: "Services", both: "Goods and services" }[value];
}

function procurementVehicleLabel(value: ProcurementVehicle) {
  if (!value) return "Needs staff review";
  return {
    "small-purchase": "Small Purchase",
    rfp: "Request for Proposals (RFP)",
    exemption: "Exemption",
    "bid-list": "Bid List",
    unsure: "Unsure — needs staff review",
  }[value];
}

function agreementTypeLabel(value: AgreementType) {
  if (!value) return "Needs staff review";
  return {
    contract: "Contract",
    loa: "Letter of Agreement",
    moa: "Memorandum of Agreement (MOA)",
    mou: "Memorandum of Understanding (MOU)",
    unsure: "Unsure — needs staff review",
  }[value];
}

function alohaAccessLabel(value: AlohaAccess) {
  if (!value) return "Needs staff review";
  return {
    authorized: "Authorized poster",
    viewer: "Viewer access only",
    unsure: "Unsure — confirm with an HTDC administrator",
  }[value];
}

function recordBasisLabel(value: Spo010State["recordBasis"]) {
  if (!value) return "Needs staff review";
  return {
    under5: "Under $5,000",
    fiveToFifteen: "$5,000 to under $15,000",
    contract: "SPO price or vendor list",
    unsure: "Unsure — needs staff review",
  }[value];
}

function preparedInformation(data: AppState) {
  const lines = [
    "HTDC procurement preparation aid",
    `Form workflow: ${data.formType === "spo010" ? "SPO-010" : "SPO-10A"}`,
    `Purchase type: ${purchaseTypeLabel(data.intake.purchaseType)}`,
    `Procurement vehicle: ${procurementVehicleLabel(data.intake.procurementVehicle)}`,
    `Expected agreement type: ${agreementTypeLabel(data.intake.agreementType)}`,
    `Expected aggregate amount: ${data.intake.aggregateAmount ? money(data.intake.aggregateAmount) : "Not answered"}`,
    `Aloha eBuy posting access: ${alohaAccessLabel(data.intake.alohaAccess)}`,
    "",
    "Preparation aid only — this text does not approve, submit, post, or complete a procurement.",
    "",
  ];

  if (data.formType === "spo010") {
    const form = data.spo010;
    lines.push(
      `Agency: ${form.agency || "Not answered"}`,
      `Purchase number type: ${form.paymentType || "Not provided (optional)"}`,
      `Purchase number: ${form.paymentNumber || "Not provided (optional)"}`,
      `Record date: ${prettyDate(form.procurementDate)}`,
      `Project / requisition / work order: ${form.projectNumber || "Not provided (optional)"}`,
      `SPO-010 field 5 record basis: ${recordBasisLabel(form.recordBasis)}`,
      `SPO contract number: ${form.contractNumber || "Not applicable or not answered"}`,
      `Part A description: ${form.description || "Not answered"}`,
      `Written quotes recorded: ${form.quoteCount}`,
    );
    form.quotes.slice(0, form.quoteCount).forEach((quote, index) => {
      lines.push(`Quote ${index + 1}: ${quote.vendor || "Not answered"} | ${quote.representative || "Not answered"} | ${quote.phone || "Not answered"} | ${prettyDate(quote.date)} | ${money(quote.amount)}`);
    });
    lines.push(
      `Selected quote: ${form.awardIndex === null ? "Not answered" : form.quotes[form.awardIndex]?.vendor || `Quote ${form.awardIndex + 1}`}`,
      `Lowest acceptable quote: ${form.lowestResponsive === "yes" ? "Yes" : form.lowestResponsive === "no" ? "No" : "Not answered"}`,
      `Part C justification: ${form.fewerQuotesJustification || "Not applicable or not answered"}`,
      `Part D determination: ${form.nonLowestJustification || "Not applicable or not answered"}`,
      `Employee printed name: ${form.employeeName || "Not answered"}`,
      `Employee signature date: ${prettyDate(form.employeeDate)}`,
      `Procurement officer printed name: ${form.officerName || "Not answered"}`,
      `Procurement officer signature date: ${prettyDate(form.officerDate)}`,
    );
  } else {
    const form = data.spo10a;
    lines.push(
      `Quotation use: ${form.mode === "request" ? "Vendor request" : form.mode === "completed" ? "Vendor response" : "Not answered"}`,
      `Form date: ${prettyDate(form.date)}`,
      `Vendor company: ${form.company || "Not answered"}`,
      `Vendor phone: ${form.vendorPhone || "Not answered"}`,
      `Vendor fax: ${form.vendorFax || "Not answered"}`,
      `Vendor address: ${[form.vendorAddress, form.vendorCityStateZip].filter(Boolean).join(", ") || "Not answered"}`,
      `Vendor representative: ${form.vendorRepresentative || "Not answered"}`,
      `Requirement: ${form.specification || (form.specificationMode === "attached" ? "See attachment" : "Not answered")}`,
      `Return methods: ${form.returnMethods.join(", ") || "Not answered"}`,
      `Quotation due: ${prettyDate(form.quoteDueDate)} ${form.quoteDueTime || ""}`.trim(),
      `Requesting agency: ${form.departmentAgency || "Not answered"}`,
      `Agency address: ${[form.agencyAddress, form.agencyCityStateZip].filter(Boolean).join(", ") || "Not answered"}`,
      `Contact: ${form.contactPerson || "Not answered"} | ${form.agencyPhone || "No phone"} | ${form.agencyEmail || "No email"} | ${form.agencyFax || "No fax"}`,
    );
    form.items.filter((item) => item.description || item.quantity || item.unitPrice).forEach((item, index) => {
      lines.push(`Item ${index + 1}: ${item.itemNo || "—"} | ${item.description || "Not answered"} | qty ${item.quantity || "—"} | ${money(item.unitPrice)}`);
    });
    lines.push(
      `Additional terms: ${form.additionalTerms || "Not answered"}`,
      `Shipping / handling: ${form.shippingHandling ? money(form.shippingHandling) : "Not answered"}`,
      `State tax: ${form.stateTax ? money(form.stateTax) : "Not answered"}`,
      `Calculated total: ${money(quoteTotal(form))}`,
      `Quote number: ${form.quoteNumber || "Not answered"}`,
      `Prices firm for: ${form.priceFirmDays ? `${form.priceFirmDays} days` : "Not answered"}`,
      `Vendor signer: ${form.vendorSignerName || "Not answered"}`,
      `Vendor signature date: ${prettyDate(form.vendorSignerDate)}`,
      `Vendor signer title: ${form.vendorSignerTitle || "Not answered"}`,
    );
  }
  return lines.join("\n");
}

function Choice({
  label,
  detail,
  selected,
  onClick,
  shortcut,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  onClick: () => void;
  shortcut?: string;
}) {
  return (
    <button
      type="button"
      className={`choice ${selected ? "selected" : ""}`}
      onClick={onClick}
      aria-pressed={selected}
    >
      {shortcut && <span className="shortcut">{shortcut}</span>}
      <span className="choice-copy">
        <strong>{label}</strong>
        {detail && <span>{detail}</span>}
      </span>
      <span className="choice-check" aria-hidden="true">{selected ? "✓" : ""}</span>
    </button>
  );
}

function Field({
  label,
  hint,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: React.ReactNode;
}) {
  const generatedId = useId();
  const inputId = props.id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  return (
    <label className={`field ${className}`}>
      <span className="field-label">{label}</span>
      <input {...props} id={inputId} aria-describedby={props["aria-describedby"] ?? hintId} />
      {hint && <span className="field-hint" id={hintId} aria-live="polite">{hint}</span>}
    </label>
  );
}

function TextArea({
  label,
  hint,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: React.ReactNode;
}) {
  const generatedId = useId();
  const inputId = props.id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <textarea {...props} id={inputId} aria-describedby={props["aria-describedby"] ?? hintId} />
      {hint && <span className="field-hint" id={hintId} aria-live="polite">{hint}</span>}
    </label>
  );
}

function VendorShortcut({ value, onSelect }: { value: string; onSelect: (vendor: VendorChoice) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pickerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const selectedSuggestedVendor = SPO_VENDOR_NAME_SET.has(value);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredGroups = useMemo(() => SPO_VENDOR_GROUPS.map((group, groupIndex) => ({
    ...group,
    groupIndex,
    vendors: group.vendors.map((vendor, vendorIndex) => ({ ...vendor, vendorIndex })).filter((vendor) => {
      if (!normalizedQuery) return true;
      return `${vendor.name} ${group.contract} ${group.subject} ${group.island}`.toLocaleLowerCase().includes(normalizedQuery);
    }),
  })).filter((group) => group.vendors.length > 0), [normalizedQuery]);
  const resultCount = filteredGroups.reduce((total, group) => total + group.vendors.length, 0);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function closePicker() {
    setOpen(false);
    setQuery("");
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function moveOptionFocus(event: React.KeyboardEvent, direction: 1 | -1) {
    event.preventDefault();
    const options = [...(pickerRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    if (!options.length) return;
    const current = options.indexOf(document.activeElement as HTMLElement);
    const nextIndex = current < 0 ? (direction > 0 ? 0 : options.length - 1) : (current + direction + options.length) % options.length;
    options[nextIndex].focus();
  }

  return (
    <div className="vendor-shortcut">
      <span className="field-label" id={`${listboxId}-label`}>Choose from a current State contract list (optional)</span>
      <div className={`vendor-picker ${open ? "open" : ""}`} ref={pickerRef}>
        <button
          ref={triggerRef}
          type="button"
          className="vendor-picker-trigger"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-labelledby={`${listboxId}-label ${listboxId}-value`}
          aria-controls={listboxId}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={(event) => { if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); } }}
        >
          <span id={`${listboxId}-value`}>{selectedSuggestedVendor ? value : "Search or browse contract vendors"}</span>
          <span className="vendor-picker-arrow" aria-hidden="true">⌄</span>
        </button>
        {open && (
          <div className="vendor-picker-menu">
            <div className="vendor-picker-search">
              <input ref={searchRef} type="search" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "ArrowDown") moveOptionFocus(event, 1); }} placeholder="Search vendor, contract, service, or island" aria-label="Search current State contract vendors" />
              <span aria-live="polite">{resultCount} contract entr{resultCount === 1 ? "y" : "ies"}</span>
            </div>
            <div className="vendor-picker-results" id={listboxId} role="listbox" aria-labelledby={`${listboxId}-label`} onKeyDown={(event) => { if (event.key === "ArrowDown") moveOptionFocus(event, 1); if (event.key === "ArrowUp") moveOptionFocus(event, -1); }}>
              <button type="button" className="vendor-manual-option" role="option" aria-selected={!selectedSuggestedVendor} onClick={closePicker}>
                <strong>Enter a vendor manually</strong><small>Close this list and use the company field below.</small>
              </button>
              {filteredGroups.map((group) => (
                <section className="vendor-contract-group" aria-label={`${group.contract} ${group.subject}`} key={`${group.url}-${group.groupIndex}`}>
                  <header><strong>{group.contract} · {group.subject}</strong><span>{group.island}</span><a href={group.url} target="_blank" rel="noreferrer">Open official contract ↗</a></header>
                  {group.vendors.map((vendor) => {
                    const optionId = `${group.groupIndex}:${vendor.vendorIndex}`;
                    const selected = SPO_VENDOR_OPTION_BY_ID.get(optionId)?.name === value;
                    return (
                      <button type="button" role="option" aria-selected={selected} className={selected ? "selected" : ""} onClick={() => { onSelect(vendor); closePicker(); }} key={optionId}>
                        <strong>{vendor.name}</strong>
                        {(vendor.address || vendor.cityStateZip) && <small>{[vendor.address, vendor.cityStateZip].filter(Boolean).join(" · ")}</small>}
                        {selected && <span aria-hidden="true">✓</span>}
                      </button>
                    );
                  })}
                </section>
              ))}
              {resultCount === 0 && <div className="vendor-picker-empty"><strong>No matching contract vendors</strong><span>Try a shorter search or enter the vendor manually below.</span></div>}
            </div>
          </div>
        )}
      </div>
      <span className="vendor-shortcut-help">
        <span><b>{SPO_VENDOR_SOURCE_COUNT} official contract documents</b> · {SPO_VENDOR_ENTRY_COUNT} contract/vendor entries · {SPO_VENDOR_NAMES.length} unique display names · refreshed {SPO_VENDOR_DATA_REFRESHED_AT}. The 282 count includes the same vendor appearing on more than one contract; those source entries are intentionally preserved.</span>
        <a href={SPO_VENDOR_INDEX_URL} target="_blank" rel="noreferrer">Open the State&apos;s source index ↗</a>
      </span>
    </div>
  );
}

export default function Home() {
  const [data, setData] = useState<AppState>(createInitialState);
  const [stepIndex, setStepIndex] = useState(0);
  const [furthestStepIndex, setFurthestStepIndex] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState("");
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [returnToReviewAfterEdit, setReturnToReviewAfterEdit] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState("");
  const [savedDrafts, setSavedDrafts] = useState<StoredDraft[]>([]);
  const [draftManagerOpen, setDraftManagerOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [renamingDraftId, setRenamingDraftId] = useState("");
  const [draftNameValue, setDraftNameValue] = useState("");
  const [storageError, setStorageError] = useState("");
  const [showDirectFormChoice, setShowDirectFormChoice] = useState(false);
  const draftDialogRef = useRef<HTMLElement>(null);
  const draftTriggerRef = useRef<HTMLButtonElement>(null);
  const draftImportRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let collection = readDraftCollection();
    try {
      if (!collection) {
        const legacySaved = window.localStorage.getItem(LEGACY_DRAFT_KEY);
        const draft = blankDraft();
        if (legacySaved) {
          draft.data = normalizeAppState(JSON.parse(legacySaved) as Partial<AppState> & Partial<Spo010State>);
          draft.title = draftTitle(draft.data);
        }
        collection = { activeDraftId: draft.id, drafts: [draft] };
        const migrated = writeDraftCollection(collection);
        if (!migrated) window.setTimeout(() => setStorageError("Local saving is unavailable in this browser. Export your draft before leaving this page."), 0);
        else if (legacySaved) window.localStorage.removeItem(LEGACY_DRAFT_KEY);
      }
    } catch {
      const draft = blankDraft();
      collection = { activeDraftId: draft.id, drafts: [draft] };
      if (!writeDraftCollection(collection)) window.setTimeout(() => setStorageError("Local saving is unavailable in this browser. Export your draft before leaving this page."), 0);
    }
    const restoredCollection = collection ?? { activeDraftId: "", drafts: [] };
    const restored = restoredCollection.drafts.find((draft) => draft.id === restoredCollection.activeDraftId)
      ?? restoredCollection.drafts[0];
    window.setTimeout(() => {
      if (restored) {
        setData(restored.data);
        setStepIndex(restored.stepIndex);
        setFurthestStepIndex(Math.max(restored.stepIndex, restored.furthestStepIndex));
        setActiveDraftId(restored.id);
      }
      setSavedDrafts(restoredCollection.drafts);
      setHydrated(true);
    }, 0);
  }, []);

  useEffect(() => {
    if (!hydrated || !activeDraftId) return;
    const collection = readDraftCollection();
    if (!collection) return;
    const updatedAt = new Date().toISOString();
    const existingDraft = collection.drafts.find((draft) => draft.id === activeDraftId);
    const currentDraft: StoredDraft = {
      id: activeDraftId,
      title: draftTitle(data),
      customName: existingDraft?.customName,
      updatedAt,
      data,
      stepIndex,
      furthestStepIndex,
    };
    const drafts = collection.drafts.some((draft) => draft.id === activeDraftId)
      ? collection.drafts.map((draft) => draft.id === activeDraftId ? currentDraft : draft)
      : [...collection.drafts, currentDraft];
    const saved = writeDraftCollection({ activeDraftId, drafts });
    window.setTimeout(() => setStorageError(saved ? "" : "This form could not be auto-saved. Browser storage may be full or blocked. Export a backup now."), 0);
  }, [data, stepIndex, furthestStepIndex, hydrated, activeDraftId]);

  useEffect(() => {
    if (!draftManagerOpen) return;
    const previousOverflow = document.body.style.overflow;
    const returnFocusTarget = draftTriggerRef.current;
    document.body.style.overflow = "hidden";
    const dialog = draftDialogRef.current;
    const focusable = () => [...(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled])') ?? [])];
    window.requestAnimationFrame(() => focusable()[0]?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setDraftManagerOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const controls = focusable();
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      window.requestAnimationFrame(() => returnFocusTarget?.focus());
    };
  }, [draftManagerOpen]);

  const s10 = data.spo010;
  const s10a = data.spo10a;
  const intake = data.intake;
  const steps = useMemo(() => {
    const preparationSteps = ["welcome", "purchase-type", "procurement-vehicle", "agreement-type", "purchase-amount", "route-summary"];
    const entrySteps = data.entryMode === "direct" && data.formType
      ? ["welcome", "purchase-type", "procurement-vehicle", "agreement-type", "purchase-amount"]
      : preparationSteps;
    if (data.formType === "spo010") {
      const quoteSteps = Array.from(
        { length: Math.max(1, s10.quoteCount) },
        (_, index) => `quote-${index}`,
      );
      return [
        ...entrySteps,
        "agency",
        "payment",
        "date",
        "project",
        "description",
        "quote-count",
        ...quoteSteps,
        "award",
        "lowest",
        ...(s10.quoteCount < 3 ? ["part-c"] : []),
        ...(s10.lowestResponsive === "no" ? ["part-d"] : []),
        "signatures",
        "aloha-access",
        "review",
      ];
    }
    if (data.formType === "spo10a") {
      return [
        ...entrySteps,
        "10a-mode",
        "10a-vendor",
        "10a-specification",
        "10a-return",
        "10a-agency",
        ...(s10a.mode === "completed" ? ["10a-items", "10a-costs", "10a-signature"] : []),
        "aloha-access",
        "10a-review",
      ];
    }
    return preparationSteps;
  }, [data.entryMode, data.formType, s10.quoteCount, s10.lowestResponsive, s10a.mode]);

  const step = steps[stepIndex];
  const quoteStepIndex = step?.startsWith("quote-") ? Number(step.split("-")[1]) : -1;
  const today = hawaiiDateToday();
  const activeQuotes = s10.quotes.slice(0, s10.quoteCount);
  const selectedQuote = s10.awardIndex === null ? null : s10.quotes[s10.awardIndex];
  const lowestQuote = activeQuotes
    .map((quote, index) => ({ quote, index, amount: cleanAmount(quote.amount) }))
    .filter((item) => Number.isFinite(item.amount) && item.amount > 0)
    .sort((a, b) => a.amount - b.amount)[0];

  function updateIntake<K extends keyof IntakeState>(key: K, value: IntakeState[K]) {
    setData((current) => ({
      ...current,
      intake: { ...current.intake, [key]: value },
    }));
    setError("");
  }

  function beginForm(value: Exclude<FormType, "">) {
    setData((current) => ({
      ...current,
      entryMode: "guided",
      formType: value,
    }));
    setError("");
    setFurthestStepIndex((current) => Math.max(current, 6));
    setStepIndex(6);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startGuidedCheck() {
    setShowDirectFormChoice(false);
    setData((current) => ({ ...current, entryMode: "guided" }));
    setError("");
    setFurthestStepIndex((current) => Math.max(current, 1));
    setStepIndex(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startDirectForm(value: Exclude<FormType, "">) {
    setShowDirectFormChoice(false);
    setData((current) => ({
      ...current,
      entryMode: "direct",
      formType: value,
      spo010: value === "spo010"
        ? { ...current.spo010, recordBasis: "", contractNumber: "" }
        : current.spo010,
    }));
    setError("");
    setFurthestStepIndex(1);
    setStepIndex(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectRecordBasis(value: Exclude<Spo010State["recordBasis"], "">) {
    setData((current) => ({
      ...current,
      spo010: {
        ...current.spo010,
        recordBasis: value,
        contractNumber: value === "contract" ? current.spo010.contractNumber : "",
      },
    }));
    setError("");
  }

  function update010<K extends keyof Spo010State>(key: K, value: Spo010State[K]) {
    setData((current) => ({ ...current, spo010: { ...current.spo010, [key]: value } }));
    setError("");
  }

  function update10a<K extends keyof Spo10aState>(key: K, value: Spo10aState[K]) {
    setData((current) => ({ ...current, spo10a: { ...current.spo10a, [key]: value } }));
    setError("");
  }

  function select10aVendor(vendor: VendorChoice) {
    setData((current) => ({
      ...current,
      spo10a: {
        ...current.spo10a,
        company: vendor.name,
        vendorAddress: vendor.address,
        vendorCityStateZip: vendor.cityStateZip,
      },
    }));
    setError("");
  }

  function updateQuote(index: number, key: keyof Quote, value: string) {
    setData((current) => {
      const quotes = [...current.spo010.quotes];
      quotes[index] = { ...quotes[index], [key]: value };
      return { ...current, spo010: { ...current.spo010, quotes } };
    });
    setError("");
  }

  function updateItem(index: number, key: keyof Spo10aItem, value: string) {
    setData((current) => {
      const items = [...current.spo10a.items];
      items[index] = { ...items[index], [key]: value };
      return { ...current, spo10a: { ...current.spo10a, items } };
    });
    setError("");
  }

  function toggleReturnMethod(method: ReturnMethod) {
    update10a(
      "returnMethods",
      s10a.returnMethods.includes(method)
        ? s10a.returnMethods.filter((value) => value !== method)
        : [...s10a.returnMethods, method],
    );
  }

  function validationMessage() {
    if (step === "purchase-type" && !intake.purchaseType) return "Choose goods, services, or both.";
    if (step === "procurement-vehicle" && !intake.procurementVehicle) return "Choose the procurement vehicle, or select Unsure.";
    if (step === "agreement-type" && !intake.agreementType) return "Choose the expected agreement type, or select Unsure.";
    if (step === "purchase-amount" && (!intake.aggregateAmount.trim() || !(cleanAmount(intake.aggregateAmount) >= 0))) return "Enter the expected aggregate amount.";
    if (step === "aloha-access" && !intake.alohaAccess) return "Choose your Aloha eBuy access level, or select Unsure.";
    if (step === "agency") {
      if (s10.agency.trim().length < 2) return "Enter the agency or department name.";
      if (s10.agency.length > 45) return "Shorten the agency name so it fits field 1 on the official form.";
      if (s10.recordBasis === "contract" && !s10.contractNumber.trim()) return "Enter and verify the SPO price or vendor list contract number.";
    }
    if (step === "payment") {
      if (s10.paymentNumber.length > 24) return "Shorten the PO or pCard number so it fits field 2.";
    }
    if (step === "date" && !s10.procurementDate) return "Enter the procurement record date.";
    if (step === "project") {
      if (s10.projectNumber.length > 28) return "Shorten the project number so it fits field 4.";
    }
    if (step === "description" && s10.description.trim().length < 20) return "Add a specific description of at least 20 characters.";
    if (quoteStepIndex >= 0) {
      const quote = s10.quotes[quoteStepIndex];
      if (!quote.vendor.trim()) return "Enter the vendor or company name.";
      if (quote.vendor.length > 80) return `Quote ${quoteStepIndex + 1} vendor name is too long for its two-line table cell. Use the legal name shown on the quote, shortened only if the quote itself uses that form.`;
      if (!quote.representative.trim()) return "Enter the representative name.";
      if (quote.representative.length > 60) return `Quote ${quoteStepIndex + 1} representative name is too long for the table cell.`;
      if (quote.phone.replace(/\D/g, "").length < 7) return "Enter a complete phone number.";
      if (!quote.date) return "Enter the date of the written quote.";
      if (s10.procurementDate && quote.date > s10.procurementDate) return `Quote ${quoteStepIndex + 1} is dated after the procurement record date. Correct one of those dates before continuing.`;
      const quotedAmount = cleanAmount(quote.amount);
      if (!(quotedAmount > 0)) return "Enter a valid quoted amount.";
      const limit = s10.recordBasis === "under5" ? 5_000 : s10.recordBasis === "fiveToFifteen" ? 15_000 : 0;
      if (limit && quotedAmount >= limit) {
        return `This purchase type must stay below ${money(limit)}. Enter a lower quote or use the procurement method required for purchases at or above that amount.`;
      }
    }
    if (step === "award" && s10.awardIndex === null) return "Choose the vendor receiving the award.";
    if (step === "lowest" && !s10.lowestResponsive) return "Confirm whether the awardee is the lowest acceptable vendor.";
    if (step === "part-c" && s10.fewerQuotesJustification.trim().length < 20) return "Explain the efforts made and why fewer than three quotes were obtained.";
    if (step === "part-d" && s10.nonLowestJustification.trim().length < 20) return "Document the objective reason for selecting another vendor.";
    if (step === "signatures") {
      if (!s10.employeeName.trim()) return "Enter the employee's printed name.";
      if (s10.employeeName.length > 30) return "Shorten the employee printed name so it fits the form.";
      if (!s10.officerName.trim()) return "Enter the procurement officer's printed name.";
      if (s10.officerName.length > 40) return "Shorten the procurement officer printed name so it fits the form.";
      if (s10.employeeSignature.length > 45) return "Shorten the employee electronic signature so it fits field 15.";
      if (s10.officerSignature.length > 45) return "Shorten the procurement officer electronic signature so it fits field 16.";
      if (s10.employeeSignature.trim() && !s10.employeeDate) return "Enter the employee signature date, or clear the electronic signature.";
      if (s10.employeeDate && !s10.employeeSignature.trim()) return "Enter the employee electronic signature, or clear its date.";
      if (s10.officerSignature.trim() && !s10.officerDate) return "Enter the procurement officer signature date, or clear the electronic signature.";
      if (s10.officerDate && !s10.officerSignature.trim()) return "Enter the procurement officer electronic signature, or clear its date.";
    }
    if (step === "10a-mode" && !s10a.mode) return "Choose whether this is a request or a completed vendor response.";
    if (step === "10a-vendor") {
      if (!s10a.date) return "Enter the form date.";
      if (s10a.mode === "completed" && !s10a.company.trim()) return "Enter the vendor company name.";
      if (s10a.company.length > 60) return "The vendor company name is too long for field 2. Confirm the legal name and shorten only if the written quote uses an accepted short form.";
      if (s10a.vendorAddress.length > 55 || s10a.vendorCityStateZip.length > 38) return "Shorten the vendor address fields so they fit the official form.";
      if (s10a.mode === "completed" && !s10a.vendorRepresentative.trim()) return "Enter the vendor representative name.";
    }
    if (step === "10a-specification") {
      if (!s10a.specificationMode) return "Choose whether the requirement is described here or in an attachment.";
      if (s10a.specificationMode === "describe" && s10a.specification.trim().length < 20) return "Describe the requirement in at least 20 characters.";
    }
    if (step === "10a-return") {
      if (!s10a.returnMethods.length) return "Choose at least one way the vendor may return the quotation.";
      if (!s10a.quoteDueDate || !s10a.quoteDueTime) return "Enter both the quotation due date and time.";
    }
    if (step === "10a-agency") {
      if (!s10a.departmentAgency.trim()) return "Enter the department or agency name.";
      if (s10a.departmentAgency.length > 70) return "Shorten the department or agency name so it fits field 9.";
      if (!s10a.agencyAddress.trim() || !s10a.agencyCityStateZip.trim()) return "Enter the agency mailing address and city, state, and ZIP.";
      if (!s10a.contactPerson.trim()) return "Enter the contact person.";
      if (!s10a.agencyPhone.trim() && !s10a.agencyEmail.trim()) return "Enter at least a contact phone number or e-mail address.";
      if (s10a.returnMethods.includes("email") && !s10a.agencyEmail.includes("@")) return "Enter a complete e-mail address because e-mail return is selected.";
      if (s10a.returnMethods.includes("fax") && !s10a.agencyFax.trim()) return "Enter a fax number because fax return is selected.";
    }
    if (step === "10a-items") {
      const startedItems = s10a.items.filter((item) => item.description.trim() || item.quantity.trim() || item.unitPrice.trim());
      if (!startedItems.length) return "Enter at least one quoted item.";
      if (startedItems.some((item) => !item.description.trim() || !(cleanAmount(item.quantity) > 0) || !(cleanAmount(item.unitPrice) >= 0))) return "Complete the description, quantity, and unit price for each quoted item.";
    }
    if (step === "10a-signature") {
      if (!s10a.vendorSignerTitle.trim()) return "Enter the vendor representative title.";
      if (s10a.vendorSignerTitle.length > 45) return "Shorten the title so it fits below field 25.";
      if (s10a.vendorSignerName.length > 45) return "Shorten the vendor electronic signature so it fits field 25.";
      if (s10a.vendorSignerName.trim() && !s10a.vendorSignerDate) return "Enter the vendor signature date, or clear the electronic signature.";
      if (s10a.vendorSignerDate && !s10a.vendorSignerName.trim()) return "Enter the vendor electronic signature, or clear its date.";
    }
    return "";
  }

  function next() {
    const message = validationMessage();
    if (message) {
      setError(message);
      window.requestAnimationFrame(() => {
        const target = document.querySelector<HTMLElement>('.answer-area [aria-invalid="true"], .answer-area input, .answer-area textarea, .answer-area button');
        (target ?? errorRef.current)?.focus();
      });
      return;
    }
    setError("");
    if (returnToReviewAfterEdit) {
      const reviewIndex = steps.findIndex((item) => item === "review" || item === "10a-review");
      setReturnToReviewAfterEdit(false);
      if (reviewIndex >= 0) {
        setFurthestStepIndex((current) => Math.max(current, reviewIndex));
        setStepIndex(reviewIndex);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }
    const nextIndex = Math.min(stepIndex + 1, steps.length - 1);
    setFurthestStepIndex((current) => Math.max(current, nextIndex));
    setStepIndex(nextIndex);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function back() {
    setError("");
    setReturnToReviewAfterEdit(false);
    setStepIndex((current) => Math.max(current - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function editStep(target: string) {
    const targetIndex = steps.indexOf(target);
    if (targetIndex < 0) return;
    setError("");
    setReturnToReviewAfterEdit(!["category", "quote-count", "lowest"].includes(target));
    setStepIndex(targetIndex);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigateTimeline(targetIndex: number) {
    if (targetIndex < 0 || targetIndex > Math.min(furthestStepIndex, steps.length - 1)) return;
    setError("");
    setReturnToReviewAfterEdit(false);
    setStepIndex(targetIndex);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function persistActiveDraft() {
    const collection = readDraftCollection();
    if (!collection || !activeDraftId) return collection;
    const existingDraft = collection.drafts.find((draft) => draft.id === activeDraftId);
    const currentDraft: StoredDraft = {
      id: activeDraftId,
      title: draftTitle(data),
      customName: existingDraft?.customName,
      updatedAt: new Date().toISOString(),
      data,
      stepIndex,
      furthestStepIndex,
    };
    const drafts = collection.drafts.map((draft) => draft.id === activeDraftId ? currentDraft : draft);
    const updated = { activeDraftId, drafts };
    writeDraftCollection(updated);
    return updated;
  }

  function openDraftManager() {
    const collection = persistActiveDraft() ?? readDraftCollection();
    if (collection) setSavedDrafts(collection.drafts);
    setRenamingDraftId("");
    setDraftNameValue("");
    setDraftManagerOpen(true);
  }

  function beginRenameDraft(draft: StoredDraft) {
    setRenamingDraftId(draft.id);
    setDraftNameValue(draft.customName ?? "");
  }

  function saveDraftName(draftId: string) {
    const collection = persistActiveDraft() ?? readDraftCollection();
    if (!collection) return;
    const customName = draftNameValue.trim().slice(0, 80);
    const drafts = collection.drafts.map((draft) => draft.id === draftId ? {
      ...draft,
      customName: customName || undefined,
      updatedAt: new Date().toISOString(),
    } : draft);
    writeDraftCollection({ ...collection, drafts });
    setSavedDrafts(drafts);
    setRenamingDraftId("");
    setDraftNameValue("");
  }

  function startNewForm() {
    const collection = persistActiveDraft() ?? { activeDraftId: "", drafts: [] };
    if (collection.drafts.length >= 20) {
      setStorageError("This browser already has 20 forms. Export or delete one before starting another.");
      setDraftManagerOpen(true);
      return;
    }
    const draft = blankDraft();
    const updated = { activeDraftId: draft.id, drafts: [...collection.drafts, draft] };
    writeDraftCollection(updated);
    setActiveDraftId(draft.id);
    setSavedDrafts(updated.drafts);
    setData(draft.data);
    setStepIndex(0);
    setFurthestStepIndex(0);
    setError("");
    setPdfError("");
    setReturnToReviewAfterEdit(false);
    setShowDirectFormChoice(false);
    setRenamingDraftId("");
    setDraftManagerOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function exportDrafts() {
    const collection = persistActiveDraft() ?? readDraftCollection();
    if (!collection) return;
    const payload = JSON.stringify({ schema: "htdc-small-purchase-drafts", version: 2, exportedAt: new Date().toISOString(), collection }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `htdc-small-purchase-drafts-${hawaiiDateToday()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importDrafts(file: File) {
    try {
      const parsed = JSON.parse(await file.text()) as { schema?: string; version?: number; collection?: Partial<DraftCollection> };
      if (parsed.schema !== "htdc-small-purchase-drafts" || parsed.version !== 2 || !Array.isArray(parsed.collection?.drafts)) throw new Error("Unsupported backup format");
      const current = persistActiveDraft() ?? readDraftCollection() ?? { activeDraftId: "", drafts: [] };
      const incoming = parsed.collection.drafts.slice(0, 20).map((draft) => {
        const legacyWorkflow = !(draft.data as Partial<AppState> | undefined)?.intake;
        return {
          ...draft,
          id: createDraftId(),
          title: draft.title || "Imported form",
          customName: typeof draft.customName === "string" ? draft.customName.slice(0, 80) : undefined,
          updatedAt: new Date().toISOString(),
          data: normalizeAppState(draft.data as LegacyDraftData),
          stepIndex: legacyWorkflow ? 0 : Math.max(0, Number(draft.stepIndex) || 0),
          furthestStepIndex: legacyWorkflow ? 0 : Math.max(0, Number(draft.furthestStepIndex) || 0),
        };
      }) as StoredDraft[];
      const drafts = [...current.drafts, ...incoming].slice(0, 20);
      const updated = { activeDraftId: current.activeDraftId || drafts[0]?.id || "", drafts };
      if (!writeDraftCollection(updated)) throw new Error("Browser storage is unavailable");
      setSavedDrafts(drafts);
      setStorageError("");
    } catch {
      setStorageError("That backup could not be imported. Choose a version 2 JSON backup exported by this site.");
    } finally {
      if (draftImportRef.current) draftImportRef.current.value = "";
    }
  }

  function openDraft(draftId: string) {
    const collection = persistActiveDraft() ?? readDraftCollection();
    const draft = collection?.drafts.find((item) => item.id === draftId);
    if (!collection || !draft) return;
    const updated = { ...collection, activeDraftId: draft.id };
    writeDraftCollection(updated);
    setActiveDraftId(draft.id);
    setSavedDrafts(updated.drafts);
    setData(draft.data);
    setStepIndex(draft.stepIndex);
    setFurthestStepIndex(Math.max(draft.stepIndex, draft.furthestStepIndex));
    setError("");
    setPdfError("");
    setReturnToReviewAfterEdit(false);
    setRenamingDraftId("");
    setDraftManagerOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteDraft(draftId: string) {
    if (!window.confirm("Delete this form from this browser? This cannot be undone.")) return;
    const collection = persistActiveDraft() ?? readDraftCollection();
    if (!collection) return;
    let drafts = collection.drafts.filter((draft) => draft.id !== draftId);
    if (!drafts.length) drafts = [blankDraft()];
    const nextActiveId = draftId === activeDraftId ? drafts[0].id : activeDraftId;
    const nextActive = drafts.find((draft) => draft.id === nextActiveId) ?? drafts[0];
    const updated = { activeDraftId: nextActive.id, drafts };
    writeDraftCollection(updated);
    setSavedDrafts(drafts);
    if (draftId === activeDraftId) {
      setActiveDraftId(nextActive.id);
      setData(nextActive.data);
      setStepIndex(nextActive.stepIndex);
      setFurthestStepIndex(Math.max(nextActive.stepIndex, nextActive.furthestStepIndex));
      setError("");
      setPdfError("");
      setReturnToReviewAfterEdit(false);
    }
  }

  function requestReset() {
    setDraftManagerOpen(false);
    setResetConfirmOpen(true);
  }

  function reset() {
    const draft = blankDraft();
    const collection = { activeDraftId: draft.id, drafts: [draft] };
    try {
      window.localStorage.removeItem(DRAFT_LIBRARY_KEY);
      window.localStorage.removeItem(PREVIOUS_DRAFT_LIBRARY_KEY);
      window.localStorage.removeItem(LEGACY_DRAFT_KEY);
    } catch {
      // Continue clearing in-memory data even when browser storage is unavailable.
    }
    const saved = writeDraftCollection(collection);
    setData(draft.data);
    setStepIndex(0);
    setFurthestStepIndex(0);
    setActiveDraftId(draft.id);
    setSavedDrafts([draft]);
    setError("");
    setPdfError("");
    setStorageError(saved ? "" : "The form was cleared in this tab, but browser storage could not be updated. Clear this site's browser data before leaving.");
    setReturnToReviewAfterEdit(false);
    setShowDirectFormChoice(false);
    setDraftManagerOpen(false);
    setResetConfirmOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function downloadFilledPdf() {
    setGeneratingPdf(true);
    setPdfError("");
    try {
      const bytes = data.formType === "spo10a"
        ? await import("./spo10a-pdf").then(({ generateSpo10aPdf }) => generateSpo10aPdf(s10a))
        : await import("./spo010-pdf").then(({ generateSpo010Pdf }) => generateSpo010Pdf({ ...s10, recordBasis: s10.recordBasis || undefined }));
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const name = data.formType === "spo10a"
        ? s10a.company || s10a.departmentAgency || "Request"
        : (s10.awardIndex === null ? "" : s10.quotes[s10.awardIndex]?.vendor) || s10.projectNumber || "Request";
      const formDate = (data.formType === "spo10a" ? s10a.date : s10.procurementDate) || today;
      const safeName = name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "Request";
      link.href = url;
      link.download = `${data.formType === "spo10a" ? "SPO-10A" : "SPO-010"}_${safeName}_${formDate}.pdf`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (downloadError) {
      setPdfError(downloadError instanceof Error ? downloadError.message : "The filled PDF could not be generated. Please try again.");
    } finally {
      setGeneratingPdf(false);
    }
  }

  async function copyPreparedInformation() {
    const text = preparedInformation(data);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        textArea.remove();
      }
      setCopyStatus("Prepared information copied");
      window.setTimeout(() => setCopyStatus(""), 2500);
    } catch {
      setCopyStatus("Copy was unavailable. Download the prepared PDF or export the saved form instead.");
    }
  }

  const dateWarnings = activeQuotes.map((quote, index) => {
    if (!quote.date || !s10.procurementDate) return "";
    return quote.date > s10.procurementDate ? `Quote ${index + 1} is dated after the procurement record date.` : "";
  }).filter(Boolean);

  const staffReviewItems = [
    !intake.purchaseType ? "Purchase type has not been confirmed." : "",
    !intake.aggregateAmount ? "Expected aggregate amount has not been entered." : "",
    !intake.procurementVehicle || intake.procurementVehicle === "unsure" ? "Procurement vehicle still needs staff review." : "",
    !intake.agreementType || intake.agreementType === "unsure" ? "Expected agreement type still needs staff review." : "",
    !intake.alohaAccess || intake.alohaAccess === "unsure" ? "Aloha eBuy posting access still needs administrator confirmation." : "",
    data.formType === "spo010" && (!s10.recordBasis || s10.recordBasis === "unsure") ? "SPO-010 field 5 is unanswered and should be confirmed before use." : "",
  ].filter(Boolean);

  function renderStep() {
    if (step === "welcome") {
      return (
        <div className="welcome">
          <div className="brand-lockup">
            <img className="brand-logo" src={HTDC_LOGO} alt="Hawaiʻi Technology Development Corporation" />
            <span><strong>Small Purchase Forms</strong><small>SPO-010 + SPO-10A</small></span>
          </div>
          <div className="welcome-copy">
            <span className="kicker">HTDC procurement preparation aid</span>
            <h1>Organize the request before starting a form.</h1>
            <p>Capture the purchase type, procurement vehicle, expected agreement, and amount, then prepare an SPO-010 or SPO-10A record.</p>
            <div className="welcome-points">
              <span><b>Neutral guidance</b> when you are unsure</span>
              <span><b>Auto-saved</b> on this device</span>
              <span><b>Prepared PDF</b> ready to review</span>
            </div>
            <div className="welcome-actions">
              <button className="primary large" type="button" onClick={startGuidedCheck}>Start the guide <span aria-hidden="true">→</span></button>
              <button className="secondary large" type="button" aria-expanded={showDirectFormChoice} aria-controls="direct-form-choice" onClick={() => setShowDirectFormChoice((current) => !current)}>Choose a form directly</button>
            </div>
            {showDirectFormChoice && <section className="direct-form-panel" id="direct-form-choice" aria-label="Choose a form directly">
              <div><strong>Choose the form you expect to use</strong><p>You will still capture the shared preparation details before filling it out.</p></div>
              <div className="direct-form-options">
                <button type="button" onClick={() => startDirectForm("spo010")}><span>SPO-010</span><strong>Prepare a procurement record</strong><small>Enter written quotations, the proposed award, and review details.</small><b aria-hidden="true">→</b></button>
                <button type="button" onClick={() => startDirectForm("spo10a")}><span>SPO-10A</span><strong>Prepare or enter a quotation</strong><small>Create a vendor request or record a vendor response.</small><b aria-hidden="true">→</b></button>
              </div>
              <p className="direct-form-warning">Choosing a form here is not an official procurement or legal classification.</p>
            </section>}
            <PrivacyNotice />
            <p className="microcopy">Designed for internal HTDC use. This preparation aid organizes information and does not approve, submit, post, or complete a procurement.</p>
          </div>
        </div>
      );
    }

    if (step === "purchase-type") {
      return <Question number="1 OF 4" title="What are you purchasing?" help="Choose the option that describes the complete requirement."><div className="choices"><Choice shortcut="A" label="Goods" detail="Products, supplies, equipment, or other tangible items" selected={intake.purchaseType === "goods"} onClick={() => updateIntake("purchaseType", "goods")} /><Choice shortcut="B" label="Services" detail="Work or professional effort performed for HTDC" selected={intake.purchaseType === "services"} onClick={() => updateIntake("purchaseType", "services")} /><Choice shortcut="C" label="Goods and services" detail="The requirement includes both items and related services" selected={intake.purchaseType === "both"} onClick={() => updateIntake("purchaseType", "both")} /></div></Question>;
    }

    if (step === "procurement-vehicle") {
      return <Question number="2 OF 4" title="What procurement vehicle or method applies?" help="Choose the expected method. If you do not know, select Unsure and continue; staff can confirm it later."><div className="choices"><Choice shortcut="A" label="Small Purchase" detail="A streamlined purchase using the applicable small-purchase process" selected={intake.procurementVehicle === "small-purchase"} onClick={() => updateIntake("procurementVehicle", "small-purchase")} /><Choice shortcut="B" label="Request for Proposals (RFP)" detail="A competitive proposal process is expected" selected={intake.procurementVehicle === "rfp"} onClick={() => updateIntake("procurementVehicle", "rfp")} /><Choice shortcut="C" label="Exemption" detail="An approved or requested exemption may apply" selected={intake.procurementVehicle === "exemption"} onClick={() => updateIntake("procurementVehicle", "exemption")} /><Choice shortcut="D" label="Bid List" detail="A current bid or vendor list is expected to apply" selected={intake.procurementVehicle === "bid-list"} onClick={() => updateIntake("procurementVehicle", "bid-list")} /><Choice shortcut="E" label="Unsure" detail="Continue without making a legal or procurement determination" selected={intake.procurementVehicle === "unsure"} onClick={() => updateIntake("procurementVehicle", "unsure")} /></div></Question>;
    }

    if (step === "agreement-type") {
      return <Question number="3 OF 4" title="What type of agreement do you expect to use?" help="This is separate from the procurement vehicle. Choose the expected document, or select Unsure for staff review."><div className="choices"><Choice shortcut="A" label="Contract" selected={intake.agreementType === "contract"} onClick={() => updateIntake("agreementType", "contract")} /><Choice shortcut="B" label="Letter of Agreement" selected={intake.agreementType === "loa"} onClick={() => updateIntake("agreementType", "loa")} /><Choice shortcut="C" label="Memorandum of Agreement (MOA)" selected={intake.agreementType === "moa"} onClick={() => updateIntake("agreementType", "moa")} /><Choice shortcut="D" label="Memorandum of Understanding (MOU)" selected={intake.agreementType === "mou"} onClick={() => updateIntake("agreementType", "mou")} /><Choice shortcut="E" label="Unsure" detail="Continue without treating this selection as an official legal classification" selected={intake.agreementType === "unsure"} onClick={() => updateIntake("agreementType", "unsure")} /></div></Question>;
    }

    if (step === "purchase-amount") {
      return <Question number="4 OF 4" title="What is the expected aggregate amount?" help="Enter the reasonably expected total for the related requirement. This value helps staff review the request; the prototype does not determine the official method."><Field label="Expected aggregate amount" inputMode="decimal" value={formatAmountInput(intake.aggregateAmount)} onChange={(event) => updateIntake("aggregateAmount", formatAmountInput(event.target.value))} placeholder="0.00" hint="Enter the best current estimate. Staff can update or confirm it later." /></Question>;
    }

    if (step === "route-summary") {
      return <Question number="PREP" title="Your preparation details are organized." help="Review the information below and choose the form you expect to prepare. The prototype is not making an official legal or procurement classification.">
        {(intake.procurementVehicle === "unsure" || intake.agreementType === "unsure") && <div className="notice amber"><span>!</span><p>One or more selections still need staff review. You can continue now without forcing a determination.</p></div>}
        <div className="route-summary-grid"><div><span>Purchase type</span><strong>{purchaseTypeLabel(intake.purchaseType)}</strong></div><div><span>Procurement vehicle</span><strong>{procurementVehicleLabel(intake.procurementVehicle)}</strong></div><div><span>Expected agreement</span><strong>{agreementTypeLabel(intake.agreementType)}</strong></div><div><span>Expected amount</span><strong>{money(intake.aggregateAmount)}</strong></div></div>
        <div className="notice info"><span aria-hidden="true">i</span><p><strong>Preparation aid only.</strong> Confirm the method, agreement, approvals, and posting process with the appropriate HTDC reviewer.</p></div>
        <div className="route-actions"><button type="button" className="primary" onClick={() => beginForm("spo010")}>Prepare SPO-010 <span aria-hidden="true">→</span></button><button type="button" className="secondary" onClick={() => beginForm("spo10a")}>Prepare SPO-10A</button></div>
        <details className="source-panel"><summary><span>Sources and effective dates</span><small>{Object.values(PROCUREMENT_SOURCES).length} official references</small></summary><div className="source-list">{Object.values(PROCUREMENT_SOURCES).map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.url}><strong>{source.label}</strong><span>{source.effective}</span></a>)}</div></details>
      </Question>;
    }

    if (step === "10a-mode") {
      return (
        <Question number="SPO-10A" title="How will you use this written quotation?" help="The lower half is labeled for the vendor. Choose whether it should stay blank or be filled from a completed vendor response.">
          <div className="choices">
            <Choice shortcut="A" label="Prepare a request for a vendor" detail="Fill the requirement, deadline, and agency contact. Leave items 14–25 blank for the vendor to complete." selected={s10a.mode === "request"} onClick={() => update10a("mode", "request")} />
            <Choice shortcut="B" label="Enter a completed vendor response" detail="Fill both the request information and the vendor's itemized prices, terms, total, and representative details." selected={s10a.mode === "completed"} onClick={() => update10a("mode", "completed")} />
          </div>
        </Question>
      );
    }

    if (step === "10a-vendor") {
      return (
        <Question number="FIELDS 1–6" title={s10a.mode === "request" ? "Which vendor is this request for?" : "Who provided the quotation?"} help={s10a.mode === "request" ? "Enter what you know. The company and contact details may be left blank if the same request will be sent to more than one vendor." : "Copy the vendor details from the completed written response."}>
          <VendorShortcut value={s10a.company} onSelect={select10aVendor} />
          <div className="quote-grid">
            <Field label="Form date" type="date" max={s10a.mode === "completed" ? today : undefined} value={s10a.date} onChange={(event) => update10a("date", event.target.value)} hint={<button type="button" className="inline-date-action" onClick={() => update10a("date", today)}>Use today</button>} />
            <Field label="Vendor company" value={s10a.company} onChange={(event) => update10a("company", event.target.value)} placeholder={s10a.mode === "request" ? "Optional for a reusable request" : "Vendor legal or business name"} />
            <Field label="Vendor phone" type="tel" value={s10a.vendorPhone} onChange={(event) => update10a("vendorPhone", event.target.value)} placeholder="(808) 555-0100" />
            <Field label="Vendor fax" type="tel" value={s10a.vendorFax} onChange={(event) => update10a("vendorFax", event.target.value)} placeholder="Optional" />
            <Field label="Vendor address" value={s10a.vendorAddress} onChange={(event) => update10a("vendorAddress", event.target.value)} placeholder="Street or mailing address" />
            <Field label="Vendor city, state, and ZIP" value={s10a.vendorCityStateZip} onChange={(event) => update10a("vendorCityStateZip", event.target.value)} placeholder="Honolulu, HI 96813" />
            <Field className="wide" label="Vendor representative" value={s10a.vendorRepresentative} onChange={(event) => update10a("vendorRepresentative", event.target.value)} placeholder={s10a.mode === "request" ? "Optional contact name" : "First and last name"} />
          </div>
        </Question>
      );
    }

    if (step === "10a-specification") {
      return (
        <Question number="FIELD 7" title="What should the vendor quote?" help="Use the large open area for a clear requirement, or mark that complete specifications are attached.">
          <div className="choices compact">
            <Choice shortcut="A" label="Describe it on the form" detail="The requirement will be printed in the large open area." selected={s10a.specificationMode === "describe"} onClick={() => update10a("specificationMode", "describe")} />
            <Choice shortcut="B" label="Use attached specifications" detail="We will mark the attachment box. Add a short summary below if helpful." selected={s10a.specificationMode === "attached"} onClick={() => update10a("specificationMode", "attached")} />
          </div>
          <div className="prompt-chips"><span>What + quantity</span><span>Required specifications</span><span>Delivery location</span><span>Delivery date</span></div>
          <TextArea label={s10a.specificationMode === "attached" ? "Short summary (optional)" : "Requirement description"} rows={8} maxLength={900} value={s10a.specification} onChange={(event) => update10a("specification", event.target.value)} placeholder="Example: Provide and deliver 12 ergonomic task chairs with adjustable lumbar support to 521 Ala Moana Boulevard, Honolulu, by September 30, 2026." hint={<><strong>{900 - s10a.specification.length} characters remaining</strong> · The PDF generator also verifies exact font fit before download.</>} />
        </Question>
      );
    }

    if (step === "10a-return") {
      return (
        <Question number="FIELD 8" title="How and when should the vendor return the quotation?" help="Select every return method you will accept, then enter the exact due date and time shown to the vendor.">
          <div className="method-grid">
            {(["mail", "email", "fax"] as ReturnMethod[]).map((method) => (
              <button type="button" key={method} className={s10a.returnMethods.includes(method) ? "selected" : ""} onClick={() => toggleReturnMethod(method)}><span>{s10a.returnMethods.includes(method) ? "✓" : ""}</span>{method === "email" ? "E-mail" : method[0].toUpperCase() + method.slice(1)}</button>
            ))}
          </div>
          <div className="quote-grid due-grid">
            <Field label="Quotation due date" type="date" min={today} value={s10a.quoteDueDate} onChange={(event) => update10a("quoteDueDate", event.target.value)} />
            <Field label="Quotation due time" type="time" value={s10a.quoteDueTime} onChange={(event) => update10a("quoteDueTime", event.target.value)} hint="Use the time zone your vendor should follow." />
          </div>
        </Question>
      );
    }

    if (step === "10a-agency") {
      return (
        <Question number="FIELDS 9–13A" title="Where should the vendor send the quotation?" help="Enter the requesting agency and the person who can answer vendor questions. These details are printed immediately below the due date.">
          <div className="quote-grid">
            <Field className="wide" label="Department / agency" value={s10a.departmentAgency} onChange={(event) => update10a("departmentAgency", event.target.value)} placeholder="State department, division, or office" />
            <Field label="Agency address" value={s10a.agencyAddress} onChange={(event) => update10a("agencyAddress", event.target.value)} placeholder="Street or mailing address" />
            <Field label="City, state, and ZIP" value={s10a.agencyCityStateZip} onChange={(event) => update10a("agencyCityStateZip", event.target.value)} placeholder="Honolulu, HI 96813" />
            <Field label="Contact person" value={s10a.contactPerson} onChange={(event) => update10a("contactPerson", event.target.value)} placeholder="First and last name" />
            <Field label="Phone" type="tel" value={s10a.agencyPhone} onChange={(event) => update10a("agencyPhone", event.target.value)} placeholder="(808) 555-0100" />
            <Field label="Fax" type="tel" value={s10a.agencyFax} onChange={(event) => update10a("agencyFax", event.target.value)} placeholder={s10a.returnMethods.includes("fax") ? "Required because fax is selected" : "Optional"} />
            <Field label="E-mail" type="email" value={s10a.agencyEmail} onChange={(event) => update10a("agencyEmail", event.target.value)} placeholder={s10a.returnMethods.includes("email") ? "Required because e-mail is selected" : "contact@hawaii.gov"} />
          </div>
        </Question>
      );
    }

    if (step === "10a-items") {
      return (
        <Question number="FIELDS 14–18" title="What did the vendor quote?" help="Enter up to three item lines. The total price for each row is calculated as quantity × unit price.">
          <div className="item-editor">
            {s10a.items.map((item, index) => (
              <div className="item-card" key={index}>
                <span className="item-index">Item {index + 1}</span>
                <Field label="Item number" value={item.itemNo} onChange={(event) => updateItem(index, "itemNo", event.target.value)} />
                <Field className="item-description" label="Description" value={item.description} onChange={(event) => updateItem(index, "description", event.target.value)} placeholder="Good or service item" />
                <Field label="Quantity" type="number" min="0" step="any" value={item.quantity} onChange={(event) => updateItem(index, "quantity", event.target.value)} />
                <Field label="Unit price" type="number" min="0" step="0.01" value={item.unitPrice} onChange={(event) => updateItem(index, "unitPrice", event.target.value)} />
                <div className="calculated"><span>Total price</span><strong>{item.description ? money(lineTotal(item)) : "—"}</strong></div>
              </div>
            ))}
          </div>
        </Question>
      );
    }

    if (step === "10a-costs") {
      return (
        <Question number="FIELDS 19–24" title="Add the vendor's terms and final costs." help="Copy the vendor's additional terms, shipping or handling, tax, quote number, and price-firm period. The total sum price is calculated automatically.">
          <TextArea label="Additional information or terms" rows={5} maxLength={300} value={s10a.additionalTerms} onChange={(event) => update10a("additionalTerms", event.target.value)} placeholder="Delivery time, warranty period, payment terms, exclusions, or other vendor notes" hint={<><strong>{300 - s10a.additionalTerms.length} characters remaining</strong> · No text will be silently cut from the PDF.</>} />
          <div className="quote-grid cost-grid">
            <Field label="Shipping / handling" type="number" min="0" step="0.01" value={s10a.shippingHandling} onChange={(event) => update10a("shippingHandling", event.target.value)} placeholder="0.00" />
            <Field label="State tax" type="number" min="0" step="0.01" value={s10a.stateTax} onChange={(event) => update10a("stateTax", event.target.value)} placeholder="0.00" />
            <Field label="Quote number" value={s10a.quoteNumber} onChange={(event) => update10a("quoteNumber", event.target.value)} placeholder="Vendor quote reference" />
            <Field label="Prices remain firm for" type="number" min="0" step="1" value={s10a.priceFirmDays} onChange={(event) => update10a("priceFirmDays", event.target.value)} placeholder="Number of days" />
          </div>
          <div className="total-card"><span>Calculated total sum price</span><strong>{money(quoteTotal(s10a))}</strong><small>Items + shipping/handling + State tax</small></div>
        </Question>
      );
    }

    if (step === "10a-signature") {
      return (
        <Question number="FIELD 25" title="Who signs the vendor response?" help="Enter the title. If the vendor has authorized an electronic signature, you may also place the typed signature and date on the PDF.">
          <div className="signature-grid">
            <Field label="Vendor electronic signature (optional)" value={s10a.vendorSignerName} onChange={(event) => update10a("vendorSignerName", event.target.value)} placeholder="Type the authorized signer's name" hint="Leave blank if the vendor will sign the downloaded PDF another way." />
            <Field label="Signature date" type="date" max={today} value={s10a.vendorSignerDate} onChange={(event) => update10a("vendorSignerDate", event.target.value)} hint={<button type="button" className="inline-date-action" onClick={() => update10a("vendorSignerDate", today)}>Use today</button>} />
            <Field className="wide" label="Title" value={s10a.vendorSignerTitle} onChange={(event) => update10a("vendorSignerTitle", event.target.value)} placeholder="Representative's job title" />
          </div>
          <div className="notice info"><span aria-hidden="true">i</span><p>Use the electronic-signature fields only when the signer intends to sign and HTDC accepts this method. Hawaiʻi law recognizes electronic signatures, while each agency may specify the accepted format.</p></div>
        </Question>
      );
    }

    if (step === "aloha-access") {
      return (
        <Question number="POSTING ACCESS" title="Do you have authorization to post in Aloha eBuy?" help="Choose the access level you understand applies to you. This prototype records the answer but does not enforce or determine actual permissions.">
          <div className="choices">
            <Choice shortcut="A" label="Yes, I am an authorized poster" detail="After review, continue the internal posting process in Aloha eBuy." selected={intake.alohaAccess === "authorized"} onClick={() => updateIntake("alohaAccess", "authorized")} />
            <Choice shortcut="B" label="No, I have viewer access only" detail="Send the prepared information to an authorized HTDC staff member for posting." selected={intake.alohaAccess === "viewer"} onClick={() => updateIntake("alohaAccess", "viewer")} />
            <Choice shortcut="C" label="Unsure" detail="Confirm posting access with the appropriate HTDC administrator before continuing." selected={intake.alohaAccess === "unsure"} onClick={() => updateIntake("alohaAccess", "unsure")} />
          </div>
        </Question>
      );
    }

    if (step === "10a-review") {
      return (
        <Question number="✓" title="Your SPO-10A preparation aid is ready to review." help={s10a.mode === "request" ? "The agency request is filled in and items 14–25 remain blank for the vendor." : "The request and vendor-response information has been placed into the original one-page form."}>
          <div className="ready-banner"><span className="ready-check">✓</span><div><strong>Your information has been organized for review.</strong><p>Preparation aid only · no approval, submission, posting, or procurement completion is implied</p></div></div>
          <div className="review-grid"><ReviewCard label="Purchase type" value={purchaseTypeLabel(intake.purchaseType)} /><ReviewCard label="Procurement vehicle" value={procurementVehicleLabel(intake.procurementVehicle)} /><ReviewCard label="Expected agreement type" value={agreementTypeLabel(intake.agreementType)} /><ReviewCard label="Expected amount" value={money(intake.aggregateAmount)} /><ReviewCard label="Aloha eBuy posting access" value={alohaAccessLabel(intake.alohaAccess)} /></div>
          <Spo10aPreview data={s10a} onEdit={editStep} />
          <ReviewActions formLabel="SPO-10A" sourceUrl={SPO10A_DOCUMENT} sourceLabel="Official SPO-10A ↗" generatingPdf={generatingPdf} onPdf={downloadFilledPdf} onCopy={copyPreparedInformation} copyStatus={copyStatus} />
          {pdfError && <div className="error inline-error" role="alert"><span>!</span>{pdfError}</div>}
          <div className="final-checks"><h3>Before you send or file it</h3><Check done>All required SPO-10A questions have been answered</Check><Check done={s10a.specificationMode !== "attached"}> {s10a.specificationMode === "attached" ? "Attach the specifications referenced in field 7" : "The requirement is described on the form"}</Check><Check done={s10a.mode === "completed"}>{s10a.mode === "completed" ? (s10a.vendorSignerName ? "The vendor response includes an electronic signature and date" : "The vendor-response section is filled; obtain the vendor signature separately") : "Send the form to the vendor and have the vendor complete items 14–25"}</Check><Check done={false}>Review the prepared PDF and follow HTDC&apos;s signature and internal filing process</Check></div>
          <StaffReview items={staffReviewItems} />
          <AlohaNextSteps access={intake.alohaAccess} />
          <PrivacyNotice />
        </Question>
      );
    }

    if (step === "agency") return <Question number="FIELDS 1 + 5" title="Who is making the purchase, and what should field 5 show?" help="HTDC is filled by default. Field 5 belongs to the official SPO-010; choose the expected line or select Unsure for staff review."><div className="direct-basis"><span className="field-label">Field 5 — Record for</span><div className="choices compact"><Choice shortcut="A" label="Under $5,000" detail="Goods, services, or both" selected={s10.recordBasis === "under5"} onClick={() => selectRecordBasis("under5")} /><Choice shortcut="B" label="$5,000 to under $15,000" detail="Goods, services, or both" selected={s10.recordBasis === "fiveToFifteen"} onClick={() => selectRecordBasis("fiveToFifteen")} /><Choice shortcut="C" label="SPO price or vendor list" detail="A current State contract is expected to apply" selected={s10.recordBasis === "contract"} onClick={() => selectRecordBasis("contract")} /><Choice shortcut="D" label="Unsure" detail="Leave the official checkbox blank for staff review" selected={s10.recordBasis === "unsure"} onClick={() => selectRecordBasis("unsure")} /></div></div><Field label="Agency" autoFocus value={s10.agency} onChange={(event) => update010("agency", event.target.value)} />{s10.recordBasis === "contract" && <Field label="SPO price or vendor list contract number" value={s10.contractNumber} onChange={(event) => update010("contractNumber", event.target.value)} placeholder="Example: 24-01" hint={<a href={PRICE_VENDOR_PAGE} target="_blank" rel="noreferrer">Verify in the official contract source ↗</a>} />}</Question>;

    if (step === "payment") {
      return <Question number="FIELD 2 · OPTIONAL" title="Has a purchase number been assigned?" help="If available, choose PO or pCard and enter the complete number. Otherwise, leave field 2 blank and continue."><div className="segmented" role="group" aria-label="Purchase number type (optional)">{(["PO", "pCard"] as const).map((type) => <button type="button" key={type} className={s10.paymentType === type ? "active" : ""} onClick={() => update010("paymentType", type)}>{type}</button>)}</div><Field label={`${s10.paymentType || "PO / pCard"} number`} value={s10.paymentNumber} onChange={(event) => update010("paymentNumber", event.target.value)} placeholder="Enter number if assigned" /></Question>;
    }

    if (step === "date") return <Question number="FIELD 3" title="What date should appear on this procurement record?" help="This evidentiary date starts blank. Enter the actual record date; do not pre-date an approval."><Field label="Date" type="date" max={today} value={s10.procurementDate} onChange={(event) => update010("procurementDate", event.target.value)} hint={<button type="button" className="inline-date-action" onClick={() => update010("procurementDate", today)}>Use today</button>} /></Question>;
    if (step === "project") return <Question number="FIELD 4 · OPTIONAL" title="Is there an internal tracking number?" help="If available, enter the related project, requisition, or work order number. Otherwise, leave field 4 blank and continue."><Field label="Project / requisition / work order number" value={s10.projectNumber} onChange={(event) => update010("projectNumber", event.target.value)} placeholder="Enter tracking number if assigned" /></Question>;

    if (step === "description") {
      return <Question number="PART A" title="What are you buying?" help="Describe the complete requirement so a reviewer can understand it and compare every quote on the same basis."><div className="prompt-chips"><span>What + quantity</span><span>Key specifications</span><span>Where / when</span><span>Business purpose</span></div><TextArea label="Part A — Description" rows={7} maxLength={DESCRIPTION_MAX_LENGTH} value={s10.description} onChange={(event) => update010("description", event.target.value)} placeholder="Example: Purchase and delivery of 12 ergonomic task chairs with adjustable lumbar support for the Fiscal Office by September 30, 2026." hint={<><strong>{DESCRIPTION_MAX_LENGTH - s10.description.length} characters remaining</strong> · This limit keeps the complete description inside Part A on the PDF.</>} /></Question>;
    }

    if (step === "quote-count") {
      return <Question number="PART B" title="How many written vendor quotes do you have?" help="Count the written quotes you will keep with this procurement record. SPO-010 has space for up to five and calls for at least three."><div className="number-choices">{[1, 2, 3, 4, 5].map((count) => <button type="button" key={count} className={s10.quoteCount === count ? "selected" : ""} onClick={() => { update010("quoteCount", count); if (s10.awardIndex !== null && s10.awardIndex >= count) update010("awardIndex", null); }}><b>{count}</b><span>{count === 1 ? "quote" : "quotes"}</span></button>)}</div>{s10.quoteCount < 3 && <div className="notice amber"><span>!</span><p>Part C will be required. Be ready to document who was contacted, how, when, and why a third quote could not be obtained.</p></div>}</Question>;
    }

    if (quoteStepIndex >= 0) {
      const quote = s10.quotes[quoteStepIndex];
      const limit = s10.recordBasis === "under5" ? 5_000 : s10.recordBasis === "fiveToFifteen" ? 15_000 : 0;
      const quotedAmount = cleanAmount(quote.amount);
      const overLimit = Boolean(limit && quotedAmount >= limit);
      return <Question number={`QUOTE ${quoteStepIndex + 1}`} title={`Enter quote ${quoteStepIndex + 1} of ${s10.quoteCount}.`} help="Copy these details directly from the written quote. Keep the quote itself with the procurement record."><VendorShortcut value={quote.vendor} onSelect={(vendor) => updateQuote(quoteStepIndex, "vendor", vendor.name)} /><div className="quote-grid"><Field label="Vendor / company name" value={quote.vendor} onChange={(event) => updateQuote(quoteStepIndex, "vendor", event.target.value)} placeholder="Vendor legal or business name" /><Field label="Representative name" value={quote.representative} onChange={(event) => updateQuote(quoteStepIndex, "representative", event.target.value)} /><Field label="Phone number" type="tel" value={quote.phone} onChange={(event) => updateQuote(quoteStepIndex, "phone", event.target.value)} placeholder="(808) 555-0100" /><Field label="Date of written quote" type="date" max={today} value={quote.date} onChange={(event) => updateQuote(quoteStepIndex, "date", event.target.value)} hint={<button type="button" className="inline-date-action" onClick={() => updateQuote(quoteStepIndex, "date", today)}>Use today</button>} /><Field className="wide" label="Total amount quoted" type="text" inputMode="decimal" value={formatAmountInput(quote.amount)} onChange={(event) => updateQuote(quoteStepIndex, "amount", formatAmountInput(event.target.value))} placeholder="0.00" aria-invalid={overLimit} hint={overLimit ? <strong className="limit-error">This amount is too high for the selected field 5 line. It must be less than {money(limit)}.</strong> : limit ? <>The selected field 5 line is below {money(limit)}.</> : <>Staff should confirm the applicable threshold and method.</>} /></div></Question>;
    }

    if (step === "award") return <Question number="PART B" title="Which vendor did you choose?" help="Select exactly one vendor. We will place an X in the “Award To” box beside that vendor."><div className="award-list">{activeQuotes.map((quote, index) => <button type="button" key={`${quote.vendor}-${index}`} className={s10.awardIndex === index ? "selected" : ""} onClick={() => update010("awardIndex", index)}><span className="award-radio">{s10.awardIndex === index ? "●" : "○"}</span><span><strong>{quote.vendor || `Quote ${index + 1}`}</strong><small>{quote.representative}</small></span><b>{money(quote.amount)}</b></button>)}</div></Question>;

    if (step === "lowest") {
      return <Question number="AWARD" title="Did the chosen vendor submit the lowest acceptable quote?" help="Choose Yes if this vendor had the lowest price among vendors that met the requirements and could perform the work.">{lowestQuote && selectedQuote && <div className="price-check"><span>Lowest quoted price</span><strong>{money(lowestQuote.quote.amount)}</strong><small>{lowestQuote.quote.vendor}</small>{s10.awardIndex !== lowestQuote.index && <em>Your selected vendor quoted {money(selectedQuote.amount)}.</em>}</div>}<div className="choices compact"><Choice shortcut="A" label="Yes" detail="The chosen vendor is the lowest-priced acceptable vendor." selected={s10.lowestResponsive === "yes"} onClick={() => update010("lowestResponsive", "yes")} /><Choice shortcut="B" label="No" detail="A higher-priced vendor was chosen, so I’ll explain why." selected={s10.lowestResponsive === "no"} onClick={() => update010("lowestResponsive", "no")} /></div></Question>;
    }

    if (step === "part-c") return <Question number="PART C" title="Why do you have fewer than three written quotes?" help="Explain what you did to obtain more quotes and why you could not."><div className="prompt-chips"><span>Vendors contacted</span><span>Dates + methods</span><span>Responses / no response</span><span>Why another source was unavailable</span></div><TextArea label="Part C — Justification" rows={8} maxLength={PART_C_MAX_LENGTH} value={s10.fewerQuotesJustification} onChange={(event) => update010("fewerQuotesJustification", event.target.value)} placeholder="State who was contacted, when, how, and what happened." hint={<><strong>{PART_C_MAX_LENGTH - s10.fewerQuotesJustification.length} characters remaining</strong> · This limit keeps Part C inside its PDF box.</>} /></Question>;
    if (step === "part-d") return <Question number="PART D" title="Why did you choose a vendor that was not the lowest acceptable quote?" help="Explain the specific, objective business reason for choosing the higher-priced vendor."><div className="prompt-chips"><span>Selected vendor + amount</span><span>Lower quote reviewed</span><span>Objective difference</span><span>Why award serves the State</span></div><TextArea label="Part D — Written determination" rows={8} maxLength={PART_D_MAX_LENGTH} value={s10.nonLowestJustification} onChange={(event) => update010("nonLowestJustification", event.target.value)} placeholder="State the evaluated fact and its connection to the requirement." hint={<><strong>{PART_D_MAX_LENGTH - s10.nonLowestJustification.length} characters remaining</strong> · This limit keeps Part D inside its PDF box.</>} /></Question>;

    if (step === "signatures") {
      return <Question number="NAMES" title="Who prepared and approved this purchase record?" help="Enter the printed names. Electronic signatures are optional and should be added only by, or with authorization from, each signer."><div className="signature-grid"><div className="person-card"><span>Employee conducting procurement</span><Field label="Employee printed name" value={s10.employeeName} onChange={(event) => update010("employeeName", event.target.value)} /><Field label="Employee electronic signature (optional)" value={s10.employeeSignature} onChange={(event) => update010("employeeSignature", event.target.value)} placeholder="Type the authorized signer's name" /><Field label="Employee signature date" type="date" max={today} value={s10.employeeDate} onChange={(event) => update010("employeeDate", event.target.value)} hint={<button type="button" className="inline-date-action" onClick={() => update010("employeeDate", today)}>Use today</button>} /></div><div className="person-card"><span>Procurement officer approval</span><Field label="Procurement officer printed name" value={s10.officerName} onChange={(event) => update010("officerName", event.target.value)} /><Field label="Procurement officer electronic signature (optional)" value={s10.officerSignature} onChange={(event) => update010("officerSignature", event.target.value)} placeholder="Type the authorized signer's name" /><Field label="Procurement officer signature date" type="date" max={today} value={s10.officerDate} onChange={(event) => update010("officerDate", event.target.value)} hint={<button type="button" className="inline-date-action" onClick={() => update010("officerDate", today)}>Use today</button>} /></div></div><div className="notice info"><span aria-hidden="true">i</span><p>A typed name is not added automatically. Use these optional fields only when the signer intends to sign and HTDC accepts the electronic-signature method.</p></div></Question>;
    }

    return (
      <Question number="✓" title="Your SPO-010 preparation aid is ready to review." help="Check the information and form preview, then download or copy the prepared information for the appropriate HTDC review and posting process.">
        <div className="ready-banner"><span className="ready-check">✓</span><div><strong>Your information has been organized for review.</strong><p>Preparation aid only · no approval, submission, posting, or procurement completion is implied</p></div></div>
        <div className="review-grid"><ReviewCard label="Purchase type" value={purchaseTypeLabel(intake.purchaseType)} /><ReviewCard label="Procurement vehicle" value={procurementVehicleLabel(intake.procurementVehicle)} /><ReviewCard label="Expected agreement type" value={agreementTypeLabel(intake.agreementType)} /><ReviewCard label="Expected amount" value={money(intake.aggregateAmount)} /><ReviewCard label="Aloha eBuy posting access" value={alohaAccessLabel(intake.alohaAccess)} /></div>
        <Spo010Preview data={s10} onEdit={editStep} />
        <ReviewActions formLabel="SPO-010" sourceUrl={SOURCE_PAGE} sourceLabel="Official SPO-010 ↗" generatingPdf={generatingPdf} onPdf={downloadFilledPdf} onCopy={copyPreparedInformation} copyStatus={copyStatus} />
        {pdfError && <div className="error inline-error" role="alert"><span>!</span>{pdfError}</div>}
        <div className="final-checks"><h3>Before you file it</h3><Check done>All required SPO-010 questions have been answered</Check><Check done={s10.quoteCount >= 3 || s10.fewerQuotesJustification.trim().length >= 20}>{s10.quoteCount >= 3 ? "Three or more written quotes recorded" : "Fewer than three quotes recorded; Part C explains why"}</Check><Check done={s10.lowestResponsive === "yes" || s10.nonLowestJustification.trim().length >= 20}>{s10.lowestResponsive === "yes" ? "The selected vendor is the lowest acceptable quote" : "A different vendor was selected; Part D explains why"}</Check><Check done={dateWarnings.length === 0}>{dateWarnings[0] ?? "Every quote date is on or before the procurement record date"}</Check><Check done={Boolean(s10.employeeSignature && s10.officerSignature)}>{s10.employeeSignature && s10.officerSignature ? "Both electronic signatures and dates are included" : "Obtain any signature that was not electronically authorized in this guide"}</Check></div>
        <StaffReview items={staffReviewItems} />
        <AlohaNextSteps access={intake.alohaAccess} />
        <PrivacyNotice />
      </Question>
    );
  }

  if (!hydrated) return <div className="loading">Preparing your small purchase forms…</div>;
  const progress = stepIndex === 0 ? 0 : Math.round((stepIndex / (steps.length - 1)) * 100);
  const reviewStep = step === "review" || step === "10a-review" || step === "route-summary";
  const firstSectionIndex = data.entryMode === "direct" ? 1 : (steps.length > 2 ? 2 : 0);
  const finalReviewIndex = steps.findIndex((item) => item === "review" || item === "10a-review");
  const timelineSteps = steps.slice(firstSectionIndex);
  const furthestAvailableStep = Math.min(furthestStepIndex, steps.length - 1);
  const timelineFill = finalReviewIndex > firstSectionIndex
    ? Math.max(0, Math.min(100, ((furthestAvailableStep - firstSectionIndex) / (finalReviewIndex - firstSectionIndex)) * 100))
    : 0;
  const sortedDrafts = [...savedDrafts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="app-shell">
      <header className="topbar" inert={draftManagerOpen || resetConfirmOpen ? true : undefined}>
        <button type="button" className="mini-brand" onClick={() => setStepIndex(0)} aria-label="Return to start"><span aria-hidden="true"><img src={HTDC_LOGO} alt="" /></span><b>Small Purchase Forms</b></button>
        <nav className="timeline-wrap" aria-label={`Form timeline, ${progress}% complete`}>
          <button type="button" className="timeline-edge" disabled={firstSectionIndex > furthestAvailableStep} onClick={() => navigateTimeline(firstSectionIndex)}>First</button>
          <div className="timeline-track">
            <span className="timeline-line" aria-hidden="true" />
            <span className="timeline-fill" style={{ width: `${timelineFill}%` }} aria-hidden="true" />
            {timelineSteps.map((timelineStep, index) => {
              const actualIndex = firstSectionIndex + index;
              const completed = actualIndex <= furthestAvailableStep;
              return <button type="button" className={`timeline-dot ${completed ? "completed" : ""} ${actualIndex === stepIndex ? "current" : ""}`} disabled={!completed} onClick={() => navigateTimeline(actualIndex)} aria-label={`Go to ${timelineStepLabel(timelineStep)}`} title={timelineStepLabel(timelineStep)} key={`${timelineStep}-${actualIndex}`} />;
            })}
          </div>
          <button type="button" className="timeline-edge" disabled={finalReviewIndex < 0 || finalReviewIndex > furthestAvailableStep} onClick={() => navigateTimeline(finalReviewIndex)}>Review</button>
          <small>{progress}%</small>
          <span className="mobile-step">Step {Math.max(1, stepIndex)} of {Math.max(1, steps.length - 1)}</span>
        </nav>
        <div className="topbar-actions">
          <button ref={draftTriggerRef} type="button" className="forms-button" onClick={openDraftManager}>My forms <span>{savedDrafts.length}</span></button>
          <button type="button" className="new-form-button" onClick={requestReset} aria-label="Start over and clear all locally saved forms"><span aria-hidden="true">↺</span> Start over</button>
        </div>
      </header>
      {resetConfirmOpen && (
        <div className="draft-backdrop reset-confirm-backdrop">
          <section className="draft-dialog reset-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="reset-confirm-title" aria-describedby="reset-confirm-description">
            <span className="kicker">Clear local data</span>
            <h2 id="reset-confirm-title">Start over and clear saved forms?</h2>
            <p id="reset-confirm-description">This permanently removes every saved form and all entered answers from this browser, then starts a blank form. PDFs already downloaded to your device will not be deleted.</p>
            <div className="reset-confirm-actions">
              <button type="button" className="secondary" autoFocus onClick={() => setResetConfirmOpen(false)}>Keep my forms</button>
              <button type="button" className="reset-confirm-submit" onClick={reset}>Clear forms and start over</button>
            </div>
          </section>
        </div>
      )}
      {draftManagerOpen && (
        <div className="draft-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDraftManagerOpen(false); }}>
          <section ref={draftDialogRef} className="draft-dialog" role="dialog" aria-modal="true" aria-labelledby="draft-dialog-title" aria-describedby="draft-dialog-description">
            <header>
              <div><span className="kicker">Saved on this device</span><h2 id="draft-dialog-title">My forms</h2></div>
              <button type="button" className="draft-close" onClick={() => setDraftManagerOpen(false)} aria-label="Close saved forms">×</button>
            </header>
            <p className="draft-privacy" id="draft-dialog-description"><b>Shared-device warning:</b> anyone using this browser profile can open these forms. They are saved only on this device; clearing site data removes them.</p>
            {storageError && <div className="error inline-error" role="alert"><span>!</span>{storageError}</div>}
            <button type="button" className="primary draft-new" onClick={startNewForm}><span aria-hidden="true">＋</span> Start a new form</button>
            <div className="draft-list">
              {sortedDrafts.map((draft) => {
                const active = draft.id === activeDraftId;
                const lastSaved = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(draft.updatedAt));
                return (
                  <article className={`draft-row ${active ? "active" : ""} ${renamingDraftId === draft.id ? "renaming" : ""}`} key={draft.id}>
                    {renamingDraftId === draft.id ? (
                      <form className="draft-rename" onSubmit={(event) => { event.preventDefault(); saveDraftName(draft.id); }}>
                        <label><span>Form name <small>(shown after the form type; not included in the PDF)</small></span><input autoFocus maxLength={80} value={draftNameValue} onChange={(event) => setDraftNameValue(event.target.value)} placeholder="Example: FY26 office chairs" /></label>
                        <div><button type="button" className="secondary" onClick={() => { setRenamingDraftId(""); setDraftNameValue(""); }}>Cancel</button><button type="submit" className="primary">Save name</button></div>
                      </form>
                    ) : <>
                      <button type="button" className="draft-open" onClick={() => openDraft(draft.id)}>
                        <span className="draft-title">{displayDraftTitle(draft)}</span>
                        <span className="draft-meta">{active ? "Currently open" : `Saved ${lastSaved}`} · {draft.stepIndex > 1 ? "In progress" : "Not started"}</span>
                      </button>
                      <button type="button" className="draft-rename-button" onClick={() => beginRenameDraft(draft)} aria-label={`Rename ${displayDraftTitle(draft)}`}>Rename</button>
                      <button type="button" className="draft-delete" onClick={() => deleteDraft(draft.id)} aria-label={`Delete ${displayDraftTitle(draft)}`}>Delete</button>
                    </>}
                  </article>
                );
              })}
            </div>
            <div className="draft-dialog-footer">
              <button type="button" className="reset" onClick={requestReset}>Clear all saved forms</button>
              <span>{savedDrafts.length} form{savedDrafts.length === 1 ? "" : "s"} stored locally</span>
            </div>
            <div className="draft-transfer"><button type="button" className="secondary" onClick={exportDrafts}>Export JSON backup</button><button type="button" className="secondary" onClick={() => draftImportRef.current?.click()}>Import JSON backup</button><input ref={draftImportRef} type="file" accept="application/json,.json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void importDrafts(file); }} /></div>
          </section>
        </div>
      )}
      <main inert={draftManagerOpen || resetConfirmOpen ? true : undefined} className={step === "welcome" ? "main welcome-main" : "main"}>
        <form className="question-form" onSubmit={(event) => { event.preventDefault(); if (!reviewStep && step !== "welcome") next(); }}>
          {renderStep()}
          {error && <div ref={errorRef} className="error" role="alert" tabIndex={-1}><span>!</span>{error}</div>}
          {step !== "welcome" && <div className="form-nav"><button type="button" className="back" onClick={back}>← Back</button>{!reviewStep && <button type="submit" className="primary">Continue <span aria-hidden="true">→</span></button>}<span className="enter-hint">Press Enter ↵</span></div>}
        </form>
      </main>
      <footer inert={draftManagerOpen || resetConfirmOpen ? true : undefined}><span>Internal HTDC guide · verify the final record, signatures, and filing requirements.</span><nav aria-label="Sources"><a href={SOURCE_PAGE} target="_blank" rel="noreferrer">Current SPO-010</a><a href={SPO10A_DOCUMENT} target="_blank" rel="noreferrer">Current SPO-10A</a><a href={PRICE_VENDOR_PAGE} target="_blank" rel="noreferrer">Price and vendor lists</a><a href={RULE_PAGE} target="_blank" rel="noreferrer">PC 2026-14</a></nav></footer>
    </div>
  );
}

function Question({ number, title, help, children }: { number: string; title: string; help: string; children: React.ReactNode }) {
  const [stepLabel, qualifier] = number.split(" · ");
  return <section className="question-card"><span className={`question-number${number === "✓" ? " completion-marker" : ""}`}><b>{stepLabel}</b>{qualifier && <small>{qualifier}</small>}</span><div className="question-content"><h2>{title}</h2><p className="question-help">{help}</p><div className="answer-area">{children}</div></div></section>;
}

function ReviewCard({ label, value }: { label: string; value: string }) {
  return <div className="review-card"><span>{label}</span><strong>{value || "—"}</strong></div>;
}

function Check({ done, children }: { done: boolean; children: React.ReactNode }) {
  return <div className={`check-row ${done ? "done" : "attention"}`}><span>{done ? "✓" : "!"}</span><p>{children}</p></div>;
}

function StaffReview({ items }: { items: string[] }) {
  return <div className="final-checks"><h3>Items needing staff review</h3>{items.length ? items.map((item) => <Check done={false} key={item}>{item}</Check>) : <Check done>No unanswered or “Unsure” preparation selections remain</Check>}</div>;
}

function PrivacyNotice() {
  return <details className="privacy-notice"><summary><span>Privacy: your answers stay in this browser.</span><small>How this guide handles your information</small></summary><p>This guide processes and auto-saves answers in this browser&apos;s local storage and generates the PDF on this device. It does not send form answers to the WordPress database or an AI service. The WordPress web server receives normal page and file requests, which do not include the answers you type. “Start over” removes prior drafts and answers, then starts a blank form; PDFs already downloaded remain on your device.</p></details>;
}

function AlohaNextSteps({ access }: { access: AlohaAccess }) {
  if (access === "authorized") {
    return <div className="final-checks"><h3>Next step for Aloha eBuy</h3><Check done={false}>Continue the internal posting process in Aloha eBuy with the downloaded or copied information</Check><a className="secondary link-button" href={ALOHA_EBUYS} target="_blank" rel="noreferrer">Open Aloha eBuy ↗</a></div>;
  }
  if (access === "viewer") {
    return <div className="final-checks"><h3>Next step for Aloha eBuy</h3><Check done={false}>Send the downloaded or copied information to an authorized HTDC staff member for posting</Check></div>;
  }
  return <div className="final-checks"><h3>Next step for Aloha eBuy</h3><Check done={false}>Confirm posting access with the appropriate HTDC administrator before continuing</Check></div>;
}

function ReviewActions({ formLabel, sourceUrl, sourceLabel, generatingPdf, onPdf, onCopy, copyStatus }: { formLabel: string; sourceUrl: string; sourceLabel: string; generatingPdf: boolean; onPdf: () => void; onCopy: () => void; copyStatus: string }) {
  return <><div className="actions-grid"><button type="button" className="primary" onClick={onPdf} disabled={generatingPdf} aria-label={`Download completed ${formLabel} as a PDF`}>{generatingPdf ? "Building PDF…" : "Download PDF"}</button><button type="button" className="secondary" onClick={onCopy}>Copy prepared information</button><a className="secondary link-button" href={sourceUrl} target="_blank" rel="noreferrer">{sourceLabel}</a></div><p className="copy-status" aria-live="polite">{copyStatus}</p></>;
}

function Spo010Preview({ data, onEdit }: { data: Spo010State; onEdit: (step: string) => void }) {
  const activeQuotes = data.quotes.slice(0, data.quoteCount);
  const partC = data.quoteCount < 3 ? data.fewerQuotesJustification : "N/A - three or more quotations recorded.";
  const partD = data.lowestResponsive === "no" ? data.nonLowestJustification : "N/A - awardee identified as the lowest responsive, responsible vendor.";
  return (
    <section className="actual-form-preview" aria-label="Preview of the filled SPO-010 form">
      <div className="actual-form-heading"><span>Filled form preview</span><small>Current official one-page layout</small></div>
      <div className="form-preview-scroll">
          <div className="form-page spo010-page">
            <img src={assetUrl("spo-010-page-1.png")} alt="Current blank SPO-010 form used as the visual template" />
            <span className="form-value single agency" style={{ fontSize: `${fittedPreviewFontSize(data.agency, 24, 1.74, 1.54)}cqw` }}>{data.agency}</span>
            <span className="form-value single payment">{data.paymentNumber}</span>
            <span className="form-value single record-date">{prettyDate(data.procurementDate)}</span>
            <span className="form-value single project">{data.projectNumber}</span>
            {data.recordBasis === "under5" && <span className="form-x category-under5">X</span>}
            {data.recordBasis === "fiveToFifteen" && <span className="form-x category-five-fifteen">X</span>}
            {data.recordBasis === "contract" && <><span className="form-x category-contract">X</span><span className="form-value single contract-number">{data.contractNumber}</span></>}
            <span className="form-value narrative description">{data.description}</span>
            {activeQuotes.map((quote, index) => <span className={`quote-preview row-${index + 1}`} key={index}>{data.awardIndex === index && <b className="award-x">X</b>}<i className="vendor" title={quote.vendor} style={{ fontSize: `${fittedPreviewFontSize(quote.vendor, 18.7, 1.4, 1.2)}cqw` }}>{quote.vendor}</i><i className="representative">{quote.representative}</i><i className="phone">{quote.phone}</i><i className="quote-date">{prettyDate(quote.date)}</i><i className="quote-amount">{money(quote.amount)}</i></span>)}
            <span className="form-value narrative part-c">{partC}</span>
            <span className="form-value narrative part-d">{partD}</span>
            <span className="form-value single employee-name">{data.employeeName}</span>
            <span className="form-value single officer-name">{data.officerName}</span>
            {data.employeeSignature && <span className="form-value signature employee-signature">{data.employeeSignature}</span>}
            {data.employeeSignature && <span className="form-value single employee-sign-date">{prettyDate(data.employeeDate)}</span>}
            {data.officerSignature && <span className="form-value signature officer-signature">{data.officerSignature}</span>}
            {data.officerSignature && <span className="form-value single officer-sign-date">{prettyDate(data.officerDate)}</span>}

            <button type="button" className="edit-hotspot edit-agency" data-label="Edit agency" aria-label="Edit agency" onClick={() => onEdit("agency")} />
            <button type="button" className="edit-hotspot edit-payment" data-label="Edit PO or pCard number" aria-label="Edit PO or pCard number" onClick={() => onEdit("payment")} />
            <button type="button" className="edit-hotspot edit-date" data-label="Edit record date" aria-label="Edit record date" onClick={() => onEdit("date")} />
            <button type="button" className="edit-hotspot edit-project" data-label="Edit project number" aria-label="Edit project number" onClick={() => onEdit("project")} />
            <button type="button" className="edit-hotspot edit-category" data-label="Edit field 5" aria-label="Edit SPO-010 field 5" onClick={() => onEdit("agency")} />
            <button type="button" className="edit-hotspot edit-description" data-label="Edit Part A" aria-label="Edit Part A description" onClick={() => onEdit("description")} />
            {activeQuotes.map((_, index) => <button type="button" className={`edit-hotspot edit-quote edit-quote-${index + 1}`} data-label={`Edit quote ${index + 1}`} aria-label={`Edit quote ${index + 1}`} onClick={() => onEdit(`quote-${index}`)} key={`edit-${index}`} />)}
            <button type="button" className="edit-hotspot edit-part-c" data-label="Edit Part C" aria-label="Edit Part C" onClick={() => onEdit(data.quoteCount < 3 ? "part-c" : "quote-count")} />
            <button type="button" className="edit-hotspot edit-part-d" data-label="Edit Part D" aria-label="Edit Part D" onClick={() => onEdit(data.lowestResponsive === "no" ? "part-d" : "lowest")} />
            <button type="button" className="edit-hotspot edit-signatures" data-label="Edit names and signatures" aria-label="Edit names and electronic signatures" onClick={() => onEdit("signatures")} />
          </div>
      </div>
      <p className="preview-edit-note">Click any highlighted section on the form to revise that answer. Electronic signatures appear only when explicitly entered.</p>
    </section>
  );
}

function Spo10aPreview({ data, onEdit }: { data: Spo10aState; onEdit: (step: string) => void }) {
  const total = quoteTotal(data);
  return (
    <section className="actual-form-preview" aria-label="Preview of the filled SPO-10A form"><div className="actual-form-heading"><span>Filled form preview</span><small>Current official listing · one-page layout</small></div><div className="form-preview-scroll"><div className="form-page spo10a-page"><img src={assetUrl("spo-10a-page-1.png")} alt="Blank SPO-10A form used as the visual template" /><span className="a10 a10-date">{prettyDate(data.date)}</span><span className="a10 a10-company">{data.company}</span><span className="a10 a10-vphone">{data.vendorPhone}</span><span className="a10 a10-vfax">{data.vendorFax}</span><span className="a10 a10-vaddress">{data.vendorAddress}</span><span className="a10 a10-vcity">{data.vendorCityStateZip}</span><span className="a10 a10-vrep">{data.vendorRepresentative}</span>{data.specificationMode === "attached" && <b className="a10 a10-attached">X</b>}<span className="a10 a10-spec">{data.specification}</span>{data.returnMethods.includes("mail") && <b className="a10 a10-mail">X</b>}{data.returnMethods.includes("email") && <b className="a10 a10-email">X</b>}{data.returnMethods.includes("fax") && <b className="a10 a10-fax">X</b>}<span className="a10 a10-due-date">{prettyDate(data.quoteDueDate)}</span><span className="a10 a10-due-time">{data.quoteDueTime}</span><span className="a10 a10-agency">{data.departmentAgency}</span><span className="a10 a10-aaddress">{data.agencyAddress}</span><span className="a10 a10-acity">{data.agencyCityStateZip}</span><span className="a10 a10-contact">{data.contactPerson}</span><span className="a10 a10-aphone">{data.agencyPhone}</span><span className="a10 a10-afax">{data.agencyFax}</span><span className="a10 a10-email-address">{data.agencyEmail}</span>{data.mode === "completed" && <>{data.items.map((item, index) => <span className={`a10-item item-${index + 1}`} key={index}><i className="no">{item.itemNo}</i><i className="desc">{item.description}</i><i className="qty">{item.quantity}</i><i className="unit">{item.unitPrice ? money(item.unitPrice) : ""}</i><i className="line-total">{item.description ? money(lineTotal(item)) : ""}</i></span>)}<span className="a10 a10-terms">{data.additionalTerms}</span><span className="a10 a10-shipping">{data.shippingHandling ? money(data.shippingHandling) : ""}</span><span className="a10 a10-tax">{data.stateTax ? money(data.stateTax) : ""}</span><b className="a10 a10-total">{money(total)}</b><span className="a10 a10-quote-no">{data.quoteNumber}</span><span className="a10 a10-firm">{data.priceFirmDays}</span>{data.vendorSignerName && <span className="a10 a10-signer">{data.vendorSignerName}</span>}{data.vendorSignerName && <span className="a10 a10-signer-date">{prettyDate(data.vendorSignerDate)}</span>}<span className="a10 a10-title">{data.vendorSignerTitle}</span></>}
      <button type="button" className="edit-hotspot edit-10a-vendor" data-label="Edit vendor" aria-label="Edit vendor details" onClick={() => onEdit("10a-vendor")} />
      <button type="button" className="edit-hotspot edit-10a-spec" data-label="Edit specifications" aria-label="Edit specifications" onClick={() => onEdit("10a-specification")} />
      <button type="button" className="edit-hotspot edit-10a-return" data-label="Edit return instructions" aria-label="Edit return instructions" onClick={() => onEdit("10a-return")} />
      <button type="button" className="edit-hotspot edit-10a-agency" data-label="Edit agency" aria-label="Edit agency details" onClick={() => onEdit("10a-agency")} />
      {data.mode === "completed" && <><button type="button" className="edit-hotspot edit-10a-items" data-label="Edit quoted items" aria-label="Edit quoted items" onClick={() => onEdit("10a-items")} /><button type="button" className="edit-hotspot edit-10a-costs" data-label="Edit costs" aria-label="Edit costs and terms" onClick={() => onEdit("10a-costs")} /><button type="button" className="edit-hotspot edit-10a-signature" data-label="Edit vendor signature" aria-label="Edit vendor signature details" onClick={() => onEdit("10a-signature")} /></>}
    </div></div><p className="preview-edit-note">Click any section on the form to revise that answer.</p></section>
  );
}
