/* Shared data model for the student portal.
   Term 5 timetable, courses, groups, faculty and rooms come from the team's timetable sheet
   (data/timetable-term5.json, inlined at build time as window.DIGII_TT).
   Programme structure from xime.org/pgdm: trimesters, 85% attendance bar, end-term up to 40%.
   Students, their electives, marks, attendance counts and class sizes are SAMPLE data.
   A "unit" is what a student attends: a course, or one group of a course (e.g. "MA G1"),
   or one section of International Business (e.g. "IB-B"). */
(function () {
  'use strict';
  var TT = window.DIGII_TT || { slots: { weekday: [], saturday: [] }, courses: [], sessions: [] };
  function now() { return window.DIGII_NOW ? new Date(window.DIGII_NOW) : new Date(); }
  function day0(d) { var x = new Date(d.getTime()); x.setHours(0, 0, 0, 0); return x; }
  function weekStart(d) { var x = day0(d), wd = x.getDay(); x.setDate(x.getDate() - (wd === 0 ? 6 : wd - 1)); return x; }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function dateKey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fromKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDay(d) { return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONS[d.getMonth()]; }
  function fmtDateTime(d) { return fmtDay(d) + ', ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  var institute = { name: 'XIME Bangalore', programme: 'PGDM', attendanceBar: 85, endTermMaxWeight: 40 };
  var batches = { 1: { name: 'PGDM 2026–28', term: 'Term 2', label: 'Year 1 (PGDM 2026–28)' }, 2: { name: 'PGDM 2025–27', term: 'Term 5', label: 'Year 2 (PGDM 2025–27, final year)' } };

  /* ---------- faculty: real names from the sheet, plus sample names used only for Term 3 results ---------- */
  var faculty = [], facById = {};
  function addFac(name, sample) { var id = slug(name); if (!facById[id]) { facById[id] = { id: id, name: name, sample: !!sample }; faculty.push(facById[id]); } return id; }
  function splitNames(s) { return String(s || '').replace(/\(anchor faculty\)/i, '').split(/\s*\/\s*|\s+and\s+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  [['meera', 'Dr. Meera Iyer'], ['thomas', 'Prof. Joseph Thomas'], ['sen', 'Dr. Anirban Sen'], ['nair', 'Prof. Lakshmi Nair'], ['gupta', 'Dr. Rohan Gupta'], ['rao', 'Dr. Kavitha Rao']]
    .forEach(function (f) { facById[f[0]] = { id: f[0], name: f[1], sample: true }; faculty.push(facById[f[0]]); });

  /* ---------- units from the sheet's legend ---------- */
  var SIZE = { group: 40, single: 55, section: 60, ba: 30 }; // sample class sizes for counts shown to faculty
  var units = [], unitById = {}, codeOf = {};
  function addUnit(u) { units.push(u); unitById[u.id] = u; }
  TT.courses.forEach(function (c) {
    codeOf[c.code] = c.code; (c.aliases || []).forEach(function (a) { codeOf[a] = c.code; });
    var base = { code: c.code, name: c.name, stream: c.stream, credits: c.stream === 'BA' ? 3 : 3, programme: c.programme || 'PGDM', year: 2 };
    function mk(id, group, info, extra) {
      var names = splitNames(info.faculty), ids = names.map(function (n) { return addFac(n); });
      addUnit(Object.assign({}, base, extra || {}, { id: id, group: group, faculty: ids[0], facultyIds: ids, facultyName: info.faculty.replace(/\s*\(anchor faculty\)/i, ' (anchor faculty)'), room: info.room,
        label: c.name + (group ? ' · ' + group : '') + (extra && extra.section ? ' · Section ' + extra.section : '') }));
    }
    if (c.bySection) Object.keys(c.bySection).forEach(function (sec) { mk('IB-' + sec, null, c.bySection[sec], { section: sec, size: SIZE.section, core: true }); });
    else if (c.groups) Object.keys(c.groups).forEach(function (g) { mk(c.code + ' ' + g, g, c.groups[g], { size: SIZE.group }); });
    else mk(c.code, null, c, { size: c.stream === 'BA' ? SIZE.ba : SIZE.single });
  });
  function parseItem(item) {
    var it = item.trim();
    Object.keys(codeOf).sort(function (a, b) { return b.length - a.length; }).some(function (alias) {
      if (it === alias) { it = codeOf[alias]; return true; }
      if (it.indexOf(alias + ' G') === 0) { it = codeOf[alias] + it.slice(alias.length); return true; }
      return false;
    });
    return unitById[it] ? it : null;
  }

  /* ---------- students (sample), each with a section and clash-free electives ---------- */
  var students = [
    { id: 'ananya', name: 'Ananya Rao', roll: 'XB25-014', programme: 'PGDM', year: 2, section: 'B', hostel: 'Hostel B', room: '214', age: 22, guardian: 'Mr. Suresh Rao', majors: 'Finance and Marketing', electives: ['B2B G2', 'BM&IMC G1', 'FRM G1', 'MA G1', 'AIM', 'VA&AI G1'] },
    { id: 'fatima', name: 'Fatima Khan', roll: 'XB25-021', programme: 'PGDM', year: 2, section: 'A', hostel: 'Hostel B', room: '118', age: 23, guardian: 'Mrs. Nasreen Khan', majors: 'Marketing and Operations', electives: ['B2B G1', 'BM&IMC G2', 'DM&GAI', 'MA G2', 'ERP', 'APD G2'] },
    { id: 'rahul', name: 'Rahul Menon', roll: 'XB25-030', programme: 'PGDM', year: 2, section: 'C', hostel: 'Hostel A', room: '221', age: 24, guardian: 'Mr. Vinod Menon', majors: 'Finance and Operations', electives: ['FRM G2', 'FIS', 'M&A', 'ERP', 'DT', 'VA&AI G2'] },
    { id: 'priya', name: 'Priya Das', roll: 'XB25-033', programme: 'PGDM', year: 2, section: 'D', hostel: 'Hostel B', room: '207', age: 23, guardian: 'Mrs. Rita Das', majors: 'HR and Marketing', electives: ['C&BM', 'HRC&OE', 'B2B G2', 'MA G2', 'HR TECH', 'APD G2'] },
    { id: 'neha', name: 'Neha Joshi', roll: 'XB25-041', programme: 'PGDM', year: 2, section: 'A', hostel: 'Hostel B', room: '233', age: 22, guardian: 'Mr. Anil Joshi', majors: 'Marketing and Finance', electives: ['B2B G2', 'BM&IMC G1', 'DM&GAI', 'MA G1', 'AIM', 'APD G1'] },
    { id: 'arjun', name: 'Arjun Nair', roll: 'XB25-002', programme: 'PGDM BA', year: 2, section: 'BA', hostel: 'Hostel A', room: '112', age: 24, guardian: 'Mrs. Geeta Nair', majors: 'Business Analytics', electives: ['FRM G2', 'ERP'] },
    { id: 'karthik', name: 'Karthik S', roll: 'XB26-003', programme: 'PGDM', year: 1, section: '', hostel: 'Hostel A', room: '305', age: 22, guardian: 'Mr. Srinivasan K', majors: '', electives: [] }
  ];
  function student(id) { return students.filter(function (s) { return s.id === id; })[0] || null; }
  function unitsOf(sid) {
    var s = student(sid); if (!s || s.year !== 2) return [];
    var own = s.section === 'BA' ? ['DE&BDA', 'C&IOT', 'CP'] : s.section ? ['IB-' + s.section] : [];
    return own.concat(s.electives).filter(function (u) { return unitById[u]; });
  }

  /* ---------- weekly template from the sheet ---------- */
  var slotsById = {};
  (TT.slots.weekday || []).concat(TT.slots.saturday || []).forEach(function (s) { slotsById[s[0]] = { id: s[0], start: s[1], end: s[2] }; });
  var DAYNUM = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  var template = [], unresolved = [];
  TT.sessions.forEach(function (s, i) {
    var t = s.slot ? slotsById[s.slot] : { start: s.start, end: s.end };
    var rows = String(s.rows || 'A-D').split(',').reduce(function (a, r) { r = r.trim(); return a.concat(r === 'A-D' ? ['A', 'B', 'C', 'D'] : [r]); }, []);
    s.items.forEach(function (item, j) {
      var base = { tid: 'T' + i + '-' + j, day: DAYNUM[s.day], start: t.start, end: t.end, slot: s.slot || null, block: s.label || '', rows: rows, note: s.note || '' };
      if (s.common) { template.push(Object.assign(base, { common: item, exceptUnits: s.exceptUnits || [] })); return; }
      if (s.perSection) { rows.forEach(function (sec) { var u = unitById['IB-' + sec]; template.push(Object.assign({}, base, { tid: base.tid + '-' + sec, unit: 'IB-' + sec, room: u ? u.room : '', roomNote: '' })); }); return; }
      var u = parseItem(item);
      if (!u) { if (/placement/i.test(item)) template.push(Object.assign(base, { common: item, exceptUnits: [] })); else unresolved.push(s.day + ' ' + item); return; }
      var room = s.roomOverride && s.roomOverride[item] ? s.roomOverride[item] : unitById[u].room;
      template.push(Object.assign(base, { unit: u, room: room, roomNote: s.roomOverride && s.roomOverride[item] ? 'Held in ' + room + ' this slot (note on the timetable)' : '' }));
    });
  });

  var holidays = [{ date: '2026-12-03', name: 'Mid-term break' }, { date: '2026-12-25', name: 'Christmas' }, { date: '2027-01-26', name: 'Republic Day' }];
  // Term 5 attendance so far for Ananya (held, attended). SAMPLE.
  var attendance = { ananya: { 'IB-B': [18, 17], 'B2B G2': [20, 18], 'BM&IMC G1': [20, 16], 'FRM G1': [18, 16], 'MA G1': [20, 19], 'AIM': [10, 10], 'VA&AI G1': [18, 17] } };

  var persona = 'dr-manoj-kumar'; // whom the faculty pane teaches as; switchable in the faculty tabs
  window.DigiiData = {
    now: now, day0: day0, weekStart: weekStart, addDays: addDays, dateKey: dateKey, fromKey: fromKey,
    fmtDay: fmtDay, fmtDateTime: fmtDateTime, DAYS: DAYS, MONS: MONS, slug: slug,
    institute: institute, batches: batches, tt: TT, slots: TT.slots, template: template, unresolved: unresolved,
    me: 'ananya', faculty: faculty, students: students, courses: units, units: units, enrolments: [],
    holidays: holidays, attendance: attendance,
    course: function (id) { return unitById[id] || null; }, unit: function (id) { return unitById[id] || null; },
    student: student, unitsOf: unitsOf,
    facultyName: function (id) { return facById[id] ? facById[id].name : id; },
    coursesOf: function (sid) { return unitsOf(sid).map(function (u) { return unitById[u]; }); },
    studentsOf: function (uid) { return students.filter(function (s) { return unitsOf(s.id).indexOf(uid) !== -1; }).map(function (s) { return s.id; }); },
    enrolled: function (sid, uid) { return unitsOf(sid).indexOf(uid) !== -1; },
    teaches: function (fid, uid) { var u = unitById[uid]; return !!u && u.facultyIds.indexOf(fid) !== -1; },
    unitsTaughtBy: function (fid) { return units.filter(function (u) { return u.facultyIds.indexOf(fid) !== -1; }); },
    teachingFaculty: function () { return faculty.filter(function (f) { return !f.sample && units.some(function (u) { return u.facultyIds.indexOf(f.id) !== -1; }); }); },
    persona: function () { return persona; }, setPersona: function (id) { if (facById[id]) persona = id; },
    holidayOn: function (d) { var k = dateKey(d); return holidays.filter(function (h) { return h.date === k; })[0] || null; }
  };
  window.DigiiData.enrolments = students.reduce(function (a, s) { return a.concat(unitsOf(s.id).map(function (u) { return { student: s.id, course: u }; })); }, []);
})();
