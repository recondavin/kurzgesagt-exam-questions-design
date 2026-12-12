# The model question: how one maths question is explained and answered

2025 Paper 1 Q8 ("Maximum profit", chapter 10) is the standard. Every other question is brought up to it.
What the user asked for, in their words: a T for text and a pen symbol for drawing in the answer box; the Qwen
"Steve Taylor" narration; "Shorter, more picture"; "Teacher talking you through"; "Show where the marks are";
"Try first, then explain".

The data lives in `tools/maths/questions/chNN.json`. `python3 tools/maths/build_maths.py` writes `maths/qN.js`,
`node tools/maths/tests/check.mjs` checks it, and `node tools/maths/build_maths_narration.mjs` writes the
narration lines.

## Answering: T and pen

Every answer box has two buttons at the top right: **T** (type) and the **pen** (draw). The choice is saved
(localStorage `mx-answer-mode`), so it stays the same from part to part.

- **T** gives the usual typed box or choices.
- **The pen** gives a sheet of paper to write or draw on, with Undo, Clear and a Done button. It is squared
  paper, or the part's own axes when the part has a `pad`. On a phone, the first tap opens it full screen.
- **A graph with `pad.check`** is marked the way the marking scheme counts it:
  - each point the curve goes through (green ring) or misses (red ring);
  - whether the curve counts: it runs from start to end with no gap and passes through at least half the points.
  - What's off is said in plain words, and the right curve shows dashed under yours.
- **Anything else drawn** is marked by you: it shows the full-marks answer and asks "Does yours match?"
- Parts that are only drawn (`answer.type` "none" with a `pad`) open on the pen, and T is switched off.

## A part, field by field

```jsonc
{
  "l": "(b)(i)", "q": "...", "marks": 15, "answer": {...}, "scheme": "...",   // as before
  "ask": "Find Q′(x), then the x that gives the maximum second-year profit.",  // short, plain
  "voice": "Part b. Fifteen marks across b one and b two ...",                  // the teacher's intro, spoken
  "marking": {
    "scale": "15D", "of": 15, "shared": "(b)(i) and (b)(ii)",                   // shared: when marks cover several parts
    "from": "the 2025 marking scheme",
    "levels": [ { "m": 4, "for": "1 step right ..." }, ..., { "m": 15, "for": "full marks" } ],
    "lose": "−1 for ...",                                                        // optional
    "voice": "So that's fifteen marks ..."                                        // spoken on the end card
  },
  "idea": { "title": "Maximum means slope zero", "text": "One short sentence.", "vis": {...}, "voice": "..." },
  "steps": [
    {
      "say": "Set it equal to zero.",                    // on screen: a few words
      "math": ["-3x+9.6=0"],
      "vis": { "t": "graph", ... },                      // a picture for every step
      "voice": "Step two. The top is where ...",         // what the teacher says
      "try": {                                           // try first: asked before the step is shown
        "q": "To find the top, set…",
        "options": ["$Q'(x)=0$", "$Q(x)=0$", "$x=0$"],   // 2 to 4; vary where the right one sits
        "a": 0,
        "say": "Step two. To find the top, what do you set equal to zero?",  // spoken question
        "vis": { ... }                                   // optional picture while asking
      },
      "mark": { "at": 8, "why": "Step 2: $Q'(x)=0$" }    // the marks bar fills to 8 with a red tick and this note
    }
  ],
  "pad": {                                               // only for parts answered by drawing
    "vis": { "t": "graph", "x": [0, 7.5], "y": [-4, 16.5], "ticks": { "x": 1, "y": 2 }, "xlab": "x", "ylab": "P(x)" },
    "check": { "f": "-1.5x^2+10.5x-4", "from": 0, "to": 7, "pts": [[0, -4], [1, 5], ...] }
  },
  "tip": null
}
```

## How it plays on the desk

1. **The question card.** Open a part and the teacher reads `voice` (subtitles show until the audio exists).
   The marks bar starts empty under the picture.
2. **Have a go** in the answer box, with T or the pen.
3. **Walk it through.** Each step with a `try` asks its question first. Pick an answer, or press Next to be
   shown it.
   - The right option gets ✓ and the wrong one ✗.
   - Then the step opens: picture, a few words, the teacher's `voice`, and the marks bar fills to `mark.at`
     with a red tick and `mark.why`.
4. **The end card** shows the marking ladder (`marking.levels`, full marks highlighted, the `lose` row) and the
   teacher reads `marking.voice`.

## Writing the words

