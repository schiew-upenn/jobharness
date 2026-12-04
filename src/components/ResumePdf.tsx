// The résumé as a PDF. Real text (not an image), so applicant-tracking systems
// can read it.
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Resume } from "../types";

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", lineHeight: 1.35, color: "#111" },
  name: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  contact: { color: "#444", marginTop: 2 },
  summary: { marginTop: 8 },
  h2: { fontSize: 11, fontFamily: "Helvetica-Bold", marginTop: 14, marginBottom: 4, paddingBottom: 2, borderBottom: "1pt solid #2e8b57", color: "#1f5f3b" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontFamily: "Helvetica-Bold" },
  muted: { color: "#555" },
  bullet: { flexDirection: "row", marginLeft: 6, marginTop: 1 },
  dot: { width: 10 },
  item: { marginBottom: 6 },
});

const dates = (a: string, b: string) => [a, b || "Present"].filter(Boolean).join(" – ");

export function ResumeDocument({ resume }: { resume: Resume }) {
  const b = resume.basics;
  const contact = [b.email, b.phone, b.location, b.url].filter(Boolean).join("  ·  ");
  return (
    <Document title={`${b.name} — Résumé`} author={b.name}>
      <Page size="LETTER" style={s.page}>
        <Text style={s.name}>{b.name}</Text>
        {contact ? <Text style={s.contact}>{contact}</Text> : null}
        {b.summary ? <Text style={s.summary}>{b.summary}</Text> : null}

        {resume.work.length > 0 && <Text style={s.h2}>Experience</Text>}
        {resume.work.map((w, i) => (
          <View key={i} style={s.item} wrap={false}>
            <View style={s.row}>
              <Text style={s.bold}>{w.position} — {w.name}</Text>
              <Text style={s.muted}>{dates(w.startDate, w.endDate)}</Text>
            </View>
            {w.highlights.map((h, j) => (
              <View key={j} style={s.bullet}>
                <Text style={s.dot}>•</Text>
                <Text style={{ flex: 1 }}>{h}</Text>
              </View>
            ))}
          </View>
        ))}

        {resume.projects.length > 0 && <Text style={s.h2}>Projects</Text>}
        {resume.projects.map((p, i) => (
          <View key={i} style={s.item} wrap={false}>
            <Text>
              <Text style={s.bold}>{p.name}</Text>
              {p.description ? ` — ${p.description}` : ""}
            </Text>
            {p.highlights.map((h, j) => (
              <View key={j} style={s.bullet}>
                <Text style={s.dot}>•</Text>
                <Text style={{ flex: 1 }}>{h}</Text>
              </View>
            ))}
          </View>
        ))}

        {resume.education.length > 0 && <Text style={s.h2}>Education</Text>}
        {resume.education.map((e, i) => (
          <View key={i} style={[s.row, s.item]}>
            <Text>
              <Text style={s.bold}>{e.institution}</Text> — {e.studyType}, {e.area}
            </Text>
            <Text style={s.muted}>{e.endDate}</Text>
          </View>
        ))}

        {resume.skills.length > 0 && <Text style={s.h2}>Skills</Text>}
        {resume.skills.map((g, i) => (
          <Text key={i}>
            <Text style={s.bold}>{g.name}: </Text>
            {g.keywords.join(", ")}
          </Text>
        ))}
      </Page>
    </Document>
  );
}
