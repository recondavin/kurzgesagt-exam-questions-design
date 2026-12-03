// The paper look for colours a page sets in its own style attributes (paper/paper.css does the stylesheets): a
// chapter's colour (--c), a bar's or a swatch's background. Only on <html class="paper">. The same mapping as
// tools/paper/build_paper.py: dark blue-greys become the paper's tones, yellow the ink, bright colours the same hue
// deep and muted; a colour token also gets a pale wash of its hue (--c-wash) for where it sits behind dark text.
// Drawings (svg), canvases and the examiner keep their colours, except the chapters' colours where a game draws them
// (the trivia board's squares and wedges match its key). A chapter's colour that was yellow becomes a mustard of
// it rather than the ink, so it stays a colour among the others.
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('paper')) return;
  var PAPER = '#F7F2E4', CARD = '#FFFDF8', PAPER2 = '#ECE5D1', PAPER3 = '#E3DAC2', RULE = '#D6CDB5', EDGE = '#C8BFA8';
  var INK = '#13233A', INK2 = '#515D6E', INK3 = '#6B7480', PEN = '#BF1A2C';
  var COLOR = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b/g;
  var made = {};   // colours this file wrote, so a style written again isn't toned twice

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
  function alpha(hex, a) {
    if (a >= 1) return hex;
    var v = rgb(hex);
    return 'rgba(' + v[0] + ', ' + v[1] + ', ' + v[2] + ', ' + (+a.toFixed(2)) + ')';
  }
  function kind(c) {
    var x = hls(c), h = x[0], l = x[1], ch = x[4];
    if (h >= 42 && h <= 58 && ch > .5 && l > .45) return 'yellow';
    if (l < .34 && (ch < .06 || (h >= 185 && h <= 240) || l < .06)) return 'dark';
    if (l < .3) return 'tint';
    if (ch < .2 && l >= .45) return 'pale';
    if (ch >= .2) return 'bright';
    return 'other';
  }
  function surface(c) {
    var l = hls(c)[1];
    return l < .1 ? PAPER : l < .16 ? CARD : l < .22 ? PAPER2 : l < .3 ? PAPER3 : RULE;
  }
  function deep(c, text) {
    var x = hls(c), t = text ? fromHls(x[0], .3, Math.min(x[2], .6)) : fromHls(x[0], Math.min(.42, Math.max(.24, .2 + x[1] * .3)), Math.min(x[2], .6));
    return alpha(t, x[3]);
  }
  function inkFor(c) {
    var l = hls(c)[1];
    return l >= .93 ? INK : l >= .85 ? '#2E3A4A' : l >= .8 ? '#3E4A5A' : l >= .66 ? INK2 : INK3;
  }
  // one colour, by what it paints
  function map(c, role, darkText) {
    var k = kind(c), x = hls(c);
    if (role === 'token') return k === 'dark' ? surface(c) : k === 'tint' ? fromHls(x[0], .92, Math.min(x[2], .6)) : k === 'yellow' ? deep(c) : k === 'pale' ? (x[3] < 1 ? c : inkFor(c)) : k === 'bright' ? deep(c) : c;
    if (role === 'wash') return k === 'pale' || k === 'dark' ? PAPER2 : fromHls(x[0], .84, Math.min(x[2], .55));
    if (role === 'text') return k === 'yellow' ? PEN : k === 'pale' ? inkFor(c) : k === 'bright' ? deep(c, true) : c;
    if (role === 'fill') {
      if (k === 'dark') return alpha(surface(c), Math.max(x[3], .6));
      if (k === 'tint') return alpha(fromHls(x[0], .92, Math.min(x[2], .6)), x[3]);
      // yellow under dark text is the highlighter (a marks bar, a key word); otherwise the ink, like a yellow button
      if (k === 'yellow') return darkText || x[1] >= .64 ? c : INK;
      if (k === 'bright') return x[1] > .72 && x[3] >= 1 ? fromHls(x[0], .9, Math.min(x[2], .55)) : deep(c);
      return c;
    }
    // edges: borders, outlines, shadows
    if (k === 'dark') return x[3] < 1 ? 'rgba(19, 35, 58, ' + Math.min(x[3] * .5, .2).toFixed(2) + ')' : RULE;
    if (k === 'tint') return fromHls(x[0], .72, Math.min(x[2], .45));
    if (k === 'yellow') return INK;
    if (k === 'bright') return deep(c);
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
  function darkBehind(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var bg = getComputedStyle(n).backgroundColor, v = rgb(bg);
      if (v[3] > .5) return hls(bg)[1] < .5;
    }
    return false;
  }
  function role(p) {
    if (p.indexOf('--') === 0) return 'token';
    if (p === 'color' || p === '-webkit-text-fill-color') return 'text';
    if (p.indexOf('background') === 0) return 'fill';
    if (/border|outline|shadow|caret|decoration|accent/.test(p)) return 'edge';
    return null;
  }
  function tone(el) {
    if (el.closest('svg, canvas, .tch, .hf-guide, [data-paper-keep]')) return;
    var st = el.style, todo = [];
    for (var i = 0; i < st.length; i++) {
      var p = st[i], r = role(p), v = st.getPropertyValue(p);
      if (!r || !v || !COLOR.test(v)) { COLOR.lastIndex = 0; continue; }
      COLOR.lastIndex = 0;
      if (r === 'text' && darkBehind(el)) continue;
      var nv = mapValue(v, r, r === 'fill' && hls(getComputedStyle(el).color)[1] < .5);
      if (nv === v) continue;
      todo.push([p, nv, st.getPropertyPriority(p)]);
      if (r === 'token' && !/-wash$/.test(p) && !/paper|bg|card|surface/.test(p)) todo.push([p + '-wash', mapValue(v, 'wash'), '']);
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
    for (var k in col) if (typeof col[k] === 'string') chapters[key(col[k])] = map(col[k], 'token');
    return chapters;
  }
  function toneSvg(el) {
    var set = chapterSet();
    if (!set || el.closest('.tch')) return;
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
  if (document.body) sweep(document.body);
  else document.addEventListener('DOMContentLoaded', function () { sweep(document.body); });
})();
