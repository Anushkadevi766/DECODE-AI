import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPublicHttpUrl, classifyTier, groundEvidence, hostOf, isPrivateIPv4, isPrivateIPv6, normalizeUrl, quoteAppearsIn } from "./citations.js";

test("normalizeUrl ignores case, trailing slash, fragments and utm_*", () => {
  assert.equal(normalizeUrl("https://Example.gov.in/a/b/?utm_source=x&q=1#frag"), normalizeUrl("https://example.gov.in/a/b?q=1"));
  assert.notEqual(normalizeUrl("https://example.gov.in/a"), normalizeUrl("https://example.gov.in/b"));
});

test("hostOf strips www", () => {
  assert.equal(hostOf("https://www.PIB.gov.in/x"), "pib.gov.in");
  assert.equal(hostOf("not a url"), "");
});

test("SSRF guard rejects non-public targets", () => {
  const bad = [
    "file:///etc/passwd", "ftp://example.com/x", "http://localhost/x", "http://127.0.0.1/x", "http://10.1.2.3/x",
    "http://192.168.0.5/x", "http://172.20.0.1/x", "http://169.254.169.254/latest/meta-data", "http://[::1]/x",
    "http://user:pw@example.com/x", "https://example.com:8443/x", "http://intranet/x", "http://printer.local/x", "http://svc.internal/x",
    "http://100.64.0.1/x", "http://0.0.0.0/x",
  ];
  for (const u of bad) assert.equal(checkPublicHttpUrl(u).ok, false, u);
  for (const u of ["https://pib.gov.in/press", "http://www.thehindu.com/a", "https://example.com:443/x"]) assert.equal(checkPublicHttpUrl(u).ok, true, u);
});

test("private address helpers", () => {
  assert.ok(isPrivateIPv4("10.0.0.1") && isPrivateIPv4("127.0.0.1") && isPrivateIPv4("169.254.169.254"));
  assert.ok(!isPrivateIPv4("8.8.8.8") && !isPrivateIPv4("172.32.0.1"));
  assert.ok(isPrivateIPv6("::1") && isPrivateIPv6("fe80::1") && isPrivateIPv6("fd00::1") && isPrivateIPv6("::ffff:10.0.0.1"));
  assert.ok(!isPrivateIPv6("2606:4700::1111"));
});

test("tier is decided by domain rules", () => {
  assert.equal(classifyTier("https://pib.gov.in/x"), "official");
  assert.equal(classifyTier("https://www.education.nic.in/x"), "official");
  assert.equal(classifyTier("https://www.who.int/x"), "official");
  assert.equal(classifyTier("https://www.thehindu.com/news/x"), "news");
  assert.equal(classifyTier("https://economictimes.indiatimes.com/x"), "news");
  assert.equal(classifyTier("https://www.boomlive.in/x"), "news");
  assert.equal(classifyTier("https://random-blog.example/x"), "other");
  assert.equal(classifyTier("https://notgov.in.evil.example/x"), "other");
  assert.equal(classifyTier("https://thehindu.com.evil.example/x"), "other");
});

test("citation firewall drops anything the search tool did not cite", () => {
  const candidates = [
    { url: "https://a.gov.in/x/", title: "cited" },
    { url: "https://invented.example/y", title: "made up" },
    { url: "https://B.in/z?utm_campaign=1", title: "cited, tracking param" },
  ];
  const { kept, dropped } = groundEvidence(candidates, ["https://a.gov.in/x", "https://b.in/z"]);
  assert.deepEqual(kept.map((k) => k.title), ["cited", "cited, tracking param"]);
  assert.deepEqual(dropped.map((k) => k.title), ["made up"]);
});

test("quote check survives curly quotes, dashes, spacing and case; rejects paraphrase and tiny strings", () => {
  const page = "Home » Notice\n\nThe last date for  registration is extended to 15 January 2027 – for all eligible students.";
  assert.ok(quoteAppearsIn(page, "The last date for registration is extended to 15 January 2027 - for all eligible students."));
  assert.ok(quoteAppearsIn("He said “registration is open” today", 'He said "registration is open" today'));
  assert.ok(!quoteAppearsIn(page, "Registration closes on 31 December 2026."));
  assert.ok(!quoteAppearsIn(page, "extended"));
  assert.ok(!quoteAppearsIn(page, ""));
});
