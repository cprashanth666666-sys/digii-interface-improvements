/* Sprint 3: one consistent mess timetable with venue (MESS-01) and special mess events (MESS-02).
   Facility services keep the meal times, venues and events; every change is announced on the notice board.
   The menu, times and venues are sample data. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var BASE = [
    { id: 'breakfast', name: 'Breakfast', start: '07:30', end: '09:30', venue: 'Main mess hall' },
    { id: 'lunch', name: 'Lunch', start: '12:30', end: '14:30', venue: 'Main mess hall' },
    { id: 'snacks', name: 'Snacks', start: '16:30', end: '17:30', venue: 'Mess lawn' },
    { id: 'dinner', name: 'Dinner', start: '19:30', end: '21:30', venue: 'Main mess hall' }
  ];
  // index = getDay(): 0 Sunday … 6 Saturday
  var MENU = [
    { breakfast: 'Aloo paratha, curd, tea', lunch: 'Chole, jeera rice, salad, gulab jamun', snacks: 'Samosa, tea', dinner: 'Chicken biryani / veg biryani, raita' },
    { breakfast: 'Idli, sambar, chutney, coffee', lunch: 'Rice, dal tadka, cabbage poriyal, curd', snacks: 'Bajji, tea', dinner: 'Chapati, paneer butter masala, rice, rasam' },
    { breakfast: 'Poha, banana, tea', lunch: 'Rice, sambar, beans palya, papad', snacks: 'Biscuits, coffee', dinner: 'Chapati, egg curry / mixed veg, rice' },
    { breakfast: 'Masala dosa, chutney, coffee', lunch: 'Bisi bele bath, curd rice, pickle', snacks: 'Sandwich, juice', dinner: 'Pulao, dal makhani, salad' },
    { breakfast: 'Upma, kesari bath, tea', lunch: 'Rice, rajma, aloo fry, buttermilk', snacks: 'Vada, tea', dinner: 'Chapati, chicken curry / kadai veg, rice' },
    { breakfast: 'Puri, potato masala, tea', lunch: 'Lemon rice, curd rice, vada', snacks: 'Fruit bowl', dinner: 'Fried rice, gobi manchurian, soup' },
    { breakfast: 'Bread, omelette / bhurji, tea', lunch: 'Rice, sambar, okra fry, payasam', snacks: 'Pakoda, tea', dinner: 'Chapati, palak paneer, rice, dal' }
  ];
  var meals, events, view, chg, ev;
  function blankChg() { return { meal: 'breakfast', start: '', end: '', venue: '', reason: '', err: '' }; }
  function blankEv() { return { title: '', date: '', time: '', place: '', details: '', err: '' }; }
  function reset() {
    meals = BASE.map(function (m) { return Object.assign({}, m); });
    events = [{ title: 'Christmas eve dinner', date: '2026-12-24', time: '19:30', place: 'Mess lawn', details: 'Festive menu for residents who stay on campus.' }];
    view = { day: null }; chg = blankChg(); ev = blankEv();
  }
  reset();
  function mins(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function meal(id) { return meals.filter(function (m) { return m.id === id; })[0]; }

  function status() {
    var n = Dd.now(), m = n.getHours() * 60 + n.getMinutes();
    for (var i = 0; i < meals.length; i++) {
      var x = meals[i];
      if (m >= mins(x.start) && m < mins(x.end)) return '<strong>Now serving: ' + x.name + '</strong> until ' + x.end + ' at ' + esc(x.venue) + '.';
      if (m < mins(x.start)) return '<strong>Next: ' + x.name + ' at ' + x.start + '</strong> in ' + esc(x.venue) + '.';
    }
    return '<strong>Next: Breakfast tomorrow at ' + meals[0].start + '</strong> in ' + esc(meals[0].venue) + '.';
  }
  function upcoming() {
    var today = Dd.dateKey(Dd.now());
    return events.filter(function (e) { return e.date >= today; }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
  }
  function evHtml(e) { return '<article class="post"><div class="ph"><span class="ctag event">Special event</span></div><div class="pt">' + esc(e.title) + '</div><p class="pm"><strong>When:</strong> ' + esc(Dd.fmtDay(Dd.fromKey(e.date))) + ', ' + esc(e.time) + ' · <strong>Where:</strong> ' + esc(e.place) + '</p>' + (e.details ? '<p>' + esc(e.details) + '</p>' : '') + '</article>'; }
  function timesTable() {
    return '<div class="mlist" role="list" aria-label="Meal times and venues">' + meals.map(function (m) {
      return '<div class="post" role="listitem"><div class="ph"><strong>' + m.name + '</strong><span class="mono">' + m.start + '–' + m.end + '</span></div><p class="pm" style="color:var(--ink-2)">Venue: ' + esc(m.venue) + '</p>' + (m.changed ? '<p class="pm"><span class="ctag changed">Changed</span> ' + esc(m.changed) + '</p>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function studentTab() {
    var n = Dd.now(), dayIdx = view.day == null ? n.getDay() : view.day, menu = MENU[dayIdx];
    var order = [1, 2, 3, 4, 5, 6, 0];
    var h = '<div class="mhead"><h3>Mess</h3><span class="pm">Same times every day unless announced</span></div><div class="notice blue" role="status">' + status() + '</div>';
    h += '<section class="stack" aria-labelledby="mt-h"><div class="sec-t" id="mt-h">Meal times and venue</div>' + timesTable() + '</section>';
    h += '<section class="stack" aria-labelledby="mm-h"><div class="sec-t" id="mm-h">Menu · ' + (dayIdx === n.getDay() ? 'today' : Dd.DAYS[dayIdx]) + '</div>' +
      U.chips('msDay', order.map(function (d) { return [d, Dd.DAYS[d]]; }), dayIdx, 'Choose a day') +
      '<div class="mlist">' + meals.map(function (m) { return '<div class="post"><div class="ph"><strong>' + m.name + '</strong><span class="pm">' + m.start + '–' + m.end + ' · ' + esc(m.venue) + '</span></div><p>' + esc(menu[m.id]) + '</p></div>'; }).join('') + '</div></section>';
    var up = upcoming();
    h += '<section class="stack" aria-labelledby="me-h"><div class="sec-t" id="me-h">Special events</div>' + (up.length ? '<div class="mlist">' + up.map(evHtml).join('') + '</div>' : '<p class="muted" style="margin:0">No special meals announced.</p>') + '</section>';
    return h;
  }

  function maintTab() {
    var m = meal(chg.meal);
    var h = '<div class="mhead"><h3>Mess timetable</h3></div>' + timesTable();
    h += '<section class="box stack" aria-labelledby="mc-h"><h4 id="mc-h">Change a meal time or venue</h4>' + U.err(chg.err);
    h += U.field('ms-meal', 'Meal', U.select('ms-meal', 'mess', 'meal', meals.map(function (x) { return [x.id, x.name]; }), chg.meal));
    h += U.field('ms-start', 'Starts', U.input('ms-start', 'mess', 'start', chg.start || m.start, ' type="time"'));
    h += U.field('ms-end', 'Ends', U.input('ms-end', 'mess', 'end', chg.end || m.end, ' type="time"'));
    h += U.field('ms-venue', 'Venue', U.input('ms-venue', 'mess', 'venue', chg.venue || m.venue));
    h += U.field('ms-reason', 'Reason students will see', U.input('ms-reason', 'mess', 'reason', chg.reason));
    h += '<div><button type="button" class="btn btn-p" data-act="msSave">Save and announce</button></div></section>';
    h += '<section class="box stack" aria-labelledby="mev-h"><h4 id="mev-h">Announce a special event</h4>' + U.err(ev.err);
    h += U.field('me-title', 'Event', U.input('me-title', 'mess', 'e.title', ev.title));
    h += U.field('me-date', 'Date', U.input('me-date', 'mess', 'e.date', ev.date, ' type="date"'));
    h += U.field('me-time', 'Time', U.input('me-time', 'mess', 'e.time', ev.time, ' type="time"'));
    h += U.field('me-place', 'Place', U.input('me-place', 'mess', 'e.place', ev.place));
    h += U.field('me-details', 'Details', U.textarea('me-details', 'mess', 'e.details', ev.details));
    h += '<div><button type="button" class="btn btn-p" data-act="meSave">Announce event</button></div></section>';
    var up = upcoming();
    return h + (up.length ? '<div class="sec-t">Upcoming events</div><div class="mlist">' + up.map(evHtml).join('') + '</div>' : '');
  }

  function announce(cat, title, body, extra) {
    if (!window.DigiiNotices) return;
    window.DigiiNotices.add(Object.assign({ id: 'M-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), cat: cat, title: title, body: body, publisher: 'Mess committee', aud: 'hostel', postedAt: Dd.now() }, extra || {}));
  }
  function saveChange() {
    var m = meal(chg.meal), st = chg.start || m.start, en = chg.end || m.end, ve = (chg.venue || m.venue).trim(), why = chg.reason.trim();
    if (why.length < 3) { chg.err = 'Give a reason students will see.'; return C.rerender(); }
    if (mins(en) <= mins(st)) { chg.err = 'The meal must end after it starts.'; return C.rerender(); }
    if (st === m.start && en === m.end && ve === m.venue) { chg.err = 'Nothing has changed.'; return C.rerender(); }
    var parts = [];
    if (ve !== m.venue) parts.push('moves to ' + ve);
    if (st !== m.start || en !== m.end) parts.push('new time ' + st + '–' + en);
    m.start = st; m.end = en; m.venue = ve; m.changed = 'Reason: ' + why;
    var title = m.name + ' ' + parts.join(', ');
    announce('official', title, title + '. Reason: ' + why + '.');
    chg = blankChg(); C.flash('maint', 'Saved and announced to hostel residents.'); C.rerender();
  }
  function saveEvent() {
    var t = ev.title.trim();
    if (t.length < 3 || !ev.date || !ev.time || ev.place.trim().length < 2) { ev.err = 'An event needs a title, date, time and place.'; return C.rerender(); }
    if (ev.date < Dd.dateKey(Dd.now())) { ev.err = 'That date is already past.'; return C.rerender(); }
    var e = { title: t, date: ev.date, time: ev.time, place: ev.place.trim(), details: ev.details.trim() };
    events.push(e);
    announce('event', t, e.details || 'Special meal from the mess.', { event: { date: e.date, time: e.time, place: e.place } });
    ev = blankEv(); C.flash('maint', 'Event announced.'); C.rerender();
  }

  window.DigiiMess = {
    meals: function () { return meals.map(function (m) { return Object.assign({}, m); }); },
    /* The meal being served now, or the next one (tomorrow's breakfast after dinner). */
    next: function () {
      var n = Dd.now(), m = n.getHours() * 60 + n.getMinutes();
      for (var i = 0; i < meals.length; i++) {
        var x = meals[i];
        if (m < mins(x.end)) return Object.assign({ serving: m >= mins(x.start), tomorrow: false }, x);
      }
      return Object.assign({ serving: false, tomorrow: true }, meals[0]);
    },
    menu: function (d) { return Object.assign({}, MENU[d]); },
    upcoming: upcoming,
    mins: mins
  };
  C.register({
    id: 'mess',
    tabs: { student: [['mess', 'Mess', 45]], maint: [['mess', 'Mess', 30]] },
    render: function (role) { return role === 'maint' ? maintTab() : studentTab(); },
    actions: {
      msDay: function (el) { view.day = +el.dataset.v; C.rerender(); },
      msSave: saveChange, meSave: saveEvent
    },
    input: function (el) { var k = el.dataset.k; if (k.indexOf('e.') === 0) ev[k.slice(2)] = el.value; else chg[k] = el.value; },
    change: function (el) {
      var k = el.dataset.k;
      if (k === 'meal') { chg = blankChg(); chg.meal = el.value; return C.rerender(); }
      if (k.indexOf('e.') === 0) { ev[k.slice(2)] = el.value; ev.err = ''; } else { chg[k] = el.value; chg.err = ''; }
    },
    search: function (q) {
      var out = [], seen = {};
      MENU.forEach(function (day, d) {
        meals.forEach(function (m) {
          String(day[m.id]).split(/,\s*|\s*\/\s*/).forEach(function (item) {
            var key = item.toLowerCase() + '|' + m.id;
            if (item.toLowerCase().indexOf(q) !== -1 && !seen[key]) { seen[key] = 1; out.push({ group: 'Mess', key: 'MS-' + key, title: item, sub: m.name + ' · ' + Dd.DAYS[d] + ' · ' + m.venue, link: 'go:mess' }); }
          });
        });
      });
      meals.forEach(function (m) { if (m.name.toLowerCase().indexOf(q) !== -1) out.push({ group: 'Mess', key: 'MT-' + m.id, title: m.name + ' times', sub: m.start + '–' + m.end + ' · ' + m.venue, link: 'go:mess' }); });
      events.forEach(function (e, i) { if ((e.title + ' ' + e.place).toLowerCase().indexOf(q) !== -1) out.push({ group: 'Mess', key: 'ME-' + i, title: e.title, sub: Dd.fmtDay(Dd.fromKey(e.date)) + ', ' + e.time + ' · ' + e.place, link: 'go:mess' }); });
      return out;
    },
    reset: reset
  });
})();
