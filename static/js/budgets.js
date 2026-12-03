document.addEventListener("DOMContentLoaded", function () {

    const bgCurrentMonthName = document.getElementById("bgCurrentMonthName");
    const bgUsedDisplay = document.getElementById("bgUsedDisplay");
    const bgTotalDisplay = document.getElementById("bgTotalDisplay");
    const bgRemainingDisplay = document.getElementById("bgRemainingDisplay");
    const bgProgressBarLg = document.getElementById("bgProgressBarLg");
    const bgPercentageBadge = document.getElementById("bgPercentageBadge");
    const bgHealthStatus = document.getElementById("bgHealthStatus");
    const bgDailyAllowance = document.getElementById("bgDailyAllowance");
    const bgDaysRemaining = document.getElementById("bgDaysRemaining");
    const bgRecommendation = document.getElementById("bgRecommendation");
    const bgWarningBanner = document.getElementById("bgWarningBanner");
    const bgWarningText = document.getElementById("bgWarningText");
    const bgCategoryList = document.getElementById("bgCategoryList");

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

    function getCurrentMonthString() {
        const now = new Date();
        return now.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    }

    function getDaysRemainingInMonth() {
        const now = new Date();
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return Math.max(1, lastDay.getDate() - now.getDate());
    }

    async function loadBudgetData() {
        try {
            const [budgetRes, analyticsRes] = await Promise.all([
                fetch("/api/budget"),
                fetch("/api/dashboard-analytics-by-month")
            ]);

            const budgetData = await budgetRes.json();
            const analyticsData = await analyticsRes.json();

            const budget = (budgetData && budgetData.success && budgetData.budget) ? budgetData.budget : {};
            const summary = (analyticsData && analyticsData.success && analyticsData.summary) ? analyticsData.summary : {};
            const breakdown = (analyticsData && analyticsData.success && analyticsData.expense_breakdown) ? analyticsData.expense_breakdown : [];

            renderBudgetView(budget, summary, breakdown);
        } catch (err) {
            console.error("Budget load error:", err);
        }
    }

    function renderBudgetView(budget, summary, breakdown) {
        if (bgCurrentMonthName) {
            bgCurrentMonthName.textContent = `${getCurrentMonthString()} Spending Limit`;
        }

        const budgetLimit = Number(budget.amount) || 0;
        const usedAmount = Number(summary.expense) || 0;
        const remaining = budgetLimit - usedAmount;
        const daysLeft = getDaysRemainingInMonth();

        // Update prefill input if modal input exists
        const modalInput = document.getElementById("budgetAmount");
        if (modalInput && budgetLimit > 0) {
            modalInput.value = budgetLimit;
        }

        if (bgUsedDisplay) bgUsedDisplay.textContent = formatCurrency(usedAmount);
        if (bgTotalDisplay) bgTotalDisplay.textContent = formatCurrency(budgetLimit);

        if (bgDaysRemaining) {
            bgDaysRemaining.textContent = `${daysLeft} days left`;
        }

        if (budgetLimit <= 0) {
            // No budget set yet
            if (bgRemainingDisplay) {
                bgRemainingDisplay.textContent = "₹0";
                bgRemainingDisplay.style.color = "#8b93a4";
            }
            if (bgProgressBarLg) {
                bgProgressBarLg.style.width = "0%";
                bgProgressBarLg.className = "budget-progress-bar-lg";
            }
            if (bgPercentageBadge) bgPercentageBadge.textContent = "No budget configured";
            if (bgHealthStatus) {
                bgHealthStatus.textContent = "● Not Set";
                bgHealthStatus.className = "negative";
            }
            if (bgDailyAllowance) bgDailyAllowance.textContent = "Set budget first";
            if (bgRecommendation) bgRecommendation.textContent = "Set monthly target";

            if (bgWarningBanner) {
                bgWarningBanner.style.display = "flex";
                if (bgWarningText) {
                    bgWarningText.textContent = "You have not configured a spending limit for this month yet. Click 'Manage Budget' to get started!";
                }
            }
        } else {
            // Budget is configured
            const pct = Math.min(100, Math.round((usedAmount / budgetLimit) * 100));
            const actualPct = ((usedAmount / budgetLimit) * 100).toFixed(1);

            if (bgRemainingDisplay) {
                bgRemainingDisplay.textContent = formatCurrency(Math.max(0, remaining));
                bgRemainingDisplay.style.color = remaining >= 0 ? "#20a86b" : "#dc2626";
            }

            if (bgProgressBarLg) {
                bgProgressBarLg.style.width = `${pct}%`;
                if (pct >= 90 || remaining < 0) {
                    bgProgressBarLg.className = "budget-progress-bar-lg danger";
                } else if (pct >= 70) {
                    bgProgressBarLg.className = "budget-progress-bar-lg warning";
                } else {
                    bgProgressBarLg.className = "budget-progress-bar-lg";
                }
            }

            if (bgPercentageBadge) {
                bgPercentageBadge.textContent = `${actualPct}% utilized (${formatCurrency(usedAmount)} spent)`;
            }

            // Health Status & Daily Allowance
            if (remaining < 0) {
                if (bgHealthStatus) {
                    bgHealthStatus.textContent = "● Budget Exceeded!";
                    bgHealthStatus.className = "negative";
                }
                if (bgDailyAllowance) {
                    bgDailyAllowance.textContent = "₹0 / day";
                    bgDailyAllowance.style.color = "#dc2626";
                }
                if (bgRecommendation) bgRecommendation.textContent = "Freeze discretionary spend";

                if (bgWarningBanner) {
                    bgWarningBanner.style.display = "flex";
                    if (bgWarningText) {
                        bgWarningText.textContent = `Warning: You have exceeded your monthly limit by ${formatCurrency(Math.abs(remaining))}. Avoid non-essential expenses!`;
                    }
                }
            } else if (pct >= 85) {
                if (bgHealthStatus) {
                    bgHealthStatus.textContent = "● Near Limit (>85%)";
                    bgHealthStatus.style.color = "#f59e0b";
                }
                const daily = Math.round(remaining / daysLeft);
                if (bgDailyAllowance) bgDailyAllowance.textContent = `${formatCurrency(daily)} / day`;
                if (bgRecommendation) bgRecommendation.textContent = "Spend cautiously";

                if (bgWarningBanner) {
                    bgWarningBanner.style.display = "flex";
                    if (bgWarningText) {
                        bgWarningText.textContent = `Alert: Over 85% of your budget has been utilized with ${daysLeft} days remaining. Daily safe spend: ${formatCurrency(daily)}.`;
                    }
                }
            } else {
                if (bgHealthStatus) {
                    bgHealthStatus.textContent = "● On Track";
                    bgHealthStatus.className = "positive";
                }
                const daily = Math.round(remaining / daysLeft);
                if (bgDailyAllowance) bgDailyAllowance.textContent = `${formatCurrency(daily)} / day`;
                if (bgRecommendation) bgRecommendation.textContent = "Pace is healthy";
                if (bgWarningBanner) bgWarningBanner.style.display = "none";
            }
        }

        // Render Category Breakdown against Budget
        renderCategoryAllocations(breakdown, budgetLimit, usedAmount);
    }

    function renderCategoryAllocations(breakdown, budgetLimit, totalUsed) {
        if (!bgCategoryList) return;
        bgCategoryList.innerHTML = "";

        if (!breakdown || breakdown.length === 0 || totalUsed <= 0) {
            bgCategoryList.innerHTML = `<p style="color:#9aa1af; font-size:11px; padding:15px; text-align:center;">No expenses recorded for this month.</p>`;
            return;
        }

        breakdown.sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));

        breakdown.forEach(item => {
            const amt = Number(item.amount) || 0;
            if (amt <= 0) return;

            const pctOfBudget = budgetLimit > 0 ? Math.min(100, Math.round((amt / budgetLimit) * 100)) : 0;
            const pctOfSpend = totalUsed > 0 ? ((amt / totalUsed) * 100).toFixed(1) : 0;
            const color = categoryColors[item.category] || "#94a3b8";

            const row = document.createElement("div");
            row.style.cssText = "padding: 10px 0; border-bottom: 1px solid #f2f4f8;";

            row.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; font-size:12px;">
                    <div>
                        <strong style="color:#1f2937;">${item.category}</strong>
                        <span style="font-size:10px; color:#8b93a4; margin-left:6px;">${pctOfSpend}% of spending</span>
                    </div>
                    <div style="font-weight:700; color:#1f2937;">
                        ${formatCurrency(amt)}
                        ${budgetLimit > 0 ? `<span style="font-size:10px; font-weight:500; color:#8b93a4;"> (${pctOfBudget}% of limit)</span>` : ''}
                    </div>
                </div>
                <div style="height:7px; background:#f1f3f8; border-radius:10px; overflow:hidden;">
                    <div style="height:100%; width:${pctOfBudget || pctOfSpend}%; background:${color}; border-radius:10px; transition: width 0.4s ease;"></div>
                </div>
            `;

            bgCategoryList.appendChild(row);
        });
    }

    // Refresh when budget is updated via modal
    window.addEventListener("budget-updated", function () {
        loadBudgetData();
    });

    window.addEventListener("transaction-added", function () {
        loadBudgetData();
    });

    loadBudgetData();

});

