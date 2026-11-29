/* Student web P1: Ask Digii (docs/design/STUDENT-WEB-PLAN.md, trend "AI chatbot").
   There is no AI model in this prototype. Answers are scripted from the portal's own data (mess timings,
   the Term 5 timetable, deadlines, outpass rules), each with its source, and "Raise a request" is always offered.
   Typed questions are escaped before they are shown. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var SUGGEST = ['Is the mess open for dinner today?', 'When is my next class?', 'How do I get an outpass?', 'What is due this week?'];
  var st;
  function reset() { st = { open: false, msgs: [], draft: '' }; }
  reset();

  function hm(d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function messAnswer(q) {
    var M = window.DigiiMess; if (!M) return null;
    var meals = M.meals(), n = Dd.now(), now = n.getHours() * 60 + n.getMinutes();
    var named = meals.filter(function (x) { return q.indexOf(x.name.toLowerCase()) !== -1 || q.indexOf(x.id) !== -1; })[0];
    var m = named || meals.filter(function (x) { return now < M.mins(x.end); })[0];
    // After the meal (or the last meal of the day) has ended, answer for tomorrow.
    var tomorrow = !m || now >= M.mins(m.end);
    if (!m) m = meals[0];
    var menu = M.menu((n.getDay() + (tomorrow ? 1 : 0)) % 7)[m.id];
    var lead = tomorrow ? (named ? m.name + ' is over for today. ' : 'The mess is closed for the night. ') + m.name + ' tomorrow is ' : m.name + ' today is ';
    var state = tomorrow ? '' : now >= M.mins(m.start) ? ' It is being served now.' : ' It opens at ' + m.start + '.';
    return { text: lead + m.start + '–' + m.end + ' at ' + m.venue + '.' + state + (menu ? ' Menu: ' + menu + '.' : '') + (m.changed ? ' Changed: ' + m.changed + '.' : ''),
      source: 'Mess timings, facility services', go: ['mess', 'Open Mess'] };
  }
  function classAnswer() {
    var T = window.DigiiTimetable; if (!T || !T.nextClass) return null;
    var nx = T.nextClass(Dd.me);
    if (!nx) return { text: 'You have no classes in the next two weeks.', source: 'Term 5 timetable', go: ['tt', 'Open timetable'] };
    var day = nx.date === Dd.dateKey(Dd.now()) ? 'today' : 'on ' + Dd.fmtDay(Dd.fromKey(nx.date));
    return { text: 'Your next class is ' + Dd.unit(nx.unit).label + ' ' + day + ', ' + nx.start + '–' + nx.end + ', in ' + nx.room + '.', source: 'Term 5 timetable', go: ['tt', 'Open timetable'] };
  }
  function outpassAnswer() {
    var O = window.DigiiOutpass; if (!O || !O.rules) return null;
    var r = O.rules;
    return { text: 'For a day outpass, leave between ' + r.first + ' and ' + r.last + ' and be back by ' + r.curfew + '. Book it under Outpass and you get the pass code at once. Returning on a later day needs approval from ' + r.warden + '.',
      source: 'Outpass rules (sample rules)', go: ['outpass', 'Open Outpass'] };
  }
  function dueAnswer() {
    var D = window.DigiiDeadlines; if (!D) return null;
    var end = Dd.addDays(Dd.now(), 7), list = D.items().filter(function (x) { return x.due <= end; });
    if (!list.length) return { text: 'Nothing is due in the next 7 days.', source: 'Coming up on Today' };
    return { text: list.length + (list.length === 1 ? ' item is' : ' items are') + ' due in the next 7 days. First: ' + list[0].title + ', ' + Dd.fmtDay(list[0].due) + ' ' + hm(list[0].due) + '.', source: 'Coming up on Today' };
  }
  function answer(raw) {
    var q = raw.toLowerCase();
    if (/broken|not working|leak|repair|damaged|stopped working|\bfan\b|\btap\b|wi-?fi/.test(q))
      return { text: 'That sounds like something that needs fixing. Raise a request and maintenance gets it straight away, and you can follow each step.', source: '' };
    var a = /mess|dinner|lunch|breakfast|snack|food|meal|menu/.test(q) ? messAnswer(q)
      : /class|lecture|timetable|period/.test(q) ? classAnswer()
      : /outpass|out pass|leave campus|gate|curfew/.test(q) ? outpassAnswer()
      : /due|deadline|assignment|quiz|fee|submit/.test(q) ? dueAnswer() : null;
    return a || { text: "I can't answer that yet. I know mess timings, your timetable, deadlines and outpass rules. If something needs fixing, raise a request.", source: '' };
  }
  function ask(q) {
    q = String(q || '').trim(); if (!q) return;
    st.msgs.push({ q: q, a: answer(q) }); st.draft = ''; C.rerender();
    var log = document.getElementById('ask-log'); if (log) log.scrollTop = log.scrollHeight;
    var inp = document.getElementById('ask-input'); if (inp) inp.focus();
    U.announce('Ask Digii answered.');
  }
  function close() {
    st.open = false; C.rerender();
    var b = document.querySelector('[data-act="askOpen"]'); if (b) b.focus();
  }

  function launcher(role) {
    if (role !== 'student') return '';
    return '<button type="button" class="sw-askbtn" data-act="askOpen" aria-haspopup="dialog" aria-expanded="' + st.open + '"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>Ask Digii</button>';
  }
  function panel(role) {
    if (role !== 'student' || !st.open) return '';
    var h = '<div class="sw-scrim" data-act="askClose" aria-hidden="true"></div><div id="ask-panel" class="sw-ask" data-mod="ask" role="dialog"' + (C.state().layout === 'all' ? '' : ' aria-modal="true"') + ' aria-labelledby="ask-h">';
    h += '<div class="sw-ask-h"><div><h2 id="ask-h">Ask Digii</h2><p>Assistant · answers from campus data</p></div><button type="button" class="sw-icon" data-act="askClose" aria-label="Close Ask Digii"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>';
    h += '<div class="sw-ask-log" id="ask-log">';
    if (!st.msgs.length) h += '<p>Try one of these:</p><div class="sw-suggest">' + SUGGEST.map(function (s) { return '<button type="button" class="btn btn-s" data-act="askSuggest" data-q="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>';
    st.msgs.forEach(function (m) {
      h += '<div class="sw-q">' + esc(m.q) + '</div><div class="sw-a"><div class="sw-kick">Assistant</div><p>' + esc(m.a.text) + '</p>' +
        (m.a.source ? '<p class="sw-src">Source: ' + esc(m.a.source) + '</p>' : '') +
        (m.a.go ? '<button type="button" class="btn btn-s" data-act="askGo" data-v="' + m.a.go[0] + '">' + esc(m.a.go[1]) + '</button>' : '') + '</div>';
    });
    h += '<p class="sw-note">Answers come from the portal’s published data and can be wrong. Check the source.</p><div class="sw-ask-raise"><p>Not what you needed?</p><button type="button" class="btn btn-s" data-act="raise">Raise a request</button></div></div>';
    h += '<div class="sw-ask-f"><label class="vh" for="ask-input">Ask about classes, mess, outpass or deadlines</label><input id="ask-input" class="inp" data-m="ask" autocomplete="off" placeholder="Ask about classes, mess, outpass…" value="' + esc(st.draft) + '"><button type="button" class="btn btn-p" data-act="askSend">Send</button></div>';
    return h + '</div>';
  }

  document.addEventListener('keydown', function (e) {
    if (!st.open) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Enter' && document.activeElement && document.activeElement.id === 'ask-input') { e.preventDefault(); ask(st.draft); return; }
    if (e.key !== 'Tab') return;
    var dlg = document.getElementById('ask-panel'); if (!dlg) return;
    var f = dlg.querySelectorAll('button, input'); if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!dlg.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  window.DigiiAsk = { answer: answer };
  C.register({
    id: 'ask',
    hooks: { head: launcher, overlay: panel },
    actions: {
      askOpen: function () { C.closeOverlays(); st.open = true; C.rerender(); var c = document.querySelector('#ask-panel [data-act="askClose"]'); if (c) c.focus(); },
      askClose: close,
      askSuggest: function (el) { ask(el.dataset.q); },
      askSend: function () { ask(st.draft); },
      askGo: function (el) { st.open = false; C.go('student', el.dataset.v); }
    },
    input: function (el) { st.draft = el.value; },
    closeOverlay: function () { st.open = false; },
    reset: reset
  });
})();
