# Writes paper/paper.css: the whole site in the look of English's Compare it page. The user, showing it: "to get away
# from the old dark blue and yellow make EVERYTHING thats dark blue and the yellow style change to this one with THIS
# font also dont change the ui or the layout of things just that design", "same color tones as well", and after the
# first pass (dark surfaces to paper, bright colours muted): "more like this", "the boxes too and there should be a
# consistent color tone".
#
# Compare it's own rules (eng/eng.css, the note above its :root): cream paper, black ink, red pen, highlighter; "ONE
# accent colour, used for ONE meaning only"; "no glows"; surfaces part by a tone step or a 1px rule, a shadow only on
# what floats; buttons are the ink's outline and the one to press now is red; headings Outfit 800, reading text
# regular in the grey ink. So, on every page that opts in (<html class="paper">, paper/paper.css loaded last):
#   - surfaces: the old dark ground and cards are the paper; a box (a card, a tile, a white button) is flat on it with
#     a 1px rule round it; raised and hover surfaces a tone step (#ECE5D1, #E3DAC2); lines the rule (#D6CDB5);
#   - no 3D edges, glows or text shadows; a soft shadow only under what floats (a big blurred shadow before);
#     corners 4px (circles stay round);
#   - colour, one tone: text the ink (#13233A) and its greys; the navy and anything picked the ink; the red pen
#     (#BF1A2C) for what to do now (the main button, green before) and for wrong; a green tick (#1E7A34) only where
#     green meant right; the chapters' and games' colours (blue, pink, purple, teal, orange) the ink; pale coloured
#     washes the paper's tone step; the highlighter (#FFE45C) on a key word or a sticky note; the old yellow the ink
#     (fills) or the red pen (words);
#   - a coloured button that wasn't the main one: the ink's outline on the paper; a white one: a quiet outline;
#   - type: Outfit for Fredoka and Nunito; weights as Compare it's (headings 800, titles 700, labels 600, reading
#     text regular, where the old look had everything heavy).
# Every rule of the old stylesheets that sets a colour, a shadow, a corner or a font is written again under html.paper
# with these mapped, so the cascade between those rules stays as it was, one step stronger than the originals.
# English (on paper already, eng/eng-paper.css) gets the same, except Compare it itself, which is the model.
# Kept: pictures, the 3D worlds and canvases, the examiner's drawing; the game boards keep one muted colour per
# chapter (you need them to play), all in the same tone (paper/paper.js). The desk scene and its guide stay
# (AGENTS.md); on the desk only the hand-written pieces at the end apply.
# Usage: python3 tools/paper/build_paper.py
import colorsys, os, re, subprocess

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SOURCES = ['bio/bio-shell.css', 'bio/bio.css', 'bio/bio-sheet.css', 'bio/ch28.css', 'bio/ch30.css', 'bio/ch31.css',
           'bio/ch32.css', 'maths/maths.css', 'maths/maths-hub.css', 'cs/cs-hub.css', 'orals/engine/orals.css']
# answer-mode.js builds its styles (the writing mode, the game menus, the finish card) as a list of strings and
# puts them in a <style>: they are read out of it with node
INJECTED = ['answer-mode.js']
# English: everything but Compare it (body.eng-papertop, excluded with :not), the cinema and the dark pause screen,
# phone feed and story player (kept dark at the user's word: "i can barely read this" of them on paper)
ENGLISH = ['eng/eng.css']   # the scene board (eng-board.css) keeps its cork board: eng-paper.css made it paper already
ENG_SKIP = re.compile(r'eng-papertop|\.cpx|eng-read|eng-cine|cine-|\.eng-fi|eng-feed|\.eng-rail|\.eng-pause|\.eng-story|\.tch\b|\.x-(steam|skin)')
HAND = os.path.join(ROOT, 'tools', 'paper', 'paper-hand.css')
OUT = os.path.join(ROOT, 'paper', 'paper.css')

