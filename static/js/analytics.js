document.addEventListener("DOMContentLoaded", function () {

    let cashFlowChartInstance = null;
    let doughnutChartInstance = null;
    let currentSelectedMonth = null;
    let allTransactions = [];

    const monthSelect = document.getElementById("analyticsMonthSelect");
    const periodSelect = document.getElementById("analyticsPeriod");

    const anIncomeEl = document.getElementById("anIncome");
    const anExpenseEl = document.getElementById("anExpense");
    const anSavingsEl = document.getElementById("anSavings");
    const anSavingsRateEl = document.getElementById("anSavingsRate");
    const anIncomeChangeEl = document.getElementById("anIncomeChange");
    const anExpenseChangeEl = document.getElementById("anExpenseChange");
    const anTotalExpenseEl = document.getElementById("analyticsTotalExpense");
    const anCategoryListEl = document.getElementById("analyticsCategoryList");
    const anMonthlyTableBody = document.getElementById("analyticsMonthlyTableBody");
    const anBreakdownMonthText = document.getElementById("anBreakdownMonthText");

    const categoryColors = {
        "Food": "#6257e8",
        "Shopping": "#ef6f9b",
        "Transport": "#38a9e8",
        "Bills": "#f3b63f",
        "Entertainment": "#9b6cff",
        "Education": "#4338ca",
        "Healthcare": "#2fb879",
        "Salary": "#20a86b",
        "Other": "#8b93a4"
    };

    function getCurrentYearMonth() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}`;
    }

    function formatMonthLabel(ym) {
        if (!ym) return "-";
        const [y, m] = ym.split("-");
        const d = new Date(parseInt(y), parseInt(m) - 1, 1);
        return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    }

    function formatFullMonth(ym) {
        if (!ym) return "-";
        const [y, m] = ym.split("-");
        const d = new Date(parseInt(y), parseInt(m) - 1, 1);
        return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    }

    // Populate month options
    function initMonthSelector() {
        if (!monthSelect) return;
        const today = new Date();
        monthSelect.innerHTML = "";

        for (let i = 0; i < 12; i++) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const opt = document.createElement("option");
            opt.value = ym;
            opt.textContent = d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
            monthSelect.appendChild(opt);
        }

        currentSelectedMonth = monthSelect.options[0].value;
        monthSelect.value = currentSelectedMonth;

        monthSelect.addEventListener("change", function () {
            currentSelectedMonth = monthSelect.value;
            loadAnalyticsData(currentSelectedMonth);
        });
    }

    // Load data
    async function loadAnalyticsData(month) {
        try {
            const [analyticsRes, txRes] = await Promise.all([
                fetch(`/api/dashboard-analytics-by-month?month=${encodeURIComponent(month)}`),
                fetch("/api/transactions")
            ]);

            const data = await analyticsRes.json();
            const txData = await txRes.json();

            if (txData && txData.success) {
                allTransactions = txData.transactions || [];
            }

            if (data && data.success) {
                updateKPIs(data);
                renderDoughnutChart(data.expense_breakdown || []);
                renderCategoryList(data.expense_breakdown || []);
                buildMultiMonthCashFlow(data.cash_flow || []);
                renderMonthlyTable();
            }
        } catch (err) {
            console.error("Error loading analytics data:", err);
        }
    }

    // Update KPI cards
    function updateKPIs(data) {
        const summary = data.summary || {};
        const inc = Number(summary.income) || 0;
        const exp = Number(summary.expense) || 0;
        const savings = inc - exp;
        const rate = Number(summary.savings_rate) || (inc > 0 ? ((savings / inc) * 100) : 0);

        if (anIncomeEl) anIncomeEl.textContent = formatCurrency(inc);
        if (anExpenseEl) anExpenseEl.textContent = formatCurrency(exp);
        if (anSavingsEl) {
            anSavingsEl.textContent = formatCurrency(savings);
            anSavingsEl.style.color = savings >= 0 ? "#20a86b" : "#ed5c68";
        }
        if (anSavingsRateEl) anSavingsRateEl.textContent = rate.toFixed(1) + "%";

        if (anIncomeChangeEl) {
            const ch = Number(summary.income_change) || 0;
            anIncomeChangeEl.textContent = `${ch >= 0 ? '↑' : '↓'} ${Math.abs(ch).toFixed(1)}% vs last month`;
            anIncomeChangeEl.className = ch >= 0 ? "positive" : "negative";
        }

        if (anExpenseChangeEl) {
            const ch = Number(summary.expense_change) || 0;
            anExpenseChangeEl.textContent = `${ch >= 0 ? '↑' : '↓'} ${Math.abs(ch).toFixed(1)}% vs last month`;
            anExpenseChangeEl.className = ch > 0 ? "negative" : "positive";
        }

        if (anBreakdownMonthText) {
            anBreakdownMonthText.textContent = `${formatFullMonth(currentSelectedMonth)} allocation`;
        }
    }

    // Render Doughnut Chart
    function renderDoughnutChart(breakdown) {
        const canvas = document.getElementById("analyticsDoughnutChart");
        if (!canvas) return;

        let total = 0;
        const labels = [];
        const values = [];
        const colors = [];

        breakdown.forEach(item => {
            const amt = Number(item.amount) || 0;
            if (amt > 0) {
                total += amt;
                labels.push(item.category);
                values.push(amt);
                colors.push(categoryColors[item.category] || "#94a3b8");
            }
        });

        if (anTotalExpenseEl) {
            anTotalExpenseEl.textContent = formatCurrency(total);
        }

        if (doughnutChartInstance) {
            doughnutChartInstance.destroy();
            doughnutChartInstance = null;
        }

        if (values.length === 0) {
            labels.push("No Expenses");
            values.push(1);
            colors.push("#e2e8f0");
        }

        doughnutChartInstance = new Chart(canvas, {
            type: "doughnut",
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors,
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "75%",
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function (ctx) {
                                return ` ${ctx.label}: ${formatCurrency(ctx.raw)}`;
                            }
                        }
                    }
                }
            }
        });
    }

    // Render Category list with progress bars
    function renderCategoryList(breakdown) {
        if (!anCategoryListEl) return;
        anCategoryListEl.innerHTML = "";

        const total = breakdown.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

        if (breakdown.length === 0 || total === 0) {
            anCategoryListEl.innerHTML = `<p style="text-align:center; color:#9aa1af; font-size:11px; padding:15px;">No expenses for this month.</p>`;
            return;
        }

        breakdown.sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));

        breakdown.forEach(item => {
            const amt = Number(item.amount) || 0;
            if (amt <= 0) return;
            const pct = total > 0 ? ((amt / total) * 100).toFixed(1) : 0;
            const color = categoryColors[item.category] || "#94a3b8";

            const row = document.createElement("div");
            row.className = "category-bar-row";
            row.innerHTML = `
                <div class="category-bar-header">
                    <span style="font-weight:600; color:#374151;">${item.category}</span>
                    <span><strong>${formatCurrency(amt)}</strong> (${pct}%)</span>
                </div>
                <div class="category-bar-track">
                    <div class="category-bar-fill" style="width: ${pct}%; background: ${color};"></div>
                </div>
            `;
            anCategoryListEl.appendChild(row);
        });
    }

    // Render Cash Flow Line Chart
    function buildMultiMonthCashFlow(apiCashFlow) {
        const canvas = document.getElementById("analyticsCashFlowChart");
        if (!canvas) return;

        // Group all transactions by month
        const monthsCount = periodSelect ? parseInt(periodSelect.value) || 6 : 6;
        const monthlyData = {};

        // Generate past N months keys
        const today = new Date();
        const monthKeys = [];
        for (let i = monthsCount - 1; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            monthKeys.push(ym);
            monthlyData[ym] = { income: 0, expense: 0 };
        }

        // Fill from all transactions if available, else from apiCashFlow
        if (allTransactions.length > 0) {
            allTransactions.forEach(tx => {
                const ym = (tx.transaction_date || "").slice(0, 7);
                if (monthlyData[ym]) {
                    const amt = Number(tx.amount) || 0;
                    if (tx.type === "income") monthlyData[ym].income += amt;
                    else monthlyData[ym].expense += amt;
                }
            });
        } else if (Array.isArray(apiCashFlow)) {
            apiCashFlow.forEach(item => {
                if (monthlyData[item.month]) {
                    monthlyData[item.month].income = Number(item.income) || 0;
                    monthlyData[item.month].expense = Number(item.expense) || 0;
                }
            });
        }

        const labels = monthKeys.map(formatMonthLabel);
        const incomeValues = monthKeys.map(k => monthlyData[k].income);
        const expenseValues = monthKeys.map(k => monthlyData[k].expense);

        if (cashFlowChartInstance) {
            cashFlowChartInstance.destroy();
            cashFlowChartInstance = null;
        }

        cashFlowChartInstance = new Chart(canvas, {
            type: "line",
            data: {
                labels: labels,
                datasets: [
                    {
                        label: "Income",
                        data: incomeValues,
                        borderColor: "#20a86b",
                        backgroundColor: "rgba(32, 168, 107, 0.08)",
                        fill: true,
                        tension: 0.35,
                        borderWidth: 2.5,
                        pointBackgroundColor: "#20a86b",
                        pointRadius: 4
                    },
                    {
                        label: "Expenses",
                        data: expenseValues,
                        borderColor: "#6257e8",
                        backgroundColor: "rgba(98, 87, 232, 0.08)",
                        fill: true,
                        tension: 0.35,
                        borderWidth: 2.5,
                        pointBackgroundColor: "#6257e8",
                        pointRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "top",
                        labels: {
                            boxWidth: 12,
                            font: { family: "Inter", size: 11, weight: 600 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function (ctx) {
                                return ` ${ctx.dataset.label}: ${formatCurrency(ctx.raw)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { font: { family: "Inter", size: 11 } }
                    },
                    y: {
                        grid: { color: "#edf0f5" },
                        ticks: {
                            font: { family: "Inter", size: 10 },
                            callback: function (val) {
                                return "₹" + val.toLocaleString("en-IN");
                            }
                        }
                    }
                }
            }
        });
    }

    // Monthly Summary Table
    function renderMonthlyTable() {
        if (!anMonthlyTableBody) return;
        anMonthlyTableBody.innerHTML = "";

        const today = new Date();
        const months = [];
        for (let i = 0; i < 6; i++) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
        }

        months.forEach(ym => {
            let inc = 0;
            let exp = 0;

            allTransactions.forEach(tx => {
                if ((tx.transaction_date || "").slice(0, 7) === ym) {
                    const amt = Number(tx.amount) || 0;
                    if (tx.type === "income") inc += amt;
                    else exp += amt;
                }
            });

            const net = inc - exp;
            const rate = inc > 0 ? ((net / inc) * 100) : 0;
            const statusClass = net >= 0 ? "positive" : "negative";
            const statusText = net >= 0 ? "Surplus" : "Deficit";

            const row = document.createElement("tr");
            row.innerHTML = `
                <td><strong>${formatFullMonth(ym)}</strong></td>
                <td style="color:#20a86b; font-weight:600;">${formatCurrency(inc)}</td>
                <td style="color:#ed5c68; font-weight:600;">${formatCurrency(exp)}</td>
                <td style="font-weight:700;" class="${statusClass}">${formatCurrency(net)}</td>
                <td>${rate.toFixed(1)}%</td>
                <td>
                    <span class="badge" style="background:${net >= 0 ? '#dcfce7' : '#fee2e2'}; color:${net >= 0 ? '#16a34a' : '#dc2626'};">
                        ${statusText}
                    </span>
                </td>
            `;
            anMonthlyTableBody.appendChild(row);
        });
    }

    if (periodSelect) {
        periodSelect.addEventListener("change", function () {
            buildMultiMonthCashFlow();
        });
    }

    // Listen for new transactions
    window.addEventListener("transaction-added", function () {
        loadAnalyticsData(currentSelectedMonth || getCurrentYearMonth());
    });

    initMonthSelector();
    loadAnalyticsData(currentSelectedMonth || getCurrentYearMonth());

});

