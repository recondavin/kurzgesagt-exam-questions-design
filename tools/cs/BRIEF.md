# Leaving Cert Computer Science, Higher Level: extracting the exam questions on chapters 6 and 7

The student (Higher Level) asked for Computer Science on the revision site, "the same way you did biology", for two
chapters of their book (Computer Science for Leaving Certificate, Golden Key), with "all questions related to these
topics":

- **Chapter 6, Computer systems**: what a computer system is (hardware, software, data, user); computer architecture
  (von Neumann architecture, the CPU: control unit, ALU, registers (PC, MAR, MDR, CIR, accumulator), clock, cache;
  buses (address, data, control); primary memory (RAM, ROM), secondary storage; the fetch-decode-execute cycle;
  input/output devices; embedded systems); electricity, electrons and electronics (voltage, current, transistors,
  binary signals, logic gates AND, OR, NOT, NAND, NOR, XOR, truth tables, simple circuits); operating systems (what
  they do: managing memory, processes, files, devices, security, user interface); the Internet and the World Wide
  Web (networks, LAN/WAN, client-server, packets and packet switching, IP addresses, routers, DNS, protocols such as
  TCP/IP, HTTP/HTTPS, the web, browsers, URLs, the cloud).
- **Chapter 7, Computational thinking, algorithms and data representation**: computational thinking (pattern
  matching / recognition, abstraction, decomposition, algorithms); algorithms (what an algorithm is, sequences of
  steps, puzzles solved by a sequence of moves, pseudocode and flowcharts, tracing an algorithm, searching (linear,
  binary) and sorting (bubble, insertion, selection, quicksort...) algorithms and their efficiency); representing data
  (binary, denary, hexadecimal and conversions, bits and bytes and units, two's complement and negative numbers,
  ASCII and Unicode text, images (pixels, resolution, colour depth), sound (sampling rate, bit depth), file sizes,
  compression, lossy and lossless).

