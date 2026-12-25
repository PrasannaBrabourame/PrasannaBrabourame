// Integrity: is docs/ actually what the sources say, do the links go anywhere,
// and can a screen reader get through it.
//
// The other five suites check behaviour — the quiz, the animator, the theme.
// None of them notices if docs/ is stale, if a nav link points at a section
// that was renamed, or if a heading level is skipped. Those fail silently and
// in public, which is the worst combination.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = p => fileURLToPath(new URL(p, import.meta.url));
const read = p => fs.readFileSync(here(p), "utf8");

const html = read("./docs/index.html");
const notfound = read("./docs/404.html");
const template = read("./template.html");

const fail = [];
let checks = 0;
const check = (c, m) => { checks++; if (!c) fail.push(m); };

// Markup only. Attributes cannot live inside a <style> or <script>, and both
// blocks are full of text that looks like markup — the inline script builds
// href="#" strings by concatenation, and the favicon is an entire <svg> inside
// a link attribute. Scanning the raw file finds all of it and reports nonsense.
const strip = s => s
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/<script[\s\S]*?<\/script>/g, "")
  .replace(/<style>[\s\S]*?<\/style>/g, "")
  // Only the favicon: it is an entire <svg> inside an href, so every element
  // scan below would report it as an unnamed graphic. Other <link> tags stay,
  // because rel="me" carries real URLs that the http:// check must see.
  .replace(/<link\b[^>]*href="data:[^"]*"[^>]*>/g, "");
const markup = strip(html);

