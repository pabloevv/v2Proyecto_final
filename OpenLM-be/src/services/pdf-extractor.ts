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
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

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