# Compare it's palette (eng/eng.css :root, --exam-*), and geography.html's green tick
PAPER, PAPER2, PAPER3, RULE, DONE, CARD = '#F7F2E4', '#ECE5D1', '#E3DAC2', '#D6CDB5', '#858A8F', '#FFFDF8'
INK, INK2, INK3, PEN, HI, OK = '#13233A', '#515D6E', '#6B7480', '#BF1A2C', '#FFE45C', '#1E7A34'
FLOAT = '0 8px 24px rgba(19, 35, 58, .14)'
BOX = 'inset 0 0 0 1px ' + RULE
BTN_LINE = 'inset 0 0 0 2px ' + INK
QUIET_LINE = 'inset 0 0 0 1px ' + DONE
FONT = "Outfit, system-ui, -apple-system, 'Segoe UI', sans-serif"
# the old tokens, so var(--x) in a value can be judged
TOKENS = {'--ground': '#131F24', '--surface': '#1A2B32', '--raised': '#22343C', '--active': '#2B3B42', '--rule': '#22343C',
          '--control': '#37464F', '--ink': '#F1F7FB', '--muted': '#B9C7CF', '--faint': '#93A5AE', '--bg': '#131F24',
          '--panel': '#18272D', '--card': '#202F36', '--line': '#37464F', '--text': '#F1F7FB', '--soft': '#B9C7CF',
          '--mute': '#7C8F98', '--yellow': '#FFC800', '--yellow-d': '#E0A000', '--green': '#58CC02', '--green-d': '#58A700',
          '--red': '#FF4B4B', '--mx-line': '#37464F', '--mx-ink': '#F1F7FB', '--mx-soft': '#9EB0B9', '--mx-card': '#131F24',
          '--mx-yellow': '#FFC800', '--mx-green': '#58CC02', '--mx-red': '#FF4B4B', '--mx-blue': '#1CB0F6',
          '--mx-pink': '#FF86D0', '--mx-purple': '#CE82FF'}
# the old dark surfaces by name: the ground, the cards (flat on the paper now), raised, active, the control grey
GROUND = {'#131f24', '#101a1e', '#0b1418'}
FLAT = {'#1a2b32', '#202f36', '#18272d', '#162329', '#1d2f37', '#1a2b33', '#0f1a1f'}
TONE2 = {'#22343c', '#26353c', '#1e3640'}
TONE3 = {'#2b3b42'}
# skipped: the desk's spotlight and guide (never on a paper page, but kept out to be sure), the examiner's drawing
SKIP = re.compile(r'\.hf-|#hf-|body\.(bio|maths)-desk|\.tch\b|\.x-(steam|skin)')
# white on an svg shape that is coloured (a tick, a stamp, a dot's core) stays white
WHITE_KEEP = re.compile(r'__core|stamp|check|tick|__ring|pmark|claim')
SVG_TEXT = re.compile(r'band|label|txt|text|num|__t\b|-t\b|tilet|statt|chipt|barv|cellt|sumt|gatet|ledt|ttt|plabel|vnum|slotres|tlabel')
SELECTED = re.compile(r'aria-(pressed|selected|current)|\.is-(on|active|now|sel|picked|armed)\b|:checked')
HIGHLIGHT = re.compile(r'\.tb-hl\b|\bmark\b|-hl\b|__hl\b|\.q-hl')
BTN = re.compile(r'btn|button|__go\b|--go\b|__next\b|__start\b|__check\b|__roll\b|__tee\b|__cta\b|__play\b|__shoot\b|__fire\b')
# a button's own name for "go on" (am-btn--ok is the next/continue button, not a right answer): the red pen
GO_NAME = re.compile(r'btn--(ok|go|next|start|play|done|yes)\b|btn-(play|go|start)\b|__(go|next|start|cta|play|continue)\b|--go\b', re.I)
OK_NAME = re.compile(r'(ok|right|correct|good|win|won|yes|pass|tick|success|earned|hit|got|learnt|known|best)\b', re.I)
COLOR_PROPS = ('color', 'background', 'background-color', 'background-image', 'border', 'border-color', 'border-top',
               'border-bottom', 'border-left', 'border-right', 'border-top-color', 'border-bottom-color',
               'border-left-color', 'border-right-color', 'outline', 'outline-color', 'box-shadow', 'text-shadow',
               'fill', 'stroke', 'caret-color', 'text-decoration-color', 'accent-color', '-webkit-text-stroke',
               'column-rule', 'column-rule-color')
