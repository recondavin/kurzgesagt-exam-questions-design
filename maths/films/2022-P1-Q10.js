// 2022 Paper 1 Q10, the hurling ball, on the Maths desk: "How to do it" for parts (a)(i)-(iv) and (b) as animated
// screens (maths/maths-film.js), beside the real paper with the part lit up. Part (c), the discount and the VAT, is
// percentages and keeps the desk's ordinary steps.
// Each screen: voice (the teacher, as it opens; a screen that asks stops there) and voice2 (after you answer, with
// "That's it" or "Not quite" first). mark: what the part is worth at that moment of the working, from the 2022 marking
// scheme (Q10: (a)(i) and (a)(ii) 5B, (a)(iii) 10D, (a)(iv) 10C, (b) 10D), filling the marks bar under the film.
// Every graph is live once its curve is drawn: drag along it, pull the 3.2 m line, or Graph it (your own formula).
// Maths checked: h(0) = 1.2, h(2.4) = 1.68, h = 3.2 at t = 1/2 and 2, dh/dt = -4t + 5 = 0 at t = 1.25 (h = 4.325);
// (b): k(t) = -(t - 2)^2 + 5 = -t^2 + 4t + 1 through (0, 1), (2, 5), (4, 1), landing at t = 2 + sqrt5 = 4.24.
(function () {
  var h = function (t) { return -2 * t * t + 5 * t + 1.2; };
  var k = function (t) { return -t * t + 4 * t + 1; };
  var A = { x: [0, 3], y: [0, 5], ticks: { x: 1, y: 1 }, xlab: 't (s)', ylab: 'h (m)' };
  var B = { x: [0, 5], y: [0, 6], ticks: { x: 1, y: 1 }, xlab: 't (s)', ylab: 'k(t) (m)' };
  var GOLD = '#F6D08B';
  var gold = function (s) { return '\\textcolor{' + GOLD + '}{' + s + '}'; };
  var slopeRead = function (t, y, m, fx) { return 'slope  dh/dt = ' + fx(m) + ' m/s'; };
  // Once a screen's curve is drawn the student can drag along it (maths-film.js probe), or pull the 3.2 m line.
  var readH = function (t, y, m, fx) { return 't = ' + fx(t) + ' s    h = ' + fx(y) + ' m'; };
  var readHM = function (t, y, m, fx) { return 't = ' + fx(t) + ' s    slope = ' + fx(m) + ' m/s'; };
  var readK = function (t, y, m, fx) { return 't = ' + fx(t) + ' s    height = ' + fx(y) + ' m'; };
  var probeH = function (at, slope) { return { k: 'probe', at: at, f: h, from: 0, to: 2.4, slope: !!slope, read: slope ? readHM : readH }; };
  var level = function (at) {
    return { f: h, from: 0, to: 2.4, at: at, min: 0, max: 5, snap: [3.2], name: 'h',
      read: function (y, xs, fx) { return 'h = ' + fx(y) + ' m  →  ' + (xs.length ? xs.map(function (x) { return 't = ' + fx(x) + ' s'; }).join('  or  ') : y > 3 ? 'it never gets that high' : 'it never gets that low: hit at 1.2 m, caught at 1.68 m'); } };
  };
  var LAND = 2 + Math.sqrt(5);
  var films = window.MathsFilms = window.MathsFilms || {};
  films['2022-P1-Q10'] = { parts: {

    // (a)(i), 5 marks (5B: 2 for t = 0 put in; the answer alone gets all 5).
    0: [
      { title: 'The formula', q: 'What is it describing?', graph: A, dur: 9,
        acts: [
          { k: 'tex', at: 0, s: 'h=-2t^2+5t+1.2' },
          { k: 'cap', at: 0, s: '$t$: seconds since Keith hit it. $h$: height in metres.' },
          { k: 'ride', at: 1.2, dur: 5, f: h, from: 0, to: 2.4, trace: true, ball: true, c: 'cyan',
            read: function (t, y, m, fx) { return 't = ' + fx(t) + ' s     h = ' + fx(y) + ' m'; } },
          { k: 'cap', at: 1.4, s: 'The ball on the left only goes up and down. The curve spreads that out over time.' },
          { k: 'pt', at: 6.3, x: 2.4, y: h(2.4), c: 'cyan', label: 'caught', pos: 'r' },
          { k: 'cap', at: 6.5, s: 'Across: time. Up: height.' },
          probeH(6.3)
        ],
        voice: 'Here is the formula. t is the seconds since Keith hit the ball, and h is its height in metres. The ball on the left only goes up and down. The curve spreads that out over time, until it is caught.' },
      { title: 'The hit', q: 'How high was it at the start?', graph: A, dur: 6,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'cyan', faint: true },
          { k: 'ask', at: 0.6, q: 'At the moment it’s hit, $t$ is…', options: ['$0$', '$1$', '$1.2$'], a: 0,
            right: 'No time has passed yet.', wrong: 'No time has passed yet, so $t=0$.' },
          { k: 'tex', at: 0.7, s: 'h(0)=-2(0)^2+5(0)+1.2' },
          { k: 'cap', at: 0.7, s: 'Put $t=0$ in. Every term with a $t$ is zero.' },
          { k: 'mark', at: 1.2, m: 2, why: '$t=0$ put in' },
          { k: 'pt', at: 2.0, x: 0, y: 1.2, c: 'gold' },
          { k: 'drop', at: 2.1, dur: 0.8, x: 0, y: 1.2, yl: '1.2' },
          { k: 'tex', at: 3.2, s: 'h(0)=' + gold('1.2') + '\\ \\text{m}' },
          { k: 'read', at: 3.2, s: 'h = 1.2 m' },
          { k: 'cap', at: 3.3, s: '1.2 m off the ground when it was hit.' },
          { k: 'mark', at: 3.4, m: 5, why: '$1.2$ m' },
          probeH(3.4)
        ],
        voice: 'At the moment it is hit, what is t?',
        voice2: 'No time has passed, so t is zero. Put zero in: every term with a t is zero, and you are left with one point two metres.' }
    ],

    // (a)(ii), 5 marks (5B: 2 for 2.4 put in).
    1: [
      { title: 'The catch', q: 'How high was it at 2.4 seconds?', graph: A, dur: 9.5,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'cyan', faint: true },
          { k: 'ride', at: 0.3, dur: 2.6, f: h, from: 0, to: 2.4, ball: true, c: 'cyan', read: function (t, y, m, fx) { return 't = ' + fx(t) + ' s'; } },
          { k: 'tex', at: 0, s: 'h(2.4)=-2(2.4)^2+5(2.4)+1.2' },
          { k: 'cap', at: 0, s: 'Put $t=2.4$ in.' },
          { k: 'mark', at: 1.0, m: 2, why: '$2.4$ put in for $t$' },
          { k: 'ask', at: 3.1, q: 'Square first. $2.4^2$ is…', options: ['$4.8$', '$5.76$', '$-5.76$'], a: 1,
            right: '$2.4\\times2.4=5.76$.', wrong: 'It’s $2.4\\times2.4=5.76$: not $2\\times2.4$, and a square is never negative.' },
          { k: 'drop', at: 3.2, dur: 0.8, x: 2.4, y: h(2.4), xl: '2.4', yl: '1.68' },
          { k: 'tex', at: 3.2, s: '=-2(5.76)+12+1.2' },
          { k: 'cap', at: 3.2, s: 'Square first, then times by $-2$.' },
          { k: 'tex', at: 5.4, s: '=-11.52+12+1.2=' + gold('1.68') + '\\ \\text{m}' },
          { k: 'read', at: 5.4, s: 'h = 1.68 m' },
          { k: 'cap', at: 5.6, s: 'Caught at 1.68 m.' },
          { k: 'mark', at: 5.8, m: 5, why: '$1.68$ m' },
          probeH(5.8)
        ],
        voice: 'It was caught after two point four seconds, so put two point four in. Square first. What is two point four squared?',
        voice2: 'Five point seven six. Times minus two is minus eleven point five two. Add twelve, add one point two: one point six eight metres.' }
    ],

    // (a)(iii), 10 marks (10D, four steps: h = 3.2; all on one side; factorise or the formula; solve and pick t = 2).
    2: [
      { title: 'Over halfway', q: 'When was it 3.2 m high?', graph: A, dur: 8,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'cyan', faint: true },
          { k: 'hline', at: 0.4, dur: 1.1, y: 3.2, c: 'violet', label: 'h = 3.2', drag: level(6.4) },
          { k: 'tex', at: 0.4, s: 'h=3.2' },
          { k: 'cap', at: 0.4, s: 'Draw the line at 3.2 m.' },
          { k: 'ride', at: 1.7, dur: 4.2, f: h, from: 0, to: 2.4, ball: true, c: 'cyan', read: function (t, y, m, fx) { return 'h = ' + fx(y) + ' m'; } },
          { k: 'pt', at: 2.575, x: 0.5, y: 3.2, c: 'violet', label: 'going up', pos: 'l' },
          { k: 'cap', at: 2.6, s: 'It crosses once on the way up…' },
          { k: 'pt', at: 5.2, x: 2, y: 3.2, c: 'violet', label: 'coming down', pos: 'r' },
          { k: 'cap', at: 5.2, s: '…and once on the way down.' },
          { k: 'ask', at: 6.2, q: 'Over halfway its height was decreasing. Which time?', options: ['the first', 'the second'], a: 1,
            right: 'Falling is the second crossing.', wrong: 'The first time it was still rising. Falling is the second.' },
          { k: 'pt', at: 6.3, x: 2, y: 3.2, c: 'gold', ring: true },
          { k: 'cap', at: 6.4, s: 'Two crossings, so the algebra gives two answers. Keep the second.' },
          probeH(6.4)
        ],
        voice: 'Over halfway the ball was three point two metres high. Draw that line, and watch the ball. It crosses once on the way up, and once on the way down. Its height was decreasing. Which time is that?',
        voice2: 'The second one. So the algebra will give you two answers, and you keep the second.' },
      { title: 'Find both times', q: 'Set it equal to 3.2 and solve.', graph: A, dur: 10.5,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'cyan', faint: true },
          { k: 'hline', at: 0, dur: 0, y: 3.2, c: 'violet', label: 'h = 3.2', drag: level(9.0) },
          { k: 'pt', at: 0, dur: 0, x: 0.5, y: 3.2, c: 'violet' },
          { k: 'pt', at: 0, dur: 0, x: 2, y: 3.2, c: 'violet' },
          { k: 'tex', at: 0, s: '-2t^2+5t+1.2=3.2' }, { k: 'cap', at: 0, s: 'Height equals 3.2.' },
          { k: 'mark', at: 0.6, m: 3, why: '$h=3.2$ written' },
          { k: 'tex', at: 2.2, s: '-2t^2+5t-2=0' }, { k: 'cap', at: 2.2, s: 'Take 3.2 from both sides.' },
          { k: 'mark', at: 2.6, m: 5, why: 'all on one side, $=0$' },
          { k: 'tex', at: 4.4, s: '2t^2-5t+2=0' }, { k: 'cap', at: 4.4, s: 'Times by $-1$, so the $t^2$ is positive.' },
          { k: 'ask', at: 5.6, q: '$2t^2-5t+2$ factorises to…', options: ['$(2t-1)(t-2)$', '$(2t+1)(t+2)$', '$(2t-2)(t-1)$'], a: 0,
            right: 'Check: $-1\\times-2=+2$, and $-4t-t=-5t$.', wrong: 'It’s $(2t-1)(t-2)$: $-1\\times-2=+2$.' },
          { k: 'tex', at: 5.7, s: '(2t-1)(t-2)=0' }, { k: 'cap', at: 5.7, s: 'Factorise (or use the formula).' },
          { k: 'mark', at: 6.1, m: 8, why: 'factorised' },
          { k: 'tex', at: 7.6, s: 't=0.5\\quad\\text{or}\\quad t=' + gold('2') + '\\ \\text{s}' },
          { k: 'cap', at: 7.6, s: 'Up at 0.5 s, down at 2 s. It was falling: 2 seconds.' },
          { k: 'drop', at: 7.8, dur: 0.8, x: 0.5, y: 3.2, xl: '0.5' },
          { k: 'drop', at: 8.1, dur: 0.8, x: 2, y: 3.2, xl: '2' },
          { k: 'pt', at: 8.9, x: 2, y: 3.2, c: 'gold', ring: true },
          { k: 'read', at: 8.9, s: 't = 2 s' },
          { k: 'mark', at: 9.0, m: 10, why: 'solved, and $t=2$ picked' },
          probeH(9.0)
        ],
        voice: 'Set the height equal to three point two. Take three point two from both sides, then times by minus one so the t squared is positive. Now factorise. Which is it?',
        voice2: 'Two t minus one, times t minus two. So t is a half, or two. A half is on the way up. It was falling, so the answer is two seconds. Say why you picked it: find both and pick neither, and you lose a mark.' }
    ],

    // (a)(iv), 10 marks (10C: 3 for some correct differentiation or dh/dt = 0; 7 for dh/dt right and set to 0).
    3: [
      { title: 'The top', q: 'What happens at the greatest height?', graph: A, dur: 9,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'violet' },
          { k: 'ask', at: 0.6, q: 'At the very top, the slope is…', options: ['positive', 'zero', 'negative'], a: 1,
            right: 'For a moment it stops climbing.', wrong: 'At the top it stops climbing for a moment: the slope is zero.' },
          { k: 'sign', at: 0.7 },
          { k: 'ride', at: 0.9, dur: 3.6, f: h, from: 0, to: 1.25, tangent: true, c: 'cyan', read: slopeRead },
          { k: 'tex', at: 0.9, s: '\\frac{dh}{dt}=\\text{the slope}' },
          { k: 'cap', at: 0.9, s: 'The slope, $\\frac{dh}{dt}$, is how fast it climbs.' },
          { k: 'tex', at: 4.5, s: '\\frac{dh}{dt}=0\\ \\text{at the top}' },
          { k: 'cap', at: 4.5, s: 'At the top it stops climbing: the slope is zero.' },
          { k: 'ride', at: 5.6, dur: 3.0, f: h, from: 1.25, to: 2.4, tangent: true, c: 'cyan', read: slopeRead },
          { k: 'cap', at: 5.8, s: 'Then it falls: the slope goes negative.' },
          probeH(8.6, true)
        ],
        voice: 'The slope of this curve, d h by d t, is how fast the ball is climbing. At the very top, what is the slope?',
        voice2: 'Watch it. It climbs fast at first, then slower and slower, and at the very top, for a moment, it is not climbing at all. The slope is zero. Then it falls, and the slope goes negative.' },
      { title: 'Slope zero', q: 'Differentiate, then solve.', graph: A, dur: 9.5,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'violet' },
          { k: 'tex', at: 0, s: 'h=-2t^{2}+5t+1.2' }, { k: 'cap', at: 0, s: 'Bring the power down, take one off the power.' },
          { k: 'ask', at: 0.8, q: '$-2t^2$ becomes…', options: ['$-4t$', '$-2t$', '$-4t^2$'], a: 0,
            right: 'Power down: $2\\times-2=-4$. One off the power: $t^1$.', wrong: 'Power down: $2\\times-2=-4$, and one off the power leaves $t$. So $-4t$.' },
          { k: 'tex', at: 0.9, s: '\\frac{dh}{dt}=-4t+5' }, { k: 'cap', at: 0.9, s: '$5t$ gives $5$. The $1.2$ goes.' },
          { k: 'mark', at: 1.3, m: 3, why: 'differentiated' },
          { k: 'ride', at: 3.0, dur: 0, f: h, from: 1.25, to: 1.25, tangent: true, c: 'cyan', read: slopeRead },
          { k: 'tex', at: 3.0, s: '-4t+5=0' }, { k: 'cap', at: 3.0, s: 'At the top, $\\frac{dh}{dt}=0$.' },
          { k: 'mark', at: 3.4, m: 7, why: '$\\frac{dh}{dt}=0$ at the top' },
          { k: 'tex', at: 5.2, s: 't=\\tfrac54=' + gold('1.25') + '\\ \\text{s}' }, { k: 'cap', at: 5.2, s: 'Solve: $4t=5$.' },
          { k: 'drop', at: 5.4, dur: 0.8, x: 1.25, y: h(1.25), xl: '1.25' },
          { k: 'read', at: 6.3, s: 'highest after 1.25 s' },
          { k: 'mark', at: 6.4, m: 10, why: '$t=1.25$ s' },
          { k: 'cap', at: 7.2, s: 'Show the differentiation: no marks without it.' },
          probeH(6.4, true)
        ],
        voice: 'Differentiate. Bring the power down, and take one off the power. What does minus two t squared become?',
        voice2: 'Minus four t. Five t becomes five, and the one point two goes. At the top the slope is zero, so minus four t plus five equals zero. Four t is five, so t is one point two five seconds. And show the differentiation: the right answer without it gets nothing.' }
    ],

    // (b), 10 marks (10D, seven items: three points written, the same three plotted, the curve to the ground).
    4: [
      { title: 'Three facts', q: 'Three points it must go through.', graph: B, dur: 8,
        acts: [
          { k: 'cap', at: 0, s: '“1 metre high when Keith hit it.”' },
          { k: 'pt', at: 0.8, x: 0, y: 1, c: 'cyan', label: '(0, 1)', pos: 'r' },
          { k: 'tex', at: 0.8, s: '(0,\\ 1)' },
          { k: 'mark', at: 1.2, m: 3, why: '$(0,\\ 1)$' },
          { k: 'cap', at: 1.9, s: '“Greatest height 5 m, after 2 seconds.”' },
          { k: 'pt', at: 2.7, x: 2, y: 5, c: 'cyan', label: '(2, 5)', pos: 'r' },
          { k: 'tex', at: 2.7, s: '(0,\\ 1)\\qquad(2,\\ 5)' },
          { k: 'mark', at: 3.1, m: 5, why: '$(2,\\ 5)$ too' },
          { k: 'ask', at: 3.8, q: 'One more point you can be sure of?', options: ['$(4,\\ 1)$', '$(3,\\ 1)$', '$(4,\\ 5)$'], a: 0,
            right: 'It mirrors $(0,\\ 1)$ across the top.', wrong: 'Mirror $(0,\\ 1)$ across $t=2$: 2 s before the top, 2 s after.' },
          { k: 'vline', at: 3.9, dur: 0.8, x: 2, c: 'gold', label: 'mirror', ly: 2.7 },
          { k: 'cap', at: 3.9, s: 'A parabola is symmetric about its top.' },
          { k: 'span', at: 4.8, dur: 1.8, y: 1, x0: 0, mid: 2, x1: 4, c: 'pink', labels: ['2 s', '2 s'] },
          { k: 'pt', at: 6.6, x: 4, y: 1, c: 'pink', label: '(4, 1)', pos: 'r' },
          { k: 'tex', at: 6.6, s: '(0,\\ 1)\\qquad(2,\\ 5)\\qquad' + gold('(4,\\ 1)') },
          { k: 'mark', at: 7.0, m: 8, why: 'all three points' }
        ],
        voice: 'No formula this time, just facts. One metre high when Keith hit it: that is the point zero, one. Greatest height five metres, after two seconds: two, five. One more point you can be sure of?',
        voice2: 'A parabola is symmetric about its top. Two seconds before the top it was one metre high, so two seconds after the top, at four seconds, it is one metre again. Four, one.' },
      { title: 'Draw it', q: 'One smooth curve. Where does it stop?', graph: B, dur: 6.5,
        acts: [
          { k: 'vline', at: 0, dur: 0, x: 2, c: 'gold' },
          { k: 'pt', at: 0, dur: 0, x: 0, y: 1, c: 'cyan', label: '(0, 1)', pos: 'r' },
          { k: 'pt', at: 0, dur: 0, x: 2, y: 5, c: 'cyan', label: '(2, 5)', pos: 'r' },
          { k: 'tex', at: 0, s: '(0,\\ 1)\\qquad(2,\\ 5)\\qquad(4,\\ 1)' },
          { k: 'pt', at: 0, dur: 0, x: 4, y: 1, c: 'pink', label: '(4, 1)', pos: 'r' },
          { k: 'ask', at: 0.6, q: 'The curve stops…', options: ['at $(4,\\ 1)$', 'on the ground', 'at $t=5$'], a: 1,
            right: 'It hit the ground without being caught.', wrong: 'Nobody caught it, so it falls till it hits the ground, just after $t=4$.' },
          { k: 'curve', at: 0.7, dur: 2.8, f: k, from: 0, to: LAND, c: 'violet' },
          { k: 'cap', at: 0.7, s: 'Smooth, through all three, down to the ground.' },
          { k: 'pt', at: 3.6, x: LAND, y: 0, c: 'violet' },
          { k: 'read', at: 3.6, s: 'lands just after 4 s' },
          { k: 'cap', at: 3.9, s: 'Stop at $(4,\\ 1)$ and you lose a mark.' },
          { k: 'mark', at: 4.0, m: 10, why: 'the curve, down to the ground' },
          { k: 'probe', at: 3.6, f: k, from: 0, to: LAND, c: 'violet', read: readK }
        ],
        voice: 'Join the three points with one smooth curve. Where does it stop?',
        voice2: 'Nobody caught it, so it keeps falling until it hits the ground, just after four seconds. Stop at four, one and you lose a mark.' }
    ]
  } };
})();
