# Writes paper/paper.css: the whole site on exam paper, as English's Compare it page and geography.html are (the user,
# showing Compare it: "to get away from the old dark blue and yellow make EVERYTHING thats dark blue and the yellow style
# change to this one with THIS font also dont change the ui or the layout of things just that design").
#
# Pages that opt in have <html class="paper"> and load paper/paper.css last. Every rule of the dark stylesheets that
# sets a colour or a font is written again under html.paper with the colours mapped (so the cascade between those
# rules stays as it was, only one step stronger than the originals):
#   - dark blue-greys and navy (the old ground, panels, cards, rules): the paper's tones (ground #F7F2E4, card #FFFDF8,
#     paper-2 #ECE5D1, #E3DAC2), rules and lines #D6CDB5, 3D button edges #C8BFA8;
#   - dark tinted panels (the dark green of right, the dark red of wrong): a light tint of the same colour;
#   - white and pale text on those: the paper's ink (#13233A) and its greys; pale or bright coloured text darkened to
#     read on paper (green stays green, red stays red);
#   - yellow: fills, rings and edges become the ink (selected chips, the current tab, bars), yellow words the examiner's
#     red pen (#BF1A2C); the highlighter on a key word stays (the exam paper's only yellow);
#   - black drop shadows softened to the ink's; white washes and hairlines drawn in the ink instead;
#   - the bright colours (the green buttons, the blue, pink, purple and orange of the chapters and games): the same
#     colour in the paper's tones (the user, next: "same color tones as well"), deep and muted like the ink, the red
#     pen and the green of a tick (tone(): its hue kept, lightness .22-.42, saturation at most .62); a pale wash of one
#     stays a pale wash; text on a toned button stays white (dark text on one becomes the card's colour);
#   - Fredoka and Nunito: Outfit (Caveat and Lexend stay).
# Pictures, canvases and the game worlds drawn in a canvas keep their colours. A page's inline colours (a chapter's
# colour set by a script, --c) are toned the same way by paper/paper.js. The desk page (Geography Questions.dc.html) doesn't take the class:
# its spotlight stays dark; paper.css's hand-written end styles only the pieces around it.
# Usage: python3 tools/paper/build_paper.py
import colorsys, os, re, subprocess

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SOURCES = ['bio/bio-shell.css', 'bio/bio.css', 'bio/bio-sheet.css', 'bio/ch28.css', 'bio/ch30.css', 'bio/ch31.css',
           'bio/ch32.css', 'maths/maths.css', 'maths/maths-hub.css', 'cs/cs-hub.css', 'orals/engine/orals.css']
# answer-mode.js builds its styles (the writing mode, the game menus, the finish card) as a list of strings and
# puts them in a <style>: they are read out of it with node
INJECTED = ['answer-mode.js']
# English is on paper already (eng/eng-paper.css, by tools/eng/build_paper_theme.py): of its own stylesheets only the
# bright colours are toned (the green Write your essay, the board's colours), under :where(html.paper) so a rule here
# is as strong as the one it tones and eng-paper.css's rules stay on top. Compare it (the look all this copies), Read it
# through, the cinema and the dark pause screen and phone feed are left as they are.
TONE_ONLY = ['eng/eng.css', 'eng/eng-board.css']
TONE_SKIP = re.compile(r'eng-papertop|\.cpx|eng-read|eng-cine|cine-|\.eng-fi|eng-feed|\.eng-rail|\.eng-pause|\.eng-story|\.tch\b|\.x-(steam|skin)')
HAND = os.path.join(ROOT, 'tools', 'paper', 'paper-hand.css')
OUT = os.path.join(ROOT, 'paper', 'paper.css')

