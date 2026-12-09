// Keeps what a part leans on in sight while the walkthrough spotlights the part (the user's list "for ALL
// questions": "keep relevant diagrams visible: highlight referenced figures/tables instead of blacking them out" and
// "reduce wasted space: use the dark areas for diagrams"). A desk hands over the part's refs, built from the paper by
// tools/cs/figures.py: [{label, kind: 'figure'|'code'|'picture', img: the page, box: [left, top, width, height] in %
// of the page, ar: width over height}].
//   DeskRefs.show(refs, pageImg, host, ver)   pageImg: the page now on the paper; host: the element the paper's boxes
//                                        are placed in (the part boxes' parent); ver: the desk's ?v= for its pages
//                                        (the copies then come from the same, cached, file)
//   DeskRefs.hide()
// Every frame, for each ref:
//   - on the page now showing, and on screen clear of the card: a copy of it sits over it, above the dark veils, so
//     it is lit where it is printed (with a soft outline that says "this one");
//   - otherwise (another page, or off screen): a copy goes in the biggest dark space beside the spotlight that the
//     card doesn't use, as large as fits (up to its print size times two), with its name over it;
//   - no room for it there (a phone): the card gets one row, "Figures 4 and 5 from the paper", that opens to show
//     them.
// The copies don't take clicks, and hide while the camera moves.
(function () {
  'use strict';
  var state = null, Z = 2147482400;

  function style() {
    if (document.getElementById('desk-refs-css')) return;
    var s = document.createElement('style');
    s.id = 'desk-refs-css';
    s.textContent = [
      '.dr-layer{position:fixed;inset:0;z-index:' + Z + ';pointer-events:none}',
      '.dr-slot{position:absolute;pointer-events:none}',
      '.dr-copy{position:fixed;box-sizing:border-box;background-color:#fff;background-repeat:no-repeat;transition:opacity .18s ease}',
      '.dr-copy.is-lit{outline:3px solid rgba(255,214,64,.95);outline-offset:2px;border-radius:2px;box-shadow:0 0 0 7px rgba(255,214,64,.18)}',
      '.dr-copy.is-panel{border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.25)}',
      '.dr-copy[hidden]{display:none}',
      '.dr-name{position:absolute;left:0;bottom:100%;margin-bottom:6px;padding:3px 9px;border-radius:999px;background:#FFD640;color:#2a2205;font:700 13px/1.25 Outfit,system-ui,sans-serif;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.3)}',
      '.dr-copy.is-lit .dr-name{display:none}',
      '.dr-copy.is-lit.is-unnamed .dr-name{display:block}',
      '.dr-card{margin:6px 0 10px}',
      '.dr-card details{border-radius:10px;background:rgba(255,214,64,.14);border:1px solid rgba(255,214,64,.5)}',
      '.dr-card summary{cursor:pointer;padding:7px 12px;font:700 15px/1.3 Outfit,system-ui,sans-serif;list-style:none}',
      '.dr-card summary::-webkit-details-marker{display:none}',
      '.dr-card summary::before{content:"\\25B8";display:inline-block;margin-right:8px;transition:transform .15s ease}',
      '.dr-card details[open] summary::before{transform:rotate(90deg)}',
      '.dr-card .dr-thumbs{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start;padding:0 10px 10px}',
      '.dr-card .dr-thumb{flex:1 1 0;min-width:28%;background-color:#fff;background-repeat:no-repeat;border-radius:4px}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // A background that shows just the box of the page: the page drawn at 100/width of the element's size, shifted.
  function crop(node, ref) {
    var b = ref.box, w = b[2], h = b[3];
    node.style.backgroundImage = 'url("' + ref.img + (state && state.ver ? '?v=' + state.ver : '') + '")';
    node.style.backgroundSize = (100 / w * 100) + '% ' + (100 / h * 100) + '%';
    node.style.backgroundPosition = (w >= 100 ? 0 : b[0] / (100 - w) * 100) + '% ' + (h >= 100 ? 0 : b[1] / (100 - h) * 100) + '%';
  }

  function hit(a, b, pad) {
    pad = pad || 0;
    return a && b && a.width && b.width && a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
  }
  function rect(l, t, r, b) { return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }; }

  // The dark spaces round the spotlight, with the card and the copies already placed cut out of them.
  function spaces(eye, avoid) {
    var W = window.innerWidth, H = window.innerHeight, m = 14;
    var out = [rect(m, m, W - m, eye.top - m), rect(m, eye.bottom + m, W - m, H - m), rect(m, m, eye.left - m, H - m), rect(eye.right + m, m, W - m, H - m)];
    avoid.forEach(function (g) {
      var next = [];
      out.forEach(function (s) {
        if (s.width <= 0 || s.height <= 0) return;
        if (!hit(s, g, m)) { next.push(s); return; }
        next.push(rect(s.left, s.top, Math.min(s.right, g.left - m), s.bottom));
        next.push(rect(Math.max(s.left, g.right + m), s.top, s.right, s.bottom));
        next.push(rect(s.left, s.top, s.right, Math.min(s.bottom, g.top - m)));
        next.push(rect(s.left, Math.max(s.top, g.bottom + m), s.right, s.bottom));
      });
      out = next;
    });
    return out.filter(function (s) { return s.width > 0 && s.height > 0; });
  }

  // The largest copy of the ref that fits a space (room above it for its name), no bigger than twice its print.
  function fit(ref, s, most) {
    var top = 26, w = Math.min(s.width, most.w), h = Math.min(s.height - top, most.h);
    if (w <= 0 || h <= 0) return null;
    if (w / h > ref.ar) w = h * ref.ar; else h = w / ref.ar;
    return { w: w, h: h, left: s.left + (s.width - w) / 2, top: s.top + top + (s.height - top - h) / 2 };
  }

  // "Figure 3", "Figures 4 and 5", "Figure 7 and the code"
  function names(refs) {
    var figs = refs.filter(function (r) { return /^Figure \d+$/.test(r.label); }).map(function (r) { return r.label.slice(7); });
    var rest = refs.filter(function (r) { return !/^Figure \d+$/.test(r.label); }).map(function (r) { return r.label.toLowerCase(); });
    var list = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
    var all = (figs.length ? [(figs.length > 1 ? 'Figures ' : 'Figure ') + list(figs)] : []).concat(rest);
    var out = list(all);
    return out.charAt(0).toUpperCase() + out.slice(1);
  }
  function cardRow(refs) {
    var guide = document.querySelector('.hf-guide'), top = guide && guide.querySelector('.hf-guide__top');
    var have = guide && guide.querySelector('.dr-card');
    var want = refs.map(function (r) { return r.label; }).join('|');
    if (!refs.length) { if (have) have.remove(); return; }
    if (!top || (have && have.getAttribute('data-dr') === want)) return;
    var open = Boolean(have && have.querySelector('details[open]'));
    if (have) have.remove();
    var box = document.createElement('div'), d = document.createElement('details'), sm = document.createElement('summary'), row = document.createElement('div');
    box.className = 'dr-card';
    box.setAttribute('data-dr', want);
    sm.textContent = names(refs) + ' from the paper';
    row.className = 'dr-thumbs';
    refs.forEach(function (r) {
      var t = document.createElement('div');
      t.className = 'dr-thumb';
      t.style.aspectRatio = String(r.ar);
      t.style.flexGrow = String(r.ar);
      t.title = r.label;
      crop(t, r);
      row.appendChild(t);
    });
    d.open = open;
    d.appendChild(sm);
    d.appendChild(row);
    box.appendChild(d);
    top.parentNode.insertBefore(box, top.nextSibling);
  }

  function frame() {
    if (!state || !state.layer || !state.layer.isConnected) return;
    var moving = document.body.classList.contains('hf-camera-moving');
    var eyeEl = document.querySelector('.hf-eye-frame'), guideEl = document.querySelector('.hf-guide');
    var eye = eyeEl && eyeEl.getBoundingClientRect(), guide = guideEl && guideEl.getBoundingClientRect();
    var page = state.page && state.page.getBoundingClientRect();
    var W = window.innerWidth, H = window.innerHeight;
    var placed = guide && guide.width ? [guide] : [], inCard = [];
    state.items.forEach(function (it) {
      var r = it.slot && it.slot.getBoundingClientRect(), at = null;
      // lit in place: on screen, readable, clear of the card
      if (r && r.width > 40 && r.left >= -2 && r.top >= -2 && r.right <= W + 2 && r.bottom <= H + 2 && !hit(r, guide, 4)) {
        at = { left: r.left, top: r.top, w: r.width, h: r.height, lit: true };
        placed.push(r);
      } else if (eye && eye.width) {
        // twice its print at most, and never wider than 560px or taller than 62% of the screen
        var print = page && page.width ? page.width * it.ref.box[2] / 100 : 400;
        var most = { w: Math.min(560, print * 2), h: Math.min(H * 0.62, print * 2 / it.ref.ar) };
        var best = null;
        spaces(eye, placed).forEach(function (s) {
          var f = fit(it.ref, s, most);
          if (f && (!best || f.w * f.h > best.w * best.h)) best = f;
        });
        if (best && best.h >= 80 && best.w >= 120) {
          at = best;
          placed.push(rect(best.left, best.top - 26, best.left + best.w, best.top + best.h));
        }
      }
      if (!at) inCard.push(it.ref);
      var n = it.copy, key = at ? [at.lit ? 1 : 0, at.left, at.top, at.w, at.h].map(function (v) { return Math.round(v * 2) / 2; }).join(',') : '';
      n.hidden = !at || moving;
      if (!at || n._at === key) return;
      n._at = key;
      n.classList.toggle('is-lit', Boolean(at.lit));
      n.classList.toggle('is-panel', !at.lit);
      n.style.cssText += ';left:' + at.left + 'px;top:' + at.top + 'px;width:' + at.w + 'px;height:' + at.h + 'px';
    });
    if (!moving) cardRow(inCard);
    state.raf = (window.requestAnimationFrame || setTimeout)(frame, 16);
  }

  function hide() {
    if (state && state.raf && window.cancelAnimationFrame) window.cancelAnimationFrame(state.raf);
    state = null;
    document.querySelectorAll('.dr-layer, .dr-slot, .dr-card').forEach(function (n) { n.remove(); });
  }

  function show(refs, pageImg, host, ver) {
    hide();
    if (!refs || !refs.length) return;
    style();
    state = { ver: ver };
    var layer = document.createElement('div'), page = document.querySelector('.geography-page-image');
    layer.className = 'dr-layer';
    layer.setAttribute('aria-hidden', 'true');
    var same = function (r) { return pageImg && String(pageImg).split('?')[0] === String(r.img).split('?')[0]; };
    var items = refs.map(function (r) {
      var copy = document.createElement('div'), name = document.createElement('span'), slot = null;
      copy.className = 'dr-copy' + (r.kind === 'figure' ? '' : ' is-unnamed');
      copy.hidden = true;
      name.className = 'dr-name';
      name.textContent = r.label;
      copy.appendChild(name);
      crop(copy, r);
      layer.appendChild(copy);
      if (same(r) && host) {
        slot = document.createElement('div');
        slot.className = 'dr-slot';
        slot.style.left = r.box[0] + '%';
        slot.style.top = r.box[1] + '%';
        slot.style.width = r.box[2] + '%';
        slot.style.height = r.box[3] + '%';
        host.appendChild(slot);
      }
      return { ref: r, copy: copy, slot: slot };
    });
    document.body.appendChild(layer);
    state = { layer: layer, items: items, page: page, ver: ver };
    frame();
  }

  window.DeskRefs = { show: show, hide: hide };
})();
