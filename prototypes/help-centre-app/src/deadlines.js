/* Sprint 6: one "Coming up" list on Home (ADD-04) that merges assignments, quizzes, projects, fees,
   open feedback forms and an outpass return, in due order, each opening where it is handled.
   Coursework and fee items are SAMPLE data. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var HORIZON = 14;
  function at(off, h, m) { var d = Dd.addDays(Dd.day0(Dd.now()), off); d.setHours(h, m || 0, 0, 0); return d; }
  var view = { all: false };
  function seeds() {
    return [
      { kind: 'assignment', label: 'Assignment', title: 'B2B Marketing (G2): case write-up', due: at(2, 23, 59), link: 'go:tt' },
      { kind: 'assignment', label: 'Assignment', title: 'Visual Analytics and AI Storytelling (G1): dashboard assignment', due: at(7, 18), link: 'go:tt' },
      { kind: 'quiz', label: 'Quiz', title: 'Financial Risk Management (G1): quiz 2 (in class)', due: at(8, 14), link: 'go:tt' },
      { kind: 'project', label: 'Project', title: 'Brand Management and IMC (G1): group project presentation', due: at(8, 16, 35), link: 'go:tt' },
      { kind: 'fee', label: 'Fee', title: 'Hostel and mess fee, instalment 2', due: at(10, 17), link: 'go:fees' }
    ];
  }
  function items() {
    var n = Dd.now(), out = seeds();
    if (window.DigiiFeedback) window.DigiiFeedback.openFor(Dd.me).forEach(function (f) { out.push({ kind: 'feedback', label: 'Feedback form', title: f.title, due: f.closes, link: 'go:results:feedback' }); });
    if (window.DigiiOutpass) { var p = window.DigiiOutpass.active(Dd.me); if (p && p.status !== 'pending') out.push({ kind: 'outpass', label: 'Outpass return', title: 'Back at the gate · ' + p.code, due: window.DigiiOutpass.back(p), link: 'go:outpass' }); }
    var end = Dd.addDays(n, HORIZON);
    return out.filter(function (x) { return x.due >= n && x.due <= end; }).sort(function (a, b) { return a.due - b.due; });
  }
  function when(d) {
    var n = Dd.day0(Dd.now()), days = Math.round((Dd.day0(d) - n) / 86400000), t = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    return (days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : Dd.fmtDay(d)) + ', ' + t + (days > 1 ? ' · in ' + days + ' days' : '');
  }
  function card() {
    var list = items(), shown = view.all ? list : list.slice(0, 10);
    var row = function (x) {
      var inner = '<span class="ph"><span class="ctag ' + (x.kind === 'outpass' || x.kind === 'fee' ? 'warn' : 'news') + '">' + x.label + '</span><span class="pm">' + esc(when(x.due)) + '</span></span><span class="t">' + esc(x.title) + '</span>';
      return x.link ? '<button type="button" class="hit" data-act="open" data-portal="student" data-id="' + x.link + '" data-due="' + x.due.toISOString() + '" data-kind="' + x.kind + '">' + inner + '</button>'
        : '<div class="hit" data-due="' + x.due.toISOString() + '" data-kind="' + x.kind + '">' + inner + '<span class="m">Pay at the accounts office or the fee portal.</span></div>';
    };
    return '<section class="stack" data-mod="deadlines" aria-labelledby="dl-h"><div class="mhead"><h3 id="dl-h">Coming up · next ' + HORIZON + ' days</h3></div>' +
      (shown.length ? '<div class="hits">' + shown.map(row).join('') + '</div>' : '<p class="muted" style="margin:0">Nothing due in the next two weeks.</p>') +
      (list.length > 10 ? '<button type="button" class="btn btn-t" data-act="dlAll">' + (view.all ? 'Show fewer' : 'Show all ' + list.length) + '</button>' : '') +
      (list.length ? '<div><button type="button" class="btn btn-s" data-act="dlCal">Add ' + list.length + (list.length === 1 ? ' deadline' : ' deadlines') + ' to calendar</button></div>' : '') + '</section>';
  }
  window.DigiiDeadlines = { items: items };
  C.register({ id: 'deadlines', hooks: { homeTop: card }, actions: { dlAll: function () { view.all = !view.all; C.rerender(); },
    dlCal: function () { U.download('digii-deadlines.ics', U.ics(items().map(function (x) { return { title: x.label + ': ' + x.title, start: new Date(x.due.getTime() - 30 * 60000), mins: 30, note: 'Due ' + Dd.fmtDateTime(x.due) + '. From the Digii student portal prototype (sample data).' }; })), 'text/calendar'); } }, reset: function () { view = { all: false }; } });
})();
