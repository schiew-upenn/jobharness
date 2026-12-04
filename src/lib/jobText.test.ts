import { describe, expect, it } from "vitest";
import { htmlToText, isUSLocation, parseSalary, parseSponsorship, parseYears, titleFitsRoles } from "./jobText";

describe("which postings count as product manager roles", () => {
  const pm = ["Product Manager"];
  it("keeps PM titles at every level", () => {
    for (const t of ["Product Manager, Card Networks", "Senior Product Manager - Growth", "Associate Product Manager", "Group Product Manager, Payments", "Principal Product Manager - Audio and Media Playback", "Product Lead, Integrity"])
      expect(titleFitsRoles(t, pm), t).toBe(true);
  });
  it("drops jobs that only share the words, like product marketing or engineering managers", () => {
    for (const t of ["Product Marketing Manager", "Product Designer", "Engineering Manager, Product Platform", "Technical Program Manager", "Product Operations Manager", "Account Manager"])
      expect(titleFitsRoles(t, pm), t).toBe(false);
  });
  it("still finds marketing jobs when that's the role asked for", () => {
    expect(titleFitsRoles("Product Marketing Manager", ["Product Marketing Manager"])).toBe(true);
  });
});

describe("Regression tests", () => {
  it("does not count titles that merely contain 'product' and 'manager' (2026-12-03)", () => {
    // Bug: the first live search showed 26 non-PM jobs, because any title holding
    // both words anywhere passed. These are real titles from that run.
    for (const t of ["Procurement Product Activation Manager", "Manager, Procurement Product Activation", "Product Policy Manager, Product Risk", "Manager, Internal Product Analytics", "Finance Manager, Products & Technology", "Business Development Manager, Product & Platform", "Curriculum Manager, Product"])
      expect(titleFitsRoles(t, ["Product Manager"]), t).toBe(false);
    expect(titleFitsRoles("Technical Product Manager, GRC Systems", ["Product Manager"])).toBe(true);
  });
});

describe("US locations", () => {
  it("keeps US cities and US-remote, drops jobs abroad", () => {
    expect(isUSLocation("New York, NY")).toBe(true);
    expect(isUSLocation("San Francisco, CA; Seattle, WA")).toBe(true);
    expect(isUSLocation("Remote - US")).toBe(true);
    expect(isUSLocation("Remote")).toBe(true);
    expect(isUSLocation("Singapore")).toBe(false);
    expect(isUSLocation("Remote - Canada")).toBe(false);
    expect(isUSLocation("London")).toBe(false);
    expect(isUSLocation("Stockholm", "SE")).toBe(false);
  });
});

describe("reading facts from posting text", () => {
  it("reads salary ranges in the formats companies use", () => {
    expect(parseSalary("The annual US base salary range for this role is $166,000 - $249,000.")).toEqual({ min: 166000, max: 249000 });
    expect(parseSalary("$347K – $385K • Offers Equity")).toEqual({ min: 347000, max: 385000 });
    expect(parseSalary("Pay: $150,000 USD to $190,000 USD")).toEqual({ min: 150000, max: 190000 });
    expect(parseSalary("We pay $45 - $60 per hour")).toBeNull(); // hourly, not a salary
    expect(parseSalary("No numbers here")).toBeNull();
  });

  it("tells sponsor / won't sponsor / not stated apart", () => {
    expect(parseSponsorship("We are unable to sponsor visas for this role.")).toBe("no");
    expect(parseSponsorship("Candidates must be authorized to work in the US without the need for visa sponsorship.")).toBe("no");
    expect(parseSponsorship("This company does not provide immigration sponsorship.")).toBe("no");
    expect(parseSponsorship("Visa sponsorship is available for this position.")).toBe("yes");
    expect(parseSponsorship("We will sponsor H-1B transfers.")).toBe("yes");
    expect(parseSponsorship("Great benefits and a fun team.")).toBe("unknown");
  });

  it("reads years of experience, or guesses from the title's level", () => {
    expect(parseYears("5+ years of product management experience", "Product Manager")).toBe(5);
    expect(parseYears("3-5 years of experience in B2B SaaS", "Product Manager")).toBe(3);
    expect(parseYears("You have 4+ years’ experience shipping products", "PM")).toBe(4);
    expect(parseYears("Nothing about time", "Associate Product Manager")).toBe(0);
    expect(parseYears("Nothing about time", "Senior Product Manager")).toBe(5);
  });

  it("turns Greenhouse's escaped HTML into readable text", () => {
    const html = "&lt;h2&gt;About us&lt;/h2&gt;&lt;p&gt;We&amp;rsquo;re hiring.&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Own the roadmap&lt;/li&gt;&lt;/ul&gt;";
    const text = htmlToText(html);
    expect(text).toContain("About us");
    expect(text).toContain("We’re hiring.");
    expect(text).toContain("• Own the roadmap");
    expect(text).not.toContain("<");
  });
});