RADIUS_PROPS = ('border-radius', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius',
                'border-bottom-right-radius')
COLOR_RE = re.compile(r'#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b')


def top_split(v, sep=','):
    """split at the list's own commas (or semicolons), not those inside brackets or quotes
    (color-mix(in srgb, var(--c) 40%, ...), :is(.a, .b), url("data:...;...")."""
    out, depth, cur, q = [], 0, '', None
    for ch in v:
        if q:
            if ch == q: q = None
        elif ch in '"\'': q = ch
        elif ch == '(': depth += 1
        elif ch == ')': depth -= 1
        if ch == sep and depth == 0 and not q: out.append(cur); cur = ''
        else: cur += ch
    return out + [cur]


def rgb(c):
    c = c.strip().lower()
    if c == 'white': return (255, 255, 255, 1.0)
    if c == 'black': return (0, 0, 0, 1.0)
    if c.startswith('#'):
        h = c[1:]
        if len(h) in (3, 4): h = ''.join(x * 2 for x in h)
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)
    nums = [x.strip() for x in c[c.index('(') + 1:-1].replace('/', ',').split(',') if x.strip()]
    r, g, b = (float(x) for x in nums[:3])
    a = float(nums[3]) if len(nums) > 3 else 1.0
    return (r, g, b, a)


def hexs(r, g, b): return '#%02X%02X%02X' % (round(r), round(g), round(b))
def num(a): return ('%.2f' % a).rstrip('0').rstrip('.')
def ink_a(a): return 'rgba(19, 35, 58, %s)' % num(a)


def hls(c):
    r, g, b, a = rgb(c)
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return h * 360, l, s, a


def from_hls(h, l, s):
    r, g, b = colorsys.hls_to_rgb(h / 360, l, s)
    return hexs(r * 255, g * 255, b * 255)


def kind(c):
    """dark (blue-grey, navy, black), tint (dark and coloured), yellow, pale (white and greys), or coloured. By hue,
    lightness and chroma (how coloured it is: near-white with a tint of blue is still white)."""
    h, l, s, a = hls(c)
    r, g, b, _ = rgb(c)
    ch = (max(r, g, b) - min(r, g, b)) / 255
    if 42 <= h <= 58 and ch > .5 and l > .45: return 'yellow'
    if l < .34 and (ch < .06 or 185 <= h <= 240 or l < .06): return 'dark'
    if l < .3: return 'tint'
    if ch < .2 and l >= .45: return 'pale'
    if ch >= .2: return 'colour'
    return 'pale'


def family(c):
    h = hls(c)[0]
    return 'red' if h < 14 or h >= 338 else 'green' if 62 <= h <= 165 else 'other'


def navy(c):
    h, l, s, a = hls(c)
    return 200 <= h <= 232 and s >= .45 and l < .34


class R:
    """what a rule is: its selector, what its background means (ctx), a button, picked, a right answer."""
    def __init__(self, sel, ctx=None):
        self.sel, self.ctx = sel, ctx
        self.btn = bool(BTN.search(sel))
        self.picked = bool(SELECTED.search(sel))
        self.ok = bool(OK_NAME.search(GO_NAME.sub('', sel)))
        self.flag = None      # box, button, quiet: what the background became
        self.on = None        # the fill under the text: 'dark' (the ink, the pen, the tick) or None
        self.fillc = None
        self.fillfam = None
        self.round = False


