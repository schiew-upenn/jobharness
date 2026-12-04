// @vitest-environment node
// End to end on a real PDF (printed by Chrome from __fixtures__/resume.html):
// PDF text pieces → lines → parsed résumé. PDFs often put a job title and its
// dates on one visual line but as separate text pieces; this catches that.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { joinTextItems } from "./extractText";
import { parseResume } from "./parseResume";

async function pdfToText(path: string): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const data = new Uint8Array(readFileSync(path));
  const doc = await pdfjs.getDocument({ data }).promise;
  let out = "";
  for (let p = 1; p <= doc.numPages; p++) out += joinTextItems((await (await doc.getPage(p)).getTextContent()).items) + "\n";
  return out;
}

describe("dropping a real PDF résumé", () => {
  it("reads contact details, both jobs with dates, school and skills", async () => {
    const text = await pdfToText(fileURLToPath(new URL("./__fixtures__/resume.pdf", import.meta.url)));
    const r = parseResume(text);

    expect(r.basics.name).toBe("Jordan Avery");
    expect(r.basics.email).toBe("jordan.avery@example.com");
    expect(r.work.map((w) => [w.position, w.name, w.startDate, w.endDate])).toEqual([
      ["Data Analyst Intern", "Example Health", "2024-06", "2024-08"],
      ["Research Assistant", "University Lab", "2023-09", ""],
    ]);
    expect(r.work[0]!.highlights).toHaveLength(2);
    expect(r.education[0]?.institution).toBe("State University");
    expect(r.skills.flatMap((g) => g.keywords)).toEqual(expect.arrayContaining(["Python", "SQL", "Tableau", "pandas"]));
  });
});
