// Reads the text out of a dropped résumé file, entirely in the browser — the
// file is never uploaded anywhere. Libraries load only when a file is dropped.

export async function extractText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return pdfText(await file.arrayBuffer());
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value;
  }
  if (name.endsWith(".txt") || name.endsWith(".md") || file.type.startsWith("text/")) return file.text();
  throw new Error("Please use a PDF, Word (.docx) or plain-text file.");
}

async function pdfText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const doc = await pdfjs.getDocument({ data }).promise;
  let out = "";
  for (let p = 1; p <= doc.numPages; p++) {
    out += joinTextItems((await (await doc.getPage(p)).getTextContent()).items) + "\n";
  }
  return out;
}

/**
 * pdf.js text pieces → lines. Bullet dots in PDFs are often drawn as shapes, not
 * text, so they vanish; but bullet lines are indented. A line starting noticeably
 * right of the page's left margin gets a "• " so the parser sees it as a bullet.
 * Exported so the test can feed it a real PDF.
 */
export function joinTextItems(items: readonly object[]): string {
  type It = { str: string; hasEOL?: boolean; transform?: number[] };
  const text = items.filter((i): i is It => "str" in i);
  const xs = text.filter((i) => i.str.trim() && i.transform).map((i) => i.transform![4]!);
  const margin = xs.length ? Math.min(...xs) : 0;
  let out = "";
  let lineStart = true;
  for (const it of text) {
    if (lineStart && it.str.trim()) {
      const x = it.transform?.[4] ?? margin;
      if (x - margin > 12 && !/^[•\-*▪◦●○■·]/.test(it.str.trim())) out += "• ";
      lineStart = false;
    }
    out += it.str;
    if (it.hasEOL) {
      out += "\n";
      lineStart = true;
    }
  }
  return out;
}
