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
  var meals, events, view, chg, ev, ratings, rebates;
  function blankChg() { return { meal: 'breakfast', start: '', end: '', venue: '', reason: '', err: '' }; }
  function blankEv() { return { title: '', date: '', time: '', place: '', details: '', err: '' }; }
  function reset() {
    meals = BASE.map(function (m) { return Object.assign({}, m); });
    events = [{ title: 'Christmas eve dinner', date: '2026-12-24', time: '19:30', place: 'Mess lawn', details: 'Festive menu for residents who stay on campus.' }];
    view = { day: null, tab: 'today' }; chg = blankChg(); ev = blankEv(); ratings = {}; rebates = {};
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
  /* ---------- student redesign batch 2: diet labels, 1-tap rating, rating chart, rebate prompt ---------- */
  var NONVEG = /chicken|mutton|fish|egg|omelette|bhurji/i;
  var DIET = [['Contains dairy', /curd|paneer|coffee|\btea\b|raita|buttermilk|payasam|kesari|butter|makhani|gulab|milk/i], ['Contains gluten', /chapati|paratha|puri|bread|samosa|sandwich|biscuit|manchurian/i], ['High protein', /\bdal\b|rajma|chole|paneer|egg|chicken|omelette|bhurji/i], ['Fried', /bajji|samosa|vada|pakoda|puri|fried|manchurian/i]];
  function diet(text) {
    var out = [];
    if (!NONVEG.test(text)) out.push('Veg');
    else if (String(text).split('/').some(function (part) { return !NONVEG.test(part); })) out.push('Veg option');
    else out.push(/egg|omelette|bhurji/i.test(text) && !/chicken|mutton|fish/i.test(text) ? 'Contains egg' : 'Non-veg');
    DIET.forEach(function (d) { if (d[1].test(text)) out.push(d[0]); });
    return out;
  }
  var RATE = [['good', 'Good'], ['okay', 'Okay'], ['issue', 'Issue']], OPEN_AFTER = 120;
  function fmtMins(m) { return ('0' + Math.floor(m / 60) % 24).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
  function rateState(m) { var n = Dd.now(), now = n.getHours() * 60 + n.getMinutes(); return now < mins(m.start) ? 'later' : now < mins(m.end) + OPEN_AFTER ? 'open' : 'closed'; }
  function mealCard(m, menu) {
    var key = Dd.dateKey(Dd.now()) + '-' + m.id, r = ratings[key], st = rateState(m), nx = window.DigiiMess.next();
    var h = '<article class="ms-meal" data-meal="' + m.id + '" aria-labelledby="mh-' + m.id + '"><div class="ms-head"><h3 id="mh-' + m.id + '">' + m.name + '</h3>' +
      (nx.id === m.id && !nx.tomorrow ? '<span class="pill blue inline"><i aria-hidden="true"></i>' + (nx.serving ? 'Now' : 'Next') + '</span>' : st !== 'later' ? '<span class="pill gray inline">Served</span>' : '') + '</div>';
    h += '<p class="ms-when mono">' + m.start + '–' + m.end + ' · ' + esc(m.venue) + '</p>' + (m.changed ? '<p class="pm"><span class="ctag changed">Changed</span> ' + esc(m.changed) + '</p>' : '');
    h += '<p class="ms-menu">' + esc(menu[m.id]) + '</p><ul class="ms-diet" aria-label="Diet labels">' + diet(menu[m.id]).map(function (d) { return '<li>' + d + '</li>'; }).join('') + '</ul>';
    if (st === 'later') return h + '<p class="pm">Rate ' + m.name.toLowerCase() + ' after it is served.</p></article>';
    if (st === 'closed') return h + '<p class="pm">' + (r ? 'You rated ' + m.name.toLowerCase() + ' ' + r.label + '.' : 'Rating closed at ' + fmtMins(mins(m.end) + OPEN_AFTER) + '.') + '</p></article>';
    h += '<div class="ms-rate" role="group" aria-labelledby="mr-' + m.id + '"><span class="ms-q" id="mr-' + m.id + '">How was ' + m.name.toLowerCase() + '?</span><div class="rowflex">' +
      RATE.map(function (o) { return '<button type="button" class="mchip" data-act="msRate" data-id="' + m.id + '" data-v="' + o[0] + '" aria-pressed="' + (!!r && r.v === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
    h += '<p class="pm" aria-live="polite">' + (r ? 'Thanks. You rated ' + m.name.toLowerCase() + ' ' + r.label + '. You can change it until ' + fmtMins(mins(m.end) + OPEN_AFTER) + '.' : 'One tap. Your name is not shown to the mess.') + '</p></div>';
    return h + '</article>';
  }
  // SAMPLE ratings from all residents for the last 7 days: [day, good, okay, issue, most-tagged]
  var WEEK = [['Mon 23', 41, 12, 4, ['Great idli', 'Cold coffee']], ['Tue 24', 38, 15, 6, ['Dal too thin', 'Good poha']], ['Wed 25', 52, 9, 2, ['Loved the dosa', 'Long queue']], ['Thu 26', 33, 18, 9, ['Rice undercooked', 'Late dinner']], ['Fri 27', 47, 11, 3, ['Great puri', 'Fried rice oily']], ['Sat 28', 29, 20, 11, ['Too spicy', 'Cold rotis']], ['Sun 29', 44, 10, 5, ['Good biryani', 'Raita ran out']]];
  function weekText(d) { var n = d[1] + d[2] + d[3]; return d[0] + ' · ' + d[1] + ' good, ' + d[2] + ' okay, ' + d[3] + ' issue of ' + n + ' ratings. Most tagged: "' + d[4][0] + '", "' + d[4][1] + '".'; }
  function weekChart() {
    var max = 65, grow = C.vzGrow('mess');
    var h = '<section class="vz" data-chart="mess" aria-labelledby="mc-h2"><h3 id="mc-h2">Meal ratings · last 7 days</h3><p class="vz-sub">Each bar is one day of ratings from all four meals. Sample ratings.</p>' +
      '<ul class="vz-legend" aria-label="Key"><li><i style="--c:var(--viz-teal)"></i>Good</li><li><i style="--c:var(--viz-amber)"></i>Okay</li><li><i style="--c:var(--viz-rose)"></i>Issue</li></ul><div class="vz-rows">';
    h += WEEK.map(function (d, i) {
      var n = d[1] + d[2] + d[3];
      return '<button type="button" class="vz-row" data-act="msWeek" data-row="' + i + '"><span class="vz-lab"><span>' + d[0] + '</span><span class="v">' + Math.round(100 * d[1] / n) + '% good · ' + n + '</span></span><span class="vz-track" aria-hidden="true"><span class="vz-fill' + grow + '" data-grow>' +
        [[d[1], '--viz-teal'], [d[2], '--viz-amber'], [d[3], '--viz-rose']].map(function (x) { return '<span class="vz-seg" style="width:' + (100 * x[0] / max) + '%;--c:var(' + x[1] + ')"></span>'; }).join('') + '</span></span></button>';
    }).join('');
    return h + '</div><p class="vz-read" data-readout aria-live="polite">' + esc(weekText(WEEK[WEEK.length - 1])) + ' Tap a day for its tags.</p></section>';
  }
  /* Mess rebate (sample rule): an overnight pass away for 2 or more nights can claim the meals it covers. */
  function at(k, t) { var d = Dd.fromKey(k), m = mins(t); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d; }
  function rebateFor(p) {
    var from = at(p.date, p.slot), to = at(p.returnDate, p.returnBy), nights = Math.round((Dd.fromKey(p.returnDate) - Dd.fromKey(p.date)) / 86400000), n = 0;
    for (var d = Dd.fromKey(p.date); d <= Dd.fromKey(p.returnDate); d = Dd.addDays(d, 1)) meals.forEach(function (m) { var t = at(Dd.dateKey(d), m.start); if (t > from && t < to) n++; });
    return { nights: nights, meals: n, from: from, to: to };
  }
  function rebateCard() {
    var O = window.DigiiOutpass; if (!O) return '';
    var p = O.passes().filter(function (x) { var st = O.stateOf(x); return x.student === Dd.me && x.type === 'overnight' && (st === 'pending' || st === 'booked') && !rebates[x.id + ':hidden']; }).map(function (x) { return [x, rebateFor(x)]; }).filter(function (x) { return x[1].nights >= 2 && x[1].meals > 0; })[0];
    if (!p) return '';
    var r = p[1], x = p[0];
    if (rebates[x.id]) return '<section class="ms-rebate" data-rebate aria-labelledby="rb-h"><h3 id="rb-h">Mess rebate requested</h3><p role="status">Rebate request sent for ' + r.meals + ' meals. The mess office credits it to your next mess fee (sample rule).</p></section>';
    return '<section class="ms-rebate" data-rebate aria-labelledby="rb-h"><h3 id="rb-h">Away for ' + r.nights + ' nights? Claim a mess rebate</h3><p>Your overnight pass ' + esc(x.code) + ' is away from ' + esc(Dd.fmtDateTime(r.from)) + ' to ' + esc(Dd.fmtDateTime(r.to)) + '. That covers ' + r.meals + ' meals.</p>' +
      '<p class="s">Sample rule: a rebate needs 2 or more nights away and is credited to the next mess fee.</p><div class="rowflex"><button type="button" class="btn btn-p" data-act="msRebate" data-id="' + x.id + '" data-n="' + r.meals + '">Claim rebate for ' + r.meals + ' meals</button><button type="button" class="btn btn-s" data-act="msRebateHide" data-id="' + x.id + '">Not now</button></div></section>';
  }
  function studentTab() {
    var n = Dd.now(), dayIdx = view.day == null ? n.getDay() : view.day, menu = MENU[dayIdx];
    var order = [1, 2, 3, 4, 5, 6, 0];
    var h = '<div class="mhead"><h2 class="sw-h2">Mess</h2><span class="pm">Same times every day unless announced</span></div>' + U.segs('msTab', [['today', 'Today'], ['week', 'This week']], view.tab, 'Mess views');
    if (view.tab === 'week') {
      h += '<section class="stack" aria-labelledby="mt-h"><h3 id="mt-h" class="sw-h3">Meal times and venue</h3>' + timesTable() + '</section>';
      h += '<section class="stack" aria-labelledby="mm-h"><h3 class="sw-h3" id="mm-h">Menu · ' + (dayIdx === n.getDay() ? 'today' : Dd.DAYS[dayIdx]) + '</h3>' +
        U.chips('msDay', order.map(function (d) { return [d, Dd.DAYS[d]]; }), dayIdx, 'Choose a day') +
        '<div class="mlist">' + meals.map(function (m) { return '<div class="post"><div class="ph"><strong>' + m.name + '</strong><span class="pm">' + m.start + '–' + m.end + ' · ' + esc(m.venue) + '</span></div><p>' + esc(MENU[dayIdx][m.id]) + '</p><ul class="ms-diet" aria-label="Diet labels">' + diet(MENU[dayIdx][m.id]).map(function (d) { return '<li>' + d + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div></section>';
    } else {
      h += '<div class="ms-now" role="status">' + status() + '</div>';
      h += '<div class="ms-grid" data-car-id="meals" tabindex="-1">' + meals.map(function (m) { return mealCard(m, MENU[n.getDay()]); }).join('') + '</div>' + C.carDots('meals', meals.map(function (m) { return m.name; }));
      h += '<p class="pm" style="margin:0">Diet labels are worked out from the menu text. For allergies, check with the mess before you eat.</p>';
      h += '<div class="ms-side">' + rebateCard() + weekChart() + '</div>';
    }
    var up = upcoming();
    h += '<section class="stack" aria-labelledby="me-h"><h3 class="sw-h3" id="me-h">Special events</h3>' + (up.length ? '<div class="mlist">' + up.map(evHtml).join('') + '</div>' : '<p class="muted" style="margin:0">No special meals announced.</p>') + '</section>';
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
    diet: diet,
    upcoming: upcoming,
    mins: mins
  };
  C.register({
    id: 'mess',
    tabs: { student: [['mess', 'Mess', 45]], maint: [['mess', 'Mess', 30]] },
    render: function (role) { return role === 'maint' ? maintTab() : studentTab(); },
    actions: {
      msDay: function (el) { view.day = +el.dataset.v; C.rerender(); },
      msTab: function (el) { view.tab = el.dataset.v; C.rerender(); },
      msRate: function (el) { var m = meal(el.dataset.id), o = RATE.filter(function (x) { return x[0] === el.dataset.v; })[0]; if (!m || !o || rateState(m) !== 'open') return; ratings[Dd.dateKey(Dd.now()) + '-' + m.id] = { v: o[0], label: o[1] }; C.rerender(); },
      msWeek: function (el) { var d = WEEK[+el.dataset.row], r = el.closest('[data-chart]').querySelector('[data-readout]'); if (d && r) r.textContent = weekText(d); },
      msRebate: function (el) { rebates[el.dataset.id] = true; C.notify('maint', 'Mess rebate request: ' + C.profile().name + ', ' + el.dataset.n + ' meals', 'go:mess'); C.rerender(); },
      msRebateHide: function (el) { rebates[el.dataset.id + ':hidden'] = true; C.rerender(); },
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