def fill(c, r):
    """a background colour, and what it makes the rule: a box (flat paper with a rule round it), an outlined button."""
    rr, g, b, a = rgb(c)
    h, l, s, _ = hls(c)
    kd = kind(c)
    if kd == 'dark':
        if a < 1: return 'rgba(247, 242, 228, %s)' % num(max(a, .6))   # a scrim behind a dialog: a paper veil
        if navy(c): return PAPER2 if r.picked else INK   # a picked card's dark tint: the tone step (its rule is the ink)
        k = hexs(rr, g, b).lower()
        if k in FLAT: r.flag = r.flag or 'box'; return PAPER
        if k in GROUND: return PAPER
        if k in TONE2: return PAPER2
        if k in TONE3: return PAPER3
        if k == '#37464f': return RULE
        return PAPER if l < .16 else PAPER2 if l < .24 else PAPER3
    if kd == 'tint': return PAPER2 if a >= 1 else 'rgba(236, 229, 209, %s)' % num(max(a, .6))
    if kd == 'yellow':
        if r.ctx == 'highlight' or r.ctx == 'wash' or (l >= .64 and not r.picked): return HI
        return INK
    if kd == 'pale':
        if r.ctx == 'invert' and a >= .9: return INK
        if (rr, g, b) == (255, 255, 255) and a < 1: return c if a >= .5 else ink_a(min(a, .12))
        if a < 1: return ink_a(min(a * .5, .12))
        if l >= .95:
            if r.btn and not r.picked: r.flag = 'quiet'; return 'transparent'
            r.flag = r.flag or 'box'; return PAPER
        return PAPER2 if l >= .82 else PAPER3
    # a coloured fill
    if a < .5: return ink_a(min(a, .1))
    if r.ctx == 'wash' or l > .72: return PAPER2
    fam = family(c)
    if fam == 'red': return PEN
    if fam == 'green': return OK if r.ok else PEN
    if r.btn and not r.picked: r.flag = 'button'; return 'transparent'
    return INK


def text(c, r):
    if r.ctx == 'highlight': return INK
    if r.on == 'dark': return PAPER
    if r.flag in ('button', 'quiet'): return INK
    rr, g, b, a = rgb(c)
    h, l, s, _ = hls(c)
    kd = kind(c)
    if kd == 'pale': return INK if l >= .85 else INK2 if l >= .66 else INK3
    if kd == 'yellow': return PEN
    if kd == 'colour':
        fam = family(c)
        if fam == 'green' and r.btn and not r.ok: return INK   # a green "go on" button's words: the ink
        return PEN if fam == 'red' else OK if fam == 'green' else INK
    return INK


def edge(c, r, prop=''):
    """a border, an outline, a stroke: the rule, the ink, the pen or the tick."""
    rr, g, b, a = rgb(c)
    h, l, s, _ = hls(c)
    kd = kind(c)
    svg = prop in ('fill', 'stroke')
    if kd == 'dark':
        if a < 1: return ink_a(min(a, .2))
        return INK if (navy(c) or svg) else RULE
    if kd == 'tint': return RULE
    if kd == 'yellow': return INK
    if kd == 'pale':
        if a < 1: return ink_a(min(a * 1.4, .5))
        return INK if l >= .9 else RULE
    if l > .72: return RULE
    fam = family(c)
    # a button's own edge in its own colour: the same as its fill now
    if r.fillc and r.fillc in (PEN, OK, INK) and family(c) == r.fillfam: return r.fillc
    return PEN if fam == 'red' else OK if fam == 'green' and (r.ok or svg) else INK


def svg_fill(c, r):
    rr, g, b, a = rgb(c)
    kd = kind(c)
    if (rr, g, b) == (255, 255, 255):
        return INK if SVG_TEXT.search(r.sel) and not WHITE_KEEP.search(r.sel) else c
    if kd == 'pale': return PAPER2 if a >= 1 else ink_a(min(a, .15))
    if kd == 'colour' and hls(c)[1] > .72: return PAPER2
    if kd == 'yellow': return HI if r.ctx == 'highlight' else INK
    return edge(c, r, 'fill')




