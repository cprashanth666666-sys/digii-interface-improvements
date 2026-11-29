/* Sprint 6: feedback analytics (FDBK-03).
   Provisional D2: results only once 5 or more students reply, so no one can be singled out.
   Provisional D3: sentiment is a transparent word-list method (English plus common Hinglish words, with negation),
   used only to sort and summarise; the labels are machine-suggested and a person reads the comments before acting. */
(function () {
  'use strict';
  var Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var MIN = 5;
  var POS = ['clear', 'useful', 'excellent', 'helpful', 'loved', 'love', 'best', 'good', 'great', 'practical', 'engaging', 'well', 'learned', 'learnt', 'nice', 'interesting', 'enjoyed', 'structured', 'fair', 'organised', 'organized', 'amazing', 'informative', 'insightful', 'accha', 'achha', 'acha', 'mast', 'badhiya', 'badiya', 'superb'];
  var NEG = ['confusing', 'confused', 'late', 'boring', 'unfair', 'slow', 'failing', 'fails', 'failed', 'bad', 'poor', 'waste', 'useless', 'rushed', 'unclear', 'difficult', 'bekar', 'bakwas', 'pathetic', 'worst', 'messy'];
  var NEGATORS = ['not', 'no', 'never', 'nahi', 'nahin', 'didnt', 'dont', 'doesnt', 'isnt', 'wasnt', 'cant', 'wont', 'hardly'];
  var NEG_PHRASES = ['samajh nahi', 'not enough', 'too much', 'too long', 'too fast', 'too many', 'too slow'];
  var WINDOW = 4;

  function tokens(t) { return String(t || '').toLowerCase().replace(/n't\b/g, 'nt').replace(/[’']/g, '').split(/[^a-z]+/).filter(Boolean); }
  function sentiment(text) {
    var low = ' ' + tokens(text).join(' ') + ' ', p = 0, n = 0, used = {};
    NEG_PHRASES.forEach(function (ph) { var i = low.indexOf(' ' + ph + ' '); if (i !== -1) { n++; ph.split(' ').forEach(function (w, k) { used[i + '_' + w] = true; }); } });
    // Negation never crosses a clause boundary (, . ; : ! ? and "but"/"however").
    var tk = String(text || '').toLowerCase().replace(/n't/g, 'nt').replace(/[’']/g, '').replace(/[,.;:!?]+/g, ' | ').split(/[^a-z|]+/).filter(Boolean), flip = -1;
    for (var i = 0; i < tk.length; i++) {
      var w = tk[i];
      if (w === '|' || w === 'but' || w === 'however') { flip = -1; continue; }
      if (NEGATORS.indexOf(w) !== -1) { flip = i; continue; }
      var pol = POS.indexOf(w) !== -1 ? 1 : NEG.indexOf(w) !== -1 ? -1 : 0;
      if (!pol) continue;
      if (flip !== -1 && i - flip <= WINDOW) { pol = -pol; flip = -1; }
      if (pol > 0) p++; else n++;
    }
    // "not enough" is counted as a phrase; avoid counting its negator again (it has no polarity word after it here).
    var label = p && n ? 'mixed' : p ? 'pos' : n ? 'neg' : 'neutral';
    return { score: p - n, pos: p, neg: n, label: label };
  }
  var NAMES = { pos: 'Positive', mixed: 'Mixed', neg: 'Negative', neutral: 'Neutral' };
  var TONE = { pos: 'ok', mixed: 'warn', neg: 'urgent', neutral: 'news' };

  function summary(f) {
    var r = f.responses, n = r.length;
    if (n < MIN) return '<p class="pm" style="margin:0">Results appear once ' + MIN + ' or more students reply and after the form closes (' + n + ' so far). This keeps responses anonymous.</p>';
    if (window.DigiiFeedback.state(f) !== 'closed') return '<p class="pm" style="margin:0">Results appear after the form closes (' + n + ' replies so far), so a new reply cannot be matched to whoever just submitted.</p>';
    var Q = window.DigiiFeedback.QUESTIONS, avg = Q.map(function (_, i) { return r.reduce(function (a, x) { return a + x.ratings[i]; }, 0) / n; });
    var overall = avg.reduce(function (a, b) { return a + b; }, 0) / avg.length;
    var labelled = r.filter(function (x) { return x.comment; }).map(function (x) { return { c: x.comment, s: sentiment(x.comment) }; });
    var counts = { pos: 0, mixed: 0, neg: 0, neutral: 0 }; labelled.forEach(function (x) { counts[x.s.label]++; });
    var h = '<details class="box" open><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600">Results · Based on ' + n + ' replies</summary><div class="stack">';
    h += '<p style="margin:0"><strong>Average ' + overall.toFixed(1) + ' / 5</strong> across ' + Q.length + ' questions</p>';
    h += Q.map(function (q, i) { return '<div><span class="pm">' + esc(q) + '</span><div class="bar"><div class="meter' + (avg[i] < 3 ? ' low' : '') + '" aria-hidden="true"><i style="width:' + (avg[i] / 5 * 100) + '%"></i></div><span class="mono">' + avg[i].toFixed(1) + '</span></div></div>'; }).join('');
    h += '<div class="sec-t">Comments by tone · ' + labelled.length + '</div><p style="margin:0">' + ['pos', 'mixed', 'neg', 'neutral'].map(function (k) { return '<span class="ctag ' + TONE[k] + '">' + NAMES[k] + ' ' + counts[k] + '</span>'; }).join(' ') + '</p>';
    h += '<p class="help" style="margin:0">Machine-suggested labels from a word list. Read the comments before acting on them, and do not use the labels on their own in any appraisal.</p>';
    h += '<ul style="margin:0;padding-left:18px">' + labelled.sort(function (a, b) { return a.s.score - b.s.score; }).map(function (x) { return '<li><span class="ctag ' + TONE[x.s.label] + '">' + NAMES[x.s.label] + '</span> ' + esc(x.c) + '</li>'; }).join('') + '</ul>';
    return h + '</div></details>';
  }
  window.DigiiAnalytics = { sentiment: sentiment, summary: summary, MIN: MIN };
})();