// ── 1. is docs/ what the sources would produce? ───────────────────────────
// The failure this exists for: regenerate the drawings, forget to rebuild, and
// docs/ keeps serving the previous ones. Nothing else catches it, and it has
// happened. Comparing the SVG bodies is cheaper than re-running the build and
// catches the same thing, plus any hand-edit of docs/.
{
  const names = [...template.matchAll(/\{\{SVG:([a-z0-9-]+)\}\}/g)].map(m => m[1]);
  check(names.length > 0, "build: template references no drawings at all");

  for (const name of new Set(names)) {
    const file = here(`./diagrams/${name}.svg`);
    const exists = fs.existsSync(file);
    check(exists, `build: template references ${name}.svg, which does not exist`);
    if (!exists) continue;

    // The build strips the XML prolog and may add class="sk", so compare the
    // inside of the <svg>, which it never rewrites.
    const body = fs.readFileSync(file, "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim();
    const sample = body.length > 400 ? body.slice(0, 400) : body;
    check(sample.length > 0 && html.includes(sample),
      `build: docs/index.html does not contain the current ${name}.svg — regenerated without rebuilding?`);
  }

  for (const [label, doc] of [["index.html", html], ["404.html", notfound]]) {
    const left = doc.match(/\{\{[A-Za-z0-9_:-]+\}\}/g);
    check(!left, `build: ${label} has unresolved placeholders: ${left && left.join(", ")}`);
  }

  // A stamp reading "<sha>-dirty" says the page was built from uncommitted
  // sources, so its revision link points at a commit that is not what shipped.
  // This has gone out three times. ALLOW_DIRTY=1 is the deliberate local
  // preview, and failing someone for the thing they just asked for would only
  // teach them to skip the suite.
  if (process.env.ALLOW_DIRTY !== "1") {
    check(!/-dirty/.test(html), "build: the stamp says the page was built from an uncommitted tree");
  }
  const rev = html.match(/class="rev"[^>]*>([0-9a-f]{7,40})/);
  check(rev, "build: the footer carries no revision");
}

// ── 2. do the links go anywhere? ──────────────────────────────────────────
{
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  const anchors = [...new Set([...markup.matchAll(/href="#([^"]+)"/g)].map(m => m[1]))];
  check(anchors.length > 0, "links: the page has no internal anchors, which cannot be right");
  for (const a of anchors) {
    check(ids.has(a), `links: href="#${a}" points at an id that does not exist`);
  }

  // Not a style preference: an http:// link on an https page is a downgrade a
  // visitor cannot see coming.
  const insecure = [...markup.matchAll(/href="(http:\/\/[^"]*)"/g)].map(m => m[1]);
  check(insecure.length === 0, `links: plain http link(s): ${insecure.join(", ")}`);

  // There are none today. The check is for the one somebody adds later:
  // target="_blank" without rel hands the new page a window.opener reference
  // back to this one.
  for (const tag of markup.match(/<a\b[^>]*target="_blank"[^>]*>/g) || []) {
    check(/rel="[^"]*noopener/.test(tag), `links: target="_blank" without rel="noopener": ${tag.slice(0, 80)}`);
  }

  // A link whose only content is an icon announces as "link" and nothing else.
  for (const m of markup.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const named = m[2].replace(/<[^>]+>/g, "").trim().length > 0 || /aria-label=/.test(m[1]);
    check(named, `links: a link has no discernible text: ${m[0].slice(0, 70)}`);
  }
}

// ── 3. can a screen reader get through it? ────────────────────────────────
{
  check(/<html lang="[a-z]{2}(-[A-Za-z]{2})?"/.test(html), "a11y: <html> has no lang");

  const levels = [...markup.matchAll(/<h([1-6])[\s>]/g)].map(m => Number(m[1]));
  check(levels.filter(l => l === 1).length === 1,
    `a11y: expected exactly one h1, found ${levels.filter(l => l === 1).length}`);
  check(levels[0] === 1, "a11y: the first heading on the page is not the h1");

  // Jumping h2 -> h4 tells anyone navigating by heading that a section is
  // missing. It is invisible on screen, which is why it survives.
  for (let i = 0; i < levels.length - 1; i++) {
    check(levels[i + 1] - levels[i] <= 1,
      `a11y: heading level jumps h${levels[i]} to h${levels[i + 1]}, skipping a level`);
  }

  for (const tag of markup.match(/<img\b[^>]*>/g) || []) {
    check(/\salt=/.test(tag), `a11y: <img> with no alt: ${tag.slice(0, 80)}`);
  }

  // Every drawing here is decoration beside prose that already says the same
  // thing, so each should be hidden rather than announced as an unnamed graphic.
  for (const tag of markup.replace(/<link\b[^>]*>/g, "").match(/<svg\b[^>]*>/g) || []) {
    check(/aria-hidden|aria-label|role=/.test(tag), `a11y: <svg> with no name and not hidden: ${tag.slice(0, 80)}`);
  }

  for (const tag of markup.match(/<(input|textarea|select)\b[^>]*>/g) || []) {
    const id = (tag.match(/\sid="([^"]+)"/) || [])[1];
    const labelled = /aria-label(ledby)?=/.test(tag) ||
      (id && new RegExp(`<label[^>]*for="${id}"`).test(markup)) ||
      /type="(submit|button|hidden)"/.test(tag);
    check(labelled, `a11y: form control with no label: ${tag.slice(0, 80)}`);
  }

  // A positive tabindex reorders the whole page's focus sequence, not just its
  // own element.
  const positive = [...markup.matchAll(/tabindex="([1-9][0-9]*)"/g)].map(m => m[1]);
  check(positive.length === 0, `a11y: positive tabindex: ${positive.join(", ")}`);
}

// ── 4. the things that only show up somewhere else ────────────────────────
// A broken share card or a wrong canonical is invisible on the page itself and
// shows up in someone else's feed, where nobody will mention it.
{
  const meta = (re, label) => {
    const m = html.match(re);
    check(m, `meta: ${label} missing`);
    return m && m[1];
  };

  const title = meta(/<title>([^<]*)<\/title>/, "<title>");
  check(title && title.length <= 70, `meta: title is ${title && title.length} chars; search results cut around 60-70`);

  const desc = meta(/<meta name="description" content="([^"]*)"/, "description");
  check(desc && desc.length >= 50 && desc.length <= 160,
    `meta: description is ${desc && desc.length} chars, outside the 50-160 that renders whole`);

  const canonical = meta(/<link rel="canonical" href="([^"]*)"/, "canonical");
  const ogUrl = meta(/<meta property="og:url" content="([^"]*)"/, "og:url");
  check(canonical === ogUrl, `meta: canonical (${canonical}) and og:url (${ogUrl}) disagree`);
  check(canonical && canonical.startsWith("https://"), "meta: canonical is not https");

  // An og:image that 404s gives a blank card on LinkedIn and Slack, and the
  // page itself looks perfect.
  const ogImage = meta(/<meta property="og:image" content="([^"]*)"/, "og:image");
  if (ogImage) {
    const rel = ogImage.replace(/^https?:\/\/[^/]+/, "").replace(/^\/[^/]+\//, "");
    const file = here(path.join("./docs", rel));
    check(fs.existsSync(file), `meta: og:image points at ${rel}, which is not in docs/`);
  }
  check(/<meta property="og:image:alt"/.test(html), "meta: og:image has no alt");
  check(/<meta name="twitter:card"/.test(html), "meta: no twitter:card");

  // noindex on the 404 keeps it out of search results, where it is worse than
  // useless.
  check(/<meta name="robots" content="noindex">/.test(notfound), "meta: 404 is not noindex");
}

// A suite that quietly stops running most of itself still prints a pass. This
// is the floor it was at when written; it should only ever go up.
check(checks >= 90, `self: only ${checks} checks ran, which means a block stopped executing`);

console.log(fail.length
  ? "FAIL\n - " + fail.join("\n - ")
  : `build freshness / links / a11y / share metadata clean (${checks} checks)`);
process.exit(fail.length ? 1 : 0);
