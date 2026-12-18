/* فلوسي — الشاشات. كل رقم بيتحسب من السجلات (app-data.js)، ومفيش أرقام افتراضية. */
'use strict';

const ui = { route: 'home', month: ymNow(), solFilter: 'all', importData: null };

/* التنقل: زوّد بند جديد هنا وبس — الشريط السفلي بيتظبط لوحده */
const NAV = [
  { r: 'home', ico: '🏠', key: 'nav_home' },
  { r: 'month', ico: '📅', key: 'nav_month' },
  { r: 'bills', ico: '🧾', key: 'nav_bills' },
  { r: 'jam', ico: '🤝', key: 'nav_jam' },
  { r: 'sol', ico: '💡', key: 'nav_sol' },
  { r: 'more', ico: '⋯', key: 'nav_more' }
];
const SUB_ROUTES = ['report', 'cats', 'backup'];

function navOn(route) {
  return SUB_ROUTES.indexOf(route) >= 0 ? 'more' : route;
}
function renderNav() {
  const nav = document.getElementById('bottomnav');
  const on = navOn(ui.route);
  nav.innerHTML = NAV.map(function (n) {
    return '<button type="button" data-nav="' + n.r + '" class="' + (on === n.r ? 'on' : '') + '">' +
      '<span class="ico">' + n.ico + '</span><span class="lbl">' + esc(T(n.key)) + '</span></button>';
  }).join('');
}
function render() {
  const views = {
    home: viewHome, month: viewMonth, bills: viewBills, jam: viewJam,
    sol: viewSol, more: viewMore, report: viewReport, cats: viewCats, backup: viewBackup
  };
  const main = document.getElementById('main');
  main.innerHTML = (views[ui.route] || viewHome)();
  renderNav();
  window.scrollTo(0, 0);
}

/* ---------- قطع مشتركة ---------- */
function monthNavBar() {
  return '<div class="month-nav">' +
    '<button type="button" data-act="month-next" aria-label="' + S.next_month + '">‹</button>' +
    '<div class="mn-lbl">' + esc(monthName(ui.month)) + '</div>' +
    '<button type="button" data-act="month-prev" aria-label="' + S.prev_month + '">›</button>' +
    '</div>';
}
function kpis(inC, outC, leftC) {
  return '<div class="kpis">' +
    '<div class="kpi in"><small>' + S.money_in + '</small><span class="big">' + fmtMoney(inC) + '</span></div>' +
    '<div class="kpi out"><small>' + S.money_out + '</small><span class="big">' + fmtMoney(outC) + '</span></div>' +
    '<div class="kpi"><small>' + S.left + '</small><span class="big">' + fmtMoney(leftC) + '</span></div>' +
    '</div>';
}
function txItem(t) {
  const isIn = t.type === 'income';
  const sub = dateLabel(t.date) + (t.note ? ' · ' + esc(t.note) : '');
  return '<div class="list-item tap" data-act="tx-open" data-id="' + t.id + '">' +
    '<div class="li-main"><div class="li-title">' + esc(catName(t.cat_id)) + '</div>' +
    '<div class="li-sub">' + sub + '</div></div>' +
    '<div class="li-side"><span class="amt ' + (isIn ? 'in' : 'out') + '">' + (isIn ? '+' : '−') + ' ' + fmtMoney(t.amt) + '</span>' +
    '<span class="badge ' + (isIn ? 'ok' : 'mut') + '">' + (isIn ? S.income : S.expense) + '</span></div></div>';
}
function emptyBox(emo, text, act, label) {
  return '<div class="empty"><span class="emo">' + emo + '</span>' + esc(text) +
    (act ? '<div style="margin-top:12px"><button class="btn small" data-act="' + act + '">' + esc(label) + '</button></div>' : '') +
    '</div>';
}
function stateBadge(st) {
  if (st === 'paid') return '<span class="badge ok">' + S.paid + '</span>';
  if (st === 'overdue') return '<span class="badge bad">' + S.overdue + '</span>';
  if (st === 'soon') return '<span class="badge warn">' + S.due_soon + '</span>';
  return '<span class="badge mut">' + S.unpaid + '</span>';
}

