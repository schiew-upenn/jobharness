import { createElement } from "react";
import type { Resume } from "../types";

/** Builds the résumé PDF in the browser and downloads it. The PDF library is
 *  loaded only when needed, so the app's first load stays small. */
export async function downloadResumePdf(resume: Resume, filename: string): Promise<void> {
  const [{ pdf }, { ResumeDocument }] = await Promise.all([import("@react-pdf/renderer"), import("../components/ResumePdf")]);
  // react-pdf's pdf() wants a <Document> element; ResumeDocument renders one.
  const blob = await pdf(createElement(ResumeDocument, { resume }) as Parameters<typeof pdf>[0]).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
