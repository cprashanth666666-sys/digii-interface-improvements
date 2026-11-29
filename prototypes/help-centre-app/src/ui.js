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
    '.scrollx{overflow-x:auto;max-width:100%}',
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
    '.sub{display:flex;flex-wrap:wrap;gap:6px}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'portal-css'; st.textContent = css; document.head.appendChild(st);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var live = document.createElement('div'); live.id = 'sr-live'; live.className = 'vh'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); document.body.appendChild(live);
  var liveT = null;
  window.DigiiUI = {
    announce: function (text) { clearTimeout(liveT); liveT = setTimeout(function () { live.textContent = text; }, 350); },
    esc: esc,
    field: function (id, label, control, help) { return '<div><label class="lbl" for="' + id + '">' + esc(label) + '</label>' + control + (help ? '<p class="help">' + esc(help) + '</p>' : '') + '</div>'; },
    input: function (id, mod, key, val, extra) { return '<input id="' + id + '" class="inp" data-m="' + mod + '" data-k="' + key + '" value="' + esc(val) + '"' + (extra || '') + '>'; },
    textarea: function (id, mod, key, val) { return '<textarea id="' + id + '" class="inp" rows="3" style="padding:8px 12px" data-m="' + mod + '" data-k="' + key + '">' + esc(val) + '</textarea>'; },
    select: function (id, mod, key, opts, val) { return '<select id="' + id + '" class="inp" data-m="' + mod + '" data-k="' + key + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; },
    chips: function (act, opts, cur, label) { return '<div class="sub" role="group" aria-label="' + esc(label) + '">' + opts.map(function (o) { return '<button type="button" class="mchip" data-act="' + act + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + (o[2] != null ? '<span class="n">' + o[2] + '</span>' : '') + '</button>'; }).join('') + '</div>'; },
    err: function (msg) { return msg ? '<p class="err" role="alert">' + esc(msg) + '</p>' : ''; },
    pct: function (a, b) { return b ? Math.round(1000 * a / b) / 10 : 0; }
  };
})();
