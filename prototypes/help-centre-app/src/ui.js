/* Shared styles and small render helpers for the student portal modules.
   Tokens come from the core page (docs/design/DESIGN.md). Every new control is at least 44px. */
(function () {
  'use strict';
  var css = [
    '.mchip{min-height:44px;border:1px solid var(--line);border-radius:999px;background:var(--fog);padding:0 14px;font-weight:500;font-size:13px}',
    '.mchip[aria-pressed="true"]{background:var(--ink);color:var(--surface);border-color:var(--ink)}',
    '.mchip .n{font-family:var(--mono);font-size:12px;margin-left:4px;opacity:.8}',
    '.mhead{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}',
    '.mhead h3{font-size:16px;font-weight:600}',
    '.ctag{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;border-radius:999px;padding:1px 8px;border:1px solid currentColor}',
    '.ctag.official{color:var(--blue)}.ctag.news{color:var(--ink-2)}.ctag.achievement{color:var(--sage)}.ctag.event{color:var(--clay)}.ctag.urgent{color:var(--accent-ink)}.ctag.warn{color:var(--amber)}.ctag.ok{color:var(--sage)}.ctag.changed{color:var(--clay)}',
    '.post{border:1px solid var(--line);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;background:var(--surface)}',
    '.post .ph{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}',
    '.post .pt{font-weight:600;font-size:14px;line-height:1.35;overflow-wrap:anywhere}',
    '.post .pm{font-size:12px;color:var(--muted)}',
    '.post p{margin:0;overflow-wrap:anywhere}',
    '.mlist{display:flex;flex-direction:column;gap:8px}',
    '.chk{display:flex;gap:10px;align-items:center;min-height:44px}',
    '.chk input{width:20px;height:20px;flex:none}',
    '.srch{display:flex;flex-direction:column;gap:8px}',
    '.srch input{width:100%;min-height:44px;border:1px solid var(--line);border-radius:8px;background:var(--fog);padding:0 12px}',
    '.hits{border:1px solid var(--line);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:10px;background:var(--surface)}',
    '.hit{display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;min-height:44px;border:0;border-top:1px solid var(--line);background:transparent;padding:8px 2px}',
    '.hit:first-of-type{border-top:0}',
    '.hit .t{font-weight:600;overflow-wrap:anywhere}.hit .m{font-size:12px;color:var(--muted)}',
    '.hit .ph{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}',
    '.dt{width:100%;min-width:0;border-collapse:collapse;font-size:13px}',
    '.dt td .btn-t{min-height:44px}',
    '.dt th,.dt td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:top}',
    '.dt th{font-size:12px;color:var(--ink-2);font-weight:600}',
    '.dt td.num,.dt th.num{text-align:right;font-family:var(--mono);font-variant-numeric:tabular-nums}',
    '.dt tfoot td{font-weight:600;border-bottom:0}',
    '.scrollx{position:relative;overflow-x:auto;max-width:100%}',
    '.meter{height:8px;border-radius:4px;background:var(--fog);overflow:hidden}.meter i{display:block;height:100%;background:var(--sage)}.meter.low i{background:var(--amber)}',
    '.day{border:1px solid var(--line);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px}',
    '.day.hol{border-style:dashed;background:var(--fog)}',
    '.day.today{border-color:var(--ink)}',
    '.day .dh{display:flex;gap:8px;align-items:baseline;justify-content:space-between;font-weight:600}',
    '.slot{display:flex;flex-direction:column;gap:2px;padding:6px 8px;border-left:3px solid var(--blue);background:var(--fog);border-radius:0 6px 6px 0}',
    '.slot.cx{border-left-color:var(--gray);text-decoration:line-through;color:var(--muted)}',
    '.slot.chg{border-left-color:var(--clay)}',
    '.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}',
    '.kpi div{border:1px solid var(--line);border-radius:10px;padding:10px}.kpi b{display:block;font-size:18px;font-family:var(--mono)}.kpi span{font-size:12px;color:var(--muted)}',
    '.passcode{font-family:var(--mono);font-size:24px;font-weight:600;letter-spacing:.12em}',
    '.bar{display:flex;align-items:center;gap:8px;font-size:12px}.bar .meter{flex:1}',
    '.sub{display:flex;flex-wrap:wrap;gap:6px}',
    '.tt-p{display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;min-height:44px;padding:8px 10px;border:1px solid var(--line);border-left:4px solid var(--blue);border-radius:0 8px 8px 0;background:var(--fog);color:var(--ink)}',
    '.tt-p:hover{background:var(--surface)}',
    '.tt-p.common{border-left-color:var(--amber)}',
    '.tt-p.chg{border-left-color:var(--clay)}',
    '.tt-p.cx{border-left-color:var(--gray)}.tt-p.cx .tt-t,.tt-p.cx .tt-n{text-decoration:line-through;color:var(--muted)}',
    '.tt-p .tt-n{font-weight:600;overflow-wrap:anywhere}.tt-p .tt-why{color:var(--ink-2)}',
    '.tt-week{display:grid;grid-template-columns:repeat(6,minmax(118px,1fr));gap:8px;min-width:740px}',
    '.tt-col{display:flex;flex-direction:column;gap:6px;border:1px solid var(--line);border-radius:10px;padding:8px}',
    '.tt-modal-bg{position:fixed;inset:0;background:rgba(9,9,11,.45);display:flex;align-items:flex-end;justify-content:center;z-index:50;padding:16px}',
    '@media (min-width:720px){.tt-modal-bg{align-items:center}}',
    '.tt-modal{background:var(--surface);color:var(--ink);border-radius:14px;padding:16px;width:min(520px,100%);max-height:85vh;overflow:auto;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,.25)}',
    '.tt-dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:14px}.tt-dl div{display:contents}.tt-dl dt{color:var(--muted)}.tt-dl dd{margin:0;overflow-wrap:anywhere}',
    '[aria-disabled="true"].mchip{opacity:.55;cursor:not-allowed}',
    '.tt-gridwrap{border:1px solid var(--line);border-radius:10px}',
    '.tt-grid{min-width:880px;width:100%;table-layout:fixed;border-collapse:separate;border-spacing:3px}',
    '.tt-grid th,.tt-grid td{padding:0;border:0;vertical-align:top;font-size:12px}',
    '.tt-grid thead th{font-family:var(--mono);font-weight:600;color:var(--ink-2);padding:6px 2px;text-align:center;background:var(--fog);border-radius:6px}',
    '.tt-grid th.tt-day{width:76px;text-align:left;padding:6px;position:sticky;left:0;z-index:2;background:var(--surface);font-family:var(--font);font-weight:600;color:var(--ink)}',
    '.tt-grid thead th.tt-day{background:var(--fog)}',
    '.tt-grid tr.today th.tt-day{box-shadow:inset 3px 0 0 var(--accent)}',
    '.tt-grid tr.hol td{background:var(--fog);border-radius:6px;padding:8px;color:var(--muted)}',
    '.tt-c{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;min-height:52px;text-align:left;padding:6px 7px;margin-bottom:3px;border:1px solid var(--line);border-left-width:4px;border-radius:6px;color:var(--ink);font-size:12px;line-height:1.25}',
    '.tt-c .tt-n{font-weight:700;font-size:13px;overflow-wrap:anywhere}.tt-c .tt-r{color:var(--ink-2);overflow-wrap:anywhere}',
    '.tt-c.cx .tt-n{text-decoration:line-through;color:var(--muted)}.tt-c.cx{opacity:.8}',
    '.tt-c.chg{outline:2px dashed var(--clay);outline-offset:-3px}',
    '.st-S1{--st:#7cc4e8}.st-S2{--st:#f3cf6e}.st-S3{--st:#bdb53c}.st-S4{--st:#f0a03a}.st-S5{--st:#86aee6}.st-S6{--st:#f0a283}.st-S7{--st:#c3913a}.st-S8{--st:#b39cd6}.st-S9{--st:#b1b1b1}.st-Section{--st:#93cf92}.st-BA{--st:#7fc3c6}.st-common{--st:#efe05a}.st-x{--st:#a1a1aa}',
    '.tt-c[class*="st-"]{background:color-mix(in srgb,var(--st) 32%,var(--surface));border-left-color:color-mix(in srgb,var(--st) 75%,var(--ink))}',
    '@media (max-width:600px){.tt-grid{min-width:640px;border-spacing:2px}.tt-grid th.tt-day{width:54px;padding:4px;font-size:11px}.tt-grid thead th{font-size:10px;padding:4px 1px}.tt-c{padding:4px 5px;min-height:46px;font-size:11px}.tt-c .tt-n{font-size:12px}}',
    '.tt-key{margin:6px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;font-size:13px}',
    '.tt-sw{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px;background:var(--st)}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'portal-css'; st.textContent = css; document.head.appendChild(st);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var live = document.createElement('div'); live.id = 'sr-live'; live.className = 'vh'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); document.body.appendChild(live);
  var liveT = null;
  function personaSelect() {
    var Dd = window.DigiiData, real = Dd.teachingFaculty(), sample = Dd.faculty.filter(function (f) { return f.sample; });
    var opts = real.map(function (f) { return [f.id, f.name]; }).concat(sample.map(function (f) { return [f.id, f.name + ' (Term 3 sample)']; }));
    return '<div><label class="lbl" for="fac-persona">Teaching as (demo)</label><select id="fac-persona" class="inp" data-m="persona" data-k="persona">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === Dd.persona() ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select><p class="help">Timetable, results and feedback show this faculty member&#39;s courses.</p></div>';
  }
  window.DigiiUI = {
    personaSelect: personaSelect,
    announce: function (text) { clearTimeout(liveT); liveT = setTimeout(function () { live.textContent = text; }, 350); },
    esc: esc,
    field: function (id, label, control, help) { return '<div><label class="lbl" for="' + id + '">' + esc(label) + '</label>' + control + (help ? '<p class="help">' + esc(help) + '</p>' : '') + '</div>'; },
    input: function (id, mod, key, val, extra) { return '<input id="' + id + '" class="inp" data-m="' + mod + '" data-k="' + key + '" value="' + esc(val) + '"' + (extra || '') + '>'; },
    textarea: function (id, mod, key, val) { return '<textarea id="' + id + '" class="inp" rows="3" style="padding:8px 12px" data-m="' + mod + '" data-k="' + key + '">' + esc(val) + '</textarea>'; },
    select: function (id, mod, key, opts, val) { return '<select id="' + id + '" class="inp" data-m="' + mod + '" data-k="' + key + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; },
    chips: function (act, opts, cur, label) { return '<div class="sub" role="group" aria-label="' + esc(label) + '">' + opts.map(function (o) { return '<button type="button" class="mchip" data-act="' + act + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + (o[2] != null ? '<span class="n">' + o[2] + '</span>' : '') + '</button>'; }).join('') + '</div>'; },
    /* Segmented tabs for switching views in a section (student redesign): same buttons as chips, on one track. */
    segs: function (act, opts, cur, label) { return '<div class="sw-seg" role="group" aria-label="' + esc(label) + '">' + opts.map(function (o) { return '<button type="button" class="mchip" data-act="' + act + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + (o[2] != null ? '<span class="n">' + o[2] + '</span>' : '') + '</button>'; }).join('') + '</div>'; },
    /* Calendar file (RFC 5545) for events and deadlines; times are local "floating" times, as the portal shows them. */
    ics: function (events) {
      var p2 = function (n) { return ('0' + n).slice(-2); };
      var stamp = function (d) { return d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + 'T' + p2(d.getHours()) + p2(d.getMinutes()) + '00'; };
      var tx = function (s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
      var now = window.DigiiData ? window.DigiiData.now() : new Date(), utc = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), lines =['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Digii student portal prototype//EN', 'CALSCALE:GREGORIAN'];
      events.forEach(function (x, i) {
        var end = new Date(x.start.getTime() + (x.mins || 60) * 60000);
        lines.push('BEGIN:VEVENT', 'UID:' + stamp(x.start) + '-' + i + '-' + tx(x.title).replace(/[^A-Za-z0-9]+/g, '').slice(0, 24) + '@digii-prototype', 'DTSTAMP:' + utc, 'DTSTART:' + stamp(x.start), 'DTEND:' + stamp(end), 'SUMMARY:' + tx(x.title));
        if (x.place) lines.push('LOCATION:' + tx(x.place));
        if (x.note) lines.push('DESCRIPTION:' + tx(x.note));
        lines.push('END:VEVENT');
      });
      lines.push('END:VCALENDAR');
      // Fold lines longer than 75 characters (RFC 5545 section 3.1): CRLF, then one space.
      return lines.map(function (l) { var out = []; while (l.length > 75) { out.push(l.slice(0, 75)); l = ' ' + l.slice(75); } out.push(l); return out.join('\r\n'); }).join('\r\n');
    },
    download: function (name, text, type) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    },
    err: function (msg) { return msg ? '<p class="err" role="alert">' + esc(msg) + '</p>' : ''; },
    pct: function (a, b) { return b ? Math.round(1000 * a / b) / 10 : 0; }
  };
  if (window.DigiiCore) window.DigiiCore.register({ id: 'persona', change: function (el) { window.DigiiData.setPersona(el.value); window.DigiiCore.rerender(); } });
})();
