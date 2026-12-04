// Pure helpers that read facts out of a real job posting's text.
// Rule-based and tested on real posting phrasing; an AI reader can replace them later.

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", mdash: "—", ndash: "–", hellip: "…", bull: "•" };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** HTML (possibly entity-escaped, as Greenhouse sends it) → readable plain text. */
export function htmlToText(html: string): string {
  let s = html.includes("&lt;") ? decodeEntities(html) : html;
  s = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "");
  s = s.replace(/<li[^>]*>/gi, "\n• ").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|h[1-6]|li|ul|ol)>/gi, "\n");
  s = decodeEntities(s.replace(/<[^>]+>/g, ""));
  return s.replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").replace(/\n /g, "\n").trim();
}

const MONEY = String.raw`\$\s?(\d{2,3}(?:,\d{3})+(?:\.\d+)?|\d{2,3}(?:\.\d+)?\s?[kK])`;
const RANGE = new RegExp(`${MONEY}\\s*(?:USD)?\\s*(?:-|–|—|to)\\s*${MONEY}`);

function money(s: string): number {
  const t = s.replace(/[\s,]/g, "");
  const n = parseFloat(t);
  return /k$/i.test(t) ? n * 1000 : n;
}

/** First plausible yearly salary range in the text, e.g. "$150,000 - $200,000" or "$347K – $385K". */
export function parseSalary(text: string): { min: number; max: number } | null {
  const m = text.match(RANGE);
  if (!m) return null;
  const min = money(m[1]!);
  const max = money(m[2]!);
  if (min < 30000 || max > 2_000_000 || max < min) return null; // hourly rates, typos
  return { min, max };
}

/** "yes" / "no" from explicit sponsorship language; "unknown" when the posting is silent. */
export function parseSponsorship(text: string): "yes" | "no" | "unknown" {
  const t = text.toLowerCase().replace(/\s+/g, " ");
  if (/(unable|not able|cannot|can't|can not|do not|does not|will not|won't|not in a position) (to )?(currently )?(provide |offer |support |consider )?(employment )?(visa |immigration |h-1b )?sponsor/.test(t)) return "no";
  if (/without (the )?need (for|of) (current or future )?(visa )?sponsorship|not eligible for (visa )?sponsorship|sponsorship (is )?not (available|offered|provided)/.test(t)) return "no";
  if (/(visa|h-1b|immigration) sponsorship (is )?(available|offered|provided)|(will|can|able to|happy to|do) sponsor|sponsorship available/.test(t)) return "yes";
  return "unknown";
}

/** Minimum years of experience asked. Falls back to the title's level when the text doesn't say. */
export function parseYears(text: string, title: string): number {
  const m = text.match(/(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?years?(?:'|’)?\s+(?:of\s+)?(?:[\w/-]+\s+){0,5}?experience/i);
  if (m) {
    const n = Number(m[1]);
    if (n >= 0 && n <= 20) return n;
  }
  if (/\b(associate|apm|junior|new grad|entry)\b/i.test(title)) return 0;
  if (/\b(staff|principal|group|director|head|lead|vp)\b/i.test(title)) return 8;
  if (/\bsenior|sr\.?\b/i.test(title)) return 5;
  return 2;
}

const US_PLACE = /\b(united states|usa|u\.s\.|us\b|new york|nyc|brooklyn|san francisco|bay area|seattle|boston|chicago|austin|los angeles|philadelphia|denver|atlanta|washington|miami|dallas|houston|portland|san jose|san diego|palo alto|mountain view|menlo park|sunnyvale|oakland|salt lake|pittsburgh|nashville|raleigh|minneapolis|detroit|phoenix|columbus|baltimore)\b/i;
const US_STATE = /,\s?(A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])\b/;
const ABROAD = /\b(canada|toronto|vancouver|uk|united kingdom|london|europe|emea|ireland|dublin|germany|berlin|france|paris|spain|netherlands|amsterdam|poland|india|bangalore|bengaluru|singapore|japan|tokyo|australia|sydney|brazil|mexico|israel|apac|latam|stockholm|sweden|zurich|switzerland|seoul|korea)\b/i;

/** Is the job open to someone in the US? */
export function isUSLocation(location: string, country?: string): boolean {
  if (country) return /^(us|usa|united states)$/i.test(country.trim());
  if (US_PLACE.test(location) || US_STATE.test(location)) return true;
  if (/remote/i.test(location) && !ABROAD.test(location)) return true;
  return false;
}

/** Title qualifiers that make a "… Manager" title a different job unless the wanted role says so. */
const OTHER_FIELDS = /\b(marketing|design|designer|sales|engineering manager|account|partner manager|operations|program manager|project manager|recruit)/i;

/** Does a posting title fit one of the roles the user wants? ("Senior Product Manager, Growth" ~ "Product Manager") */
export function titleFitsRoles(title: string, roles: string[]): boolean {
  const t = title.toLowerCase();
  return roles.some((role) => {
    const r = role.toLowerCase();
    if (OTHER_FIELDS.test(t) && !OTHER_FIELDS.test(r)) return false;
    if (t.includes(r)) return true;
    if (/product manag/.test(r)) return /\b(apm|product lead|head of product|product management)\b/.test(t);
    // Other roles: the words as a phrase, plural or not ("Data Analysts" ~ "Data Analyst").
    // Scattered words are not enough: "Manager, Procurement Product Activation" is not a PM job.
    return t.includes(r.replace(/s$/, ""));
  });
}

export function workplaceOf(text: string, isRemote?: boolean): "remote" | "hybrid" | "onsite" {
  if (/hybrid/i.test(text)) return "hybrid";
  if (isRemote || /remote/i.test(text)) return "remote";
  return "onsite";
}
