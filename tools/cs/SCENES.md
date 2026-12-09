# Computer Science scenes: the animated pictures on each step

The CS desk (cs/cs-desk.js) shows each step's `vis` with the maths scene engine (maths/maths-scenes.js) plus the
Computer Science kinds in cs/cs-scenes.js. Read tools/maths/SCENES.md first: how a part's scenes build up (repeat
the spec and change one thing per step; `null` keeps the last picture), the rules (true to the question, uncluttered,
plain Unicode labels, `cap` for a caption), and the general kinds that also help here (`table`, `list`, `slots`,
`bars`, `pie`, `dots`, `tree`, `venn`, `graph`). See every CS kind: tools/cs/gallery.html (`?still=1` for end states).

## The CS kinds

**bits**: place values over a row of bits; the bits set one at a time and the sum is written underneath.
```json
{"t": "bits", "value": 121, "n": 8}
{"t": "bits", "value": -58, "n": 8, "signed": true}
{"t": "bits", "bits": "10110110", "hex": true, "show": false}
```
`value` (a number; negative with `signed` uses two's complement) or `bits` (a string of 0s and 1s). `n` bits
(default 8). `signed`: the leftmost place is negative (−128). `hex`: nibbles grouped, each one's value and hex digit
under it (over 8 bits, or with `nibbles: true` on 8 or fewer, each nibble's places read 8 4 2 1 and the line under it is short, e.g. `15→F`; use
`show: false` there). `show: false` hides the sum line; `sum` replaces it. `hl`: bit positions (from the left, 0
first) to ring.

**gates**: a logic circuit with its signals.
```json
{"t": "gates", "inputs": {"A": 1, "B": 0}, "gates": [{"id": "x", "type": "AND", "in": ["A", "B"]}, {"id": "y", "type": "NOT", "in": ["x"]}], "out": "y", "outName": "Q", "table": true}
```
`inputs`: names with values (0/1), or a list of names for no values. `gates`: `{id, type, in}` with types AND, OR,
NOT, NAND, NOR, XOR, XNOR; `in` names inputs or earlier gates; `n`, a number shown over the gate (the circuit
builder numbers its gates). `out`: the output gate(s); `outName` their labels. The gates take the room there is
(46 to 110 wide; long output names leave less), and gates stacked in one column share the height.
The 1s light yellow along the wires; `table: true` adds the truth table with the current row lit (for the first
output). Input and output names can be a few characters (`A·B̄`, `carry`): the picture makes room; outputs line up
on the right. Keep a circuit to about 6 inputs.

**cpu**: the von Neumann machine.
```json
{"t": "cpu", "step": "Fetch", "regs": {"PC": "0100", "MAR": "0100", "MDR": "LOAD 7", "CIR": "LOAD 7", "ACC": ""},
 "mem": [["0100", "LOAD 7"], ["0101", "ADD 8"]], "hl": ["pc", "mar", "mem0"],
 "flow": [["pc", "mar", null, "0100"], ["mar", "ram", "address", "0100"], ["ram", "mdr", "data", "LOAD 7"], ["mdr", "cir", null, "LOAD 7"]]}
```
Units: `cu`, `alu`, `pc`, `mar`, `mdr`, `cir`, `acc`, `ram` (with `mem` rows: [address, contents], up to 8), and with
`cache: true` a cache, with `io: true` input, output and storage. `regs`: values shown in the registers. `hl`: units
(and buses `address`, `data`, `control`, and RAM rows `mem0`, `mem1`...) to light. `flow`: values that travel, in
order, `[from, to, bus or null, label]`; the trail runs under the boxes and the value fades on arrival. `step`: a
heading beside "CPU" ("Fetch", "Decode", "Execute").

**network**: devices and links, packets travelling.
```json
{"t": "network", "nodes": [{"id": "pc", "kind": "laptop", "label": "Your laptop", "ip": "192.168.1.5", "x": 0, "y": 60},
   {"id": "r", "kind": "router", "label": "Router", "x": 30, "y": 60}, {"id": "dns", "kind": "dns", "label": "DNS server", "x": 60, "y": 0},
   {"id": "web", "kind": "server", "label": "Web server", "x": 100, "y": 60}],
 "links": [["pc", "r"], ["r", "dns"], ["r", "web"]],
 "send": [{"path": ["pc", "r", "dns"], "label": "example.com?"}, {"path": ["dns", "r", "pc"], "label": "93.184.216.34", "c": "blue"}]}
```
Kinds: pc, laptop, phone, router, switch, server, dns, cloud, and `node` (a plain circle, e.g. a city on a map, with
`name` written inside it). `x`, `y` from 0 to 100 (left/top); left out, the nodes go across in order. Labels and IPs
near an edge stay inside the picture. `links`: `["a", "b"]`; a third item `"wifi"` draws it dashed, any other third
(or fourth) item is a label on the link (a distance: `["1", "2", 12]`). Two or more links between the same two
nodes bend apart (the bridges of a multigraph); `hlLinks`: link indices to light. `send`: packets along `path` one after
another (`c`: blue, pink, green); a packet fades on arrival unless `stay: true`, when it rides above the line and
stays over the device it reaches (an ACK, a reply). `hl`: nodes to light. `h`: the height (default 250).

**flow**: a flowchart, top to bottom.
```json
{"t": "flow", "nodes": [{"id": "s", "type": "start", "text": "Start"}, {"id": "i", "type": "io", "text": "Input n"},
   {"id": "d", "type": "decision", "text": "n mod 2 = 0?"}, {"id": "y", "type": "io", "text": "Output \"even\""}, {"id": "e", "type": "end", "text": "End"}],
 "edges": [["s", "i"], ["i", "d"], ["d", "y", "yes"], ["y", "e"], ["d", "e", "no"]], "path": ["s", "i", "d", "y", "e"], "hl": "d"}
```
Types: start, end, process, decision, io. Nodes stack in order; an edge to the next node goes straight down, any other
is routed round the right side (loops back up too). `path`: a token runs through it. `hl`: node(s) to light. Keep the
text short (about 18 characters; longer text shrinks, then goes on two lines). A loop back into a node enters
just above its middle, an exit out of it leaves just below, so they don't share a line. Up to about 8 boxes stay
readable; nodes go in one column (a box beside a decision isn't possible: use a `table` for such a chart).

**array**: a list in boxes, for searching and sorting.
```json
{"t": "array", "vals": [3, 5, 8, 9, 12], "cmp": [1, 2], "swap": [1, 2], "sorted": [4, 4], "label": "Pass 1: swap 8 and 5"}
{"t": "array", "vals": [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], "ptr": {"lo": 5, "mid": 7, "hi": 9}, "hl": [7], "find": 23}
```
`vals` (up to 16), `cmp` (being compared, ringed), `swap` (two indices that just swapped: they animate across from
each other's place; give `vals` after the swap), `sorted` [from, to] or `done` (indices in place, green), `hl` (lit),
`ptr` (named arrows under indices from 0: lo, mid, hi, i, j...; two on one box share an arrow, "lo = mid"), `find`
(the value searched for: lit green where it is also in `hl`, so give `hl` the found index on the step it's found),
`dim` (indices out of play, greyed: the half a binary search throws away), `bad` (indices that fail a rule, red),
`from: 1` (number the boxes from 1, as a question does; `ptr` and the rest stay 0-based), `label` (a line above).
Values up to about 7 characters shrink to fit their box. One step per comparison or swap shows an algorithm running.

**db**: database tables (up to 3 side by side), their keys, a query and its result.
```json
{"t": "db", "query": "SELECT name FROM DOGS WHERE owner_id = 2", "linkLabel": "one owner, many dogs",
 "tables": [{"name": "OWNERS", "cols": ["owner_id", "name"], "pk": "owner_id", "rows": [["1", "Aoife"], ["2", "Cian"]]},
            {"name": "DOGS", "cols": ["dog_id", "name", "owner_id"], "pk": "dog_id", "fk": {"owner_id": "OWNERS"},
             "rows": [["D1", "Rex", "1"], ["D2", "Bran", "2"]]}],
 "hl": {"DOGS": {"rows": [1], "cols": ["owner_id"]}}, "result": {"cols": ["name"], "rows": [["Bran"]]}}
```
`pk`: the primary key column(s), marked 🔑; `fk`: {column: the table it points at}, marked FK, with a line drawn to
that table's primary key (`link: false` leaves it out; `linkLabel` words on it). `hl`: per table, `rows` (indices from
0) and `cols` (names) to light. `bad`: per table, `cells` [[row, col], ...] in red (a duplicate key, a wrong data
type, an inconsistent value). `query`: a line of SQL over the tables; `result`: {name, cols, rows} the table it gives.
Rows appear one at a time and only new rows animate, so add rows, light rows or show the result step by step. Keep
cell values short (long tables shrink to fit).

**code**: a program running a line at a time, its variables and what it prints.
```json
{"t": "code", "lines": ["x = 10", "y = 5", "", "while x >= y:", "    x = x - 1", "    y = y + 1", "print(x, y)"], "at": 5, "hl": [4], "vars": {"x": 9, "y": 5}, "out": []}
{"t": "code", "lines": ["def is_leap_year(year):", "    if year % 4 == 0 and year % 100 != 0:", "        return True", "    return False"], "bad": [2], "fix": {"2": "    if year % 400 == 0 or (year % 4 == 0 and year % 100 != 0):"}}
```
`lines`: the code, one string per line, indents kept (up to 16 lines show; a longer program shows the 16 around
`at`). `at`: the line running now (from 1), with an arrow. `hl`: lines lit. `bad`: lines with the bug (red). `fix`:
`{line: new text}`, that line replaced (green, it pops in). `vars`: `{name: value}`, the variables now; a value that
changed since the last step pops. `quote: true` shows string values in quotes. `out`: the lines printed so far (a
new one types in). Lines longer than about 45 characters, or an output line over 24, put the variables and output
under the code; `stack: true` puts them there anyway, so a part's steps keep one layout. `from`: the paper's number for
the first line shown (a run of lines from the middle of a program); `at`, `hl`, `bad` and `fix` then use the paper's
numbers too. A long variable name goes above its value. Write a Python flag as the string "True". One step per
line run (or per loop pass) shows a trace; use it for "what does this print", trace tables, fixing a bug, and the
Section C programs (the lines around the change, the new lines in `fix` or `hl`).

**cycle**: the stages of a process round a loop, or down a waterfall.
```json
{"t": "cycle", "stages": ["Requirements", "Design", "Implementation", "Testing", "Deployment", "Maintenance"], "at": 3, "done": [0, 1, 2], "centre": "Each loop improves it"}
{"t": "cycle", "linear": true, "stages": ["Requirements", "Design", "Build", "Test", "Deploy"], "at": 1, "done": [0]}
```
`stages` (up to about 7, short names), `at` (the stage now, from 0: lit and ringed), `done` (stages finished),
`centre` (a few words in the middle of a loop), `linear: true` for a waterfall (each stage once, down a staircase).
For the software development lifecycle, iterative and agile development, the design process, feedback loops.

**timeline**: dated events along a line.
```json
{"t": "timeline", "events": [["1936", "Turing machine"], ["1945", "ENIAC"], ["1971", "Microprocessor"], ["1989", "World Wide Web"]], "hl": [2]}
```
`events` [date, a few words] in order (up to 9), alternately above and below the line; `hl` lights some. For the
history of computing: add one event per step.

**cards**: ideas side by side, each with an icon.
```json
{"t": "cards", "cols": 2, "items": [{"icon": "👍", "title": "Benefit", "text": "Content you are likely to enjoy is shown first.", "tone": "good"},
   {"icon": "⚠️", "title": "Risk", "text": "A filter bubble: you only see views like your own.", "tone": "bad"}]}
```
`items` (up to 8) with `icon` (one emoji), `title` (two or three words), `text` (one short sentence, under about
90 characters at 3 across, about 110 at 4), `tone` ("good", "bad" or "hl"); `cols` 1-4; `hl` (indices lit, over
a tone too). A title word too long to sit beside the icon (at 4 across, over about 9 letters) goes under it in
smaller letters. For the questions that are
explained in words (ethics, AI, society, testing, design, emerging technologies): a benefit and a risk, two
stakeholders, the kinds of a thing, an argument for and against. Add one card per step, or light the one the step
is about. Keep icons plain and relevant (🔒 security, 🤖 AI, 👥 people, 🧪 testing, ♿ accessibility, ⚖️ the law).

**browser**: a web page as the browser shows it.
```json
{"t": "browser", "url": "survey.html", "items": [["h1", "Survey"], ["p", "Please answer below."], ["input", "Name:"], ["radio", "Male"], ["check", "Send me updates"], ["button", "Submit"]], "hl": [2]}
```
`items` [tag, text]: h1, h2, p, a (a link), li, img (a picture with its alt text), input, select, radio, check,
button, table (cells split by `|`); `hl` and `bad` light items. For HTML questions: the page the code makes, the
item a tag makes lit (pair it with `code` showing the HTML).

## Choosing scenes
- Binary, hex, two's complement, units: `bits` (each step sets more bits, or changes `hl`), `table` for conversions
  tables, `slots` for counting combinations (2ⁿ values from n bits).
- Text (ASCII/Unicode): `table` of characters and codes, then `bits` for one code.
- Images and sound: `table` or `slots` for the sizes multiplied (pixels × bits per pixel), `bars` for sampling.
- Logic gates and truth tables: `gates` (inputs changing per step; `table: true` for the whole truth table).
- The CPU, registers, buses, the fetch-decode-execute cycle, RAM/ROM, cache: `cpu` (one step per stage).
- Networks, the Internet, DNS, packets, IP addresses, protocols, client-server: `network`.
- Algorithms: `flow` for flowcharts and decisions, `array` for searching and sorting traces, `list` or `table` for
  traces of variables, `slots` for counting moves.
- Databases (tables, records, fields, primary and foreign keys, data types, relational design, queries): `db`.
- Computational thinking (decomposition, abstraction, pattern recognition): `list` (sub-problems as rows), `table`
  (what's kept and what's left out), `tree` for a problem broken into parts.
- Code (what it prints, trace tables, bugs, writing code, Section C): `code`, a step per line or loop pass, `vars`
  and `out` changing; `table` for a trace table filling in.
- HTML and web pages: `browser` (with `code` for the HTML itself).
- Software development, the design process, agile and waterfall: `cycle`; project roles and stakeholders: `cards`.
- Testing (unit, system, integration, regression, acceptance; test cases and data): `cards` for the kinds,
  `table` for test cases (input, expected, actual), `code` for the function being tested.
- History of computing: `timeline`; Turing machines: `array` (the tape, `ptr` the head) with the state in `label`.
- Society, ethics, AI, security, emerging technologies: `cards` (a benefit and a risk, two stakeholders' views),
  `network` for an attack or the cloud, `flow` for how a model learns or decides.
- Modelling and simulation: `flow` (inputs, the model, outputs), `cards` for its variables, `bars` or `graph` for
  results.
