# Leaving Cert Computer Science, Higher Level: every remaining exam question

The student (Higher Level) has Computer Science on the revision site: every exam question on chapters 6 (Computer
systems), 7 (Computational thinking, algorithms and data representation) and 8 (Databases) of the 2020-2025 papers.
They now asked: "can you build every computer science question every single one". So every question on every
Higher Level paper goes in: the questions on other topics (programming, society, design and testing), Section C
(the programming question done on a computer), the new 2026 paper and the SEC's sample paper.

**Read `tools/cs/BRIEF.md` first.** It has the question and part format (`id`, `year`, `q`, `section`, `total`,
`pages`, `topic`, `sub`, `stem`, `fig`, `parts` with `l`, `q`, `ask`, `marks`, `chapter`, `answer`, `scheme`,
`model`, `idea`, `steps`, `tip`), the answer types and how to write `keys` alts. Everything there holds, except
what this file changes. Look at a few finished questions in `tools/cs/questions/ch7.json` (for example 2023-Q15,
2024-Q14, 2025-Q14) to see the quality wanted: steps that teach, one small idea each, in plain words to a
student.

## What changes from BRIEF.md
- **Every part gets a chapter** (no more `null`), from this list. The numbers 8-12 are the site's own:
  - 6 Computer systems, 7 Computational thinking, algorithms and data representation, 8 Databases: as BRIEF.md
    (and its `sub` names; chapter 8's subs are `databases`, `sql`, `analytics`).
  - **9 Programming**: reading and writing code in Sections A and B: what code prints, trace tables, data types,
    variables, operators, if/else, loops, functions, lists and strings, finding and fixing bugs, HTML and
    JavaScript. Subs: `output` (what does it print, trace tables, the value of an expression), `coding` (write,
    complete, fix or explain code; data types, variables, functions, recursion as code), `web` (HTML, web pages).
  - **10 Section C**: every part of every Section C question (Question 16). Sub: `program`.
  - **11 Computers and society**: history of computing (Turing, milestones), artificial intelligence and machine
    learning (bias, uses, limits), ethics, privacy and personal data, social media, automation and jobs, cyber
    security, emerging technologies, the law (GDPR). Subs: `history`, `ai`, `ethics`, `security`, `trends`.
  - **12 Design, development and testing**: the software development lifecycle and its methods (waterfall, agile,
    iterative), project management and team roles, requirements and stakeholders, modular design, testing (unit,
    system, integration, regression, user acceptance, test cases), human-computer interaction, universal design and
    accessibility, computer modelling and simulation (agent-based models). Subs: `sdlc`, `testing`, `hci`,
    `modelling`.
- A question goes in the file of the chapter with most of its marks; its `sub` is from that chapter's list. Its
  parts keep their own chapters.
- New optional fields:
  - On a question: `"sample": true` for the sample paper; `"official": false` when there is no marking scheme (the
    sample paper); `"pdf": "sample-hlc-qp.pdf"` when the question is not in `<year>-hl-qp.pdf`.
  - On a part: `"program": "..."`, the Python program the part works on, word for word with its line numbers taken
    out (Section C: on the first part that uses a new program file, e.g. (a)(i) for Question16_A.py, (b)(i) for
    Question16_B.py; and any Section A/B part whose code is printed as a numbered listing). Leave it out on the
    parts after it that work on the same program: the site shows the latest one. When a question's code is in the
    `program`, don't also put it in `q`.
  - On a step: `"codeHl": [3, 4]`, the lines of the step's `code` to light (1-based).
- New answer type, for code the student writes:
  `{"type": "code", "need": 2, "points": [{"text": "Reads the guess with input() and turns it into an int", "marks": 2, "alts": [["input(", "int("]]}]}`.
  The same as `keys`, except each group is a fragment of code that must appear somewhere in the student's code
  (spaces, case and the kind of quotes don't matter; `a|b` either fragment). Write fragments that any correct
  answer must contain (`len(`, `.upper()`, `while `, `+= 1|=count+1`) and not ones a student could reasonably write
  another way (a variable name the question doesn't fix). The `model` of a code part is the code a full-marks
  answer adds or changes, as code (newlines, 4-space indents), with a line or two of the program around it when
  that makes where it goes clear.
- Code a student reads: what a program prints is `fields`, one field per line of output (`"label": "Line 1"`), or
  `text` for one line; a trace table is `table` (the printed rows, the answer in the blank cells, `head` the
  column names); the value of each expression in a printed table is `table` too.

## Section C (Question 16)
It is done on a computer: the student opens a program (Question16_A.py, then _B, _C), changes it, and saves. The
paper prints each program and asks for changes in parts (a)(i), (a)(ii)... Make each printed sub-part one part:
- `q`: the instruction word for word, with any sample output it shows; `ask`: one plain line.
- `program`: as above, on the first part of each program. If a part says to change the program from an earlier
  part, say so in `ask` or the first step.
- `answer`: `code` for a part that writes or changes code; `keys`, `text` or `fields` for a part that asks a
  question about the program (what it displays, why). Marks from the scheme.
- `steps` (2-6): what to add or change and why, one idea each, with the new lines in `code` and the lines being
  added lit with `codeHl` (show a few lines of the program around them so the student sees where they go).
  Check every program and every model answer by running it with python3 (feed `input()` with test values); say in
  a step what the program prints after the change when it helps.
- `scheme`: the scheme's marks for that part in its own words (Section C schemes give marks per feature, e.g.
  "2 marks: correct loop; 1 mark: correct output").

## The sample paper
The SEC's sample Higher Level paper (2019, before the first exam). It has no marking scheme and prints no marks
per part. Its `id`s are `sample-Q1` to `sample-Q16`, `"year": 2019`, `"sample": true`, `"official": false`; Section
C (Question 16) has `"pdf": "sample-hlc-qp.pdf"`. Give each part the marks the 2020 paper (the same layout: Section
A 60 marks over 12 questions, Section B 70 marks, Section C 80) gives a part like it, and write `scheme` as the
points a scheme would give marks for, following the real 2020-2025 schemes for the same kind of question. The
sample uses JavaScript where 2021 on uses Python: keep its JavaScript.

## Sources (do not fetch anything from the web)
Folder: /tmp/claude-0/-home-user-kurzgesagt-exam-questions-design/a22a37c4-8fad-50d4-b7ae-0316b30a57fd/scratchpad/cs/
- Papers `pdf/YYYY-hl-qp.pdf` (Sections A, B and C) and schemes `pdf/YYYY-hl-ms.pdf`, 2020 to 2026; the sample
  paper `pdf/sample-hl-qp.pdf` (Sections A and B) and `pdf/sample-hlc-qp.pdf` (Section C). Text of each:
  `txt/<same name>.txt` (`pdftotext -layout`). Code, tables, flowcharts and figures are often garbled in the text:
  look at the rendered page (`pdftoppm -f P -l P -r 90 -png pdf/<file>.pdf <your folder>/p`, then the Read tool)
  for every question, and copy code exactly from the page.
- Already on the site (do not redo them): the questions in `tools/cs/questions/ch6.json`, `ch7.json`, `ch8.json`.

Keep your images and scripts in your own scratch folder (named in your task), never in the repository. Write ONLY
your own files (named in your task), one per chapter you have questions for: `{"chapter": N, "title": "...",
"questions": [...]}` with the titles above (chapter 9 "Programming", 10 "Section C: programming", 11 "Computers and
society", 12 "Design, development and testing"). Do not touch any other file; do not commit. Check every value,
trace and program with python. When finished, reply in under 200 words: your files, the questions and parts per
chapter, and anything you weren't sure of.
