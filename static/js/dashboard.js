document.addEventListener("DOMContentLoaded", function () {

    // =========================================================
    // GLOBAL VARIABLES
    // =========================================================

    let cashFlowChart = null;
    let expenseChart = null;

    let currentMonthlyExpense = 0;
    let currentBudgetAmount = 0;

    // Currently selected financial month
    let selectedFinancialMonth = null;


    // =========================================================
    // HELPER FUNCTIONS
    // =========================================================

    function formatCurrency(amount) {

        amount = Number(amount) || 0;

        return "₹" + amount.toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });
    }


    function escapeHtml(value) {

        if (value === null || value === undefined) {
            return "";
        }

        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }


    function formatDate(dateString) {

        if (!dateString) {
            return "Date unavailable";
        }

        const parts = String(dateString).split("-");

        if (parts.length === 3) {

            const year = Number(parts[0]);
            const month = Number(parts[1]);
            const day = Number(parts[2]);

            if (
                !isNaN(year) &&
                !isNaN(month) &&
                !isNaN(day)
            ) {

                const date = new Date(
                    year,
                    month - 1,
                    day
                );

                return date.toLocaleDateString(
                    "en-IN",
                    {
                        day: "2-digit",
                        month: "short",
                        year: "numeric"
                    }
                );
            }
        }

        const date = new Date(dateString);

        if (isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );
    }


    // =========================================================
    // MONTH FUNCTIONS
    // =========================================================

    function getCurrentYearMonth() {

        const now = new Date();

        return (
            now.getFullYear() +
            "-" +
            String(now.getMonth() + 1).padStart(2, "0")
        );
    }


    function getSelectedMonth() {

        return (
            selectedFinancialMonth ||
            getCurrentYearMonth()
        );
    }


    function formatMonth(month) {

        if (!month) {
            return "";
        }

        const parts = String(month).split("-");

        if (parts.length !== 2) {
            return month;
        }

        const year = Number(parts[0]);
        const monthNumber = Number(parts[1]);

        if (
            isNaN(year) ||
            isNaN(monthNumber)
        ) {
            return month;
        }

        const date = new Date(
            year,
            monthNumber - 1,
            1
        );

        return date.toLocaleDateString(
            "en-IN",
            {
                month: "short"
            }
        );
    }


    function formatFullMonth(month) {

        if (!month) {
            return "";
        }

        const parts = String(month).split("-");

        if (parts.length !== 2) {
            return month;
        }

        const year = Number(parts[0]);
        const monthNumber = Number(parts[1]);

        if (
            isNaN(year) ||
            isNaN(monthNumber)
        ) {
            return month;
        }

        const date = new Date(
            year,
            monthNumber - 1,
            1
        );

        return date.toLocaleDateString(
            "en-IN",
            {
                month: "long",
                year: "numeric"
            }
        );
    }


    function updateDashboardMonth(month = null) {

        const element =
            document.getElementById(
                "dashboardMonthText"
            );

        if (!element) {
            return;
        }

        const monthToShow =
            month || getCurrentYearMonth();

        element.textContent =
            `Here's your financial overview for ${formatFullMonth(monthToShow)}.`;
    }


    function updateBudgetMonth(month = null) {

        const element =
            document.getElementById(
                "budgetMonth"
            );

        if (!element) {
            return;
        }

        const monthToShow =
            month || getCurrentYearMonth();

        element.textContent =
            formatFullMonth(monthToShow);
    }


    function updateExpenseMonth(month = null) {

        const element =
            document.getElementById(
                "expenseMonthText"
            );

        if (!element) {
            return;
        }

        const monthToShow =
            month || getCurrentYearMonth();

        element.textContent =
            `${formatFullMonth(monthToShow)} spending`;
    }


    // =========================================================
    // FINANCIAL MONTH SELECTOR
    // =========================================================

    function generateFinancialMonthOptions() {

        const select =
            document.getElementById(
                "financialMonth"
            );

        if (!select) {
            return;
        }

        const currentMonth =
            getCurrentYearMonth();

        const parts =
            currentMonth.split("-");

        const currentDate =
            new Date(
                Number(parts[0]),
                Number(parts[1]) - 1,
                1
            );

        select.innerHTML = "";

        // Current month + previous 11 months
        for (let i = 0; i < 12; i++) {

            const date =
                new Date(
                    currentDate.getFullYear(),
                    currentDate.getMonth() - i,
                    1
                );

            const year =
                date.getFullYear();

            const month =
                String(
                    date.getMonth() + 1
                ).padStart(2, "0");

            const value =
                `${year}-${month}`;

            const option =
                document.createElement("option");

            option.value = value;

            option.textContent =
                date.toLocaleDateString(
                    "en-IN",
                    {
                        month: "long",
                        year: "numeric"
                    }
                );

            select.appendChild(option);
        }

        select.value =
            selectedFinancialMonth ||
            currentMonth;
    }


    // =========================================================
    // LOCAL DATE
    // =========================================================

    function getLocalToday() {

        const now = new Date();

        const year =
            now.getFullYear();

        const month =
            String(
                now.getMonth() + 1
            ).padStart(2, "0");

        const day =
            String(
                now.getDate()
            ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }


    // =========================================================
    // SCROLL FUNCTION
    // =========================================================

    function scrollToElement(selector) {

        const element =
            document.querySelector(selector);

        if (!element) {
            return;
        }

        element.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }


    // =========================================================
    // SIDEBAR NAVIGATION
    // =========================================================

    const navLinks =
        document.querySelectorAll(".nav-link");

    navLinks.forEach(function (link) {

        link.addEventListener(
            "click",
            function (event) {

                const href = link.getAttribute("href");
                const text =
                    link.textContent
                        .trim()
                        .toLowerCase();

                // If link has a dedicated page route, let browser navigate!
                if (href && href !== "#") {
                    if ((href === "/" || href === "/dashboard") && (window.location.pathname === "/" || window.location.pathname === "/dashboard")) {
                        event.preventDefault();
                        window.scrollTo({
                            top: 0,
                            behavior: "smooth"
                        });
                    }
                    return;
                }

                event.preventDefault();

                // HELP
                if (text.includes("help")) {
                    alert(
                        "Need help? Reach out to Finora Support at support@finora.app or visit our Help Center."
                    );
                    return;
                }

            }
        );

    });


    // =========================================================
    // TRANSACTION MODAL
    // =========================================================

    const transactionModal =
        document.getElementById(
            "transactionModal"
        );

    const addTransactionButton =
        document.getElementById(
            "addTransactionButton"
        );

    const closeTransactionButton =
        document.getElementById(
            "closeTransactionButton"
        );

    const cancelTransactionButton =
        document.getElementById(
            "cancelTransactionButton"
        );

    const transactionForm =
        document.getElementById(
            "transactionForm"
        );


    function openTransactionModal() {

        if (!transactionModal) {
            return;
        }

        transactionModal.classList.add(
            "active"
        );

        const dateInput =
            document.getElementById(
                "transactionDate"
            );

        if (
            dateInput &&
            !dateInput.value
        ) {

            dateInput.value =
                getLocalToday();
        }
    }


    function closeTransactionModal() {

        if (!transactionModal) {
            return;
        }

        transactionModal.classList.remove(
            "active"
        );
    }


    if (addTransactionButton) {

        addTransactionButton.addEventListener(
            "click",
            openTransactionModal
        );
    }


    if (closeTransactionButton) {

        closeTransactionButton.addEventListener(
            "click",
            closeTransactionModal
        );
    }


    if (cancelTransactionButton) {

        cancelTransactionButton.addEventListener(
            "click",
            closeTransactionModal
        );
    }


    if (transactionModal) {

        transactionModal.addEventListener(
            "click",
            function (event) {

                if (
                    event.target ===
                    transactionModal
                ) {

                    closeTransactionModal();
                }

            }
        );
    }


    // =========================================================
    // ADD TRANSACTION
    // =========================================================

    if (transactionForm) {

        transactionForm.addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();

                const typeElement =
                    document.querySelector(
                        'input[name="transactionType"]:checked'
                    );

                const amountElement =
                    document.getElementById(
                        "amount"
                    );

                const categoryElement =
                    document.getElementById(
                        "category"
                    );

                const descriptionElement =
                    document.getElementById(
                        "description"
                    );

                const dateElement =
                    document.getElementById(
                        "transactionDate"
                    );


                const amount =
                    amountElement
                        ? amountElement.value
                        : "";

                const category =
                    categoryElement
                        ? categoryElement.value
                        : "";

                const description =
                    descriptionElement
                        ? descriptionElement.value
                        : "";

                const date =
                    dateElement
                        ? dateElement.value
                        : "";


                if (!typeElement) {

                    alert(
                        "Please select transaction type."
                    );

                    return;
                }


                if (
                    !amount ||
                    !category ||
                    !date
                ) {

                    alert(
                        "Please fill all required fields."
                    );

                    return;
                }


                if (
                    Number(amount) <= 0
                ) {

                    alert(
                        "Amount must be greater than 0."
                    );

                    return;
                }


                const saveButton =
                    document.getElementById(
                        "saveTransactionButton"
                    );


                if (saveButton) {

                    saveButton.disabled = true;

                    saveButton.textContent =
                        "Saving...";
                }


                try {

                    const response =
                        await fetch(
                            "/api/transactions",
                            {
                                method: "POST",

                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },

                                body: JSON.stringify({

                                    type:
                                        typeElement.value,

                                    amount:
                                        Number(amount),

                                    category:
                                        category,

                                    description:
                                        description,

                                    date:
                                        date
                                })
                            }
                        );


                    const data =
                        await response.json();


                    if (
                        !response.ok ||
                        !data.success
                    ) {

                        alert(
                            data.message ||
                            "Failed to add transaction."
                        );

                        return;
                    }


                    transactionForm.reset();


                    if (dateElement) {

                        dateElement.value =
                            getLocalToday();
                    }


                    closeTransactionModal();


                    // =================================================
                    // IMPORTANT:
                    // Reload EXACTLY the selected month
                    // =================================================

                    await loadSelectedFinancialMonth(
                        getSelectedMonth()
                    );


                    alert(
                        "Transaction added successfully!"
                    );


                } catch (error) {

                    console.error(
                        "Transaction error:",
                        error
                    );

                    alert(
                        "Something went wrong while saving transaction."
                    );

                } finally {

                    if (saveButton) {

                        saveButton.disabled = false;

                        saveButton.textContent =
                            "Add Transaction";
                    }
                }

            }
        );
    }


    // =========================================================
    // LOAD ALL TRANSACTIONS
    // =========================================================

    /*
       NOTE:
       This function is kept only for compatibility.

       We DO NOT use it during normal dashboard loading,
       because it returns transactions from all months.

       The dashboard now uses:
       /api/dashboard-analytics-by-month
       for the selected month.
    */

    async function loadTransactions() {

        try {

            const response =
                await fetch(
                    "/api/transactions"
                );

            const data =
                await response.json();


            if (
                !response.ok ||
                !data.success
            ) {

                console.error(
                    "Failed to load transactions:",
                    data.message
                );

                return;
            }


            renderMonthlyTransactions(
                data.transactions || []
            );


        } catch (error) {

            console.error(
                "Load transactions error:",
                error
            );
        }
    }


    // =========================================================
    // RENDER TRANSACTIONS
    // =========================================================

    function renderMonthlyTransactions(
        transactions
    ) {

        const transactionList =
            document.querySelector(
                ".transaction-list"
            );


        if (!transactionList) {
            return;
        }


        transactionList.innerHTML = "";


        if (
            !transactions ||
            transactions.length === 0
        ) {

            transactionList.innerHTML = `

                <div class="no-transactions-message">
                    No transactions for this month.
                </div>

            `;

            return;
        }


        /*
           Sort newest transaction first.
        */

        const sortedTransactions =
            [...transactions].sort(
                function (a, b) {

                    const dateA =
                        new Date(
                            a.transaction_date
                        );

                    const dateB =
                        new Date(
                            b.transaction_date
                        );

                    return dateB - dateA;
                }
            );


        /*
           Show latest 5 transactions
           on dashboard.
        */

        sortedTransactions
            .slice(0, 5)
            .forEach(function (transaction) {

                const isIncome =
                    transaction.type === "income";

                const sign =
                    isIncome
                        ? "+"
                        : "-";

                const transactionClass =
                    isIncome
                        ? "income"
                        : "expense";

                const icon =
                    isIncome
                        ? "↙"
                        : "↗";


                const row =
                    document.createElement(
                        "div"
                    );


                row.className =
                    "transaction-row";


                row.innerHTML = `

                    <div class="transaction-icon ${transactionClass}">
                        ${icon}
                    </div>

                    <div class="transaction-info">

                        <strong>
                            ${escapeHtml(
                                transaction.description ||
                                transaction.category
                            )}
                        </strong>

                        <span>
                            ${escapeHtml(
                                transaction.category
                            )}
                            •
                            ${formatDate(
                                transaction.transaction_date
                            )}
                        </span>

                    </div>

                    <strong class="transaction-amount ${transactionClass}">
                        ${sign}${formatCurrency(
                            transaction.amount
                        )}
                    </strong>

                `;


                transactionList.appendChild(
                    row
                );

            });
    }


    // =========================================================
    // UPDATE SUMMARY
    // =========================================================

    function updateSummary(summary) {

        const totalBalance =
            document.getElementById(
                "totalBalance"
            );

        const totalIncome =
            document.getElementById(
                "totalIncome"
            );

        const totalExpenses =
            document.getElementById(
                "totalExpenses"
            );

        const savingsRate =
            document.getElementById(
                "savingsRate"
            );


        if (totalBalance) {

            totalBalance.textContent =
                formatCurrency(
                    summary.balance
                );
        }


        if (totalIncome) {

            totalIncome.textContent =
                formatCurrency(
                    summary.income
                );
        }


        if (totalExpenses) {

            totalExpenses.textContent =
                formatCurrency(
                    summary.expense
                );
        }


        if (savingsRate) {

            savingsRate.textContent =
                Number(
                    summary.savings_rate || 0
                ).toFixed(1) + "%";
        }


        // =====================================================
        // UPDATE MONTH-OVER-MONTH CHANGES
        // =====================================================

        const changeElements =
            document.querySelectorAll(
                ".stat-change"
            );


        if (changeElements.length >= 3) {

            updateChangeElement(
                changeElements[0],
                summary.income_change
            );

            updateChangeElement(
                changeElements[1],
                summary.income_change
            );

            updateChangeElement(
                changeElements[2],
                summary.expense_change
            );
        }
    }


    function updateChangeElement(
        element,
        value
    ) {

        if (!element) {
            return;
        }

        const number =
            Number(value) || 0;

        const sign =
            number >= 0
                ? "↑"
                : "↓";

        element.textContent =
            `${sign} ${Math.abs(number).toFixed(1)}%`;

        element.classList.remove(
            "positive",
            "negative"
        );

        element.classList.add(
            number >= 0
                ? "positive"
                : "negative"
        );
    }


    // =========================================================
    // LOAD SELECTED MONTH
    // =========================================================

    async function loadSelectedFinancialMonth(
        month = null
    ) {

        const monthToLoad =
            month ||
            getSelectedMonth();


        if (!monthToLoad) {
            return;
        }


        /*
           IMPORTANT:
           Set selected month BEFORE fetching data.
        */

        selectedFinancialMonth =
            monthToLoad;


        console.log(
            "Loading financial month:",
            monthToLoad
        );


        try {

            const response =
                await fetch(
                    `/api/dashboard-analytics-by-month?month=${encodeURIComponent(monthToLoad)}`
                );


            const data =
                await response.json();


            console.log(
                "Selected month API response:",
                data
            );


            if (
                !response.ok ||
                !data.success
            ) {

                console.error(
                    "Selected month error:",
                    data.message
                );

                alert(
                    data.message ||
                    "Unable to load selected month."
                );

                return;
            }


            const actualMonth =
                data.month ||
                monthToLoad;


            /*
               Keep selected month synced
               with backend response.
            */

            selectedFinancialMonth =
                actualMonth;


            // =================================================
            // SUMMARY
            // =================================================

            updateSummary(
                data.summary || {}
            );


            // =================================================
            // MONTH HEADINGS
            // =================================================

            updateDashboardMonth(
                actualMonth
            );

            updateBudgetMonth(
                actualMonth
            );

            updateExpenseMonth(
                actualMonth
            );


            // =================================================
            // CASH FLOW
            // =================================================

            createCashFlowChart([

                {
                    month:
                        actualMonth,

                    income:
                        data.summary?.income || 0,

                    expense:
                        data.summary?.expense || 0
                }

            ]);


            // =================================================
            // EXPENSE CHART
            // =================================================

            createExpenseChart(
                data.expense_breakdown || []
            );


            updateExpenseList(
                data.expense_breakdown || []
            );


            // =================================================
            // TRANSACTIONS
            // =================================================

            renderMonthlyTransactions(
                data.transactions || []
            );


            // =================================================
            // BUDGET
            // =================================================

            const budget =
                data.budget || {};


            currentBudgetAmount =
                Number(
                    budget.amount || 0
                );


            currentMonthlyExpense =
                Number(
                    data.summary?.expense || 0
                );


            updateBudgetUI();


            // =================================================
            // UPDATE SELECT
            // =================================================

            const select =
                document.getElementById(
                    "financialMonth"
                );


            if (select) {

                select.value =
                    actualMonth;
            }


            console.log(
                `${actualMonth} loaded successfully.`
            );


        } catch (error) {

            console.error(
                "Selected month loading error:",
                error
            );

            alert(
                "Something went wrong while loading this month."
            );
        }
    }


    // =========================================================
    // CASH FLOW CHART
    // =========================================================

    function createCashFlowChart(
        cashFlow
    ) {

        const canvas =
            document.getElementById(
                "cashFlowChart"
            );


        if (!canvas) {
            return;
        }


        cashFlow =
            Array.isArray(cashFlow)
                ? cashFlow
                : [];


        const labels =
            cashFlow.map(function (item) {

                return formatMonth(
                    item.month
                );
            });


        const income =
            cashFlow.map(function (item) {

                return Number(
                    item.income
                ) || 0;
            });


        const expenses =
            cashFlow.map(function (item) {

                return Number(
                    item.expense
                ) || 0;
            });


        if (cashFlowChart) {

            cashFlowChart.destroy();

            cashFlowChart = null;
        }


        cashFlowChart =
            new Chart(
                canvas,
                {

                    type: "line",

                    data: {

                        labels: labels,

                        datasets: [

                            {

                                label: "Income",

                                data: income,

                                borderWidth: 3,

                                tension: 0.4,

                                fill: false,

                                borderColor:
                                    "#3b82f6",

                                backgroundColor:
                                    "#3b82f6",

                                pointRadius: 5
                            },

                            {

                                label: "Expenses",

                                data: expenses,

                                borderWidth: 3,

                                tension: 0.4,

                                fill: false,

                                borderColor:
                                    "#ec4899",

                                backgroundColor:
                                    "#ec4899",

                                pointRadius: 5
                            }

                        ]
                    },

                    options: {

                        responsive: true,

                        maintainAspectRatio: false,

                        plugins: {

                            legend: {

                                display: true,

                                position: "top"
                            }
                        },

                        scales: {

                            y: {

                                beginAtZero: true,

                                ticks: {

                                    callback:
                                        function (value) {

                                            return "₹" +
                                                Number(
                                                    value
                                                ).toLocaleString(
                                                    "en-IN"
                                                );
                                        }
                                }
                            }
                        }
                    }
                }
            );
    }


    // =========================================================
    // EXPENSE DONUT CHART
    // =========================================================

    function createExpenseChart(
        expenseBreakdown
    ) {

        const canvas =
            document.getElementById(
                "expenseChart"
            );


        if (!canvas) {
            return;
        }


        expenseBreakdown =
            Array.isArray(
                expenseBreakdown
            )
                ? expenseBreakdown
                : [];


        const labels =
            expenseBreakdown.map(
                function (item) {

                    return item.category;
                }
            );


        const values =
            expenseBreakdown.map(
                function (item) {

                    return Number(
                        item.amount
                    ) || 0;
                }
            );


        const total =
            values.reduce(
                function (sum, value) {

                    return sum + value;

                },
                0
            );


        const totalElement =
            document.getElementById(
                "expenseChartTotal"
            );


        if (totalElement) {

            totalElement.textContent =
                formatCurrency(total);
        }


        if (expenseChart) {

            expenseChart.destroy();

            expenseChart = null;
        }


        const colors = [

            "#6257e8",
            "#3b82f6",
            "#ec4899",
            "#f59e0b",
            "#10b981",
            "#8b5cf6",
            "#ef4444",
            "#06b6d4",
            "#84cc16"

        ];


        // =====================================================
        // NO EXPENSES
        // =====================================================

        if (values.length === 0) {

            expenseChart =
                new Chart(
                    canvas,
                    {

                        type: "doughnut",

                        data: {

                            labels: [
                                "No expenses"
                            ],

                            datasets: [

                                {

                                    data: [1],

                                    backgroundColor:
                                        ["#e5e7eb"],

                                    borderWidth: 0
                                }
                            ]
                        },

                        options: {

                            responsive: true,

                            maintainAspectRatio: false,

                            cutout: "70%",

                            plugins: {

                                legend: {

                                    display: false
                                }
                            }
                        }
                    }
                );

            return;
        }


        expenseChart =
            new Chart(
                canvas,
                {

                    type: "doughnut",

                    data: {

                        labels: labels,

                        datasets: [

                            {

                                data: values,

                                backgroundColor:
                                    colors.slice(
                                        0,
                                        values.length
                                    ),

                                borderColor:
                                    "#ffffff",

                                borderWidth: 3,

                                hoverOffset: 8
                            }
                        ]
                    },

                    options: {

                        responsive: true,

                        maintainAspectRatio: false,

                        cutout: "68%",

                        plugins: {

                            legend: {

                                display: false
                            },

                            tooltip: {

                                callbacks: {

                                    label:
                                        function (context) {

                                            return (
                                                " " +
                                                context.label +
                                                ": " +
                                                formatCurrency(
                                                    context.raw
                                                )
                                            );
                                        }
                                }
                            }
                        }
                    }
                }
            );
    }


    // =========================================================
    // EXPENSE LIST
    // =========================================================

    function updateExpenseList(
        expenses
    ) {

        const expenseList =
            document.querySelector(
                ".expense-list"
            );


        if (!expenseList) {
            return;
        }


        expenses =
            Array.isArray(expenses)
                ? expenses
                : [];


        expenseList.innerHTML = "";


        if (
            expenses.length === 0
        ) {

            expenseList.innerHTML = `

                <div class="expense-row">

                    <div>
                        No expenses
                    </div>

                    <strong>
                        ₹0
                    </strong>

                </div>

            `;

            return;
        }


        const dotClasses = [

            "food",
            "shopping",
            "transport",
            "bills"

        ];


        expenses
            .slice(0, 4)
            .forEach(
                function (item, index) {

                    const row =
                        document.createElement(
                            "div"
                        );


                    row.className =
                        "expense-row";


                    const dotClass =
                        dotClasses[
                            index %
                            dotClasses.length
                        ];


                    row.innerHTML = `

                        <div>

                            <i class="dot ${dotClass}"></i>

                            ${escapeHtml(
                                item.category
                            )}

                        </div>

                        <strong>
                            ${formatCurrency(
                                item.amount
                            )}
                        </strong>

                    `;


                    expenseList.appendChild(
                        row
                    );
                }
            );
    }


    // =========================================================
    // BUDGET ELEMENTS
    // =========================================================

    const budgetModal =
        document.getElementById(
            "budgetModal"
        );

    const manageBudgetButton =
        document.getElementById(
            "manageBudgetButton"
        );

    const closeBudgetButton =
        document.getElementById(
            "closeBudgetButton"
        );

    const cancelBudgetButton =
        document.getElementById(
            "cancelBudgetButton"
        );

    const budgetForm =
        document.getElementById(
            "budgetForm"
        );

    const budgetAmountInput =
        document.getElementById(
            "budgetAmount"
        );


    // =========================================================
    // OPEN BUDGET MODAL
    // =========================================================

    function openBudgetModal() {

        if (!budgetModal) {
            return;
        }


        /*
           Backend currently saves budget
           only for current month.
        */

        if (
            selectedFinancialMonth &&
            selectedFinancialMonth !==
            getCurrentYearMonth()
        ) {

            alert(
                "Budget editing is currently available only for the current month."
            );

            return;
        }


        budgetModal.classList.add(
            "active"
        );


        if (
            budgetAmountInput &&
            currentBudgetAmount > 0
        ) {

            budgetAmountInput.value =
                currentBudgetAmount;

        } else if (budgetAmountInput) {

            budgetAmountInput.value = "";
        }
    }


    // =========================================================
    // CLOSE BUDGET MODAL
    // =========================================================

    function closeBudgetModal() {

        if (!budgetModal) {
            return;
        }

        budgetModal.classList.remove(
            "active"
        );
    }


    if (manageBudgetButton) {

        manageBudgetButton.addEventListener(
            "click",
            openBudgetModal
        );
    }


    if (closeBudgetButton) {

        closeBudgetButton.addEventListener(
            "click",
            closeBudgetModal
        );
    }


    if (cancelBudgetButton) {

        cancelBudgetButton.addEventListener(
            "click",
            closeBudgetModal
        );
    }


    if (budgetModal) {

        budgetModal.addEventListener(
            "click",
            function (event) {

                if (
                    event.target ===
                    budgetModal
                ) {

                    closeBudgetModal();
                }
            }
        );
    }


    // =========================================================
    // UPDATE BUDGET UI
    // =========================================================

    function updateBudgetUI() {

        const usedDisplay =
            document.getElementById(
                "budgetUsedDisplay"
            );

        const amountDisplay =
            document.getElementById(
                "budgetAmountDisplay"
            );

        const progressBar =
            document.getElementById(
                "budgetProgressBar"
            );

        const percentageDisplay =
            document.getElementById(
                "budgetPercentage"
            );

        const remainingDisplay =
            document.getElementById(
                "budgetRemainingDisplay"
            );

        const warningText =
            document.getElementById(
                "budgetWarningText"
            );


        // =====================================================
        // NO BUDGET
        // =====================================================

        if (
            currentBudgetAmount <= 0
        ) {

            if (usedDisplay) {

                usedDisplay.textContent =
                    formatCurrency(
                        currentMonthlyExpense
                    );
            }


            if (amountDisplay) {

                amountDisplay.textContent =
                    "₹0";
            }


            if (progressBar) {

                progressBar.style.width =
                    "0%";
            }


            if (percentageDisplay) {

                percentageDisplay.textContent =
                    "0% used";
            }


            if (remainingDisplay) {

                remainingDisplay.textContent =
                    "₹0 left";
            }


            if (warningText) {

                warningText.textContent =
                    "Set a monthly budget to start tracking your spending.";
            }


            return;
        }


        // =====================================================
        // CALCULATIONS
        // =====================================================

        const percentage =
            (
                currentMonthlyExpense /
                currentBudgetAmount
            ) * 100;


        const roundedPercentage =
            Math.round(percentage);


        const remaining =
            currentBudgetAmount -
            currentMonthlyExpense;


        // =====================================================
        // DISPLAY
        // =====================================================

        if (usedDisplay) {

            usedDisplay.textContent =
                formatCurrency(
                    currentMonthlyExpense
                );
        }


        if (amountDisplay) {

            amountDisplay.textContent =
                formatCurrency(
                    currentBudgetAmount
                );
        }


        if (progressBar) {

            progressBar.style.width =
                Math.min(
                    Math.max(
                        percentage,
                        0
                    ),
                    100
                ) + "%";
        }


        if (percentageDisplay) {

            percentageDisplay.textContent =
                roundedPercentage +
                "% used";
        }


        if (remainingDisplay) {

            if (remaining >= 0) {

                remainingDisplay.textContent =
                    formatCurrency(
                        remaining
                    ) + " left";

            } else {

                remainingDisplay.textContent =
                    formatCurrency(
                        Math.abs(
                            remaining
                        )
                    ) + " over";
            }
        }


        if (warningText) {

            if (percentage >= 100) {

                warningText.textContent =
                    "You have exceeded your monthly budget.";

            } else if (percentage >= 80) {

                warningText.textContent =
                    "You're close to reaching your monthly budget.";

            } else if (percentage >= 50) {

                warningText.textContent =
                    "You're using more than half of your monthly budget.";

            } else {

                warningText.textContent =
                    "You're currently on track with your monthly budget.";
            }
        }
    }


    // =========================================================
    // SAVE BUDGET
    // =========================================================

    if (budgetForm) {

        budgetForm.addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();


                if (
                    selectedFinancialMonth &&
                    selectedFinancialMonth !==
                    getCurrentYearMonth()
                ) {

                    alert(
                        "Budget can currently be saved only for the current month. Please select the current month first."
                    );

                    return;
                }


                const amount =
                    budgetAmountInput
                        ? budgetAmountInput.value
                        : "";


                if (
                    !amount ||
                    Number(amount) <= 0
                ) {

                    alert(
                        "Please enter a valid budget amount."
                    );

                    return;
                }


                const saveButton =
                    document.getElementById(
                        "saveBudgetButton"
                    );


                if (saveButton) {

                    saveButton.disabled = true;

                    saveButton.textContent =
                        "Saving...";
                }


                try {

                    const response =
                        await fetch(
                            "/api/budget",
                            {

                                method: "POST",

                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },

                                body:
                                    JSON.stringify({

                                        amount:
                                            Number(
                                                amount
                                            )
                                    })
                            }
                        );


                    const data =
                        await response.json();


                    if (
                        !response.ok ||
                        !data.success
                    ) {

                        alert(
                            data.message ||
                            "Failed to save budget."
                        );

                        return;
                    }


                    currentBudgetAmount =
                        Number(
                            data.amount ||
                            amount
                        );


                    /*
                       Reload current selected month
                       so budget + dashboard remain synced.
                    */

                    const monthToReload =
                        getSelectedMonth();


                    closeBudgetModal();


                    await loadSelectedFinancialMonth(
                        monthToReload
                    );


                    alert(
                        "Budget saved successfully!"
                    );


                } catch (error) {

                    console.error(
                        "Save budget error:",
                        error
                    );


                    alert(
                        "Something went wrong while saving budget."
                    );


                } finally {

                    if (saveButton) {

                        saveButton.disabled = false;

                        saveButton.textContent =
                            "Save Budget";
                    }
                }

            }
        );
    }


    // =========================================================
    // LOAD CURRENT BUDGET
    // =========================================================

    async function loadBudget() {

        /*
           This function is only used when needed
           for the current month's budget.
        */

        try {

            const response =
                await fetch(
                    "/api/budget"
                );


            const data =
                await response.json();


            if (
                !response.ok ||
                !data.success
            ) {

                console.error(
                    "Budget load error:",
                    data.message
                );

                return;
            }


            const budget =
                data.budget || {};


            currentBudgetAmount =
                Number(
                    budget.amount || 0
                );


            if (budgetAmountInput) {

                if (
                    currentBudgetAmount > 0
                ) {

                    budgetAmountInput.value =
                        currentBudgetAmount;

                } else {

                    budgetAmountInput.value = "";
                }
            }


        } catch (error) {

            console.error(
                "Load budget error:",
                error
            );
        }
    }


    // =========================================================
    // FINANCIAL MONTH SELECTOR SETUP
    // =========================================================

    function setupFinancialMonthSelector() {

        const select =
            document.getElementById(
                "financialMonth"
            );


        const applyButton =
            document.getElementById(
                "applyFinancialMonth"
            );


        if (!select) {

            console.log(
                "Financial month selector not found."
            );

            return;
        }


        generateFinancialMonthOptions();


        select.value =
            selectedFinancialMonth ||
            getCurrentYearMonth();


        // =====================================================
        // VIEW MONTH
        // =====================================================

        if (applyButton) {

            applyButton.addEventListener(
                "click",
                async function () {

                    const month =
                        select.value;


                    if (!month) {

                        alert(
                            "Please select a month."
                        );

                        return;
                    }


                    applyButton.disabled = true;

                    applyButton.textContent =
                        "Loading...";


                    try {

                        await loadSelectedFinancialMonth(
                            month
                        );

                    } finally {

                        applyButton.disabled =
                            false;

                        applyButton.textContent =
                            "View Month";
                    }
                }
            );
        }


        // =====================================================
        // CHANGE SELECTED MONTH
        // =====================================================

        select.addEventListener(
            "change",
            function () {

                selectedFinancialMonth =
                    select.value;
            }
        );
    }


    // =========================================================
    // VIEW ALL TRANSACTIONS
    // =========================================================

    const viewButton =
        document.querySelector(
            ".view-button"
        );

    if (viewButton && viewButton.tagName !== "A") {
        viewButton.addEventListener(
            "click",
            function () {
                window.location.href = "/transactions";
            }
        );
    }


    // =========================================================
    // FORECAST BUTTON
    // =========================================================

    const forecastButton =
        document.querySelector(
            ".forecast-button"
        );

    if (forecastButton && forecastButton.tagName !== "A") {
        forecastButton.addEventListener(
            "click",
            function () {
                window.location.href = "/forecast";
            }
        );
    }


    // =========================================================
    // SMART INSIGHTS
    // =========================================================

    const upgradeButton =
        document.querySelector(
            ".upgrade-card button"
        );


    if (upgradeButton) {

        upgradeButton.addEventListener(
            "click",
            function () {

                alert(
                    "Smart AI Insights module is coming soon!"
                );
            }
        );
    }


    // =========================================================
    // NOTIFICATIONS
    // =========================================================

    const notificationButton =
        document.querySelector(
            ".icon-button"
        );


    if (notificationButton) {

        notificationButton.addEventListener(
            "click",
            function () {

                alert(
                    "You have no new notifications."
                );
            }
        );
    }


    // =========================================================
    // UPI COMING SOON
    // =========================================================

    const connectUpiButton =
        document.getElementById(
            "connectUpiButton"
        );

    const upiComingSoonModal =
        document.getElementById(
            "upiComingSoonModal"
        );

    const closeUpiComingSoonButton =
        document.getElementById(
            "closeUpiComingSoonButton"
        );


    if (connectUpiButton) {

        connectUpiButton.addEventListener(
            "click",
            function () {

                if (upiComingSoonModal) {

                    upiComingSoonModal.classList.add(
                        "active"
                    );
                }
            }
        );
    }


    if (closeUpiComingSoonButton) {

        closeUpiComingSoonButton.addEventListener(
            "click",
            function () {

                if (upiComingSoonModal) {

                    upiComingSoonModal.classList.remove(
                        "active"
                    );
                }
            }
        );
    }


    if (upiComingSoonModal) {

        upiComingSoonModal.addEventListener(
            "click",
            function (event) {

                if (
                    event.target ===
                    upiComingSoonModal
                ) {

                    upiComingSoonModal.classList.remove(
                        "active"
                    );
                }
            }
        );
    }


    // =========================================================
    // INITIALIZE DASHBOARD
    // =========================================================

    async function initializeDashboard() {

        console.log(
            "Finora dashboard loading..."
        );


        // =====================================================
        // IMPORTANT FIX
        //
        // Dashboard starts with the CURRENT MONTH,
        // but it is loaded using the SAME API that
        // the month selector uses.
        //
        // This prevents all-month transactions from
        // overwriting the selected month's data.
        // =====================================================

        selectedFinancialMonth =
            getCurrentYearMonth();


        updateDashboardMonth(
            selectedFinancialMonth
        );

        updateBudgetMonth(
            selectedFinancialMonth
        );

        updateExpenseMonth(
            selectedFinancialMonth
        );


        // =====================================================
        // SETUP MONTH SELECTOR
        // =====================================================

        setupFinancialMonthSelector();


        // =====================================================
        // LOAD EXACT CURRENT MONTH
        // =====================================================

        await loadSelectedFinancialMonth(
            selectedFinancialMonth
        );


        // =====================================================
        // LOAD CURRENT BUDGET INPUT VALUE
        // =====================================================

        await loadBudget();


        // =====================================================
        // KEEP SELECTOR SYNCED
        // =====================================================

        generateFinancialMonthOptions();


        const monthSelect =
            document.getElementById(
                "financialMonth"
            );


        if (monthSelect) {

            monthSelect.value =
                selectedFinancialMonth;
        }


        console.log(
            "Finora dashboard loaded successfully."
        );
    }


    // =========================================================
    // START DASHBOARD
    // =========================================================

    initializeDashboard();

});
// ================================================
// PROFILE THREE-DOT MENU + LOGOUT
// ================================================


