// Computer Science questions for the games built for Biology (the user: "build computer science on the site ... and
// add minigames"): window.BoardDeck for bio/bio-board.js, which Mini Golf, Pool, the Trivia board, Outrun the
// Examiner, Points Grid, Sea Battle, Cannon Duel and Topple the Examiner all ask from. Load after cs/cs-cards.js
// (built by tools/cs/build_cards.py from tools/cs/cards/*.json), before bio/bio-board.js.
// The cards are the real Higher Level exam parts (2020-2026 and the sample paper) as four-option questions: the right
// answer and three wrong ones that are real misconceptions; the why is the scheme's reasoning, the hook a way to
// remember it. Seven slots under the board's keys (28-34; a slot with no cards is left out). ?warm on the page's
// address plays the warm-up cards.
(function () {
  'use strict';
  var WARM = /[?&]warm\b/.test(location.search);
  var C = (WARM ? window.CsWarm : window.CsCards) || {};
  var NAMES = { 28: 'Computer systems', 29: 'Logic and electronics', 30: 'OS and the Internet', 31: 'Algorithms', 32: 'Data and databases',
    33: 'Programming', 34: 'Society, design and testing' };
  // Never green or red (right and wrong in the games).
  var COLS = { 28: '#1CB0F6', 29: '#FFC800', 30: '#FF9600', 31: '#CE82FF', 32: '#2BD4BD', 33: '#FF86D0', 34: '#7C83FD' };
  var SLOTS = [28, 29, 30, 31, 32, 33, 34].filter(function (n) { return (C[n] || []).length; });
  function items() {
    var out = [];
    Object.keys(C).forEach(function (slot) {
      (C[slot] || []).forEach(function (c) {
        var q = (WARM ? 'Warm-up · ' : /^sample/.test(c.from) ? 'Sample paper · ' : String(c.from).slice(0, 4) + ' exam · ') + c.q;
        // part: the exam part it's made from (question : part label), where the desk saves what you got wrong.
        out.push({ ch: +slot, src: 'cs', qid: c.id, k: 0, text: q, part: WARM ? null : c.id.replace(/:[^:]*$/, ''),
          c: { q: q, right: c.right, wrong: c.wrong.slice(), why: c.why, hook: c.hook || '', keys: c.keys || [] } });
      });
    });
    return out;
  }
  window.BoardDeck = {
    chapters: SLOTS.length ? SLOTS : [28, 29, 30, 31, 32], names: NAMES, colours: COLS, items: items, level: WARM ? 'warm' : 'exam',
    memory: WARM ? 'cs-warm-drill' : 'cs-drill', prefix: WARM ? 'cs-warm-' : 'cs-', all: WARM ? 'All the warm-ups' : 'All of Computer Science',
    holes: ['The CPU', 'The logic gate', 'The router', 'The flowchart', 'The byte'],
    // The two newer topics get a hole each when they have cards (programming the loop, society and design the test case).
    moreHoles: [{ name: 'The loop', ch: 33 }, { name: 'The test case', ch: 34 }, { name: 'The packet', ch: 30 }, { name: 'The binary search', ch: 31 }, { name: 'The pixel', ch: 32 }]
      .map(function (h, k) { return SLOTS.indexOf(h.ch) >= 0 ? h : [{ name: 'The bus', ch: 28 }, { name: 'The truth table', ch: 29 }][k] || h; }),
    texts: []
  };
})();
