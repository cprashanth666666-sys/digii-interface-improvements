/* Ask Digii (PRD ASK-01 to ASK-04): one place to ask a question or search the portal.
   - The launcher sits in the pinned student header ("Ask or search", Ctrl+K or "/").
   - On a wide portal the panel docks beside the page; narrower it slides over the page; on a phone it fills the screen.
   - Typing shows matching pages and items at once; Enter asks. Answers are written from the student's own
     (sample) data: timetable, attendance, marks, exams, mess, outpass, fees, deadlines, requests, placements,
     notices, spaces and feedback. Each answer names its source and offers the page that holds the detail.
   - With nothing typed, the panel opens on insights picked for this student from the same data.
   There is no AI model in this prototype: answers are rules over portal data, so they cannot invent facts.
   Typed text is escaped before it is shown. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var st;
  function reset() { st = { open: false, msgs: [], draft: '', sel: -1, last: null, keep: false, fresh: false }; }
  reset();

  /* ---------- small helpers ---------- */
  var ICO = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    send: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    go: '<path d="M7 17 17 7M9 7h8v8"/>',
    ask: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    clear: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'
  };
  function svg(k, n) { return '<svg aria-hidden="true" width="' + (n || 18) + '" height="' + (n || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICO[k] + '</svg>'; }
  function hm(d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function at(k, t) { var d = Dd.fromKey(k), p = String(t).split(':'); d.setHours(+p[0], +p[1], 0, 0); return d; }
  function today() { return Dd.dateKey(Dd.now()); }
  function dayWord(k) { var t = today(), tm = Dd.dateKey(Dd.addDays(Dd.day0(Dd.now()), 1)); return k === t ? 'today' : k === tm ? 'tomorrow' : 'on ' + Dd.fmtDay(Dd.fromKey(k)); }
  function when(d) { var k = Dd.dateKey(d), w = dayWord(k); return (w.indexOf('on ') === 0 ? w.slice(3) : w.charAt(0).toUpperCase() + w.slice(1)) + ', ' + hm(d); }
  function inDays(d) { var n = Math.round((Dd.day0(d) - Dd.day0(Dd.now())) / 86400000); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days'; }
  function rupees(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function pct(x) { return (Math.round(x * 10) / 10).toFixed(1) + '%'; }
  function first() { var s = Dd.student(Dd.me); return s ? s.name.split(' ')[0] : ''; }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function words(s) { return String(s).toLowerCase().split(/[^a-z0-9&]+/).filter(Boolean); }
  function norm(q) { return String(q || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[?!.,;]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function name(u) { return u.label || u.name; }
  var BAR = (Dd.institute && Dd.institute.attendanceBar) || 85;
  var ACTIVE = { normal: 1, movedIn: 1, added: 1 };

  /* ---------- understanding the question ---------- */
  function dayOf(q) {
    var n = Dd.day0(Dd.now()), mk = function (off) { var d = Dd.addDays(n, off); return { key: Dd.dateKey(d), date: d }; };
    if (/\bday after tomorrow\b/.test(q)) return mk(2);
    if (/\b(tomorrow|tmrw|tmr)\b/.test(q)) return mk(1);
    if (/\byesterday\b/.test(q)) return mk(-1);
    if (/\b(today|tonight|this (morning|afternoon|evening))\b/.test(q)) return mk(0);
    var m = q.match(/\b(sun|mon|tue|tues|wed|wednes|thu|thur|thurs|fri|sat|satur)(day)?\b/);
    if (m) { var want = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(m[1].slice(0, 3)); var off = (want - n.getDay() + 7) % 7; return mk(off === 0 && /\bnext\s+(sun|mon|tue|wed|thu|fri|sat)/.test(q) ? 7 : off); }
    return null;
  }
  function timeOf(q) {
    var m = q.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/) || q.match(/\b(\d{1,2}):(\d{2})\b/);
    if (!m) return null;
    var h = +m[1], mi = +(m[2] || 0);
    if (m[3] === 'pm' && h < 12) h += 12; if (m[3] === 'am' && h === 12) h = 0;
    return h > 23 || mi > 59 ? null : { h: h, m: mi };
  }
  /* Course names share words ("Marketing" is in three), so a course is matched by its code, its full name,
     its initials or a word only it has. A tie means the question is ambiguous. */
  var STOP = ['and', 'the', 'for', 'with', 'management', 'marketing', 'business', 'section', 'risk'];
  function courseOf(q) {
    var best = [], top = 0;
    Dd.coursesOf(Dd.me).forEach(function (u) {
      var score = 0, code = u.code.toLowerCase(), ws = words(u.name);
      [code, code.replace(/&/g, ''), code.replace(/&/g, ' and ')].forEach(function (c) { if (new RegExp('(^|[^a-z0-9])' + reEsc(c) + '([^a-z0-9]|$)').test(q)) score = Math.max(score, 3); });
      if (q.indexOf(u.name.toLowerCase()) !== -1) score = Math.max(score, 5);
      var ini = ws.filter(function (w) { return w !== 'and' && w !== 'for'; }).map(function (w) { return w.charAt(0); }).join('');
      if (ini.length >= 3 && new RegExp('\\b' + reEsc(ini) + '\\b').test(q)) score = Math.max(score, 3);
      ws.forEach(function (w) { if (w.length >= 4 && STOP.indexOf(w) === -1 && new RegExp('\\b' + reEsc(w)).test(q)) score += 1; });
      if (score > top) { top = score; best = [u]; } else if (score && score === top) best.push(u);
    });
    // no clear match, but a shared word ("marketing", "management"): offer the courses that share it
    if (!top) {
      var cs = Dd.coursesOf(Dd.me);
      words(q).filter(function (w) { return w.length >= 4; }).some(function (w) {
        var hit = cs.filter(function (u) { return words(u.name).indexOf(w) !== -1; });
        if (hit.length > 1) { best = hit; return true; } return false;
      });
      return { one: null, many: best.length > 1 ? best : null };
    }
    return { one: best.length === 1 ? best[0] : null, many: best.length > 1 ? best : null };
  }
  var INTENTS = [
    ['help', /\b(what can you( do)?|what do you know|how (do|does) (this|you) work|help me use)\b/],
    ['hello', /^(hi|hello|hey|hii+|good (morning|afternoon|evening)|thanks|thank you|ok thanks)\b/],
    ['theme', /\b(dark|light|system) (mode|theme)\b/],
    ['brief', /\b(my day|plan for today|today'?s plan|brief me|anything i should know|what should i (know|do)( today)?|how am i doing overall|dashboard)\b/],
    ['raise', /\b(broken|not working|isn'?t working|doesn'?t work|leak(s|ing)?|damaged|stopped working|no (water|power|electricity|internet)|power cut|repair|needs fixing)\b/],
    ['attendance', /\b(attendance|attend|skip|skips|bunk|bunking|miss(ed)? (a |any )?(class|lecture)|absent|absence|short of)\b/],
    ['exams', /\b(exams?|end ?-?term|hall ticket|seat(ing)? (plan|number))\b/],
    ['marks', /\b(marks?|grades?|scores?|results?|gpa|tgpa|cgpa|performance|how am i doing|doing in|scored)\b/],
    ['feedback', /\b(feedback|survey|rate (my|the) course)\b/],
    ['fees', /\b(fees?|payments?|pay|instal+ments?|receipts?|dues|owe)\b/],
    ['outpass', /\b(out ?pass|go out|going out|leave (the )?campus|outing|gate|curfew|pass code|my pass)\b/],
    ['mess', /\b(mess|dinner|lunch|breakfast|snacks?|food|eat|menu|meals?|hungry)\b/],
    ['deadlines', /\b(due|deadlines?|assignments?|quiz(zes)?|projects?|submit|submission|pending|to ?-?do|coming up)\b/],
    ['requests', /\b(requests?|complaints?|tickets?|hc-?\d+|maintenance|technician)\b/],
    ['placements', /\b(placements?|interviews?|compan(y|ies)|offers?|shortlist(ed)?|drives?|recruit(er|ers|ment)?|jobs?|rsvp)\b/],
    ['events', /\b(events?|notices?|announcements?|announced|clubs?|workshops?|news|happening|fest)\b/],
    ['spaces', /\b(book (a )?(room|pod|court|machine)|reading pods?|pods?|discussion rooms?|laundry|washing machines?|badminton|courts?|spaces?|study rooms?)\b/],
    ['holiday', /\b(holidays?|break|day off|off days?|vacation)\b/],
    ['profile', /\b(roll (no|number)|my (room|hostel|profile|details|programme|majors?|section)|who am i)\b/],
    ['classes', /\b(class(es)?|lectures?|timetable|time table|schedule|periods?|room|where is|free (time|period|slot)|teach(es|er|ing)?|faculty|professor|prof|sir|ma'?am)\b/],
    ['brief', /\b(what'?s (on|up)|summary|summari[sz]e|overview|brief)\b/]
  ];
  var GREETING = /^((hi+|hello|hey|good (morning|afternoon|evening)|ok thanks|thanks|thank you)\b( there\b| digii\b)?\s*)+/;
  var PAGES = [
    ['go:home', 'Today', 'today home dashboard start'],
    ['go:tt', 'Timetable', 'timetable schedule classes week calendar lectures'],
    ['go:tt:att', 'Attendance', 'attendance present absent'],
    ['go:results', 'Results', 'results marks grades scores'],
    ['go:results:exams', 'Exams', 'exams end-term hall ticket'],
    ['go:results:feedback', 'Course feedback', 'feedback survey forms'],
    ['go:mess', 'Mess', 'mess food menu dinner lunch breakfast meals'],
    ['go:outpass', 'Outpass', 'outpass gate pass outing leave'],
    ['act:passes', 'My passes', 'passes'],
    ['go:fees', 'Fees and receipts', 'fees payment receipts instalments'],
    ['go:spaces', 'Spaces', 'spaces book rooms pods courts laundry'],
    ['go:campus', 'Campus', 'campus notices events clubs news'],
    ['go:place', 'Placements', 'placements interviews jobs companies'],
    ['go:maint', 'Help', 'help requests complaints maintenance repairs tickets'],
    ['go:maint:private', 'Private help', 'private counsellor warden concern'],
    ['go:profile', 'Me', 'me profile settings theme notifications account']
  ];
  function pagesFor(q) {
    var toks = words(q.replace(/^(open|go to|goto|take me to|show me|show)\s+/, '')).filter(function (w) { return w.length >= 2; });
    if (!toks.length) return [];
    return PAGES.filter(function (p) {
      var ws = words(p[1] + ' ' + p[2]);
      return toks.every(function (t) { return ws.some(function (w) { return w.indexOf(t) === 0; }); });
    });
  }
  function intentOf(q) { for (var i = 0; i < INTENTS.length; i++) if (INTENTS[i][1].test(q)) return INTENTS[i][0]; return null; }

  /* ---------- answers ---------- */
  function A(text, o) { return Object.assign({ text: text, points: [], acts: [], chips: [], source: '' }, o || {}); }
  function link(label, l) { return { label: label, link: l }; }

  function classes(q, e) {
    var T = window.DigiiTimetable; if (!T) return null;
    var n = Dd.now(), t0 = today();
    var occ = function (k) { return T.dayFor(Dd.me, k).filter(function (o) { return o.unit; }).sort(function (a, b) { return a.start.localeCompare(b.start); }); };
    var line = function (o) { var u = Dd.unit(o.unit); return o.start + '–' + o.end + ' · ' + name(u) + ' · ' + o.room + (o.state === 'cancelled' ? ' (cancelled)' : o.state === 'movedIn' ? ' (moved to this time)' : o.state === 'added' ? ' (extra session)' : ''); };
    var acts = [link('Open timetable', 'go:tt')], src = 'Term 5 timetable';
    if (e.course) {
      var u = e.course;
      for (var i = 0; i < 14; i++) {
        var k = Dd.dateKey(Dd.addDays(Dd.day0(n), i));
        var o = occ(k).filter(function (x) { return x.unit === u.id && ACTIVE[x.state] && at(k, x.end) > n; })[0];
        if (o) {
          var r = T.attendance(Dd.me).filter(function (x) { return x.c.id === u.id; })[0];
          var now = at(k, o.start) <= n;
          return A((now ? 'Your ' + u.name + ' class is on now, until ' + o.end : 'Your next ' + u.name + ' class is ' + dayWord(k) + ', ' + o.start + '–' + o.end) + ', in ' + o.room + ' with ' + u.facultyName + '.',
            { points: r ? [{ t: 'Attendance ' + pct(r.pct) + (r.low ? ': below ' + BAR + '%, attend the next ' + r.need : r.canMiss ? ': ' + plural(r.canMiss, 'skip') + ' left' : ': no skips left'), warn: r.low || !r.canMiss }] : [], acts: acts, source: src });
        }
      }
      return A('There is no ' + u.name + ' class in the next two weeks.', { acts: acts, source: src });
    }
    if (/\bfree\b/.test(q)) {
      var left = occ(t0).filter(function (o) { return ACTIVE[o.state] && at(t0, o.end) > n; });
      if (!left.length) return A('You have no more classes today, so the rest of the day is free.', { acts: acts, source: src });
      var gaps = [], from = hm(n);
      left.forEach(function (o) { if (o.start > from) gaps.push(from + '–' + o.start); if (o.end > from) from = o.end; });
      return A('You are free ' + (gaps.length ? gaps.join(', ') + ' and ' : '') + 'after ' + from + ' today.', { points: left.map(function (o) { return { t: 'Busy ' + line(o) }; }), acts: acts, source: src });
    }
    if (e.day) {
      var k2 = e.day.key, d = e.day.date, hol = Dd.holidayOn(d), list = occ(k2);
      var label = dayWord(k2) === 'today' ? 'today' : dayWord(k2) === 'tomorrow' ? 'tomorrow' : 'on ' + Dd.fmtDay(d);
      if (hol) return A(Dd.fmtDay(d) + ' is a holiday (' + hol.name + '), so there are no classes.', { acts: acts, source: 'Academic calendar' });
      if (!list.length) return A('You have no classes ' + label + (d.getDay() === 0 ? ': it is a Sunday.' : '.'), { acts: acts, source: src });
      var on = list.filter(function (o) { return ACTIVE[o.state]; }).length;
      return A('You have ' + plural(on, 'class', 'classes') + ' ' + label + '.', { points: list.map(function (o) { return { t: line(o), warn: o.state === 'cancelled' || o.state === 'movedIn' }; }), acts: acts, source: src });
    }
    var nx = T.nextClass(Dd.me);
    if (!nx) return A('You have no classes in the next two weeks.', { acts: acts, source: src });
    var nu = Dd.unit(nx.unit), later = nx.date === t0 ? occ(t0).filter(function (o) { return ACTIVE[o.state] && o.key !== nx.key && o.start > nx.start; }) : [];
    return A('Your next class is ' + name(nu) + ', ' + dayWord(nx.date) + ' at ' + nx.start + '–' + nx.end + ', in ' + nx.room + ' with ' + nu.facultyName + '.',
      { points: later.map(function (o) { return { t: 'Later today: ' + line(o) }; }), acts: acts, source: src, chips: ['What are my classes tomorrow?'] });
  }

  function attendance(q, e) {
    var T = window.DigiiTimetable; if (!T) return null;
    var rows = T.attendance(Dd.me), acts = [link('Open attendance', 'go:tt:att')], src = 'Attendance records (sample)';
    var skipQ = /\b(skip|bunk|miss)\b/.test(q);
    var says = function (r) {
      var c = r.c.name;
      if (r.low) return (skipQ ? 'Better not. ' : '') + 'You are at ' + pct(r.pct) + ' in ' + c + ', below the ' + BAR + '% line. Attend the next ' + plural(r.need, 'class', 'classes') + ' to get back to ' + BAR + '%.';
      if (!r.canMiss) return (skipQ ? 'Better not. ' : '') + 'You are at ' + pct(r.pct) + ' in ' + c + ', right at the edge: missing one more class takes you below ' + BAR + '%.';
      return (skipQ ? 'Yes. ' : '') + 'You are at ' + pct(r.pct) + ' in ' + c + '. You can miss ' + plural(r.canMiss, 'more class', 'more classes') + ' and stay at ' + BAR + '% or above.';
    };
    if (e.course) {
      var r = rows.filter(function (x) { return x.c.id === e.course.id; })[0];
      if (!r) return A('I have no attendance for ' + e.course.name + ' yet.', { acts: acts, source: src });
      return A(says(r), { points: [{ t: 'Attended ' + r.attended + ' of ' + r.held + ' classes held' }], acts: acts, source: src, chips: ['When is my next ' + e.course.name + ' class?'] });
    }
    var held = 0, got = 0; rows.forEach(function (x) { held += x.held; got += x.attended; });
    var risky = rows.slice().sort(function (a, b) { return a.pct - b.pct; }), low = risky.filter(function (x) { return x.low; }), edge = risky.filter(function (x) { return !x.low && !x.canMiss; });
    var text = 'Overall you are at ' + pct(held ? 100 * got / held : 0) + ' across ' + plural(rows.length, 'course') + '. ';
    text += low.length ? plural(low.length, 'course is', 'courses are') + ' below ' + BAR + '%: ' + low.map(function (x) { return x.c.name + ' (' + pct(x.pct) + ', attend the next ' + x.need + ')'; }).join('; ') + '.'
      : edge.length ? 'None is below ' + BAR + '%, but ' + edge.map(function (x) { return x.c.name; }).join(' and ') + (edge.length === 1 ? ' has' : ' have') + ' no skips left.' : 'Every course is above ' + BAR + '%.';
    return A(text, { points: risky.slice(0, 4).map(function (x) { return { t: x.c.name + ': ' + pct(x.pct) + (x.low ? ', attend the next ' + x.need : x.canMiss ? ', ' + plural(x.canMiss, 'skip') + ' left' : ', no skips left'), warn: x.low || !x.canMiss }; }), acts: acts, source: src,
      chips: low.length ? ['When is my next ' + low[0].c.name + ' class?'] : [] });
  }

  function marks(q, e) {
    var R = window.DigiiResults; if (!R) return null;
    var mine = R.all().filter(function (c) { return c.term === 't5' && Dd.enrolled(Dd.me, c.unit); }), acts = [link('Open results', 'go:results')], src = 'Results (sample marks)';
    var of = function (c) { var t = R.totals(c); return { t: t, p: t.weight ? 100 * t.total / t.weight : 0 }; };
    if (e.course) {
      var c = mine.filter(function (x) { return x.unit === e.course.id; })[0];
      if (!c) return A('No marks are published for ' + e.course.name + ' yet.', { acts: acts, source: src });
      var m = of(c), left = c.components.filter(function (x) { return !x.published; });
      return A('In ' + e.course.name + ' you have ' + m.t.total.toFixed(1) + ' of the ' + m.t.weight + ' marks published so far (' + Math.round(m.p) + '%, ' + R.grade(m.p)[0] + ' on what is in).' +
        (left.length ? ' Still to come: ' + left.map(function (x) { return x.name + ' (' + x.weight + ')'; }).join(', ') + '.' : ' All parts are published.'),
        { points: c.components.filter(function (x) { return x.published; }).map(function (x) { return { t: x.name + ': ' + (x.score / x.max * x.weight).toFixed(1) + ' of ' + x.weight }; }), acts: acts, source: src, chips: ['When is my ' + e.course.name + ' exam?'] });
    }
    var rows = mine.map(function (c) { return { c: c, m: of(c) }; }).sort(function (a, b) { return b.m.p - a.m.p; });
    var tot = 0, w = 0; rows.forEach(function (r) { tot += r.m.t.total; w += r.m.t.weight; });
    var best = rows[0], worst = rows[rows.length - 1], t3 = R.tgpa('t3');
    return A('So far this term you have ' + Math.round(tot) + ' of ' + w + ' published marks (' + Math.round(100 * tot / w) + '%). Strongest: ' + Dd.unit(best.c.unit).name + ' (' + Math.round(best.m.p) + '%). Needs the most attention: ' + Dd.unit(worst.c.unit).name + ' (' + Math.round(worst.m.p) + '%).' + (t3 ? ' Your Term 3 TGPA was ' + t3.toFixed(2) + '.' : ''),
      { points: rows.map(function (r) { return { t: Dd.unit(r.c.unit).name + ': ' + Math.round(r.m.p) + '% · ' + R.grade(r.m.p)[0], warn: r === worst }; }), acts: acts, source: src, chips: ['Marks in ' + Dd.unit(worst.c.unit).name] });
  }

  function exams(q, e) {
    var R = window.DigiiResults; if (!R || !R.exams) return null;
    var list = R.exams().sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); }), acts = [link('Open exams', 'go:results:exams')], src = 'Exam schedule (sample)';
    var line = function (x) { return Dd.fmtDay(Dd.fromKey(x.date)) + ', ' + x.start + '–' + x.end + ' · ' + Dd.unit(x.unit).name; };
    var low = window.DigiiTimetable ? window.DigiiTimetable.attendance(Dd.me).filter(function (r) { return r.low; }) : [];
    var warn = low.length ? [{ t: 'Attendance below ' + BAR + '% in ' + low.map(function (r) { return r.c.name; }).join(', ') + ': check your hall ticket status', warn: true }] : [];
    if (e.course) {
      var x = list.filter(function (y) { return y.unit === e.course.id; })[0];
      return x ? A('Your ' + e.course.name + ' end-term exam is on ' + Dd.fmtDay(Dd.fromKey(x.date)) + ', ' + x.start + '–' + x.end + ', in ' + x.room + ' (seat ' + x.seat + ').', { acts: acts, source: src })
        : A('I cannot find an end-term exam for ' + e.course.name + '.', { acts: acts, source: src });
    }
    if (!list.length) return A('No end-term exams are scheduled for you yet.', { acts: acts, source: src });
    if (e.day) {
      var on = list.filter(function (y) { return y.date === e.day.key; });
      if (on.length) return A('You have ' + plural(on.length, 'end-term exam') + ' ' + dayWord(e.day.key) + '.', { points: warn.concat(on.map(function (x) { return { t: line(x) + ' · ' + x.room + ' (seat ' + x.seat + ')' }; })), acts: acts, source: src });
      var nxt = list.filter(function (y) { return y.date > e.day.key; })[0];
      return A('You have no end-term exam ' + dayWord(e.day.key) + '.' + (nxt ? ' The next one is ' + Dd.unit(nxt.unit).name + ' on ' + Dd.fmtDay(Dd.fromKey(nxt.date)) + ' at ' + nxt.start + '.' : ''), { acts: acts, source: src });
    }
    var f = list[0];
    return A('You have ' + plural(list.length, 'end-term exam') + '. The first is ' + Dd.unit(f.unit).name + ' on ' + Dd.fmtDay(Dd.fromKey(f.date)) + ' at ' + f.start + ', ' + inDays(Dd.fromKey(f.date)) + ', in ' + f.room + ' (seat ' + f.seat + ').',
      { points: warn.concat(list.map(function (x) { return { t: line(x) }; })), acts: acts, source: src });
  }

  function mess(q, e) {
    var M = window.DigiiMess; if (!M) return null;
    var meals = M.meals(), n = Dd.now(), now = n.getHours() * 60 + n.getMinutes(), acts = [link('Open Mess', 'go:mess')], src = 'Mess timetable (sample menu)';
    var named = meals.filter(function (x) { return new RegExp('\\b' + x.id + '|\\b' + x.name.toLowerCase()).test(q); })[0];
    var ev = M.upcoming().filter(function (x) { return x.date <= Dd.dateKey(Dd.addDays(n, 7)); });
    var evPts = ev.map(function (x) { return { t: 'Special: ' + x.title + ', ' + Dd.fmtDay(Dd.fromKey(x.date)) + ' ' + x.time + ' · ' + x.place }; });
    if (e.day && e.day.key !== today()) {
      var menu = M.menu(e.day.date.getDay()), lbl = dayWord(e.day.key);
      if (named) return A(named.name + ' ' + lbl + ' is ' + named.start + '–' + named.end + ' at ' + named.venue + '. Menu: ' + menu[named.id] + '.', { acts: acts, source: src });
      return A('The mess menu ' + lbl + ':', { points: meals.map(function (m) { return { t: m.name + ' ' + m.start + '–' + m.end + ': ' + menu[m.id] }; }).concat(evPts), acts: acts, source: src });
    }
    var m = named || meals.filter(function (x) { return now < M.mins(x.end); })[0];
    var tomorrow = !m || now >= M.mins(m.end);
    if (!m) m = meals[0];
    var menu2 = M.menu((n.getDay() + (tomorrow ? 1 : 0)) % 7)[m.id];
    var lead = tomorrow ? (named ? m.name + ' is over for today. ' : 'The mess is closed for the night. ') + m.name + ' tomorrow is ' : m.name + ' today is ';
    var state = tomorrow ? '' : now >= M.mins(m.start) ? ' It is being served now.' : ' It opens at ' + m.start + '.';
    return A(lead + m.start + '–' + m.end + ' at ' + m.venue + '.' + state + (menu2 ? ' Menu: ' + menu2 + '.' : '') + (m.changed ? ' Changed: ' + m.changed + '.' : ''), { points: evPts, acts: acts, source: src, chips: ['What is on the menu tomorrow?'] });
  }

  function outpass(q, e) {
    var O = window.DigiiOutpass; if (!O || !O.rules) return null;
    var r = O.rules, p = O.active(Dd.me), acts = [link('Open Outpass', 'go:outpass')], src = 'Outpass rules (sample rules)';
    if (p) {
      var s = O.stateOf(p);
      return A((s === 'pending' ? 'Your pass request is waiting for the warden.' : 'You have a pass: code ' + p.code + '. ' + O.countdown(p) + '.') + ' Be back by ' + r.curfew + '.', { acts: [link('Show my pass', 'act:passes')], source: src });
    }
    var t = timeOf(q), k = e.day ? e.day.key : today(), n = Dd.now(), day = dayWord(k), isToday = k === today();
    if (e.day && (k < today() || k > Dd.dateKey(Dd.addDays(Dd.day0(n), 7)))) return A('Gate slots can be booked for today or within the next 7 days.', { acts: acts, source: src });
    if (t) {
      var book = function (s) { return link('Book ' + s, 'act:book:' + s + ':' + k); };
      var slot = ('0' + t.h).slice(-2) + ':00', d = at(k, slot), firstH = parseInt(r.first, 10), lastH = parseInt(r.last, 10);
      if (t.h < firstH || t.h > lastH) return A('Day outings leave between ' + r.first + ' and ' + r.last + ', so ' + ('0' + t.h).slice(-2) + ':' + ('0' + t.m).slice(-2) + ' is outside the gate hours. Overnight leave needs approval from ' + r.warden + '.', { acts: acts, source: src });
      if (d < new Date(n.getTime() - 30 * 60000)) return A('The ' + slot + ' gate slot has already passed ' + day + '.', { acts: acts, source: src });
      var left = O.seatsLeft(k, slot);
      if (left <= 0) {
        for (var h2 = t.h + 1; h2 <= lastH; h2++) { var s2 = ('0' + h2).slice(-2) + ':00', l2 = O.seatsLeft(k, s2); if (l2 > 0) return A('The ' + slot + ' gate slot is full ' + day + '. The next one with room is ' + s2 + ', with ' + plural(l2, 'place') + ' left. Be back by ' + r.curfew + '.', { acts: [book(s2)].concat(acts), source: src }); }
        return A('The ' + slot + ' gate slot is full ' + day + ', and so are the later ones.', { acts: acts, source: src });
      }
      return A('Yes. The ' + slot + ' gate slot ' + (isToday ? 'today' : day) + ' has ' + plural(left, 'place') + ' left. You get the pass code at once and must be back by ' + r.curfew + '.', { acts: [book(slot)].concat(acts), source: src });
    }
    return A('For a day outing, leave between ' + r.first + ' and ' + r.last + ' and be back by ' + r.curfew + '. Book a gate slot under Outpass and you get the pass code at once. Overnight leave needs approval from ' + r.warden + '.', { acts: acts, source: src, chips: ['Can I go out at 5 pm?'] });
  }

  function deadlines(q, e) {
    var Dl = window.DigiiDeadlines; if (!Dl) return null;
    var kind = /assignment/.test(q) ? 'assignment' : /quiz/.test(q) ? 'quiz' : /project/.test(q) ? 'project' : /feedback/.test(q) ? 'feedback' : null;
    var n = Dd.now(), span = /next week|two weeks|2 weeks|fortnight|all/.test(q) ? 14 : 7;
    var list = Dl.items().filter(function (x) { return !kind || x.kind === kind; });
    if (e.day) list = list.filter(function (x) { return Dd.dateKey(x.due) === e.day.key; });
    else list = list.filter(function (x) { return x.due <= Dd.addDays(n, span); });
    var what = kind ? kind + (kind === 'quiz' ? 'zes' : 's') : 'things';
    var scope = e.day ? dayWord(e.day.key) : 'in the next ' + span + ' days';
    var acts = [link('Open Today', 'go:home')];
    if (!list.length) return A('Nothing ' + (kind ? 'of that kind ' : '') + 'is due ' + scope + '.', { acts: acts, source: 'Coming up list' });
    return A(plural(list.length, kind || 'thing', what) + (list.length === 1 ? ' is' : ' are') + ' due ' + scope + '. First: ' + list[0].title + ', ' + when(list[0].due) + ' (' + inDays(list[0].due) + ').',
      { points: list.map(function (x) { return { t: when(x.due) + ' · ' + x.label + ' · ' + x.title, warn: x.due - n < 2 * 86400000 }; }), acts: acts, source: 'Coming up list', chips: span === 7 && !e.day ? ['What is due in the next two weeks?'] : [] });
  }

  function fees() {
    var F = window.DigiiFees; if (!F) return null;
    var list = F.items(), due = list.filter(function (x) { return !x.paid; }).sort(function (a, b) { return a.due - b.due; });
    var total = list.reduce(function (a, x) { return a + x.amount; }, 0), paid = list.filter(function (x) { return x.paid; }).reduce(function (a, x) { return a + x.amount; }, 0);
    var acts = [link('Open fees', 'go:fees')], src = 'Fees and receipts (sample amounts)';
    var share = 'You have paid ' + rupees(paid) + ' of ' + rupees(total) + ' this year (' + Math.round(100 * paid / total) + '%).';
    if (!due.length) return A('Nothing is due. ' + share, { acts: acts, source: src });
    var x = due[0];
    return A(rupees(x.amount) + ' for ' + x.title.toLowerCase() + ' is due ' + when(x.due) + ', ' + inDays(x.due) + '. ' + share + ' Pay at the accounts office or on the fee portal.', { acts: acts, source: src });
  }

  function requests(q) {
    var mine = C.tickets().filter(C.visibleToStudent), acts = [link('Open Help', 'go:maint'), link('Raise a request', 'act:raise')];
    var line = function (t) { return t.id + ' ' + t.title + ': ' + C.label(t, 'student'); };
    var next = function (t) { var cs = C.isOpen(t) && C.currentStep(t); return cs ? ' Next step: ' + cs.title.toLowerCase() + ' (' + cs.who + ').' : ''; };
    var m = q.match(/\bhc-?\s?(\d+)\b/);
    if (m) {
      var t = mine.filter(function (x) { return x.id === 'HC-' + m[1]; })[0];
      if (!t) return A('I cannot find HC-' + m[1] + ' among your requests.', { acts: acts, source: 'Help Centre' });
      var nx = next(t);
      return A(line(t) + '.' + nx + (t.eta && C.isOpen(t) && nx.indexOf(t.eta) === -1 ? ' ETA: ' + t.eta + '.' : '') + (C.needsMe(t) ? ' It is waiting on you.' : ''), { acts: [link('Open ' + t.id, t.id)], source: 'Help Centre' });
    }
    var open = mine.filter(C.isOpen), need = open.filter(C.needsMe);
    if (!open.length) return A('You have no open requests.', { acts: acts, source: 'Help Centre' });
    return A('You have ' + plural(open.length, 'open request') + (need.length ? ', and ' + (need.length === 1 ? 'one needs' : need.length + ' need') + ' you: ' + need.map(function (t) { return t.id + ' ' + t.title; }).join('; ') + '.' : '.'),
      { points: open.map(function (t) { return { t: line(t), warn: C.needsMe(t) }; }), acts: (need[0] ? [link('Open ' + need[0].id, need[0].id)] : []).concat(acts), source: 'Help Centre' });
  }

  function raise(q) {
    var cat = /\b(wi-?fi|internet|network|router)\b/.test(q) ? ['wifi', 'Wi-Fi'] : /\b(taps?|leak(s|ing|y|age)?|water|flush(ing)?|drain(s|age)?|pipes?)\b/.test(q) ? ['plumbing', 'plumbing'] : /\b(fans?|lights?|switch(es)?|sockets?|power|electric(al|ity)?|ac)\b/.test(q) ? ['electrical', 'electrical'] : /\b(chairs?|tables?|beds?|doors?|windows?|cupboards?|furniture)\b/.test(q) ? ['furniture', 'furniture'] : /\b(projectors?|mics?|microphones?|speakers?|screens?)\b/.test(q) ? ['av', 'classroom AV'] : /\b(clean(ing|liness)?|dirty|garbage|smell(s|y|ing)?)\b/.test(q) ? ['cleaning', 'cleanliness'] : null;
    var open = C.tickets().filter(function (t) { return C.visibleToStudent(t) && C.isOpen(t) && cat && t.cat === cat[0]; })[0];
    return A('That sounds like it needs fixing. Raise a request and maintenance gets it straight away; you can follow every step.' + (open ? ' You already have ' + open.id + ' (' + open.title + ') open: ' + C.label(open, 'student') + '.' : ''),
      { acts: [link(cat ? 'Raise a ' + cat[1] + ' request' : 'Raise a request', 'act:raise' + (cat ? ':' + cat[0] : ''))].concat(open ? [link('Open ' + open.id, open.id)] : []), source: '' });
  }

  function placements() {
    var rec = C.placementRecord ? C.placementRecord() : null, ups = C.placementUpdates() || [], acts = [link('Open Placements', 'go:place')], src = 'Placement office (sample)';
    var LBL = { placed: 'You are placed', offer: 'You have an offer', interviewing: 'You are interviewing', not_placed: 'You are not placed yet' };
    var wait = ups.filter(function (u) { return u.rsvp && !(u.rsvps && u.rsvps[Dd.me]); });
    var text = rec ? (LBL[rec.status] || 'Your status: ' + rec.status) + (rec.company ? ' with ' + rec.company : '') + (rec.role ? ' for ' + rec.role : '') + '.' + (rec.round ? ' Next: ' + rec.round + '.' : '') : 'The placement office has not added your record yet.';
    if (wait.length) text += ' ' + (wait[0].company || 'The placement office') + ' is waiting for your reply on whether you will attend.';
    return A(text, { points: ups.slice(0, 3).map(function (u) { return { t: (u.company || 'Placement office') + ': ' + u.message, warn: wait.indexOf(u) !== -1 }; }), acts: acts, source: src });
  }

  function events(q) {
    var N = window.DigiiNotices, M = window.DigiiMess, t = today(), acts = [link('Open Campus', 'go:campus')];
    if (N && /notice|announce|news/.test(q)) {
      var posts = N.visibleTo(Dd.me).slice().sort(function (a, b) { return String(b.postedAt).localeCompare(String(a.postedAt)); }).slice(0, 4);
      return A(posts.length ? 'The latest notices for you:' : 'There are no notices for you right now.', { points: posts.map(function (p) { return { t: p.title + ' · ' + p.publisher, warn: p.cat === 'official' }; }), acts: acts, source: 'Notice board' });
    }
    var out = [];
    if (N) N.visibleTo(Dd.me).forEach(function (p) { if (p.cat === 'event' && p.event && p.event.date >= t) out.push({ title: p.title, date: p.event.date, time: p.event.time, place: p.event.place, by: p.publisher }); });
    if (M) M.upcoming().forEach(function (x) { out.push({ title: x.title, date: x.date, time: x.time, place: x.place, by: 'Mess' }); });
    out.sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    if (!out.length) return A('No events are announced yet.', { acts: acts, source: 'Notice board' });
    var f = out[0];
    return A('Next up: ' + f.title + ', ' + Dd.fmtDay(Dd.fromKey(f.date)) + ' at ' + f.time + ', ' + f.place + ' (' + f.by + ').', { points: out.slice(1, 4).map(function (x) { return { t: x.title + ' · ' + Dd.fmtDay(Dd.fromKey(x.date)) + ' ' + x.time + ' · ' + x.place }; }), acts: acts, source: 'Notice board and Mess' });
  }

  function spaces() {
    var S = window.DigiiSpaces, acts = [link('Open Spaces', 'go:spaces')];
    var mine = S ? S.bookings() : [];
    return A(mine.length ? 'You have ' + plural(mine.length, 'booking') + '. Book more under Spaces: up to 2 a day.' : 'You can book reading pods, discussion rooms, badminton courts and laundry machines under Spaces, up to 2 bookings a day.',
      { points: mine.map(function (b) { return { t: (b.label || b.type) + ' · ' + Dd.fmtDay(Dd.fromKey(b.date)) + ' ' + ('0' + b.h).slice(-2) + ':00' }; }), acts: acts, source: 'Spaces (sample capacity)' });
  }

  function feedback() {
    var Fb = window.DigiiFeedback, forms = Fb ? Fb.openFor(Dd.me) : [], acts = [link('Open course feedback', 'go:results:feedback')];
    if (!forms.length) return A('You have no feedback forms open right now.', { acts: acts, source: 'Course feedback' });
    return A(plural(forms.length, 'feedback form is', 'feedback forms are') + ' waiting for you. Answers are anonymous, and faculty see results only once 5 or more students reply.',
      { points: forms.map(function (f) { return { t: f.title + ' · closes ' + when(f.closes), warn: f.closes - Dd.now() < 2 * 86400000 }; }), acts: acts, source: 'Course feedback' });
  }

  function holiday() {
    var t = today(), up = (Dd.holidays || []).filter(function (h) { return h.date >= t; });
    if (!up.length) return A('No more holidays are listed this term.', { source: 'Academic calendar' });
    return A('The next holiday is ' + Dd.fmtDay(Dd.fromKey(up[0].date)) + ': ' + up[0].name + ' (' + inDays(Dd.fromKey(up[0].date)) + ').', { points: up.slice(1).map(function (h) { return { t: Dd.fmtDay(Dd.fromKey(h.date)) + ': ' + h.name }; }), source: 'Academic calendar' });
  }

  function profile() {
    var s = Dd.student(Dd.me); if (!s) return null;
    return A('You are ' + s.name + ', roll number ' + s.roll + ', ' + s.programme + ' year ' + s.year + (s.section ? ', section ' + s.section : '') + (s.majors ? ', majoring in ' + s.majors : '') + '. You live in ' + s.hostel + ', room ' + s.room + '.', { acts: [link('Open Me', 'go:profile')], source: 'Student record (sample)' });
  }

  function brief() {
    var pts = [], T = window.DigiiTimetable, Dl = window.DigiiDeadlines, M = window.DigiiMess, n = Dd.now(), t0 = today();
    if (T) {
      var left = T.dayFor(Dd.me, t0).filter(function (o) { return o.unit && ACTIVE[o.state] && at(t0, o.end) > n; });
      var nx = T.nextClass(Dd.me);
      pts.push({ t: left.length ? plural(left.length, 'class', 'classes') + ' left today' + (nx && nx.date === t0 ? '; next ' + Dd.unit(nx.unit).name + ' at ' + nx.start + ' in ' + nx.room : '') : 'No more classes today' });
      T.attendance(Dd.me).filter(function (r) { return r.low; }).forEach(function (r) { pts.push({ t: r.c.name + ' attendance is ' + pct(r.pct) + ': attend the next ' + r.need, warn: true }); });
    }
    if (Dl) { var soon = Dl.items().filter(function (x) { return x.due <= Dd.addDays(n, 3); }); if (soon.length) pts.push({ t: plural(soon.length, 'deadline') + ' in the next 3 days, first ' + soon[0].title + ' (' + when(soon[0].due) + ')', warn: true }); }
    var need = C.tickets().filter(function (t) { return C.visibleToStudent(t) && C.needsMe(t); });
    if (need.length) pts.push({ t: plural(need.length, 'request needs', 'requests need') + ' you: ' + need.map(function (t) { return t.id; }).join(', '), warn: true });
    (C.placementUpdates() || []).filter(function (u) { return u.rsvp && !(u.rsvps && u.rsvps[Dd.me]); }).forEach(function (u) { pts.push({ t: (u.company || 'Placement office') + ' is waiting for your reply', warn: true }); });
    if (M && M.next) { var m = M.next(); pts.push({ t: (m.serving ? m.name + ' is being served until ' + m.end : 'Next meal: ' + m.name + (m.tomorrow ? ' tomorrow' : '') + ' at ' + m.start) + ', ' + m.venue }); }
    return A('Here is your day, ' + Dd.fmtDay(n) + '.', { points: pts, acts: [link('Open Today', 'go:home')], source: 'Your timetable, attendance, deadlines and requests' });
  }

  function help() {
    return A('Ask me about your classes, attendance, marks, exams, the mess, outpass, fees, deadlines, requests, placements, events or campus spaces. I answer from your own portal data and show where it comes from. Type a page name to jump straight there.',
      { chips: ['What is my day like?', 'How is my attendance?', 'How am I doing in my marks?', 'Can I go out at 5 pm?'] });
  }

  var FN = { classes: classes, attendance: attendance, marks: marks, exams: exams, mess: mess, outpass: outpass, deadlines: deadlines, fees: fees, requests: requests, raise: raise, placements: placements, events: events, spaces: spaces, feedback: feedback, holiday: holiday, profile: profile, brief: brief, help: help };
  var NEEDS_COURSE = { attendance: 1, marks: 1, exams: 1, classes: 1 };

  /* The whole pipeline: navigation, intent, follow-up, clarification, then search as a fallback. */
  function answer(raw) {
    var q = norm(raw), rest = q.replace(GREETING, '');
    if (rest && rest !== q && (intentOf(rest) || courseOf(rest).one)) q = rest;
    var e = { day: dayOf(q), course: null }, cm = courseOf(q);
    e.course = cm.one;
    var intent = intentOf(q);
    if (/^(open|go to|goto|take me to|show me|show)\b/.test(q)) {
      var pg = pagesFor(q)[0];
      if (pg) return A('Opening ' + pg[1] + '.', { run: pg[0], acts: [link('Open ' + pg[1], pg[0])] });
    }
    if (intent === 'hello') return A('Hi ' + first() + '! Ask me anything about your day, or type a page name to jump there.', { chips: ['What is my day like?', 'When is my next class?', 'What is due this week?'] });
    if (intent === 'theme') { var v = q.match(/\b(dark|light|system)\b/)[1]; return A(v === 'system' ? 'Done. The portal now follows your device theme.' : 'Done. Switched to ' + v + ' mode.', { run: 'act:theme:' + v }); }
    // a follow-up such as "and tomorrow?" or "what about FRM" keeps the last topic
    if (!intent && st.last && (e.day || e.course || cm.many)) intent = st.last.intent;
    // a bare course name: show where it stands
    if (!intent && e.course) intent = 'attendance';
    if (intent && NEEDS_COURSE[intent] && cm.many && !e.course) {
      st.last = { intent: intent };
      return A('Which course do you mean?', { chips: cm.many.map(function (u) { return { attendance: 'Attendance in ', marks: 'Marks in ', exams: 'Exam for ', classes: 'Next class of ' }[intent] + u.name; }) });
    }
    if (intent && FN[intent]) {
      var a = FN[intent](q, e);
      if (a) { st.last = { intent: intent }; return a; }
    }
    var pages = pagesFor(q);
    if (pages.length && words(q).length <= 3) return A('Opening ' + pages[0][1] + '.', { run: pages[0][0], acts: [link('Open ' + pages[0][1], pages[0][0])] });
    var S = window.DigiiSearch, hits = S ? [].concat.apply([], S.hits(q).map(function (g) { return g.items; })).slice(0, 4) : [];
    if (hits.length) return A('I do not have a direct answer, but these match “' + String(raw).trim() + '”:', { acts: hits.map(function (h) { return link(h.title, h.link); }), source: 'Portal search' });
    return A("I can't answer that yet." + ' I can help with classes, attendance, marks, exams, mess, outpass, fees, deadlines, requests, placements and events. If something needs fixing, raise a request.',
      { acts: [link('Raise a request', 'act:raise')], chips: ['What can you do?'] });
  }

  /* ---------- insights for this student, ranked: what needs action first ---------- */
  function insights() {
    var out = [], n = Dd.now(), T = window.DigiiTimetable, Dl = window.DigiiDeadlines, F = window.DigiiFees, t0 = today();
    if (T) {
      T.attendance(Dd.me).filter(function (r) { return r.low; }).forEach(function (r) { out.push({ rank: 0, dot: 'rose', b: r.c.name + ' is below ' + BAR + '%', s: pct(r.pct) + ' now. Attend the next ' + plural(r.need, 'class', 'classes') + ' to get back.', link: 'go:tt:att', go: 'Open attendance' }); });
      T.attendance(Dd.me).filter(function (r) { return !r.low && !r.canMiss; }).slice(0, 1).forEach(function (r) { out.push({ rank: 2, dot: 'amber', b: 'No skips left in ' + r.c.name, s: pct(r.pct) + ': one more absence takes you below ' + BAR + '%.', link: 'go:tt:att', go: 'Open attendance' }); });
    }
    C.tickets().filter(function (t) { return C.visibleToStudent(t) && C.needsMe(t); }).slice(0, 1).forEach(function (t) { var cs = C.currentStep(t); out.push({ rank: 1, dot: 'amber', b: t.id + ' needs you', s: t.title + (cs ? ': ' + cs.title.toLowerCase() : '') + '.', link: t.id, go: 'Open request' }); });
    (C.placementUpdates() || []).filter(function (u) { return u.rsvp && !(u.rsvps && u.rsvps[Dd.me]); }).slice(0, 1).forEach(function (u) { out.push({ rank: 1, dot: 'indigo', b: (u.company || 'Placement office') + ' is waiting for your reply', s: u.message, link: 'go:place', go: 'Open Placements' }); });
    if (Dl) Dl.items().filter(function (x) { return x.due <= Dd.addDays(n, 3) && x.kind !== 'outpass'; }).slice(0, 1).forEach(function (x) { out.push({ rank: 1, dot: 'amber', b: x.label + ' due ' + inDays(x.due), s: x.title + ' · ' + when(x.due) + '.', link: x.link || 'go:home', go: 'See details' }); });
    if (T) { var nx = T.nextClass(Dd.me); if (nx && nx.date === t0) { var u = Dd.unit(nx.unit); out.push({ rank: 3, dot: 'indigo', b: 'Next class at ' + nx.start + ': ' + u.name, s: nx.room + ' · ' + u.facultyName + '.', link: 'go:tt', go: 'Open timetable' }); } }
    if (F) { var due = F.items().filter(function (x) { return !x.paid && x.due <= Dd.addDays(n, 14); })[0]; if (due) out.push({ rank: 4, dot: 'teal', b: rupees(due.amount) + ' fee due ' + inDays(due.due), s: due.title + ' · ' + when(due.due) + '.', link: 'go:fees', go: 'Open fees' }); }
    return out.sort(function (a, b) { return a.rank - b.rank; }).slice(0, 4);
  }
  var TRY = ['What is my day like?', 'How is my attendance?', 'How am I doing in my marks?', 'Can I go out at 5 pm?', 'What is for dinner?', 'When are my exams?'];

  /* ---------- suggestions while typing: ask, pages, then matching items ---------- */
  function groups() { var d = st.draft.trim(); if (d.length < 2 || !window.DigiiSearch) return []; var g = window.DigiiSearch.hits(d); return g.filter(function (x) { return x.name === 'Actions'; }).concat(g.filter(function (x) { return x.name !== 'Actions'; })); }
  function options() {
    var d = st.draft.trim(); if (!d) return [];
    var out = [{ kind: 'ask', t: 'Ask “' + d + '”', m: 'Get a direct answer' }];
    pagesFor(norm(d)).slice(0, 3).forEach(function (p) { out.push({ kind: 'page', head: 'Go to', t: p[1], m: 'Page', link: p[0] }); });
    var gs = groups(), take = gs.map(function () { return 0; }), room = 14;
    for (var round = 0; round < 4; round++) gs.forEach(function (g, j) { if (room > 0 && round < g.items.length) { take[j]++; room--; } });
    gs.forEach(function (g, j) { g.items.slice(0, take[j]).forEach(function (h, i) { out.push({ kind: 'hit', head: i === 0 ? g.name + ' · ' + g.items.length : '', t: h.title, m: h.sub || '', link: h.link, key: h.key, more: i === take[j] - 1 && g.items.length > take[j] ? (g.items.length - take[j]) + ' more in ' + g.name + '. Add a word to narrow it down.' : '' }); }); });
    return out;
  }

  /* ---------- acting ---------- */
  function docked() { var cq = document.querySelector('.sw-stu .sw-cq'); return !!cq && cq.clientWidth >= 1100; }
  function focusInput() { var i = document.getElementById('ask-input'); if (i) i.focus(); }
  function run(l) {
    if (!l) return;
    if (l.indexOf('ask:') === 0) { ask(l.slice(4)); return; }
    st.keep = docked();
    if (window.DigiiSearch) window.DigiiSearch.open(l); else C.go('student', l.split(':')[1]);
    st.keep = false;
    if (!st.open) { var b = document.querySelector('[data-act="askOpen"]'); if (b) b.focus(); }
  }
  function ask(qs) {
    var q = String(qs || '').trim(); if (!q) return;
    var a = answer(q);
    st.msgs.push({ q: q, a: a }); st.draft = ''; st.sel = -1; st.fresh = true;
    U.announce('Ask Digii: ' + a.text);
    if (a.run) { run(a.run); if (!st.open) return; }
    C.rerender(); st.fresh = false;
    var log = document.getElementById('ask-log'); if (log) log.scrollTop = 0;
    focusInput();
  }
  function close() {
    st.open = false; st.draft = ''; st.sel = -1; C.rerender();
    var b = document.querySelector('[data-act="askOpen"]'); if (b) b.focus();
  }
  function pick(i) {
    var o = options()[i]; if (!o) return;
    if (o.kind === 'ask') { ask(st.draft); return; }
    st.draft = ''; st.sel = -1; run(o.link);
  }

  /* ---------- rendering ---------- */
  function launcher(role) {
    if (role !== 'student') return '';
    return '<button type="button" class="asst-launch" data-act="askOpen" aria-expanded="' + st.open + '" aria-controls="ask-panel" aria-keyshortcuts="Control+K">' + svg('search') + '<span class="t">Ask or search</span><kbd aria-hidden="true">Ctrl K</kbd></button>';
  }
  function turn(m, latest) {
    var a = m.a;
    return '<div class="asst-turn' + (latest && st.fresh ? ' fresh' : '') + '"><div class="sw-q">' + esc(m.q) + '</div><div class="sw-a"><p class="lead">' + esc(a.text) + '</p>' +
      (a.points.length ? '<ul class="asst-pts">' + a.points.map(function (p) { return '<li' + (p.warn ? ' class="warn"' : '') + '>' + esc(p.t) + '</li>'; }).join('') + '</ul>' : '') +
      (latest && a.acts.length ? '<div class="asst-acts">' + a.acts.map(function (x, i) { return '<button type="button" class="btn ' + (i === 0 ? 'btn-p' : 'btn-s') + '" data-act="askGo" data-link="' + esc(x.link) + '">' + esc(x.label) + '</button>'; }).join('') + '</div>' : '') +
      (a.source ? '<p class="sw-src">Source: ' + esc(a.source) + '</p>' : '') +
      (latest && a.chips.length ? '<div class="asst-chips" role="group" aria-label="Follow-up questions">' + a.chips.map(function (c) { return '<button type="button" class="mchip" data-act="askSuggest" data-q="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' : '') + '</div></div>';
  }
  function panel() {
    var dock = docked(), modal = !dock && C.state().layout !== 'all', opts = options(), sel = st.sel;
    var h = (dock ? '' : '<div class="sw-scrim" data-act="askClose" aria-hidden="true"></div>') +
      '<div id="ask-panel" class="sw-ask" data-mod="ask" role="' + (dock ? 'complementary' : 'dialog') + '"' + (modal ? ' aria-modal="true"' : '') + ' aria-labelledby="ask-h">';
    h += '<div class="sw-ask-h"><div><h2 id="ask-h">Ask Digii</h2><p>Answers from your timetable, marks, attendance and more</p></div><div class="acts">' +
      (st.msgs.length ? '<button type="button" class="sw-icon" data-act="askClear" aria-label="Start a new chat">' + svg('clear') + '</button>' : '') +
      '<button type="button" class="sw-icon" data-act="askClose" aria-label="Close Ask Digii">' + svg('close') + '</button></div></div>';
    h += '<div class="asst-f" role="search"><label class="vh" for="ask-input">Ask a question or search the portal</label><div class="sw-field">' + svg('search') +
      '<input id="ask-input" type="text" data-m="ask" autocomplete="off" enterkeyhint="send" role="combobox" aria-autocomplete="list" aria-expanded="' + (opts.length > 0) + '" aria-controls="asst-sug"' + (sel >= 0 && opts[sel] ? ' aria-activedescendant="asst-opt-' + sel + '"' : '') + ' placeholder="Ask or search…" value="' + esc(st.draft) + '">' +
      '<button type="button" class="sw-icon" data-act="askSend" aria-label="Ask"' + (st.draft.trim() ? '' : ' disabled') + '>' + svg('send') + '</button></div>';
    if (opts.length) {
      var lastHead = '';
      h += '<div class="asst-sug" id="asst-sug" role="listbox" aria-label="Suggestions">' + opts.map(function (o, i) {
        var head = o.head && o.head !== lastHead ? '<div class="sec-t" role="presentation">' + esc(o.head) + '</div>' : ''; if (o.head) lastHead = o.head;
        return head + '<div class="asst-opt' + (o.kind === 'ask' ? ' ask' : '') + (i === sel ? ' on' : '') + '" id="asst-opt-' + i + '" role="option" aria-selected="' + (i === sel) + '" data-act="askPick" data-i="' + i + '"' + (o.key ? ' data-search-hit="' + esc(o.key) + '"' : '') + '>' + svg(o.kind === 'ask' ? 'ask' : o.kind === 'page' ? 'go' : 'search') + '<span class="tx"><span class="t">' + esc(o.t) + '</span>' + (o.m ? '<span class="m">' + esc(o.m) + '</span>' : '') + '</span></div>' + (o.more ? '<div class="asst-more" role="presentation">' + esc(o.more) + '</div>' : '');
      }).join('') + '</div>';
      // a short, search-like entry with no match gets a hint; a full question just waits for Enter
      if (opts.length === 1 && st.draft.trim().length >= 2 && words(st.draft).length <= 2) h += '<div class="asst-none" data-empty="search"><p>No results for "' + esc(st.draft.trim()) + '". Press Enter to ask, or try:</p><div class="asst-chips" role="group" aria-label="Try instead">' + ['wi-fi', 'FRM', 'fees'].map(function (x) { return '<button type="button" class="mchip" data-act="askTry" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div></div>';
    }
    h += '</div><div class="sw-ask-log" id="ask-log" aria-live="polite">';
    if (!st.msgs.length) {
      var ins = insights();
      if (ins.length) h += '<section class="asst-sec" aria-labelledby="asst-ins-h"><h3 id="asst-ins-h">For you, ' + esc(first()) + '</h3><div class="asst-ins">' + ins.map(function (x) {
        return '<button type="button" class="asst-in" data-act="askGo" data-link="' + esc(x.link) + '"><i style="--dotc:var(--viz-' + x.dot + ')"></i><span class="tx"><b>' + esc(x.b) + '</b><span>' + esc(x.s) + '</span><span class="go">' + esc(x.go) + '</span></span></button>';
      }).join('') + '</div></section>';
      h += '<section class="asst-sec" aria-labelledby="asst-try-h"><h3 id="asst-try-h">Try asking</h3><div class="asst-chips">' + TRY.map(function (s) { return '<button type="button" class="mchip" data-act="askSuggest" data-q="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div></section>';
    } else {
      var list = st.msgs.slice().reverse();
      h += turn(list[0], true);
      if (list.length > 1) h += '<section class="asst-old" aria-labelledby="asst-old-h"><h3 id="asst-old-h">Earlier</h3>' + list.slice(1).map(function (m) { return turn(m, false); }).join('') + '</section>';
    }
    h += '<p class="sw-note">Answers come from the portal’s sample data and can be wrong. Check the source.</p><div class="sw-ask-raise"><p>Not what you needed?</p><button type="button" class="btn btn-s" data-act="raise">Raise a request</button></div></div>';
    return h + '</div>';
  }
  function side(role) { return role === 'student' && st.open ? panel() : ''; }

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (!st.open) return;
    var inInput = document.activeElement && document.activeElement.id === 'ask-input';
    if (e.key === 'Escape') {
      var box = document.getElementById('ask-panel');
      if (box && box.getAttribute('aria-modal') !== 'true' && !box.contains(document.activeElement)) return;
    }
    if (e.key === 'Escape') { e.preventDefault(); if (inInput && st.draft) { st.draft = ''; st.sel = -1; C.rerender(); focusInput(); } else close(); return; }
    if (inInput && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      var n = options().length; if (!n) return;
      e.preventDefault(); st.sel = e.key === 'ArrowDown' ? (st.sel + 1) % n : (st.sel <= 0 ? n - 1 : st.sel - 1); C.rerender();
      var o = document.getElementById('asst-opt-' + st.sel); if (o) o.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (inInput && e.key === 'Enter') { e.preventDefault(); if (st.sel >= 0) pick(st.sel); else ask(st.draft); return; }
    if (e.key !== 'Tab' || docked()) return;
    var dlg = document.getElementById('ask-panel'); if (!dlg) return;
    var f = [].filter.call(dlg.querySelectorAll('button:not(:disabled), input'), function (x) { return x.offsetParent !== null; }); if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (!dlg.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
    else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  // docking depends on the portal's width: re-render if a resize crosses the line
  var wasDocked = null;
  window.addEventListener('resize', function () { if (!st.open) return; var d = docked(); if (wasDocked !== null && d !== wasDocked) C.rerender(); wasDocked = d; });

  window.DigiiAsk = { answer: answer, insights: insights, isOpen: function () { return st.open; } };
  C.register({
    id: 'ask',
    hooks: { head: launcher, side: side },
    actions: {
      askOpen: function () { if (st.open) { focusInput(); return; } C.closeOverlays(); st.open = true; wasDocked = null; C.rerender(); wasDocked = docked(); focusInput(); },
      askClose: close,
      askClear: function () { st.msgs = []; st.last = null; C.rerender(); focusInput(); },
      askSuggest: function (el) { ask(el.dataset.q); },
      askSend: function () { ask(st.draft); },
      askPick: function (el) { pick(+el.dataset.i); },
      askGo: function (el) { run(el.dataset.link); },
      askTry: function (el) { st.draft = el.dataset.v; st.sel = -1; C.rerender(); focusInput(); var i = document.getElementById('ask-input'); if (i) i.setSelectionRange(i.value.length, i.value.length); }
    },
    input: function (el) {
      st.draft = el.value; st.sel = -1; C.rerender();
      var g = groups(), n = g.reduce(function (a, x) { return a + x.items.length; }, 0), d = st.draft.trim();
      if (d.length >= 2) U.announce(n ? plural(n, 'result') + ' in ' + plural(g.length, 'group') + ' for ' + d + '. Press Enter to ask.' : 'No results for ' + d + '. Press Enter to ask.');
    },
    // docked, the panel is part of the page: moving around the portal leaves it open
    closeOverlay: function () { if (!st.keep && !docked()) st.open = false; },
    reset: reset
  });
})();
