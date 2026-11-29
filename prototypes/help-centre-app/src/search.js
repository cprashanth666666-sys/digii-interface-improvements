/* Sprint 2: one search bar across the student portal (SRCH-01).
   Every module may add search(q) -> [{group, key, title, sub, link}]; link is a ticket id or "go:<tab>:<sub>".
   Results are grouped with counts, so a student can see where a match lives before opening it. */
(function () {
  'use strict';
  var C = window.DigiiCore, U = window.DigiiUI, esc = U.esc;
  var q = '';
  var ORDER = ['Notices', 'Timetable', 'Results', 'Mess', 'Outpass', 'Maintenance tickets', 'Placements', 'Actions'];
  /* Palette actions (student web plan, section 5.5): matched by any of their words. */
  var ACTIONS = [
    { key: 'ACT-dark', title: 'Switch to dark mode', words: 'dark mode theme night', link: 'act:theme:dark' },
    { key: 'ACT-light', title: 'Switch to light mode', words: 'light mode theme day', link: 'act:theme:light' },
    { key: 'ACT-system', title: 'Use the system theme', words: 'system theme auto', link: 'act:theme:system' },
    { key: 'ACT-raise', title: 'Raise a request', words: 'raise request complaint report broken fix maintenance', link: 'act:raise' }
  ];

  /* Smart actions (batch 2): book a popular gate slot, raise a Wi-Fi request, jump to a course, open fees. */
  function words(s) { return String(s).toLowerCase().split(/[^a-z0-9&]+/).filter(Boolean); }
  function starts(qq, list) { return qq.length >= 2 && list.some(function (w) { return w.indexOf(qq) === 0 || qq.indexOf(w) === 0 && w.length >= 3; }); }
  function smart(qq) {
    var out = [], Dd = window.DigiiData, O = window.DigiiOutpass, T = window.DigiiTimetable, R = window.DigiiResults;
    if (!Dd) return out;
    if (O && starts(qq, ['outpass', 'out', 'outing', 'gate', 'pass', 'book', 'leave'])) {
      var today = Dd.dateKey(Dd.now()), n = Dd.now(), free = [];
      for (var h = 6; h <= 20; h++) { var slot = ('0' + h).slice(-2) + ':00', d = Dd.fromKey(today); d.setHours(h, 0, 0, 0); var left = O.seatsLeft(today, slot); if (d >= new Date(n.getTime() - 30 * 60000) && left > 0) free.push({ slot: slot, left: left, booked: O.taken(today, slot) }); }
      var popular = free.filter(function (x) { return x.booked > 0 && x.left > 3; });
      (popular.length ? popular : free).slice(0, 2).forEach(function (x) { if (!O.active(Dd.me)) out.push({ group: 'Actions', key: 'ACT-book-' + x.slot, title: 'Book a day outing at ' + x.slot, sub: x.left + ' seats left · opens the form with ' + x.slot + ' picked', link: 'act:book:' + x.slot }); });
      out.push({ group: 'Actions', key: 'ACT-passes', title: 'Show my passes', sub: 'Outpass · My passes', link: 'act:passes' });
    }
    if (starts(qq, ['wi-fi', 'wifi', 'wi', 'internet', 'network', 'router'])) out.push({ group: 'Actions', key: 'ACT-raise-wifi', title: 'Raise a Wi-Fi request', sub: 'Opens a request with Wi-Fi and IT picked', link: 'act:raise:wifi' });
    if (starts(qq, ['fees', 'fee', 'receipt', 'payment', 'instalment'])) out.push({ group: 'Actions', key: 'ACT-fees', title: 'Open fees and receipts', sub: 'Due amounts, instalments and receipts', link: 'go:fees' });
    if (T && R && qq.length >= 2) {
      var att = T.attendance(Dd.me);
      Dd.coursesOf(Dd.me).forEach(function (u) {
        if (!(u.id.toLowerCase().indexOf(qq) === 0 || words(u.name).some(function (w) { return w.length >= 3 && w.indexOf(qq) === 0; }))) return;
        var a = att.filter(function (r) { return r.c.id === u.id; })[0], c = R.all().filter(function (x) { return x.unit === u.id; })[0], t = c ? R.totals(c) : null;
        out.push({ group: 'Actions', key: 'ACT-course-' + u.id, title: u.label, sub: (t ? 'Marks ' + t.total.toFixed(2) + ' of ' + t.weight : 'No marks yet') + (a ? ' · attendance ' + a.pct.toFixed(1) + '%' + (a.low ? ', below the line' : ', ' + a.canMiss + (a.canMiss === 1 ? ' skip left' : ' skips left')) : ''), link: 'act:course:' + u.id });
      });
    }
    return out;
  }
  function core(qq) {
    var out = C.tickets().filter(function (t) { return C.visibleToStudent(t) && (t.id + ' ' + t.title + ' ' + t.desc + ' ' + t.loc).toLowerCase().indexOf(qq) !== -1; })
      .map(function (t) { return { group: 'Maintenance tickets', key: t.id, title: t.title, sub: t.id + ' · ' + C.label(t, 'student'), link: t.id }; });
    C.placementUpdates().forEach(function (u) {
      if ((String(u.company || '') + ' ' + String(u.message || '')).toLowerCase().indexOf(qq) !== -1)
        out.push({ group: 'Placements', key: 'P-' + (u._id || u.postedAt), title: u.company || 'Placement office', sub: String(u.message || '').slice(0, 80), link: 'go:place' });
    });
    smart(qq).forEach(function (a) { out.push(a); });
    ACTIONS.forEach(function (a) {
      if (qq.length >= 2 && (a.title + ' ' + a.words).toLowerCase().split(/\s+/).some(function (w) { return w.indexOf(qq) === 0; }))
        out.push({ group: 'Actions', key: a.key, title: a.title, sub: 'Action', link: a.link });
    });
    return out;
  }
  function hits(raw) {
    var qq = raw.trim().toLowerCase(), all = core(qq);
    C.modules().forEach(function (m) { if (m.search && m.id !== 'search') all = all.concat(m.search(qq) || []); });
    var groups = {};
    all.forEach(function (h) { (groups[h.group] = groups[h.group] || []).push(h); });
    return Object.keys(groups).sort(function (a, b) { var ia = ORDER.indexOf(a), ib = ORDER.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); }).map(function (g) { return { name: g, items: groups[g] }; });
  }
  function bar(role) {
    if (role !== 'student') return '';
    var h = '<div class="srch sw-search" data-mod="search" role="search"><label class="vh" for="gsearch">Search notices, tickets, timetable, mess, results and outpass, or run an action. Shortcut: Control K or slash.</label><div class="sw-field"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="gsearch" type="search" autocomplete="off" data-m="search" placeholder="Search or jump to…" value="' + esc(q) + '"><kbd aria-hidden="true">Ctrl K</kbd></div>';
    if (q.trim().length >= 2) {
      var g = hits(q);
      h += '<div class="hits palette" aria-live="polite">' + (g.length ? g.map(function (grp) {
        return '<div><div class="sec-t">' + esc(grp.name) + ' · ' + grp.items.length + '</div>' + grp.items.slice(0, 5).map(function (it) {
          return '<button type="button" class="hit" data-act="searchOpen" data-link="' + esc(it.link) + '" data-search-hit="' + esc(it.key) + '"><span class="t">' + esc(it.title) + '</span><span class="m">' + esc(it.sub) + '</span></button>';
        }).join('') + (grp.items.length > 5 ? '<p class="help">' + (grp.items.length - 5) + ' more. Add a word to narrow it down.</p>' : '') + '</div>';
      }).join('') : (C.emptyState ? C.emptyState('search', 'No results for "' + q.trim() + '"', 'Try a course name, a room or a ticket number.', '<div class="rowflex" role="group" aria-label="Try instead">' + ['wi-fi', 'FRM', 'fees'].map(function (s) { return '<button type="button" class="mchip" data-act="searchTry" data-v="' + s + '">' + s + '</button>'; }).join('') + '</div>') : '<p class="muted" style="margin:0">No results for “' + esc(q.trim()) + '”.</p>')) + '</div>';
    }
    return h + '</div>';
  }
  window.DigiiSearch = { hits: hits };
  /* Esc from the field or any result clears the palette and returns focus to the field; a click outside closes it. */
  document.addEventListener('keydown', function (e) {
    var a = document.activeElement;
    if (e.key !== 'Escape' || !q || !a || !a.closest || !a.closest('.sw-search,[data-mod="search"]')) return;
    e.preventDefault(); q = ''; C.rerender();
    var g = document.getElementById('gsearch'); if (g) g.focus();
  });
  document.addEventListener('click', function (e) {
    if (!q || (e.target.closest && e.target.closest('[data-mod="search"]'))) return;
    q = ''; C.rerender();
  }, true);
  C.register({
    id: 'search',
    hooks: { top: bar },
    actions: {
      searchTry: function (el) { q = el.dataset.v; C.rerender(); var g = document.getElementById('gsearch'); if (g) { g.value = q; g.focus(); } },
      searchOpen: function (el) {
        var link = el.dataset.link; q = '';
        if (link.indexOf('act:') === 0) {
          var a = link.split(':');
          if (a[1] === 'theme') C.setTheme(a[2]);
          else if (a[1] === 'book') { C.go('student', 'outpass'); window.DigiiOutpass.pick(a[2] + ':' + a[3]); C.rerender(); }
          else if (a[1] === 'passes') { C.go('student', 'outpass'); window.DigiiOutpass.show('mine'); C.rerender(); }
          else if (a[1] === 'course') C.go('student', 'tt', 'att');
          else C.raise(a[2]);
        }
        else if (link.indexOf('go:') === 0) { var p = link.split(':'); C.go('student', p[1], p[2]); }
        else C.openTicket(link);
      }
    },
    input: function (el) {
      q = el.value; C.rerender();
      if (q.trim().length >= 2) { var g = hits(q), n = g.reduce(function (a, x) { return a + x.items.length; }, 0); U.announce(n ? n + (n === 1 ? ' result' : ' results') + ' in ' + g.length + (g.length === 1 ? ' group' : ' groups') + ' for ' + q.trim() : 'No results for ' + q.trim()); }
    },
    reset: function () { q = ''; }
  });
})();