/* ---------- الرئيسية ---------- */
function viewHome() {
  const ym = ymNow();
  const tot = monthTotals(ym);
  const bs = billsSummary(ym);
  const sc = solCounts();
  const recent = state.tx.slice().sort(function (a, b) {
    return (b.date + (b.created_at || '')).localeCompare(a.date + (a.created_at || ''));
  }).slice(0, 6);
  const jam = state.jam[0];
  let out = '';

  out += '<div class="quick-add">' +
    '<button class="btn expense" type="button" data-act="add-expense">＋ ' + S.add_expense + '<span class="qa-sub">' + S.add_expense_sub + '</span></button>' +
    '<button class="btn income" type="button" data-act="add-income">＋ ' + S.add_income + '<span class="qa-sub">' + S.add_income_sub + '</span></button>' +
    '</div>';

  out += '<div class="note sm" style="margin:0 2px 8px">' + S.this_month + ': <b>' + esc(monthName(ym)) + '</b></div>';
  out += kpis(tot.in, tot.out, tot.left);

  out += '<div class="card tap" data-act="go" data-route="bills"><h2>' + S.due_now +
    (bs.overdueN ? '<span class="badge bad">' + S.overdue + ' ' + fmtMoney(bs.overdueSum) + '</span>' : '') + '</h2>' +
    (bs.openN
      ? '<div class="note">' + bs.openN + ' ' + S.bills_short + ' — إجمالي <b>' + fmtMoneyCur(bs.dueSum) + '</b>' +
        (bs.overdueN ? ' (منها ' + bs.overdueN + ' متأخر)' : '') + '</div>'
      : '<div class="note">' + S.nothing_due + '</div>') +
    '</div>';

  out += '<div class="card tap" data-act="go" data-route="jam"><h2>' + S.jam_title + '</h2>' +
    (jam
      ? '<div class="note">' + esc(jam.name) + ' · ' + fmtMoneyCur(jam.amt) + ' ' + S.jam_per_member + '</div>' +
        '<div class="note sm">' + S.jam_paid + ': <b>' + fmtMoney(jamStatus(jam).paid) + '</b> · ' + S.jam_remaining + ': <b>' + fmtMoney(jamStatus(jam).remaining) + '</b></div>'
      : '<div class="note">' + S.jam_none + '</div>') +
    '</div>';

  out += '<div class="card"><h2>' + S.recent +
    (state.tx.length ? '<button class="h-act" type="button" data-act="go" data-route="month">' + S.see_all + '</button>' : '') + '</h2>' +
    (recent.length ? recent.map(txItem).join('') : emptyBox('📝', S.no_tx, 'add-expense', '＋ ' + S.add_expense)) +
    '</div>';

  out += '<div class="card tap" data-act="go" data-route="sol"><h2>' + S.solutions_title + '</h2>' +
    '<div class="note">' + S.sol_st_idea + ': ' + sc.idea + ' · ' + S.sol_st_working + ': ' + sc.working + ' · ' + S.sol_st_done + ': ' + sc.done + '</div></div>';

  return out;
}

/* ---------- ملخص الشهر ---------- */
function viewMonth() {
  const ym = ui.month;
  const tot = monthTotals(ym);
  const cats = catTotals(ym, 'expense');
  const big = cats.length ? cats[0] : null;
  const rows = txOfMonth(ym);
  let out = monthNavBar();
  out += kpis(tot.in, tot.out, tot.left);
  out += '<div class="card"><h2>' + S.biggest_cat + '</h2>' +
    (big
      ? '<div class="note">' + esc(big.name) + ' — <b>' + fmtMoneyCur(big.total) + '</b> (' +
        fmtPct(tot.out ? (big.total / tot.out) * 100 : 0) + ' ' + S.pct_of_out + ')</div>'
      : '<div class="note">' + S.no_month_tx + '</div>') +
    '</div>';

  if (cats.length) {
    const max = cats[0].total || 1;
    out += '<div class="card"><h2>' + S.by_cat + '</h2><div class="bars">' +
      cats.map(function (c) {
        return '<div class="bar-row"><div class="bar-top"><span class="bn">' + esc(c.name) + '</span>' +
          '<span class="bv">' + fmtMoney(c.total) + ' · ' + fmtPct(tot.out ? (c.total / tot.out) * 100 : 0) + '</span></div>' +
          '<div class="bar"><i style="width:' + Math.max(2, Math.round((c.total / max) * 100)) + '%"></i></div></div>';
      }).join('') + '</div></div>';
  }

  out += '<div class="card"><h2>' + S.tx_count + ': ' + tot.count +
    '<button class="h-act" type="button" data-act="go" data-route="report">' + S.month_report + '</button></h2>';
  if (!rows.length) {
    out += emptyBox('🗓️', S.no_month_tx, 'add-expense', '＋ ' + S.add_expense);
  } else {
    let lastDay = '';
    rows.forEach(function (t) {
      if (t.date !== lastDay) { out += '<div class="day-h">' + esc(dateLabel(t.date)) + '</div>'; lastDay = t.date; }
      out += txItem(t);
    });
  }
  out += '</div>';
  return out;
}

