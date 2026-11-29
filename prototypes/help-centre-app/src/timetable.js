/* Sprint 3: timetable that updates itself (TT-01), holiday highlight (TT-02) and attendance by course (ADD-03).
   Every session maps a course to its faculty and, through enrolment, to its students; a faculty change
   reaches exactly the enrolled students. Attendance bar is XIME's: absence may not exceed 15%, so 85%. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var BAR = Dd.institute.attendanceBar;
  var ME_FAC = 'meera';
  var overrides, log, view, edit;
  function reset() { overrides = {}; log = []; view = { week: 0 }; edit = null; }
  reset();

  function mins(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function at(dateKey, t) { var d = Dd.fromKey(dateKey); var m = mins(t); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d; }
  function cname(id) { var c = Dd.course(id); return c ? c.name : id; }

  /* The occurrences one viewer sees on one date. who: {student:id} or {faculty:id}. */
  function dayItems(date, who) {
    var k = Dd.dateKey(date), hol = Dd.holidayOn(date), out = [];
    var mine = function (s) { return who.student ? Dd.enrolled(who.student, s.course) : s.faculty === who.faculty; };
    Dd.sessions.forEach(function (s) {
      if (s.day !== date.getDay() || !mine(s) || hol) return;
      var key = s.id + '@' + k, ov = overrides[key];
      if (!ov) out.push({ s: s, key: key, start: s.start, end: s.end, room: s.room, state: 'normal' });
      else if (ov.type === 'cancel') out.push({ s: s, key: key, start: s.start, end: s.end, room: s.room, state: 'cancelled', ov: ov });
      else if (ov.date !== k) out.push({ s: s, key: key, start: s.start, end: s.end, room: s.room, state: 'movedOut', ov: ov });
      else out.push({ s: s, key: key, start: ov.start, end: ov.end, room: ov.room, state: 'changed', ov: ov, from: k });
    });
    Object.keys(overrides).forEach(function (key) {
      var ov = overrides[key]; if (ov.type !== 'move' || ov.date !== k) return;
      var p = key.split('@'); if (p[1] === k) return;
      var s = Dd.sessions.filter(function (x) { return x.id === p[0]; })[0];
      if (s && mine(s)) out.push({ s: s, key: key, start: ov.start, end: ov.end, room: ov.room, state: 'changed', ov: ov, from: p[1] });
    });
    return { date: date, key: k, holiday: hol, items: out.sort(function (a, b) { return mins(a.start) - mins(b.start); }) };
  }
  function slotHtml(it, showFaculty) {
    var c = Dd.course(it.s.course), cls = it.state === 'cancelled' || it.state === 'movedOut' ? ' cx' : it.state === 'changed' ? ' chg' : '';
    var h = '<div class="slot' + cls + '"><span class="mono" style="font-size:12px">' + it.start + '–' + it.end + '</span><strong>' + esc(c.name) + '</strong><span class="pm">' + esc(it.room) + (showFaculty ? ' · ' + esc(Dd.facultyName(c.faculty)) : '') + '</span>';
    if (it.state === 'cancelled') h += '<span><span class="ctag urgent">Cancelled</span> <span class="pm">Reason: ' + esc(it.ov.reason) + '</span></span>';
    if (it.state === 'movedOut') h += '<span class="pm">Moved to ' + esc(Dd.fmtDay(Dd.fromKey(it.ov.date))) + ', ' + it.ov.start + ' (' + esc(it.ov.room) + ')</span>';
    if (it.state === 'changed') h += '<span><span class="ctag changed">Changed</span> <span class="pm">' + (it.from !== it.ov.date ? 'Moved from ' + esc(Dd.fmtDay(Dd.fromKey(it.from))) + ', ' + it.s.start + '. ' : 'New time or room. ') + 'Reason: ' + esc(it.ov.reason) + '</span></span>';
    return h + '</div>';
  }
  function dayCard(d, showFaculty) {
    var today = Dd.dateKey(Dd.now()) === d.key;
    var h = '<section class="day' + (d.holiday ? ' hol' : '') + (today ? ' today' : '') + '" data-day="' + d.key + '" aria-label="' + esc(Dd.fmtDay(d.date)) + '"><div class="dh"><span>' + esc(Dd.fmtDay(d.date)) + '</span>' + (today ? '<span class="ctag news">Today</span>' : '') + '</div>';
    if (d.holiday) return h + '<div><span class="ctag event">Holiday: ' + esc(d.holiday.name) + '</span></div><p class="pm" style="margin:0">No classes.</p></section>';
    return h + (d.items.length ? d.items.map(function (it) { return slotHtml(it, showFaculty); }).join('') : '<p class="pm" style="margin:0">No classes.</p>') + '</section>';
  }

  /* attendance with integer maths: need x so that 100(a+x) >= BAR(h+x) */
  function att(sid) {
    var rec = Dd.attendance[sid] || {};
    return Dd.coursesOf(sid).map(function (c) {
      var r = rec[c.id] || [0, 0], h = r[0], a = r[1], pct = h ? Math.round(1000 * a / h) / 10 : 100;
      var low = 100 * a < BAR * h;
      return { c: c, held: h, attended: a, pct: pct, low: low,
        need: low ? Math.ceil((BAR * h - 100 * a) / (100 - BAR)) : 0,
        canMiss: low ? 0 : Math.floor((100 * a - BAR * h) / BAR) };
    });
  }
  function attTable(sid) {
    var rows = att(sid);
    return '<section class="stack" aria-labelledby="att-h"><div class="mhead"><h3 id="att-h">Attendance · ' + esc(Dd.batches[2].term) + '</h3><span class="pm">Minimum ' + BAR + '% in each course</span></div><div class="mlist" role="list">' +
      rows.map(function (r) {
        return '<div class="post" role="listitem"><div class="pt">' + esc(r.c.name) + '</div><div class="bar"><div class="meter' + (r.low ? ' low' : '') + '" aria-hidden="true"><i style="width:' + Math.min(100, r.pct) + '%"></i></div><span class="mono">' + r.pct.toFixed(1) + '%</span></div><p class="pm">Attended ' + r.attended + ' of ' + r.held + ' classes</p><p style="margin:0">' +
          (r.low ? '<span class="ctag warn">Below ' + BAR + '%</span> Attend the next ' + r.need + ' classes to get back to ' + BAR + '%.' : (r.canMiss ? '<span class="ctag ok">On track</span> You can miss ' + r.canMiss + ' more and stay at ' + BAR + '% or above.' : '<span class="ctag warn">At the limit</span> Missing one more class takes you below ' + BAR + '%.')) + '</p></div>';
      }).join('') + '</div><p class="help">Counts are sample data for this prototype. Absence for illness or official work still counts towards the ' + (100 - BAR) + '% limit.</p></section>';
  }

  function nextClass(sid) {
    var n = Dd.now();
    for (var i = 0; i < 14; i++) {
      var d = dayItems(Dd.addDays(Dd.day0(n), i), { student: sid });
      for (var j = 0; j < d.items.length; j++) { var it = d.items[j]; if ((it.state === 'normal' || it.state === 'changed') && at(d.key, it.start) > n) return { it: it, d: d }; }
    }
    return null;
  }

  function studentTab() {
    var ws = Dd.addDays(Dd.weekStart(Dd.now()), 7 * view.week), sid = Dd.me;
    var h = '<div class="mhead"><h3>Timetable</h3><span class="pm">' + esc(Dd.batches[2].name + ' · ' + Dd.batches[2].term) + '</span></div>';
    var mine = log.filter(function (l) { return l.recipients.indexOf(sid) !== -1; }).slice(-3).reverse();
    if (mine.length) h += '<div class="notice amber" role="status"><strong>Recent changes</strong><ul style="margin:4px 0 0;padding-left:18px">' + mine.map(function (l) { return '<li>' + esc(l.text) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="rowflex"><button type="button" class="btn btn-s" data-act="ttWeek" data-v="-1">Previous week</button><button type="button" class="btn btn-s" data-act="ttWeek" data-v="0"' + (view.week === 0 ? ' aria-pressed="true"' : '') + '>This week</button><button type="button" class="btn btn-s" data-act="ttWeek" data-v="1">Next week</button></div>';
    h += '<p class="pm" style="margin:0">Week of ' + esc(Dd.fmtDay(ws)) + '</p><div class="mlist">';
    for (var i = 0; i < 6; i++) { var d = dayItems(Dd.addDays(ws, i), { student: sid }); if (i < 5 || d.items.length) h += dayCard(d, true); }
    return h + '</div>' + attTable(sid);
  }

  function facultyTab() {
    var n = Dd.day0(Dd.now()), rows = [];
    for (var i = 0; i < 14; i++) {
      var d = dayItems(Dd.addDays(n, i), { faculty: ME_FAC });
      if (d.holiday) { if (Dd.sessions.some(function (s) { return s.faculty === ME_FAC && s.day === d.date.getDay(); })) rows.push('<div class="post"><div class="ph"><strong>' + esc(Dd.fmtDay(d.date)) + '</strong><span class="ctag event">Holiday: ' + esc(d.holiday.name) + '</span></div><p class="pm">No classes.</p></div>'); continue; }
      d.items.forEach(function (it) {
        var editable = it.state !== 'movedOut';
        rows.push('<div class="post"><div class="ph"><strong>' + esc(Dd.fmtDay(Dd.fromKey(d.key))) + '</strong></div>' + slotHtml(it, false) + '<p class="pm">' + Dd.studentsOf(it.s.course).length + ' students enrolled</p>' + (editable ? '<div><button type="button" class="btn btn-s" data-act="ttEdit" data-key="' + it.key + '">Change this class</button></div>' : '') + '</div>');
        if (edit && edit.key === it.key) rows.push(editForm(it));
      });
    }
    return '<div class="mhead"><h3>Your classes · next 2 weeks</h3></div><p class="help" style="margin:0">A change reaches only the students enrolled in that course, with your reason.</p><div class="mlist">' + rows.join('') + '</div>';
  }
  function editForm(it) {
    var e = edit, c = Dd.course(it.s.course);
    var h = '<div class="box stack" aria-label="Change ' + esc(c.name) + '">' + U.err(e.err);
    h += U.field('tt-action', 'What do you want to do?', U.select('tt-action', 'timetable', 'action', [['move', 'Move it to another time or room'], ['cancel', 'Cancel this class']], e.action));
    if (e.action === 'move') {
      h += U.field('tt-date', 'New date', U.input('tt-date', 'timetable', 'date', e.date, ' type="date"'));
      h += U.field('tt-start', 'Starts', U.input('tt-start', 'timetable', 'start', e.start, ' type="time"'));
      h += U.field('tt-end', 'Ends', U.input('tt-end', 'timetable', 'end', e.end, ' type="time"'));
      h += U.field('tt-room', 'Room', U.input('tt-room', 'timetable', 'room', e.room));
    }
    h += U.field('tt-reason', 'Reason students will see', U.input('tt-reason', 'timetable', 'reason', e.reason));
    h += '<p class="help" style="margin:0">' + Dd.studentsOf(c.id).length + ' students in ' + esc(c.name) + ' will be told.</p>';
    return h + '<div class="rowflex"><button type="button" class="btn btn-p" data-act="ttSave">Save and tell students</button><button type="button" class="btn btn-s" data-act="ttClose">Close</button></div></div>';
  }

  /* A move must not overlap any class of the same faculty member or of any student enrolled in the course. */
  function clashFor(s, key, dateK, st, en) {
    var date = Dd.fromKey(dateK), viewers = [{ faculty: s.faculty, who: Dd.facultyName(s.faculty) }].concat(Dd.studentsOf(s.course).map(function (id) { return { student: id, who: 'enrolled students' }; }));
    for (var i = 0; i < viewers.length; i++) {
      var items = dayItems(date, viewers[i]).items;
      for (var j = 0; j < items.length; j++) { var it = items[j];
        if (it.key === key || it.state === 'cancelled' || it.state === 'movedOut') continue;
        if (mins(it.start) < mins(en) && mins(st) < mins(it.end)) return { name: Dd.course(it.s.course).name, start: it.start, end: it.end, who: viewers[i].who };
      }
    }
    return null;
  }
  function save() {
    var e = edit, p = e.key.split('@'), s = Dd.sessions.filter(function (x) { return x.id === p[0]; })[0], c = Dd.course(s.course), from = Dd.fromKey(p[1]);
    var reason = e.reason.trim(), ov;
    if (reason.length < 3) { e.err = 'Give a reason students will see.'; return C.rerender(); }
    if (e.action === 'move') {
      if (!e.date) { e.err = 'Choose the new date.'; return C.rerender(); }
      var nd = Dd.fromKey(e.date), hol = Dd.holidayOn(nd), st = e.start || s.start, en = e.end || s.end;
      if (hol) { e.err = 'That day is a holiday (' + hol.name + '). Choose another day.'; return C.rerender(); }
      if (nd.getDay() === 0) { e.err = 'Classes are not held on Sundays.'; return C.rerender(); }
      if (at(e.date, st) < Dd.now()) { e.err = 'The new time is already past.'; return C.rerender(); }
      if (mins(en) <= mins(st)) { e.err = 'The class must end after it starts.'; return C.rerender(); }
      var clash = clashFor(s, e.key, e.date, st, en);
      if (clash) { e.err = 'That time clashes with ' + clash.name + ' (' + clash.start + '–' + clash.end + ') for ' + clash.who + '. Choose another time.'; return C.rerender(); }
      ov = { type: 'move', date: e.date, start: st, end: en, room: e.room.trim() || s.room, reason: reason };
    } else ov = { type: 'cancel', reason: reason };
    overrides[e.key] = ov;
    var text = c.name + ': ' + Dd.fmtDay(from) + ' ' + s.start + (ov.type === 'cancel' ? ' cancelled' : ' moved to ' + Dd.fmtDay(Dd.fromKey(ov.date)) + ' ' + ov.start + ' (' + ov.room + ')') + '. Reason: ' + reason;
    var recipients = Dd.studentsOf(c.id);
    log.push({ key: e.key, course: c.id, action: ov.type, recipients: recipients, text: text, at: Dd.now().toISOString() });
    if (recipients.indexOf(Dd.me) !== -1) C.notify('student', 'Timetable change · ' + text, 'go:tt');
    edit = null;
    C.flash('faculty', 'Saved. ' + recipients.length + ' students told.');
    C.rerender();
  }

  function homeAcademics() {
    var rows = att(Dd.me), held = 0, got = 0, low = rows.filter(function (r) { return r.low; });
    rows.forEach(function (r) { held += r.held; got += r.attended; });
    var nx = nextClass(Dd.me);
    var tile = function (k, v, sub) { return '<button type="button" class="tile go" data-act="tab" data-portal="student" data-v="tt"><span class="k">' + k + '</span><span class="v">' + v + '</span><span class="k">' + sub + '</span></button>'; };
    return '<section data-mod="timetable" aria-labelledby="acad-h"><div class="sec-t" id="acad-h">Academics · ' + esc(Dd.batches[2].term) + '</div><div class="tiles">' +
      tile('Next class', nx ? esc(nx.it.start) + ' ' + esc(Dd.fmtDay(nx.d.date) === Dd.fmtDay(Dd.now()) ? 'today' : Dd.fmtDay(nx.d.date)) : 'None this fortnight', nx ? esc(Dd.course(nx.it.s.course).name + ' · ' + nx.it.room) : 'Enjoy the break') +
      tile('Attendance', (held ? (Math.round(1000 * got / held) / 10).toFixed(1) : '0') + '%', low.length ? 'Below ' + BAR + '% in ' + low.length + (low.length === 1 ? ' course' : ' courses') : 'All courses at ' + BAR + '% or more') +
      tile('Courses', String(rows.length), 'Electives this term') + '</div></section>';
  }

  window.DigiiTimetable = { log: function () { return log.slice(); }, dayItems: dayItems, attendance: att };
  C.register({
    id: 'timetable',
    tabs: { student: [['tt', 'Timetable', 10]], faculty: [['tt', 'Timetable', 55]] },
    render: function (role) { return role === 'faculty' ? facultyTab() : studentTab(); },
    hooks: { homeAcademics: homeAcademics },
    actions: {
      ttWeek: function (el) { var v = +el.dataset.v; view.week = v === 0 ? 0 : view.week + v; C.rerender(); },
      ttEdit: function (el) { edit = { key: el.dataset.key, action: 'move', date: '', start: '', end: '', room: '', reason: '', err: '' }; C.rerender(); },
      ttClose: function () { edit = null; C.rerender(); },
      ttSave: save
    },
    input: function (el) { if (edit) edit[el.dataset.k] = el.value; },
    change: function (el) { if (!edit) return; edit[el.dataset.k] = el.value; edit.err = ''; if (el.dataset.k === 'action') C.rerender(); },
    search: function (q) {
      var seen = {};
      return Dd.coursesOf(Dd.me).filter(function (c) {
        var f = Dd.facultyName(c.faculty), rooms = Dd.sessions.filter(function (s) { return s.course === c.id; }).map(function (s) { return s.room; }).join(' ');
        return (c.id + ' ' + c.name + ' ' + f + ' ' + rooms).toLowerCase().indexOf(q) !== -1 && !seen[c.id] && (seen[c.id] = true);
      }).map(function (c) {
        var ss = Dd.sessions.filter(function (s) { return s.course === c.id; });
        return { group: 'Timetable', key: 'TT-' + c.id, title: c.name, sub: ss.map(function (s) { return Dd.DAYS[s.day] + ' ' + s.start; }).join(', ') + ' · ' + ss[0].room + ' · ' + Dd.facultyName(c.faculty), link: 'go:tt' };
      });
    },
    reset: reset
  });
})();
