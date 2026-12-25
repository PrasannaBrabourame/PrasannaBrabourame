#!/usr/bin/env python3
"""One figure per section that needs one, each carrying that section's argument.

    python3 illusions.py

These are not decoration. Each figure restates the section's claim as a
picture a first-time reader can get without the caption:

  gap           Kanizsa triangle — a system you can see that nobody built
  capabilities  the same two bars, judged by eye and then measured
  learning      four quarters of tools; what came in, what got dropped
  ready         five questions, two boxes still empty, no score

Four, not seven. The Ebbinghaus, Necker, Müller-Lyer, Hermann grid and café
wall figures that used to sit on the other sections were tricks hunting for a
caption: a reader saw a puzzle, not the point. The sketches below those
sections already carry them, so the figures went.

Written with var(--ink), var(--teal), var(--amber) and var(--rule) and nothing
else, so they re-theme with the page like the other thirteen drawings. The
Kanizsa figure in particular depends on it: the triangle it suggests is made of
page colour, so it only works while the fill really is the page.
"""
import math, pathlib

import rough                    # the same pen the other thirteen drawings use

OUT = pathlib.Path(__file__).parent
W, H = 300, 168                 # a compact band, not a full-width sketch

INK, TEAL, AMBER = "var(--ink)", "var(--teal)", "var(--amber)"
RULE = "var(--rule)"
FONT = 'font-family="DejaVu Sans, Helvetica, Arial, sans-serif"'

# One pen per figure, seeded by name, so a rebuild is byte-identical and a
# diff only ever shows a real change.
def pen(name):
    return rough.R(seed=sum(ord(c) for c in name))


def wobble_disc_wedge(rr, cx, cy, r, facing, wedge=60, fill=INK, knots=9):
    """A disc with a wedge removed, drawn as if by hand.

    A drawn edge wanders slowly: the hand drifts over the whole arc, it does not
    tremble once per millimetre. So the radius is varied at a handful of knots
    and a Catmull-Rom spline is run through them. Jittering every segment
    instead gives a scalloped edge that reads as badly drawn, not hand drawn.

    The two cut edges stay straight and exact. The illusory triangle is built
    out of their alignment, and wobbling those is what kills the effect.
    """
    a0 = math.radians(facing + wedge / 2)
    a1 = math.radians(facing - wedge / 2 + 360)
    pts = []
    for i in range(knots + 1):
        a = a0 + (a1 - a0) * i / knots
        k = r + rr.j(1.6)                      # drift, measured in whole pixels
        pts.append((cx + k * math.cos(a), cy + k * math.sin(a)))

    # Catmull-Rom through the knots, as cubic beziers
    d = "M %.1f %.1f L %.1f %.1f" % (cx, cy, pts[0][0], pts[0][1])
    for i in range(len(pts) - 1):
        p0 = pts[max(i - 1, 0)]
        p1, p2 = pts[i], pts[i + 1]
        p3 = pts[min(i + 2, len(pts) - 1)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6.0, p1[1] + (p2[1] - p0[1]) / 6.0)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6.0, p2[1] - (p3[1] - p1[1]) / 6.0)
        d += " C %.1f %.1f %.1f %.1f %.1f %.1f" % (c1[0], c1[1], c2[0], c2[1], p2[0], p2[1])
    return ('<path d="%s Z" fill="%s" stroke="%s" stroke-width="1.1" '
            'stroke-linejoin="round"/>' % (d, fill, fill))


def svg(name, body, label):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
            f'role="img" aria-label="{label}">\n  ' + "\n  ".join(body) + "\n</svg>\n")


def tick(x, y, s=9, color=TEAL, w=2.2, rr=None):
    """A check mark whose bottom-left corner sits at (x, y), drawn by hand."""
    if rr is None:
        rr = pen("tick")
    return (rr.line(x, y - s * 0.45, x + s * 0.4, y, w, color, passes=1, rough=.8)
            + rr.line(x + s * 0.4, y, x + s, y - s, w, color, passes=1, rough=.8))


def qmark(x, y, size=14, color=INK, opacity=1):
    return (f'<text x="{x}" y="{y}" {FONT} font-size="{size}" font-weight="600" '
            f'text-anchor="middle" fill="{color}" opacity="{opacity}">?</text>')


# ── gap: a triangle nobody drew ───────────────────────────────────────────
def kanizsa():
    rr = pen("gap")
    cx, cy, r, disc, wedge = W / 2, H / 2, 54, 29, 60
    out = []
    for a in (-90, 30, 150):
        x = cx + r * math.cos(math.radians(a))
        y = cy + r * math.sin(math.radians(a))
        out.append(wobble_disc_wedge(rr, x, y, disc, a + 180, wedge, INK))
    out.append(f'<circle cx="{cx + rr.j(.5):.1f}" cy="{cy + rr.j(.5):.1f}" '
               f'r="2.8" fill="{AMBER}"/>')
    return out, ("Three discs with a wedge cut from each. A bright triangle appears "
                 "between them although no triangle is drawn.")


