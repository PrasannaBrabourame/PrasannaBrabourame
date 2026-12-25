import { JSDOM } from "jsdom";
import fs from "fs";

const html = fs.readFileSync(new URL("./docs/index.html", import.meta.url), "utf8");

// jsdom has no SVG geometry; stub getTotalLength so the animator can run
const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true });
const { window } = dom;
window.SVGPathElement && (window.SVGPathElement.prototype.getTotalLength = function () { return 120; });
window.SVGElement.prototype.getTotalLength = function () { return 120; };
 window.HTMLCanvasElement.prototype.getContext = () => null;
window.IntersectionObserver = class {
  constructor(cb) { this.cb = cb; this.seen = []; }
  observe(el) { this.seen.push(el); }
  unobserve() {}
  trigger() { this.cb(this.seen.map(t => ({ isIntersecting: true, target: t })), this); }
};
const observers = [];
const RealIO = window.IntersectionObserver;
window.IntersectionObserver = class extends RealIO {
  constructor(cb, o) { super(cb, o); observers.push(this); }
};
window.matchMedia = q => ({ matches: false, addListener(){}, removeListener(){} });

// run the page's inline script
const code = html.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/)[1];
window.eval(code);

const d = window.document;
const fail = [];
// Counted, because the old report was "all " + (8 + steps) + "+ checks passed":
// a number worked out by hand, with a "+" admitting it was a guess. A suite
// that cannot say how much it ran cannot tell you when it stops running.
let checks = 0;
const ok = (c, m) => { checks++; if (!c) fail.push(m); };

// ---- draw animation ----
ok(d.documentElement.classList.contains("anim"), "anim: .anim class not applied");
const sk = d.querySelectorAll("svg.sk");
ok(sk.length === 6, `anim: expected 6 animated diagrams, got ${sk.length}`);
  // the three small glyphs are decorative marks, not diagrams — they must NOT
  // be class="sk", or they would sit invisible until scrolled into view
  ok(d.querySelectorAll(".principle .glyph svg").length === 3, "glyphs: expected 3");
  ok([...d.querySelectorAll(".principle .glyph svg")].every(g => !g.classList.contains("sk")),
     "glyphs: a glyph is marked as an animated diagram");
const prepared = [...d.querySelectorAll("svg.sk path.st")]
  .filter(p => !(p.parentNode.classList && p.parentNode.classList.contains("hh")));
const withDash = prepared.filter(p => p.style.strokeDasharray);
ok(withDash.length === prepared.length,
   `anim: ${prepared.length - withDash.length} of ${prepared.length} strokes not prepared`);
const inHachure = [...d.querySelectorAll("svg.sk g.hh path.st")];
ok(inHachure.every(p => !p.style.strokeDasharray),
   "anim: hachure strokes were prepared for drawing (should fade instead)");
ok(prepared.every(p => p.style.strokeDashoffset && p.style.strokeDashoffset !== "0"),
   "anim: strokes not hidden before scroll");

observers.forEach(o => o.trigger());
await new Promise(r => setTimeout(r, 1600));
ok(prepared.every(p => p.style.strokeDashoffset === "0"), "anim: strokes never drew");
ok([...sk].every(s => s.classList.contains("drawn")), "anim: .drawn never applied");

// ---- scroll spy / nav ----
ok(d.getElementById("yr").textContent.length === 4, "footer: year not set");

// A floor, so a block that throws early cannot leave a passing-looking suite
// behind. The quiz this used to walk through lives in the self-check section,
// which the trim removed, so there is no step count to assert any more.
ok(checks >= 10, `self: only ${checks} checks ran, so a block stopped early`);

console.log(fail.length
  ? "FAIL\n - " + fail.join("\n - ")
  : `draw animation / glyphs / footer clean (${checks} checks)`);
process.exit(fail.length ? 1 : 0);
