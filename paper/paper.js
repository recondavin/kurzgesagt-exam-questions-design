// The paper look (Compare it's) for colours a page sets in its own style attributes; paper/paper.css does the
// stylesheets. Only on <html class="paper">. The same mapping as tools/paper/build_paper.py, one tone:
//   - a colour token (a chapter's --c): the ink (red the red pen); --c-wash, for where it sits behind dark text, the
//     paper's tone step; --c-key, for a key's swatch, the chapter's muted colour (every chapter the same tone);
//   - a fill: dark blue-greys the paper, the navy the ink, a bright colour the ink (red the pen), a pale wash the
//     tone step; yellow under dark text the highlighter, otherwise the ink;
//   - text: the ink and its greys, the red pen for red and yellow, the tick's green for green;
//   - edges: the rule, or the ink.
// Drawings (svg), canvases and the examiner keep their colours, except the chapters' colours where a game draws them
// (the trivia board's squares and wedges): their muted colours, matching the key. The game maker's own colour
// swatches keep theirs (they show the colour you're picking).
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('paper')) return;
  var PAPER = '#F7F2E4', PAPER2 = '#ECE5D1', PAPER3 = '#E3DAC2', RULE = '#D6CDB5', DONE = '#858A8F';
  var INK = '#13233A', INK2 = '#515D6E', INK3 = '#6B7480', PEN = '#BF1A2C', OK = '#1E7A34';
  var COLOR = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b/g;
  var KEEP = 'svg, canvas, .tch, .hf-guide, [data-paper-keep], .mk-swatch, .mk-chip--sw, .mk-start';
  var made = {};   // colours this file wrote, so a style written again isn't mapped twice

  function rgb(c) {
    c = c.trim().toLowerCase();
    if (c === 'white') return [255, 255, 255, 1];
    if (c === 'black') return [0, 0, 0, 1];
    if (c[0] === '#') {
      var h = c.slice(1);
      if (h.length < 6) h = h.split('').map(function (x) { return x + x; }).join('');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
    }
    var n = c.slice(c.indexOf('(') + 1, -1).replace(/\//g, ',').split(/[\s,]+/).filter(Boolean).map(parseFloat);
    return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1];
  }
  function key(c) { var v = rgb(c); return Math.round(v[0]) + ',' + Math.round(v[1]) + ',' + Math.round(v[2]) + ',' + (+v[3]).toFixed(2); }
  function hls(c) {
    var v = rgb(c), r = v[0] / 255, g = v[1] / 255, b = v[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = 0, h = 0, d = mx - mn;
    if (d) {
      s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, l, s, v[3], d];
  }
  function fromHls(h, l, s) {
    function f(n) { var k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    return '#' + [f(0), f(8), f(4)].map(function (x) { return ('0' + Math.round(x * 255).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  function kind(c) {
    var x = hls(c), h = x[0], l = x[1], ch = x[4];
    if (h >= 42 && h <= 58 && ch > .5 && l > .45) return 'yellow';
    if (l < .34 && (ch < .06 || (h >= 185 && h <= 240) || l < .06)) return 'dark';
    if (l < .3) return 'tint';
    if (ch < .2 && l >= .45) return 'pale';
    return ch >= .2 ? 'colour' : 'pale';
  }
  function fam(c) { var h = hls(c)[0]; return h < 14 || h >= 338 ? 'red' : h >= 62 && h <= 165 ? 'green' : 'other'; }
  function navy(c) { var x = hls(c); return x[0] >= 200 && x[0] <= 232 && x[2] >= .45 && x[1] < .34; }
  function inkFor(c) { var l = hls(c)[1]; return l >= .85 ? INK : l >= .66 ? INK2 : INK3; }
  // a chapter's muted colour: its hue, every one at the same lightness and strength
  function keyTone(c) { var k = kind(c); return k === 'pale' || k === 'dark' ? DONE : fromHls(hls(c)[0], .4, .4); }
  function map(c, role, darkText) {
    var k = kind(c), x = hls(c);
    if (role === 'token') return k === 'dark' ? PAPER : k === 'tint' ? PAPER2 : k === 'yellow' && x[1] >= .64 ? '#FFE45C' : k === 'pale' ? (x[3] < 1 ? c : inkFor(c)) : k === 'colour' && fam(c) === 'red' ? PEN : INK;
    if (role === 'text') return k === 'yellow' ? PEN : k === 'pale' ? inkFor(c) : k === 'colour' ? (fam(c) === 'red' ? PEN : fam(c) === 'green' ? OK : INK) : INK;
    if (role === 'fill') {
      if (k === 'dark') return x[3] < 1 ? 'rgba(247, 242, 228, ' + Math.max(x[3], .6) + ')' : navy(c) ? INK : x[1] < .16 ? PAPER : x[1] < .24 ? PAPER2 : PAPER3;
      if (k === 'tint') return PAPER2;
      if (k === 'yellow') return darkText || x[1] >= .64 ? c : INK;
      if (k === 'colour') return x[3] < .5 ? 'rgba(19, 35, 58, .1)' : x[1] > .72 ? PAPER2 : fam(c) === 'red' ? PEN : INK;
      return c;
    }
    // edges: borders, outlines, shadows
    if (k === 'dark') return x[3] < 1 ? 'rgba(19, 35, 58, .15)' : RULE;
    if (k === 'tint') return RULE;
    if (k === 'yellow') return INK;
    if (k === 'colour') return x[1] > .72 ? RULE : fam(c) === 'red' ? PEN : INK;
    return c;
  }
  function mapValue(v, role, darkText) {
    return v.replace(COLOR, function (c) {
      if (made[key(c)]) return c;
      var out = map(c, role, darkText);
      made[key(out)] = 1;
      return out;
    });
  }
  function role(p) {
    if (p.indexOf('--') === 0) return 'token';
    if (p === 'color' || p === '-webkit-text-fill-color') return 'text';
    if (p.indexOf('background') === 0) return 'fill';
    if (/border|outline|shadow|caret|decoration|accent/.test(p)) return 'edge';
    return null;
  }
  function tone(el) {
    if (!root.classList.contains('paper') || el.closest(KEEP)) return;
    var st = el.style, todo = [];
    for (var i = 0; i < st.length; i++) {
      var p = st[i], r = role(p), v = st.getPropertyValue(p);
      if (/^--.*-(wash|key)$/.test(p)) continue;   // this file wrote them: already the paper's
      COLOR.lastIndex = 0;
      if (!r || !v || !COLOR.test(v)) { COLOR.lastIndex = 0; continue; }
      COLOR.lastIndex = 0;
      var nv = mapValue(v, r, r === 'fill' && hls(getComputedStyle(el).color)[1] < .5);
      if (nv === v) continue;
      todo.push([p, nv, st.getPropertyPriority(p)]);
      if (r === 'token' && !/paper|bg|card|surface/.test(p)) {
        var c0 = (v.match(COLOR) || [])[0];
        todo.push([p + '-wash', PAPER2, '']);
        if (c0) { var kt = keyTone(c0); made[key(kt)] = 1; todo.push([p + '-key', kt, '']); }
      }
    }
    for (var j = 0; j < todo.length; j++) st.setProperty(todo[j][0], todo[j][1], todo[j][2]);
  }
  // the chapters' colours (bio-board.js has them, from the subject's deck): where an svg is filled with one
  var chapters = null;
  function chapterSet() {
    if (chapters) return chapters;
    var col = window.BioBoard && window.BioBoard.colours;
    if (!col) return null;
    chapters = {};
    for (var k in col) if (typeof col[k] === 'string') chapters[key(col[k])] = keyTone(col[k]);
    return chapters;
  }
  function toneSvg(el) {
    var set = chapterSet();
    if (!set || !root.classList.contains('paper') || el.closest('.tch')) return;
    ['fill', 'stroke'].forEach(function (a) {
      var v = el.getAttribute(a);
      if (v && v[0] === '#' && set[key(v)]) el.setAttribute(a, set[key(v)]);
    });
  }
  function sweep(node) {
    if (node.nodeType !== 1) return;
    if (node.hasAttribute('style') && !(node instanceof SVGElement)) tone(node);
    var all = node.querySelectorAll('[style]');
    for (var i = 0; i < all.length; i++) if (!(all[i] instanceof SVGElement)) tone(all[i]);
    if (node instanceof SVGElement && node.hasAttribute('fill')) toneSvg(node);
    var shapes = node.querySelectorAll('svg [fill], svg [stroke]');
    for (var j = 0; j < shapes.length; j++) toneSvg(shapes[j]);
  }
  var quick = /#|rgb|white|black/i;
  new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === 'attributes') {
        var t = m.target;
        if (t.nodeType !== 1) continue;
        if (t instanceof SVGElement) { if (m.attributeName !== 'style') toneSvg(t); }
        else if (quick.test(t.getAttribute('style') || '')) tone(t);
      } else for (var j = 0; j < m.addedNodes.length; j++) sweep(m.addedNodes[j]);
    }
  }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'fill', 'stroke'] });
  // Compare it (English, body.eng-papertop) is already Compare it's paper: none of this there, so it stays exactly as
  // it was made. English adds and takes away that class as you move between its pages.
  function compareIt() {
    var cp = document.body.classList.contains('eng-papertop');
    if (root.classList.contains('paper') === !cp) return;
    root.classList.toggle('paper', !cp);
    if (!cp) sweep(document.body);
  }
  function start() {
    compareIt();
    new MutationObserver(compareIt).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    sweep(document.body);
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
