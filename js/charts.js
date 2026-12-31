/* BudgetBuddy — Chart.js Visualization Manager */
(function () {
  window.BudgetBuddy = window.BudgetBuddy || {};

  const instances = {};

  function destroyChart(key) {
    if (instances[key]) {
      instances[key].destroy();
      delete instances[key];
    }
  }

  function showFallback(canvasId, message) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !canvas.parentElement) return;
    canvas.style.display = "none";
    let fallback = canvas.parentElement.querySelector(".chart-fallback");
    if (!fallback) {
      fallback = document.createElement("div");
      fallback.className = "chart-fallback";
      canvas.parentElement.appendChild(fallback);
    }
    fallback.textContent = message;
  }

  function clearFallback(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !canvas.parentElement) return;
    canvas.style.display = "";
    const fallback = canvas.parentElement.querySelector(".chart-fallback");
    if (fallback) fallback.remove();
  }

  function chartReady(canvasId) {
    if (typeof Chart === "undefined") {
      showFallback(
        canvasId,
        "Chart.js could not be loaded. Check your internet connection to view interactive charts."
      );
      return false;
    }
    clearFallback(canvasId);
    return true;
  }

  function applyGlobalDefaults() {
    if (typeof Chart === "undefined") return;
    Chart.defaults.font.family = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    Chart.defaults.color = "#64748b";
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.boxWidth = 8;
    Chart.defaults.plugins.legend.labels.boxHeight = 8;
  }

  function renderDashboardCashFlow(labels, incomeSeries, expenseSeries, formatMoney) {
    const canvasId = "dashCashFlowChart";
    if (!chartReady(canvasId)) return;
    applyGlobalDefaults();
    destroyChart(canvasId);

    const ctx = document.getElementById(canvasId).getContext("2d");
    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Income",
            data: incomeSeries,
            backgroundColor: "#2563eb",
            hoverBackgroundColor: "#1d4ed8",
            borderRadius: 7,
            borderSkipped: false,
            barPercentage: 0.72,
            categoryPercentage: 0.62,
          },
          {
            label: "Expenses",
            data: expenseSeries,
            backgroundColor: "#cbd5e1",
            hoverBackgroundColor: "#94a3b8",
            borderRadius: 7,
            borderSkipped: false,
            barPercentage: 0.72,
            categoryPercentage: 0.62,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "top",
            align: "end",
            labels: { padding: 16, font: { weight: 600, size: 12 } },
          },
          tooltip: {
            backgroundColor: "#0b1f3a",
            padding: 12,
            cornerRadius: 10,
            titleFont: { weight: 700 },
            callbacks: {
              label: (item) => ` ${item.dataset.label}: ${formatMoney(item.parsed.y)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { weight: 600, size: 12 } },
          },
          y: {
            beginAtZero: true,
            border: { display: false, dash: [4, 4] },
            grid: { color: "#e9eef5" },
            ticks: {
              maxTicksLimit: 6,
              callback: (v) => formatMoney(v, true),
            },
          },
        },
      },
    });
  }

  function renderExpenseDoughnut(entries, formatMoney) {
    const canvasId = "dashExpenseDoughnut";
    if (!chartReady(canvasId)) return;
    applyGlobalDefaults();
    destroyChart(canvasId);

    const hasData = entries.length > 0;
    const labels = hasData ? entries.map((e) => e.category) : ["No expenses"];
    const values = hasData ? entries.map((e) => e.amount) : [1];
    const colors = hasData ? entries.map((e) => e.color) : ["#e2e8f0"];

    const ctx = document.getElementById(canvasId).getContext("2d");
    instances[canvasId] = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderWidth: 2,
            borderColor: "#ffffff",
            hoverOffset: hasData ? 6 : 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: hasData,
            backgroundColor: "#0b1f3a",
            padding: 11,
            cornerRadius: 10,
            callbacks: {
              label: (item) => {
                const total = values.reduce((a, b) => a + b, 0);
                const pct = total ? ((item.parsed / total) * 100).toFixed(1) : 0;
                return ` ${item.label}: ${formatMoney(item.parsed)} (${pct}%)`;
              },
            },
          },
        },
      },
    });
  }

  function renderReportTrend(labels, incomeSeries, expenseSeries, savingsSeries, formatMoney) {
    const canvasId = "reportTrendChart";
    if (!chartReady(canvasId)) return;
    applyGlobalDefaults();
    destroyChart(canvasId);

    const ctx = document.getElementById(canvasId).getContext("2d");
    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Income",
            data: incomeSeries,
            backgroundColor: "#2563eb",
            borderRadius: 6,
            order: 2,
          },
          {
            label: "Expenses",
            data: expenseSeries,
            backgroundColor: "#cbd5e1",
            borderRadius: 6,
            order: 2,
          },
          {
            type: "line",
            label: "Net Savings",
            data: savingsSeries,
            borderColor: "#0284c7",
            backgroundColor: "rgba(2, 132, 199, 0.14)",
            borderWidth: 3,
            pointBackgroundColor: "#ffffff",
            pointBorderColor: "#0284c7",
            pointBorderWidth: 2.5,
            pointRadius: 5,
            pointHoverRadius: 7,
            tension: 0.35,
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "top",
            align: "end",
            labels: { padding: 16, font: { weight: 600, size: 12 } },
          },
          tooltip: {
            backgroundColor: "#0b1f3a",
            padding: 12,
            cornerRadius: 10,
            callbacks: {
              label: (item) => ` ${item.dataset.label}: ${formatMoney(item.parsed.y)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { weight: 600 } },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: "#e9eef5" },
            ticks: {
              callback: (v) => formatMoney(v, true),
            },
          },
        },
      },
    });
  }

  function renderReportCategoryComparison(categories, spentSeries, budgetSeries, formatMoney) {
    const canvasId = "reportCategoryChart";
    if (!chartReady(canvasId)) return;
    applyGlobalDefaults();
    destroyChart(canvasId);

    const ctx = document.getElementById(canvasId).getContext("2d");
    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: categories,
        datasets: [
          {
            label: "Spent",
            data: spentSeries,
            backgroundColor: "#2563eb",
            borderRadius: 5,
          },
          {
            label: "Budget Limit",
            data: budgetSeries,
            backgroundColor: "#dbeafe",
            borderRadius: 5,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "top",
            align: "end",
            labels: { padding: 12, font: { weight: 600, size: 12 } },
          },
          tooltip: {
            backgroundColor: "#0b1f3a",
            padding: 11,
            cornerRadius: 10,
            callbacks: {
              label: (item) => ` ${item.dataset.label}: ${formatMoney(item.parsed.x)}`,
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: "#e9eef5" },
            ticks: {
              maxTicksLimit: 5,
              callback: (v) => formatMoney(v, true),
            },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 11.5, weight: 600 } },
          },
        },
      },
    });
  }

  function renderReportSavingsGrowth(labels, cumulativeSeries, formatMoney) {
    const canvasId = "reportSavingsGrowthChart";
    if (!chartReady(canvasId)) return;
    applyGlobalDefaults();
    destroyChart(canvasId);

    const ctx = document.getElementById(canvasId).getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 260);
    gradient.addColorStop(0, "rgba(37, 99, 235, 0.28)");
    gradient.addColorStop(1, "rgba(37, 99, 235, 0.01)");

    instances[canvasId] = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Cumulative Savings",
            data: cumulativeSeries,
            borderColor: "#1d4ed8",
            backgroundColor: gradient,
            borderWidth: 3,
            fill: true,
            tension: 0.38,
            pointBackgroundColor: "#ffffff",
            pointBorderColor: "#1d4ed8",
            pointBorderWidth: 2.5,
            pointRadius: 5,
            pointHoverRadius: 7,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#0b1f3a",
            padding: 11,
            cornerRadius: 10,
            callbacks: {
              label: (item) => ` Saved Total: ${formatMoney(item.parsed.y)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { weight: 600 } },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: "#e9eef5" },
            ticks: {
              maxTicksLimit: 6,
              callback: (v) => formatMoney(v, true),
            },
          },
        },
      },
    });
  }

  window.BudgetBuddy.charts = {
    renderDashboardCashFlow,
    renderExpenseDoughnut,
    renderReportTrend,
    renderReportCategoryComparison,
    renderReportSavingsGrowth,
  };
})();
