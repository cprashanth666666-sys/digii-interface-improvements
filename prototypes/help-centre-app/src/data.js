/* Shared fake data model for the student portal (Sprint 1).
   One source for students, faculty, courses, enrolment, weekly sessions, holidays and the clock.
   This is the "mapping" behind search and timetable auto-update. Sample data only. */
(function () {
  'use strict';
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

  var faculty = [
    { id: 'meera', name: 'Dr. Meera Iyer' }, { id: 'thomas', name: 'Prof. Joseph Thomas' },
    { id: 'sen', name: 'Dr. Anirban Sen' }, { id: 'nair', name: 'Prof. Lakshmi Nair' },
    { id: 'gupta', name: 'Dr. Rohan Gupta' }, { id: 'rao', name: 'Dr. Kavitha Rao' }
  ];
  // age matters for outpass approval rules (provisional decision D1)
  var students = [
    { id: 'ananya', name: 'Ananya Rao', roll: 'XB25-014', programme: 'B.Com', year: 3, hostel: 'Hostel B', age: 22, guardian: 'Mr. Suresh Rao' },
    { id: 'fatima', name: 'Fatima Khan', roll: 'XB25-021', programme: 'B.Com', year: 3, hostel: '', age: 21, guardian: 'Mrs. Nasreen Khan' },
    { id: 'karthik', name: 'Karthik S', roll: 'XB26-003', programme: 'B.Com', year: 1, hostel: 'Hostel B', age: 17, guardian: 'Mr. Srinivasan K' },
    { id: 'rahul', name: 'Rahul Menon', roll: 'XB25-030', programme: 'B.Com', year: 3, hostel: 'Hostel A', age: 23, guardian: 'Mr. Vinod Menon' },
    { id: 'priya', name: 'Priya Das', roll: 'XB25-033', programme: 'B.Com', year: 3, hostel: 'Hostel C', age: 22, guardian: 'Mrs. Rita Das' },
    { id: 'neha', name: 'Neha Joshi', roll: 'XB25-041', programme: 'B.Com', year: 3, hostel: 'Hostel C', age: 22, guardian: 'Mr. Anil Joshi' },
    { id: 'arjun', name: 'Arjun Nair', roll: 'XB25-002', programme: 'B.Com', year: 3, hostel: 'Hostel A', age: 23, guardian: 'Mrs. Geeta Nair' }
  ];
  var courses = [
    { id: 'FIN502', name: 'Cost Accounting', faculty: 'meera', year: 3, credits: 3 },
    { id: 'ECO506', name: 'Managerial Economics', faculty: 'meera', year: 3, credits: 3 },
    { id: 'MKT501', name: 'Marketing Analytics', faculty: 'thomas', year: 3, credits: 3 },
    { id: 'OPS503', name: 'Supply Chain Management', faculty: 'sen', year: 3, credits: 3 },
    { id: 'HRM504', name: 'Organisational Behaviour', faculty: 'nair', year: 3, credits: 2 },
    { id: 'STR505', name: 'Business Strategy', faculty: 'gupta', year: 3, credits: 3 },
    { id: 'FIN101', name: 'Financial Accounting', faculty: 'meera', year: 1, credits: 3 },
    { id: 'QTM102', name: 'Business Statistics', faculty: 'rao', year: 1, credits: 3 }
  ];
  var enrolments = [];
  students.forEach(function (s) {
    courses.forEach(function (c) {
      if (c.year !== s.year) return;
      if (s.id === 'fatima' && c.id === 'ECO506') return; // Fatima chose a different elective
      enrolments.push({ student: s.id, course: c.id });
    });
  });
  // Weekly pattern: day 1 = Monday. Faculty always comes from the course (checked by tests).
  var pattern = [
    ['FIN502', 1, '09:00', '10:30', 'LH-3'], ['MKT501', 1, '11:00', '12:30', 'LH-2'], ['OPS503', 1, '14:00', '15:30', 'LH-3'],
    ['ECO506', 2, '09:00', '10:30', 'LH-1'], ['HRM504', 2, '11:00', '12:30', 'LH-3'], ['STR505', 2, '14:00', '15:30', 'LH-2'],
    ['FIN502', 3, '09:00', '10:30', 'LH-3'], ['MKT501', 3, '11:00', '12:30', 'Lab 2'], ['OPS503', 3, '14:00', '15:30', 'LH-3'],
    ['ECO506', 4, '09:00', '10:30', 'LH-1'], ['STR505', 4, '11:00', '12:30', 'LH-2'], ['HRM504', 4, '14:00', '15:30', 'Seminar room'],
    ['FIN502', 5, '11:00', '12:30', 'LH-3'], ['STR505', 5, '14:00', '15:30', 'LH-2'],
    ['FIN101', 1, '09:00', '10:30', 'LH-4'], ['QTM102', 2, '09:00', '10:30', 'LH-4'], ['FIN101', 4, '11:00', '12:30', 'LH-4'], ['QTM102', 5, '09:00', '10:30', 'Lab 1']
  ];
  function courseOf(id) { for (var i = 0; i < courses.length; i++) if (courses[i].id === id) return courses[i]; return null; }
  var sessions = pattern.map(function (p, i) { return { id: 'S' + (i + 1), course: p[0], faculty: courseOf(p[0]).faculty, day: p[1], start: p[2], end: p[3], room: p[4] }; });
  // Institute holidays (sample). Text label always shown; colour is extra.
  var holidays = [
    { date: '2026-11-04', name: 'Diwali break' }, { date: '2026-12-03', name: "Founders' Day" },
    { date: '2026-12-25', name: 'Christmas' }, { date: '2027-01-26', name: 'Republic Day' }
  ];
  // Attendance so far this term for Ananya (sessions held / attended).
  var attendance = { ananya: { FIN502: [30, 22], ECO506: [20, 18], MKT501: [20, 17], OPS503: [20, 16], HRM504: [14, 13], STR505: [20, 17] } };

  window.DigiiData = {
    now: now, day0: day0, weekStart: weekStart, addDays: addDays, dateKey: dateKey, fromKey: fromKey,
    fmtDay: fmtDay, fmtDateTime: fmtDateTime, DAYS: DAYS, MONS: MONS,
    me: 'ananya', faculty: faculty, students: students, courses: courses, enrolments: enrolments,
    sessions: sessions, holidays: holidays, attendance: attendance,
    course: courseOf,
    student: function (id) { return students.filter(function (s) { return s.id === id; })[0] || null; },
    facultyName: function (id) { var f = faculty.filter(function (x) { return x.id === id; })[0]; return f ? f.name : id; },
    coursesOf: function (sid) { return enrolments.filter(function (e) { return e.student === sid; }).map(function (e) { return courseOf(e.course); }); },
    studentsOf: function (cid) { return enrolments.filter(function (e) { return e.course === cid; }).map(function (e) { return e.student; }); },
    enrolled: function (sid, cid) { return enrolments.some(function (e) { return e.student === sid && e.course === cid; }); },
    holidayOn: function (d) { var k = dateKey(d); return holidays.filter(function (h) { return h.date === k; })[0] || null; }
  };
})();
