import type { PDFFont, PDFPage } from "pdf-lib";
import { rgb } from "pdf-lib";

const black = rgb(0.035, 0.047, 0.055);

export class PDFTextFitError extends Error {
  field: string;
  constructor(field: string, message: string) {
    super(message);
    this.field = field;
    this.name = "PDFTextFitError";
  }
}

export function compactText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function splitLongWord(word: string, font: PDFFont, size: number, maxWidth: number) {
  const chunks: string[] = [];
  let chunk = "";
  for (const character of word) {
    const candidate = `${chunk}${character}`;
    if (chunk && font.widthOfTextAtSize(candidate, size) > maxWidth) {
      chunks.push(chunk);
      chunk = character;
    } else chunk = candidate;
  }
  if (chunk) chunks.push(chunk);
  return chunks;
}

export function wrapText(value: string, font: PDFFont, size: number, maxWidth: number) {
  const result: string[] = [];
  for (const paragraph of value.replace(/\r/g, "").split("\n")) {
    const words = compactText(paragraph).split(" ").filter(Boolean).flatMap((word) =>
      font.widthOfTextAtSize(word, size) <= maxWidth ? [word] : splitLongWord(word, font, size, maxWidth));
    if (!words.length) {
      result.push("");
      continue;
    }
    let line = words[0];
    for (const word of words.slice(1)) {
      const candidate = `${line} ${word}`;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) line = candidate;
      else {
        result.push(line);
        line = word;
      }
    }
    result.push(line);
  }
  return result;
}

export function drawFittedSingleLine(options: {
  page: PDFPage; font: PDFFont; value: string; field: string; x: number; y: number;
  maxWidth: number; preferredSize?: number; minSize?: number;
}) {
  const { page, font, field, x, y, maxWidth } = options;
  const text = compactText(options.value);
  if (!text) return;
  let size = options.preferredSize ?? 8;
  const minSize = options.minSize ?? 7;
  while (size > minSize && font.widthOfTextAtSize(text, size) > maxWidth) size = Math.max(minSize, size - 0.25);
  if (font.widthOfTextAtSize(text, size) > maxWidth) {
    throw new PDFTextFitError(field, `${field} is too long for the official form. Shorten it; no text was cut off.`);
  }
  page.drawText(text, { x, y, size, font, color: black });
}

export function drawFittedTextBox(options: {
  page: PDFPage; font: PDFFont; value: string; field: string; x: number; firstBaselineY: number;
  maxWidth: number; maxHeight: number; preferredSize?: number; minSize?: number;
}) {
  const { page, font, field, x, firstBaselineY, maxWidth, maxHeight } = options;
  const text = options.value.trim();
  if (!text) return;
  let size = options.preferredSize ?? 9;
  const minSize = options.minSize ?? 8;
  let lineHeight = size * 1.2;
  let lines = wrapText(text, font, size, maxWidth);
  while (size > minSize && lines.length * lineHeight > maxHeight) {
    size = Math.max(minSize, size - 0.25);
    lineHeight = size * 1.2;
    lines = wrapText(text, font, size, maxWidth);
  }
  if (lines.length * lineHeight > maxHeight) {
    throw new PDFTextFitError(field, `${field} does not fit in the official form at a readable size. Shorten it; no text was cut off.`);
  }
  lines.forEach((line, index) => page.drawText(line, { x, y: firstBaselineY - index * lineHeight, size, font, color: black }));
}
