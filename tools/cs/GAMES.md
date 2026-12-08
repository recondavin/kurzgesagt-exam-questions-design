# Computer Science game cards: the exam parts as four-option questions for the games

The same rules as Maths (read tools/maths/GAMES.md: a card's fields, a question that stands on its own, the right
answer checked, three wrong options that are each a real mistake, a why, a "Remember it" hook, keys from the why,
plain Unicode), for the Higher Level Computer Science parts on chapters 6 and 7 in tools/cs/questions/ch6.json and
ch7.json. The games: Mini Golf, Pool, the Trivia board, Outrun the Examiner, Points Grid, Sea Battle, Cannon Duel and
Topple the Examiner (cs-golf.html, cs-pool.html, cs-play.html).

- `id`: `<question id>:<part label>:<n>` (a question with no parts has the label "": `2024-Q8::1`); `from`: the
  question id. Every part gets cards (chapters 6-12; chapter 8 is Databases, 9 Programming, 10 Section C, 11
  Computers and society, 12 Design, development and testing), except a part that only makes sense with the paper in
  front of you (a drawing, a long program the question can't quote).
- Wrong options for Computer Science are the real misconceptions: RAM and ROM swapped, the MAR and MDR mixed up,
  the PC holding the instruction instead of its address, bus directions reversed, AND/OR or NAND/NOR outputs swapped,
  a binary place value missed or doubled, hex digits past 9 wrong (B = 11), two's complement without adding 1, bits vs
  bytes (÷ 8), 1000 vs 1024, lossy vs lossless swapped, IP vs MAC addresses, DNS vs a router's job, TCP vs UDP, HTTP vs
  HTTPS, abstraction vs decomposition, a search that only works on sorted data, an off-by-one in a trace, best vs worst
  case.
- Code can appear in a question in `backticks` (one line) when the part is about a short algorithm. The games show
  plain text (no code blocks, no line breaks), so quote only the line the card is about, or a few short statements
  on one line separated by `;` (`x = 3; y = x; x = x + 4; print(x, y)`).
- Programming (chapters 9 and 10) misconceptions: `=` vs `==`, `range(1, 5)` stopping at 4, `//` vs `/` vs `%`,
  `input()` giving a string (`"3" + "4"` is `"34"`), indexes from 0, `len` vs the last index, a loop one pass short
  or long, `print` vs `return`, a variable's scope inside a function, `and` vs `or` in a condition, `if/elif` taking
  only the first true branch, strings being immutable, `.upper()` returning a new string.
- Society, design and testing (chapters 11 and 12): unit vs integration vs system vs acceptance testing, black box vs
  white box, regression testing, waterfall vs agile vs iterative, a requirement vs a design decision, universal
  design vs a user interface, a benefit stated as a risk, AI bias coming from the training data, machine learning vs
  a fixed rule, GDPR rights mixed up, symmetric vs public key encryption, phishing vs malware.
- Section C cards ask about one change at a time: which line does it, what it prints after the change, which
  function or method is needed (`random.choice`, `.split()`, `str.isdigit()`), standing on their own.
- Each card goes in one of the games' topics: a part on chapters 9 or 10 in 33 programming, 11 or 12 in 34 society,
  design and testing; otherwise by its question's `sub` (28 systems and architecture, 29 electronics, 30 operating
  systems and the Internet, 31 thinking and algorithms, 32 data and databases). build_cards.py does this.
- Warm-up cards (`"warm": true` files, ids `warm:<chapter>:<n>`, `slot` the topic, `lvl` 1 or 2) are short basics
  written from the skills a chapter's exam parts use.

Files: `tools/cs/cards/<name>.json` = `{"chapter": 6, "cards": [...]}`. Check with
`python3 tools/cs/build_cards.py --only tools/cs/cards/<name>.json`; `python3 tools/cs/build_cards.py` writes
cs/cs-cards.js.
