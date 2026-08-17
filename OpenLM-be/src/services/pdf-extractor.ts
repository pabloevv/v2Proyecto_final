import fs from "fs/promises";

interface PageText {
  pageNumber: number;
  text: string;
}

export interface PdfExtractionResult {
  pages: PageText[];
  pageCount: number;
  fullText: string;
}

export async function extractTextFromPdf(
  filePath: string
): Promise<PdfExtractionResult> {
  // Dynamic import for pdfjs-dist (ESM module)
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const data = await fs.readFile(filePath);
  const uint8Array = new Uint8Array(data);

  const loadingTask = pdfjsLib.getDocument({
    data: uint8Array,
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  const pages: PageText[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = reconstructPageText(
      textContent.items as unknown as PdfTextItem[]
    );

    pages.push({
      pageNumber: i,
      text: pageText,
    });
  }

  const fullText = pages.map((p) => p.text).join("\n\n");

  return {
    pages,
    pageCount: pdf.numPages,
    fullText,
  };
}

interface PdfTextItem {
  str: string;
  transform?: number[];
  width?: number;
  hasEOL?: boolean;
}

/**
 * Rebuild a page's text preserving the line breaks pdf.js reports (`hasEOL`)
 * rather than collapsing every item with a space. Keeping the document's own
 * line boundaries holds a schedule/rubric row's cells together far better than
 * a flat space-join, without the column interleaving that naive x/y clustering
 * causes on multi-column tables.
 */
function reconstructPageText(items: PdfTextItem[]): string {
  let out = "";
  for (const item of items) {
    if (typeof item.str !== "string") continue;
    out += item.str;
    if (item.hasEOL) out += "\n";
    else if (!item.str.endsWith(" ")) out += " ";
  }
  return out
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
