/* Shared fake data model for the student portal, shaped on XIME Bangalore's public PGDM structure
   (xime.org/pgdm, read 28 Nov 2026): 2-year fully residential PGDM in six trimesters; Term 2 (Oct–Dec)
   is first-year core courses, Term 5 (Oct–Dec) is second-year electives; absence in a course may not
   exceed 15% (so the attendance bar is 85%); end-term carries up to 40%, the rest is continuous
   assessment; 8-point grade scale A+ to F.
   People, elective titles, rooms, marks and attendance are SAMPLE data. Faculty names are fictional. */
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

  var institute = { name: 'XIME Bangalore', programme: 'PGDM', attendanceBar: 85, endTermMaxWeight: 40 };
  var batches = { 1: { name: 'PGDM 2026–28', term: 'Term 2', label: 'Year 1 (PGDM 2026–28)' }, 2: { name: 'PGDM 2025–27', term: 'Term 5', label: 'Year 2 (PGDM 2025–27, final year)' } };
  var faculty = [
    { id: 'meera', name: 'Dr. Meera Iyer', area: 'Finance' }, { id: 'thomas', name: 'Prof. Joseph Thomas', area: 'Marketing' },
    { id: 'sen', name: 'Dr. Anirban Sen', area: 'IT & Analytics' }, { id: 'nair', name: 'Prof. Lakshmi Nair', area: 'OB & HR' },
    { id: 'gupta', name: 'Dr. Rohan Gupta', area: 'Marketing' }, { id: 'rao', name: 'Dr. Kavitha Rao', area: 'General Management' }
  ];
  // The PGDM is fully residential, so every student has a hostel.
  var students = [
    { id: 'ananya', name: 'Ananya Rao', roll: 'XB25-014', programme: 'PGDM', year: 2, hostel: 'Hostel B', room: '214', age: 22, guardian: 'Mr. Suresh Rao', majors: 'Finance and Marketing' },
    { id: 'fatima', name: 'Fatima Khan', roll: 'XB25-021', programme: 'PGDM', year: 2, hostel: 'Hostel B', room: '118', age: 23, guardian: 'Mrs. Nasreen Khan', majors: 'Marketing and IT & Analytics' },
    { id: 'karthik', name: 'Karthik S', roll: 'XB26-003', programme: 'PGDM', year: 1, hostel: 'Hostel A', room: '305', age: 22, guardian: 'Mr. Srinivasan K', majors: '' },
    { id: 'rahul', name: 'Rahul Menon', roll: 'XB25-030', programme: 'PGDM', year: 2, hostel: 'Hostel A', room: '221', age: 24, guardian: 'Mr. Vinod Menon', majors: 'Finance and Operations' },
    { id: 'priya', name: 'Priya Das', roll: 'XB25-033', programme: 'PGDM', year: 2, hostel: 'Hostel B', room: '207', age: 23, guardian: 'Mrs. Rita Das', majors: 'Finance and HR' },
    { id: 'neha', name: 'Neha Joshi', roll: 'XB25-041', programme: 'PGDM', year: 2, hostel: 'Hostel B', room: '233', age: 22, guardian: 'Mr. Anil Joshi', majors: 'Marketing and Finance' },
    { id: 'arjun', name: 'Arjun Nair', roll: 'XB25-002', programme: 'PGDM', year: 2, hostel: 'Hostel A', room: '112', age: 24, guardian: 'Mrs. Geeta Nair', majors: 'Finance and IT & Analytics' }
  ];
  // Year 2 = Term 5 electives (sample titles in the site's elective areas). Year 1 = Term 2 core courses named on xime.org/pgdm.
  var courses = [
    { id: 'FIN511', name: 'Investment Analysis and Portfolio Management', faculty: 'meera', year: 2, credits: 3, area: 'Finance' },
    { id: 'FIN512', name: 'Financial Derivatives', faculty: 'meera', year: 2, credits: 2, area: 'Finance' },
    { id: 'MKT521', name: 'Consumer Behaviour', faculty: 'thomas', year: 2, credits: 3, area: 'Marketing' },
    { id: 'MKT522', name: 'Digital Marketing', faculty: 'gupta', year: 2, credits: 3, area: 'Marketing' },
    { id: 'ITA531', name: 'Business Analytics with Python', faculty: 'sen', year: 2, credits: 3, area: 'IT & Analytics' },
    { id: 'GM541', name: 'Negotiation Skills', faculty: 'nair', year: 2, credits: 2, area: 'General Management' },
    { id: 'CMA201', name: 'Cost & Management Accounting', faculty: 'meera', year: 1, credits: 3, area: 'Core' },
    { id: 'MKF202', name: 'Marketing Fundamentals', faculty: 'thomas', year: 1, credits: 3, area: 'Core' },
    { id: 'OPM203', name: 'Operations Management', faculty: 'sen', year: 1, credits: 3, area: 'Core' },
    { id: 'BLW204', name: 'Business Law', faculty: 'rao', year: 1, credits: 2, area: 'Core' },
    { id: 'OBH205', name: 'Organisational Behaviour - II', faculty: 'nair', year: 1, credits: 2, area: 'Core' },
    { id: 'MAC206', name: 'Macroeconomics', faculty: 'gupta', year: 1, credits: 3, area: 'Core' }
  ];
  var enrolments = [];
  students.forEach(function (s) {
    courses.forEach(function (c) {
      if (c.year !== s.year) return;
      if (s.id === 'fatima' && c.id === 'FIN512') return; // Fatima did not choose this elective
      enrolments.push({ student: s.id, course: c.id });
    });
  });
  // Weekly pattern: day 1 = Monday. Faculty always comes from the course (checked by tests); no faculty teaches two classes at once.
  var pattern = [
    ['FIN511', 1, '09:00', '10:30', 'LH-3'], ['MKT521', 1, '11:00', '12:30', 'LH-2'], ['ITA531', 1, '14:00', '15:30', 'Analytics lab'],
    ['FIN512', 2, '09:00', '10:30', 'Bloomberg Finance Lab'], ['MKT522', 2, '11:00', '12:30', 'LH-2'], ['GM541', 2, '14:00', '15:30', 'Seminar room'],
    ['FIN511', 3, '09:00', '10:30', 'LH-3'], ['MKT521', 3, '11:00', '12:30', 'LH-2'], ['ITA531', 3, '14:00', '15:30', 'Analytics lab'],
    ['FIN512', 4, '09:00', '10:30', 'Bloomberg Finance Lab'], ['MKT522', 4, '11:00', '12:30', 'LH-2'], ['GM541', 4, '14:00', '15:30', 'Seminar room'],
    ['FIN511', 5, '11:00', '12:30', 'LH-3'], ['MKT522', 5, '14:00', '15:30', 'LH-2'],
    ['CMA201', 1, '14:00', '15:30', 'LH-4'], ['MKF202', 2, '09:00', '10:30', 'LH-4'], ['CMA201', 4, '11:00', '12:30', 'LH-4'],
    ['OPM203', 5, '09:00', '10:30', 'LH-4'], ['BLW204', 3, '11:00', '12:30', 'LH-5'], ['OBH205', 1, '11:00', '12:30', 'LH-4'], ['MAC206', 3, '14:00', '15:30', 'LH-4']
  ];
  function courseOf(id) { for (var i = 0; i < courses.length; i++) if (courses[i].id === id) return courses[i]; return null; }
  var sessions = pattern.map(function (p, i) { return { id: 'S' + (i + 1), course: p[0], faculty: courseOf(p[0]).faculty, day: p[1], start: p[2], end: p[3], room: p[4] }; });
  // Holidays. Christmas and Republic Day are national holidays; the mid-term break is a sample institute holiday.
  var holidays = [{ date: '2026-12-03', name: 'Mid-term break' }, { date: '2026-12-25', name: 'Christmas' }, { date: '2027-01-26', name: 'Republic Day' }];
  // Term 5 attendance so far for Ananya: [classes held, classes attended].
  var attendance = { ananya: { FIN511: [20, 19], FIN512: [18, 16], MKT521: [20, 16], MKT522: [18, 17], ITA531: [20, 18], GM541: [12, 12] } };

  window.DigiiData = {
    now: now, day0: day0, weekStart: weekStart, addDays: addDays, dateKey: dateKey, fromKey: fromKey,
    fmtDay: fmtDay, fmtDateTime: fmtDateTime, DAYS: DAYS, MONS: MONS,
    institute: institute, batches: batches,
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
