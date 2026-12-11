# Every Ordinary Level Maths question: the brief for the second extraction (2026-12-11)

The user: "get ordinary level every single exam question thats available online". The site already has 66 questions
(chapters 10-14, from the June 2015-2025 papers; `tools/maths/questions/ch10.json` ... `ch14.json`). This pass adds
every other Ordinary Level question on the current course: the June papers 2014-2026 (all their questions), the
first schools' Project Maths papers 2011-2013, and the SEC's sample papers 2011-2014 (each repeated question once).
Papers from before Project Maths (the old course) are left out: they test a different course.

Each extraction agent gets a list of questions (by paper) and does exactly those. Everything in `tools/maths/BRIEF.md`
applies (the JSON schema, answers, steps, visuals, the quality bar) except where this file says otherwise. The pictures
on the steps follow `tools/maths/SCENES.md` (read it all, including "The rest of the course").

## Sources (already downloaded; never fetch anything from the web)
Folder: `/tmp/claude-0/-home-user-kurzgesagt-exam-questions-design/a22a37c4-8fad-50d4-b7ae-0316b30a57fd/scratchpad/mathsall/`
- `pdf/<stem>-qp.pdf` the paper, `pdf/<stem>-ms.pdf` its marking scheme, `txt/<stem>-qp.txt` and `-ms.txt` their text
  layers (`pdftotext -layout`; maths symbols are often missing or garbled, so ALWAYS look at the rendered page).
- Stems: `2014-p1` ... `2026-p2` (June); `2011-p1`, `2011-p2`, `2012-p1`, `2013-p1` (the first schools' Project Maths
  papers: Phase 2 in 2011, Phase 3 in 2012 and 2013); `2012-p2` (June 2012, Phase 1), `2013-p2` (June 2013, Phase 2);
  `2011s-p2`, `2012s-p2`, `2013s-p1`, `2014s-p1`, `2014s-p2` (the SEC's sample papers; `s` = sample).
- Render pages yourself (`pdftoppm -f 7 -l 7 -r 100 -png <pdf> <your folder>/<name>`) and view the PNG with the Read
  tool; crop with python PIL to zoom on a formula. Keep images in your own folder (below), never in the repository.
- Marking schemes, known problems: `2011s-p2-ms.pdf` is empty; `2012s-p1-ms` and `2012s-p2-ms` are June schemes, not
  the samples'; `2012-p2-ms` is the Phase 3 scheme (both 2012 files are the same). Many scheme files hold Higher Level
  too, or both papers, or several phases: find the ORDINARY LEVEL section for the right paper and phase. Search the
  other `txt/*-ms.txt` of the same year before deciding there is none. With no scheme for a question, work out the
  answers yourself, check every number in Python, use the marks printed on the paper (else null), and start `scheme`
  with "No marking scheme was published for this paper. Model answer: ...". `2013s-*` and `2014s-*` schemes are the
  SEC's sample solutions: use them.

## Your output
- Your own folder: `.../scratchpad/mathsall/out/<your name>/` (e.g. `out/a05/`). Write one file per chapter you have
  questions for: `ch<N>.json` = `{"chapter": N, "title": "<title from the list below>", "questions": [...]}` holding
  only your questions. A question goes in the chapter most of its marks are in; tag each PART with its own `chapter`.
- Work files (renders, `check.py`) in `.../scratchpad/mathsall/work/<your name>/`.
- Do not touch any file in the repository. Do not commit. Do not use web or browser tools.
- Follow the safe-tool rules in `/home/user/kurzgesagt-exam-questions-design/AGENTS.md` (short command output, never
  print image data, search only the folders named here).

## Changes to the schema in BRIEF.md
- `id`: June and first-schools papers `2014-P1-Q3` (year-Ppaper-Qn); sample papers `2014S-P1-Q3` (an S after the year).
- `sitting`: `"sample"` on a sample paper's question, `"pilot"` on the first schools' papers (2011-p1, 2011-p2,
  2012-p1, 2013-p1); leave it out on June papers (2012-p2 and 2013-p2 are June papers).
- `section`: the letter printed on the paper ("A", "B" or "C"), or null if there are no sections.
- `ask` on every part: one plain line (at most 90 characters, `$...$` maths allowed) saying what to do in this part,
  not the question copied (the paper is on the desk beside it). E.g. "Find the slope of the line AB.", "Write 3,450,000
  in scientific notation.", "How much tax does Máire pay altogether?".
- Pictures (`vis` on steps and ideas) as in SCENES.md: every part gets at least one; most steps show something new.
  The kinds under "The rest of the course" (plane, argand, fig, pattern, numline, barmodel, nest, machine) are being
  drawn on the site while you work: the checker already validates them, so write them exactly to the spec.
- Two more answer types:
  - `{"type": "complex", "value": [3, -4], "show": "3 − 4i"}`: a complex number [real, imaginary].
  - `{"type": "ineq", "value": "x<=3", "var": "x", "show": "x ≤ 3"}`: an inequality's answer, simplified (`-1<x<=4`
    and `x<-2 or x>3` work too). If the answer is only whole numbers (x ∈ ℕ), use `numbers` with the list instead.
  - Equations of circles work as `equation` (`"value": "x^2+y^2-4*x+6*y-12=0"`); money is `number` with `"unit": "€"`.