/* ---------- الفواتير ---------- */
function viewBills() {
  const ym = ui.month;
  const s = billsSummary(ym);
  let out = monthNavBar();
  out += '<div class="stat-strip">' +
    '<div class="st"><small>' + S.bills_due_total + '</small><b>' + fmtMoney(s.dueSum) + '</b></div>' +
    '<div class="st"><small>' + S.bills_overdue_total + '</small><b style="color:#dc2626">' + fmtMoney(s.overdueSum) + '</b></div>' +
    '<div class="st"><small>' + S.bills_paid_total + '</small><b style="color:#059669">' + fmtMoney(s.paidSum) + '</b></div>' +
    '</div>';

  out += '<div class="card"><h2>' + S.bills_title +
    '<button class="h-act" type="button" data-act="add-bill">＋ ' + S.new_bill + '</button></h2>';
  if (!s.rows.length) {
    out += emptyBox('🧾', S.no_bills, 'add-bill', '＋ ' + S.new_bill);
  } else {
    s.rows.forEach(function (r) {
      const b = r.bill;
      out += '<div class="list-item">' +
        '<div class="li-main tap" data-act="bill-open" data-id="' + b.id + '">' +
        '<div class="li-title">' + esc(b.name) + ' ' + stateBadge(r.state) + '</div>' +
        '<div class="li-sub">' + S.due_date + ': ' + esc(dateLabel(r.due)) +
        ' · ' + S.day_label + ' ' + b.due_day + (b.recurring === false ? ' · مرة واحدة' : '') +
        (b.note ? ' · ' + esc(b.note) : '') + '</div></div>' +
        '<div class="li-side"><span class="amt out">' + fmtMoney(b.amt) + '</span>' +
        '<button class="btn small ' + (r.state === 'paid' ? 'sec' : 'ok') + '" type="button" data-act="bill-paid" data-id="' + b.id + '">' +
        (r.state === 'paid' ? S.undo_paid : S.mark_paid) + '</button></div></div>';
    });
  }
  out += '</div>';
  return out;
}