def shadows(v, r, prop):
    """3D edges, glows and text shadows go; a big soft shadow (what floats) becomes the paper's; inset rings stay."""
    if prop == 'text-shadow': return 'none'
    if v.strip() in ('none', 'inherit', 'initial', 'unset'): return v
    out = []
    for part in top_split(v):
        part = part.strip()
        if not part: continue
        m = COLOR_RE.search(part)
        if 'inset' in part:
            out.append(COLOR_RE.sub(lambda mm: edge(mm.group(0), r), part) if m else part)
            continue
        lens = re.findall(r'(-?[\d.]+)(?:px|em|rem)?(?=\s|$)', COLOR_RE.sub('', part))
        blur = float(lens[2]) if len(lens) > 2 else 0
        if blur >= 10 and FLOAT not in out: out.append(FLOAT)
    return ', '.join(out) if out else 'none'


def radius(v, r):
    def one(m):
        n = float(m.group(1))
        if n >= 99: return m.group(0) if r.round else '4px'
        if n >= 7: return '4px'
        return m.group(0)
    return re.sub(r'([\d.]+)px', one, v)


def map_value(prop, v, r):
    if prop in ('box-shadow', 'text-shadow'): return shadows(v, r, prop)
    if 'url(' in v and prop.startswith('background') and not COLOR_RE.search(re.sub(r'url\([^)]*\)', '', v)): return v
    if prop in ('background', 'background-color', 'background-image'): f = fill
    elif prop == 'color': f = text
    elif prop == 'fill': f = svg_fill
    elif prop == 'stroke': f = lambda c, rr: c if (rgb(c)[:3] == (255, 255, 255)) else edge(c, rr, 'stroke')
    else: f = edge
    def one(m):
        try: return f(m.group(0), r)
        except Exception: return m.group(0)
    return COLOR_RE.sub(one, v)


def resolve(v):
    return re.sub(r'var\((--[\w-]+)(?:,\s*([^)]+))?\)', lambda m: TOKENS.get(m.group(1), m.group(0)), v)


