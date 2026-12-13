import type { RawFindings } from "../domain/schema.js";

/**
 * SAMPLE DATA. Everything below is invented for demonstration: the scheme, the
 * publishers, the quotations, the dates and the URLs (reserved ".example" domains
 * that cannot resolve). None of it was retrieved from the web, and it says nothing
 * about any real scheme or organisation.
 *
 * It is internally consistent on purpose, so that the verdict engine produces all
 * four verdicts from it:  s1 SUPPORTED · s2 CONTRADICTED · s3 MIXED · s4 INSUFFICIENT.
 */

export const DEMO_CLAIM =
  "Vidya Sahayata Yojana mein har Class 12 student ko ₹50,000 seedha bank account mein milega, koi condition nahi. 31 December se pehle register karo warna paisa nahi milega. Sabko forward karo!";

export function demoFindings(): RawFindings {
  return {
    claim: DEMO_CLAIM,
    claimEnglish:
      "Under the Vidya Sahayata Yojana, every Class 12 student will get ₹50,000 directly in their bank account with no conditions. Register before 31 December or you will not get the money. Forward this to everyone!",
    language: "hinglish",
    subclaims: [
      {
        id: "s1",
        text: "The Vidya Sahayata Yojana is an officially announced government scheme for school students.",
        centrality: "supporting",
        evidenceNeeded: "A government notification or a news report on the scheme’s approval.",
      },
      {
        id: "s2",
        text: "Every Class 12 student receives ₹50,000 under the scheme, with no conditions.",
        centrality: "core",
        evidenceNeeded: "The scheme guidelines: the amount, who is eligible and any conditions.",
      },
      {
        id: "s3",
        text: "Registration closes on 31 December, and students who miss it lose the grant.",
        centrality: "core",
        evidenceNeeded: "The official registration schedule and any later notice changing it.",
      },
      {
        id: "s4",
        text: "The grant is paid directly into each student’s bank account.",
        centrality: "supporting",
        evidenceNeeded: "The scheme’s payment method and disbursement dates.",
      },
    ],
    evidence: [
      {
        id: "e1",
        subclaimId: "s1",
        sourceTitle: "Notification: Vidya Sahayata Yojana for students of Classes 11 and 12",
        sourceUrl: "https://education.sample-state.example/notifications/2026/vidya-sahayata-yojana",
        publisher: "Directorate of School Education (sample)",
        tier: "official",
        stance: "supports",
        date: "2026-08-14",
        quote:
          "The Government hereby notifies the Vidya Sahayata Yojana, a scholarship scheme for students of Classes 11 and 12 from families with annual income below ₹3,00,000.",
        quoteStatus: "verified",
      },
      {
        id: "e2",
        subclaimId: "s1",
        sourceTitle: "Cabinet approves Vidya Sahayata Yojana for Class 11–12 students",
        sourceUrl: "https://dailygazette.sample.example/education/cabinet-approves-vidya-sahayata",
        publisher: "The Daily Gazette (sample)",
        tier: "news",
        stance: "supports",
        date: "2026-08-15",
        quote: "The cabinet on Friday approved a scholarship scheme with an outlay of ₹480 crore for the 2026–27 academic year.",
        quoteStatus: "verified",
      },
      {
        id: "e3",
        subclaimId: "s2",
        sourceTitle: "Vidya Sahayata Yojana: Operational Guidelines 2026–27",
        sourceUrl: "https://education.sample-state.example/schemes/vidya-sahayata/guidelines-2026-27",
        publisher: "Directorate of School Education (sample)",
        tier: "official",
        stance: "contradicts",
        date: "2026-09-02",
        quote: "The scholarship amount is ₹12,000 per year, paid in two instalments, for up to two years.",
        quoteStatus: "verified",
      },
      {
        id: "e4",
        subclaimId: "s2",
        sourceTitle: "Frequently asked questions: Vidya Sahayata Yojana",
        sourceUrl: "https://education.sample-state.example/schemes/vidya-sahayata/faq",
        publisher: "Directorate of School Education (sample)",
        tier: "official",
        stance: "contradicts",
        date: "2026-10-10",
        quote: "Eligibility requires family income below ₹3,00,000 per year and at least 75% attendance in the previous academic year.",
        quoteStatus: "verified",
      },
      {
        id: "e5",
        subclaimId: "s2",
        sourceTitle: "Fact check: No, Vidya Sahayata does not pay ₹50,000 to every Class 12 student",
        sourceUrl: "https://verifydesk.sample.example/fact-check/vidya-sahayata-50000",
        publisher: "VerifyDesk (sample)",
        tier: "news",
        stance: "contradicts",
        date: "2026-11-18",
        quote:
          "The viral message inflates the amount more than fourfold and leaves out the income ceiling and the attendance requirement, the guidelines show.",
        quoteStatus: "verified",
      },
      {
        id: "e6",
        subclaimId: "s2",
        sourceTitle: "Forwarded message archive: “Vidya Sahayata ₹50,000 for all”",
        sourceUrl: "https://forwards-archive.sample.example/messages/vidya-sahayata-50000",
        publisher: "Forwards Archive (sample)",
        tier: "other",
        stance: "supports",
        date: null,
        quote: "₹50,000 seedha bank account mein, koi condition nahi.",
        // This page could not be opened when the sample was prepared. The link is kept; the quotation is flagged.
        quoteStatus: "not_rechecked",
      },
      {
        id: "e7",
        subclaimId: "s3",
        sourceTitle: "Circular: Registration schedule, Vidya Sahayata Yojana 2026–27",
        sourceUrl: "https://education.sample-state.example/schemes/vidya-sahayata/registration-schedule",
        publisher: "Directorate of School Education (sample)",
        tier: "official",
        stance: "supports",
        date: "2026-09-02",
        quote: "Online registration will close on 31 December 2026.",
        quoteStatus: "verified",
      },
      {
        id: "e8",
        subclaimId: "s3",
        sourceTitle: "Notice: Extension of the registration date",
        sourceUrl: "https://education.sample-state.example/schemes/vidya-sahayata/notice-extension",
        publisher: "Directorate of School Education (sample)",
        tier: "official",
        stance: "contradicts",
        date: "2026-11-28",
        quote: "The last date for registration is extended to 15 January 2027 for all eligible students.",
        quoteStatus: "verified",
      },
      {
        id: "e9",
        subclaimId: "s3",
        sourceTitle: "Students rush to register as the Vidya Sahayata deadline nears",
        sourceUrl: "https://dailygazette.sample.example/education/vidya-sahayata-registration-rush",
        publisher: "The Daily Gazette (sample)",
        tier: "news",
        stance: "neutral",
        date: "2026-12-08",
        quote: "Officials said the portal will stay open to applicants until the revised deadline.",
        quoteStatus: "verified",
      },
      {
        id: "e10",
        subclaimId: "s4",
        sourceTitle: "Parents’ forum thread: “Got my Vidya Sahayata money in 3 days”",
        sourceUrl: "https://parentsforum.sample.example/threads/vidya-sahayata-paisa-aa-gaya",
        publisher: "Parents’ Forum (sample)",
        tier: "other",
        stance: "supports",
        date: "2026-11-02",
        quote: "Mera paisa teen din mein bank mein aa gaya.",
        quoteStatus: "not_rechecked",
      },
      {
        id: "e11",
        subclaimId: "s4",
        sourceTitle: "Vidya Sahayata payment dates yet to be announced",
        sourceUrl: "https://dailygazette.sample.example/education/vidya-sahayata-payment-dates",
        publisher: "The Daily Gazette (sample)",
        tier: "news",
        stance: "neutral",
        date: "2026-12-01",
        quote: "Officials said the date of the first instalment will be announced after applications are verified.",
        quoteStatus: "verified",
      },
    ],
    limitations: [
      "This is a stored sample investigation. Every source, quotation and date in it was written for demonstration and none was retrieved from the web.",
      "In a live run, pages that cannot be opened (paywalls, scripts, blocked requests) keep their link but their quotations are marked “not re-checked”, and carry half weight.",
      "A verdict reflects the weight of the evidence found, not who made the claim or how widely it has spread. “Insufficient evidence” never means false.",
      "A newer notice can replace an older circular. DECODE AI flags a newer source that disagrees, but it cannot confirm that the date a page shows is its real publication date.",
    ],
    usage: null,
  };
}
