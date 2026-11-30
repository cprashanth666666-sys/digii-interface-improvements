/* Sprint 4: results in their own tab (RES-02), every component shown with weight, marks and weighted marks
   so they visibly add up to the total (RES-01), and a marks query a faculty member answers (ADD-05).
   XIME evaluation (xime.org/pgdm): continuous assessment plus an end-term worth up to 40%; 8-point scale A+ to F.
   Grade cut-offs and every mark here are SAMPLE values; confirm cut-offs with the exam cell. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  function teachesC(fid, c) { return c.unit ? Dd.teaches(fid, c.unit) : c.faculty === fid; }
  function fname(c) { return c.unit ? Dd.unit(c.unit).facultyName : Dd.facultyName(c.faculty); }
  function slugId(u) { return u.replace(/[^A-Za-z0-9]+/g, '-'); }
  var COMP = [['quiz', 'Quiz', 10, 10], ['asg', 'Assignment', 15, 15], ['proj', 'Project and presentation', 15, 20], ['mid', 'Mid-term exam', 20, 30], ['end', 'End-term exam', 40, 60]];
  var SCALE = [['A+', 8, 85], ['A', 7, 75], ['B+', 6, 65], ['B', 5, 55], ['C+', 4, 50], ['C', 3, 45], ['D', 2, 40], ['F', 0, 0]];
  var T3 = [
    ['BST', 'Business Strategy', 'gupta', 3, [8, 12, 17, 22, 44]], ['ENT', 'Entrepreneurship', 'rao', 2, [9, 13, 18, 24, 46]],
    ['CBE', 'Contemporary Business Environment - II', 'rao', 2, [7, 11, 15, 20, 40]], ['DTA', 'Digital Technologies & AI for Business', 'sen', 3, [9, 14, 18, 25, 50]],
    ['MPI', 'Marketing Planning and Implementation', 'thomas', 3, [8, 13, 16, 23, 45]], ['HRM', 'Human Resource Management', 'nair', 3, [9, 12, 17, 24, 47]],
    ['CFN', 'Corporate Finance', 'meera', 3, [7, 12, 16, 23, 42]], ['QAD', 'Quantitative Approaches for Decision Making', 'sen', 3, [6, 11, 14, 19, 38]]
  ];
  // Term 5 so far for Ananya's units (SAMPLE marks): quiz, assignment and mid-term published; MA G1's project is done and its end-term is entered but not published.
  var T5 = { 'IB-B': [8, 13, null, 24, null], 'B2B G2': [9, 14, null, 24, null], 'BM&IMC G1': [7, 12, null, 21, null], 'FRM G1': [9, 13, null, 26, null], 'MA G1': [8, 13, 17, 25, 48], 'AIM': [10, 14, null, 25, null], 'VA&AI G1': [8, 14, null, 27, null] };
  var courses, queries, view, qd, ans, wi;

  function build() {
    var out = [];
    T3.forEach(function (c) {
      out.push({ id: 'T3-' + c[0], term: 't3', name: c[1], faculty: c[2], credits: c[3], components: COMP.map(function (k, i) { return { id: k[0], name: k[1], weight: k[2], max: k[3], score: c[4][i], published: true }; }) });
    });
    Object.keys(T5).forEach(function (uid) {
      var c = Dd.unit(uid), s = T5[uid];
      if (!c) return;
      out.push({ id: 'T5-' + slugId(uid), unit: uid, term: 't5', name: c.label, faculty: c.faculty, credits: c.credits, components: COMP.map(function (k, i) { return { id: k[0], name: k[1], weight: k[2], max: k[3], score: s[i], published: s[i] != null && k[0] !== 'end' }; }) });
    });
    return out;
  }
  function reset() { courses = build(); queries = []; view = { sub: 'marks', term: 't5', open: {}, all: false, chart: 'chart', ticket: false }; qd = null; ans = {}; wi = { proj: 15, end: 42 }; }
  reset();

  function byId(id) { return courses.filter(function (c) { return c.id === id; })[0]; }
  function weighted(x) { return x.score / x.max * x.weight; }
  function totals(c) {
    var pub = c.components.filter(function (x) { return x.published; }), t = 0, w = 0;
    pub.forEach(function (x) { t += weighted(x); w += x.weight; });
    return { total: t, weight: w, complete: pub.length === c.components.length };
  }
  function grade(pct) { for (var i = 0; i < SCALE.length; i++) if (pct >= SCALE[i][2]) return SCALE[i]; return SCALE[SCALE.length - 1]; }
  function tgpa(term) {
    var cs = courses.filter(function (c) { return c.term === term; }), pts = 0, cr = 0;
    for (var i = 0; i < cs.length; i++) { var t = totals(cs[i]); if (!t.complete) return null; pts += grade(t.total)[1] * cs[i].credits; cr += cs[i].credits; }
    return cr ? pts / cr : null;
  }
  function openQuery(cid, comp) { return queries.filter(function (q) { return q.course === cid && q.comp === comp && q.student === Dd.me; }).slice(-1)[0] || null; }

  function compRow(c, x) {
    var q = openQuery(c.id, x.id), right, sub;
    if (x.published) {
      var w = weighted(x);
      sub = x.weight + '% · ' + x.score + ' of ' + x.max + ' marks';
      right = '<td class="num">' + w.toFixed(2) + '</td>';
      var h = '<tr data-comp="' + x.id + '" data-w="' + w.toFixed(2) + '"><td><strong>' + x.name + '</strong><br><span class="pm">' + sub + '</span>';
      if (q && q.status === 'open') h += '<br><span class="ctag warn">Query open</span> <span class="pm">Query sent on ' + esc(Dd.fmtDateTime(new Date(q.at))) + '. Waiting for ' + esc(fname(c)) + '.</span>';
      else if (q && q.status === 'upheld') h += '<br><span class="ctag ok">Revised after your query</span> <span class="pm">' + q.oldScore + ' → ' + q.newScore + '. ' + esc(q.answer) + '</span>';
      else if (q && q.status === 'explained') h += '<br><span class="ctag news">Query answered</span> <span class="pm">No change. ' + esc(q.answer) + '</span>';
      else h += '<br><button type="button" class="btn btn-t" data-act="rqOpen" data-id="' + c.id + '" data-comp="' + x.id + '">Query this mark</button>';
      if (qd && qd.course === c.id && qd.comp === x.id) h += '<div class="box stack" style="margin-top:8px">' + U.err(qd.err) + U.field('rq-text', 'What should be rechecked?', U.textarea('rq-text', 'results', 'q', qd.text), 'Your query goes to ' + fname(c) + '. Be specific: question number and why.') + '<div class="rowflex"><button type="button" class="btn btn-p" data-act="rqSend">Send query</button><button type="button" class="btn btn-s" data-act="rqClose">Cancel</button></div></div>';
      return h + '</td>' + right + '</tr>';
    }
    var why = x.score != null ? 'Not yet published' : x.id === 'end' ? 'After the end-term exam' : 'Not yet held';
    return '<tr data-comp="' + x.id + '"><td><strong>' + x.name + '</strong><br><span class="pm">' + x.weight + '% · ' + why + '</span></td><td class="num pm">–</td></tr>';
  }
  function card(c) {
    var t = totals(c), g = t.complete ? grade(t.total) : null, hasQ = queries.some(function (q) { return q.course === c.id; }) || (qd && qd.course === c.id);
    var open = view.all || view.open[c.id] || hasQ;
    var head = '<article class="post" data-course="' + c.id + '" data-total="' + t.total.toFixed(2) + '"><div class="pt">' + esc(c.name) + '</div><p class="pm">' + esc(fname(c)) + ' · ' + c.credits + ' credits</p>' +
      '<p style="margin:0"><span class="mono">' + t.total.toFixed(2) + '</span>' + (t.complete ? ' / 100 · ' : ' so far (' + t.weight + '% assessed) · ') + (g ? '<strong>Grade ' + g[0] + '</strong> (' + g[1] + ' points)' : '<span class="pm">Grade after all marks are published</span>') + '</p>' +
      '<div><button type="button" class="btn btn-t" style="padding:0" data-act="rsToggle" data-id="' + c.id + '" aria-expanded="' + !!open + '">' + (open ? 'Hide the breakdown' : 'Show the breakdown (' + c.components.length + ' components)') + '</button></div>';
    if (!open) return head + '</article>';
    return head + '<table class="dt"><caption class="vh">' + esc(c.name) + ' marks by component</caption><thead><tr><th scope="col">Component</th><th scope="col" class="num">Weighted</th></tr></thead><tbody>' + c.components.map(function (x) { return compRow(c, x); }).join('') +
      '</tbody><tfoot><tr><td>Total' + (t.complete ? '' : ' so far (' + t.weight + '% of the course)') + '</td><td class="num">' + t.total.toFixed(2) + '</td></tr></tfoot></table></article>';
  }

  /* ---------- charts (student redesign batch 1): stacked weighted marks for Term 5, ranked totals for Term 3 ---------- */
  var SERIES = { quiz: ['Quiz', '--viz-indigo'], asg: ['Assignment', '--viz-teal'], proj: ['Project', '--viz-amber'], mid: ['Mid-term', '--viz-rose'], end: ['End-term', '--ink-2'] };
  function rowText(c) {
    var t = totals(c), pub = c.components.filter(function (x) { return x.published; });
    return c.name + ': ' + pub.map(function (x) { return x.name + ' ' + weighted(x).toFixed(2); }).join(' · ') + '. Total ' + t.total.toFixed(2) + ' of ' + t.weight + ' assessed so far.';
  }
  function segText(c, x) { return c.name + ' · ' + x.name + ': ' + x.score + ' of ' + x.max + ' marks, worth ' + weighted(x).toFixed(2) + ' of ' + x.weight + ' in the total.'; }
  function t5Chart(cs) {
    var used = COMP.filter(function (k) { return cs.some(function (c) { return c.components.some(function (x) { return x.id === k[0] && x.published; }); }); });
    var h = '<section class="vz" data-chart="t5" aria-labelledby="t5c-h"><div class="mhead"><h3 id="t5c-h">Term 5 so far</h3>' + U.segs('rsView', [['chart', 'Chart'], ['table', 'Table']], view.chart, 'Show Term 5 marks as') + '</div>' +
      '<p class="vz-sub">Weighted marks by component, out of 100. The end-term exam is worth up to ' + Dd.institute.endTermMaxWeight + '% and comes later.</p>';
    if (view.chart === 'table') {
      return h + '<div class="scrollx"><table class="dt"><caption class="vh">Term 5 weighted marks by component</caption><thead><tr><th scope="col">Course</th>' + used.map(function (k) { return '<th scope="col" class="num">' + SERIES[k[0]][0] + '</th>'; }).join('') + '<th scope="col" class="num">Total</th></tr></thead><tbody>' +
        cs.map(function (c) { var t = totals(c); return '<tr><th scope="row">' + esc(c.name) + '</th>' + used.map(function (k) { var x = c.components.filter(function (y) { return y.id === k[0]; })[0]; return '<td class="num">' + (x && x.published ? weighted(x).toFixed(2) : '–') + '</td>'; }).join('') + '<td class="num">' + t.total.toFixed(2) + ' of ' + t.weight + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    }
    var grow = C.vzGrow('t5');
    h += '<ul class="vz-legend" aria-label="Key">' + used.map(function (k) { return '<li><i style="--c:var(' + SERIES[k[0]][1] + ')"></i>' + SERIES[k[0]][0] + '</li>'; }).join('') + '</ul><div class="vz-rows">';
    h += cs.map(function (c) {
      var t = totals(c);
      return '<button type="button" class="vz-row" data-act="rsRow" data-row="' + c.id + '" data-value="' + t.total.toFixed(2) + '"><span class="vz-lab"><span>' + esc(c.name) + '</span><span class="v">' + t.total.toFixed(2) + ' of ' + t.weight + '</span></span>' +
        '<span class="vz-track" aria-hidden="true"><span class="vz-fill' + grow + '" data-grow>' + c.components.filter(function (x) { return x.published; }).map(function (x) {
          return '<span class="vz-seg" data-seg="' + x.id + '" style="width:' + weighted(x) + '%;--c:var(' + SERIES[x.id][1] + ')"></span>';
        }).join('') + '</span></span></button>';
    }).join('');
    return h + '</div><p class="vz-read" data-readout aria-live="polite">Tap, hover or focus a course to see what each part is worth.</p></section>';
  }
  function t3Chart(cs) {
    var g = tgpa('t3'), grow = C.vzGrow('t3');
    var rows = cs.slice().sort(function (a, b) { return totals(b).total - totals(a).total; });
    return '<section class="vz" data-chart="t3" aria-labelledby="t3c-h"><h3 id="t3c-h">Term 3 · TGPA ' + (g == null ? '–' : g.toFixed(2)) + ' of 8</h3><p class="vz-sub">Course totals out of 100, highest first. ' + cs.length + ' courses, ' + cs.reduce(function (a, c) { return a + c.credits; }, 0) + ' credits.</p><div class="vz-rows">' +
      rows.map(function (c) { var t = totals(c); return '<div class="vz-row static" data-row="' + c.id + '" data-value="' + t.total.toFixed(2) + '"><span class="vz-lab"><span>' + esc(c.name) + '</span><span class="v">' + t.total.toFixed(2) + ' · ' + grade(t.total)[0] + '</span></span><span class="vz-track" aria-hidden="true"><span class="vz-seg' + grow + '" data-grow style="width:' + t.total + '%;--c:var(--viz-indigo)"></span></span></div>'; }).join('') +
      '</div></section>';
  }
  /* ---------- what-if (batch 2): expected project and end-term marks -> projected grades and TGPA.
     Only published marks count as known; an entered but unpublished mark is treated as still to come. ---------- */
  function projected(c) {
    var known = 0, extra = 0, endPart = 0;
    c.components.forEach(function (x) {
      if (x.published) known += weighted(x);
      else if (x.id === 'proj') extra += wi.proj / 20 * x.weight;
      else if (x.id === 'end') { endPart = wi.end / 60 * x.weight; extra += endPart; }
    });
    var total = known + extra;
    return { c: c, known: known, total: total, endPart: endPart, grade: grade(total), endOpen: c.components.some(function (x) { return x.id === 'end' && !x.published; }) };
  }
  function wiRows() { return courses.filter(function (c) { return c.term === 't5'; }).map(projected); }
  function wiTgpa(rows) { var p = 0, cr = 0; rows.forEach(function (r) { p += r.grade[1] * r.c.credits; cr += r.c.credits; }); return cr ? p / cr : 0; }
  function wiTip(rows) {
    var best = null;
    rows.forEach(function (r) {
      if (!r.endOpen) return;
      var i = SCALE.indexOf(r.grade); if (i <= 0) return;
      var next = SCALE[i - 1], gap = next[2] - r.total, need = Math.ceil((next[2] - (r.total - r.endPart)) / 40 * 60);
      if (gap > 0 && need <= 60 && (!best || gap < best.gap)) best = { r: r, gap: gap, next: next, need: need };
    });
    if (!best) return 'Every course is as high as these marks can take it.';
    return '<strong>' + esc(best.r.c.name) + ' is ' + best.gap.toFixed(2) + ' marks short of an ' + best.next[0] + '.</strong> Score ' + best.need + ' of 60 in its end-term, not ' + wi.end + ', to reach ' + best.next[2] + '.';
  }
  function wiOut() {
    var rows = wiRows(), g = wiTgpa(rows), t3 = tgpa('t3');
    var h = '<div class="wi-big"><span>Projected Term 5 TGPA</span><b class="mono" data-tgpa>' + g.toFixed(2) + ' of 8</b><span>' + (t3 == null ? '' : 'Term 3 was ' + t3.toFixed(2) + '. This plan ' + (g >= t3 ? 'adds ' : 'is ') + Math.abs(g - t3).toFixed(2) + (g >= t3 ? '.' : ' lower.')) + '</span></div>';
    h += '<ul class="vz-legend" aria-label="Key"><li><i style="--c:var(--viz-indigo)"></i>Published so far</li><li><i style="--c:var(--viz-teal)"></i>If you score the marks above</li></ul><div class="vz-rows">';
    h += rows.map(function (r) {
      return '<div class="vz-row static" data-proj-row="' + r.c.id + '"><span class="vz-lab"><span>' + esc(r.c.name) + '</span><span class="v">' + r.total.toFixed(2) + ' · ' + r.grade[0] + '</span></span><span class="vz-track" aria-hidden="true"><span class="vz-fill"><span class="vz-seg" style="width:' + r.known + '%;--c:var(--viz-indigo)"></span>' + (r.total - r.known > 0.01 ? '<span class="vz-seg" style="width:' + (r.total - r.known) + '%;--c:var(--viz-teal)"></span>' : '') + '</span><span class="vz-tick" style="left:calc(75% - 1px)"></span></span></div>';
    }).join('');
    return h + '</div><p class="vz-read" data-tip>' + wiTip(rows) + ' The tick marks 75, where an A starts.</p>';
  }
  function whatIf() {
    var sl = function (id, k, label, max, v) { return '<div class="wi-sl"><label class="vz-lab" for="' + id + '"><span>' + label + '</span><span class="v" data-wi-val="' + k + '">' + v + ' of ' + max + '</span></label><input type="range" id="' + id + '" class="vz-scrub" min="0" max="' + max + '" step="1" value="' + v + '" data-m="results" data-k="' + k + '"></div>'; };
    return '<section class="vz" data-whatif aria-labelledby="wi-h"><h3 id="wi-h">What if I score…</h3><p class="vz-sub">Pick the marks you expect in the parts still to come. Published marks stay as they are.</p><div class="wi-sliders">' +
      sl('wi-proj', 'wiProj', 'Project and presentation', 20, wi.proj) + sl('wi-end', 'wiEnd', 'End-term exam', 60, wi.end) + '</div><div data-wi-out aria-live="polite">' + wiOut() + '</div><p class="vz-sub">A planning aid, not a prediction. Grade cut-offs are sample values.</p></section>';
  }
  /* ---------- exam schedule (FIX-04). Dates, rooms and seats are SAMPLE values. ---------- */
  var EXAMS = [['IB-B', '2026-12-14', '10:00', '12:00'], ['MA G1', '2026-12-15', '10:00', '12:00'], ['B2B G2', '2026-12-15', '14:30', '16:30'], ['FRM G1', '2026-12-16', '10:00', '12:00'], ['BM&IMC G1', '2026-12-17', '10:00', '12:00'], ['VA&AI G1', '2026-12-18', '10:00', '12:00'], ['AIM', '2026-12-19', '10:00', '12:00']];
  function examsView() {
    var mine = EXAMS.filter(function (e) { return Dd.enrolled(Dd.me, e[0]); });
    var low = window.DigiiTimetable ? window.DigiiTimetable.attendance(Dd.me).filter(function (r) { return r.low; }) : [];
    var h = '<section class="stack" aria-labelledby="ex-h"><h3 id="ex-h">Term 5 end-term exams</h3><p class="pm" style="margin:0">Sample schedule. The exam cell publishes the final timetable and seating.</p><ul class="ex-list">' +
      mine.map(function (e) { var u = Dd.unit(e[0]); return '<li data-exam="' + esc(e[0]) + '"><span class="mono ex-d">' + esc(Dd.fmtDay(Dd.fromKey(e[1]))) + ' · ' + e[2] + '–' + e[3] + '</span><strong>' + esc(u.name) + '</strong><span class="pm">1st Batch Hall · Seat B-14</span></li>'; }).join('') + '</ul>';
    h += '<div><button type="button" class="btn btn-s" data-act="rsTicket" aria-expanded="' + view.ticket + '" aria-controls="ex-ticket">' + (view.ticket ? 'Hide hall ticket status' : 'View hall ticket status') + '</button></div>';
    if (view.ticket) h += '<div class="notice amber" id="ex-ticket"><strong>Not yet issued.</strong> Hall tickets are issued on Thu 10 Dec, once fees and attendance are cleared (sample date).' + (low.length ? ' Attendance is below ' + Dd.institute.attendanceBar + '% in ' + low.map(function (r) { return r.c.label; }).join(', ') + '. Talk to the exam cell before then.' : '') + '</div>';
    return h + '</section>';
  }

  function studentTab() {
    var openForms = window.DigiiFeedback ? window.DigiiFeedback.openFor(Dd.me).length : 0;
    var h = '<div class="mhead"><h2 class="sw-h2">Results</h2></div>' + U.segs('rsSub', [['marks', 'Marks'], ['exams', 'Exams'], ['feedback', 'Course feedback', openForms || null]], view.sub, 'Results sections');
    if (view.sub === 'feedback') return h + (window.DigiiFeedback ? window.DigiiFeedback.studentView() : '');
    if (view.sub === 'exams') return h + examsView();
    h += U.segs('rsTerm', [['t5', 'Term 5 (now)'], ['t3', 'Term 3']], view.term, 'Choose a term');
    var cs = courses.filter(function (c) { return c.term === view.term; });
    h += view.term === 't3' ? t3Chart(cs) : t5Chart(cs) + whatIf();
    h += '<div><button type="button" class="btn btn-s" data-act="rsAll" aria-pressed="' + view.all + '">' + (view.all ? 'Collapse all courses' : 'Show every breakdown') + '</button></div><div class="mlist">' + cs.map(card).join('') + '</div>';
    h += '<details class="box"><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600">How grades are worked out</summary><p class="pm">Weighted marks = marks ÷ maximum × weight. They add up to the total out of 100. Grade scale (8 points, sample cut-offs): ' + SCALE.map(function (s) { return s[0] + ' ' + s[1] + (s[2] ? ' (' + s[2] + '+)' : ''); }).join(' · ') + '. TGPA is the credit-weighted average of grade points.</p></details>';
    return h;
  }

  function facultyTab() {
    var fid = Dd.persona(), mine = courses.filter(function (c) { return teachesC(fid, c); });
    var h = '<div class="mhead"><h3>Marks and queries</h3></div>' + U.personaSelect() + (mine.length ? '' : '<p class="muted" style="margin:0">No courses with marks for this faculty member.</p>') + '<div class="mlist">' + mine.map(function (c) {
      var pend = c.components.filter(function (x) { return x.score != null && !x.published; });
      return '<div class="post"><div class="pt">' + esc(c.name) + '</div><p class="pm">' + (c.term === 't5' ? 'Term 5' : 'Term 3') + ' · ' + (c.term === 't5' ? Dd.studentsOf(c.unit).length : Dd.students.filter(function (s) { return s.year === 2; }).length) + ' students</p>' +
        (pend.length ? '<p style="margin:0">' + pend.map(function (x) { return x.name; }).join(', ') + ' entered, not yet visible to students.</p><div><button type="button" class="btn btn-p" data-act="rsPublish" data-id="' + c.id + '">Publish ' + esc(pend.map(function (x) { return x.name.toLowerCase(); }).join(', ')) + '</button></div>' : '<p class="pm">Everything entered is published.</p>') + '</div>';
    }).join('') + '</div>';
    var open = queries.filter(function (q) { return q.status === 'open' && teachesC(fid, byId(q.course)); });
    var done = queries.filter(function (q) { return q.status !== 'open' && teachesC(fid, byId(q.course)); });
    h += '<div class="sec-t">Open marks queries · ' + open.length + '</div>' + (open.length ? '<div class="mlist">' + open.map(function (q) {
      var c = byId(q.course), x = c.components.filter(function (y) { return y.id === q.comp; })[0], a = ans[q.id] || { mark: '', text: '', err: '' };
      return '<div class="post stack"><div class="pt">' + esc(c.name) + ' · ' + x.name + '</div><p class="pm">' + esc(Dd.student(q.student).name) + ' · current mark ' + x.score + ' of ' + x.max + ' · ' + esc(Dd.fmtDateTime(new Date(q.at))) + '</p><p>“' + esc(q.text) + '”</p>' + U.err(a.err) +
        U.field('ra-mark-' + q.id, 'Revised mark (out of ' + x.max + ')', '<input id="ra-mark-' + q.id + '" class="inp mono" type="number" min="0" max="' + x.max + '" step="0.5" inputmode="decimal" data-m="results" data-k="mark" data-id="' + q.id + '" value="' + esc(a.mark) + '">', 'Leave empty if the mark stays the same.') +
        U.field('ra-text-' + q.id, 'Answer to the student', '<textarea id="ra-text-' + q.id + '" class="inp" rows="2" style="padding:8px 12px" data-m="results" data-k="text" data-id="' + q.id + '">' + esc(a.text) + '</textarea>') +
        '<div class="rowflex"><button type="button" class="btn btn-p" data-act="raUphold" data-id="' + q.id + '">Revise the mark</button><button type="button" class="btn btn-s" data-act="raExplain" data-id="' + q.id + '">Keep the mark and explain</button></div></div>';
    }).join('') + '</div>' : '<p class="muted" style="margin:0">No open queries.</p>');
    if (done.length) h += '<div class="sec-t">Answered</div><div class="mlist">' + done.map(function (q) { var c = byId(q.course); return '<div class="post"><div class="pt">' + esc(c.name) + '</div><p class="pm">' + (q.status === 'upheld' ? 'Revised ' + q.oldScore + ' → ' + q.newScore : 'Explained, no change') + ' · ' + esc(q.answer) + '</p></div>'; }).join('') + '</div>';
    return h;
  }

  function sendQuery() {
    var t = qd.text.trim(), c = byId(qd.course), x = c.components.filter(function (y) { return y.id === qd.comp; })[0];
    if (t.length < 10) { qd.err = 'Say what should be rechecked, in at least 10 characters.'; return C.rerender(); }
    var q = { id: 'Q' + (queries.length + 1), course: c.id, comp: x.id, student: Dd.me, text: t, status: 'open', at: Dd.now().toISOString() };
    queries.push(q); qd = null;
    if (teachesC(Dd.persona(), c)) C.notify('faculty', 'Marks query: ' + c.name + ' (' + x.name + ') from ' + C.profile().name, 'go:results');
    C.flash('student', 'Query sent to ' + fname(c) + '.' + (teachesC(Dd.persona(), c) ? '' : ' (In this demo, set "Teaching as" in the faculty pane to ' + fname(c) + ' to answer it.)'));
    C.rerender();
  }
  function answer(id, uphold) {
    var q = queries.filter(function (y) { return y.id === id; })[0], a = ans[id] || { mark: '', text: '' }, c = byId(q.course), x = c.components.filter(function (y) { return y.id === q.comp; })[0];
    var text = (a.text || '').trim();
    if (text.length < 5) { ans[id] = Object.assign(a, { err: 'Write an answer the student will see.' }); return C.rerender(); }
    if (uphold) {
      var m = parseFloat(a.mark);
      if (isNaN(m) || m < 0 || m > x.max) { ans[id] = Object.assign(a, { err: 'Enter a revised mark between 0 and ' + x.max + '.' }); return C.rerender(); }
      if (m === x.score) { ans[id] = Object.assign(a, { err: 'That is the current mark. Use "Keep the mark and explain".' }); return C.rerender(); }
      q.oldScore = x.score; q.newScore = m; x.score = m; q.status = 'upheld';
    } else q.status = 'explained';
    q.answer = text; delete ans[id];
    C.notify('student', 'Your marks query on ' + c.name + ' was answered' + (uphold ? ': ' + q.oldScore + ' → ' + q.newScore : ''), 'go:results');
    C.flash('faculty', 'Answer sent to the student.');
    C.rerender();
  }

  /* The readout follows focus, hover and taps without redrawing, so focus stays put. */
  var lastSeg = null;
  function readout(row, text) { var box = row.closest('[data-chart]'), r = box && box.querySelector('[data-readout]'); if (r) r.textContent = text; }
  document.addEventListener('click', function (e) { lastSeg = e.target.closest ? e.target.closest('[data-seg]') : null; }, true);
  document.addEventListener('focusin', function (e) { var row = e.target.closest && e.target.closest('[data-chart="t5"] [data-row]'); if (row) { var c = byId(row.dataset.row); if (c) readout(row, rowText(c)); } });
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || !e.target.closest) return;
    var row = e.target.closest('[data-chart="t5"] [data-row]'); if (!row) return;
    var c = byId(row.dataset.row), sg = e.target.closest('[data-seg]'), x = sg && c && c.components.filter(function (y) { return y.id === sg.dataset.seg; })[0];
    if (c) readout(row, x ? segText(c, x) : rowText(c));
  });

  window.DigiiResults = { exams: function () { return EXAMS.filter(function (e) { return Dd.enrolled(Dd.me, e[0]); }).map(function (e) { return { unit: e[0], date: e[1], start: e[2], end: e[3], room: '1st Batch Hall', seat: 'B-14' }; }); }, all: function () { return courses; }, course: byId, totals: totals, grade: grade, tgpa: tgpa, queries: function () { return queries.slice(); } };
  C.register({
    id: 'results',
    tabs: { student: [['results', 'Results', 20]], faculty: [['results', 'Results', 57]] },
    render: function (role) { return role === 'faculty' ? facultyTab() : studentTab(); },
    go: function (role, sub) { if (role === 'student') view.sub = sub === 'feedback' || sub === 'exams' ? sub : 'marks'; },
    actions: {
      rsSub: function (el) { view.sub = el.dataset.v; C.rerender(); },
      rsView: function (el) { view.chart = el.dataset.v; C.rerender(); },
      rsTicket: function () { view.ticket = !view.ticket; C.rerender(); },
      rsRow: function (el) { var c = byId(el.dataset.row), seg = lastSeg && el.contains(lastSeg) ? lastSeg.dataset.seg : null, x = seg && c.components.filter(function (y) { return y.id === seg; })[0]; readout(el, x ? segText(c, x) : rowText(c)); },
      rsTerm: function (el) { view.term = el.dataset.v; qd = null; C.rerender(); },
      rqOpen: function (el) { qd = { course: el.dataset.id, comp: el.dataset.comp, text: '', err: '' }; C.rerender(); var t = document.getElementById('rq-text'); if (t) t.focus(); },
      rqClose: function () { qd = null; C.rerender(); },
      rsToggle: function (el) { var id = el.dataset.id; view.open[id] = !(view.all || view.open[id]); if (view.all && !view.open[id]) { view.all = false; courses.forEach(function (c) { if (c.term === view.term && c.id !== id) view.open[c.id] = true; }); } C.rerender(); },
      rsAll: function () { view.all = !view.all; view.open = {}; C.rerender(); },
      rqSend: sendQuery,
      raUphold: function (el) { answer(el.dataset.id, true); },
      raExplain: function (el) { answer(el.dataset.id, false); },
      rsPublish: function (el) { var c = byId(el.dataset.id); c.components.forEach(function (x) { if (x.score != null) x.published = true; }); if (c.unit && Dd.enrolled(Dd.me, c.unit)) C.notify('student', 'New marks published: ' + c.name, 'go:results'); C.flash('faculty', 'Published to students.'); C.rerender(); }
    },
    input: function (el) {
      if (el.dataset.k === 'wiProj' || el.dataset.k === 'wiEnd') {
        var k = el.dataset.k === 'wiProj' ? 'proj' : 'end', box = el.closest('[data-whatif]');
        wi[k] = Math.max(0, Math.min(k === 'proj' ? 20 : 60, +el.value || 0));
        if (box) { box.querySelector('[data-wi-val="' + el.dataset.k + '"]').textContent = wi[k] + ' of ' + (k === 'proj' ? 20 : 60); box.querySelector('[data-wi-out]').innerHTML = wiOut(); }
        return;
      }
      if (el.dataset.k === 'q') { if (qd) qd.text = el.value; return; }
      var id = el.dataset.id; ans[id] = ans[id] || { mark: '', text: '', err: '' }; ans[id][el.dataset.k] = el.value;
    },
    search: function (q) {
      return courses.filter(function (c) { return c.name.toLowerCase().indexOf(q) !== -1; }).map(function (c) {
        var t = totals(c); return { group: 'Results', key: 'R-' + c.id, title: c.name, sub: (c.term === 't5' ? 'Term 5' : 'Term 3') + ' · ' + (t.complete ? 'Grade ' + grade(t.total)[0] : 'in progress'), link: 'go:results' };
      });
    },
    reset: reset
  });
})();
