import fs from "fs/promises";
import path from "path";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import { load as loadHtml } from "cheerio";
import { createWorker } from "tesseract.js";
import { extractTextFromPdf } from "./pdf-extractor";

const OCR_LANG = process.env.OCR_LANG || "eng";

export type DocumentKind =
  | "pdf"
  | "markdown"
  | "text"
  | "docx"
  | "xlsx"
  | "image"
  | "url";

interface SupportRule {
  kind: DocumentKind;
  extensions: string[];
  mimeTypes: string[];
}

interface DetectInput {
  originalName?: string;
  mimeType?: string;
}

export interface ExtractedSection {
  pageNumber: number;
  label: string;
  text: string;
}

export interface DocumentExtractionResult {
  kind: DocumentKind;
  mimeType: string;
  pageCount: number;
  sections: ExtractedSection[];
  fullText: string;
}

export type UrlFetchResult =
  | {
      mode: "download";
      originalName: string;
      mimeType: string;
      kind: Exclude<DocumentKind, "url">;
      buffer: Buffer;
    }
  | {
      mode: "text";
      originalName: string;
      extraction: DocumentExtractionResult;
      sourceUrl: string;
    };

const SUPPORT_RULES: SupportRule[] = [
  {
    kind: "pdf",
    extensions: [".pdf"],
    mimeTypes: ["application/pdf"],
  },
  {
    kind: "markdown",
    extensions: [".md", ".markdown", ".mdx"],
    mimeTypes: ["text/markdown", "text/x-markdown"],
  },
  {
    kind: "text",
    extensions: [".txt"],
    mimeTypes: ["text/plain"],
  },
  {
    kind: "docx",
    extensions: [".docx"],
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  },
  {
    kind: "xlsx",
    extensions: [".xlsx", ".xls", ".csv"],
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv",
      "application/csv",
    ],
  },
  {
    kind: "image",
    extensions: [".png", ".jpg", ".jpeg", ".webp", ".gif"],
    mimeTypes: [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
    ],
  },
];

export function getAcceptedUploadExtensions(): string[] {
  return SUPPORT_RULES.flatMap((rule) => rule.extensions);
}

export function getAcceptedUploadMimeTypes(): string[] {
  return SUPPORT_RULES.flatMap((rule) => rule.mimeTypes);
}

export function detectDocumentKind(input: DetectInput): DocumentKind | null {
  const ext = input.originalName
    ? path.extname(input.originalName).toLowerCase()
    : "";
  const mimeType = normalizeMimeType(input.mimeType);

  for (const rule of SUPPORT_RULES) {
    if (rule.extensions.includes(ext) || rule.mimeTypes.includes(mimeType)) {
      return rule.kind;
    }
  }

  return null;
}

export async function extractDocumentFromFile(
  filePath: string,
  originalName: string,
  mimeType?: string
): Promise<DocumentExtractionResult> {
  const kind = detectDocumentKind({ originalName, mimeType });
  if (!kind) {
    throw new Error("Unsupported file type");
  }

  switch (kind) {
    case "pdf":
      return extractPdfDocument(filePath, mimeType);
    case "markdown":
      return extractMarkdownDocument(filePath, mimeType);
    case "text":
      return extractTextDocument(filePath, mimeType);
    case "docx":
      return extractWordDocument(filePath, mimeType);
    case "xlsx":
      return extractSpreadsheetDocument(filePath, originalName, mimeType);
    case "image":
      return extractImageDocument(filePath, originalName, mimeType);
    default:
      throw new Error("Unsupported file type");
  }
}

export async function fetchUrlDocument(url: string): Promise<UrlFetchResult> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid URL");
  }

  const response = await fetch(parsed);
  if (!response.ok) {
    throw new Error(`Failed to fetch URL: ${response.status}`);
  }

  const mimeType = normalizeMimeType(response.headers.get("content-type"));
  const fileName = guessFilenameFromUrl(parsed);
  const downloadableKind = detectDocumentKind({
    originalName: fileName,
    mimeType,
  });

  if (downloadableKind && downloadableKind !== "url") {
    const arrayBuffer = await response.arrayBuffer();
    return {
      mode: "download",
      originalName: ensureExtension(fileName, downloadableKind),
      mimeType: mimeType || mimeTypeForKind(downloadableKind),
      kind: downloadableKind,
      buffer: Buffer.from(arrayBuffer),
    };
  }

  const body = await response.text();
  const title = fileName || parsed.hostname;

  if (
    mimeType === "text/plain" ||
    mimeType === "text/markdown" ||
    mimeType === "text/x-markdown"
  ) {
    const kind = mimeType.includes("markdown") ? "markdown" : "text";
    return {
      mode: "text",
      originalName: title,
      sourceUrl: parsed.toString(),
      extraction: buildTextExtraction(
        kind,
        mimeType || mimeTypeForKind(kind),
        body,
        kind === "markdown" ? "Document" : "Text"
      ),
    };
  }

  const html = loadHtml(body);
  html("script, style, noscript").remove();
  const pageTitle = html("title").first().text().trim() || title;
  const text = normalizeWhitespace(html("body").text());

  if (!text) {
    throw new Error("The URL did not contain readable text");
  }

  return {
    mode: "text",
    originalName: pageTitle,
    sourceUrl: parsed.toString(),
    extraction: {
      kind: "url",
      mimeType: mimeType || "text/html",
      pageCount: 1,
      fullText: `Page title: ${pageTitle}\nSource URL: ${parsed.toString()}\n\n${text}`,
      sections: [
        {
          pageNumber: 1,
          label: "Web page",
          text: `Page title: ${pageTitle}\nSource URL: ${parsed.toString()}\n\n${text}`,
        },
      ],
    },
  };
}