/* ---------- الجمعية ---------- */
function viewJam() {
  let out = '<div class="card"><h2>' + S.jam_title +
    '<button class="h-act" type="button" data-act="add-jam">＋ ' + S.jam_new + '</button></h2>' +
    '<div class="note sm">' + S.sol_note_hint.replace(S.sol_note_hint, 'الجمعية سجل لفلوسك مع الناس — الأرقام كلها من اللي إنت مسجّله.') + '</div></div>';
  if (!state.jam.length) {
    out += '<div class="card">' + emptyBox('🤝', S.jam_no_jam, 'add-jam', '＋ ' + S.jam_new) + '</div>';
    return out;
  }
  state.jam.forEach(function (j) {
    const st = jamStatus(j);
    const rounds = jamRounds(j);
    let turnLine;
    if (st.monthsToTurn === 0) turnLine = '<span class="badge info">' + S.jam_turn_now + '</span>';
    else if (st.monthsToTurn > 0) turnLine = T('jam_turn_in', { n: st.monthsToTurn }) + ' — ' + esc(monthName(st.myTurnYm));
    else turnLine = T('jam_turn_passed', { m: monthName(st.myTurnYm) });
    out += '<div class="card">' +
      '<h2><span class="tap" data-act="jam-open" data-id="' + j.id + '">' + esc(j.name) + ' ✎</span></h2>' +
      '<div class="rows">' +
      '<div class="kv"><span class="k">' + S.jam_monthly + '</span><span class="v">' + fmtMoney(j.amt) + '</span></div>' +
      '<div class="kv"><span class="k">' + S.jam_members + '</span><span class="v">' + st.members + '</span></div>' +
      '<div class="kv"><span class="k">' + S.jam_total + '</span><span class="v">' + fmtMoney(st.total) + '</span></div>' +
      '<div class="kv"><span class="k">' + S.jam_paid + ' (' + st.paidN + ' ' + S.jam_rounds + ')</span><span class="v">' + fmtMoney(st.paid) + '</span></div>' +
      '<div class="kv"><span class="k">' + S.jam_remaining + '</span><span class="v">' + fmtMoney(st.remaining) + '</span></div>' +
      '<div class="kv"><span class="k">' + S.jam_my_turn_month + '</span><span class="v txt">' + turnLine + '</span></div>' +
      '</div>' +
      '<div class="note sm" style="margin-top:10px">' + S.jam_rounds + ' — اضغط على الدور اللي اتدفع</div>' +
      '<div class="rounds">' + rounds.map(function (r) {
        return '<button type="button" class="round ' + (r.paid ? 'paid' : '') + ' ' + (r.mine ? 'mine' : '') +
          '" data-act="round-toggle" data-id="' + j.id + '" data-n="' + r.n + '">' +
          '<span class="rn">' + r.n + '</span><span>' + esc(monthName(r.ym)) + '</span>' +
          '<span>' + (r.paid ? '✓ ' + S.paid : S.unpaid) + '</span></button>';
      }).join('') + '</div>' +
      '</div>';
  });
  return out;
}

/* ---------- الحلول ---------- */
function viewSol() {
  const counts = solCounts();
  const chips = [
    { v: 'all', label: S.all, n: counts.all },
    { v: 'idea', label: S.sol_st_idea, n: counts.idea },
    { v: 'working', label: S.sol_st_working, n: counts.working },
    { v: 'done', label: S.sol_st_done, n: counts.done }
  ];
  let out = '<div class="card"><h2>' + S.sol_title +
    '<button class="h-act" type="button" data-act="add-sol">＋ ' + S.sol_new + '</button></h2>' +
    '<div class="note sm">' + S.sol_note_hint + '</div></div>';
  out += '<div class="chips">' + chips.map(function (c) {
    return '<button type="button" class="chip ' + (ui.solFilter === c.v ? 'on' : '') + '" data-act="sol-filter" data-v="' + c.v + '">' +
      c.label + ' (' + c.n + ')</button>';
  }).join('') + '</div>';
  const rows = solFiltered(ui.solFilter);
  if (!rows.length) {
    out += '<div class="card">' + emptyBox('💡', S.sol_no, 'add-sol', '＋ ' + S.sol_new) + '</div>';
    return out;
  }
  rows.forEach(function (s) {
    const badge = s.status === 'done' ? 'ok' : s.status === 'working' ? 'info' : 'warn';
    const label = s.status === 'done' ? S.sol_st_done : s.status === 'working' ? S.sol_st_working : S.sol_st_idea;
    out += '<div class="card tap" data-act="sol-open" data-id="' + s.id + '">' +
      '<div class="li-title">' + esc(s.title) + ' <span class="badge ' + badge + '">' + label + '</span></div>' +
      (s.details ? '<div class="sol-detail">' + esc(s.details) + '</div>' : '') +
      (s.amt != null ? '<div class="note sm" style="margin-top:6px">' + S.sol_amount_badge + ': <b>' + fmtMoneyCur(s.amt) + '</b></div>' : '') +
      '<div class="note sm" style="margin-top:6px">' + esc(dateLabel(String(s.updated_at || s.created_at || '').slice(0, 10))) + '</div>' +
      '</div>';
  });
  return out;
}