PAPER, CARD, PAPER2, PAPER3, RULE, EDGE = '#F7F2E4', '#FFFDF8', '#ECE5D1', '#E3DAC2', '#D6CDB5', '#C8BFA8'
INK, INK2, INK3, PEN = '#13233A', '#515D6E', '#6B7480', '#BF1A2C'
# the old tokens, so var(--x) in a value can be judged
TOKENS = {'--ground': '#131F24', '--surface': '#1A2B32', '--raised': '#22343C', '--active': '#2B3B42', '--rule': '#22343C',
          '--control': '#37464F', '--ink': '#F1F7FB', '--muted': '#B9C7CF', '--faint': '#93A5AE', '--bg': '#131F24',
          '--panel': '#18272D', '--card': '#202F36', '--line': '#37464F', '--text': '#F1F7FB', '--soft': '#B9C7CF',
          '--mute': '#7C8F98', '--yellow': '#FFC800', '--yellow-d': '#E0A000', '--green': '#58CC02', '--green-d': '#58A700',
          '--red': '#FF4B4B', '--mx-line': '#37464F', '--mx-ink': '#F1F7FB', '--mx-soft': '#9EB0B9', '--mx-card': '#131F24',
          '--mx-yellow': '#FFC800', '--mx-green': '#58CC02', '--mx-red': '#FF4B4B', '--mx-blue': '#1CB0F6',
          '--mx-pink': '#FF86D0', '--mx-purple': '#CE82FF'}
# known dark surfaces: what each becomes
SURF = {'#131f24': PAPER, '#18272d': PAPER2, '#202f36': CARD, '#1a2b32': CARD, '#0f1a1f': CARD, '#22343c': PAPER2,
        '#2b3b42': PAPER3, '#37464f': RULE, '#101a1e': PAPER3, '#1a2b33': PAPER2, '#162329': CARD, '#1d2f37': CARD,
        '#13294a': CARD, '#0b1e3a': CARD, '#26353c': RULE}
# skipped: the desk's spotlight and guide (never on a paper page, but kept out to be sure)
# and the examiner's drawing (his skin and steam keep their colours)
SKIP = re.compile(r'\.hf-|#hf-|body\.(bio|maths)-desk|\.tch\b|\.x-(steam|skin)')
# white on an svg shape that is coloured (a tick, a stamp, a dot's core) stays white
WHITE_KEEP = re.compile(r'__core|stamp|check|tick|__ring|pmark|claim')
# the highlighter on a key word stays yellow
SELECTED = re.compile(r'aria-(pressed|selected|current)|\.is-(on|active|now|sel|picked|armed)\b|:checked')
HIGHLIGHT = re.compile(r'\.tb-hl\b|\bmark\b|-hl\b|__hl\b|\.q-hl')
COLOR_PROPS = ('color', 'background', 'background-color', 'background-image', 'border', 'border-color', 'border-top',
               'border-bottom', 'border-left', 'border-right', 'border-top-color', 'border-bottom-color',
               'border-left-color', 'border-right-color', 'outline', 'outline-color', 'box-shadow', 'text-shadow',
               'fill', 'stroke', 'caret-color', 'text-decoration-color', 'accent-color', '-webkit-text-stroke')
COLOR_RE = re.compile(r'#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b')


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


def hls(c):
    r, g, b, a = rgb(c)
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return h * 360, l, s, a


def from_hls(h, l, s):
    r, g, b = colorsys.hls_to_rgb(h / 360, l, s)
    return hexs(r * 255, g * 255, b * 255)


def tone(c, role='fill'):
    """a bright colour in the paper's tones: its hue, deep and muted (text a little deeper than a fill); a pale
    opaque one (l over .72) a pale wash of its hue."""
    h, l, s, a = hls(c)
    if role == 'fill' and l > .72 and a >= 1: return from_hls(h, .9, min(s, .55))
    if role == 'text': t = from_hls(h, .3, min(s, .6))
    elif role == 'token': t = from_hls(h, min(.42, max(.24, .2 + l * .3)), min(s, .6))
    else: t = from_hls(h, min(.42, max(.22, .2 + l * .35)), min(s, .62))
    if a < 1:
        r, g, b, _ = rgb(t)
        return 'rgba(%d, %d, %d, %s)' % (r, g, b, ('%.2f' % a).rstrip('0').rstrip('.'))
    return t