export function getLocationLabel(
  pageNumber: number,
  explicitLabel?: string
): string {
  if (explicitLabel && explicitLabel.trim().length > 0) {
    return explicitLabel.trim();
  }
  return `Page ${pageNumber}`;
}

function normalizeMimeType(mimeType?: string | null): string {
  return (mimeType || "").split(";")[0].trim().toLowerCase();
}

function mimeTypeForKind(kind: Exclude<DocumentKind, "url">): string {
  switch (kind) {
    case "pdf":
      return "application/pdf";
    case "markdown":
      return "text/markdown";
    case "text":
      return "text/plain";
    case "docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case "xlsx":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case "image":
      return "image/png";
  }
}

function ensureExtension(
  fileName: string,
  kind: Exclude<DocumentKind, "url">
): string {
  const ext = path.extname(fileName).toLowerCase();
  if (ext) return fileName;

  switch (kind) {
    case "pdf":
      return `${fileName}.pdf`;
    case "markdown":
      return `${fileName}.md`;
    case "text":
      return `${fileName}.txt`;
    case "docx":
      return `${fileName}.docx`;
    case "xlsx":
      return `${fileName}.xlsx`;
    case "image":
      return `${fileName}.png`;
  }
}

function guessFilenameFromUrl(url: URL): string {
  const fromPath = path.basename(decodeURIComponent(url.pathname || ""));
  if (fromPath) return fromPath;
  return url.hostname.replace(/[^\w.-]+/g, "-");
}

async function extractPdfDocument(
  filePath: string,
  mimeType?: string
): Promise<DocumentExtractionResult> {
  const pdf = await extractTextFromPdf(filePath);
  return {
    kind: "pdf",
    mimeType: normalizeMimeType(mimeType) || mimeTypeForKind("pdf"),
    pageCount: pdf.pageCount,
    fullText: pdf.fullText,
    sections: pdf.pages.map((page) => ({
      pageNumber: page.pageNumber,
      label: `Page ${page.pageNumber}`,
      text: page.text,
    })),
  };
}

async function extractMarkdownDocument(
  filePath: string,
  mimeType?: string
): Promise<DocumentExtractionResult> {
  const raw = await fs.readFile(filePath, "utf-8");
  return buildTextExtraction(
    "markdown",
    normalizeMimeType(mimeType) || mimeTypeForKind("markdown"),
    normalizeMarkdown(raw),
    "Document"
  );
}

async function extractTextDocument(
  filePath: string,
  mimeType?: string
): Promise<DocumentExtractionResult> {
  const raw = await fs.readFile(filePath, "utf-8");
  return buildTextExtraction(
    "text",
    normalizeMimeType(mimeType) || mimeTypeForKind("text"),
    raw,
    "Text"
  );
}

async function extractWordDocument(
  filePath: string,
  mimeType?: string
): Promise<DocumentExtractionResult> {
  const result = await mammoth.extractRawText({ path: filePath });
  return buildTextExtraction(
    "docx",
    normalizeMimeType(mimeType) || mimeTypeForKind("docx"),
    result.value,
    "Document"
  );
}