Not these chapters: questions mainly about writing or reading Python code (what does this code print, write a
function), Section C (programming), databases, testing, design and universal design, HCI, history of computing,
emerging technologies, ethics and society, AI. A question goes in only if at least one of its parts is on chapter 6
or 7; then every part of it is extracted, each tagged with its own chapter (6, 7 or null when it's another topic).

## Sources (do not fetch anything from the web)
Folder: /tmp/claude-0/-home-user-kurzgesagt-exam-questions-design/a22a37c4-8fad-50d4-b7ae-0316b30a57fd/scratchpad/cs/
- Papers: `pdf/YYYY-hl-qp.pdf` (Higher Level, Sections A, B, C, English), 2020 to 2025.
- Marking schemes: `pdf/YYYY-hl-ms.pdf`. Text of both: `txt/YYYY-hl-qp.txt`, `txt/YYYY-hl-ms.txt` (made with
  `pdftotext -layout`). Diagrams, tables, logic circuits and code are often garbled in the text, so look at the
  rendered page (`pdftoppm -f P -l P -r 90 -png pdf/YYYY-hl-qp.pdf <your folder>/p`, then the Read tool).
Keep your images and scripts in your own scratch folder (named in your task), never in the repository.

## Output
Write ONLY your own files (named in your task), UTF-8, 2-space indent: one per chapter,
`{"chapter": 6, "title": "Computer systems", "questions": [...]}` (chapter 7's title: "Computational thinking,
algorithms and data representation"). A question that has parts on both chapters goes in the file of the chapter
with most of its marks (its parts keep their own `chapter`). Do not touch any other file; do not commit.

```json
{
  "id": "2024-Q8",                 // year-Q<number> (one paper a year: Sections A and B number on from 1)
  "year": 2024, "q": 8, "section": "A",
  "total": 6,                      // the question's marks (Section A questions are 6 each; Section B 38... check)
  "pages": [5],                    // 1-based PDF pages it is printed on
  "topic": "RAM and ROM",          // short topic name
  "sub": "architecture",           // ch6: systems | architecture | electronics | os | internet
                                   // ch7: thinking | algorithms | data
  "stem": "Text before the first part, word for word ($...$ for any maths)",
  "fig": "one line on any figure, circuit, table or code shown, else null",
  "parts": [
    {
      "l": "(a)(i)",               // label as printed; "" for a question with no parts
      "q": "The part's question, word for word (code in a ```...``` block if the part shows code)",
      "ask": "One short plain line of what to do (at most 80 characters, not giving the answer away)",
      "marks": 3,
      "chapter": 6,                // this part's chapter: 6, 7 or null
      "answer": { ... },           // see Answers
      "scheme": "What the scheme gives the marks for, short and in its own words, with its accepted alternatives",
      "model": "A full-marks answer as a strong student would write it in the box (one to three sentences, or the value)",
      "idea": { "title": "...", "text": "1-3 sentences: how the concept works, plainly", "vis": null } | null,
      "steps": [                   // 2-6 steps, each one small idea: what you do and why
        { "say": "One or two short sentences to the student.", "math": [], "code": "", "vis": null }
      ],
      "tip": "Optional exam tip for this part, or null"
    }
  ]
}
```
- `math`: KaTeX lines for working (conversions, place values: e.g. `121 = 64 + 32 + 16 + 8 + 1`,
  `\texttt{01111001}`), may be []. `code`: a few lines of code or pseudocode the step talks about (plain text with
  newlines), or "". Leave every `vis` null (pictures are added later).
- Prompts printed in the answer box ("Data in RAM:", "Rule 1:", "Milestone:") are separate fields (see `fields`).

## Answers (what the student types, and how it is marked)
The site checks a typed answer against the marking scheme. Use the type that fits the part:
- `{"type": "text", "value": "01111001", "accept": ["1111001"]}`: one exact answer (a binary or hex number, a
  letter, a word); spaces and case don't matter; `accept` lists other forms the scheme takes. The marker also takes,
  without listing them: "the answer is ..." or "=" in front and a full stop after; a base after it (₂, ₁₆, "base 2");
  binary or hex with or without leading zeros; a list with any separators and brackets ("A, C, B" = "A → C → B" =
  "[A, C, B]"); the value's words in a short sentence with no "not" in it; a one-letter slip in a word of six or more
  letters. So `accept` is for forms that mean the same in other words (abbreviations, other names, other right
  answers). A value is taken as hex only if it has a digit ("4B") or a hex form is in `accept` ("FFFF16", "#FFFF").
- `{"type": "number", "value": 4096, "tol": 0.5, "unit": "bytes"}`: a numeric answer (file sizes, counts). Taken as
  written with units, as a sum ("2^12", "C9 = 12*16 + 9 = 201": the part after the last "="), or as a word (one to
  twelve, sixteen, twenty).
- A table part should copy the printed table as it is (the same rows and columns, printed cells as printed, `head`
  as the heading row): the build (tools/cs/table_cells.py) matches it to the paper to put a typing box over each
  blank, and a table that doesn't match stays typed in the card only.
- Keep a part's words about figures as printed ("Figure 3", "Figures 4 and 5", "the three figures above", "the
  code in part (b)", "line 16"): the build (tools/cs/figures.py) reads them to find what the part leans on outside
  its own box, and the desk keeps that in sight while the part is spotlit.
- A table's blank cells take True/False as T/F, a number with a trailing .0 or a leading 0, a list with any spacing or
  brackets, and the word with something after it ("Even (2)") when no other word of that column is in it.
- A wrong answer gets a note on why, worked out by the marker, not written in the data: the other number base, bits
  in reverse order, which bits are wrong, items in the wrong order, a point said about the other thing compared or
  with a "not", a point nearly made, off by one, a power of 10, bits for values. Nothing to add for it.
- `{"type": "choice", "options": ["A", "B", "C", "D"], "value": 2}`: pick one.
- `{"type": "keys", "need": 2, "points": [
     {"text": "The scheme's point in its words", "marks": 3, "alts": [["word1|synonym", "word2"], ["other way"]]}]}`:
  an explanation marked by its points. A point is earned when the answer contains every word group of one of its
  `alts` (a group is words or short phrases separated by `|`, matched at the start of the student's words, so
  "process" matches "processes" and "processing"). `need` is how many points make full marks. Write the alts from
  the scheme's accepted answers and alternatives, as tight as the scheme: the words that carry its meaning, not
  every word, and never a word that is in the question itself unless the scheme needs it.
  A part that compares two things ("how digital and analogue sensors differ", RAM vs ROM, HTTP vs HTTPS) names them
  in `subjects`, `{"digital": "digital", "analogue": "analog|analogue"}` (a name matches as written or with a plural
  or -ing ending, so list "analog" and "analogue"), and each alt says which one its words are about: in
  `["@analogue", "range|continu"]` the groups after `"@analogue"` count only when they are said about analogue (the
  thing named nearest before them, not one after "than", "unlike", "with", "as", "to", "from" or "of"), and not
  straight after a "not" ("HTTPS is not secure"). Groups before any `"@..."` can be anywhere; one alt can hold both
  sides, `["@digital", "two|on/off", "@analogue", "range"]`. Give a point that can be said from either side an alt
  for each ("RAM can be written to" or "ROM is read-only"). A point that is itself a "not" says it in its words
  ("cant be transfer"). The checker swaps the two things in the model answer and fails the part if that still earns
  full marks, so write the model answer with each thing named before what is said about it (not "HTTPS is HTTP with
  a security layer").
- `{"type": "fields", "fields": [{"label": "Data in RAM:", "answer": {...}}, {"label": "Data in ROM:", "answer": {...}}]}`:
  the box has printed prompts; each gets its own answer (any of the types above).
- `{"type": "table", "head": [...], "rows": [[...]], "blank": [[r, c], ...]}`: fill in a table (the given rows with
  the answer in the blank cells, e.g. a truth table or logic-gate outputs); each blank is marked exactly.
- `{"type": "circuit", "inputs": ["A", "B", "C"], "gates": [{"id": "x", "type": "AND", "in": ["A", "B"]}, ...], "out": ["x"],
  "outName": ["Grant access"]}`: draw a logic circuit. The desk gives a circuit builder (add gates, pick what goes into
  each, pick which gate gives each output; it draws itself and the inputs can be switched to test it). Marked by what
  it does: full marks when every output matches the scheme's circuit for every input combination (any working
  circuit), else a share for the scheme's gates and wires it has, with one case it gets wrong. `start` ({gates, out},
  "" for a wire not drawn yet) is a half-drawn circuit to finish; `palette` the add buttons (default AND, OR, NOT).
- `{"type": "none"}`: a drawing or a long design answer that can't be checked; the model answer and scheme show.

Check every value (conversions, file sizes, gate outputs, algorithm traces) with python. Keep the scheme's marks.

When finished, reply in under 200 words: your files, the questions and parts per chapter, and anything you weren't
sure of (which chapter a question belongs to, a scheme you couldn't read).
