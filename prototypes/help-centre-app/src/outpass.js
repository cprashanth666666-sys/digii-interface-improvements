/* Sprint 5: outpass booked like a cinema ticket (OUT-01) and informatory, not permission, for day outings (OUT-02).
   Provisional D1, adjusted for XIME's PGDM (adults on a compulsory residential programme):
   - Day outing: pick a gate slot between 06:00 and 20:00, back by 21:00 the same day. Instant pass; warden and guardian informed.
   - Overnight or leave: returns on a later day, so the warden approves it first.
   Slot capacity (20 per hour) and the 21:00 curfew are SAMPLE rules. The gate (facility services) checks the code,
   logs exit and return, and a pass still out after its return time is flagged overdue. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var CAP = 20, CURFEW = '21:00', FIRST = 6, LAST = 20, WARDEN = 'Dr. Meera Iyer';
  var passes, others, draft, gateState, why, seq;

  function mins(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function dt(k, t) { var d = Dd.fromKey(k), m = mins(t); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d; }
  function hh(h) { return ('0' + h).slice(-2) + ':00'; }
  function today() { return Dd.dateKey(Dd.now()); }
  function plus(n) { return Dd.dateKey(Dd.addDays(Dd.day0(Dd.now()), n)); }
  function blankDraft() { return { type: 'day', date: today(), slot: '', returnBy: '', returnDate: '', dest: '', purpose: '', err: '' }; }
  function reset() {
    seq = 2401;
    var t = today();
    passes = [
      { id: 'P1', code: 'OP-2391', student: 'rahul', type: 'day', date: t, slot: '08:00', returnDate: t, returnBy: '13:00', dest: 'Bank branch, Electronic City', status: 'out', outAt: dt(t, '08:10') },
      { id: 'P2', code: 'OP-2392', student: 'priya', type: 'day', date: t, slot: '06:00', returnDate: t, returnBy: '09:00', dest: 'Morning run, Hosur Road', status: 'out', outAt: dt(t, '06:05') },
      { id: 'P3', code: 'OP-2393', student: 'neha', type: 'overnight', date: plus(1), slot: '07:00', returnDate: plus(2), returnBy: '19:00', dest: 'Home, Chennai', purpose: 'Family function', status: 'pending' }
    ];
    others = {}; others[t] = { '16:00': 9, '17:00': 20, '18:00': 18, '19:00': 6 };
    draft = blankDraft(); gateState = { code: '', id: null, err: '' }; why = {};
  }
  reset();

  function back(p) { return dt(p.returnDate || p.date, p.returnBy); }
  var EARLY = 30, LATE = 60; // exit window: 30 min before the slot to 60 min after it starts
  function exitOpens(p) { return new Date(dt(p.date, p.slot).getTime() - EARLY * 60000); }
  function exitCloses(p) { return new Date(dt(p.date, p.slot).getTime() + LATE * 60000); }
  function stateOf(p) { var n = Dd.now(); if (p.status === 'out' && n > back(p)) return 'overdue'; if (p.status === 'booked' && n > exitCloses(p)) return 'expired'; return p.status; }
  function taken(date, slot) {
    var n = (others[date] || {})[slot] || 0;
    passes.forEach(function (p) { if (p.date === date && p.slot === slot && ['pending', 'booked', 'out', 'returned'].indexOf(p.status) !== -1) n++; });
    return n;
  }
  function active(sid) { return passes.filter(function (p) { return p.student === sid && ['pending', 'booked', 'out', 'overdue'].indexOf(stateOf(p)) !== -1; })[0] || null; }
  function byCode(code) { var c = String(code || '').trim().toUpperCase(); return passes.filter(function (p) { return p.code === c; })[0] || null; }
  function name(sid) { var s = Dd.student(sid); return s ? s.name : sid; }

  function book(sid, o) {
    var dest = String(o.dest || '').trim(), n = Dd.now();
    if (active(sid)) return 'You already have an active pass. Cancel it, or return first.';
    if (!o.slot) return 'Pick a time slot.';
    if (!o.date || o.date < today() || o.date > plus(7)) return 'Choose a date within the next 7 days.';
    if (dt(o.date, o.slot) < new Date(n.getTime() - 30 * 60000)) return 'That slot has already passed.';
    if (taken(o.date, o.slot) >= CAP) return 'That slot is full. Pick another time.';
    if (dest.length < 3) return 'Say where you are going.';
    if (!o.returnBy) return 'Say when you will be back.';
    if (o.type === 'day') {
      if (mins(o.returnBy) <= mins(o.slot)) return 'Your return time must be after you leave.';
      if (mins(o.returnBy) > mins(CURFEW)) return 'Day outings must be back by ' + CURFEW + '. For a later return, choose "Overnight or leave".';
    } else {
      if (!o.returnDate || o.returnDate <= o.date) return 'An overnight pass returns on a later day. Choose the return date.';
    }
    var p = { id: 'P' + (passes.length + 1) + '-' + seq, code: 'OP-' + (seq++), student: sid, type: o.type, date: o.date, slot: o.slot, returnDate: o.type === 'day' ? o.date : o.returnDate, returnBy: o.returnBy, dest: dest, purpose: String(o.purpose || '').trim(), status: o.type === 'day' ? 'booked' : 'pending', created: n };
    passes.push(p);
    var s = Dd.student(sid), when = Dd.fmtDay(Dd.fromKey(p.date)) + ' ' + p.slot;
    if (p.type === 'day') C.notify('faculty', 'Informed: ' + s.name + ' (' + s.hostel + ' ' + s.room + ') day outing ' + when + '–' + p.returnBy + ' to ' + dest, 'go:outpass');
    else C.notify('faculty', 'Outpass approval needed: ' + s.name + ', ' + when + ' to ' + Dd.fmtDay(Dd.fromKey(p.returnDate)) + ' ' + p.returnBy + ', ' + dest, 'go:outpass');
    return '';
  }
  function gate(code, action) {
    var p = byCode(code); if (!p) return 'No pass with this code.';
    if (action === 'out') {
      var st = stateOf(p);
      if (st === 'expired') return 'This pass has expired: its exit window closed at ' + Dd.fmtDateTime(exitCloses(p)) + '.';
      if (st !== 'booked') return 'This pass cannot be used to go out now.';
      if (Dd.now() < exitOpens(p)) return 'Too early: this pass is for ' + Dd.fmtDay(Dd.fromKey(p.date)) + ', ' + p.slot + '. Exit opens at ' + Dd.fmtDateTime(exitOpens(p)) + '.';
      p.status = 'out'; p.outAt = Dd.now();
    }
    if (action === 'in') { if (p.status !== 'out') return 'This student is not marked as out.'; p.inAt = Dd.now(); p.late = p.inAt > back(p); p.status = 'returned'; }
    return '';
  }

  function tag(p) {
    var s = stateOf(p);
    if (s === 'pending') return '<span class="ctag warn">Waiting for warden approval</span>';
    if (s === 'booked') return '<span class="ctag ok">Booked</span>';
    if (s === 'out') return '<span class="ctag news">Out since ' + esc(Dd.fmtDateTime(p.outAt)) + '</span>';
    if (s === 'overdue') return '<span class="ctag urgent">Overdue</span>';
    if (s === 'returned') return '<span class="ctag ok">Returned ' + esc(Dd.fmtDateTime(p.inAt)) + (p.late ? ' (late)' : '') + '</span>';
    if (s === 'expired') return '<span class="ctag news">Expired, not used</span>';
    return '<span class="ctag news">' + (s === 'declined' ? 'Declined' : 'Cancelled') + '</span>';
  }
  function passCard(p, mine) {
    var s = Dd.student(p.student), st = stateOf(p);
    var h = '<article class="post" data-pass="' + p.id + '" data-code="' + p.code + '"><div class="ph">' + tag(p) + '<span class="pm">' + (p.type === 'day' ? 'Day outing' : 'Overnight or leave') + '</span></div>';
    if (st !== 'pending' && st !== 'declined' && st !== 'cancelled') h += '<div><span class="pm">Pass code</span><div class="passcode">' + p.code + '</div></div>';
    h += '<p class="pm" style="color:var(--ink-2)">' + (mine ? '' : '<strong>' + esc(s.name) + '</strong> · ' + esc(s.hostel + ' ' + s.room) + ' · ') + 'Leave ' + esc(Dd.fmtDay(Dd.fromKey(p.date))) + ', ' + p.slot + ' · Back by ' + esc(Dd.fmtDay(Dd.fromKey(p.returnDate))) + ', ' + p.returnBy + ' · To ' + esc(p.dest) + '</p>';
    if (st === 'overdue') h += '<p style="margin:0"><strong>Overdue:</strong> ' + Math.round((Dd.now() - back(p)) / 60000) + ' minutes past the return time.</p>';
    if (mine) {
      if (p.type === 'day' && (st === 'booked' || st === 'out' || st === 'overdue')) h += '<p class="pm" style="margin:0">No approval needed. This pass informs the warden (' + WARDEN + ') and your guardian (' + esc(s.guardian) + '); in the live system your guardian gets an SMS.</p>';
      if (p.approvedBy) h += '<p class="pm" style="margin:0">Approved by ' + esc(p.approvedBy) + '.</p>';
      if (st === 'declined') h += '<p class="pm" style="margin:0">Reason: ' + esc(p.reason) + '</p>';
      if (st === 'booked') h += '<p class="help" style="margin:0">Show this code at the gate when you leave and when you return.</p>';
      if (st === 'booked' || st === 'pending') h += '<div><button type="button" class="btn btn-s" data-act="opCancel" data-id="' + p.id + '">Cancel this pass</button></div>';
    }
    return h + '</article>';
  }

  function slotGrid() {
    var out = [], n = Dd.now();
    for (var h = FIRST; h <= LAST; h++) {
      var slot = hh(h), left = CAP - taken(draft.date, slot), past = dt(draft.date, slot) < new Date(n.getTime() - 30 * 60000);
      var off = past || left <= 0, sub = past ? 'Past' : left <= 0 ? 'Full' : left + ' left';
      out.push('<button type="button" class="mchip" style="display:inline-flex;flex-direction:column;justify-content:center;line-height:1.15;min-width:72px" data-act="opSlot" data-v="' + slot + '" aria-pressed="' + (draft.slot === slot) + '"' + (off ? ' aria-disabled="true"' : '') + '><span class="mono">' + slot + '</span><span class="pm"' + (left > 0 && left <= 3 && !past ? ' style="color:var(--amber)"' : '') + '>' + sub + '</span></button>');
    }
    return '<div class="sub" role="group" aria-label="Leaving time slots">' + out.join('') + '</div>';
  }
  function studentTab() {
    var mine = passes.filter(function (p) { return p.student === Dd.me; }).slice().reverse(), act = active(Dd.me);
    var h = '<div class="mhead"><h3>Outpass</h3></div>';
    if (act) h += passCard(act, true) + '<p class="help" style="margin:0">You can book your next pass once this one is used or cancelled.</p>';
    else h += bookForm();
    var past = mine.filter(function (p) { return p !== act; });
    if (past.length) h += '<div class="sec-t">Earlier passes</div><div class="mlist">' + past.map(function (p) { return passCard(p, true); }).join('') + '</div>';
    return h;
  }
  function bookForm() {
    var h = '<section class="box stack" aria-labelledby="op-h"><h4 id="op-h">Book an outpass</h4>' + U.chips('opType', [['day', 'Day outing (instant)'], ['overnight', 'Overnight or leave']], draft.type, 'Type of outpass');
    h += '<p class="help" style="margin:0">' + (draft.type === 'day' ? 'Leave between 06:00 and 20:00 and be back by ' + CURFEW + '. You get the pass at once; the warden and your guardian are informed.' : 'Returning on a later day needs the warden\'s approval. You get the pass code once it is approved.') + ' (Sample rules.)</p>';
    h += U.field('op-date', 'Leaving on', U.input('op-date', 'outpass', 'date', draft.date, ' type="date" min="' + today() + '" max="' + plus(7) + '"'));
    h += '<div><span class="lbl" id="op-slot-l">Leaving time · seats left at the gate</span>' + slotGrid() + '</div>';
    if (draft.type === 'overnight') h += U.field('op-rdate', 'Back on', U.input('op-rdate', 'outpass', 'returnDate', draft.returnDate, ' type="date"'));
    h += U.field('op-return', 'Back by', U.input('op-return', 'outpass', 'returnBy', draft.returnBy, ' type="time"'));
    h += U.field('op-dest', 'Where are you going?', U.input('op-dest', 'outpass', 'dest', draft.dest));
    h += U.field('op-purpose', 'Purpose (optional)', U.input('op-purpose', 'outpass', 'purpose', draft.purpose));
    return h + U.err(draft.err) + '<div><button type="button" class="btn btn-p" data-act="opBook">' + (draft.type === 'day' ? 'Get my pass' : 'Send for approval') + '</button></div></section>';
  }

  function facultyTab() {
    var pend = passes.filter(function (p) { return p.status === 'pending'; });
    var over = passes.filter(function (p) { return stateOf(p) === 'overdue'; });
    var out = passes.filter(function (p) { return stateOf(p) === 'out'; });
    var inf = passes.filter(function (p) { return p.type === 'day' && p.status === 'booked'; });
    var h = '<div class="mhead"><h3>Outpass · warden view</h3></div><div class="kpi"><div><b>' + pend.length + '</b><span>Need approval</span></div><div><b>' + over.length + '</b><span>Overdue</span></div><div><b>' + out.length + '</b><span>Out now</span></div></div>';
    h += '<div class="sec-t">Needs your approval · ' + pend.length + '</div>' + (pend.length ? '<div class="mlist">' + pend.map(function (p) {
      return passCard(p, false).replace('</article>', (p.purpose ? '<p class="pm">Purpose: ' + esc(p.purpose) + '</p>' : '') + U.field('op-why-' + p.id, 'Reason if you decline', '<input id="op-why-' + p.id + '" class="inp" data-m="outpass" data-k="why" data-id="' + p.id + '" value="' + esc(why[p.id] || '') + '">') + '<div class="rowflex"><button type="button" class="btn btn-p" data-act="opApprove" data-id="' + p.id + '">Approve</button><button type="button" class="btn btn-s" data-act="opDecline" data-id="' + p.id + '">Decline</button></div></article>');
    }).join('') + '</div>' : '<p class="muted" style="margin:0">Nothing to approve.</p>');
    h += '<div class="sec-t">Overdue · ' + over.length + '</div>' + (over.length ? '<div class="mlist">' + over.map(function (p) { return passCard(p, false); }).join('') + '</div>' : '<p class="muted" style="margin:0">Everyone is back on time.</p>');
    h += '<div class="sec-t">Out now · ' + out.length + '</div>' + (out.length ? '<div class="mlist">' + out.map(function (p) { return passCard(p, false); }).join('') + '</div>' : '<p class="muted" style="margin:0">Nobody is out.</p>');
    h += '<div class="sec-t">Informed: day outings booked · ' + inf.length + '</div>' + (inf.length ? '<div class="mlist">' + inf.map(function (p) { return passCard(p, false); }).join('') + '</div>' : '<p class="muted" style="margin:0">None booked.</p>');
    return h;
  }

  function gateTab() {
    var p = gateState.id ? passes.filter(function (x) { return x.id === gateState.id; })[0] : null;
    var h = '<div class="mhead"><h3>Gate check</h3></div><section class="box stack" aria-labelledby="g-h"><h4 id="g-h">Check a pass</h4>' + U.field('gate-code', 'Pass code', U.input('gate-code', 'outpass', 'gate', gateState.code, ' autocomplete="off" autocapitalize="characters"')) + '<div><button type="button" class="btn btn-p" data-act="gateCheck">Check</button></div>' + U.err(gateState.err) + '</section>';
    if (p) {
      var st = stateOf(p), n = Dd.now(), early = st === 'booked' && n < exitOpens(p), ok = st === 'booked' && !early;
      h += '<section class="post stack" aria-label="Pass ' + p.code + '"><div class="ph">' + (ok || st === 'out' || st === 'overdue' ? '<span class="ctag ok">Valid</span>' : '<span class="ctag urgent">Not valid now</span>') + '</div>' + passCard(p, false).replace(/^<article[^>]*>/, '<div>').replace(/<\/article>$/, '</div>');
      if (ok) h += '<div><button type="button" class="btn btn-p" data-act="gateOut">Mark as gone out</button></div>';
      else if (st === 'out' || st === 'overdue') h += '<div><button type="button" class="btn btn-p" data-act="gateIn">Mark as returned</button></div>';
      else if (st === 'pending') h += '<p style="margin:0">Not approved yet. Do not let the student out on this pass.</p>';
      else if (early) h += '<p style="margin:0"><strong>Too early.</strong> This pass is for ' + esc(Dd.fmtDay(Dd.fromKey(p.date))) + ', ' + p.slot + '. Exit opens at ' + esc(Dd.fmtDateTime(exitOpens(p))) + '.</p>';
      else if (st === 'expired') h += '<p style="margin:0">This pass has expired. The student needs a new one.</p>';
      h += '</section>';
    }
    var out = passes.filter(function (x) { return stateOf(x) === 'out' || stateOf(x) === 'overdue'; });
    return h + '<div class="sec-t">Out now · ' + out.length + '</div>' + (out.length ? '<div class="mlist">' + out.map(function (x) { return passCard(x, false); }).join('') + '</div>' : '<p class="muted" style="margin:0">Nobody is out.</p>');
  }

  window.DigiiOutpass = { rules: { first: hh(FIRST), last: hh(LAST), curfew: CURFEW, warden: WARDEN }, passes: function () { return passes; }, seatsLeft: function (date, slot) { return CAP - taken(date, slot); }, book: book, gate: gate, stateOf: stateOf, active: active, back: back };
  C.register({
    id: 'outpass',
    tabs: { student: [['outpass', 'Outpass', 47]], faculty: [['outpass', 'Outpass', 59]], maint: [['gate', 'Gate', 35]] },
    render: function (role) { return role === 'faculty' ? facultyTab() : role === 'maint' ? gateTab() : studentTab(); },
    actions: {
      opType: function (el) { draft.type = el.dataset.v; draft.err = ''; C.rerender(); },
      opSlot: function (el) { if (el.getAttribute('aria-disabled') === 'true') return; draft.slot = el.dataset.v; draft.err = ''; C.rerender(); },
      opBook: function () {
        var err = book(Dd.me, draft);
        if (err) { draft.err = err; return C.rerender(); }
        var t = draft.type; draft = blankDraft();
        C.flash('student', t === 'day' ? 'Your pass is ready. Show the code at the gate.' : 'Sent to the warden for approval.');
        C.rerender();
      },
      opCancel: function (el) { var p = passes.filter(function (x) { return x.id === el.dataset.id; })[0]; if (p && (p.status === 'booked' || p.status === 'pending')) { p.status = 'cancelled'; C.notify('faculty', 'Outpass cancelled: ' + name(p.student) + ' ' + p.code, 'go:outpass'); } C.rerender(); },
      opApprove: function (el) { var p = passes.filter(function (x) { return x.id === el.dataset.id; })[0]; p.status = 'booked'; p.approvedBy = WARDEN; if (p.student === Dd.me) C.notify('student', 'Your overnight pass was approved. Code ' + p.code, 'go:outpass'); C.flash('faculty', 'Approved. ' + name(p.student) + ' has the pass code.'); C.rerender(); },
      opDecline: function (el) {
        var id = el.dataset.id, r = (why[id] || '').trim(), p = passes.filter(function (x) { return x.id === id; })[0];
        if (r.length < 3) { C.flash('faculty', 'Give a reason before declining.'); return C.rerender(); }
        p.status = 'declined'; p.reason = r; if (p.student === Dd.me) C.notify('student', 'Your overnight pass was declined: ' + r, 'go:outpass'); C.rerender();
      },
      gateCheck: function () { var p = byCode(gateState.code); gateState.err = p ? '' : 'No pass with this code. Check the letters and numbers.'; gateState.id = p ? p.id : null; C.rerender(); U.announce(p ? 'Pass ' + p.code + ' for ' + name(p.student) + ': ' + stateOf(p) : 'No pass with this code.'); },
      gateOut: function () { var p = passes.filter(function (x) { return x.id === gateState.id; })[0]; var e = gate(p.code, 'out'); gateState.err = e; C.flash('maint', e || name(p.student) + ' marked as gone out.'); C.rerender(); },
      gateIn: function () { var p = passes.filter(function (x) { return x.id === gateState.id; })[0]; var e = gate(p.code, 'in'); gateState.err = e; C.flash('maint', e || name(p.student) + ' marked as returned' + (p.late ? ' (late).' : '.')); C.rerender(); }
    },
    input: function (el) { var k = el.dataset.k; if (k === 'gate') gateState.code = el.value; else if (k === 'why') why[el.dataset.id] = el.value; else draft[k] = el.value; },
    change: function (el) { var k = el.dataset.k; if (k === 'date') { draft.date = el.value; draft.slot = ''; return C.rerender(); } if (k !== 'gate' && k !== 'why') { draft[k] = el.value; draft.err = ''; } },
    search: function (q) {
      return passes.filter(function (p) { return p.student === Dd.me && (p.code + ' ' + p.dest).toLowerCase().indexOf(q) !== -1; }).map(function (p) { return { group: 'Outpass', key: 'OP-' + p.id, title: p.code + ' · ' + p.dest, sub: Dd.fmtDay(Dd.fromKey(p.date)) + ' ' + p.slot + ' · ' + stateOf(p), link: 'go:outpass' }; });
    },
    reset: reset
  });
})();