# ── caps: measured, not judged ────────────────────────────────────────────
def measured():
    rr = pen("caps")
    out = []
    bw, bh = 66, 18
    # left: judged by eye. Same bar, two grounds, and they do not look equal.
    lx = 18
    # grounds are hatched, the way a pen shades: light and heavy, same ink
    out.append(rr.hachure(lx, 34, 118, 48, INK, 11, 1.0, .22))
    out.append(rr.hachure(lx, 90, 118, 48, INK, 5, 1.4, .55))
    for y in (49, 105):
        out.append(f'<rect x="{lx + 26}" y="{y}" width="{bw}" height="{bh}" fill="{TEAL}"/>')
    out.append(qmark(lx + 59, 24, 15, AMBER))
    # right: measured. Same two bars on plain ground under a ruler.
    rx = 164
    for y in (49, 105):
        out.append(f'<rect x="{rx + 26}" y="{y}" width="{bw}" height="{bh}" fill="{TEAL}"/>')
    # guides from both bar ends down to the ruler
    for x in (rx + 26, rx + 26 + bw):
        out.append(rr.line(x, 46, x, 150, 1.2, AMBER, passes=1, rough=.7, op=.85))
    # the ruler
    ry = 150
    out.append(f'<line x1="{rx + 10}" y1="{ry}" x2="{rx + 108}" y2="{ry}" '
               f'stroke="{INK}" stroke-width="1.6" stroke-linecap="round"/>')
    for i in range(0, 11):
        x = rx + 10 + i * 9.8
        h = 7 if i % 5 == 0 else 4
        out.append(f'<line x1="{x:.1f}" y1="{ry}" x2="{x:.1f}" y2="{ry - h}" '
                   f'stroke="{INK}" stroke-width="1.3"/>')
    out.append(tick(rx + 54, 26, 10, TEAL))
    # a thin divider so the two halves read as "before / after"
    out.append(f'<line x1="150" y1="30" x2="150" y2="150" stroke="{RULE}" stroke-width="1"/>')
    return out, ("Two identical teal bars. On the left they sit on a light and a dark "
                 "ground and look different. On the right the same bars sit under a "
                 "ruler and are plainly equal.")


# ── learning: the tools change every quarter ──────────────────────────────
def quarters():
    rr = pen("learning")
    out = []
    cols = (52, 117, 182, 247)
    tw, th, gap = 40, 13, 4
    base = 126
    # new-this-quarter (amber) vs carried over (teal) per quarter, bottom-up;
    # 'x' is a tool that was dropped that quarter, drawn as a dashed ghost
    plan = (
        ("t", "t", "t", "t"),
        ("t", "t", "a", "a"),
        ("t", "a", "a", "a"),
        ("t", "a", "a", "a"),
    )
    dropped = (0, 2, 3, 3)
    out.append(rr.line(22, base + 1, 278, base + 1, 1.6, INK, passes=2, rough=.8))
    for q, (cx, stack) in enumerate(zip(cols, plan)):
        for i, kind in enumerate(stack):
            y = base - (i + 1) * (th + gap) + gap
            if kind == "a":
                # solid body, drawn edge. Hatching a 40x13 block is invisible at
                # display size and cost 50 KB across the sixteen of them.
                out.append(f'<rect x="{cx - tw/2}" y="{y}" width="{tw}" height="{th}" '
                           f'rx="2" fill="{AMBER}" opacity="0.92"/>')
                out.append(rr.rect(cx - tw/2, y, tw, th, 1.5, AMBER, r=2, passes=1))
            else:
                out.append(rr.rect(cx - tw/2, y, tw, th, 1.7, TEAL, r=2, passes=1))
        # ghosts of what was dropped, floating above the stack
        for j in range(dropped[q]):
            y = base - (len(stack) + 1 + j) * (th + gap) + gap
            out.append(f'<rect x="{cx - tw/2 + 6}" y="{y + 2}" width="{tw - 12}" '
                       f'height="{th - 4}" rx="2" fill="none" stroke="{RULE}" '
                       f'stroke-width="1.3" stroke-dasharray="3 3"/>')
        out.append(f'<text x="{cx}" y="{base + 20}" {FONT} font-size="11" text-anchor="middle" '
                   f'fill="{INK}" opacity="0.7">Q{q + 1}</text>')
    # the arrow of time
    out.append(rr.arrow(26, base + 32, 274, base + 32, 1.2, RULE, head=7, op=.9))
    return out, ("Four quarters side by side, each with a stack of four tools. "
                 "More of each stack is amber, meaning new that quarter, and more "
                 "dashed outlines of dropped tools float above it as the year goes on.")


# ── ready: five questions, no score ───────────────────────────────────────
def checklist():
    rr = pen("ready")
    out = []
    answers = ("tick", "tick", "empty", "tick", "empty")
    for i, a in enumerate(answers):
        y = 28 + i * 25
        out.append(rr.ellipse(40, y, 9, 9, 1.6, INK, passes=1))
        out.append(qmark(40, y + 4.5, 12, INK))
        # the question itself, as a line of varying length
        ln = (118, 96, 132, 104, 124)[i]
        out.append(rr.line(60, y, 60 + ln, y, 2.4, RULE, passes=1, rough=.9))
        bx, by = 236, y - 8
        if a == "tick":
            out.append(rr.rect(bx, by, 16, 16, 1.5, INK, r=2, passes=1))
            out.append(tick(bx + 3.5, by + 12, 9, TEAL, rr=rr))
        else:
            out.append(rr.rect(bx, by, 16, 16, 2, AMBER, r=2, passes=1))
            out.append(rr.arrow(bx + 44, y, bx + 28, y, 1.8, AMBER, head=7))
    # deliberately no total line: there is no score at the end
    return out, ("A checklist of five questions. Three boxes are ticked. Two are "
                 "empty, outlined in amber, with an arrow pointing at each. There "
                 "is no total.")


FIGURES = {
    "g-illu-gap": kanizsa,
    "g-illu-caps": measured,
    "g-illu-learning": quarters,
    "g-illu-ready": checklist,
}


def main():
    for name, fn in FIGURES.items():
        body, label = fn()
        (OUT / f"{name}.svg").write_text(svg(name, body, label), encoding="utf-8")
        print("  %-20s %4d bytes" % (name + ".svg", (OUT / f"{name}.svg").stat().st_size))


if __name__ == "__main__":
    main()