def kind(c):
    """dark (blue-grey, navy, black), tint (dark and coloured), yellow, pale (white and greys), bright (a light colour),
    mid (a saturated colour), or other. By hue, lightness and chroma (how coloured it is: near-white with a tint of
    blue is still white)."""
    h, l, s, a = hls(c)
    r, g, b, _ = rgb(c)
    ch = (max(r, g, b) - min(r, g, b)) / 255
    if 42 <= h <= 58 and ch > .5 and l > .45: return 'yellow'
    if l < .34 and (ch < .06 or 185 <= h <= 240 or l < .06): return 'dark'
    if l < .3: return 'tint'
    if ch < .2 and l >= .45: return 'pale'
    if ch >= .2 and l > .62: return 'bright'
    if ch >= .2 and l > .42: return 'mid'
    if ch >= .2: return 'deep'
    return 'other'


def surface(c, as_rule=False):
    k = c.lower()
    h, l, s, a = hls(c)
    if as_rule: base = RULE if l < .3 else EDGE
    elif k in SURF: base = SURF[k]
    else: base = PAPER if l < .1 else CARD if l < .16 else PAPER2 if l < .22 else PAPER3 if l < .3 else RULE
    if a < 1:
        r, g, b, _ = rgb(base)
        return 'rgba(%d, %d, %d, %s)' % (r, g, b, ('%.2f' % max(a, .6)).rstrip('0').rstrip('.'))
    return base


def text(c):
    """a light or bright text colour on what was dark: one that reads on paper."""
    h, l, s, a = hls(c)
    kd = kind(c)
    if kd == 'yellow': return PEN
    if kd == 'pale':
        return INK if l >= .93 else '#2E3A4A' if l >= .85 else '#3E4A5A' if l >= .8 else INK2 if l >= .66 else INK3
    if kd in ('bright', 'mid', 'deep'): return tone(c, 'text')
    return None