/* ---------- المزيد ---------- */
function viewMore() {
  const themeName = document.documentElement.dataset.theme === 'dark' ? S.theme_dark : S.theme_light;
  return '<div class="card">' +
    '<button class="linkrow" type="button" data-act="go" data-route="report"><span>📊 ' + S.report + '</span><span class="ar">‹</span></button>' +
    '<button class="linkrow" type="button" data-act="go" data-route="cats"><span>🏷️ ' + S.categories + '</span><span class="ar">‹</span></button>' +
    '<button class="linkrow" type="button" data-act="go" data-route="backup"><span>💾 ' + S.backup + '</span><span class="ar">‹</span></button>' +
    '<button class="linkrow" type="button" data-act="theme"><span>◐ ' + S.theme + '</span><span class="ar">' + themeName + '</span></button>' +
    '<button class="linkrow" type="button" data-act="about"><span>ℹ️ ' + S.about + '</span><span class="ar">‹</span></button>' +
    '</div>' +
    '<div class="card"><div class="note">' + S.data_on_device + '</div>' +
    '<div class="note sm" style="margin-top:8px">' + S.version + ' 0.1.0</div></div>';
}

/* ---------- التقرير ---------- */
function viewReport() {
  const ym = ui.month;
  const tot = monthTotals(ym);
  const cats = catTotals(ym, 'expense');
  const btx = biggestTx(ym);
  const days = daysInMonth(ym);
  const avg = Math.round(tot.out / days);
  const bs = billsSummary(ym);
  const sc = solCounts();
  const dim = daysInMonth(ym);
  let out = monthNavBar();
  out += '<div class="card"><h2>' + T('report_for', { m: monthName(ym) }) + '</h2>' +
    '<div class="rows">' +
    '<div class="kv"><span class="k">' + S.money_in + '</span><span class="v">' + fmtMoney(tot.in) + '</span></div>' +
    '<div class="kv"><span class="k">' + S.money_out + '</span><span class="v">' + fmtMoney(tot.out) + '</span></div>' +
    '<div class="kv"><span class="k">' + S.left + '</span><span class="v">' + fmtMoney(tot.left) + '</span></div>' +
    '<div class="kv"><span class="k">' + S.tx_count + '</span><span class="v">' + tot.count + '</span></div>' +
    '<div class="kv"><span class="k">' + S.avg_per_day + '</span><span class="v">' + fmtMoney(avg) + '</span></div>' +
    '<div class="kv"><span class="k">' + S.biggest_tx + '</span><span class="v txt">' +
      (btx ? esc(catName(btx.cat_id)) + ' — ' + fmtMoneyCur(btx.amt) + ' (' + esc(dateLabel(btx.date)) + ')' : S.none) + '</span></div>' +
    '</div></div>';

  out += '<div class="card"><h2>' + S.by_cat + '</h2>';
  if (!cats.length) out += '<div class="note">' + S.no_month_tx + '</div>';
  else {
    out += '<div class="tbl"><table><thead><tr><th>' + S.category + '</th><th class="n">' + S.amount + '</th><th class="n">%</th></tr></thead><tbody>' +
      cats.map(function (c) {
        return '<tr><td>' + esc(c.name) + '</td><td class="n">' + fmtMoney(c.total) + '</td>' +
          '<td class="n">' + fmtPct(tot.out ? (c.total / tot.out) * 100 : 0) + '</td></tr>';
      }).join('') +
      '<tr><td><b>' + S.money_out + '</b></td><td class="n"><b>' + fmtMoney(tot.out) + '</b></td><td class="n"><b>100%</b></td></tr>' +
      '</tbody></table></div>';
  }
  out += '</div>';

  out += '<div class="card"><h2>' + S.bills_state + '</h2>' +
    '<div class="rows">' +
    '<div class="kv"><span class="k">' + S.bills_due_total + '</span><span class="v">' + fmtMoney(bs.dueSum) + '</span></div>' +
    '<div class="kv"><span class="k">' + S.bills_overdue_total + '</span><span class="v">' + fmtMoney(bs.overdueSum) + '</span></div>' +
    '<div class="kv"><span class="k">' + S.paid + ' (' + bs.paidN + ')</span><span class="v">' + fmtMoney(bs.paidSum) + '</span></div>' +
    '</div></div>';

  out += '<div class="card"><h2>' + S.sol_state + '</h2>' +
    '<div class="note">' + S.sol_st_idea + ': ' + sc.idea + ' · ' + S.sol_st_working + ': ' + sc.working + ' · ' + S.sol_st_done + ': ' + sc.done + '</div>' +
    '<div class="note sm">' + S.sol_amount_hint + '</div></div>';

  out += '<div class="card"><h2>' + S.backup_title + '</h2>' +
    '<div class="row-actions" style="display:flex;gap:8px;flex-wrap:wrap">' +
    '<button class="btn small sec" type="button" data-act="export-csv">' + S.export_csv + '</button>' +
    '<button class="btn small sec" type="button" data-act="export-json">' + S.export_json + '</button>' +
    '</div></div>';
  return out;
}

