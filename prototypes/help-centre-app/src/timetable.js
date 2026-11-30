/* Personal timetable from the Term 5 sheet (TT-01, TT-02, ADD-03).
   Students see only their own periods: their section's IB (or BA courses), the groups of the electives they chose,
   and common periods for their section. Tapping a period opens a details popup.
   Faculty move a class to the next free slot, pick another free time, cancel, or add a session; only the students in
   that course group are told. A slot is free only when no section has anything then (so no student can clash),
   it is not a holiday, a Sunday or the lunch break, and it is still ahead. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var BAR = Dd.institute.attendanceBar, HORIZON = 14;
  var WEEKDAY = Dd.slots.weekday.map(function (s) { return { id: s[0], start: s[1], end: s[2] }; });
  var SAT_ALL = Dd.slots.saturday.map(function (s) { return { id: s[0], start: s[1], end: s[2] }; });
  var SATURDAY = SAT_ALL.filter(function (s) { return s.id !== 'a5'; });
  var ACTIVE = { normal: 1, movedIn: 1, added: 1 };
  var overrides, added, log, view, fac, seq;
  function blankFac() { return { view: null, open: null, mode: 'next', choice: '', pick: '', reason: '', err: '', addUnit: '', addSlot: '', addReason: '', addErr: '' }; }
  function reset() { overrides = {}; added = []; log = []; seq = 1; view = { as: Dd.me, week: 0, day: null, mode: null, popup: null, miss: 1 }; fac = blankFac(); }
  reset();

  function mins(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function at(k, t) { var d = Dd.fromKey(k), m = mins(t); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d; }
  function unitLabel(id) { var u = Dd.unit(id); return u ? u.label : id; }
  function isOff(d) { return d.getDay() === 0 || !!Dd.holidayOn(d); }

  /* every occurrence on one date, for the whole cohort, with changes applied */
  function item(t, key, k) { return { key: key, tid: t.tid, date: k, unit: t.unit || null, common: t.common || null, start: t.start, end: t.end, room: t.room || '', roomNote: t.roomNote || '', block: t.block, rows: t.rows, exceptUnits: t.exceptUnits || [], note: t.note || '' }; }
  function onDate(k) {
    var d = Dd.fromKey(k), out = [];
    if (!isOff(d)) Dd.template.forEach(function (t) {
      if (t.day !== d.getDay()) return;
      var key = t.tid + '@' + k, ov = overrides[key];
      out.push(Object.assign(item(t, key, k), ov ? { state: ov.type === 'cancel' ? 'cancelled' : 'movedOut', ov: ov } : { state: 'normal' }));
    });
    Object.keys(overrides).forEach(function (key) {
      var ov = overrides[key]; if (ov.type !== 'move' || ov.date !== k) return;
      var p = key.split('@'), t = Dd.template.filter(function (x) { return x.tid === p[0]; })[0];
      if (t) out.push(Object.assign(item(t, key, k), { state: ov.cancelled ? 'cancelled' : 'movedIn', start: ov.start, end: ov.end, room: ov.room, ov: ov, from: { date: p[1], start: t.start } }));
    });
    added.forEach(function (a) { if (a.date === k) out.push({ key: a.key, date: k, unit: a.unit, common: null, start: a.start, end: a.end, room: a.room, roomNote: '', block: 'Extra session', rows: [], exceptUnits: [], note: '', state: 'added', ov: a }); });
    return out.sort(function (a, b) { return mins(a.start) - mins(b.start); });
  }
  /* the live version of an occurrence: where it is now (moved-in copy if moved) */
  function find(key) {
    var ov = overrides[key];
    var k = ov && ov.type === 'move' ? ov.date : key.split('@')[1];
    return onDate(k).filter(function (o) { return o.key === key && o.state !== 'movedOut'; })[0] || onDate(key.split('@')[1]).filter(function (o) { return o.key === key; })[0] || null;
  }
  function mine(sid, o) {
    var s = Dd.student(sid); if (!s) return false;
    if (o.unit) return Dd.enrolled(sid, o.unit);
    return o.rows.indexOf(s.section) !== -1 && !o.exceptUnits.some(function (u) { return Dd.enrolled(sid, u); });
  }
  function dayFor(sid, k) { return onDate(k).filter(function (o) { return mine(sid, o); }); }

  /* free-slot rules */
  function busy(k, start, end, ignoreKey) {
    var d = Dd.fromKey(k);
    if (d.getDay() === 0) return { reason: 'Sunday' };
    var h = Dd.holidayOn(d); if (h) return { reason: 'a holiday (' + h.name + ')' };
    if (mins(start) < mins('14:00') && mins(end) > mins('12:55')) return { reason: 'the lunch break' };
    return onDate(k).filter(function (o) { return ACTIVE[o.state] && o.key !== ignoreKey && mins(o.start) < mins(end) && mins(start) < mins(o.end); })[0] || null;
  }
  function busyText(b) {
    if (b.reason) return b.reason;
    return (b.block ? b.block + ' (' : '') + (b.unit || b.common) + (b.block ? ')' : '') + ', ' + b.start + '–' + b.end;
  }
  function freeSlots(key, n, fromDate, fromTime) {
    var o = key ? find(key) : null, nowD = Dd.now(), want = n || 3;
    var startK = fromDate || (o ? o.date : Dd.dateKey(nowD)), startT = fromTime || (o ? o.start : '00:00');
    var out = [], d0 = Dd.fromKey(startK);
    for (var i = 0; i <= HORIZON && out.length < want; i++) {
      var d = Dd.addDays(d0, i), k = Dd.dateKey(d);
      if (isOff(d)) continue;
      (d.getDay() === 6 ? SATURDAY : WEEKDAY).forEach(function (s) {
        if (out.length >= want) return;
        if (i === 0 && mins(s.start) <= mins(startT)) return;
        if (at(k, s.start) <= nowD) return;
        if (o && mins(s.end) - mins(s.start) < mins(o.end) - mins(o.start)) return;
        if (!busy(k, s.start, s.end, key)) out.push({ date: k, start: s.start, end: s.end });
      });
    }
    return out;
  }

  /* changes */
  function record(o, action, text, extraDates) {
    var r = Dd.studentsOf(o.unit);
    log.push({ key: o.key, unit: o.unit, action: action, text: text, recipients: r, dates: [o.date].concat(extraDates || []), at: Dd.now().toISOString() });
    if (r.indexOf(Dd.me) !== -1) C.notify('student', 'Timetable · ' + text, 'go:tt');
  }
  function validate(target, reason, ignoreKey) {
    if (String(reason || '').trim().length < 3) return 'Give a reason students will see.';
    if (!target || !target.date || !target.start || !target.end) return 'Choose a free time.';
    if (mins(target.end) <= mins(target.start)) return 'The class must end after it starts.';
    if (at(target.date, target.start) <= Dd.now()) return 'That time has already passed.';
    var b = busy(target.date, target.start, target.end, ignoreKey);
    if (b) return 'That time clashes with ' + busyText(b) + ' on ' + Dd.fmtDay(Dd.fromKey(target.date)) + '. Choose a free slot.';
    return '';
  }
  function move(key, target, reason) {
    var o = find(key); if (!o || !o.unit) return 'Class not found.';
    if (o.state === 'added') return 'Cancel this extra session and add it again at the new time.';
    var err = validate(target, reason, key); if (err) return err;
    if (mins(target.end) - mins(target.start) < mins(o.end) - mins(o.start)) return 'That slot is shorter than the class (' + (mins(o.end) - mins(o.start)) + ' minutes). Choose a longer free slot.';
    var t = Dd.template.filter(function (x) { return x.tid === key.split('@')[0]; })[0], room = (t && t.room) || Dd.unit(o.unit).room;
    var origDate = key.split('@')[1], origStart = t ? t.start : o.start;
    overrides[key] = { type: 'move', date: target.date, start: target.start, end: target.end, room: room, reason: reason.trim(), at: Dd.now().toISOString() };
    record({ key: key, unit: o.unit, date: origDate }, 'move', unitLabel(o.unit) + ': ' + Dd.fmtDay(Dd.fromKey(origDate)) + ' ' + origStart + ' moved to ' + Dd.fmtDay(Dd.fromKey(target.date)) + ', ' + target.start + ' (' + room + '). Reason: ' + reason.trim(), [target.date]);
    return '';
  }
  function cancel(key, reason) {
    var o = find(key); if (!o || !o.unit) return 'Class not found.';
    if (String(reason || '').trim().length < 3) return 'Give a reason students will see.';
    if (o.state === 'cancelled') return 'This class is already cancelled.';
    if (o.state === 'added') added = added.filter(function (a) { return a.key !== key; });
    else if (overrides[key] && overrides[key].type === 'move') overrides[key].cancelled = { reason: reason.trim(), at: Dd.now().toISOString() };
    else overrides[key] = { type: 'cancel', reason: reason.trim(), at: Dd.now().toISOString() };
    record({ key: key, unit: o.unit, date: o.date }, 'cancel', unitLabel(o.unit) + ': ' + Dd.fmtDay(Dd.fromKey(o.date)) + ' ' + o.start + ' cancelled. Reason: ' + reason.trim());
    return '';
  }
  function add(uid, target, reason) {
    if (!Dd.unit(uid)) return 'Choose a course group.';
    var err = validate(target, reason, null); if (err) return err;
    var a = { key: 'X' + (seq++) + '@' + target.date, unit: uid, date: target.date, start: target.start, end: target.end, room: Dd.unit(uid).room, reason: reason.trim(), at: Dd.now().toISOString() };
    added.push(a);
    record({ key: a.key, unit: uid, date: a.date }, 'add', 'New session: ' + unitLabel(uid) + ' on ' + Dd.fmtDay(Dd.fromKey(a.date)) + ', ' + a.start + '–' + a.end + ' (' + a.room + '). ' + a.reason);
    return '';
  }
  function occurrencesFor(fid) {
    var out = [], d0 = Dd.day0(Dd.now());
    for (var i = 0; i < HORIZON; i++) {
      var k = Dd.dateKey(Dd.addDays(d0, i));
      onDate(k).forEach(function (o) { if (o.unit && ACTIVE[o.state] && Dd.teaches(fid, o.unit) && at(k, o.end) > Dd.now()) out.push({ key: o.key, unit: o.unit, date: k, start: o.start, end: o.end, state: o.state, room: o.room }); });
    }
    return out;
  }

  /* ---------- student view ---------- */
  function weekDays() { var ws = Dd.addDays(Dd.weekStart(Dd.now()), 7 * view.week), out = []; for (var i = 0; i < 6; i++) out.push(Dd.addDays(ws, i)); return out; }
  function selectedDay(days) {
    var keys = days.map(Dd.dateKey);
    if (view.day && keys.indexOf(view.day) !== -1) return view.day;
    var t = Dd.dateKey(Dd.now()); return keys.indexOf(t) !== -1 ? t : keys[0];
  }
  function title(o) { return o.unit ? o.unit.replace(/^IB-[A-D]$/, 'IB') : o.common; }
  function stateTag(o) {
    if (o.state === 'cancelled') return '<span class="ctag urgent">Cancelled</span>';
    if (o.state === 'movedOut' || o.state === 'movedIn') return '<span class="ctag changed">Moved</span>';
    if (o.state === 'added') return '<span class="ctag ok">New</span>';
    return '';
  }
  function stateLine(o) {
    if (o.state === 'cancelled') return 'Reason: ' + (o.ov.cancelled ? o.ov.cancelled.reason : o.ov.reason);
    if (o.state === 'movedOut') return 'Moved to ' + Dd.fmtDay(Dd.fromKey(o.ov.date)) + ', ' + o.ov.start + '. Reason: ' + o.ov.reason;
    if (o.state === 'movedIn') return 'Moved from ' + Dd.fmtDay(Dd.fromKey(o.from.date)) + ', ' + o.from.start + '. Reason: ' + o.ov.reason;
    if (o.state === 'added') return 'Added: ' + o.ov.reason;
    return '';
  }
  function periodBtn(o, compact) {
    var u = o.unit ? Dd.unit(o.unit) : null, cls = o.state === 'cancelled' || o.state === 'movedOut' ? ' cx' : o.state !== 'normal' ? ' chg' : '';
    var sub = u ? u.name + ' · ' + o.room : (o.note || 'For your section');
    return '<button type="button" class="tt-p' + cls + (o.common ? ' common' : '') + '" data-act="ttOpen" data-key="' + esc(o.key) + '" data-unit="' + esc(o.unit || o.common) + '" data-start="' + o.start + '" data-date="' + o.date + '" data-state="' + o.state + '">' +
      '<span class="tt-t mono">' + o.start + '–' + o.end + '</span><span class="tt-n">' + esc(title(o)) + ' ' + stateTag(o) + '</span>' + (compact ? '' : '<span class="pm">' + esc(sub) + '</span>') +
      (stateLine(o) && !compact ? '<span class="pm tt-why">' + esc(stateLine(o)) + '</span>' : '') + '</button>';
  }
  function dayCard(k, sid) {
    var d = Dd.fromKey(k), h = Dd.holidayOn(d), today = Dd.dateKey(Dd.now()) === k, list = dayFor(sid, k);
    var x = '<section class="day' + (h ? ' hol' : '') + (today ? ' today' : '') + '" data-day="' + k + '" aria-label="' + esc(Dd.fmtDay(d)) + '"><div class="dh"><span>' + esc(Dd.fmtDay(d)) + '</span>' + (today ? '<span class="ctag news">Today</span>' : '') + '</div>';
    if (h) return x + '<div><span class="ctag event">Holiday: ' + esc(h.name) + '</span></div><p class="pm" style="margin:0">No classes.</p></section>';
    return x + (list.length ? list.map(function (o) { return periodBtn(o, false); }).join('') : '<p class="pm" style="margin:0">No classes.</p>') + '</section>';
  }
  /* grid like the sheet: one row per day, one column per time slot; a period spans the slots it overlaps */
  function streamOf(o) { if (o.common) return 'common'; var u = Dd.unit(o.unit); return u ? String(u.stream).replace(/[^A-Za-z0-9]/g, '') : 'x'; }
  function cellLine(o) {
    if (o.state === 'movedOut') return 'Moved to ' + Dd.fmtDay(Dd.fromKey(o.ov.date)) + ', ' + o.ov.start;
    if (o.state === 'movedIn') return 'Moved from ' + Dd.fmtDay(Dd.fromKey(o.from.date)) + ', ' + o.from.start;
    if (o.state === 'cancelled') return 'Cancelled';
    if (o.state === 'added') return 'Extra session';
    return '';
  }
  function cellBtn(o, slot) {
    var cls = o.state === 'cancelled' || o.state === 'movedOut' ? ' cx' : o.state !== 'normal' ? ' chg' : '';
    var off = !slot || slot.start !== o.start || slot.end !== o.end;
    var meta = (off ? o.start + '–' + o.end + (o.room ? ' · ' : '') : '') + (o.room || '');
    return '<button type="button" class="tt-c st-' + streamOf(o) + cls + '" data-act="ttOpen" data-key="' + esc(o.key) + '" data-unit="' + esc(o.unit || o.common) + '" data-start="' + o.start + '" data-date="' + o.date + '" data-state="' + o.state + '">' +
      '<span class="tt-n">' + esc(title(o)) + '</span>' + (meta ? '<span class="tt-r">' + esc(meta) + '</span>' : '') + (stateTag(o) ? '<span>' + stateTag(o) + '</span>' : '') +
      (cellLine(o) && o.state !== 'cancelled' && o.state !== 'added' ? '<span class="tt-r">' + esc(cellLine(o)) + '</span>' : '') + '</button>';
  }
  function gridRow(d, sid, slots) {
    var k = Dd.dateKey(d), h = Dd.holidayOn(d), today = Dd.dateKey(Dd.now()) === k;
    var th = '<th scope="row" class="tt-day' + (today ? ' today' : '') + '">' + esc(Dd.fmtDay(d)) + (today ? '<br><span class="ctag news">Today</span>' : '') + '</th>';
    if (h) return '<tr data-day="' + k + '" class="hol">' + th + '<td colspan="' + slots.length + '"><span class="ctag event">Holiday: ' + esc(h.name) + '</span> No classes.</td></tr>';
    var groups = [];
    dayFor(sid, k).forEach(function (o) {
      var a = -1, b = -1;
      slots.forEach(function (s, i) { if (mins(o.start) < mins(s.end) && mins(s.start) < mins(o.end)) { if (a < 0) a = i; b = i; } });
      if (a < 0) { a = b = slots.reduce(function (best, s, i) { return Math.abs(mins(s.start) - mins(o.start)) < Math.abs(mins(slots[best].start) - mins(o.start)) ? i : best; }, 0); }
      var g = groups.filter(function (x) { return a <= x.b && x.a <= b; })[0];
      if (g) { g.a = Math.min(g.a, a); g.b = Math.max(g.b, b); g.items.push(o); } else groups.push({ a: a, b: b, items: [o] });
    });
    groups.sort(function (x, y) { return x.a - y.a; });
    var tds = '', i = 0;
    groups.forEach(function (g) {
      for (; i < g.a; i++) tds += '<td></td>';
      tds += '<td' + (g.b > g.a ? ' colspan="' + (g.b - g.a + 1) + '"' : '') + '>' + g.items.sort(function (x, y) { return mins(x.start) - mins(y.start); }).map(function (o) { return cellBtn(o, g.a === g.b ? slots[g.a] : null); }).join('') + '</td>';
      i = g.b + 1;
    });
    for (; i < slots.length; i++) tds += '<td></td>';
    return '<tr data-day="' + k + '"' + (today ? ' class="today"' : '') + '>' + th + tds + '</tr>';
  }
  function gridTable(attr, label, days, sid, slots) {
    return (attr === 'data-grid' ? '<div class="tt-scrollbtns"><button type="button" class="btn btn-s" data-act="ttScroll" data-v="-1" aria-label="Show earlier periods">← Earlier periods</button><button type="button" class="btn btn-s" data-act="ttScroll" data-v="1" aria-label="Show later periods">Later periods →</button></div>' : '') + '<div class="scrollx tt-gridwrap"><table class="tt-grid" ' + attr + '><caption class="vh">' + esc(label) + '</caption><thead><tr><th scope="col" class="tt-day">Day</th>' +
      slots.map(function (s) { return '<th scope="col">' + s.start + '–' + s.end + '</th>'; }).join('') + '</tr></thead><tbody>' + days.map(function (d) { return gridRow(d, sid, slots); }).join('') + '</tbody></table></div>';
  }
  function keyList(sid) {
    return '<details class="box" data-key-list open><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600">Key: your courses</summary><ul class="tt-key">' + Dd.coursesOf(sid).map(function (u) {
      return '<li><span class="tt-sw st-' + String(u.stream).replace(/[^A-Za-z0-9]/g, '') + '" aria-hidden="true"></span><strong>' + esc(u.id.replace(/^IB-[A-D]$/, 'IB')) + '</strong> · ' + esc(u.name + (u.group ? ' (' + u.group + ')' : '')) + ' · ' + esc(u.room) + ' · ' + esc(u.facultyName) + '</li>';
    }).join('') + '</ul></details>';
  }
  function gridView(days, sid) {
    return gridTable('data-grid', 'Your timetable, Monday to Friday', days.slice(0, 5), sid, WEEKDAY) +
      '<div class="sec-t" style="margin-top:4px">Saturday</div>' + gridTable('data-grid-sat', 'Your timetable, Saturday', days.slice(5), sid, SAT_ALL) + keyList(sid);
  }
  function changesBox(sid, days) {
    var keys = days.map(Dd.dateKey);
    var l = log.filter(function (x) { return x.recipients.indexOf(sid) !== -1 && x.dates.some(function (k) { return keys.indexOf(k) !== -1; }); }).slice().reverse();
    if (!l.length) return '';
    return '<section class="notice amber" data-changes aria-label="Changes this week"><strong>Changes this week · ' + l.length + '</strong><ul style="margin:4px 0 0;padding-left:18px">' + l.map(function (x) { return '<li>' + esc(x.text) + '</li>'; }).join('') + '</ul></section>';
  }
  function popup(sid) {
    if (!view.popup) return '';
    var k = view.popup.split('@')[1], list = onDate(k).concat(overrides[view.popup] && overrides[view.popup].date ? onDate(overrides[view.popup].date) : []);
    var o = list.filter(function (x) { return x.key === view.popup && x.date === view.popupDate && x.state === view.popupState; })[0] || list.filter(function (x) { return x.key === view.popup && x.date === view.popupDate; })[0] || list.filter(function (x) { return x.key === view.popup; })[0];
    if (!o) return '';
    var u = o.unit ? Dd.unit(o.unit) : null, rows = [];
    rows.push(['When', Dd.fmtDay(Dd.fromKey(o.date)) + ', ' + o.start + '–' + o.end]);
    if (u) {
      rows.push(['Course', u.name + ' (' + u.code + ')']);
      if (u.group) rows.push(['Group', u.group]);
      if (u.section) rows.push(['Section', 'Section ' + u.section]);
      rows.push(['Faculty', u.facultyName]);
      rows.push(['Room', o.room + (o.roomNote ? '. ' + o.roomNote : '')]);
      if (o.block) rows.push(['Timetable block', o.block]);
    } else {
      rows.push(['Activity', o.common]);
      rows.push(['Who', o.exceptUnits.length ? 'Your section, except students in ' + o.exceptUnits.join(' and ') : 'Everyone in your section']);
    }
    if (o.note) rows.push(['Note', o.note]);
    if (stateLine(o)) rows.push(['What changed', stateLine(o)]);
    return '<div class="tt-modal-bg"><div class="tt-modal" role="dialog" aria-modal="true" aria-labelledby="ttd-h" id="tt-dialog"><div class="sheet-grab" data-close-act="ttClose" aria-hidden="true"></div><div class="mhead"><h3 id="ttd-h">' + esc(u ? u.label : o.common) + '</h3><button type="button" class="btn btn-s" id="tt-dialog-close" data-act="ttClose">Close</button></div>' +
      (stateTag(o) ? '<p style="margin:0">' + stateTag(o) + '</p>' : '') + '<dl class="tt-dl">' + rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (u ? '<p class="help" style="margin:0">Shown because you take ' + esc(u.label) + '.</p>' : '') +
      '<div class="rowflex"><button type="button" class="btn btn-s" data-act="ttCal" data-title="' + esc(u ? u.label : o.common) + '" data-date="' + o.date + '" data-start="' + o.start + '" data-end="' + o.end + '" data-room="' + esc(o.room || '') + '">Add to calendar</button>' + (u ? '<button type="button" class="btn btn-s" data-act="ttAtt">Open attendance</button>' : '') + '</div></div></div>';
  }
  function studentTab() {
    var sid = view.as, s = Dd.student(sid), days = weekDays(), k = selectedDay(days);
    var mode = curMode();
    var h = '<div class="mhead"><h2 class="sw-h2">My timetable</h2><span class="pm">' + esc(Dd.batches[2].name + ' · ' + Dd.batches[2].term) + '</span></div>';
    h += '<p style="margin:0"><strong>' + esc(s.name) + '</strong> · ' + (s.section === 'BA' ? 'Section BA (PGDM BA)' : 'Section ' + esc(s.section)) + '</p>';
    h += '<p class="pm" style="margin:0">Your courses: ' + Dd.unitsOf(sid).map(function (u) { return esc(u.replace(/^IB-[A-D]$/, 'IB')); }).join(' · ') + '</p>';
    h += U.field('tt-as', 'Preview as (demo)', U.select('tt-as', 'timetable', 'as', Dd.students.filter(function (x) { return x.year === 2; }).map(function (x) { return [x.id, x.name + ' · Section ' + x.section]; }), sid));
    h += changesBox(sid, days);
    h += U.segs('ttMode', [['list', 'Agenda'], ['grid', 'Week grid'], ['att', 'Attendance']], mode, 'Timetable view');
    if (mode === 'att') return h + attChart(sid, true) + attTable(sid) + popup(sid);
    h += '<div class="rowflex"><button type="button" class="btn btn-s" data-act="ttWeek" data-v="-1">Previous week</button><button type="button" class="btn btn-s" data-act="ttWeek" data-v="0" aria-pressed="' + (view.week === 0) + '">This week</button><button type="button" class="btn btn-s" data-act="ttWeek" data-v="1">Next week</button></div>';
    h += '<p class="pm" style="margin:0">Week of ' + esc(Dd.fmtDay(days[0])) + '. Tap a period for details.</p>';
    if (mode === 'grid') h += gridView(days, sid);
    else {
      h += '<div class="tt-days" role="group" aria-label="Choose a day">' + days.map(function (d) { var dk = Dd.dateKey(d); return '<button type="button" class="tt-dp" data-act="ttDay" data-v="' + dk + '" aria-pressed="' + (dk === k) + '" aria-label="' + esc(Dd.fmtDay(d)) + '"><span>' + Dd.DAYS[d.getDay()] + '</span><b>' + d.getDate() + '</b></button>'; }).join('') + '</div>';
      h += dayCard(k, sid) + attChart(sid, false);
    }
    return h + popup(sid);
  }

  /* ---------- attendance (ADD-03) ---------- */
  function att(sid) {
    var rec = Dd.attendance[sid] || {};
    return Dd.coursesOf(sid).filter(function (c) { return rec[c.id]; }).map(function (c) {
      var r = rec[c.id], h = r[0], a = r[1], pct = h ? Math.round(1000 * a / h) / 10 : 100, low = 100 * a < BAR * h;
      return { c: c, held: h, attended: a, pct: pct, low: low, need: low ? Math.ceil((BAR * h - 100 * a) / (100 - BAR)) : 0, canMiss: low ? 0 : Math.floor((100 * a - BAR * h) / BAR) };
    });
  }
  var RCOL = { below: 'rose', limit: 'amber', ok: 'teal' };
  function riskOf(r) { return r.low ? 'below' : r.canMiss === 0 ? 'limit' : 'ok'; }
  function riskText(r) { return r.low ? 'attend next ' + r.need : r.canMiss + (r.canMiss === 1 ? ' skip left' : ' skips left'); }
  function byRisk(sid) { return att(sid).slice().sort(function (a, b) { return a.pct - b.pct || a.canMiss - b.canMiss; }); }
  function overall(rows) { var h = 0, g = 0; rows.forEach(function (r) { h += r.held; g += r.attended; }); return h ? (Math.round(1000 * g / h) / 10).toFixed(1) : '0.0'; }
  function attRow(r, key) {
    var k = riskOf(r);
    return '<div class="vz-row static" data-risk="' + k + '" data-pct="' + r.pct + '" data-unit="' + esc(r.c.id) + '"><span class="vz-lab"><span>' + esc(r.c.label) + '</span><span class="v">' + r.pct.toFixed(1) + '% · ' + riskText(r) + '</span></span>' +
      '<span class="vz-track" aria-hidden="true"><span class="vz-seg' + C.vzGrow(key) + '" style="width:' + Math.min(100, r.pct) + '%;--c:var(--viz-' + RCOL[k] + ')"></span><span class="vz-tick" style="left:calc(' + BAR + '% - 1px)"></span></span></div>';
  }
  function legend() { return '<ul class="vz-legend" aria-label="Key"><li><i style="--c:var(--viz-rose)"></i>Below ' + BAR + '%</li><li><i style="--c:var(--viz-amber)"></i>No skips left</li><li><i style="--c:var(--viz-teal)"></i>On track</li></ul>'; }
  function attChart(sid, full) {
    var rows = byRisk(sid);
    if (!rows.length) return '<p class="pm" style="margin:0">Attendance is shown for the signed-in student only.</p>';
    var h = '<section class="vz" aria-labelledby="attc-h"><h3 id="attc-h">Attendance by course</h3><p class="vz-sub">' + overall(rows) + '% overall · sorted by risk · the tick marks the ' + BAR + '% line</p>' +
      '<div class="vz-rows">' + rows.map(function (r) { return attRow(r, 'att'); }).join('') + '</div>' + legend() + '</section>';
    return h + (full ? whatIf(rows) : '');
  }
  function whatIf(rows) {
    var r = rows.filter(function (x) { return !x.low; })[0];
    if (!r) return '';
    var k = view.miss, np = Math.round(1000 * r.attended / (r.held + k)) / 10, below = 100 * r.attended < BAR * (r.held + k);
    var msg = k === 0 ? r.c.label + ' stays at ' + r.pct.toFixed(1) + '%.' : r.c.label + ' would drop to ' + np.toFixed(1) + '%' + (below ? ', below the ' + BAR + '% line.' : ', still at or above ' + BAR + '%.');
    return '<section class="vz-whatif" data-whatif aria-labelledby="wi-h"><h3 id="wi-h">What if I miss more classes?</h3><p>' + esc(r.c.label) + ' is your closest course to the line. Choose how many more of its classes you might miss.</p>' +
      U.segs('ttMiss', [['0', 'Miss 0'], ['1', 'Miss 1'], ['2', 'Miss 2']], String(k), 'Classes you might miss') + '<p class="vz-read" aria-live="polite">' + esc(msg) + '</p></section>';
  }
  function homePulse() {
    var rows = byRisk(Dd.me);
    if (!rows.length) return '';
    var top = rows.slice(0, 3), rest = rows.slice(3), okRest = rest.every(function (r) { return riskOf(r) === 'ok'; });
    return '<section class="vz bare" data-mod="timetable" aria-labelledby="pulse-h"><h3 id="pulse-h">Attendance pulse</h3><p class="vz-sub">' + overall(rows) + '% overall · minimum ' + BAR + '% in each course</p><div class="vz-rows">' + top.map(function (r) { return attRow(r, 'pulse'); }).join('') + '</div>' +
      '<p class="vz-sub">The tick marks the ' + BAR + '% line.' + (rest.length ? ' ' + rest.length + ' more ' + (rest.length === 1 ? 'course is' : 'courses are') + (okRest ? ' on track.' : ' in the full list.') : '') + '</p>' +
      '<button type="button" class="btn btn-s" data-act="ttAttendance">Open attendance</button></section>';
  }
  function attTable(sid) {
    var rows = att(sid);
    if (!rows.length) return '';
    return '<section class="stack" aria-labelledby="att-h"><div class="mhead"><h3 id="att-h">Course by course · ' + esc(Dd.batches[2].term) + '</h3><span class="pm">Minimum ' + BAR + '% in each course</span></div><div class="mlist" role="list">' +
      rows.map(function (r) {
        return '<div class="post" role="listitem"><div class="pt">' + esc(r.c.label) + '</div><div class="bar"><div class="meter' + (r.low ? ' low' : '') + '" aria-hidden="true"><i style="width:' + Math.min(100, r.pct) + '%"></i></div><span class="mono">' + r.pct.toFixed(1) + '%</span></div><p class="pm">Attended ' + r.attended + ' of ' + r.held + ' classes</p><p style="margin:0">' +
          (r.low ? '<span class="ctag warn">Below ' + BAR + '%</span> Attend the next ' + r.need + ' classes to get back to ' + BAR + '%.' : r.canMiss ? '<span class="ctag ok">On track</span> You can miss ' + r.canMiss + ' more and stay at ' + BAR + '% or above.' : '<span class="ctag warn">At the limit</span> Missing one more class takes you below ' + BAR + '%.') + '</p></div>';
      }).join('') + '</div><p class="help">Counts are sample data. Absence for illness or official work still counts towards the ' + (100 - BAR) + '% limit.</p></section>';
  }

  /* ---------- faculty view ---------- */
  function slotValue(s) { return s.date + '|' + s.start + '|' + s.end; }
  function slotText(s) { return Dd.fmtDay(Dd.fromKey(s.date)) + ', ' + s.start + '–' + s.end; }
  function parseSlot(v) { var p = String(v || '').split('|'); return p.length === 3 ? { date: p[0], start: p[1], end: p[2] } : null; }
  /* Batch 5: a week grid for faculty on wide screens; phones and narrow panes get the agenda list. */
  function facWide() { var el = document.getElementById('pb-faculty'), cq = el && el.closest('.sw-cq'); if (cq) return cq.clientWidth >= 1000; return C.state().layout === 'faculty' && window.innerWidth - 32 >= 1000; }
  var facWideNow = null;
  function facMode() { if (fac.view) return fac.view; if (facWideNow === null) facWideNow = facWide(); return facWideNow ? 'grid' : 'list'; }
  function facGrid(list) {
    var n = Dd.now(), mon = Dd.addDays(Dd.day0(n), 7 * (fac.week || 0) - ((n.getDay() + 6) % 7)), today = Dd.dateKey(n), S0 = 9 * 60, S1 = 19 * 60, PX = 1.1;
    var days = [0, 1, 2, 3, 4, 5].map(function (i) { return Dd.addDays(mon, i); });
    var h = '<section class="fg" data-fgrid aria-label="Your classes, week of ' + esc(Dd.fmtDay(mon)) + '"><div class="fg-head"><span></span>' + days.map(function (d) { var k = Dd.dateKey(d); return '<div class="fg-dh' + (k === today ? ' on' : '') + '" data-gday="' + k + '">' + esc(Dd.fmtDay(d).replace(/ [A-Z][a-z]{2}$/, '')) + (k === today ? ' · Today' : '') + '</div>'; }).join('') + '</div>';
    h += '<div class="fg-body" style="height:' + Math.round((S1 - S0) * PX) + 'px"><div class="fg-times" aria-hidden="true">' + [9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map(function (x) { return '<span style="top:' + Math.round((x * 60 - S0) * PX) + 'px">' + (x < 10 ? '0' : '') + x + ':00</span>'; }).join('') + '</div>';
    h += days.map(function (d) {
      var k = Dd.dateKey(d), mine = list.filter(function (o) { return o.date === k; }).sort(function (x, y) { return mins(x.start) - mins(y.start); });
      var now = k === today ? n.getHours() * 60 + n.getMinutes() : null;
      return '<div class="fg-col' + (k === today ? ' on' : '') + '">' + mine.map(function (o, i) {
        var a = mins(o.start), b = mins(o.end), top = Math.round((Math.max(a, S0) - S0) * PX), ht = Math.max(48, Math.round((Math.min(b, S1) - Math.max(a, S0)) * PX)), off = !ACTIVE[o.state], nx = mine[i + 1];
        if (nx) ht = Math.min(ht, Math.round((Math.max(mins(nx.start), S0) - S0) * PX) - top - 2); /* never cover the next class */
        return '<button type="button" class="fg-b' + (off ? ' off' : '') + '" style="top:' + top + 'px;height:' + ht + 'px" data-act="ttFacOpen" data-key="' + esc(o.key) + '" data-unit="' + esc(o.unit) + '" data-date="' + o.date + '" aria-expanded="' + (fac.open === o.key) + '" aria-label="' + esc(unitLabel(o.unit) + ', ' + Dd.fmtDay(d) + ', ' + o.start + ' to ' + o.end + ', ' + o.room + (off ? ', ' + o.state : '') + '. Change this class') + '"><span class="mono">' + o.start + '–' + o.end + '</span><b>' + esc(unitLabel(o.unit)) + '</b>' + (ht >= 110 ? '<span>' + esc(o.room) + '</span>' : '') + '</button>';
      }).join('') + (now && now > S0 && now < S1 ? '<i class="fg-now" style="top:' + Math.round((now - S0) * PX) + 'px" aria-hidden="true"></i>' : '') + '</div>';
    }).join('');
    return h + '</div></section>';
  }
  function facultyTab() {
    var fid = Dd.persona(), list = occurrencesFor(fid), mineUnits = Dd.unitsTaughtBy(fid), mode = facMode();
    var h = '<div class="mhead"><h2 class="sw-h2">Timetable</h2></div>' + U.segs('ttFacView', [['grid', 'Week grid'], ['list', 'Agenda']], mode, 'How to show your classes') + U.personaSelect();
    if (mode === 'grid' && mineUnits.length) {
      h += '<div class="rowflex">' + U.chips('ttFacWeek', [['0', 'This week'], ['1', 'Next week']], String(fac.week || 0), 'Which week') + '</div><p class="help" style="margin:0">' + (fac.week ? 'Next week.' : 'This week.') + ' Select a class to move or cancel it. A change reaches only the students in that course group.</p>' + facGrid(list);
      var sel = fac.open && find(fac.open);
      if (sel) h += '<section class="box stack" aria-label="Selected class"><p class="mono" style="margin:0">' + esc(Dd.fmtDay(Dd.fromKey(fac.openDate || sel.date || Dd.dateKey(Dd.now())))) + '</p>' + facPanel(sel) + '</section>';
      return h + addBox(fid, mineUnits);
    }
    h += '<h3 class="sec-h">Your classes · next 2 weeks</h3><p class="help" style="margin:0">A change reaches only the students in that course group. A free slot is one where no section has a class, outside lunch, holidays and Sundays.</p>';
    if (!mineUnits.length) return h + '<p class="muted" style="margin:0">No Term 5 classes for this faculty member.</p>';
    var byDay = {};
    list.forEach(function (o) { (byDay[o.date] = byDay[o.date] || []).push(o); });
    h += '<div class="mlist">' + Object.keys(byDay).sort().map(function (k) {
      return '<section class="day" aria-label="' + esc(Dd.fmtDay(Dd.fromKey(k))) + '"><div class="dh"><span>' + esc(Dd.fmtDay(Dd.fromKey(k))) + '</span></div>' + byDay[k].map(function (o) {
        return '<div class="post"><div class="ph"><span class="mono">' + o.start + '–' + o.end + '</span><strong>' + esc(unitLabel(o.unit)) + '</strong>' + stateTag(o) + '</div><p class="pm">' + esc(o.room) + ' · class of about ' + (Dd.unit(o.unit).size || '?') + ' (sample)</p>' +
          '<div><button type="button" class="btn btn-s" data-act="ttFacOpen" data-key="' + esc(o.key) + '" data-unit="' + esc(o.unit) + '" data-date="' + o.date + '" aria-expanded="' + (fac.open === o.key) + '">Reschedule or cancel</button></div></div>' + (fac.open === o.key ? facPanel(o) : '');
      }).join('') + '</section>';
    }).join('') + '</div>';
    return h + addBox(fid, mineUnits);
  }
  function addBox(fid, mineUnits) {
    var h = '';
    var unit = fac.addUnit && Dd.teaches(fid, fac.addUnit) ? fac.addUnit : mineUnits[0].id, free = freeSlots(null, 20, Dd.dateKey(Dd.now()), '00:00');
    h += '<section class="box stack" aria-labelledby="tta-h"><h4 id="tta-h">Add a session</h4>' + U.err(fac.addErr);
    h += U.field('tt-add-unit', 'Course group', U.select('tt-add-unit', 'timetable', 'addUnit', mineUnits.map(function (u) { return [u.id, u.label]; }), unit));
    h += U.field('tt-add-slot', 'Free time', U.select('tt-add-slot', 'timetable', 'addSlot', [['', 'Choose a free time']].concat(free.map(function (s) { return [slotValue(s), slotText(s)]; })), fac.addSlot), 'Only times when every section is free are listed.');
    h += U.field('tt-add-reason', 'Topic or reason students will see', U.input('tt-add-reason', 'timetable', 'addReason', fac.addReason));
    h += '<div><button type="button" class="btn btn-p" data-act="ttAdd">Add and tell students</button></div></section>';
    var l = log.filter(function (x) { return Dd.teaches(fid, x.unit); }).slice().reverse();
    if (l.length) h += '<div class="sec-t">Your recent changes</div><ul style="margin:0;padding-left:18px">' + l.map(function (x) { return '<li>' + esc(x.text) + '</li>'; }).join('') + '</ul>';
    return h;
  }
  function facPanel(o) {
    var h = '<div class="box stack" aria-label="Change ' + esc(unitLabel(o.unit)) + '">' + U.err(fac.err);
    h += U.chips('ttFacMode', [['next', 'Next free slot'], ['pick', 'Another free time'], ['cancel', 'Cancel class']], fac.mode, 'What to do');
    if (fac.mode === 'next') {
      var sug = freeSlots(o.key, 3), cur = fac.choice || (sug[0] ? slotValue(sug[0]) : '');
      h += sug.length ? '<div class="sub" role="group" aria-label="Next free slots">' + sug.map(function (s) { var v = slotValue(s); return '<button type="button" class="mchip" data-act="ttChoose" data-v="' + v + '" aria-pressed="' + (cur === v) + '">' + esc(slotText(s)) + '</button>'; }).join('') + '</div>' : '<p class="pm" style="margin:0">No free slot in the next 2 weeks.</p>';
    } else if (fac.mode === 'pick') {
      var all = freeSlots(null, 30, Dd.dateKey(Dd.now()), '00:00');
      h += U.field('tt-pick', 'Free time', U.select('tt-pick', 'timetable', 'pick', [['', 'Choose a free time']].concat(all.map(function (s) { return [slotValue(s), slotText(s)]; })), fac.pick));
    }
    h += U.field('tt-reason', 'Reason students will see', U.input('tt-reason', 'timetable', 'reason', fac.reason));
    h += '<p class="help" style="margin:0">Everyone in ' + esc(unitLabel(o.unit)) + ' is told.</p>';
    return h + '<div class="rowflex"><button type="button" class="btn btn-p" data-act="ttSave">' + (fac.mode === 'cancel' ? 'Cancel and tell students' : 'Move and tell students') + '</button><button type="button" class="btn btn-s" data-act="ttFacClose">Close</button></div></div>';
  }
  function facSave() {
    var o = find(fac.open), err;
    if (fac.mode === 'cancel') err = cancel(fac.open, fac.reason);
    else {
      var first = freeSlots(fac.open, 1)[0];
      var target = fac.mode === 'next' ? parseSlot(fac.choice || (first ? slotValue(first) : '')) : parseSlot(fac.pick);
      err = move(fac.open, target, fac.reason);
    }
    if (err) { fac.err = err; return C.rerender(); }
    fac = Object.assign(blankFac(), { addUnit: fac.addUnit, view: fac.view, week: fac.week });
    C.flash('faculty', 'Saved. Students in ' + unitLabel(o.unit) + ' were told.'); C.rerender();
  }

  /* ---------- home ---------- */
  function nextClass(sid) {
    var n = Dd.now();
    for (var i = 0; i < HORIZON; i++) {
      var k = Dd.dateKey(Dd.addDays(Dd.day0(n), i)), l = dayFor(sid, k).filter(function (o) { return o.unit && ACTIVE[o.state] && at(k, o.start) > n; });
      if (l.length) return l[0];
    }
    return null;
  }
  function homeAcademics() {
    var rows = att(Dd.me), held = 0, got = 0, low = rows.filter(function (r) { return r.low; }), nx = nextClass(Dd.me), n = Dd.now(), today = Dd.dateKey(n);
    rows.forEach(function (r) { held += r.held; got += r.attended; });
    var later = dayFor(Dd.me, today).filter(function (o) { return o.unit && ACTIVE[o.state] && at(today, o.start) > n && (!nx || o.key !== nx.key); }).slice(0, 3);
    var when = nx ? (nx.date === today ? 'Today' : Dd.fmtDay(Dd.fromKey(nx.date))) + ', ' + nx.start + '–' + nx.end : '';
    var pct = held ? (Math.round(1000 * got / held) / 10).toFixed(1) : '0';
    var h = '<section data-mod="timetable" class="sw-next" aria-labelledby="acad-h"><div class="sw-kick">Academics · ' + esc(Dd.batches[2].term) + '</div><h3 id="acad-h">Next class</h3>';
    h += nx ? '<div class="sw-big">' + esc(Dd.unit(nx.unit).label) + '</div><p class="mono">' + esc(when) + ' · ' + esc(nx.room) + '</p>' : '<p>Nothing in the next 2 weeks.</p>';
    if (later.length) h += '<div class="sw-later"><div class="sw-kick">Later today</div><ul>' + later.map(function (o) { return '<li><span class="mono">' + esc(o.start) + '</span><span>' + esc(Dd.unit(o.unit).label) + ' · ' + esc(o.room) + '</span></li>'; }).join('') + '</ul></div>';
    h += '<p class="sw-att"><span class="mono">' + pct + '%</span> attendance · ' + (low.length ? 'Below ' + BAR + '% in ' + low.length + (low.length === 1 ? ' course' : ' courses') : 'All courses at ' + BAR + '% or more') + ' · ' + Dd.unitsOf(Dd.me).length + ' courses</p>';
    return h + '<button type="button" class="btn btn-s" data-act="tab" data-portal="student" data-v="tt">Open timetable</button></section>';
  }

  /* ---------- Agenda or week grid: the grid needs a wide portal (FIX-07) ---------- */
  var wide = null;
  function measureWide() { var el = document.querySelector('.sw .sw-cq'); if (el) return el.clientWidth >= 1000; return C.state().layout === 'student' && window.innerWidth - 32 >= 1000; }
  function curMode() { if (view.mode) return view.mode; if (wide === null) wide = measureWide(); return wide ? 'grid' : 'list'; }
  function checkWidth() { var f = facWide(); if (!fac.view && f !== facWideNow) { facWideNow = f; if (C.state().p.faculty.tab === 'tt') return C.rerender(); } if (view.mode) return; var w = measureWide(); if (w !== wide) { wide = w; if (C.state().p.student.tab === 'tt') C.rerender(); } }
  window.addEventListener('resize', checkWidth);

  /* ---------- popup open/close, Esc and focus trap ---------- */
  function openPopup(el) {
    view.popup = el.dataset.key; view.popupDate = el.dataset.date; view.popupState = el.dataset.state; C.rerender();
    var c = document.getElementById('tt-dialog-close'); if (c) c.focus();
  }
  function closePopup() {
    var key = view.popup, d = view.popupDate, st = view.popupState; view.popup = null; view.popupDate = null; view.popupState = null; C.rerender();
    if (key) { var sel = '[data-act="ttOpen"][data-key="' + CSS.escape(key) + '"]'; var b = document.querySelector(sel + '[data-date="' + d + '"][data-state="' + st + '"]') || document.querySelector(sel + '[data-date="' + d + '"]') || document.querySelector(sel); if (b) b.focus(); }
  }
  document.addEventListener('keydown', function (e) {
    if (!view.popup) return;
    if (e.key === 'Escape') { e.preventDefault(); closePopup(); return; }
    if (e.key !== 'Tab') return;
    var dlg = document.getElementById('tt-dialog'); if (!dlg) return;
    var f = dlg.querySelectorAll('button, [href], input, select, textarea'); if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!dlg.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  window.DigiiTimetable = {
    log: function () { return log.slice(); }, onDate: onDate, dayFor: dayFor, busy: busy, freeSlots: freeSlots, occurrencesFor: occurrencesFor, attendance: att, nextClass: nextClass,
    move: function (k, t, r) { var e = move(k, t, r); C.rerender(); return e; },
    cancel: function (k, r) { var e = cancel(k, r); C.rerender(); return e; },
    add: function (u, t, r) { var e = add(u, t, r); C.rerender(); return e; }
  };
  C.register({
    id: 'timetable',
    tabs: { student: [['tt', 'Timetable', 10]], faculty: [['tt', 'Timetable', 55]] },
    render: function (role) { return role === 'faculty' ? facultyTab() : studentTab(); },
    hooks: { homeAcademics: homeAcademics, homePulse: homePulse },
    afterRender: checkWidth,
    go: function (role, sub) { if (role === 'student' && sub === 'att') view.mode = 'att'; },
    actions: {
      ttWeek: function (el) { var v = +el.dataset.v; view.week = v === 0 ? 0 : view.week + v; view.day = null; C.rerender(); },
      ttDay: function (el) { view.day = el.dataset.v; C.rerender(); },
      ttMode: function (el) { view.mode = el.dataset.v; C.rerender(); },
      ttMiss: function (el) { view.miss = +el.dataset.v; C.rerender(); },
      ttCal: function (el) { var d = Dd.fromKey(el.dataset.date), s = el.dataset.start.split(':'); d.setHours(+s[0], +s[1], 0, 0); U.download('class-' + el.dataset.date + '-' + el.dataset.start.replace(':', '') + '.ics', U.ics([{ title: el.dataset.title, start: d, mins: mins(el.dataset.end) - mins(el.dataset.start), place: el.dataset.room, note: 'From the Digii student portal prototype (sample data).' }]), 'text/calendar'); },
      ttAtt: function () { view.popup = null; view.popupDate = null; view.popupState = null; view.mode = 'att'; C.rerender(); var h = document.getElementById('attc-h'); if (h) h.scrollIntoView({ block: 'start' }); },
      ttOpen: openPopup,
      ttClose: closePopup,
      ttFacOpen: function (el) { var k = el.dataset.key; fac = Object.assign(blankFac(), { addUnit: fac.addUnit, view: fac.view, week: fac.week, open: fac.open === k ? null : k, openDate: el.dataset.date }); C.rerender(); },
      ttFacView: function (el) { fac.view = el.dataset.v; C.rerender(); },
      ttFacWeek: function (el) { fac.week = +el.dataset.v; fac.open = null; C.rerender(); },
      ttScroll: function (el) { var w = el.parentElement.nextElementSibling; if (w) w.scrollBy({ left: 320 * (+el.dataset.v), behavior: 'auto' }); },
      ttFacClose: function () { fac.open = null; fac.err = ''; C.rerender(); },
      ttFacMode: function (el) { fac.mode = el.dataset.v; fac.err = ''; C.rerender(); },
      ttChoose: function (el) { fac.choice = el.dataset.v; fac.err = ''; C.rerender(); },
      ttSave: facSave,
      ttAdd: function () {
        var fid = Dd.persona(), u = fac.addUnit && Dd.teaches(fid, fac.addUnit) ? fac.addUnit : (Dd.unitsTaughtBy(fid)[0] || {}).id;
        var err = add(u, parseSlot(fac.addSlot), fac.addReason);
        if (err) { fac.addErr = err; return C.rerender(); }
        fac.addSlot = ''; fac.addReason = ''; fac.addErr = ''; C.flash('faculty', 'Session added. Students were told.'); C.rerender();
      }
    },
    input: function (el) { var k = el.dataset.k; if (k === 'reason' || k === 'addReason') fac[k] = el.value; },
    change: function (el) {
      var k = el.dataset.k;
      if (k === 'as') { view.as = el.value; view.popup = null; return C.rerender(); }
      fac[k] = el.value; fac.err = ''; fac.addErr = '';
      if (k === 'addUnit') C.rerender();
    },
    search: function (q) {
      return Dd.coursesOf(Dd.me).filter(function (u) { return (u.id + ' ' + u.name + ' ' + u.facultyName + ' ' + u.room).toLowerCase().indexOf(q) !== -1; }).map(function (u) {
        var t = Dd.template.filter(function (x) { return x.unit === u.id; });
        return { group: 'Timetable', key: 'TT-' + u.id, title: u.label, sub: t.map(function (x) { return Dd.DAYS[x.day] + ' ' + x.start; }).join(', ') + ' · ' + u.room + ' · ' + u.facultyName, link: 'go:tt' };
      });
    },
    reset: reset
  });
})();