def map_value(prop, v, ctx, ondark=False, sel=''):
    """v with its colours mapped for this property; ctx: what the rule's own background is (highlight, invert,
    yellow); ondark: that background is dark once mapped (a toned button, the ink)."""
    if 'url(' in v and prop.startswith('background') and not COLOR_RE.search(re.sub(r'url\([^)]*\)', '', v)): return v
    def one(m):
        c = m.group(0)
        try: kd = kind(c)
        except Exception: return c
        r, g, b, a = rgb(c)
        if prop == 'color':
            if ctx == 'highlight': return c
            # on the ink or a button now in a deep tone: white stays, dark text becomes the card's colour
            if ondark: return CARD if kd in ('dark', 'tint') else c
            t = text(c)
            return t or c
        if prop in ('background', 'background-color', 'background-image'):
            if kd == 'dark': return surface(c)
            if kd == 'tint':
                h, l, s, _ = hls(c)
                t = from_hls(h, .92, min(s, .6))
                return t if a >= 1 else 'rgba(%d, %d, %d, %.2f)' % (*rgb(t)[:3], max(a, .5))
            # the highlighter's light yellow (a sticky note, a marked word) is the exam paper's own and stays; the
            # site's deep yellow (#FFC800) is the old style and becomes the ink
            if kd == 'yellow': return c if ctx in ('highlight', 'wash') or (hls(c)[1] >= .64 and not SELECTED.search(sel)) else INK
            if ctx == 'invert' and kd == 'pale' and a >= .9: return INK
            # a strong white wash is a light thing of its own (the tape on a note): it stays
            if kd == 'pale' and .5 <= a < 1 and (r, g, b) == (255, 255, 255): return c
            if kd == 'pale' and a < 1 and (r, g, b) == (255, 255, 255): return 'rgba(19, 35, 58, %s)' % ('%.2f' % a).rstrip('0').rstrip('.')
            if kd in ('bright', 'mid', 'deep'): return wash(c) if ctx == 'wash' else tone(c)
            return c
        if prop in ('box-shadow', 'text-shadow'):
            if (r, g, b) == (0, 0, 0) or (kd == 'dark' and a < 1): return 'rgba(19, 35, 58, %.2f)' % min(a * .5, .2)
            if kd == 'dark': return EDGE
            if kd == 'tint':
                h, l, s, _ = hls(c)
                return from_hls(h, .72, min(s, .45))
            if kd == 'yellow': return INK
            if kd == 'pale' and (r, g, b) == (255, 255, 255): return 'rgba(19, 35, 58, %.2f)' % min(a, .5) if a < 1 else INK
            # a light button's grey-blue edge: the paper's
            if kd == 'pale' and a >= 1: return EDGE
            if kd in ('bright', 'mid', 'deep'): return tone(c)
            return c
        # borders, outlines, strokes, fills
        if prop in ('fill', 'stroke') and (r, g, b) == (255, 255, 255) and (prop == 'stroke' or WHITE_KEEP.search(sel)): return c
        if kd == 'dark': return surface(c, as_rule=True) if a >= 1 else 'rgba(19, 35, 58, %.2f)' % min(a, .3)
        if kd == 'tint':
            h, l, s, _ = hls(c)
            return from_hls(h, .72, min(s, .45))
        if kd == 'yellow': return INK
        if kd == 'pale':
            if a < 1: return 'rgba(19, 35, 58, %.2f)' % min(a * 1.4, .6)
            l = hls(c)[1]
            return INK if prop in ('fill', 'stroke', 'caret-color', 'outline', 'outline-color') or l > .9 else INK2
        if kd in ('bright', 'mid', 'deep'): return tone(c)
        return c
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
    for part in re.split(r';(?![^(]*\))', body):
        if ':' not in part: continue
        p, v = part.split(':', 1)
        p, v = p.strip().lower(), v.strip()
        if not p or not v: continue
        imp = '!important' in v
        out.append((p, v.replace('!important', '').strip(), imp))
    return out


def scope(sel):
    parts = []
    for s in re.split(r',(?![^(]*\))', sel):
        s = s.strip()
        if not s: continue
        if s.startswith(':root'): parts.append('html.paper' + s[5:])
        elif re.match(r'html\b', s): parts.append('html.paper' + s[4:])
        else: parts.append('html.paper ' + s)
    return ', '.join(parts)


def family(p, v):
    """the family list of a font or font-family value (a keyword like inherit as it is)."""
    if p == 'font-family': return v
    if re.fullmatch(r'inherit|initial|unset|revert', v.strip()): return v.strip()
    m = re.search(r'[\d.]+(?:px|em|rem|%|pt|vw|vh)(?:\s*/\s*[\d.]+(?:px|em|rem|%)?)?\s+(.+)$', v)
    if m: return m.group(1).strip()
    m = re.search(r'calc\([^)]*\)(?:\s*/\s*[\d.]+\w*)?\s+(.+)$', v)
    return m.group(1).strip() if m else None


def font_family(p, v):
    """the family to write again: Fredoka and Nunito first become Outfit (Caveat, Lexend and the rest stay)."""
    fam = family(p, v)
    if not fam: return None
    first = fam.split(',')[0].strip().strip('\'"')
    if first in ('Fredoka', 'Nunito'): return "Outfit, system-ui, -apple-system, 'Segoe UI', sans-serif"
    return fam


# a colour token (the old ones on :root, a chapter's --c, the shell's --hue): what it becomes on paper. One value
# serves as text, edge and fill, so a bright one is a deep tone (it reads on paper and carries white text); tokens
# used as a fill behind dark text get a pale wash of the same hue as well, --x-wash (see WASH below)
def token(c):
    kd = kind(c)
    if kd == 'dark': return surface(c)
    if kd == 'tint':
        h, l, s, a = hls(c)
        return from_hls(h, .92, min(s, .6))
    if kd == 'yellow': return INK
    if kd == 'pale': return text(c)
    if kd in ('bright', 'mid', 'deep'): return tone(c, 'token')
    return c