/* ---------- الفئات ---------- */
function viewCats() {
  let out = '<div class="card"><h2>' + S.categories + '</h2>' +
    '<div class="note sm">' + S.cat_kind + ' — ' + S.expense + ' / ' + S.income + '</div></div>';
  ['expense', 'income'].forEach(function (kind) {
    out += '<div class="card"><h2>' + (kind === 'expense' ? S.expense : S.income) +
      '<button class="h-act" type="button" data-act="add-cat" data-kind="' + kind + '">＋ ' + S.new_cat + '</button></h2>';
    const list = catsOf(kind);
    if (!list.length) out += '<div class="note">' + S.no_data + '</div>';
    else {
      out += '<div class="rows">' + list.map(function (c) {
        const n = catUsage(c.id);
        return '<div class="kv tap" data-act="cat-open" data-id="' + c.id + '">' +
          '<span class="k">' + esc(c.name) + (c.builtin ? ' · ' + S.cat_builtin : '') + '</span>' +
          '<span class="v txt">' + (n ? T('cat_used', { n: n }) : '') + ' ✎</span></div>';
      }).join('') + '</div>';
    }
    out += '</div>';
  });
  return out;
}

/* ---------- النسخ الاحتياطي ---------- */
function viewBackup() {
  let out = '<div class="card"><h2>' + S.backup_title + '</h2>' +
    '<div class="note">' + S.backup_explain + '</div>' +
    '<div class="row-actions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
    '<button class="btn small" type="button" data-act="export-json">' + S.export_json + '</button>' +
    '<button class="btn small sec" type="button" data-act="export-csv">' + S.export_csv + '</button>' +
    '</div></div>';

  out += '<div class="card"><h2>' + S.import_pick + '</h2>' +
    '<div class="note">' + S.import_explain + '</div>' +
    '<input type="file" id="importFile" accept=".json,application/json" style="display:none">' +
    '<div class="row-actions" style="margin-top:12px"><button class="btn small sec block" type="button" data-act="import-pick">📂 ' + S.import_pick + '</button></div>';
  if (ui.importData) {
    const d = ui.importData;
    out += '<div class="msg info" style="margin-top:12px">' + S.import_summary + ':<br>' +
      '• ' + S.recent + ': ' + d.counts.tx + ' حركة<br>' +
      '• ' + S.categories + ': ' + d.counts.cats + '<br>' +
      '• ' + S.bills_title + ': ' + d.counts.bills + '<br>' +
      '• ' + S.jam_title + ': ' + d.counts.jam + '<br>' +
      '• ' + S.sol_title + ': ' + d.counts.sol +
      (d.range ? '<br>• من ' + esc(d.range[0]) + ' إلى ' + esc(d.range[1]) : '') +
      (d.exported_at ? '<br>• تاريخ النسخة: ' + esc(String(d.exported_at).slice(0, 10)) : '') +
      '</div>' +
      '<div class="note sm" style="margin-top:8px">' + S.import_merge_hint + '</div>' +
      '<div class="note sm">' + S.import_replace_hint + '</div>' +
      '<div class="row-actions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
      '<button class="btn small" type="button" data-act="import-merge">' + S.import_merge + '</button>' +
      '<button class="btn small danger" type="button" data-act="import-replace">' + S.import_replace + '</button>' +
      '<button class="btn small sec" type="button" data-act="import-cancel">' + S.cancel + '</button>' +
      '</div>';
  }
  out += '</div>';
  return out;
}
