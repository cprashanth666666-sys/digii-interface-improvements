/* Student redesign batch 2: Fees and receipts. Shows what is due, what is paid and the receipts,
   so the "Coming up" fee item no longer sends students out of the portal to find out.
   Payment itself stays on the college fee portal. Every amount and date here is SAMPLE data. */
(function () {
  'use strict';
  var C = window.DigiiCore, Dd = window.DigiiData, U = window.DigiiUI, esc = U.esc;
  function rupees(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
  function dueDate() { var d = Dd.addDays(Dd.day0(Dd.now()), 10); d.setHours(17, 0, 0, 0); return d; } // matches the Coming up item
  function items() {
    return [
      { id: 'FEE-1', title: 'Tuition, Terms 4 to 6', amount: 340000, paid: new Date(2026, 6, 13, 11, 20), ref: 'XR-26-0713-0142' },
      { id: 'FEE-2', title: 'Hostel and mess, instalment 1', amount: 62500, paid: new Date(2026, 6, 13, 11, 24), ref: 'XR-26-0713-0143' },
      { id: 'FEE-3', title: 'Hostel and mess, instalment 2', amount: 62500, due: dueDate() }
    ];
  }
  function daysTo(d) { return Math.round((Dd.day0(d) - Dd.day0(Dd.now())) / 86400000); }
  function receipt(x) {
    var s = Dd.student(Dd.me);
    return ['SAMPLE RECEIPT - NOT VALID FOR ANY PAYMENT OR CLAIM', 'Digii student portal prototype. Not an official XIME or Digii document.', '',
      'Receipt no.:  ' + x.ref, 'Student:      ' + s.name + ' (' + s.roll + ')', 'Programme:    PGDM 2025-27', 'For:          ' + x.title,
      'Amount:       Rs ' + Number(x.amount).toLocaleString('en-IN'), 'Paid on:      ' + Dd.fmtDateTime(x.paid), 'Received by:  Accounts office (sample)'].join('\r\n');
  }
  function render() {
    var list = items(), paid = list.filter(function (x) { return x.paid; }), due = list.filter(function (x) { return !x.paid; });
    var total = list.reduce(function (a, x) { return a + x.amount; }, 0), got = paid.reduce(function (a, x) { return a + x.amount; }, 0), pct = Math.round(100 * got / total);
    var next = due.sort(function (a, b) { return a.due - b.due; })[0], grow = C.vzGrow('fees');
    var h = '<div class="mhead"><h2 class="sw-h2">Fees and receipts</h2></div><div class="fe-cols"><div class="fe-side">';
    if (next) {
      var n = daysTo(next.due);
      h += '<section class="fe-due" aria-labelledby="fe-due-h"><h3 id="fe-due-h">' + (n < 0 ? 'Overdue by ' + (-n) + (n === -1 ? ' day' : ' days') : n === 0 ? 'Due today' : 'Due in ' + n + (n === 1 ? ' day' : ' days')) + '</h3><p class="fe-amt mono">' + rupees(next.amount) + '</p>' +
        '<p>' + esc(next.title) + ' · due ' + esc(Dd.fmtDateTime(next.due)) + '</p><p class="s">Pay at the accounts office or on the fee portal. Your receipt appears here once the accounts office records the payment.</p></section>';
    } else h += '<section class="fe-due paid" aria-labelledby="fe-due-h"><h3 id="fe-due-h">Nothing due</h3><p>All instalments for this year are paid.</p></section>';
    h += '<section class="vz" aria-labelledby="fe-yr"><h3 id="fe-yr">This year · ' + rupees(got) + ' of ' + rupees(total) + ' paid</h3><ul class="vz-legend" aria-label="Key"><li><i style="--c:var(--viz-teal)"></i>Paid</li><li><i style="--c:var(--viz-amber)"></i>Still due</li></ul>' +
      '<span class="vz-track fe-bar" aria-hidden="true"><span class="vz-fill' + grow + '" data-grow><span class="vz-seg" style="width:' + (100 * got / total) + '%;--c:var(--viz-teal)"></span><span class="vz-seg" style="width:' + (100 * (total - got) / total) + '%;--c:var(--viz-amber)"></span></span></span>' +
      '<p class="vz-sub">' + pct + '% paid. Sample amounts.</p></section></div>';
    h += '<section class="fe-list" aria-labelledby="fe-ins"><h3 id="fe-ins">Instalments</h3><ul>' + list.map(function (x, i) {
      return '<li data-instalment="' + x.id + '"><div><p class="fe-t">' + esc(x.title) + '</p><p class="fe-m"><span class="mono">' + rupees(x.amount) + '</span> ' +
        (x.paid ? '<span class="pill sage inline"><i aria-hidden="true"></i>Paid ' + esc(Dd.fmtDay(x.paid)) + '</span>' : '<span class="pill amber inline"><i aria-hidden="true"></i>Due ' + esc(Dd.fmtDateTime(x.due)) + '</span>') + '</p></div>' +
        (x.paid ? '<button type="button" class="btn btn-s" data-act="feeReceipt" data-i="' + i + '">Receipt</button>' : '') + '</li>';
    }).join('') + '</ul><p class="vz-sub">Sample amounts and dates. Payments stay on the college fee portal; this page only shows their status. Receipts download as sample text files.</p></section></div>';
    return h;
  }
  window.DigiiFees = { items: items };
  C.register({
    id: 'fees',
    tabs: { student: [['fees', 'Fees', 70]] },
    render: render,
    actions: { feeReceipt: function (el) { var x = items()[+el.dataset.i]; if (x && x.paid) U.download('receipt-' + x.ref + '-SAMPLE.txt', receipt(x), 'text/plain'); } },
    search: function (q) { return 'fees receipt instalment payment'.indexOf(q) !== -1 && q.length >= 3 ? [{ group: 'Fees', key: 'FEE', title: 'Fees and receipts', sub: 'Instalments, due amounts and receipts', link: 'go:fees' }] : []; }
  });
})();