async function extractSpreadsheetDocument(
  filePath: string,
  originalName: string,
  mimeType?: string
): Promise<DocumentExtractionResult> {
  const workbook = XLSX.read(await fs.readFile(filePath), {
    type: "buffer",
    cellDates: true,
  });

  const sections: ExtractedSection[] = [];
  const sheetSummaries: string[] = [];

  workbook.SheetNames.forEach((sheetName, index) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(
      sheet,
      {
        header: 1,
        raw: false,
        defval: "",
      }
    );

    const nonEmptyRows = rows.filter((row) =>
      row.some((cell) => String(cell ?? "").trim().length > 0)
    );
    const headerRow =
      nonEmptyRows.find((row) =>
        row.some((cell) => String(cell ?? "").trim().length > 0)
      ) || [];
    const headers = headerRow
      .map((cell) => String(cell ?? "").trim())
      .filter((cell) => cell.length > 0);
    const dataRows = nonEmptyRows.slice(nonEmptyRows.indexOf(headerRow) + 1);

    sheetSummaries.push(
      `${sheetName}: ${dataRows.length} data row${dataRows.length === 1 ? "" : "s"}`
    );

    const lines: string[] = [
      `Workbook: ${originalName}`,
      `Sheet: ${sheetName}`,
      `Column count: ${headers.length || headerRow.length || 0}`,
      `Data row count: ${dataRows.length}`,
    ];

    if (headers.length > 0) {
      lines.push(`Headers: ${headers.join(" | ")}`);
    }

    if (dataRows.length === 0) {
      lines.push("This sheet has no populated data rows.");
    } else {
      lines.push("Rows:");
      dataRows.forEach((row, rowIndex) => {
        const pairs = row
          .map((cell, cellIndex) => {
            const value = String(cell ?? "").trim();
            if (!value) return "";
            const key = headers[cellIndex] || `Column ${cellIndex + 1}`;
            return `${key}: ${value}`;
          })
          .filter((entry) => entry.length > 0);

        if (pairs.length > 0) {
          lines.push(`Row ${rowIndex + 1}: ${pairs.join("; ")}`);
        }
      });
    }

    sections.push({
      pageNumber: index + 2,
      label: `Sheet ${sheetName}`,
      text: lines.join("\n"),
    });
  });

  const overviewText = [
    `Workbook: ${originalName}`,
    `Sheet count: ${workbook.SheetNames.length}`,
    `Sheets: ${workbook.SheetNames.join(", ") || "None"}`,
    sheetSummaries.length > 0 ? `Summary: ${sheetSummaries.join(" | ")}` : "",
  ]
    .filter((line) => line.length > 0)
    .join("\n");

  sections.unshift({
    pageNumber: 1,
    label: "Workbook overview",
    text: overviewText,
  });

  return buildSectionedExtraction(
    "xlsx",
    normalizeMimeType(mimeType) || mimeTypeForKind("xlsx"),
    sections
  );
}

async function extractImageDocument(
  filePath: string,
  originalName: string,
  mimeType?: string
): Promise<DocumentExtractionResult> {
  const worker = await createWorker(OCR_LANG);
  try {
    const result = await worker.recognize(filePath);
    const text = normalizeWhitespace(result.data.text);
    const content = text
      ? `Image file: ${originalName}\nOCR text:\n${text}`
      : `Image file: ${originalName}\nNo OCR text was detected.`;

    return {
      kind: "image",
      mimeType: normalizeMimeType(mimeType) || mimeTypeForKind("image"),
      pageCount: 1,
      fullText: content,
      sections: [
        {
          pageNumber: 1,
          label: "Image OCR",
          text: content,
        },
      ],
    };
  } finally {
    await worker.terminate();
  }
}

function buildTextExtraction(
  kind: Exclude<DocumentKind, "pdf" | "xlsx" | "image" | "url">,
  mimeType: string,
  text: string,
  label: string
): DocumentExtractionResult {
  const normalized = normalizeWhitespace(text);
  if (!normalized) {
    throw new Error("No readable text was found in this document");
  }
  return {
    kind,
    mimeType,
    pageCount: 1,
    fullText: normalized,
    sections: [
      {
        pageNumber: 1,
        label,
        text: normalized,
      },
    ],
  };
}

function buildSectionedExtraction(
  kind: Exclude<DocumentKind, "url">,
  mimeType: string,
  sections: ExtractedSection[]
): DocumentExtractionResult {
  const normalizedSections = sections
    .map((section) => ({
      ...section,
      text: normalizeWhitespace(section.text),
      label: section.label.trim(),
    }))
    .filter((section) => section.text.length > 0);

  if (normalizedSections.length === 0) {
    throw new Error("No readable text was found in this document");
  }

  return {
    kind,
    mimeType,
    pageCount: normalizedSections.length,
    fullText: normalizedSections.map((section) => section.text).join("\n\n"),
    sections: normalizedSections,
  };
}

function normalizeMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```/g, " "))
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/[*_~`>#-]/g, " ");
}

function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+/g, " ")
    .replace(/[ ]*\n[ ]*/g, "\n")
    .trim();
}
