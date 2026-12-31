/* BudgetBuddy — Main Application Logic (Malaysian Ringgit - RM) */
(function () {
  const {
    CURRENCY,
    EXPENSE_CATEGORIES,
    INCOME_CATEGORIES,
    BASE_MONTHS,
    PAGE_META,
    FINANCIAL_TIPS,
    createSampleData,
  } = window.BudgetBuddy.data;
  const charts = window.BudgetBuddy.charts;

  const STORAGE_KEY = "budgetbuddy_nisa_qistina_v2";

  let state = loadState();
  let activeSection = "dashboard";
  let activeTipTopic = "All";
  let modalTxType = "expense";
  let pendingDelete = null;

  /* ==================== HELPERS ==================== */
  function round2(num) {
    return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          Array.isArray(parsed.transactions) &&
          parsed.budgets &&
          Array.isArray(parsed.goals)
        ) {
          if (typeof parsed.monthlyLimit !== "number" || isNaN(parsed.monthlyLimit)) {
            parsed.monthlyLimit = round2(
              EXPENSE_CATEGORIES.reduce((s, c) => s + Number(parsed.budgets[c.name] || 0), 0)
            );
          }
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh sample data
    }
    return createSampleData();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function formatMoney(amount, compact = false) {
    const val = round2(amount || 0);
    const abs = Math.abs(val);
    const sign = val < 0 ? "-" : "";

    if (compact) {
      if (abs >= 1000) {
        const k = abs / 1000;
        return `${sign}${CURRENCY.symbol}${Number.isInteger(k) ? k : k.toFixed(1)}k`;
      }
      return `${sign}${CURRENCY.symbol}${Math.round(abs)}`;
    }

    const formatted = abs.toLocaleString("en-MY", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${sign}${CURRENCY.symbol}${formatted}`;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getAvailableMonths() {
    const set = new Set(BASE_MONTHS);
    state.transactions.forEach((t) => {
      if (t.date && /^\d{4}-\d{2}/.test(t.date)) {
        set.add(t.date.slice(0, 7));
      }
    });
    if (state.selectedMonth) set.add(state.selectedMonth);
    return Array.from(set).sort();
  }

  function getChartMonths() {
    const months = getAvailableMonths();
    return months.slice(-6);
  }

  function formatMonthFull(monthStr) {
    const [y, m] = monthStr.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("en-MY", {
      month: "long",
      year: "numeric",
    });
  }

  function formatMonthShort(monthStr) {
    const [y, m] = monthStr.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("en-MY", {
      month: "short",
    });
  }

  function formatDate(dateStr) {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-MY", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function getCategoryColor(type, name) {
    const list = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const found = list.find((c) => c.name === name);
    return found ? found.color : "#64748b";
  }

  function getTransactionsForMonth(monthStr, type) {
    return state.transactions
      .filter((t) => t.date && t.date.startsWith(monthStr) && (!type || t.type === type))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }

  function getMonthTotals(monthStr) {
    const txs = getTransactionsForMonth(monthStr);
    let income = 0;
    let expense = 0;
    txs.forEach((t) => {
      const amt = Number(t.amount) || 0;
      if (t.type === "income") income += amt;
      else expense += amt;
    });
    income = round2(income);
    expense = round2(expense);
    const balance = round2(income - expense);
    const rate = income > 0 ? (balance / income) * 100 : 0;
    return { income, expense, savings: balance, balance, rate };
  }

  function getPreviousMonth(monthStr) {
    const months = getAvailableMonths();
    const idx = months.indexOf(monthStr);
    return idx > 0 ? months[idx - 1] : null;
  }

  function deltaBadge(curr, prev, invertColors = false) {
    if (prev === null || prev === 0) return "";
    const pct = ((curr - prev) / Math.abs(prev)) * 100;
    const rounded = `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
    const isGood = invertColors ? pct <= 0 : pct >= 0;
    return `<span class="pill ${isGood ? "pill-success" : "pill-danger"}">${rounded}</span>`;
  }

  function getExpenseByCategory(monthStr) {
    const map = {};
    getTransactionsForMonth(monthStr, "expense").forEach((t) => {
      map[t.category] = round2((map[t.category] || 0) + (Number(t.amount) || 0));
    });
    return Object.entries(map)
      .map(([category, amount]) => ({
        category,
        amount,
        color: getCategoryColor("expense", category),
      }))
      .sort((a, b) => b.amount - a.amount);
  }

  function getTotalAllocatedBudget() {
    return round2(
      EXPENSE_CATEGORIES.reduce((sum, cat) => sum + Number(state.budgets[cat.name] || 0), 0)
    );
  }

  function getTotalBudget() {
    if (typeof state.monthlyLimit === "number" && !isNaN(state.monthlyLimit) && state.monthlyLimit >= 0) {
      return round2(state.monthlyLimit);
    }
    return getTotalAllocatedBudget();
  }

  function getBudgetStatus(spent, limit) {
    const s = round2(spent);
    const l = round2(limit);
    const remaining = round2(l - s);

    if (l <= 0) {
      if (s > 0) {
        return { level: "exceeded", pct: 100, barPct: 100, remaining, label: "Budget Exceeded", barClass: "danger", pillClass: "pill-danger", hasLimit: false };
      }
      return { level: "none", pct: 0, barPct: 0, remaining: 0, label: "No Limit Set", barClass: "", pillClass: "pill-grey", hasLimit: false };
    }

    const pct = (s / l) * 100;
    if (s > l) {
      return { level: "exceeded", pct, barPct: 100, remaining, label: "Budget Exceeded", barClass: "danger", pillClass: "pill-danger", hasLimit: true };
    }
    if (pct >= 80) {
      return { level: "warning", pct, barPct: Math.min(100, pct), remaining, label: "Near Limit (80%+)", barClass: "warning", pillClass: "pill-warning", hasLimit: true };
    }
    return { level: "ok", pct, barPct: Math.min(100, pct), remaining, label: "On Track", barClass: "", pillClass: "pill-success", hasLimit: true };
  }

  function getDefaultDateForMonth(monthStr) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    if (`${y}-${m}` === monthStr) return `${y}-${m}-${d}`;
    return `${monthStr}-15`;
  }

  function showToast(message, variant = "default") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${variant}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "all 200ms ease";
      setTimeout(() => toast.remove(), 220);
    }, 2800);
  }

  function getIconSvg(kind) {
    const icons = {
      wallet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>`,
      up: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 7-10 10"/><path d="M17 17H7V7"/></svg>`,
      down: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`,
      piggy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/><path d="M2 9v1c0 1.1.9 2 2 2h1"/><path d="M16 11h.01"/></svg>`,
      target: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
      edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
      trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
      chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>`,
      bookmark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
      bookmarkFilled: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
      calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
      warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
      alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>`,
      check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    };
    return icons[kind] || "";
  }

  /* ==================== NAVIGATION & SHELL ==================== */
  function setActiveSection(sectionId) {
    if (!PAGE_META[sectionId]) sectionId = "dashboard";
    activeSection = sectionId;

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.section === sectionId);
    });

    document.querySelectorAll(".page-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `section-${sectionId}`);
    });

    const meta = PAGE_META[sectionId];
    document.getElementById("pageTitle").textContent = meta.title;
    document.getElementById("pageSubtitle").textContent = meta.subtitle;

    closeMobileSidebar();
    renderCurrentSection();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openMobileSidebar() {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebarBackdrop").classList.add("visible");
    document.getElementById("mobileMenuBtn").setAttribute("aria-expanded", "true");
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebarBackdrop").classList.remove("visible");
    document.getElementById("mobileMenuBtn").setAttribute("aria-expanded", "false");
  }

  function updateMonthSwitcherUI() {
    const months = getAvailableMonths();
    const idx = months.indexOf(state.selectedMonth);
    document.getElementById("currentMonthLabel").textContent = formatMonthFull(state.selectedMonth);
    document.getElementById("prevMonthBtn").disabled = idx <= 0;
    document.getElementById("nextMonthBtn").disabled = idx >= months.length - 1;
  }

  function changeMonth(step) {
    const months = getAvailableMonths();
    const idx = months.indexOf(state.selectedMonth);
    const nextIdx = idx + step;
    if (nextIdx >= 0 && nextIdx < months.length) {
      state.selectedMonth = months[nextIdx];
      saveState();
      updateMonthSwitcherUI();
      renderCurrentSection();
    }
  }

  /* ==================== RENDER: DASHBOARD ==================== */
  function renderDashboard() {
    const month = state.selectedMonth;
    const prevMonth = getPreviousMonth(month);
    const curr = getMonthTotals(month);
    const prev = prevMonth ? getMonthTotals(prevMonth) : null;
    const totalBudget = getTotalBudget();
    const budgetStatus = getBudgetStatus(curr.expense, totalBudget);
    const budgetPct = budgetStatus.pct;

    document.getElementById("dashboardSummaryCards").innerHTML = `
      <div class="stat-card featured">
        <div class="stat-card-top">
          <span class="stat-label">Remaining Balance</span>
          <div class="stat-icon">${getIconSvg("wallet")}</div>
        </div>
        <div class="stat-value">${formatMoney(curr.balance)}</div>
        <div class="stat-foot">
          <span>${curr.income > 0 ? `${curr.rate.toFixed(1)}% saved` : "Income − Expenses"} in ${formatMonthShort(month)}</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Total Income</span>
          <div class="stat-icon icon-success">${getIconSvg("up")}</div>
        </div>
        <div class="stat-value">${formatMoney(curr.income)}</div>
        <div class="stat-foot">
          ${prev ? deltaBadge(curr.income, prev.income, false) : ""}
          <span>${prev ? `vs ${formatMonthShort(prevMonth)}` : "Live total income"}</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Total Expenses</span>
          <div class="stat-icon icon-grey">${getIconSvg("down")}</div>
        </div>
        <div class="stat-value">${formatMoney(curr.expense)}</div>
        <div class="stat-foot">
          ${prev ? deltaBadge(curr.expense, prev.expense, true) : ""}
          <span>${prev ? `vs ${formatMonthShort(prevMonth)}` : "Live total expenses"}</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Budget Used</span>
          <div class="stat-icon ${budgetStatus.level === "exceeded" ? "icon-danger" : "icon-sky"}">${getIconSvg(budgetStatus.level === "exceeded" || budgetStatus.level === "warning" ? "warning" : "target")}</div>
        </div>
        <div class="stat-value">${budgetStatus.hasLimit ? `${budgetPct.toFixed(1)}%` : "—"}</div>
        <div class="stat-foot">
          ${budgetStatus.level === "exceeded" ? `<span class="pill pill-danger">Exceeded</span>` : budgetStatus.level === "warning" ? `<span class="pill pill-warning">80%+ Warning</span>` : ""}
          <span>${budgetStatus.remaining >= 0 ? `${formatMoney(budgetStatus.remaining)} left` : `${formatMoney(Math.abs(budgetStatus.remaining))} over`} of ${formatMoney(totalBudget)}</span>
        </div>
      </div>
    `;

    // Cash flow chart
    const chartMonths = getChartMonths();
    const labels = chartMonths.map(formatMonthShort);
    const incSeries = chartMonths.map((m) => getMonthTotals(m).income);
    const expSeries = chartMonths.map((m) => getMonthTotals(m).expense);
    charts.renderDashboardCashFlow(labels, incSeries, expSeries, formatMoney);

    // Expense doughnut + legend
    const catEntries = getExpenseByCategory(month);
    document.getElementById("dashDoughnutSubtitle").textContent = `Spending by category in ${formatMonthShort(month)}`;
    charts.renderExpenseDoughnut(catEntries, formatMoney);

    const legendEl = document.getElementById("dashExpenseLegend");
    if (catEntries.length === 0) {
      legendEl.innerHTML = `<div class="tx-sub">No expenses logged this month.</div>`;
    } else {
      legendEl.innerHTML = catEntries
        .map(
          (e) => `
          <div class="legend-item">
            <span class="legend-label">
              <span class="cat-dot" style="background:${e.color}"></span>
              <span>${escapeHtml(e.category)}</span>
            </span>
            <span class="legend-val">${formatMoney(e.amount)}</span>
          </div>`
        )
        .join("");
    }

    // Recent transactions
    const recent = getTransactionsForMonth(month).slice(0, 6);
    const recentBody = document.getElementById("recentTransactionsBody");
    if (recent.length === 0) {
      recentBody.innerHTML = `<tr><td colspan="4" class="empty-state"><strong>No transactions yet</strong>Add your first income or expense for ${formatMonthFull(month)}.</td></tr>`;
    } else {
      recentBody.innerHTML = recent
        .map((t) => {
          const isInc = t.type === "income";
          return `
            <tr>
              <td>
                <div class="tx-cell">
                  <div class="tx-icon ${isInc ? "" : "expense"}">${getIconSvg(isInc ? "up" : "down")}</div>
                  <div>
                    <div class="tx-name">${escapeHtml(t.title)}</div>
                    <div class="tx-sub">${escapeHtml(isInc ? t.status || "Received" : t.payment || "Card")}</div>
                  </div>
                </div>
              </td>
              <td><span class="cat-badge"><span class="cat-dot" style="background:${getCategoryColor(t.type, t.category)}"></span>${escapeHtml(t.category)}</span></td>
              <td class="tabular">${formatDate(t.date)}</td>
              <td class="text-right ${isInc ? "amount-pos" : "amount-neg"}">${isInc ? "+" : "-"}${formatMoney(t.amount)}</td>
            </tr>
          `;
        })
        .join("");
    }

    // Budget snapshot (all 6 categories)
    const spentMap = Object.fromEntries(catEntries.map((e) => [e.category, e.amount]));
    const topBudgets = EXPENSE_CATEGORIES.slice(0, 4).map((cat) => {
      const limit = Number(state.budgets[cat.name] || 0);
      const spent = spentMap[cat.name] || 0;
      const pct = limit > 0 ? (spent / limit) * 100 : 0;
      const cls = pct > 100 ? "danger" : pct >= 80 ? "warning" : "";
      return `
        <div class="snapshot-row">
          <div class="snapshot-top">
            <span class="snapshot-name"><span class="cat-dot" style="background:${cat.color}"></span>${escapeHtml(cat.name)}</span>
            <span class="snapshot-amount"><strong>${formatMoney(spent)}</strong> / ${formatMoney(limit)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${cls}" style="width:${Math.min(100, pct)}%"></div>
          </div>
        </div>
      `;
    });
    document.getElementById("dashboardBudgetSnapshot").innerHTML = topBudgets.join("");

    // Goals snapshot
    const goalsSnap = state.goals.slice(0, 2).map((g) => {
      const pct = g.target > 0 ? (g.current / g.target) * 100 : 0;
      return `
        <div class="snapshot-row">
          <div class="snapshot-top">
            <span class="snapshot-name">${escapeHtml(g.name)}</span>
            <span class="snapshot-amount"><strong>${Math.min(100, pct).toFixed(0)}%</strong></span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${pct >= 100 ? "success" : ""}" style="width:${Math.min(100, pct)}%"></div>
          </div>
        </div>
      `;
    });
    document.getElementById("dashboardGoalsSnapshot").innerHTML =
      goalsSnap.join("") || `<div class="tx-sub">Create a savings goal to track progress here.</div>`;
  }

  /* ==================== RENDER: INCOME ==================== */
  function renderIncome() {
    const month = state.selectedMonth;
    const allIncome = getTransactionsForMonth(month, "income");
    const total = round2(allIncome.reduce((s, t) => s + Number(t.amount || 0), 0));
    const largest = allIncome.reduce((m, t) => Math.max(m, Number(t.amount || 0)), 0);
    const avg = allIncome.length ? round2(total / allIncome.length) : 0;

    document.getElementById("incomeSummaryCards").innerHTML = `
      <div class="stat-card featured">
        <div class="stat-card-top">
          <span class="stat-label">Total Monthly Income</span>
          <div class="stat-icon">${getIconSvg("up")}</div>
        </div>
        <div class="stat-value">${formatMoney(total)}</div>
        <div class="stat-foot">${allIncome.length} ${allIncome.length === 1 ? "record" : "records"} in ${formatMonthShort(month)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Average Income</span>
          <div class="stat-icon icon-sky">${getIconSvg("chart")}</div>
        </div>
        <div class="stat-value">${formatMoney(avg)}</div>
        <div class="stat-foot">Per income record</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Largest Income</span>
          <div class="stat-icon icon-success">${getIconSvg("wallet")}</div>
        </div>
        <div class="stat-value">${formatMoney(largest)}</div>
        <div class="stat-foot">Highest single inflow</div>
      </div>
    `;

    const search = (document.getElementById("incomeSearch").value || "").trim().toLowerCase();
    const catFilter = document.getElementById("incomeCategoryFilter").value || "All";
    const filtered = allIncome.filter((t) => {
      const matchSearch =
        t.title.toLowerCase().includes(search) || t.category.toLowerCase().includes(search);
      const matchCat = catFilter === "All" || t.category === catFilter;
      return matchSearch && matchCat;
    });

    const tbody = document.getElementById("incomeTableBody");
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><strong>No matching income records</strong>Click "Add Income" to record an income entry in ${formatMonthFull(month)}.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (t) => `
        <tr>
          <td>
            <div class="tx-cell">
              <div class="tx-icon">${getIconSvg("up")}</div>
              <div class="tx-name">${escapeHtml(t.title)}</div>
            </div>
          </td>
          <td><span class="cat-badge"><span class="cat-dot" style="background:${getCategoryColor("income", t.category)}"></span>${escapeHtml(t.category)}</span></td>
          <td class="tabular">${formatDate(t.date)}</td>
          <td><span class="pill ${t.status === "Pending" ? "pill-warning" : "pill-success"}">${escapeHtml(t.status || "Received")}</span></td>
          <td class="text-right amount-pos">+${formatMoney(t.amount)}</td>
          <td class="text-right">
            <div class="row-actions">
              <button class="icon-btn icon-btn-sm" data-edit-tx="${t.id}" title="Edit income" aria-label="Edit ${escapeHtml(t.title)}">${getIconSvg("edit")}</button>
              <button class="icon-btn icon-btn-sm danger" data-delete-tx="${t.id}" title="Delete income" aria-label="Delete ${escapeHtml(t.title)}">${getIconSvg("trash")}</button>
            </div>
          </td>
        </tr>`
      )
      .join("");
  }

  /* ==================== RENDER: EXPENSES ==================== */
  function renderExpenses() {
    const month = state.selectedMonth;
    const allExpenses = getTransactionsForMonth(month, "expense");
    const total = round2(allExpenses.reduce((s, t) => s + Number(t.amount || 0), 0));
    const byCat = getExpenseByCategory(month);
    const topCat = byCat[0];
    const [y, m] = month.split("-").map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const dailyAvg = round2(total / daysInMonth);

    document.getElementById("expenseSummaryCards").innerHTML = `
      <div class="stat-card featured">
        <div class="stat-card-top">
          <span class="stat-label">Total Monthly Expenses</span>
          <div class="stat-icon">${getIconSvg("down")}</div>
        </div>
        <div class="stat-value">${formatMoney(total)}</div>
        <div class="stat-foot">${allExpenses.length} ${allExpenses.length === 1 ? "record" : "records"} in ${formatMonthShort(month)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Daily Average</span>
          <div class="stat-icon icon-sky">${getIconSvg("calendar")}</div>
        </div>
        <div class="stat-value">${formatMoney(dailyAvg)}</div>
        <div class="stat-foot">Across ${daysInMonth} days</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Top Category</span>
          <div class="stat-icon icon-grey">${getIconSvg("chart")}</div>
        </div>
        <div class="stat-value" style="font-size:1.3rem">${topCat ? escapeHtml(topCat.category) : "—"}</div>
        <div class="stat-foot">${topCat ? `${formatMoney(topCat.amount)} spent` : "No spending recorded"}</div>
      </div>
    `;

    const search = (document.getElementById("expenseSearch").value || "").trim().toLowerCase();
    const catFilter = document.getElementById("expenseCategoryFilter").value || "All";
    const sortBy = document.getElementById("expenseSortSelect").value || "date-desc";

    const filtered = allExpenses
      .filter((t) => {
        const matchSearch =
          t.title.toLowerCase().includes(search) ||
          t.category.toLowerCase().includes(search) ||
          (t.payment || "").toLowerCase().includes(search);
        const matchCat = catFilter === "All" || t.category === catFilter;
        return matchSearch && matchCat;
      })
      .sort((a, b) => {
        if (sortBy === "date-asc") return a.date.localeCompare(b.date);
        if (sortBy === "amount-desc") return b.amount - a.amount;
        if (sortBy === "amount-asc") return a.amount - b.amount;
        return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
      });

    const tbody = document.getElementById("expenseTableBody");
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><strong>No matching expenses found</strong>Click "Add Expense" to record an expense in ${formatMonthFull(month)}.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (t) => `
        <tr>
          <td>
            <div class="tx-cell">
              <div class="tx-icon expense">${getIconSvg("down")}</div>
              <div class="tx-name">${escapeHtml(t.title)}</div>
            </div>
          </td>
          <td><span class="cat-badge"><span class="cat-dot" style="background:${getCategoryColor("expense", t.category)}"></span>${escapeHtml(t.category)}</span></td>
          <td>${escapeHtml(t.payment || "Debit Card")}</td>
          <td class="tabular">${formatDate(t.date)}</td>
          <td class="text-right amount-neg">-${formatMoney(t.amount)}</td>
          <td class="text-right">
            <div class="row-actions">
              <button class="icon-btn icon-btn-sm" data-edit-tx="${t.id}" title="Edit expense" aria-label="Edit ${escapeHtml(t.title)}">${getIconSvg("edit")}</button>
              <button class="icon-btn icon-btn-sm danger" data-delete-tx="${t.id}" title="Delete expense" aria-label="Delete ${escapeHtml(t.title)}">${getIconSvg("trash")}</button>
            </div>
          </td>
        </tr>`
      )
      .join("");
  }

  /* ==================== RENDER: MONTHLY BUDGET ==================== */
  function renderBudget() {
    const month = state.selectedMonth;
    const monthlyLimit = getTotalBudget();
    const totalAllocated = getTotalAllocatedBudget();
    const allocationDiff = round2(monthlyLimit - totalAllocated);
    const { expense, income } = getMonthTotals(month);
    const overallStatus = getBudgetStatus(expense, monthlyLimit);

    let overallSubtitle = `You have <strong>${formatMoney(Math.max(0, overallStatus.remaining))}</strong> remaining in your monthly budget.`;
    if (overallStatus.level === "exceeded") {
      overallSubtitle = `Warning: Monthly spending limit exceeded by <strong>${formatMoney(Math.abs(overallStatus.remaining))}</strong>.`;
    } else if (overallStatus.level === "warning") {
      overallSubtitle = `Heads up: You have reached <strong>${overallStatus.pct.toFixed(1)}%</strong> of your monthly spending limit.`;
    }

    document.getElementById("budgetOverviewBanner").innerHTML = `
      <div class="budget-banner-grid">
        <div>
          <div class="budget-banner-head">
            <span class="pill pill-light">${formatMonthFull(month)} Spending Limit</span>
            <button class="btn btn-sm btn-ghost-light" data-open-budget-modal="true" type="button">Update Limit</button>
          </div>
          <div class="budget-banner-title">${formatMoney(expense)} <span style="font-size:1rem;font-weight:500;opacity:0.8">of ${formatMoney(monthlyLimit)}</span></div>
          <p class="budget-banner-sub">${overallSubtitle}</p>
          <div class="progress-track progress-lg">
            <div class="progress-fill ${overallStatus.barClass}" style="width:${overallStatus.barPct}%"></div>
          </div>
          <div class="budget-allocation-row">
            <span>Total Allocated to Categories: <strong>${formatMoney(totalAllocated)}</strong></span>
            <span>${
              allocationDiff > 0
                ? `${formatMoney(allocationDiff)} unallocated`
                : allocationDiff < 0
                  ? `Over-allocated by ${formatMoney(Math.abs(allocationDiff))}`
                  : "Fully allocated (100%)"
            }</span>
          </div>
        </div>
        <div class="budget-banner-stats">
          <div class="banner-metric">
            <div class="banner-metric-label">Monthly Spending Limit</div>
            <div class="banner-metric-value">${formatMoney(monthlyLimit)}</div>
          </div>
          <div class="banner-metric">
            <div class="banner-metric-label">Remaining Budget</div>
            <div class="banner-metric-value">${overallStatus.remaining < 0 ? `-${formatMoney(Math.abs(overallStatus.remaining))}` : formatMoney(overallStatus.remaining)}</div>
          </div>
          <div class="banner-metric">
            <div class="banner-metric-label">Budget Used</div>
            <div class="banner-metric-value">${overallStatus.hasLimit ? `${overallStatus.pct.toFixed(1)}%` : "—"}</div>
          </div>
          <div class="banner-metric">
            <div class="banner-metric-label">Monthly Income</div>
            <div class="banner-metric-value">${formatMoney(income)}</div>
          </div>
        </div>
      </div>
    `;

    // Gather live budget warnings (>= 80%) and exceeded alerts (> 100%)
    const spentByCat = Object.fromEntries(getExpenseByCategory(month).map((e) => [e.category, e.amount]));
    const exceededAlerts = [];
    const warningAlerts = [];

    if (overallStatus.level === "exceeded") {
      exceededAlerts.push(
        `Overall monthly limit exceeded: ${formatMoney(expense)} spent vs ${formatMoney(monthlyLimit)} limit (${formatMoney(Math.abs(overallStatus.remaining))} over).`
      );
    } else if (overallStatus.level === "warning") {
      warningAlerts.push(
        `Overall monthly spending has reached ${overallStatus.pct.toFixed(1)}% of your ${formatMoney(monthlyLimit)} limit (${formatMoney(overallStatus.remaining)} left).`
      );
    }

    EXPENSE_CATEGORIES.forEach((cat) => {
      const limit = Number(state.budgets[cat.name] || 0);
      const spent = spentByCat[cat.name] || 0;
      const st = getBudgetStatus(spent, limit);
      if (st.level === "exceeded") {
        exceededAlerts.push(
          `${cat.name}: spent ${formatMoney(spent)} of ${formatMoney(limit)} (${st.hasLimit ? `${st.pct.toFixed(1)}%` : "no budget set"} — exceeded by ${formatMoney(Math.abs(st.remaining))}).`
        );
      } else if (st.level === "warning") {
        warningAlerts.push(
          `${cat.name}: ${st.pct.toFixed(1)}% used (${formatMoney(spent)} of ${formatMoney(limit)} — ${formatMoney(st.remaining)} remaining).`
        );
      }
    });

    if (allocationDiff < 0) {
      warningAlerts.push(
        `Category allocations (${formatMoney(totalAllocated)}) exceed your overall monthly spending limit (${formatMoney(monthlyLimit)}) by ${formatMoney(Math.abs(allocationDiff))}.`
      );
    }

    const alertsEl = document.getElementById("budgetAlertsContainer");
    const alertHtml = [];
    if (exceededAlerts.length > 0) {
      alertHtml.push(`
        <div class="alert-banner danger" role="alert">
          ${getIconSvg("alert")}
          <div>
            <strong>Budget Exceeded Warning (${exceededAlerts.length})</strong>
            <span>${exceededAlerts.map(escapeHtml).join(" · ")}</span>
          </div>
        </div>
      `);
    }
    if (warningAlerts.length > 0) {
      alertHtml.push(`
        <div class="alert-banner warning" role="alert">
          ${getIconSvg("warning")}
          <div>
            <strong>80% Spending Warning (${warningAlerts.length})</strong>
            <span>${warningAlerts.map(escapeHtml).join(" · ")}</span>
          </div>
        </div>
      `);
    }
    if (alertHtml.length === 0) {
      alertHtml.push(`
        <div class="alert-banner success">
          ${getIconSvg("check")}
          <div>
            <strong>All Budgets On Track</strong>
            <span>Every category and your overall monthly spending limit are below 80% for ${formatMonthFull(month)}.</span>
          </div>
        </div>
      `);
    }
    alertsEl.innerHTML = alertHtml.join("");

    // Render all 6 category cards
    document.getElementById("budgetCardsGrid").innerHTML = EXPENSE_CATEGORIES.map((cat) => {
      const limit = Number(state.budgets[cat.name] || 0);
      const spent = spentByCat[cat.name] || 0;
      const st = getBudgetStatus(spent, limit);
      const cardCls =
        st.level === "exceeded" ? "is-exceeded" : st.level === "warning" ? "is-warning" : "";

      let inlineAlert = "";
      if (st.level === "exceeded") {
        inlineAlert = `
          <div class="budget-inline-alert danger">
            ${getIconSvg("alert")}
            <span>Budget exceeded by ${formatMoney(Math.abs(st.remaining))}!</span>
          </div>
        `;
      } else if (st.level === "warning") {
        inlineAlert = `
          <div class="budget-inline-alert warning">
            ${getIconSvg("warning")}
            <span>Warning: ${st.pct.toFixed(1)}% of budget used (≥80%).</span>
          </div>
        `;
      }

      return `
        <div class="budget-card ${cardCls}">
          <div class="budget-card-head">
            <div class="budget-cat-info">
              <div class="budget-dot-icon"><span style="background:${cat.color}"></span></div>
              <div>
                <div class="budget-cat-name">${escapeHtml(cat.name)}</div>
                <div class="budget-cat-pct">${st.hasLimit ? `${st.pct.toFixed(1)}% used` : "No limit allocated"}</div>
              </div>
            </div>
            <span class="pill ${st.pillClass}">${st.label}</span>
          </div>
          <div class="budget-amounts">
            <span class="budget-spent">${formatMoney(spent)}</span>
            <span class="budget-limit">of ${formatMoney(limit)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${st.barClass}" style="width:${st.barPct}%"></div>
          </div>
          ${inlineAlert}
          <div class="budget-card-foot">
            <span>${st.remaining >= 0 ? `Remaining: <strong>${formatMoney(st.remaining)}</strong>` : `Over by: <strong>${formatMoney(Math.abs(st.remaining))}</strong>`}</span>
            <button class="link-btn" data-edit-category-budget="${escapeHtml(cat.name)}" type="button">Edit</button>
          </div>
        </div>
      `;
    }).join("");
  }

  /* ==================== RENDER: SAVINGS GOALS ==================== */
  function renderSavings() {
    const totalSaved = round2(state.goals.reduce((s, g) => s + Number(g.current || 0), 0));
    const totalTarget = round2(state.goals.reduce((s, g) => s + Number(g.target || 0), 0));
    const overallPct = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;
    const completed = state.goals.filter((g) => g.current >= g.target).length;

    document.getElementById("savingsSummaryCards").innerHTML = `
      <div class="stat-card featured">
        <div class="stat-card-top">
          <span class="stat-label">Total Saved</span>
          <div class="stat-icon">${getIconSvg("piggy")}</div>
        </div>
        <div class="stat-value">${formatMoney(totalSaved)}</div>
        <div class="stat-foot">Across ${state.goals.length} active ${state.goals.length === 1 ? "goal" : "goals"}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Combined Target</span>
          <div class="stat-icon icon-sky">${getIconSvg("target")}</div>
        </div>
        <div class="stat-value">${formatMoney(totalTarget)}</div>
        <div class="stat-foot">${formatMoney(Math.max(0, totalTarget - totalSaved))} remaining to goal</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Overall Completion</span>
          <div class="stat-icon icon-success">${getIconSvg("chart")}</div>
        </div>
        <div class="stat-value">${overallPct.toFixed(1)}%</div>
        <div class="stat-foot">${completed} ${completed === 1 ? "goal" : "goals"} completed</div>
      </div>
    `;

    const grid = document.getElementById("savingsGoalsGrid");
    if (state.goals.length === 0) {
      grid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1"><strong>No savings goals yet</strong>Click "New Goal" to start saving toward your next milestone.</div>`;
      return;
    }

    grid.innerHTML = state.goals
      .map((g) => {
        const pct = g.target > 0 ? (g.current / g.target) * 100 : 0;
        const remaining = Math.max(0, round2(g.target - g.current));
        const done = g.current >= g.target;
        return `
          <div class="goal-card">
            <div class="goal-card-top">
              <div>
                <span class="pill ${done ? "pill-success" : "pill-blue"}">${done ? "Completed" : escapeHtml(g.category)}</span>
                <h3 class="goal-title">${escapeHtml(g.name)}</h3>
                <div class="goal-deadline">Target: ${formatDate(g.deadline)}</div>
              </div>
              <div class="row-actions">
                <button class="icon-btn icon-btn-sm" data-edit-goal="${g.id}" title="Edit goal" aria-label="Edit ${escapeHtml(g.name)}">${getIconSvg("edit")}</button>
                <button class="icon-btn icon-btn-sm danger" data-delete-goal="${g.id}" title="Delete goal" aria-label="Delete ${escapeHtml(g.name)}">${getIconSvg("trash")}</button>
              </div>
            </div>
            <div class="goal-numbers">
              <span class="goal-current">${formatMoney(g.current)}</span>
              <span class="goal-target">of ${formatMoney(g.target)}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${done ? "success" : ""}" style="width:${Math.min(100, pct)}%"></div>
            </div>
            <div class="goal-meta-row">
              <span>${pct.toFixed(0)}% complete</span>
              <span>${done ? "Goal reached!" : `${formatMoney(remaining)} left`}</span>
            </div>
            <div class="goal-actions">
              <button class="btn btn-sm btn-soft-blue" data-contribute-goal="${g.id}" type="button">+ Add Funds</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  /* ==================== RENDER: REPORTS ==================== */
  function renderReports() {
    const reportMonths = getChartMonths();
    const monthlyStats = reportMonths.map((m) => ({
      month: m,
      label: formatMonthShort(m),
      ...getMonthTotals(m),
    }));

    const totalInc = round2(monthlyStats.reduce((s, r) => s + r.income, 0));
    const totalExp = round2(monthlyStats.reduce((s, r) => s + r.expense, 0));
    const totalBal = round2(totalInc - totalExp);
    const avgRate = totalInc > 0 ? (totalBal / totalInc) * 100 : 0;

    document.getElementById("reportSummaryCards").innerHTML = `
      <div class="stat-card featured">
        <div class="stat-card-top">
          <span class="stat-label">Net Balance (${reportMonths.length} mo)</span>
          <div class="stat-icon">${getIconSvg("piggy")}</div>
        </div>
        <div class="stat-value">${formatMoney(totalBal)}</div>
        <div class="stat-foot">${avgRate.toFixed(1)}% average savings rate</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Total Income (${reportMonths.length} mo)</span>
          <div class="stat-icon icon-success">${getIconSvg("up")}</div>
        </div>
        <div class="stat-value">${formatMoney(totalInc)}</div>
        <div class="stat-foot">Avg ${formatMoney(totalInc / reportMonths.length)} / month</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Total Expenses (${reportMonths.length} mo)</span>
          <div class="stat-icon icon-grey">${getIconSvg("down")}</div>
        </div>
        <div class="stat-value">${formatMoney(totalExp)}</div>
        <div class="stat-foot">Avg ${formatMoney(totalExp / reportMonths.length)} / month</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Avg Savings Rate</span>
          <div class="stat-icon icon-sky">${getIconSvg("chart")}</div>
        </div>
        <div class="stat-value">${avgRate.toFixed(1)}%</div>
        <div class="stat-foot">Recommended target: 20%+</div>
      </div>
    `;

    const labels = monthlyStats.map((r) => r.label);
    const incSeries = monthlyStats.map((r) => r.income);
    const expSeries = monthlyStats.map((r) => r.expense);
    const balSeries = monthlyStats.map((r) => r.balance);

    charts.renderReportTrend(labels, incSeries, expSeries, balSeries, formatMoney);

    const spentMap = Object.fromEntries(getExpenseByCategory(state.selectedMonth).map((e) => [e.category, e.amount]));
    const catNames = EXPENSE_CATEGORIES.map((c) => c.name);
    const catSpent = catNames.map((name) => spentMap[name] || 0);
    const catBudget = catNames.map((name) => Number(state.budgets[name] || 0));
    document.getElementById("reportCatSubtitle").textContent = `Category comparison for ${formatMonthFull(state.selectedMonth)}`;
    charts.renderReportCategoryComparison(catNames, catSpent, catBudget, formatMoney);

    let running = 0;
    const cumSeries = balSeries.map((v) => {
      running = round2(running + Math.max(0, v));
      return running;
    });
    charts.renderReportSavingsGrowth(labels, cumSeries, formatMoney);

    document.getElementById("reportSummaryTableBody").innerHTML = monthlyStats
      .slice()
      .reverse()
      .map(
        (r) => `
        <tr>
          <td><strong>${formatMonthFull(r.month)}</strong></td>
          <td class="text-right tabular">${formatMoney(r.income)}</td>
          <td class="text-right tabular">${formatMoney(r.expense)}</td>
          <td class="text-right ${r.balance >= 0 ? "amount-pos" : "amount-neg"}">${formatMoney(r.balance)}</td>
          <td class="text-right">
            <span class="pill ${r.rate >= 20 ? "pill-success" : r.rate >= 10 ? "pill-blue" : "pill-warning"}">${r.rate.toFixed(1)}%</span>
          </td>
        </tr>`
      )
      .join("");
  }

  function exportReportsCsv() {
    const header = ["Date", "Type", "Title", "Category", "Amount (RM)", "Details"];
    const rows = state.transactions
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((t) => [
        t.date,
        t.type,
        `"${String(t.title).replace(/"/g, '""')}"`,
        `"${String(t.category).replace(/"/g, '""')}"`,
        round2(t.amount).toFixed(2),
        `"${String(t.type === "income" ? t.status || "Received" : t.payment || "Debit Card").replace(/"/g, '""')}"`,
      ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BudgetBuddy-NisaQistina-${state.selectedMonth}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("CSV report exported in RM.", "success");
  }

  /* ==================== RENDER: FINANCIAL TIPS ==================== */
  function renderTips() {
    const { rate, expense } = getMonthTotals(state.selectedMonth);
    const totalBudget = getTotalBudget();
    const budgetRatio = totalBudget > 0 ? expense / totalBudget : 0;

    let score = 55;
    if (rate >= 25) score += 30;
    else if (rate >= 15) score += 20;
    else if (rate >= 5) score += 10;
    if (budgetRatio <= 0.9) score += 15;
    else if (budgetRatio <= 1.0) score += 8;
    score = Math.min(99, Math.max(30, Math.round(score)));

    const status = score >= 85 ? "Excellent Health" : score >= 70 ? "On Good Track" : "Needs Attention";
    document.getElementById("tipsScoreCard").innerHTML = `
      <div class="score-value">${score}/100</div>
      <div class="score-label">Budget Health Score</div>
      <div class="score-status">${status}</div>
    `;

    const tipMsg =
      rate >= 20
        ? `Great discipline, Nisa Qistina! In ${formatMonthShort(state.selectedMonth)}, you kept ${rate.toFixed(1)}% of your income as remaining balance.`
        : `In ${formatMonthShort(state.selectedMonth)}, your savings rate is ${rate.toFixed(1)}%. Try trimming one flexible category by 10% to move closer to the 20% target.`;
    document.getElementById("personalizedTipText").textContent = tipMsg;

    const topics = ["All", "Saved", "Budgeting", "Saving", "Spending", "Investing"];
    document.getElementById("tipsFilterChips").innerHTML = topics
      .map(
        (t) => `<button type="button" class="chip ${activeTipTopic === t ? "active" : ""}" data-tip-topic="${t}">${t}</button>`
      )
      .join("");

    const savedSet = new Set(state.savedTips || []);
    const filteredTips = FINANCIAL_TIPS.filter((tip) => {
      if (activeTipTopic === "All") return true;
      if (activeTipTopic === "Saved") return savedSet.has(tip.id);
      return tip.topic === activeTipTopic;
    });

    const grid = document.getElementById("tipsGrid");
    if (filteredTips.length === 0) {
      grid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1"><strong>No saved tips yet</strong>Click the bookmark icon on any tip to keep it here for quick reference.</div>`;
      return;
    }

    grid.innerHTML = filteredTips
      .map((tip) => {
        const isSaved = savedSet.has(tip.id);
        return `
          <article class="tip-card">
            <div class="tip-card-top">
              <span class="pill pill-blue">${escapeHtml(tip.topic)}</span>
              <button type="button" class="tip-bookmark-btn ${isSaved ? "saved" : ""}" data-toggle-tip="${tip.id}" aria-label="${isSaved ? "Remove bookmark" : "Bookmark tip"}">
                ${getIconSvg(isSaved ? "bookmarkFilled" : "bookmark")}
              </button>
            </div>
            <h3 class="tip-title">${escapeHtml(tip.title)}</h3>
            <p class="tip-body">${escapeHtml(tip.body)}</p>
            <div class="tip-action-box"><strong>Quick step:</strong> ${escapeHtml(tip.action)}</div>
          </article>
        `;
      })
      .join("");
  }

  /* ==================== SECTION DISPATCHER ==================== */
  function renderCurrentSection() {
    switch (activeSection) {
      case "dashboard":
        renderDashboard();
        break;
      case "income":
        renderIncome();
        break;
      case "expenses":
        renderExpenses();
        break;
      case "budget":
        renderBudget();
        break;
      case "savings":
        renderSavings();
        break;
      case "reports":
        renderReports();
        break;
      case "tips":
        renderTips();
        break;
    }
  }

  /* ==================== POPULATE FILTER SELECTS ==================== */
  function populateFilterDropdowns() {
    document.getElementById("incomeCategoryFilter").innerHTML =
      `<option value="All">All Categories</option>` +
      INCOME_CATEGORIES.map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join("");

    document.getElementById("expenseCategoryFilter").innerHTML =
      `<option value="All">All Categories</option>` +
      EXPENSE_CATEGORIES.map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join("");
  }

  /* ==================== MODALS ==================== */
  function openModal(id) {
    document.getElementById(id).hidden = false;
  }

  function closeModal(id) {
    document.getElementById(id).hidden = true;
    if (id === "confirmDeleteModal") pendingDelete = null;
  }

  function requestDelete(kind, id, label) {
    pendingDelete = { kind, id, label };
    document.getElementById("confirmDeleteTitle").textContent =
      kind === "goal" ? "Delete Savings Goal" : "Delete Transaction";
    document.getElementById("confirmDeleteMessage").textContent =
      `Are you sure you want to delete "${label}"? Your dashboard totals will recalculate automatically.`;
    openModal("confirmDeleteModal");
  }

  function setModalTxType(type) {
    modalTxType = type;
    document.querySelectorAll("[data-tx-type]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.txType === type);
    });

    const catSelect = document.getElementById("txCategory");
    const list = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    catSelect.innerHTML = list
      .map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`)
      .join("");

    const titleLabel = document.getElementById("txTitleLabel");
    const titleInput = document.getElementById("txTitle");
    if (type === "income") {
      titleLabel.textContent = "Income Title";
      titleInput.placeholder = "e.g., Monthly salary";
    } else {
      titleLabel.textContent = "Expense Title";
      titleInput.placeholder = "e.g., Lunch at cafe";
    }

    document.getElementById("txPaymentGroup").hidden = type === "income";
    document.getElementById("txStatusGroup").hidden = type === "expense";
  }

  function openTransactionModal(defaultType = "expense", editTx = null) {
    document.getElementById("transactionForm").reset();
    document.getElementById("txId").value = editTx ? editTx.id : "";

    const type = editTx ? editTx.type : defaultType;
    setModalTxType(type);

    document.getElementById("txModalTitle").textContent = editTx
      ? `Edit ${type === "income" ? "Income" : "Expense"}`
      : `Add ${type === "income" ? "Income" : "Expense"}`;
    document.getElementById("txSubmitBtn").textContent = editTx
      ? "Save Changes"
      : `Save ${type === "income" ? "Income" : "Expense"}`;

    if (editTx) {
      document.getElementById("txTitle").value = editTx.title;
      document.getElementById("txAmount").value = round2(editTx.amount).toFixed(2);
      document.getElementById("txCategory").value = editTx.category;
      document.getElementById("txDate").value = editTx.date;
      if (editTx.type === "income") {
        document.getElementById("txStatus").value = editTx.status || "Received";
      } else {
        document.getElementById("txPayment").value = editTx.payment || "Debit Card";
      }
    } else {
      document.getElementById("txDate").value = getDefaultDateForMonth(state.selectedMonth);
    }

    openModal("transactionModal");
  }

  function openGoalModal(editGoal = null) {
    document.getElementById("goalForm").reset();
    document.getElementById("goalId").value = editGoal ? editGoal.id : "";
    document.getElementById("goalModalTitle").textContent = editGoal ? "Edit Savings Goal" : "New Savings Goal";

    if (editGoal) {
      document.getElementById("goalName").value = editGoal.name;
      document.getElementById("goalTarget").value = round2(editGoal.target).toFixed(2);
      document.getElementById("goalCurrent").value = round2(editGoal.current).toFixed(2);
      document.getElementById("goalDeadline").value = editGoal.deadline;
      document.getElementById("goalCategory").value = editGoal.category;
    } else {
      document.getElementById("goalCurrent").value = "0";
      document.getElementById("goalDeadline").value = "2027-12-31";
    }

    openModal("goalModal");
  }

  function openContributeModal(goal) {
    document.getElementById("contributeForm").reset();
    document.getElementById("contributeGoalId").value = goal.id;
    document.getElementById("contributeGoalSummary").textContent =
      `Add funds toward "${goal.name}" (${formatMoney(goal.current)} of ${formatMoney(goal.target)} saved).`;
    openModal("contributeModal");
  }

  function updateBudgetAllocationSummary() {
    const limitVal = round2(parseFloat(document.getElementById("monthlyLimitInput").value) || 0);
    let allocated = 0;
    document.querySelectorAll("[data-budget-cat]").forEach((input) => {
      const v = parseFloat(input.value);
      if (!isNaN(v) && v >= 0) allocated += v;
    });
    allocated = round2(allocated);
    const diff = round2(limitVal - allocated);
    const summaryEl = document.getElementById("budgetAllocationSummary");
    summaryEl.classList.toggle("over", diff < 0);
    summaryEl.innerHTML = `
      <span>Allocated: <strong>${formatMoney(allocated)}</strong></span>
      <span>${
        diff > 0
          ? `Unallocated: <strong>${formatMoney(diff)}</strong>`
          : diff < 0
            ? `Exceeds limit by <strong>${formatMoney(Math.abs(diff))}</strong>`
            : `<strong>Matches monthly limit</strong>`
      }</span>
    `;
  }

  function openBudgetModal() {
    document.getElementById("monthlyLimitInput").value = getTotalBudget().toFixed(2);
    const fields = document.getElementById("budgetFormFields");
    fields.innerHTML = EXPENSE_CATEGORIES.map((cat) => {
      const val = round2(state.budgets[cat.name] || 0).toFixed(2);
      return `
        <div class="budget-form-row">
          <span class="budget-form-label">
            <span class="cat-dot" style="background:${cat.color}"></span>
            <span>${escapeHtml(cat.name)} (RM)</span>
          </span>
          <input type="number" step="0.01" min="0" data-budget-cat="${escapeHtml(cat.name)}" value="${val}" required />
        </div>
      `;
    }).join("");
    updateBudgetAllocationSummary();
    openModal("budgetModal");
  }

  function openSingleCategoryBudgetModal(categoryName) {
    const spentMap = Object.fromEntries(getExpenseByCategory(state.selectedMonth).map((e) => [e.category, e.amount]));
    const spent = spentMap[categoryName] || 0;
    const currentLimit = round2(state.budgets[categoryName] || 0);
    document.getElementById("singleBudgetCategory").value = categoryName;
    document.getElementById("categoryBudgetTitle").textContent = `Edit ${categoryName} Budget`;
    document.getElementById("singleBudgetSummary").textContent =
      `Current spending in ${formatMonthFull(state.selectedMonth)}: ${formatMoney(spent)} (current allocation: ${formatMoney(currentLimit)}).`;
    document.getElementById("singleBudgetAmount").value = currentLimit.toFixed(2);
    openModal("categoryBudgetModal");
  }

  /* ==================== EVENT BINDINGS ==================== */
  function bindEvents() {
    // Sidebar nav
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => setActiveSection(btn.dataset.section));
    });

    // Delegated clicks
    document.addEventListener("click", (e) => {
      const navTrigger = e.target.closest("[data-nav]");
      if (navTrigger) {
        setActiveSection(navTrigger.dataset.nav);
        return;
      }

      const closeModalBtn = e.target.closest("[data-close-modal]");
      if (closeModalBtn) {
        closeModal(closeModalBtn.dataset.closeModal);
        return;
      }

      const editTxBtn = e.target.closest("[data-edit-tx]");
      if (editTxBtn) {
        const tx = state.transactions.find((t) => t.id === editTxBtn.dataset.editTx);
        if (tx) openTransactionModal(tx.type, tx);
        return;
      }

      const delTxBtn = e.target.closest("[data-delete-tx]");
      if (delTxBtn) {
        const tx = state.transactions.find((t) => t.id === delTxBtn.dataset.deleteTx);
        if (tx) requestDelete("transaction", tx.id, tx.title);
        return;
      }

      const openBudgetBtn = e.target.closest("[data-open-budget-modal]");
      if (openBudgetBtn) {
        openBudgetModal();
        return;
      }

      const editCatBudgetBtn = e.target.closest("[data-edit-category-budget]");
      if (editCatBudgetBtn) {
        openSingleCategoryBudgetModal(editCatBudgetBtn.dataset.editCategoryBudget);
        return;
      }

      const editGoalBtn = e.target.closest("[data-edit-goal]");
      if (editGoalBtn) {
        const g = state.goals.find((item) => item.id === editGoalBtn.dataset.editGoal);
        if (g) openGoalModal(g);
        return;
      }

      const delGoalBtn = e.target.closest("[data-delete-goal]");
      if (delGoalBtn) {
        const g = state.goals.find((item) => item.id === delGoalBtn.dataset.deleteGoal);
        if (g) requestDelete("goal", g.id, g.name);
        return;
      }

      const contribBtn = e.target.closest("[data-contribute-goal]");
      if (contribBtn) {
        const g = state.goals.find((item) => item.id === contribBtn.dataset.contributeGoal);
        if (g) openContributeModal(g);
        return;
      }

      const tipTopicBtn = e.target.closest("[data-tip-topic]");
      if (tipTopicBtn) {
        activeTipTopic = tipTopicBtn.dataset.tipTopic;
        renderTips();
        return;
      }

      const toggleTipBtn = e.target.closest("[data-toggle-tip]");
      if (toggleTipBtn) {
        const tipId = toggleTipBtn.dataset.toggleTip;
        const set = new Set(state.savedTips || []);
        if (set.has(tipId)) {
          set.delete(tipId);
          showToast("Removed from saved tips.");
        } else {
          set.add(tipId);
          showToast("Tip bookmarked!", "success");
        }
        state.savedTips = Array.from(set);
        saveState();
        renderTips();
      }
    });

    // Confirm delete button
    document.getElementById("confirmDeleteBtn").addEventListener("click", () => {
      if (!pendingDelete) return;
      const { kind, id, label } = pendingDelete;

      if (kind === "transaction") {
        state.transactions = state.transactions.filter((t) => t.id !== id);
        saveState();
        updateMonthSwitcherUI();
        renderCurrentSection();
        showToast(`Deleted "${label}". Dashboard updated.`);
      } else if (kind === "goal") {
        state.goals = state.goals.filter((g) => g.id !== id);
        saveState();
        renderCurrentSection();
        showToast(`Deleted goal "${label}".`);
      }

      closeModal("confirmDeleteModal");
    });

    // Close modal on backdrop click
    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal(overlay.id);
      });
    });

    // Escape key closes modals / mobile drawer
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-overlay").forEach((o) => (o.hidden = true));
        pendingDelete = null;
        closeMobileSidebar();
      }
    });

    // Mobile sidebar controls
    document.getElementById("mobileMenuBtn").addEventListener("click", openMobileSidebar);
    document.getElementById("sidebarCloseBtn").addEventListener("click", closeMobileSidebar);
    document.getElementById("sidebarBackdrop").addEventListener("click", closeMobileSidebar);

    // Month switcher
    document.getElementById("prevMonthBtn").addEventListener("click", () => changeMonth(-1));
    document.getElementById("nextMonthBtn").addEventListener("click", () => changeMonth(1));

    // Reset sample data
    document.getElementById("resetDataBtn").addEventListener("click", () => {
      state = createSampleData();
      saveState();
      updateMonthSwitcherUI();
      renderCurrentSection();
      showToast("Sample RM data restored.", "success");
    });

    // Action buttons
    document.getElementById("quickAddBtn").addEventListener("click", () => {
      openTransactionModal(activeSection === "income" ? "income" : "expense");
    });
    document.getElementById("addIncomeBtn").addEventListener("click", () => openTransactionModal("income"));
    document.getElementById("addExpenseBtn").addEventListener("click", () => openTransactionModal("expense"));
    document.getElementById("editAllBudgetsBtn").addEventListener("click", openBudgetModal);
    document.getElementById("addGoalBtn").addEventListener("click", () => openGoalModal());
    document.getElementById("exportCsvBtn").addEventListener("click", exportReportsCsv);

    // Transaction type toggle in modal
    document.querySelectorAll("[data-tx-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setModalTxType(btn.dataset.txType);
        const isEdit = Boolean(document.getElementById("txId").value);
        document.getElementById("txModalTitle").textContent = isEdit
          ? `Edit ${modalTxType === "income" ? "Income" : "Expense"}`
          : `Add ${modalTxType === "income" ? "Income" : "Expense"}`;
        document.getElementById("txSubmitBtn").textContent = isEdit
          ? "Save Changes"
          : `Save ${modalTxType === "income" ? "Income" : "Expense"}`;
      });
    });

    // Filters & search
    document.getElementById("incomeSearch").addEventListener("input", renderIncome);
    document.getElementById("incomeCategoryFilter").addEventListener("change", renderIncome);
    document.getElementById("expenseSearch").addEventListener("input", renderExpenses);
    document.getElementById("expenseCategoryFilter").addEventListener("change", renderExpenses);
    document.getElementById("expenseSortSelect").addEventListener("change", renderExpenses);

    // Form: Add / Edit Transaction (Income or Expense)
    document.getElementById("transactionForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("txId").value;
      const title = document.getElementById("txTitle").value.trim();
      const amount = round2(parseFloat(document.getElementById("txAmount").value));
      const category = document.getElementById("txCategory").value;
      const date = document.getElementById("txDate").value;

      if (!title || isNaN(amount) || amount <= 0 || !date) {
        showToast("Please enter a valid title, amount (RM), category, and date.", "error");
        return;
      }

      const txData = {
        id: id || `tx-${Date.now()}`,
        type: modalTxType,
        title,
        category,
        amount,
        date,
      };

      if (modalTxType === "income") {
        txData.status = document.getElementById("txStatus").value;
      } else {
        txData.payment = document.getElementById("txPayment").value;
      }

      if (id) {
        state.transactions = state.transactions.map((t) => (t.id === id ? txData : t));
        showToast(`${modalTxType === "income" ? "Income" : "Expense"} updated. Dashboard recalculated.`, "success");
      } else {
        state.transactions.push(txData);
        showToast(`${modalTxType === "income" ? "Income" : "Expense"} added (${formatMoney(amount)}).`, "success");
      }

      // Always switch to the transaction's month so it appears immediately
      if (/^\d{4}-\d{2}/.test(date)) {
        state.selectedMonth = date.slice(0, 7);
      }

      saveState();
      updateMonthSwitcherUI();
      closeModal("transactionModal");
      renderCurrentSection();
    });

    // Form: Add / Edit Goal
    document.getElementById("goalForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("goalId").value;
      const name = document.getElementById("goalName").value.trim();
      const target = round2(parseFloat(document.getElementById("goalTarget").value));
      const current = round2(parseFloat(document.getElementById("goalCurrent").value));
      const deadline = document.getElementById("goalDeadline").value;
      const category = document.getElementById("goalCategory").value;

      if (!name || isNaN(target) || target <= 0 || isNaN(current) || current < 0) {
        showToast("Please enter valid RM goal amounts.", "error");
        return;
      }

      const goalData = {
        id: id || `goal-${Date.now()}`,
        name,
        target,
        current,
        deadline,
        category,
      };

      if (id) {
        state.goals = state.goals.map((g) => (g.id === id ? goalData : g));
        showToast("Savings goal updated.", "success");
      } else {
        state.goals.push(goalData);
        showToast("New savings goal created!", "success");
      }

      saveState();
      closeModal("goalModal");
      renderSavings();
    });

    // Form: Contribute to Goal
    document.getElementById("contributeForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("contributeGoalId").value;
      const amount = round2(parseFloat(document.getElementById("contributeAmount").value));
      if (isNaN(amount) || amount <= 0) {
        showToast("Enter a valid positive RM amount.", "error");
        return;
      }

      const goal = state.goals.find((g) => g.id === id);
      if (!goal) return;
      goal.current = round2(goal.current + amount);
      saveState();
      closeModal("contributeModal");
      renderSavings();
      showToast(`Added ${formatMoney(amount)} to "${goal.name}".`, "success");
    });

    // Live allocation calculation inside budget modal
    document.getElementById("monthlyLimitInput").addEventListener("input", updateBudgetAllocationSummary);
    document.getElementById("budgetFormFields").addEventListener("input", updateBudgetAllocationSummary);
    document.getElementById("matchLimitToSumBtn").addEventListener("click", () => {
      let sum = 0;
      document.querySelectorAll("[data-budget-cat]").forEach((input) => {
        const v = parseFloat(input.value);
        if (!isNaN(v) && v >= 0) sum += v;
      });
      document.getElementById("monthlyLimitInput").value = round2(sum).toFixed(2);
      updateBudgetAllocationSummary();
    });

    // Form: Update Single Category Budget
    document.getElementById("categoryBudgetForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const cat = document.getElementById("singleBudgetCategory").value;
      const val = round2(parseFloat(document.getElementById("singleBudgetAmount").value));
      if (!cat || isNaN(val) || val < 0) {
        showToast("Please enter a valid RM budget amount.", "error");
        return;
      }
      state.budgets[cat] = val;
      saveState();
      closeModal("categoryBudgetModal");
      renderCurrentSection();
      showToast(`${cat} budget updated to ${formatMoney(val)}.`, "success");
    });

    // Form: Update Monthly Budget Plan
    document.getElementById("budgetForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const limitVal = round2(parseFloat(document.getElementById("monthlyLimitInput").value));
      if (isNaN(limitVal) || limitVal < 0) {
        showToast("Please enter a valid overall monthly spending limit (RM).", "error");
        return;
      }
      state.monthlyLimit = limitVal;
      document.querySelectorAll("[data-budget-cat]").forEach((input) => {
        const cat = input.dataset.budgetCat;
        const val = round2(parseFloat(input.value));
        if (!isNaN(val) && val >= 0) {
          state.budgets[cat] = val;
        }
      });
      saveState();
      closeModal("budgetModal");
      renderCurrentSection();
      showToast("Monthly budget plan (RM) saved.", "success");
    });
  }

  /* ==================== INIT ==================== */
  document.addEventListener("DOMContentLoaded", () => {
    populateFilterDropdowns();
    updateMonthSwitcherUI();
    bindEvents();
    renderDashboard();
  });
})();
