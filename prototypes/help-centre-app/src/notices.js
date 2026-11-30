/* Sprint 2: notice board on Home (HOME-01, HOME-02) and notification preferences (ADD-06).
   Spam controls (provisional D5): only named publishers post, every post has a category and an audience,
   the same title cannot be posted twice within 7 days, only urgent posts send a notification,
   and students can hide every category except Official. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  var CATS = [['official', 'Official'], ['news', 'News'], ['achievement', 'Achievement'], ['event', 'Event']];
  var PLURAL = { official: 'Official', news: 'News', achievement: 'Achievements', event: 'Events' };
  var ME = 'Dr. Meera Iyer · Programme office';
  var WEEK = 7 * 86400000;

  function catLabel(c) { for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === c) return CATS[i][1]; return c; }
  function ago(days, h) { var d = new Date(Dd.now().getTime() - days * 86400000); if (h != null) d.setHours(h, 0, 0, 0); return d; }
  function seed() {
    var n = Dd.now(), ws = Dd.addDays(Dd.day0(n), 4);
    return [
      { id: 'N1', cat: 'official', title: 'Term 5 end-term exam schedule published', body: 'The end-term schedule for PGDM 2025–27 is in the Results tab and on the board outside the exam cell.', publisher: 'Office of the Dean (Academics)', aud: 'year:2', postedAt: ago(1, 10) },
      { id: 'N2', cat: 'official', title: 'Wi-Fi upgrade in Hostel B on Saturday', body: 'Internet will be off from 10:00 to 13:00 while the access points are replaced.', publisher: 'Hostel office', aud: 'hostel', postedAt: ago(0, 8) },
      { id: 'N3', cat: 'news', title: 'New journals in the Library & Knowledge Centre', body: 'Harvard Business Review and MIT Sloan Management Review are now on the open shelf.', publisher: 'Library & Knowledge Centre', aud: 'all', postedAt: ago(2, 12) },
      { id: 'N4', cat: 'achievement', title: 'Final-year team wins national case competition', body: 'Congratulations to the PGDM 2025–27 team that won first prize at a national strategy case challenge.', publisher: 'Dean of Students Office', aud: 'all', postedAt: ago(3, 16) },
      { id: 'N5', cat: 'event', title: 'Bloomberg terminal workshop', body: 'Hands-on session on equity screening and portfolio analytics. Bring your laptop.', publisher: 'Finitiative (Finance club)', aud: 'all', postedAt: ago(1, 18), event: { date: Dd.dateKey(ws), time: '17:30', place: 'Bloomberg Finance Lab' } },
      { id: 'N6', cat: 'news', title: 'Buddy programme sign-up for PGDM 2026–28', body: 'First-year students can sign up for a second-year buddy until Friday.', publisher: 'Student council', aud: 'year:1', postedAt: ago(2, 9) },
      { id: 'N7', cat: 'news', title: 'XIME Alumni Meet 2026 on 5 December', body: 'Alumni from all batches return to campus on Saturday 5 December. The alumni office will share the programme.', publisher: 'Alumni relations office', aud: 'all', postedAt: ago(4, 11) }
    ];
  }
  var posts, view, draft;
  function blank() { return { cat: 'official', title: '', body: '', aud: 'all', urgent: false, date: '', time: '', place: '', err: '' }; }
  function reset() { posts = seed(); view = { filter: 'all', prefs: false, all: false, muted: {} }; draft = blank(); }
  reset();
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && view.prefs && document.querySelector('#nt-filters.open')) { e.preventDefault(); view.prefs = false; C.rerender(); var b = document.querySelector('[data-act="ntPrefs"]'); if (b) b.focus({ preventScroll: true }); } });

  function matches(aud, sid) {
    var s = Dd.student(sid); if (!s) return false;
    if (aud === 'all') return true;
    if (aud === 'hostel') return !!s.hostel;
    var p = aud.split(':');
    if (p[0] === 'year') return s.year === +p[1];
    if (p[0] === 'course') return Dd.enrolled(sid, p[1]);
    return false;
  }
  function audText(aud) {
    if (aud === 'all') return 'All students';
    if (aud === 'hostel') return 'All hostel residents';
    var p = aud.split(':');
    if (p[0] === 'year') return (Dd.batches[p[1]] ? Dd.batches[p[1]].label : 'Year ' + p[1]) + ' students';
    if (p[0] === 'course') { var c = Dd.course(p.slice(1).join(':')); return (c ? c.label : p[1]) + ' students'; }
    return aud;
  }
  function reach(aud) { return Dd.students.filter(function (s) { return matches(aud, s.id); }).length; }
  function visibleTo(sid) { return posts.filter(function (p) { return matches(p.aud, sid); }).sort(function (a, b) { return b.postedAt - a.postedAt; }); }
  function shownToMe() { return visibleTo(Dd.me).filter(function (p) { return p.cat === 'official' || !view.muted[p.cat]; }); }
  function norm(t) { return String(t).toLowerCase().replace(/\s+/g, ' ').trim(); }

  /* Batch 5: drawn art for events, achievements and news (graphite lines, one rose accent). Never photos of real people. */
  var ART = {
    event: '<rect x="98" y="26" width="128" height="88" rx="8"/><path d="M98 50h128M126 18v16M198 18v16M122 70h16M154 70h16M186 70h16M122 92h16M154 92h16"/><circle class="r" cx="194" cy="92" r="7"/>',
    achievement: '<path d="M138 30h48v22c0 14-11 25-24 25s-24-11-24-25z"/><path d="M138 38h-12c0 12 6 20 15 21M186 38h12c0 12-6 20-15 21M162 77v16M146 102h32M150 93h24v9h-24z"/><path class="r" d="M162 42l3.5 7 7.5 1-5.5 5.5 1.3 7.5-6.8-3.6-6.8 3.6 1.3-7.5-5.5-5.5 7.5-1z"/><path d="M92 36l6 6M232 32l-6 6M98 88l-8 4M226 88l8 4"/>',
    news: '<path d="M162 42c-16-8-34-8-48-2v58c14-6 32-6 48 2 16-8 34-8 48-2V40c-14-6-32-6-48 2zM162 42v58M124 54c8-2 18-2 28 2M124 66c8-2 18-2 28 2M172 56c10-4 20-4 28-2M172 68c10-4 20-4 28-2"/><path class="r" d="M188 40v22l6-5 6 5V38"/>'
  };
  function art(cat) { return ART[cat] ? '<div class="nt-art ' + cat + '" data-art aria-hidden="true"><svg viewBox="0 0 324 130" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + ART[cat] + '</svg></div>' : ''; }
  function postHtml(p) {
    var ev = p.event ? '<p class="pm"><strong>When:</strong> ' + esc(Dd.fmtDay(Dd.fromKey(p.event.date))) + ', ' + esc(p.event.time) + ' · <strong>Where:</strong> ' + esc(p.event.place) + '</p>' : '';
    return '<article class="post" data-cat="' + p.cat + '">' + (p.urgent ? '' : art(p.cat)) + '<div class="ph"><span class="ctag ' + p.cat + '">' + catLabel(p.cat) + '</span>' + (p.urgent ? '<span class="ctag urgent">Urgent</span>' : '') + '<span class="pm">' + esc(p.publisher) + ' · ' + esc(Dd.fmtDateTime(p.postedAt)) + '</span></div><div class="pt">' + esc(p.title) + '</div><p>' + esc(p.body) + '</p>' + ev + '</article>';
  }

  function homeCard() {
    var mine = shownToMe();
    var counts = { all: mine.length }; CATS.forEach(function (c) { counts[c[0]] = mine.filter(function (p) { return p.cat === c[0]; }).length; });
    var list = mine.filter(function (p) { return view.filter === 'all' || p.cat === view.filter; });
    var shown = view.all ? list : list.slice(0, 4);
    var h = '<section class="stack" data-mod="notices" aria-labelledby="nb-h"><div class="mhead"><h3 id="nb-h">Notice board</h3><button type="button" class="btn btn-s" data-act="ntPrefs" aria-expanded="' + view.prefs + '">Choose what you see</button></div>';
    /* Batch 3: on phones the filters open as a bottom sheet; on wider screens they stay inline. */
    h += (view.prefs ? '<div class="nt-fscrim" data-act="ntDone" aria-hidden="true"></div>' : '') + '<div class="nt-filters' + (view.prefs ? ' open' : '') + '" id="nt-filters" role="group" aria-label="Filter notices"><div class="sheet-grab" data-close-act="ntDone" aria-hidden="true"></div>' +
      '<div class="nt-fhead"><h4>Filter notices</h4><button type="button" class="sw-icon" data-act="ntClose" aria-label="Close filters"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>';
    h += U.chips('ntFilter', [['all', 'All', counts.all]].concat(CATS.map(function (c) { return [c[0], PLURAL[c[0]], counts[c[0]]]; })), view.filter, 'Filter the notice board');
    if (view.prefs) {
      h += '<fieldset class="box" style="margin:0"><legend class="lbl" style="padding:0 4px">Show these on Home</legend>' + CATS.map(function (c) {
        var off = c[0] === 'official';
        return '<label class="chk"><input type="checkbox" id="mute-' + c[0] + '" data-m="notices" data-k="show" data-v="' + c[0] + '"' + (off || !view.muted[c[0]] ? ' checked' : '') + (off ? ' disabled' : '') + '> ' + PLURAL[c[0]] + (off ? ' <span class="pm">(always shown: official updates cannot be turned off)</span>' : '') + '</label>';
      }).join('') + '<p class="help">Only urgent posts send you a notification. Everything else waits here.</p></fieldset>';
    }
    h += '<div class="nt-ffoot rowflex"><button type="button" class="btn btn-p" data-act="ntDone">Show ' + list.length + (list.length === 1 ? ' notice' : ' notices') + '</button><button type="button" class="btn btn-s" data-act="ntReset">Reset</button></div></div>';
    h += shown.length ? '<div class="mlist">' + shown.map(postHtml).join('') + '</div>' : '<p class="muted" style="margin:0">Nothing here right now.</p>';
    if (list.length > 4) h += '<button type="button" class="btn btn-t" data-act="ntAll">' + (view.all ? 'Show fewer' : 'Show all ' + list.length) + '</button>';
    return h + '</section>';
  }

  function facultyTab() {
    var d = draft, ev = d.cat === 'event';
    var opts = [['all', 'All students'], ['year:1', Dd.batches[1].label], ['year:2', Dd.batches[2].label], ['hostel', 'All hostel residents']].concat(
      Dd.unitsTaughtBy(Dd.persona()).map(function (c) { return ['course:' + c.id, c.label + ' students']; }));
    var h = '<div class="mhead"><h3>Post a notice</h3></div><p class="help" style="margin:0">You post as ' + esc(ME) + '. Students only see posts meant for them.</p>';
    h += U.err(d.err) + '<div class="stack">';
    h += U.field('nt-cat', 'Category', U.select('nt-cat', 'notices', 'cat', CATS, d.cat));
    h += U.field('nt-title', 'Title', U.input('nt-title', 'notices', 'title', d.title));
    h += U.field('nt-body', 'Message', U.textarea('nt-body', 'notices', 'body', d.body));
    h += U.field('nt-aud', 'Who should see it', U.select('nt-aud', 'notices', 'aud', opts, d.aud), 'Reaches ' + reach(d.aud) + ' of ' + Dd.students.length + ' students in this sample.');
    if (ev) h += U.field('nt-date', 'Event date', U.input('nt-date', 'notices', 'date', d.date, ' type="date"')) + U.field('nt-time', 'Start time', U.input('nt-time', 'notices', 'time', d.time, ' type="time"')) + U.field('nt-place', 'Place', U.input('nt-place', 'notices', 'place', d.place));
    h += '<label class="chk"><input type="checkbox" id="nt-urgent" data-m="notices" data-k="urgent"' + (d.urgent ? ' checked' : '') + '> Urgent: also send a notification</label>';
    h += '<div><button type="button" class="btn btn-p" data-act="ntPublish">Publish notice</button></div></div>';
    var mine = posts.filter(function (p) { return p.publisher === ME; });
    h += '<div class="sec-t" style="margin-top:6px">Your posts</div>' + (mine.length ? '<div class="mlist">' + mine.map(function (p) { return postHtml(p).replace('</article>', '<p class="pm">Audience: ' + esc(audText(p.aud)) + ' · reached ' + reach(p.aud) + '</p></article>'); }).join('') + '</div>' : '<p class="muted" style="margin:0">You have not posted yet.</p>');
    return h;
  }

  function publish() {
    var d = draft, t = d.title.replace(/\s+/g, ' ').trim(), b = d.body.trim(), n = Dd.now();
    if (t.length < 5) { d.err = 'Give the notice a title of at least 5 characters.'; return C.rerender(); }
    if (b.length < 10) { d.err = 'Write a message of at least 10 characters.'; return C.rerender(); }
    if (d.cat === 'event' && (!d.date || !d.time || !d.place.trim())) { d.err = 'An event needs a date, a start time and a place.'; return C.rerender(); }
    var dup = posts.filter(function (p) { return norm(p.title) === norm(t) && n - p.postedAt < WEEK; })[0];
    if (dup) { d.err = 'This was already posted on ' + Dd.fmtDateTime(dup.postedAt) + ' by ' + dup.publisher + '. The same notice can be posted again after 7 days.'; return C.rerender(); }
    var p = { id: 'N' + (posts.length + 1) + '-' + n.getTime(), cat: d.cat, title: t, body: b, publisher: ME, aud: d.aud, urgent: d.urgent, postedAt: n };
    if (d.cat === 'event') p.event = { date: d.date, time: d.time, place: d.place.trim() };
    posts.push(p);
    if (p.urgent && matches(p.aud, Dd.me)) C.notify('student', 'Urgent · ' + t, 'go:home');
    draft = blank();
    C.flash('faculty', 'Posted to ' + audText(p.aud).toLowerCase() + ' (' + reach(p.aud) + ').');
    C.rerender();
  }

  window.DigiiNotices = { muted: function (cat, val) { if (val === undefined) return !!view.muted[cat]; if (cat !== 'official') view.muted[cat] = !!val; if (!val) return; if (view.filter === cat) view.filter = 'all'; }, posts: function () { return posts.slice(); }, visibleTo: visibleTo, matches: matches, audText: audText, add: function (p) { posts.push(p); C.rerender(); } };

  C.register({
    id: 'notices',
    tabs: { faculty: [['notices', 'Notices', 50]] },
    render: function (role) { return role === 'faculty' ? facultyTab() : ''; },
    hooks: { homeTop: homeCard },
    actions: {
      ntPrefs: function () { view.prefs = !view.prefs; C.rerender(); if (view.prefs && window.matchMedia && window.matchMedia('(max-width:719px)').matches) { var b = document.querySelector('#nt-filters [data-act="ntFilter"]'); if (b) b.focus({ preventScroll: true }); } },
      ntDone: function () { view.prefs = false; C.rerender(); var b = document.querySelector('[data-act="ntPrefs"]'); if (b) b.focus({ preventScroll: true }); },
      ntClose: function () { view.prefs = false; C.rerender(); var b = document.querySelector('[data-act="ntPrefs"]'); if (b) b.focus({ preventScroll: true }); },
      ntReset: function () { view.filter = 'all'; view.muted = {}; view.all = false; C.rerender(); },
      ntFilter: function (el) { view.filter = el.dataset.v; view.all = false; C.rerender(); },
      ntAll: function () { view.all = !view.all; C.rerender(); },
      ntPublish: publish
    },
    input: function (el) { if (el.type === 'checkbox') return; draft[el.dataset.k] = el.value; },
    change: function (el) {
      if (el.dataset.k === 'show') { view.muted[el.dataset.v] = !el.checked; if (view.filter === el.dataset.v && !el.checked) view.filter = 'all'; return C.rerender(); }
      draft[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; draft.err = '';
      if (el.dataset.k === 'cat' || el.dataset.k === 'aud') C.rerender();
    },
    search: function (q) {
      return visibleTo(Dd.me).filter(function (p) { return (p.title + ' ' + p.body + ' ' + p.publisher).toLowerCase().indexOf(q) !== -1; })
        .map(function (p) { return { group: 'Notices', key: p.id, title: p.title, sub: catLabel(p.cat) + ' · ' + p.publisher, link: 'go:home' }; });
    },
    reset: reset
  });
})();
