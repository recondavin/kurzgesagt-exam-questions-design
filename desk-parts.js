// Pick a part on the paper (the user: "every time i go out of the question i always have to go straight back to
// square 1 ... i should be able to pick by each question", "when i hover over a box i should [see it] highlighted so
// i know which one im about to click on"). Out of the walkthrough, each part printed on the page showing lights up
// under the pointer with its name, and a click (or Enter) opens the walkthrough at that part. A question over more
// than one page gets page arrows. Coming out of the walkthrough leaves the paper on the page of the part you were on,
// that part marked, and the Focus button carries on there, as does a "Carry on at (b)(ii)" button at the foot of the
// screen (the Focus button sits small at the top of the paper, under the subject bar on a laptop).
// The areas you pick are this file's own, not the walkthrough's part boxes: a part that leans on something printed
// above it (Biology 2nd sample Q3 (c)(iv) and the table at the top of its page) has a box over the parts before it,
// so where one part's box holds another's, the picking area keeps only the paper that is the bigger part's alone.
//   DeskParts.attach({ shell, parts: [{img, box}], labels: ['(a)(i)', ...], first: img, ver, start: id of step 0,
//                      step: function (k) { return the step id of part k } })
//   DeskParts.rest(k)      after the walkthrough: back to part k's page, k marked, carrying on at k
//   DeskParts.detach()
(function () {
  'use strict';
  var st = null;

  function style() {
    if (document.getElementById('desk-parts-css')) return;
    var s = document.createElement('style');
    s.id = 'desk-parts-css';
    // The paper is drawn at about half size, so sizes on it are twice what they look.
    var on = 'body:not(.hf-active):not(.hf-camera-moving) .dp-pick';
    s.textContent = [
      '.dp-pick{position:absolute;display:none;z-index:47;box-sizing:border-box;border:5px solid transparent;border-radius:10px;cursor:zoom-in;transition:border-color .15s ease,background-color .15s ease}',
      on + '.dp-here{display:block}',
      // the one under the pointer: a blue frame, the part filled yellow, and its name on a tab
      '.dp-pick:hover,.dp-pick:focus-visible{border:5px solid #2E6BD6;background:rgba(255,214,64,.28);outline:0}',
      '.dp-pick::before{content:attr(data-dp-label);position:absolute;left:-5px;bottom:100%;margin-bottom:6px;padding:5px 16px;border-radius:999px;background:#2E6BD6;color:#fff;font:700 28px/1.25 Outfit,system-ui,sans-serif;white-space:nowrap;opacity:0;transform:translateY(5px);transition:opacity .15s ease,transform .15s ease;pointer-events:none;z-index:2}',
      // a part at the top of the screen, under the bars: its tab goes inside, at the top right
      '.dp-pick.dp-flip::before{left:auto;right:8px;bottom:auto;top:8px;margin:0}',
      '.dp-pick:hover::before,.dp-pick:focus-visible::before{opacity:1;transform:none}',
      // the part you were on: a dashed ring, no fill, "You were here", until the pointer is on it
      '.dp-pick.dp-last:not(:hover):not(:focus-visible){border:5px dashed rgba(46,107,214,.7)}',
      '.dp-pick.dp-last::before{opacity:1;transform:none;background:#1E4C9E}',
      '.dp-pick.dp-last:not(:hover):not(:focus-visible)::before{content:"You were here"}',
      // a touch screen has no hover: every part shows a faint outline, so you can see what to tap
      '@media (hover:none){.dp-pick:not(.dp-last){border:4px dashed rgba(46,107,214,.38)}}',
      // the question's own box steps aside on a page that isn't its first
      'body:not(.hf-active) .geography-page-shell .geography-focus-target.dp-away{pointer-events:none}',
      // at the foot of the screen: page arrows for a question over more than one page, and Carry on at the part you left
      '.dp-pager{position:fixed;z-index:65;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:5px;border-radius:999px;background:#fff;box-shadow:0 6px 20px rgba(20,40,80,.28);font:700 16px/1 Outfit,system-ui,sans-serif;color:#1E4C9E;white-space:nowrap}',
      '.dp-pager[hidden],.dp-pager [hidden]{display:none!important}',
      // the desk page puts Verdana on every button and span; the bar reads in the desk bar's type
      '.dp-pager,.dp-pager *{font-family:Outfit,system-ui,sans-serif!important}',
      '.dp-pages{display:flex;align-items:center;gap:8px}',
      '.dp-pager__n{padding:0 4px}',
      '.dp-pages button{width:44px;height:44px;border:0;border-radius:50%;background:#E3ECFB;color:#1E4C9E;font:800 24px/1 Outfit,system-ui,sans-serif;cursor:pointer}',
      '.dp-pages button:disabled{opacity:.35;cursor:default}',
      '.dp-pages button:not(:disabled):hover{background:#CDDCF7}',
      '.dp-pager .dp-carry{height:44px;padding:0 20px;border:0;border-radius:999px;background:#2E6BD6;color:#fff;font:700 17px/1 Outfit,system-ui,sans-serif;cursor:pointer}',
      '.dp-pager .dp-carry:hover{background:#2459B5}',
      // a phone: above the subject bar at the foot, and narrow enough for the screen
      '@media (max-width:699px){.dp-pager{bottom:calc(78px + env(safe-area-inset-bottom));gap:4px;padding:4px;max-width:calc(100vw - 16px)}' +
        '.dp-pages{gap:2px}.dp-pages button{width:40px;height:40px}.dp-pager__n{font-size:14px;padding:0 2px}.dp-pager .dp-carry{height:40px;padding:0 14px;font-size:15px}}',
      // over the desk bar (z 60), under everything that opens over the desk; gone while a question's done card shows
      'body.hf-active .dp-pager,body.hf-camera-moving .dp-pager,body:has(.mx-donecard) .dp-pager{display:none}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function img() { return document.querySelector('.geography-page-image'); }
  function key(src) { return String(src || '').split('?')[0]; }

  // Each part's picking area on its page, in page %. A Biology part names the print it lights up (holes): its area
  // starts as the print that is its own, leaving out any another part on the page lights up too (a diagram or table
  // they share); any other part starts as its box. Then where two areas overlap: one held at the top or foot of a
  // bigger one is taken off the bigger one (Biology 2025 Q17 (a)(i) holds (ii), (iii) and (iv) at its foot), and two
  // that run into each other meet halfway, so no line of print is cut. What still overlaps is settled by order: the
  // smaller area lies on top.
  function inside(h, g) { return h[0] >= g[0] - 0.6 && h[1] >= g[1] - 0.6 && h[0] + h[2] <= g[0] + g[2] + 0.6 && h[1] + h[3] <= g[1] + g[3] + 0.6; }
  function areas(parts) {
    var near = parts.map(function (p, k) {
      return parts.map(function (q, j) {
        var across = Math.min(p.box[0] + p.box[2], q.box[0] + q.box[2]) - Math.max(p.box[0], q.box[0]);
        return j !== k && key(q.img) === key(p.img) && across >= Math.min(p.box[2], q.box[2]) / 2 ? j : -1;
      }).filter(function (j) { return j >= 0; });
    });
    var a = parts.map(function (p, k) {
      var top = p.box[1], bot = p.box[1] + p.box[3];
      var own = (p.holes || []).filter(function (h) {
        return !near[k].some(function (j) { return (parts[j].holes || []).some(function (g) { return inside(h, g); }); });
      });
      if (own.length) {
        var t = Math.max(top, Math.min.apply(null, own.map(function (h) { return h[1]; })));
        var b = Math.min(bot, Math.max.apply(null, own.map(function (h) { return h[1] + h[3]; })));
        if (b - t >= 1.5) return [t, b];
      }
      return [top, bot];
    });
    var start = a.map(function (r) { return r.slice(); });
    for (var turn = 0, cut = true; cut && turn < parts.length + 1; turn++) {
      cut = false;
      a.forEach(function (r, k) {
        near[k].forEach(function (j) {
          var q = a[j];
          if (j < k || Math.min(r[1], q[1]) - Math.max(r[0], q[0]) <= 0.01) return;
          var big = r[1] - r[0] >= q[1] - q[0] ? r : q, small = big === r ? q : r;
          if (small[0] >= big[0] - 0.6 && small[1] <= big[1] + 0.6) {
            // one inside the other: off the top or foot of the bigger
            if (small[0] - big[0] < 2 && big[1] - small[1] > 1.5) { big[0] = small[1]; cut = true; }
            else if (big[1] - small[1] < 2 && small[0] - big[0] > 1.5) { big[1] = small[0]; cut = true; }
          } else {
            // running into each other: they meet halfway
            var up = r[0] <= q[0] ? r : q, down = up === r ? q : r, mid = (down[0] + up[1]) / 2;
            up[1] = mid; down[0] = mid; cut = true;
          }
        });
      });
    }
    return parts.map(function (p, k) {
      var r = a[k][1] - a[k][0] >= 1.2 ? a[k] : start[k];
      return [p.box[0], r[0], p.box[2], r[1] - r[0]];
    });
  }

  // Show one page of the question; only the parts printed on it can be picked.
  function view(i) {
    if (!st) return;
    st.at = Math.max(0, Math.min(st.pages.length - 1, i));
    var src = st.pages[st.at], im = img();
    if (im && key(im.getAttribute('src')) !== src) im.src = src + (st.ver ? '?v=' + st.ver : '');
    st.picks.forEach(function (b, k) {
      var here = key(st.parts[k].img) === src;
      b.classList.toggle('dp-here', here);
      b.tabIndex = here ? 0 : -1;
      if (here && b.classList.contains('dp-last')) flip(b);
    });
    var main = document.querySelector('.geography-focus-target:not(.geography-focus-target--3b)');
    if (main) main.classList.toggle('dp-away', src !== key(st.first));
    if (st.pages.length > 1) {
      st.pager.querySelector('[data-dp-go="-1"]').disabled = st.at === 0;
      st.pager.querySelector('[data-dp-go="1"]').disabled = st.at === st.pages.length - 1;
      st.pager.querySelector('.dp-pager__n').textContent = 'Page ' + (st.at + 1) + ' of ' + st.pages.length;
    }
  }

  // A part whose top is under the bars at the top of the screen gets its name tab inside.
  function flip(b) { b.classList.toggle('dp-flip', b.getBoundingClientRect().top < 110); }

  // The Focus button on the paper and Carry on in the bar start the walkthrough at part k (k null: from the start).
  function startButton(k) {
    if (!st) return;
    var b = document.querySelector('.geography-focus-start'), c = st.pager.querySelector('.dp-carry');
    if (k == null) {
      if (b) { b.setAttribute('data-hf-start', st.start); b.textContent = st.startText; b.removeAttribute('aria-label'); }
      c.hidden = true;
    } else {
      if (b) { b.setAttribute('data-hf-start', st.step(k)); b.textContent = 'Carry on at ' + st.labels[k]; b.setAttribute('aria-label', 'Carry on at part ' + st.labels[k]); }
      c.setAttribute('data-hf-start', st.step(k));
      c.textContent = 'Carry on at ' + st.labels[k] + ' ▸';
      c.setAttribute('aria-label', 'Carry on at part ' + st.labels[k] + ': start the walkthrough there');
      c.hidden = false;
    }
    st.pager.hidden = c.hidden && st.pages.length < 2;
  }

  function detach() {
    if (st) {
      st.pager.remove();
      st.picks.forEach(function (b) { b.remove(); });
    }
    var main = document.querySelector('.geography-focus-target.dp-away');
    if (main) main.classList.remove('dp-away');
    st = null;
  }

  function attach(o) {
    detach();
    style();
    var parts = (o.parts || []).filter(function (p) { return p && p.img && p.box; }), pages = [];
    if (parts.length !== (o.parts || []).length) parts = [];
    [o.first].concat(parts.map(function (p) { return p.img; })).forEach(function (src) { if (src && pages.indexOf(key(src)) < 0) pages.push(key(src)); });
    var btn = document.querySelector('.geography-focus-start'), size = areas(parts);
    var order = parts.map(function (p, k) { return k; }).sort(function (a, b) { return size[b][2] * size[b][3] - size[a][2] * size[a][3]; });
    var picks = parts.map(function (p, k) {
      var b = document.createElement('div'), a = size[k];
      b.className = 'dp-pick';
      b.setAttribute('role', 'button');
      b.setAttribute('data-dp-k', String(k));
      b.setAttribute('data-dp-label', 'Part ' + o.labels[k]);
      b.setAttribute('aria-label', 'Part ' + o.labels[k] + ': start the walkthrough here');
      b.style.cssText = 'left:' + a[0] + '%;top:' + a[1] + '%;width:' + a[2] + '%;height:' + a[3] + '%;z-index:' + (47 + order.indexOf(k));
      o.shell.appendChild(b);
      return b;
    });
    st = { parts: parts, labels: o.labels, first: o.first, ver: o.ver, picks: picks, pages: pages, at: 0, start: o.start, step: o.step,
      startText: btn ? btn.textContent : '' };
    var pg = document.createElement('div');
    pg.className = 'dp-pager';
    pg.innerHTML = '<span class="dp-pages"' + (pages.length > 1 ? '' : ' hidden') + '><button type="button" data-dp-go="-1" aria-label="Previous page">‹</button>' +
      '<span class="dp-pager__n"></span><button type="button" data-dp-go="1" aria-label="Next page">›</button></span><button type="button" class="dp-carry" hidden></button>';
    pg.hidden = pages.length < 2;
    document.body.appendChild(pg);
    st.pager = pg;
    view(0);
  }

  function rest(k) {
    if (!st) return;
    var p = k != null && st.parts[k];
    st.picks.forEach(function (b, j) { b.classList.toggle('dp-last', Boolean(p) && j === k); });
    view(p ? st.pages.indexOf(key(p.img)) : 0);
    startButton(p ? k : null);
    if (p) setTimeout(function () { if (st && st.picks[k] && st.picks[k].isConnected) flip(st.picks[k]); }, 1400);
  }

  function pick(b) {
    var k = Number(b.getAttribute('data-dp-k'));
    if (st && window.ExamHyperFocus) window.ExamHyperFocus.start(st.step(k));
  }

  document.addEventListener('pointerover', function (e) {
    var b = st && e.target.closest && e.target.closest('.dp-pick');
    if (b) flip(b);
  });
  document.addEventListener('focusin', function (e) {
    var b = st && e.target.closest && e.target.closest('.dp-pick');
    if (b) flip(b);
  });
  document.addEventListener('click', function (e) {
    if (!st || !e.target.closest) return;
    var go = e.target.closest('[data-dp-go]'), b = e.target.closest('.dp-pick');
    if (go) { e.preventDefault(); view(st.at + Number(go.getAttribute('data-dp-go'))); }
    if (b && !document.body.classList.contains('hf-active')) { e.preventDefault(); pick(b); }
  });
  document.addEventListener('keydown', function (e) {
    var b = st && e.target.closest && e.target.closest('.dp-pick');
    if (b && (e.key === 'Enter' || e.key === ' ') && !document.body.classList.contains('hf-active')) { e.preventDefault(); pick(b); }
  });

  window.DeskParts = { attach: attach, rest: rest, detach: detach };
})();
