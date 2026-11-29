/* Student redesign batch 3: book campus spaces (reading pods, discussion rooms, courts, laundry)
   with the same seats-left model as Outpass. Capacities, other people's bookings and rules are SAMPLE data. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var TYPES = {
    pods: { label: 'Reading pods', unit: 'Pod', units: 12, len: 120, first: 8, last: 20, where: 'Library, 2nd floor', blurb: '12 quiet pods in the library, 2nd floor. 2-hour blocks, 1 person each.', chart: 'Pods in use today', any: 'Any free pod' },
    rooms: { label: 'Discussion rooms', unit: 'Room', units: 4, len: 60, first: 8, last: 21, where: 'Academic block, 1st floor', blurb: '4 discussion rooms for 3 to 8 people. 1-hour blocks; book for your group.', chart: 'Rooms in use today', any: 'Any free room' },
    sports: { label: 'Sports', unit: 'Court', units: 2, len: 60, first: 6, last: 20, where: 'Sports complex, badminton', blurb: '2 badminton courts in the sports complex. 1-hour blocks; bring your own racquet.', chart: 'Courts in use today', any: 'Any free court' },
    laundry: { label: 'Laundry', unit: 'Machine', units: 6, len: 60, first: 6, last: 22, where: 'Hostel B laundry room', blurb: '6 washing machines in the Hostel B laundry room. 1-hour cycles.', chart: 'Machines in use today', any: 'Any free machine' }
  };
  // SAMPLE: how many units other students have booked today, by block start hour. Other days are quieter.
  var BUSY = {
    pods: { 8: 12, 10: 7, 12: 3, 14: 10, 16: 12, 18: 5, 20: 1 },
    rooms: { 8: 1, 9: 2, 10: 4, 11: 3, 12: 2, 13: 1, 14: 3, 15: 4, 16: 2, 17: 1, 18: 2 },
    sports: { 6: 2, 7: 2, 8: 1, 17: 2, 18: 2, 19: 1 },
    laundry: { 6: 1, 7: 3, 8: 4, 18: 5, 19: 6, 20: 6, 21: 4, 22: 2 }
  };
  var PER_DAY = 2, view, mine, seq;
  function reset() { view = { type: 'pods', day: 0, slot: '', unit: '', err: '', col: null }; mine = []; seq = 1; }
  reset();
  function hh(h) { return ('0' + h).slice(-2) + ':00'; }
  function dayKey(n) { return Dd.dateKey(Dd.addDays(Dd.day0(Dd.now()), n)); }
  function at(k, h) { var d = Dd.fromKey(k); d.setHours(h, 0, 0, 0); return d; }
  function blocks(type) { var t = TYPES[type], out = []; for (var h = t.first; h <= t.last; h += t.len / 60) out.push(h); return out; }
  function busy(type, k, h) { var b = (BUSY[type] || {})[h] || 0; return k === dayKey(0) ? b : Math.floor(b / 2); }
  function mineAt(type, k, h) { return mine.filter(function (b) { return b.type === type && b.date === k && b.h === h; }); }
  function info(type, k, h) {
    var t = TYPES[type], used = busy(type, k, h) + mineAt(type, k, h).length, left = t.units - used, past = at(k, h) < new Date(Dd.now().getTime() - 30 * 60000);
    return { h: h, slot: hh(h), end: hh(h + t.len / 60), used: used, left: left, past: past, state: past ? 'past' : left <= 0 ? 'full' : left <= 2 ? 'low' : 'open' };
  }
  function freeUnits(type, k, h) { var t = TYPES[type], taken = busy(type, k, h), mineU = mineAt(type, k, h).map(function (b) { return b.unit; }), out = []; for (var u = taken + 1; u <= t.units; u++) if (mineU.indexOf(u) === -1) out.push(u); return out; }
  function word(i) { return i.past ? 'Past' : i.left <= 0 ? 'Full' : i.left + ' left'; }
  function book() {
    var t = TYPES[view.type], k = dayKey(view.day);
    if (!view.slot) return 'Pick a time first.';
    var h = parseInt(view.slot, 10), i = info(view.type, k, h);
    if (i.past) return 'That time has already passed.';
    if (i.left <= 0) return 'That time is full. Pick another.';
    if (mine.filter(function (b) { return b.date === k; }).length >= PER_DAY) return 'You can make up to ' + PER_DAY + ' bookings a day (sample rule). Cancel one to book another.';
    var free = freeUnits(view.type, k, h), u = view.unit ? +view.unit : free[0];
    if (free.indexOf(u) === -1) return 'That ' + t.unit.toLowerCase() + ' was just taken. Pick another.';
    mine.push({ id: 'SP-' + (seq++), type: view.type, date: k, h: h, slot: hh(h), end: hh(h + t.len / 60), unit: u });
    return '';
  }
  function slotGrid(k) {
    return '<div class="sub" role="group" aria-label="Times">' + blocks(view.type).map(function (h) {
      var i = info(view.type, k, h), off = i.past || i.left <= 0;
      return '<button type="button" class="mchip sp-slot" data-act="spSlot" data-v="' + i.slot + '" aria-pressed="' + (view.slot === i.slot) + '"' + (off ? ' aria-disabled="true"' : '') + '><span class="mono">' + i.slot + '</span><span>' + word(i) + '</span></button>';
    }).join('') + '</div>';
  }
  var COL = { past: '--viz-track', open: '--viz-indigo', low: '--viz-amber', full: '--viz-rose' };
  function readText(i, t) { return i.slot + ' · ' + (i.past ? 'past' : i.used + ' of ' + t.units + ' in use') + (i.state === 'full' ? ' · full' : i.state === 'low' ? ' · ' + i.left + ' left' : ''); }
  function chart(k) {
    var t = TYPES[view.type], list = blocks(view.type).map(function (h) { return info(view.type, k, h); }), grow = C.vzGrow('spaces-' + view.type);
    var busiest = list.filter(function (i) { return !i.past; }).sort(function (a, b) { return b.used - a.used; })[0], cur = list.filter(function (i) { return i.h === view.col; })[0] || busiest || list[0];
    var h = '<section class="vz" data-chart="spaces" aria-labelledby="sp-ch"><h3 id="sp-ch">' + t.chart.replace('today', view.day ? 'on ' + Dd.fmtDay(Dd.fromKey(k)) : 'today') + '</h3><p class="vz-sub">' + t.units + ' per block. Sample data.</p>';
    h += '<div class="vz-plot sp-plot" data-sp-plot aria-hidden="true" style="grid-template-columns:repeat(' + list.length + ',minmax(0,1fr))">' + list.map(function (i) { return '<span class="vz-col' + (i.h === cur.h ? ' sel' : '') + grow + '" data-col="' + i.h + '" style="--h:' + (i.past ? 6 : Math.max(4, 100 * i.used / t.units)) + '%;--c:var(' + COL[i.state] + ')"></span>'; }).join('') + '</div>';
    h += '<div class="vz-axis" aria-hidden="true" style="grid-template-columns:repeat(' + list.length + ',minmax(0,1fr))">' + list.map(function (i, n) { return '<span>' + (n % (list.length > 8 ? 3 : 2) === 0 ? ('0' + i.h).slice(-2) : '') + '</span>'; }).join('') + '</div>';
    h += '<ul class="vz-legend" aria-label="Key"><li><i style="--c:var(--viz-indigo)"></i>Open</li><li><i style="--c:var(--viz-amber)"></i>2 or fewer left</li><li><i style="--c:var(--viz-rose)"></i>Full</li></ul>';
    h += '<p class="vz-read" data-readout aria-live="polite">' + esc(readText(cur, t)) + (cur === busiest ? '. Busiest block.' : '') + '</p>';
    return h + '<details><summary>Show as a table</summary><table class="dt"><caption class="vh">' + esc(t.chart) + '</caption><thead><tr><th scope="col">Time</th><th scope="col" class="num">In use</th><th scope="col">Left</th></tr></thead><tbody>' + list.map(function (i) { return '<tr><th scope="row" class="mono">' + i.slot + '</th><td class="num">' + (i.past ? '–' : i.used) + '</td><td>' + word(i) + '</td></tr>'; }).join('') + '</tbody></table></details></section>';
  }
  function bookings() {
    var list = mine.slice().sort(function (a, b) { return (a.date + a.slot).localeCompare(b.date + b.slot); });
    var h = '<section class="vz" aria-labelledby="sp-mine"><h3 id="sp-mine">My bookings · ' + list.length + '</h3>';
    if (!list.length) return h + '<p class="vz-sub">Nothing booked yet. Bookings you make appear here with a calendar file.</p></section>';
    return h + list.map(function (b) {
      var t = TYPES[b.type];
      return '<div class="sp-booking" data-booking="' + b.id + '"><p class="sp-bt">' + t.unit + ' ' + b.unit + ' · ' + esc(Dd.fmtDay(Dd.fromKey(b.date))) + '</p><p class="mono">' + b.slot + '–' + b.end + ' · ' + esc(t.where) + '</p><p>Check in with your ID card within 15 minutes of the start, or it is released (sample rule).</p>' +
        '<div class="rowflex"><button type="button" class="btn btn-s" data-act="spCal" data-id="' + b.id + '">Add to calendar</button><button type="button" class="btn btn-s" data-act="spCancel" data-id="' + b.id + '">Cancel booking</button></div></div>';
    }).join('') + '</section>';
  }
  function render() {
    var t = TYPES[view.type], k = dayKey(view.day);
    var h = '<div class="mhead"><h2 class="sw-h2">Spaces</h2></div><p class="pm" style="margin:0">Book reading pods, discussion rooms, courts and laundry the same way as an outpass slot.</p><div class="sp-cols"><section class="vz" aria-labelledby="sp-book"><h3 id="sp-book">Book a space</h3>';
    h += U.segs('spType', Object.keys(TYPES).map(function (x) { return [x, TYPES[x].label]; }), view.type, 'Kind of space') + '<p class="sp-blurb">' + esc(t.blurb) + '</p>';
    h += '<span class="lbl">Day</span>' + U.chips('spDay', [0, 1, 2, 3].map(function (n) { var d = Dd.addDays(Dd.day0(Dd.now()), n); return [n, Dd.DAYS[d.getDay()] + ' ' + d.getDate()]; }), view.day, 'Day');
    h += '<span class="lbl">Time · ' + t.unit.toLowerCase() + 's left</span>' + slotGrid(k);
    if (view.slot) {
      var free = freeUnits(view.type, k, parseInt(view.slot, 10));
      h += U.field('sp-unit', 'Which ' + t.unit.toLowerCase(), U.select('sp-unit', 'spaces', 'unit', [['', t.any]].concat(free.map(function (u) { return [u, t.unit + ' ' + u]; })), view.unit));
    }
    h += U.err(view.err) + '<div><button type="button" class="btn btn-p" data-act="spBook">' + (view.slot ? 'Book ' + view.slot + '–' + hh(parseInt(view.slot, 10) + t.len / 60) : 'Book') + '</button></div>';
    h += '<p class="vz-sub">Sample rules: up to ' + PER_DAY + ' bookings a day across all spaces. A booking is released if you do not check in within 15 minutes.</p></section>';
    return h + '<div class="sp-side">' + bookings() + chart(k) + '</div></div>';
  }
  (function () {
    var on = false;
    function pick(e) { var p = e.target.closest ? e.target.closest('[data-sp-plot]') : null; if (!p) return; var cols = p.querySelectorAll('[data-col]'), r = p.getBoundingClientRect(), i = Math.max(0, Math.min(cols.length - 1, Math.floor((e.clientX - r.left) / r.width * cols.length))); var h = +cols[i].dataset.col; if (h === view.col) return; view.col = h; var t = TYPES[view.type], inf = info(view.type, dayKey(view.day), h); cols.forEach(function (c) { c.classList.toggle('sel', +c.dataset.col === h); }); var ro = p.closest('[data-chart]').querySelector('[data-readout]'); if (ro) ro.textContent = readText(inf, t); }
    document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('[data-sp-plot]')) { on = true; pick(e); } });
    document.addEventListener('pointermove', function (e) { if (on || e.pointerType === 'mouse') pick(e); });
    document.addEventListener('pointerup', function () { on = false; });
  })();
  window.DigiiSpaces = { bookings: function () { return mine.slice(); }, info: info };
  C.register({
    id: 'spaces',
    tabs: { student: [['spaces', 'Spaces', 66]] },
    render: render,
    actions: {
      spType: function (el) { view.type = el.dataset.v; view.slot = ''; view.unit = ''; view.err = ''; view.col = null; C.rerender(); },
      spDay: function (el) { view.day = +el.dataset.v; view.slot = ''; view.unit = ''; view.err = ''; view.col = null; C.rerender(); },
      spSlot: function (el) { if (el.getAttribute('aria-disabled') === 'true') return; view.slot = el.dataset.v; view.unit = ''; view.err = ''; C.rerender(); },
      spBook: function () { var e = book(); view.err = e; if (!e) { view.slot = ''; view.unit = ''; C.flash('student', 'Booked. It is in My bookings.'); } C.rerender(); },
      spCancel: function (el) { mine = mine.filter(function (b) { return b.id !== el.dataset.id; }); view.err = ''; C.rerender(); },
      spCal: function (el) { var b = mine.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!b) return; var t = TYPES[b.type]; U.download(b.id.toLowerCase() + '.ics', U.ics([{ title: t.unit + ' ' + b.unit + ' (' + t.label + ')', start: at(b.date, b.h), mins: t.len, place: t.where, note: 'Check in within 15 minutes. From the Digii student portal prototype (sample data).' }]), 'text/calendar'); }
    },
    change: function (el) { if (el.dataset.k === 'unit') { view.unit = el.value; view.err = ''; } },
    search: function (q) { return q.length >= 3 && 'spaces pods reading discussion rooms laundry badminton court book'.indexOf(q) !== -1 ? [{ group: 'Spaces', key: 'SPACES', title: 'Book a space', sub: 'Reading pods, discussion rooms, courts and laundry', link: 'go:spaces' }] : []; },
    reset: reset
  });
})();