- Write € in `say` text and outside `$...$`; in math lines use `\text{€}` (a harmless KaTeX font warning is expected).

## Chapters (Active Maths 3 has 10-15; 16-25 are ours, named by topic)
- 10 Calculus. 11 Applied Measure. 12 Counting and Arrangements. 13 Probability. 14 Statistics I. As in BRIEF.md.
- 15 Statistics II: mean, median, mode, range, quartiles and interquartile range, standard deviation, the normal
  distribution and empirical rule, margin of error, hypothesis testing.
- 16 Number: number systems (ℕ, ℤ, ℚ, ℝ), primes and factors, indices and surds, scientific notation, rounding and
  estimating, significant figures, errors and percentage error, order of operations.
- 17 Arithmetic and Financial Maths: percentages, ratio and proportion, currency, VAT, profit and loss, income tax
  and USC, household bills, speed, distance and time, compound interest, depreciation, AER, present value, loans and
  savings, instalments.
- 18 Algebra: expressions, factorising, algebraic fractions, linear, quadratic, simultaneous and cubic equations,
  inequalities, changing the subject of a formula, polynomials and their roots, word problems that lead to equations.
- 19 Complex Numbers.
- 20 Patterns, Sequences and Series: patterns, arithmetic sequences and series, the nth term, quadratic patterns,
  geometric sequences, sums.
- 21 Functions and Graphs: functions (input/output, f(3), composite functions), graphing linear, quadratic, cubic and
  exponential functions, reading graphs, intersecting graphs, transformations of graphs. (Calculus questions stay 10.)
- 22 Coordinate Geometry: the Line: distance, midpoint, slope, equations of lines, parallel and perpendicular lines,
  intersections, area of a triangle, transformations of points (translations, symmetries).
- 23 Coordinate Geometry: the Circle.
- 24 Trigonometry: right-angled triangles, sin/cos/tan, Pythagoras, the sine and cosine rules, the area of a triangle
  (½ab sin C), angles of elevation and depression, special angles, unit circle, degrees and radians.
- 25 Geometry: the theorems and their proofs, constructions, enlargements and scale factors, transformations of
  shapes (translation, axial and central symmetry, rotation), similar and congruent triangles, angle facts.

## Off the current course
The 2011-2013 papers come from the change-over, and some questions on them (and a few early samples) are no longer on
the Ordinary Level course. If a whole question is off the course, skip it and list it in your report. If only a part is,
keep it (the paper shows it) and start its `tip` with "Not on the current Ordinary Level course:". Not on the current
OL course: differentiation from first principles, the product, quotient and chain rules, integration, linear
programming, vectors, matrices, logs, proof by induction. If you are unsure, include it and say so in your report.

## Check before you finish
- `MATHS_Q=<your out folder> node /home/user/kurzgesagt-exam-questions-design/tools/maths/tests/check.mjs` must end
  with 0 problems (run it from the repository folder).
- Your `check.py` verifies every answer against the scheme (or your own working where there is none) and prints OK.
- Every listed question is in your output (or listed in your report as skipped, with the reason).
- Final report (under 300 words): questions per chapter, anything skipped and why, questions without a scheme,
  anything uncertain.
