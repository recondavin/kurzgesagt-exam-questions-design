// 2022 Paper 1 Q10, the hurling ball: parts (a)(i)-(iv) and (b) as a film (maths/watch/watch.js). Part (c), the
// discount and the VAT on Keith's hurl and jersey, is percentages, not calculus, and is left to the desk.
// Maths checked: h(0) = 1.2, h(2.4) = 1.68, h = 3.2 at t = 1/2 and 2, dh/dt = -4t + 5 = 0 at t = 1.25 (h = 4.325);
// (b): k(t) = -(t - 2)^2 + 5 = -t^2 + 4t + 1 through (0, 1), (2, 5), (4, 1), landing at t = 2 + sqrt5 = 4.24.
(function () {
  var h = function (t) { return -2 * t * t + 5 * t + 1.2; };
  var k = function (t) { return -t * t + 4 * t + 1; };
  var A = { x: [0, 3], y: [0, 5], ticks: { x: 1, y: 1 }, xlab: 't  (seconds)', ylab: 'h  (metres)' };
  var B = { x: [0, 5], y: [0, 6], ticks: { x: 1, y: 1 }, xlab: 't  (s)', ylab: 'height  (metres)' };
  var GOLD = '#F6D08B';
  var ideas = function (words) {
    return [{ kind: 'start', c: 'cyan', word: words[0] }, { kind: 'two', c: 'violet', word: words[1] }, { kind: 'top', c: 'gold', word: words[2] }, { kind: 'mirror', c: 'pink', word: words[3] }];
  };
  window.MathsFilm = {
    id: '2022-P1-Q10', ch: 10, chapter: 'Calculus', label: '2022 · Paper 1 · Q10', title: 'The hurling ball',
    screens: [
      { layout: 'title', part: 'Leaving Cert 2022 · Paper 1 · Question 10', title: 'The hurling ball', q: 'One formula, four ideas.', dur: 6,
        acts: [{ k: 'minis', at: 0.8, gap: 0.45, items: ideas(['Put t in', 'Two times', 'Slope zero', 'Mirror it']) }],
        voice: 'Leaving Cert twenty twenty two, paper one, question ten. A hurling ball, one formula, and four ideas.' },

      { part: 'The setup', title: 'The formula', q: 'What is it describing?', graph: A, dur: 11,
        acts: [
          { k: 'tex', at: 0, s: 'h=-2t^2+5t+1.2' },
          { k: 'cap', at: 0, s: 'Keith hits the ball. $t$: seconds since. $h$: its height in metres.' },
          { k: 'ride', at: 1.4, dur: 5.6, f: h, from: 0, to: 2.4, trace: true, ball: true, c: 'cyan',
            read: function (t, y, m, fx) { return 't = ' + fx(t) + ' s     h = ' + fx(y) + ' m'; } },
          { k: 'cap', at: 1.6, s: 'The ball on the left only goes up and down.' },
          { k: 'cap', at: 4.4, s: 'The curve spreads that out over time.' },
          { k: 'pt', at: 7.1, x: 2.4, y: h(2.4), c: 'cyan', label: 'caught', pos: 'r' },
          { k: 'cap', at: 7.4, s: 'Across: time. Up: height. Caught at 2.4 s.' }
        ],
        voice: 'Keith hits the ball. t is the seconds since, and h is the height in metres. Watch the ball on the left: it only goes up and down. The curve spreads that out over time, until it is caught at two point four seconds.' },

      { part: '(a)(i) · 5 marks', title: 'The hit', q: 'How high was it at the start?', graph: A, dur: 9,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'cyan', faint: true },
          { k: 'ask', at: 0.7, q: 'At the moment it’s hit, $t$ is…', options: ['$0$', '$1$', '$1.2$'], a: 0,
            right: 'No time has passed yet.', wrong: 'No time has passed yet, so $t=0$.' },
          { k: 'tex', at: 0.8, s: 'h(0)=-2(0)^2+5(0)+1.2' },
          { k: 'cap', at: 0.8, s: 'Put $t=0$ in. Every term with a $t$ is zero.' },
          { k: 'pt', at: 2.2, x: 0, y: 1.2, c: 'gold' },
          { k: 'drop', at: 2.3, dur: 0.8, x: 0, y: 1.2, yl: '1.2' },
          { k: 'tex', at: 3.6, s: 'h(0)=\\textcolor{' + GOLD + '}{1.2}\\ \\text{m}' },
          { k: 'read', at: 3.6, s: 'h = 1.2 m' },
          { k: 'cap', at: 3.8, s: 'It was 1.2 m off the ground when it was hit.' }
        ],
        voice: 'Part a one, five marks. How high was the ball when it was hit? At the hit, no time has passed, so t is zero. Put zero in. Every term with a t disappears, and you are left with one point two metres.' },

      { part: '(a)(ii) · 5 marks', title: 'The catch', q: 'How high was it at 2.4 seconds?', graph: A, dur: 10.5,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'cyan', faint: true },
          { k: 'ride', at: 0.4, dur: 2.8, f: h, from: 0, to: 2.4, ball: true, c: 'cyan', read: function (t, y, m, fx) { return 't = ' + fx(t) + ' s'; } },
          { k: 'tex', at: 0, s: 'h(2.4)=-2(2.4)^2+5(2.4)+1.2' },
          { k: 'cap', at: 0, s: 'Put $t=2.4$ in.' },
          { k: 'drop', at: 3.4, dur: 0.8, x: 2.4, y: h(2.4), xl: '2.4', yl: '1.68' },
          { k: 'tex', at: 4.4, s: '=-2(5.76)+12+1.2' },
          { k: 'cap', at: 4.4, s: 'Square first: $2.4^2=5.76$.' },
          { k: 'tex', at: 6.8, s: '=-11.52+12+1.2=\\textcolor{' + GOLD + '}{1.68}\\ \\text{m}' },
          { k: 'read', at: 6.8, s: 'h = 1.68 m' },
          { k: 'cap', at: 7.0, s: 'Caught at 1.68 m.' }
        ],
        voice: 'Part a two. It was caught after two point four seconds, so put two point four in. Square first: two point four squared is five point seven six. Minus two times that is minus eleven point five two, plus twelve, plus one point two. One point six eight metres.' },

      { part: '(a)(iii) · 10 marks', title: 'Over halfway', q: 'When was it 3.2 m high?', graph: A, dur: 10.5,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'cyan', faint: true },
          { k: 'hline', at: 0.5, dur: 1.2, y: 3.2, c: 'violet', label: 'h = 3.2' },
          { k: 'cap', at: 0.5, s: 'Draw the line at 3.2 m.' },
          { k: 'ride', at: 2.0, dur: 4.2, f: h, from: 0, to: 2.4, ball: true, c: 'cyan', read: function (t, y, m, fx) { return 'h = ' + fx(y) + ' m'; } },
          { k: 'pt', at: 2.875, x: 0.5, y: 3.2, c: 'violet', label: 'going up', pos: 'l' },
          { k: 'cap', at: 2.9, s: 'It crosses once on the way up…' },
          { k: 'pt', at: 5.5, x: 2, y: 3.2, c: 'violet', label: 'coming down', pos: 'r' },
          { k: 'cap', at: 5.5, s: '…and once on the way down.' },
          { k: 'ask', at: 6.6, q: 'Over halfway it was falling. Which time?', options: ['the first', 'the second'], a: 1,
            right: 'Falling is the second crossing.', wrong: 'The first time it was still rising. Falling is the second.' },
          { k: 'pt', at: 6.7, x: 2, y: 3.2, c: 'gold', ring: true },
          { k: 'cap', at: 6.8, s: 'Two crossings, so the algebra gives two answers.' }
        ],
        voice: 'Part a three, ten marks. Over the halfway line it was three point two metres high, and falling. Draw the line at three point two. The ball crosses it twice: once on the way up, and once on the way down. So the algebra will give two answers, and you pick the falling one.' },

      { part: '(a)(iii) · 10 marks', title: 'Over halfway', q: 'Find both times.', graph: A, dur: 13,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'cyan', faint: true },
          { k: 'hline', at: 0, dur: 0, y: 3.2, c: 'violet', label: 'h = 3.2' },
          { k: 'pt', at: 0, dur: 0, x: 0.5, y: 3.2, c: 'violet' },
          { k: 'pt', at: 0, dur: 0, x: 2, y: 3.2, c: 'violet' },
          { k: 'tex', at: 0, s: '-2t^2+5t+1.2=3.2' }, { k: 'cap', at: 0, s: 'Height equals 3.2.' },
          { k: 'tex', at: 2.4, s: '-2t^2+5t-2=0' }, { k: 'cap', at: 2.4, s: 'Take 3.2 from both sides.' },
          { k: 'tex', at: 4.6, s: '2t^2-5t+2=0' }, { k: 'cap', at: 4.6, s: 'Multiply by $-1$, so the $t^2$ is positive.' },
          { k: 'tex', at: 6.8, s: '(2t-1)(t-2)=0' }, { k: 'cap', at: 6.8, s: 'Factorise (or use the formula).' },
          { k: 'tex', at: 9.0, s: 't=\\tfrac12\\quad\\text{or}\\quad t=\\textcolor{' + GOLD + '}{2}\\ \\text{s}' },
          { k: 'cap', at: 9.0, s: 'Up at ½ s, down at 2 s. It was falling: 2 seconds.' },
          { k: 'drop', at: 9.2, dur: 0.8, x: 0.5, y: 3.2, xl: '0.5' },
          { k: 'drop', at: 9.6, dur: 0.8, x: 2, y: 3.2, xl: '2' },
          { k: 'pt', at: 10.4, x: 2, y: 3.2, c: 'gold', ring: true },
          { k: 'read', at: 10.4, s: 't = 2 s' }
        ],
        voice: 'Set the height equal to three point two. Take three point two from both sides, then multiply by minus one so the t squared is positive. Factorise: two t minus one, times t minus two. So t is a half, or two. A half is on the way up. It was falling, so the answer is two seconds.' },

      { part: '(a)(iv) · 10 marks', title: 'The top', q: 'Where does it turn?', graph: A, dur: 10,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'violet' },
          { k: 'ask', at: 0.7, q: 'At the very top, the slope is…', options: ['positive', 'zero', 'negative'], a: 1,
            right: 'Flat: for a moment it stops rising.', wrong: 'At the top it stops rising for a moment: the slope is zero.' },
          { k: 'sign', at: 0.8 },
          { k: 'ride', at: 1.0, dur: 3.6, f: h, from: 0, to: 1.25, tangent: true, c: 'cyan', read: function (t, y, m, fx) { return 'dh/dt = ' + fx(m) + ' m/s'; } },
          { k: 'cap', at: 1.0, s: 'The slope, $\\frac{dh}{dt}$, is how fast it climbs.' },
          { k: 'cap', at: 4.6, s: 'At the top it stops climbing: the slope is zero.' },
          { k: 'ride', at: 5.8, dur: 3.0, f: h, from: 1.25, to: 2.4, tangent: true, c: 'cyan', read: function (t, y, m, fx) { return 'dh/dt = ' + fx(m) + ' m/s'; } },
          { k: 'cap', at: 6.0, s: 'Then it falls: the slope goes negative.' }
        ],
        voice: 'Part a four, ten marks. The slope of the curve, d h by d t, is how fast the ball is climbing. Early on it climbs fast, then slower and slower, and at the very top, for a moment, it is not climbing at all. The slope is zero. Then it falls, and the slope goes negative.' },

      { part: '(a)(iv) · 10 marks', title: 'Slope zero', q: 'Differentiate, then solve.', graph: A, dur: 12.5,
        acts: [
          { k: 'curve', at: 0, f: h, from: 0, to: 2.4, c: 'violet' },
          { k: 'tex', at: 0, s: 'h=-2t^{2}+5t+1.2' }, { k: 'cap', at: 0, s: 'Bring the power down, take one off.' },
          { k: 'tex', at: 2.4, s: '\\frac{dh}{dt}=-4t+5' }, { k: 'cap', at: 2.4, s: '$-2t^2$ gives $-4t$.  $5t$ gives $5$.  $1.2$ goes.' },
          { k: 'ride', at: 4.8, dur: 0, f: h, from: 1.25, to: 1.25, tangent: true, c: 'cyan', read: function (t, y, m, fx) { return 'dh/dt = ' + fx(m) + ' m/s'; } },
          { k: 'tex', at: 4.8, s: '-4t+5=0' }, { k: 'cap', at: 4.8, s: 'At the top, $\\frac{dh}{dt}=0$.' },
          { k: 'tex', at: 7.2, s: 't=\\tfrac54=\\textcolor{' + GOLD + '}{1.25}\\ \\text{s}' }, { k: 'cap', at: 7.2, s: 'Solve: $4t=5$.' },
          { k: 'drop', at: 7.4, dur: 0.8, x: 1.25, y: h(1.25), xl: '1.25' },
          { k: 'read', at: 8.4, s: 'highest after 1.25 s' },
          { k: 'cap', at: 9.4, s: 'Show the differentiation: no marks without it.' }
        ],
        voice: 'Differentiate. Bring the power down and take one off: minus two t squared becomes minus four t. Five t becomes five, and the one point two disappears. At the top the slope is zero, so minus four t plus five equals zero. Four t is five, so t is one point two five seconds. And show the differentiation: the scheme gives no marks without it.' },

      { part: '(b) · 10 marks', title: 'A new hit', q: 'Draw it from three facts.', graph: B, dur: 14.5,
        acts: [
          { k: 'cap', at: 0, s: '“1 metre high when Keith hit it.”' },
          { k: 'pt', at: 0.9, x: 0, y: 1, c: 'cyan', label: '(0, 1)', pos: 'r' },
          { k: 'cap', at: 2.0, s: '“Greatest height 5 m, after 2 seconds.”' },
          { k: 'pt', at: 2.9, x: 2, y: 5, c: 'cyan', label: '(2, 5)', pos: 't' },
          { k: 'ask', at: 4.0, q: 'One more point you can be sure of?', options: ['$(4,\\ 1)$', '$(3,\\ 1)$', '$(4,\\ 5)$'], a: 0,
            right: 'It mirrors $(0,\\ 1)$ across the top.', wrong: 'Mirror $(0,\\ 1)$ across $t=2$: 2 s before the top, 2 s after.' },
          { k: 'vline', at: 4.1, dur: 0.8, x: 2, c: 'gold', label: 'mirror' },
          { k: 'cap', at: 4.1, s: 'A parabola is symmetric about its top.' },
          { k: 'span', at: 5.0, dur: 1.8, y: 1, x0: 0, mid: 2, x1: 4, c: 'pink', labels: ['2 s', '2 s'] },
          { k: 'pt', at: 6.8, x: 4, y: 1, c: 'pink', label: '(4, 1)', pos: 'r' },
          { k: 'curve', at: 7.8, dur: 2.6, f: k, from: 0, to: 2 + Math.sqrt(5), c: 'violet' },
          { k: 'cap', at: 7.8, s: 'Smooth, through all three, down to the ground.' },
          { k: 'pt', at: 10.5, x: 2 + Math.sqrt(5), y: 0, c: 'violet', label: 'lands', pos: 't' },
          { k: 'cap', at: 11.0, s: 'Nobody caught it: it lands just after 4 s.' }
        ],
        voice: 'Part b, ten marks. A different hit, and no formula, just facts. One metre high when hit: that is the point zero, one. Greatest height five metres, after two seconds: that is two, five. Now the trick. A parabola is symmetric about its top. Two seconds before the top it was at one metre, so two seconds after the top, at four seconds, it is at one metre again. Join the three points with a smooth curve, and carry it down to the ground.' },

      { layout: 'title', end: true, part: 'Leaving Cert 2022 · Paper 1 · Question 10', title: 'That’s the hurling ball.', q: '', dur: 7,
        acts: [
          { k: 'minis', at: 0.3, gap: 0.35, items: ideas(['Put t in', 'Two crossings: pick one', 'Slope zero at the top', 'Mirror the top']) },
          { k: 'cap', at: 2.4, s: 'Part (c), the discount and the VAT, is percentages: another topic.' }
        ],
        voice: 'That is the hurling ball. Put t in. Two crossings, pick the one that fits. Slope zero at the top. And mirror the top. Now try it on the paper.' }
    ]
  };
})();