def rules(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out, n = [], len(css)
    def block(text, media):
        for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', text):
            sel = m.group(1).strip()
            if not sel or sel.startswith('@') or re.match(r'^(\d+(\.\d+)?%|from|to)(\s*,\s*(\d+(\.\d+)?%|from|to))*$', sel): continue
            out.append((media, sel, m.group(2)))
    pos = 0
    for m in re.finditer(r'@(media|supports)[^{]+\{|@keyframes[^{]+\{', css):
        if m.start() < pos: continue
        block(css[pos:m.start()], '')
        depth, j = 1, m.end()
        while depth and j < n:
            depth += {'{': 1, '}': -1}.get(css[j], 0); j += 1
        if not m.group(0).startswith('@keyframes'):
            # one level deeper is enough for this site's files
            inner = css[m.end():j - 1]
            if '@media' in inner or '@supports' in inner:
                for mm in re.finditer(r'(@(?:media|supports)[^{]+)\{((?:[^{}]|\{[^{}]*\})*)\}', inner):
                    block(mm.group(2), m.group(0)[:-1].strip() + ' { ' + mm.group(1).strip())
                inner = re.sub(r'@(?:media|supports)[^{]+\{(?:[^{}]|\{[^{}]*\})*\}', '', inner)
            block(inner, m.group(0)[:-1].strip())
        pos = j
    block(css[pos:], '')
    return out


def decls(body):
    out = []
    for part in top_split(body, ';'):
        if ':' not in part: continue
        p, v = part.split(':', 1)
        p, v = p.strip().lower(), v.strip()
        if not p or not v: continue
        imp = '!important' in v
        out.append((p, v.replace('!important', '').strip(), imp))
    return out


def scope(sel):
    parts = []
    for s in top_split(sel):
        s = s.strip()
        if not s: continue
        if s.startswith(':root'): parts.append('html.paper' + s[5:])
        elif re.match(r'html\b', s): parts.append('html.paper' + s[4:])
        else: parts.append('html.paper ' + s)
    return ', '.join(parts)


def eng_scope(sel):
    """English's rules, everywhere but Compare it."""
    parts = []
    for s in top_split(sel):
        s = s.strip()
        if not s: continue
        if s.startswith(':root') or re.match(r'html\b', s): parts.append('html.paper body:not(.eng-papertop)')
        elif s.startswith('body'):
            m = re.match(r'body[^\s>+~]*', s)
            parts.append('html.paper ' + m.group(0) + ':not(.eng-papertop)' + s[m.end():])
        else: parts.append('html.paper body:not(.eng-papertop) ' + s)
    return ', '.join(parts)


def font_parts(p, v):
    """(weight, size in px, family) of a font or font-family value; None where it doesn't say."""
    if p == 'font-family': return None, None, v
    if re.fullmatch(r'inherit|initial|unset|revert', v.strip()): return None, None, None
    w = re.match(r'(?:italic\s+|normal\s+)*(\d00|bold|normal)\b', v)
    weight = None if not w else 700 if w.group(1) == 'bold' else 400 if w.group(1) == 'normal' else int(w.group(1))
    m = re.search(r'([\d.]+)px(?:\s*/\s*[\d.]+\w*)?\s+(.+)$', v)
    if m: return weight, float(m.group(1)), m.group(2).strip()
    m = re.search(r'(?:[\d.]+(?:em|rem|%|pt|vw|vh)|calc\([^)]*\)|clamp\([^)]*\))(?:\s*/\s*[\d.]+\w*)?\s+(.+)$', v)
    return weight, None, (m.group(1).strip() if m else None)


def font_decls(ds):
    """the fonts of a rule, as Compare it's: Outfit, its weights; a big heading tight."""
    out = []
    size = None
    for p, v, i in ds:
        if p == 'font-size':
            m = re.match(r'([\d.]+)px', v)
            if m: size = float(m.group(1))
    weight, fam = None, None
    for p, v, i in ds:
        if p in ('font', 'font-family'):
            w, sz, f = font_parts(p, v)
            if f: fam = f
            if w: weight = w
            if sz: size = sz
        elif p == 'font-weight' and re.fullmatch(r'\d00|bold', v):
            weight = 700 if v == 'bold' else int(v)
    if not fam: return out
    first = fam.split(',')[0].strip().strip('\'"')
    if first not in ('Fredoka', 'Nunito'):
        return out
    imp = any(i for p, v, i in ds if p in ('font', 'font-family'))
    out.append('font-family: %s%s' % (FONT, ' !important' if imp else ''))
    w = weight or (500 if first == 'Fredoka' else 400)
    if size and size >= 26: nw = 800
    elif first == 'Fredoka': nw = 700
    elif w >= 800: nw = 700 if (size or 0) >= 18 else 600
    elif w >= 700: nw = 500
    else: nw = 400
    out.append('font-weight: %d' % nw)
    if size and size >= 26 and not any(p == 'letter-spacing' for p, v, i in ds): out.append('letter-spacing: -.02em')
    return out


# a colour token (the old ones on :root, a chapter's --c, the shell's --hue): what it becomes. Text, edge or fill,
# all one tone: the ink (the pen for red, the tick for green); --x-wash, for where it was behind dark text, the
# paper's tone step; --x-key, for a key's swatch and a board's square, a muted colour of the same tone for each hue
def token(c, name=''):
    kd = kind(c)
    # a token for words (--paper-ink, --note-ink, --text): dark is the ink, whatever the page was
    if re.search(r'ink|text|fg', name) and kd in ('dark', 'tint'): return INK
    if kd == 'dark': return PAPER
    if kd == 'tint': return PAPER2
    if kd == 'yellow': return HI if hls(c)[1] >= .64 else INK   # a sticky note's yellow stays the highlighter
    if kd == 'pale' and hls(c)[1] >= .88 and (max(rgb(c)[:3]) - min(rgb(c)[:3])) / 255 >= .12: return PAPER2   # a pink wash
    if kd == 'pale': return INK if hls(c)[1] >= .85 else INK2
    if hls(c)[1] > .72: return PAPER2   # a pale wash (the essay's P, A, C, E): the tone step
    fam = family(c)
    return PEN if fam == 'red' else INK


def key(c):
    h, l, s, a = hls(c)
    kd = kind(c)
    if kd in ('pale', 'dark'): return DONE
    return from_hls(h, .4, .4)


def injected(f):
    src = open(os.path.join(ROOT, f)).read()
    a = src.index('  var css = [')
    b = src.index("].join('\\n');", a) + len("].join('\\n');")
    js = 'process.stdout.write((function(){' + src[a:b] + ' return css;})())'
    return subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout


def tail(one):
    """the element a selector styles, as its last compound (with the one before it when the last is a bare tag)."""
    parts = re.split(r'\s*[>+~]\s*|\s+', re.sub(r'::?[\w-]+(\([^)]*\))?', '', one.strip()))
    parts = [x for x in parts if x]
    if not parts: return ''
    return ' '.join(parts[-2:]) if re.fullmatch(r'[a-z]+\d?', parts[-1]) and len(parts) > 1 else parts[-1]


def sels(sel): return [x for x in top_split(sel) if x.strip()]


ALL = [(f, rules(css)) for f, css in [(f, open(os.path.join(ROOT, f)).read()) for f in SOURCES] + [(f, injected(f)) for f in INJECTED]]
ENG = [(f, rules(open(os.path.join(ROOT, f)).read())) for f in ENGLISH]

# elements whose text is dark (navy on a light colour): a colour set behind one in another rule becomes the paper's
# tone step (or the highlighter), so that text still reads (the green tick's circle on the Irish oral's result)
DARK_TEXT = set()
for f, rs in ALL + ENG:
    for media, sel, body in rs:
        col = next((resolve(v) for p, v, i in reversed(decls(body)) if p == 'color'), None)
        m = col and COLOR_RE.search(col)
        if m and kind(m.group(0)) in ('dark', 'tint'):
            for one in sels(sel): DARK_TEXT.add(tail(one))


# the tokens that become the highlighter or a tone step (a sticky note, a wash): words written in one are the ink
HI_TOKENS = set()
for f, rs in ALL + ENG:
    for media, sel, body in rs:
        for p, v, i in decls(body):
            m = p.startswith('--') and 'var(' not in v and COLOR_RE.search(v)
            if m and kind(m.group(0)) not in ('dark', 'tint') and token(m.group(0), p) in (HI, PAPER2) and not re.search(r'paper|bg|card|surface', p): HI_TOKENS.add(p)


def convert(sel, body):
    """the declarations to write again for one rule."""
    ds = decls(body)
    raw = next((v for p, v, i in reversed(ds) if p in ('background', 'background-color')), None)
    bg = resolve(raw) if raw else None
    first = COLOR_RE.search(bg) if bg else None
    ctx = None
    # white on the dark page meant "picked" (the shell's chips and tabs are the light ink when on): the ink on paper
    if raw and (re.search(r'var\(--(ink|text|mx-ink)\)', raw) or (SELECTED.search(sel) and first and kind(first.group(0)) == 'pale' and rgb(first.group(0))[3] >= .9)):
        ctx = 'invert'
    elif first and HIGHLIGHT.search(sel) and kind(first.group(0)) == 'yellow': ctx = 'highlight'
    elif first and kind(first.group(0)) in ('colour', 'yellow') and not any(p == 'color' for p, v, i in ds) \
            and any(tail(one) in DARK_TEXT for one in sels(sel)): ctx = 'wash'
    r = R(sel, ctx)
    wd = {p: v for p, v, i in ds}
    r.round = ('width' in wd and wd.get('width') == wd.get('height')) or 'aspect-ratio' in wd
    # the background first: it decides the text and the edges
    if first:
        mb = fill(first.group(0), r)
        if mb in (INK, PEN, OK): r.on, r.fillc, r.fillfam = 'dark', mb, family(first.group(0)) if kind(first.group(0)) == 'colour' else None
    col = next((resolve(v) for p, v, i in reversed(ds) if p == 'color'), None)
    dark_text = (col is None and re.search(r'band|head', sel)) or (col and COLOR_RE.search(col) and kind(COLOR_RE.search(col).group(0)) in ('dark', 'tint'))
    has_border = any(p.startswith('border') and 'radius' not in p and 'collapse' not in p and 'spacing' not in p and not re.search(r'\b(0|none)\b', v) for p, v, i in ds)
    add, shadow_done = [], False
    for p, v, imp in ds:
        bang = ' !important' if imp else ''
        if p.startswith('--'):
            # a colour token of a rule's own (a chapter's --c, the shell's --hue), and its wash and key
            if p not in TOKENS and COLOR_RE.search(v) and 'var(' not in v:
                c0 = COLOR_RE.search(v).group(0)
                if re.search(r'paper|bg|card|surface', p) and kind(c0) == 'pale': add.append('%s: %s' % (p, v))
                else: add.append('%s: %s; %s-wash: %s; %s-key: %s' % (p, COLOR_RE.sub(lambda m: token(m.group(0), p), v), p, PAPER2, p, key(c0)))
            continue
        tok = re.fullmatch(r'var\((--[\w-]+)(?:,.*)?\)', v.strip())
        if p in ('background', 'background-color') and tok and tok.group(1) not in TOKENS:
            name = tok.group(1)
            # a chapter's colour behind dark text (a card's band, a chart's head): the tone step; a swatch in a key:
            # the chapter's muted colour
            if dark_text: add.append('%s: var(%s-wash, %s)%s' % (p, name, PAPER2, bang)); continue
            if re.search(r'::?(before|after)|\bi$|swatch|dot|__key|-key', sel): add.append('%s: var(%s-key, var(%s))%s' % (p, name, name, bang)); continue
        if p in ('color', '-webkit-text-fill-color') and tok and tok.group(1) in HI_TOKENS:
            add.append('%s: %s%s' % (p, INK, bang)); continue
        if p in COLOR_PROPS:
            nv = map_value(p, resolve(v), r)
            if p == 'box-shadow':
                shadow_done = True
                if r.flag == 'button': nv = BTN_LINE
                elif r.flag == 'quiet': nv = QUIET_LINE
                elif r.flag == 'box' and not has_border and not r.round:
                    nv = BOX if nv == 'none' else BOX + ', ' + nv
            add.append('%s: %s%s' % (p, nv, bang))
        elif p in RADIUS_PROPS:
            nv = radius(v, r)
            if nv != v: add.append('%s: %s%s' % (p, nv, bang))
    # a box or a button that had no shadow of its own: its outline
    if not shadow_done:
        if r.flag == 'button': add.append('box-shadow: ' + BTN_LINE)
        elif r.flag == 'quiet': add.append('box-shadow: ' + QUIET_LINE)
        elif r.flag == 'box' and not has_border and not r.round and any(p in RADIUS_PROPS for p, v, i in ds): add.append('box-shadow: ' + BOX)
    # filled with the ink, the pen or the tick and no colour of its own: its words were the page's light text, now paper
    if r.on == 'dark' and not any(p == 'color' for p, v, i in ds) and not re.search(r'::?(before|after)', sel):
        add.append('color: ' + PAPER)
    add += font_decls(ds)
    return add


out = ['/* Generated by tools/paper/build_paper.py from ' + ', '.join(SOURCES + INJECTED + ENGLISH) + ' and tools/paper/paper-hand.css. Do not edit by hand. */']
out.append('html.paper { ' + ' '.join('%s: %s;' % (k, token(v)) for k, v in TOKENS.items()) + ' }')
seen, count = set(), 0
for group, scoper, skip in ((ALL, scope, SKIP), (ENG, eng_scope, ENG_SKIP)):
    if scoper is eng_scope: out.append('\n/* ---------- English, but not Compare it (' + ', '.join(ENGLISH) + ') ---------- */')
    for f, rs in group:
        for media, sel, body in rs:
            if skip.search(sel): continue
            add = convert(sel, body)
            if not add: continue
            line = scoper(sel) + ' { ' + '; '.join(add) + '; }'
            if media: line = media + ' { ' + line + (' } }' if media.count('{') else ' }')
            if line in seen: continue
            seen.add(line)
            out.append(line)
            count += 1
out.append('\n/* ---------- by hand (tools/paper/paper-hand.css) ---------- */')
out.append(open(HAND).read())
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w').write('\n'.join(out) + '\n')
print(count, 'rules')
