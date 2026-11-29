/* Sprint 2: one search bar across the student portal (SRCH-01).
   Every module may add search(q) -> [{group, key, title, sub, link}]; link is a ticket id or "go:<tab>:<sub>".
   Results are grouped with counts, so a student can see where a match lives before opening it. */
(function () {
  'use strict';
  var C = window.DigiiCore, U = window.DigiiUI, esc = U.esc;
  var q = '';
  var ORDER = ['Notices', 'Timetable', 'Results', 'Mess', 'Outpass', 'Maintenance tickets', 'Placements'];

  function core(qq) {
    var out = C.tickets().filter(function (t) { return C.visibleToStudent(t) && (t.id + ' ' + t.title + ' ' + t.desc + ' ' + t.loc).toLowerCase().indexOf(qq) !== -1; })
      .map(function (t) { return { group: 'Maintenance tickets', key: t.id, title: t.title, sub: t.id + ' · ' + C.label(t, 'student'), link: t.id }; });
    C.placementUpdates().forEach(function (u) {
      if ((String(u.company || '') + ' ' + String(u.message || '')).toLowerCase().indexOf(qq) !== -1)
        out.push({ group: 'Placements', key: 'P-' + (u._id || u.postedAt), title: u.company || 'Placement office', sub: String(u.message || '').slice(0, 80), link: 'go:place' });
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
    var h = '<div class="srch" data-mod="search" role="search"><label class="vh" for="gsearch">Search notices, tickets, timetable, mess, results and outpass</label><input id="gsearch" type="search" autocomplete="off" data-m="search" placeholder="Search the portal" value="' + esc(q) + '">';
    if (q.trim().length >= 2) {
      var g = hits(q);
      h += '<div class="hits" aria-live="polite">' + (g.length ? g.map(function (grp) {
        return '<div><div class="sec-t">' + esc(grp.name) + ' · ' + grp.items.length + '</div>' + grp.items.slice(0, 5).map(function (it) {
          return '<button type="button" class="hit" data-act="searchOpen" data-link="' + esc(it.link) + '" data-search-hit="' + esc(it.key) + '"><span class="t">' + esc(it.title) + '</span><span class="m">' + esc(it.sub) + '</span></button>';
        }).join('') + (grp.items.length > 5 ? '<p class="help">' + (grp.items.length - 5) + ' more. Add a word to narrow it down.</p>' : '') + '</div>';
      }).join('') : '<p class="muted" style="margin:0">No results for “' + esc(q.trim()) + '”. Try a course name, a room or a ticket number.</p>') + '</div>';
    }
    return h + '</div>';
  }
  window.DigiiSearch = { hits: hits };
  C.register({
    id: 'search',
    hooks: { top: bar },
    actions: {
      searchOpen: function (el) {
        var link = el.dataset.link; q = '';
        if (link.indexOf('go:') === 0) { var p = link.split(':'); C.go('student', p[1], p[2]); }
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