def wash(c):
    h, l, s, a = hls(c)
    kd = kind(c)
    if kd in ('pale', 'dark'): return PAPER2
    return from_hls(h, .84, min(s, .55))


def map_token(v): return COLOR_RE.sub(lambda m: token(m.group(0)), v)
def map_wash(v): return COLOR_RE.sub(lambda m: wash(m.group(0)), v)


def injected(f):
    src = open(os.path.join(ROOT, f)).read()
    a = src.index('  var css = [')
    b = src.index("].join('\\n');", a) + len("].join('\\n');")
    js = 'process.stdout.write((function(){' + src[a:b] + ' return css;})())'
    return subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout

out = ['/* Generated by tools/paper/build_paper.py from ' + ', '.join(SOURCES + INJECTED) + ' and tools/paper/paper-hand.css. Do not edit by hand. */']
out.append('html.paper { ' + ' '.join('%s: %s;' % (k, token(v)) for k, v in TOKENS.items()) + ' }')
ALL = [(f, rules(css)) for f, css in [(f, open(os.path.join(ROOT, f)).read()) for f in SOURCES] + [(f, injected(f)) for f in INJECTED]]


def tail(one):
    """the element a selector styles, as its last compound (with the one before it when the last is a bare tag)."""
    parts = re.split(r'\s*[>+~]\s*|\s+', re.sub(r'::?[\w-]+(\([^)]*\))?', '', one.strip()))
    parts = [x for x in parts if x]
    if not parts: return ''
    return ' '.join(parts[-2:]) if re.fullmatch(r'[a-z]+\d?', parts[-1]) and len(parts) > 1 else parts[-1]


# elements whose text is dark (navy on a light colour): a bright colour set behind one in another rule becomes a pale
# wash of it, so that text still reads (the green tick's circle on the Irish oral's result)
DARK_TEXT = set()
for f, rs in ALL:
    for media, sel, body in rs:
        col = next((resolve(v) for p, v, i in reversed(decls(body)) if p == 'color'), None)
        m = col and COLOR_RE.search(col)
        if m and kind(m.group(0)) in ('dark', 'tint'):
            for one in re.split(r',(?![^(]*\))', sel): DARK_TEXT.add(tail(one))

