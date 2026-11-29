/* Sprint 4: course feedback with a 1–5 rating on every question (FDBK-01) and a submission window
   that faculty set and can extend or close (FDBK-02). Responses are stored without the student's id
   (provisional D2: anonymous); a separate list only records who has responded, to allow one response each. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var QUESTIONS = ['The course objectives were clear', 'Classes were well organised', 'Concepts were explained clearly', 'Assessments were fair'];
  var SCALE = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];
  var forms, drafts, fd;

  function at(dayOffset, h, m) { var d = Dd.addDays(Dd.day0(Dd.now()), dayOffset); d.setHours(h, m || 0, 0, 0); return d; }
  function seedResponses(list) { return list.map(function (r) { return { ratings: r[0], comment: r[1] }; }); }
  function blankFd() { var u = Dd.unitsTaughtBy(Dd.persona())[0]; return { course: u ? u.id : '', title: '', opens: '', closes: '', err: '' }; }
  function reset() {
    forms = [
      { id: 'F1', course: 'MA G1', title: 'Marketing Analytics (G1): mid-term feedback', opens: at(-2, 9), closes: at(3, 18), respondents: ['s01', 's02', 's03', 's04'],
        responses: seedResponses([[[5, 4, 5, 4], 'Very clear explanations and useful Bloomberg sessions.'], [[4, 4, 4, 3], 'Good course but the pace is too fast.'], [[3, 2, 3, 3], 'Slides are confusing and classes start late.'], [[5, 5, 4, 4], 'Excellent faculty, really helpful.']]) },
      { id: 'F2', course: 'B2B G2', title: 'B2B Marketing (G2): mid-term feedback', opens: at(2, 9), closes: at(6, 18), respondents: [], responses: [] },
      { id: 'F3', course: 'VA&AI G1', title: 'Visual Analytics and AI Storytelling (G1): mid-term feedback', opens: at(-10, 9), closes: at(-1, 18), respondents: ['s11', 's12', 's13', 's14', 's15', 'ananya'],
        responses: seedResponses([[[5, 5, 5, 4], 'Loved the hands-on labs, very practical.'], [[4, 4, 5, 4], 'Good examples, assignments were useful.'], [[2, 2, 3, 2], 'Too much content, not enough time to practise.'], [[4, 3, 4, 4], 'Labs were good but the projector kept failing.'], [[5, 4, 5, 5], 'Best course this term!'], [[3, 3, 2, 3], 'Explanations were not clear for beginners.']]) },
      { id: 'F4', course: 'FRM G1', title: 'Financial Risk Management (G1): mid-term feedback', opens: at(-1, 9), closes: at(4, 18), respondents: ['s21'], responses: seedResponses([[[4, 4, 4, 4], 'Nice course.']]) }
    ];
    forms.forEach(function (f) { f.respondents.sort(); sortResponses(f); });
    drafts = {}; fd = blankFd();
  }
  reset();

  // Anonymity: neither list keeps submission order, so position cannot link a respondent to a response.
  function sortResponses(f) { f.responses.sort(function (a, b) { return a.comment.toLowerCase().localeCompare(b.comment.toLowerCase()) || a.ratings.join('').localeCompare(b.ratings.join('')); }); }
  function form(id) { return forms.filter(function (f) { return f.id === id; })[0] || null; }
  function state(f) { var n = Dd.now(); return n < f.opens ? 'upcoming' : n >= f.closes ? 'closed' : 'open'; }
  function cname(id) { var c = Dd.course(id); return c ? c.label : id; }
  function submit(sid, fid, ratings, comment) {
    var f = form(fid);
    if (!f) return 'Form not found.';
    if (!Dd.enrolled(sid, f.course)) return 'This form is for students of ' + cname(f.course) + '.';
    var s = state(f);
    if (s === 'upcoming') return 'This form is not open yet. It opens ' + Dd.fmtDateTime(f.opens) + '.';
    if (s === 'closed') return 'This form closed on ' + Dd.fmtDateTime(f.closes) + '.';
    if (f.respondents.indexOf(sid) !== -1) return 'You have already responded to this form.';
    if (!ratings || ratings.length !== QUESTIONS.length || ratings.some(function (r) { return !(r >= 1 && r <= 5); })) return 'Rate every question from 1 to 5.';
    f.respondents.push(sid); f.respondents.sort();
    f.responses.push({ ratings: ratings.slice(), comment: String(comment || '').trim() }); sortResponses(f);
    return '';
  }
  function mineFor(sid) { return forms.filter(function (f) { return Dd.enrolled(sid, f.course); }); }
  function openFor(sid) { return mineFor(sid).filter(function (f) { return state(f) === 'open' && f.respondents.indexOf(sid) === -1; }); }

  function formCard(f) {
    var s = state(f), done = f.respondents.indexOf(Dd.me) !== -1, d = drafts[f.id] || (drafts[f.id] = { ratings: [0, 0, 0, 0], comment: '', err: '', ok: false });
    var line = s === 'upcoming' ? '<span class="ctag news">Upcoming</span> Opens ' + esc(Dd.fmtDateTime(f.opens)) : s === 'closed' ? '<span class="ctag news">Closed</span> Closed on ' + esc(Dd.fmtDateTime(f.closes)) : '<span class="ctag ok">Open</span> Closes ' + esc(Dd.fmtDateTime(f.closes));
    var h = '<article class="post" data-form="' + f.id + '"><div class="pt">' + esc(f.title) + '</div><p class="pm">' + line + '</p>';
    if (done) return h + '<p class="notice sage" style="margin:0" role="status">' + (d.ok ? 'Thanks. ' : '') + 'Your response is recorded anonymously.</p></article>';
    if (s !== 'open') return h + '</article>';
    h += '<p class="help" style="margin:0">Anonymous: your name is not stored with your answers. 1 = strongly disagree, 5 = strongly agree.</p>' + U.err(d.err);
    QUESTIONS.forEach(function (q, i) {
      h += '<div class="stack" style="gap:4px;margin-top:6px"><span class="lbl" id="q-' + f.id + '-' + i + '">' + (i + 1) + '. ' + esc(q) + '</span><div class="sub" role="group" aria-labelledby="q-' + f.id + '-' + i + '">' +
        [1, 2, 3, 4, 5].map(function (v) { return '<button type="button" class="mchip" style="min-width:44px" data-act="fbRate" data-id="' + f.id + '" data-q="' + i + '" data-v="' + v + '" aria-pressed="' + (d.ratings[i] === v) + '" aria-label="' + v + ', ' + SCALE[v - 1] + '">' + v + '</button>'; }).join('') + '</div></div>';
    });
    h += U.field('fb-comment-' + f.id, 'Anything else? (optional)', '<textarea id="fb-comment-' + f.id + '" class="inp" rows="2" style="padding:8px 12px" data-m="feedback" data-k="comment" data-id="' + f.id + '">' + esc(d.comment) + '</textarea>');
    return h + '<div><button type="button" class="btn btn-p" data-act="fbSubmit" data-id="' + f.id + '">Submit feedback</button></div></article>';
  }
  function studentView() {
    var order = { open: 0, upcoming: 1, closed: 2 };
    var list = mineFor(Dd.me).sort(function (a, b) { return order[state(a)] - order[state(b)] || a.closes - b.closes; });
    return '<section class="stack" data-mod="feedback" aria-label="Course feedback"><p class="help" style="margin:0">Each form opens and closes at the times your faculty set.</p><div class="mlist">' + list.map(formCard).join('') + '</div></section>';
  }

  function facultyTab() {
    var fid = Dd.persona(), mine = forms.filter(function (f) { return Dd.teaches(fid, f.course); });
    var opts = Dd.unitsTaughtBy(fid).map(function (c) { return [c.id, c.label]; });
    if (opts.length && !opts.some(function (o) { return o[0] === fd.course; })) fd.course = opts[0][0];
    var h = '<div class="mhead"><h3>Course feedback</h3></div>' + U.personaSelect() + (opts.length ? '' : '<p class="muted" style="margin:0">No Term 5 courses for this faculty member.</p>') + '<section class="box stack" aria-labelledby="ff-h"><h4 id="ff-h">Create a feedback form</h4>' + U.err(fd.err);
    h += U.field('ff-course', 'Course', U.select('ff-course', 'feedback', 'f.course', opts, fd.course));
    h += U.field('ff-title', 'Title', U.input('ff-title', 'feedback', 'f.title', fd.title));
    h += U.field('ff-opens', 'Opens', U.input('ff-opens', 'feedback', 'f.opens', fd.opens, ' type="datetime-local"'));
    h += U.field('ff-closes', 'Closes', U.input('ff-closes', 'feedback', 'f.closes', fd.closes, ' type="datetime-local"'), 'Students can submit only between these times.');
    h += '<p class="help" style="margin:0">Questions: ' + QUESTIONS.map(esc).join(' · ') + ', each rated 1–5, plus an optional comment.</p><div><button type="button" class="btn btn-p" data-act="ffCreate">Create form</button></div></section>';
    h += '<div class="sec-t">Your forms</div><div class="mlist">' + mine.map(function (f) {
      var s = state(f), n = 'about ' + ((Dd.unit(f.course) || {}).size || '?');
      return '<div class="post" data-fform="' + f.id + '"><div class="pt">' + esc(f.title) + '</div><p class="pm">' + (s === 'open' ? 'Open until ' : s === 'upcoming' ? 'Opens ' + esc(Dd.fmtDateTime(f.opens)) + ', closes ' : 'Closed ') + esc(Dd.fmtDateTime(f.closes)) + ' · ' + f.responses.length + ' of ' + n + ' replied</p>' +
        (s !== 'closed' ? '<div class="rowflex"><button type="button" class="btn btn-s" data-act="ffExtend" data-id="' + f.id + '">Extend by 1 day</button><button type="button" class="btn btn-s" data-act="ffCloseNow" data-id="' + f.id + '">Close now</button></div>' : '') +
        (window.DigiiAnalytics ? window.DigiiAnalytics.summary(f) : '') + '</div>';
    }).join('') + '</div>';
    return h;
  }
  function create() {
    var t = fd.title.trim(), o = fd.opens ? new Date(fd.opens) : null, c = fd.closes ? new Date(fd.closes) : null;
    if (t.length < 5) { fd.err = 'Give the form a title of at least 5 characters.'; return C.rerender(); }
    if (!o || !c || isNaN(o) || isNaN(c)) { fd.err = 'Set when the form opens and closes.'; return C.rerender(); }
    if (c <= o) { fd.err = 'The form must close after it opens.'; return C.rerender(); }
    if (c <= Dd.now()) { fd.err = 'The closing time is already past.'; return C.rerender(); }
    var f = { id: 'F' + (forms.length + 1), course: fd.course, title: t, opens: o, closes: c, respondents: [], responses: [] };
    forms.push(f);
    if (Dd.enrolled(Dd.me, f.course)) C.notify('student', 'Course feedback: ' + t + ' (opens ' + Dd.fmtDateTime(o) + ')', 'go:results:feedback');
    fd = blankFd(); C.flash('faculty', 'Form created.'); C.rerender();
  }

  window.DigiiFeedback = { forms: function () { return forms; }, form: form, state: state, submit: submit, openFor: openFor, studentView: studentView, QUESTIONS: QUESTIONS };
  C.register({
    id: 'feedback',
    tabs: { faculty: [['feedback', 'Feedback', 58]] },
    render: function () { return facultyTab(); },
    actions: {
      fbRate: function (el) { var d = drafts[el.dataset.id]; d.ratings[+el.dataset.q] = +el.dataset.v; d.err = ''; C.rerender(); },
      fbSubmit: function (el) {
        var id = el.dataset.id, d = drafts[id], err = submit(Dd.me, id, d.ratings.some(function (r) { return !r; }) ? [] : d.ratings, d.comment);
        if (err) { d.err = err; return C.rerender(); }
        d.ok = true; d.ratings = [0, 0, 0, 0]; d.comment = ''; C.rerender();
      },
      ffCreate: create,
      ffExtend: function (el) { var f = form(el.dataset.id); f.closes = new Date(f.closes.getTime() + 86400000); if (Dd.enrolled(Dd.me, f.course)) C.notify('student', 'Feedback deadline extended: ' + f.title + ' now closes ' + Dd.fmtDateTime(f.closes), 'go:results:feedback'); C.rerender(); },
      ffCloseNow: function (el) { var f = form(el.dataset.id); f.closes = Dd.now(); if (f.opens > f.closes) f.opens = f.closes; C.rerender(); }
    },
    input: function (el) { var k = el.dataset.k; if (k.indexOf('f.') === 0) fd[k.slice(2)] = el.value; else if (drafts[el.dataset.id]) drafts[el.dataset.id].comment = el.value; },
    change: function (el) { var k = el.dataset.k; if (k.indexOf('f.') === 0) { fd[k.slice(2)] = el.value; fd.err = ''; } },
    todos: function () {
      return openFor(Dd.me).map(function (f) { return '<div class="todo-i"><div><strong>Course feedback</strong> ' + esc(f.title) + ' · closes ' + esc(Dd.fmtDateTime(f.closes)) + '</div><div class="rowflex"><button type="button" class="btn btn-s" data-act="open" data-portal="student" data-id="go:results:feedback">Give feedback</button></div></div>'; });
    },
    search: function (q) {
      return mineFor(Dd.me).filter(function (f) { return f.title.toLowerCase().indexOf(q) !== -1; }).map(function (f) { return { group: 'Results', key: 'FB-' + f.id, title: f.title, sub: 'Course feedback · ' + state(f), link: 'go:results:feedback' }; });
    },
    reset: reset
  });
})();
