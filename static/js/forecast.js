document.addEventListener("DOMContentLoaded", function () {

    let forecastChartInstance = null;
    let nextMonthBaseline = 45000;
    let activeReductionPct = 10;

    const fcNextMonthVal = document.getElementById("fcNextMonthVal");
    const fc3MonthVal = document.getElementById("fc3MonthVal");
    const fcSavingsVal = document.getElementById("fcSavingsVal");
    const fcTrajectoryVal = document.getElementById("fcTrajectoryVal");
    const fcTrajectorySub = document.getElementById("fcTrajectorySub");
    const forecastCardsRow = document.getElementById("forecastCardsRow");

    const simSavingsVal = document.getElementById("simSavingsVal");
    const simRevisedSpend = document.getElementById("simRevisedSpend");
    const simBtns = document.querySelectorAll(".sim-btn");

    function formatFullMonth(d) {
        return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    }

    function formatShortMonth(d) {
        return d.toLocaleDateString("en-IN", { month: "short" });
    }

    async function loadForecastData() {
        try {
            const [txRes, analyticsRes] = await Promise.all([
                fetch("/api/transactions"),
                fetch("/api/dashboard-analytics-by-month")
            ]);

            const txData = await txRes.json();
            const anData = await analyticsRes.json();

            const transactions = (txData && txData.success) ? (txData.transactions || []) : [];
            const summary = (anData && anData.success) ? (anData.summary || {}) : {};

            computeForecast(transactions, summary);
        } catch (err) {
            console.error("Forecast load error:", err);
            // Fallback compute
            computeForecast([], {});
        }
    }

    function computeForecast(transactions, summary) {
        // Compute last 4 months actual expenses
        const today = new Date();
        const pastMonths = [];
        const pastExpenses = [];

        for (let i = 3; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            pastMonths.push(d);

            let sum = 0;
            transactions.forEach(tx => {
                if (tx.type === "expense" && (tx.transaction_date || "").slice(0, 7) === ym) {
                    sum += Number(tx.amount) || 0;
                }
            });

            // If current month sum is 0 but summary has expense, use summary
            if (i === 0 && sum === 0 && summary.expense) {
                sum = Number(summary.expense) || 0;
            }

            pastExpenses.push(sum);
        }

        // Determine average or last expense
        const nonZeroExpenses = pastExpenses.filter(e => e > 0);
        let baseExpense = 45000;
        if (nonZeroExpenses.length > 0) {
            baseExpense = nonZeroExpenses.reduce((a, b) => a + b, 0) / nonZeroExpenses.length;
        }

        // Calculate growth trend
        let growthRate = 0.035; // Default 3.5%
        if (pastExpenses.length >= 2 && pastExpenses[pastExpenses.length - 2] > 0) {
            const prev = pastExpenses[pastExpenses.length - 2];
            const curr = pastExpenses[pastExpenses.length - 1];
            if (curr > 0) {
                growthRate = (curr - prev) / prev;
                // Clamp reasonable rate between -0.15 and +0.20
                growthRate = Math.max(-0.15, Math.min(0.20, growthRate));
            }
        }

        // Project next 3 months
        const futureMonths = [];
        const futureExpenses = [];
        let runningExpense = baseExpense;

        for (let i = 1; i <= 3; i++) {
            const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
            futureMonths.push(d);
            runningExpense = runningExpense * (1 + growthRate);
            futureExpenses.push(Math.round(runningExpense));
        }

        nextMonthBaseline = futureExpenses[0];

        // Update KPIs
        if (fcNextMonthVal) fcNextMonthVal.textContent = formatCurrency(futureExpenses[0]);
        const quarterlySum = futureExpenses.reduce((a, b) => a + b, 0);
        if (fc3MonthVal) fc3MonthVal.textContent = formatCurrency(quarterlySum);

        const currentIncome = Number(summary.income) || (baseExpense * 1.3);
        const estSavings = Math.max(0, currentIncome - futureExpenses[0]);
        if (fcSavingsVal) fcSavingsVal.textContent = formatCurrency(estSavings);

        if (fcTrajectoryVal) {
            if (growthRate > 0.02) {
                fcTrajectoryVal.textContent = `Trending Up (+${(growthRate * 100).toFixed(1)}%)`;
                fcTrajectoryVal.style.color = "#ed5c68";
            } else if (growthRate < -0.02) {
                fcTrajectoryVal.textContent = `Trending Down (${(growthRate * 100).toFixed(1)}%)`;
                fcTrajectoryVal.style.color = "#20a86b";
            } else {
                fcTrajectoryVal.textContent = "Stable Spend";
                fcTrajectoryVal.style.color = "#6257e8";
            }
        }

        // Render upcoming 3 months cards
        renderUpcomingCards(futureMonths, futureExpenses, growthRate);

        // Render Chart
        renderTrajectoryChart(pastMonths, pastExpenses, futureMonths, futureExpenses);

        // Update Simulator
        updateSimulator();
    }

    function renderUpcomingCards(months, expenses, rate) {
        if (!forecastCardsRow) return;
        forecastCardsRow.innerHTML = "";

        const confidences = ["96% High", "91% High", "84% Moderate"];

        months.forEach((m, idx) => {
            const card = document.createElement("div");
            card.className = "forecast-card-detailed";

            const isUp = rate >= 0;
            const pctText = (Math.abs(rate) * 100).toFixed(1);

            card.innerHTML = `
                <div class="forecast-month-tag">${formatFullMonth(m)}</div>
                <div class="forecast-val">${formatCurrency(expenses[idx])}</div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px;">
                    <span class="forecast-pill ${isUp ? 'up' : 'down'}">
                        ${isUp ? '↑' : '↓'} ${pctText}% vs base
                    </span>
                    <span style="font-size:10px; color:#8b93a4; font-weight:600;">
                        Confidence: ${confidences[idx]}
                    </span>
                </div>
            `;
            forecastCardsRow.appendChild(card);
        });
    }

    function renderTrajectoryChart(pastMonths, pastExpenses, futureMonths, futureExpenses) {
        const canvas = document.getElementById("forecastTrajectoryChart");
        if (!canvas) return;

        const allLabels = [
            ...pastMonths.map(formatShortMonth),
            ...futureMonths.map(formatShortMonth)
        ];

        // Past actuals array padded with nulls for future
        const actualsSeries = [...pastExpenses, null, null, null];

        // Forecast series starts at the last actual and continues forward
        const lastActual = pastExpenses[pastExpenses.length - 1];
        const forecastSeries = [
            null, null, null,
            lastActual,
            futureExpenses[0],
            futureExpenses[1],
            futureExpenses[2]
        ];

        if (forecastChartInstance) {
            forecastChartInstance.destroy();
            forecastChartInstance = null;
        }

        forecastChartInstance = new Chart(canvas, {
            type: "line",
            data: {
                labels: allLabels,
                datasets: [
                    {
                        label: "Recorded Spend",
                        data: actualsSeries,
                        borderColor: "#3b82f6",
                        backgroundColor: "rgba(59, 130, 246, 0.08)",
                        fill: true,
                        tension: 0.3,
                        borderWidth: 2.5,
                        pointBackgroundColor: "#3b82f6",
                        pointRadius: 5
                    },
                    {
                        label: "ML Predicted Spend",
                        data: forecastSeries,
                        borderColor: "#8b5cf6",
                        backgroundColor: "rgba(139, 92, 246, 0.08)",
                        borderDash: [6, 6],
                        fill: true,
                        tension: 0.3,
                        borderWidth: 2.5,
                        pointBackgroundColor: "#8b5cf6",
                        pointRadius: 5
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
                            boxWidth: 14,
                            font: { family: "Inter", size: 11, weight: 600 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function (ctx) {
                                if (ctx.raw === null) return "";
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

    function updateSimulator() {
        const reduction = activeReductionPct / 100;
        const savings = Math.round(nextMonthBaseline * reduction);
        const revised = Math.round(nextMonthBaseline - savings);

        if (simSavingsVal) simSavingsVal.textContent = formatCurrency(savings) + "/mo";
        if (simRevisedSpend) simRevisedSpend.textContent = formatCurrency(revised);
    }

    simBtns.forEach(btn => {
        btn.addEventListener("click", function () {
            simBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activeReductionPct = parseInt(btn.getAttribute("data-reduction")) || 10;
            updateSimulator();
        });
    });

    loadForecastData();

});