seen, count = set(), 0
for f, rs in ALL:
    for media, sel, body in rs:
        if SKIP.search(sel): continue
        ds = decls(body)
        raw = next((v for p, v, i in reversed(ds) if p in ('background', 'background-color')), None)
        bg = resolve(raw) if raw else None
        ctx = None
        # white on the dark page meant "picked" (the shell's chips and tabs are the light ink when on): the ink on paper
        first = COLOR_RE.search(bg) if bg else None
        if raw and (re.search(r'var\(--(ink|text|mx-ink)\)', raw) or (SELECTED.search(sel) and first and kind(first.group(0)) == 'pale' and rgb(first.group(0))[3] >= .9)):
            ctx = 'invert'
        elif first and HIGHLIGHT.search(sel) and kind(first.group(0)) == 'yellow': ctx = 'highlight'
        elif first and kind(first.group(0)) in ('bright', 'mid', 'deep', 'yellow') and not any(p == 'color' for p, v, i in ds) \
                and any(tail(one) in DARK_TEXT for one in re.split(r',(?![^(]*\))', sel)): ctx = 'wash'
        ondark = False
        if first:
            mb = COLOR_RE.search(map_value('background-color', first.group(0), ctx, False, sel))
            if mb: ondark = hls(mb.group(0))[1] < .5 and rgb(mb.group(0))[3] >= .5
        add, changed = [], False
        col = next((resolve(v) for p, v, i in reversed(ds) if p == 'color'), None)
        dark_text = (col is None and re.search(r'band|head', sel)) or (col and COLOR_RE.search(col) and kind(COLOR_RE.search(col).group(0)) in ('dark', 'tint'))
        for p, v, imp in ds:
            if p.startswith('--'):
                # a colour token of a rule's own (a chapter's --c, the shell's --hue): toned, and its wash
                if p not in TOKENS and COLOR_RE.search(v) and 'var(' not in v:
                    # a surface (the answer sheet's --paper) keeps a light colour
                    if re.search(r'paper|bg|card|surface', p) and kind(COLOR_RE.search(v).group(0)) == 'pale': add.append('%s: %s' % (p, v))
                    else: add.append('%s: %s; %s-wash: %s' % (p, map_token(v), p, map_wash(v)))
                continue
            # a chapter's colour behind dark text (a card's band, a chart's head): its pale wash
            if p in ('background', 'background-color') and dark_text and re.fullmatch(r'var\((--[\w-]+)\)', v.strip()) and v.strip()[4:-1] not in TOKENS:
                add.append('%s: var(%s-wash, %s)%s' % (p, v.strip()[4:-1], v.strip(), ' !important' if imp else ''))
                continue
            # every colour and font is written again, changed or not, so these rules beat each other as before
            if p in COLOR_PROPS:
                rv = resolve(v)
                # a token of its own (a chapter's colour, --c) stays a token; a fallback colour in one is mapped
                nv = map_value(p, rv, ctx, ondark, sel)
                add.append('%s: %s%s' % (p, nv, ' !important' if imp else ''))
                changed = changed or nv != v
            elif p in ('font', 'font-family'):
                fam = font_family(p, v)
                if fam:
                    add.append('font-family: %s%s' % (fam, ' !important' if imp else ''))
                    changed = changed or 'Outfit' in fam
        if not add: continue
        line = scope(sel) + ' { ' + '; '.join(add) + '; }'
        if media:
            line = media + ' { ' + line + (' } }' if media.count('{') else ' }')
        if line in seen: continue
        seen.add(line)
        out.append(line)
        count += 1
out.append('\n/* ---------- English: the bright colours only (' + ', '.join(TONE_ONLY) + ') ---------- */')
for f in TONE_ONLY:
    for media, sel, body in rules(open(os.path.join(ROOT, f)).read()):
        if TONE_SKIP.search(sel): continue
        add = []
        for p, v, imp in decls(body):
            if p not in COLOR_PROPS: continue
            cs = [m.group(0) for m in COLOR_RE.finditer(v)] if 'var(' not in v else []
            # every colour is written again (so a quiet button after the green one stays quiet); only the bright
            # colours in a value change (a dark edge beside one is eng-paper's to map)
            if not any(kind(c) in ('bright', 'mid', 'deep') for c in cs):
                add.append('%s: %s%s' % (p, v, ' !important' if imp else ''))
                continue
            nv = COLOR_RE.sub(lambda m: (text(m.group(0)) if p == 'color' else tone(m.group(0))) if kind(m.group(0)) in ('bright', 'mid', 'deep') else m.group(0), v)
            add.append('%s: %s%s' % (p, nv, ' !important' if imp else ''))
        if not add: continue
        sc = ', '.join(':where(html.paper) ' + one.strip() for one in re.split(r',(?![^(]*\))', sel) if one.strip() and not one.strip().startswith(':root'))
        if not sc: continue
        line = sc + ' { ' + '; '.join(add) + '; }'
        if media: line = media + ' { ' + line + (' } }' if media.count('{') else ' }')
        out.append(line)
        count += 1
out.append('\n/* ---------- by hand (tools/paper/paper-hand.css) ---------- */')
out.append(open(HAND).read())
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w').write('\n'.join(out) + '\n')
print(count, 'rules')