- `say`, `ask`, `idea.text`: as short as possible. The picture and the voice carry the rest.
- `voice` lines are spoken, so they have no `$`, `\`, `^`, `=`, `≤`, `≥`, `−` or `€`; the checker and
  `build_maths_narration.mjs` reject them.
  - Write symbols out: "Q dash of x", "minus three x plus nine point six", "euro".
  - Talk like a teacher at the desk: "Step two.", "Not Q of x: that would find where the profit is zero."
- Take the marks from the real marking scheme: the scale (5C, 10D, 15D), its levels and what each level needs.
  `mark.at` must rise step by step and finish at or below full marks.
- `pad.check.pts` are the points the scheme counts (the table values). Each must lie on `f`.

## Narration

1. `build_maths_narration.mjs` writes `tools/narration/maths_lines.json`. Clip ids are
   `mx-<question id>-<part>-intro|<step>|<step>q|end`, plus the shared `mx-yes` ("That's it.") and `mx-no`
   ("Not quite. Watch this.").
2. `generate_narration.py` reads that file along with the other subjects.
3. The audio is made in the user's own Qwen voice on their Windows machine with
   `tools\narration\update_voice_windows.bat` (it pulls, generates, commits and pushes `assets/narration`).
4. Until a clip exists, its words show as a subtitle; once it exists, the subtitle hides and the voice plays.

## Films: "How to do it" as animation, on the desk

The user showed a 60-second calculus explainer and asked for "one question in this style that he did". A standalone
portrait film was rejected ("not like that you just copied his video i mean it shows an actual exam question and
displays something like that"). So the film plays in the desk card, beside the real paper with the part lit up, in
place of the step list. 2022 P1 Q10 (the hurling ball), parts (a)(i)-(iv) and (b), is the first.

- **The look.** A dark panel the card's width, one idea a screen:
  - a gradient serif title and a plain question;
  - one picture where the motion makes the point (a glowing curve, a dot sliding along it with its tangent, the ball
    on the height axis);
  - one line of maths, a live number in typewriter type, and a short caption.
  It is original and carries no branding of his. On a short screen the picture shrinks, so the maths, the caption and
  the marks bar above the panel stay in view with it.
- **The flow.** The part opens on Have a go as usual. Next opens the film ("How to do it"). Next then moves screen
  to screen (its small line names the next screen, or says Show me while a screen asks). After the last screen, Next
  opens The answer card with the marks ladder.
- **The data.** `maths/films/<question id>.js` sets `window.MathsFilms[id] = { parts: { <part index>: [screens] } }`.
  `maths/maths-film.js` plays it (`MathsFilmPlayer.mount`); `maths/maths-film.css` styles it. The desk loads both for
  the ids in `FILMS` (maths-desk.js). A part with no screens keeps the step list.
  - A screen is `{ title, q, graph: {x, y, ticks, xlab, ylab}, dur, voice, voice2, acts }`.
  - Acts are timed in seconds from the start of the screen (`at`, `dur`). Everything is drawn from the screen's clock,
    so play-again is exact.
- **Act kinds.**
  - `curve`: drawn in (`faint` for a background curve).
  - `ride`: a dot sliding along a curve. Options: `tangent`, `ball` (the height on the upright axis), `trace`, and
    `read(x, y, slope, fx)` for the live number.
  - `pt`: a point, with an optional label (`pos` r, l, t, b) and ring.
  - `drop`: dashed lines from a point to both axes, with gold values (`xl`, `yl`).
  - `hline`, `vline` (`ly`: the label's height).
  - `span`: equal stretches either side of a mirror line.
  - `tex`, `cap`, `read`: the maths, caption and fixed number. The latest one shows.
  - `sign`: positive / zero / negative, driven by the latest ride.
  - `ask`: try first. The screen stops at it until it's answered (or Show me, or Next). `right` and `wrong` say why.
  - `mark`: `{ m, why }`, what the part is worth at that moment of the working. It fills the marks bar with a red
    tick, so the marks land where the scheme gives them. Take `m` from the part's `marking` levels.
  - `probe`: `{ at, f, from, to, slope, read(x, y, slope, fx), c }`. From `at` the curve is live (see below).
  - `hline` with `drag: { f, from, to, at, min, max, snap, name, read(y, crossings, fx) }`: a level line the student
    can pull up and down, from `drag.at`.
- **The graphs are live** (the user: "the graphs should be graphable and interactive"). Once a screen has drawn its
  curve, the student can work the graph themselves. While a screen is asking, none of this works, so try-first stays
  honest.
  - *Along the curve.* Hover, drag or tap on the graph, or focus it and use the arrow keys (Shift for big steps, Home
    and End). A dot follows the curve, with its values in gold tags on both axes and in the live number. On a slope
    screen (`slope: true`) the tangent shows, the slope is the live number and the up/flat/down row follows it. The dot
    stops on the times the screen has marked with a `pt` or `drop` (the top at 1.25 s, the catch at 2.4 s), so the
    exact values can be read.
  - *A level line.* Pull the line (or use up/down on the focused graph). Where it crosses the curve shows as rings
    with their times, and the live number says it ("h = 3.00 m → t = 0.44 s or t = 2.06 s", or "it never gets that
    high"). It snaps to `snap` values (3.2 m in (a)(iii)). A finger has a wider grab zone than a mouse.
  - *Graph it.* The button above the panel opens `y =` with a box. Any formula in t (`1.2 + 5t - 2t^2`, `h = ...`,
    `dh/dt = -4t + 5`) is drawn in orange on the same axes, the dot shows its value too ("yours = ..."), and the line
    under the box says how many of the screen's points it goes through ("Through 3 of the 3 points ✓"). A letter
    other than t says "Use t for the time."
  - The film's colours (cyan, violet, pink, gold) are its own; orange is only ever the student's curve.
  - Give every graph screen a `probe` once its curve is drawn, and a dragged `hline` wherever the working asks "when
    is it this high" (or any other level).
- **Voice.** Each screen has `voice` (as it opens; on a screen that asks, it ends on the question) and `voice2` (after
  the question, after "That's it" or "Not quite"). `build_maths_narration.mjs` adds them as
  `mx-<id>-<part>-f<screen>` and `-f<screen>b`. Until a clip is made, its words are the subtitle under the panel.