document.addEventListener("DOMContentLoaded", function () {
    const menuButton =
        document.getElementById("profileMenuButton") ||
        document.querySelector(".more");

    if (!menuButton) {
        console.warn("Profile menu button not found.");
        return;
    }

    // Create dropdown if it does not exist
    let dropdown = document.getElementById("profileDropdown");

    if (!dropdown) {
        const container = menuButton.parentElement;
        container.classList.add("profile-menu-container");

        dropdown = document.createElement("div");
        dropdown.id = "profileDropdown";
        dropdown.className = "profile-dropdown";
        dropdown.style.display = "none";

        const logoutButton = document.createElement("button");
        logoutButton.id = "profileLogoutButton";
        logoutButton.type = "button";
        logoutButton.textContent = "Logout";

        dropdown.appendChild(logoutButton);
        container.appendChild(dropdown);
    }

    const logoutButton =
        document.getElementById("profileLogoutButton");

    // Dropdown styling
    if (!document.getElementById("profileDropdownStyles")) {
        const style = document.createElement("style");
        style.id = "profileDropdownStyles";
        style.textContent = `
            .profile-menu-container {
                position: relative;
            }

            .profile-dropdown {
                position: absolute;
                right: 0;
                top: 100%;
                z-index: 9999;
                min-width: 130px;
                padding: 6px;
                background: #ffffff;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                box-shadow: 0 6px 20px rgba(0,0,0,0.12);
            }

            .profile-dropdown button {
                width: 100%;
                padding: 10px 12px;
                border: none;
                border-radius: 5px;
                background: transparent;
                color: #dc2626;
                text-align: left;
                cursor: pointer;
            }

            .profile-dropdown button:hover {
                background: #fef2f2;
            }
        `;
        document.head.appendChild(style);
    }

    menuButton.setAttribute("aria-expanded", "false");

    // Open and close dropdown
    menuButton.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();

        const isOpen = dropdown.style.display !== "block";
        dropdown.style.display = isOpen ? "block" : "none";

        menuButton.setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("click", function (event) {
        if (
            !event.target.closest(".profile-menu-container") &&
            !event.target.closest("#profileDropdown")
        ) {
            dropdown.style.display = "none";
            menuButton.setAttribute("aria-expanded", "false");
        }
    });

    // Logout
    if (logoutButton) {
        logoutButton.addEventListener("click", async function () {
            if (!confirm("Are you sure you want to logout?")) {
                return;
            }

            logoutButton.disabled = true;
            logoutButton.textContent = "Logging out...";

            try {
                const response = await fetch("/api/logout", {
                    method: "POST",
                    credentials: "same-origin"
                });

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Logout failed"
                    );
                }

                window.location.replace("/login");

            } catch (error) {
                console.error("Logout error:", error);
                alert("Logout failed. Please try again.");

                logoutButton.disabled = false;
                logoutButton.textContent = "Logout";
            }
        });
    }
});
