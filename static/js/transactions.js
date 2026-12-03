document.addEventListener("DOMContentLoaded", function () {

    let allTransactions = [];
    let currentTypeFilter = "all";

    const tableBody = document.getElementById("txTableBody");
    const emptyState = document.getElementById("txEmptyState");
    const searchInput = document.getElementById("txSearchInput");
    const typePills = document.querySelectorAll("#txTypePills .filter-pill");
    const categorySelect = document.getElementById("txCategorySelect");
    const monthSelect = document.getElementById("txMonthSelect");
    const sortSelect = document.getElementById("txSortSelect");
    const resetFiltersBtn = document.getElementById("txResetFiltersBtn");
    const countFooter = document.getElementById("txCountFooter");

    const totalTxCountEl = document.getElementById("totalTxCount");
    const totalTxIncomeEl = document.getElementById("totalTxIncome");
    const totalTxExpenseEl = document.getElementById("totalTxExpense");
    const totalTxNetEl = document.getElementById("totalTxNet");

    // Format date string to "12 Oct 2026"
    function formatPrettyDate(dateStr) {
        if (!dateStr) return "-";
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return dateStr;
        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    // Escape HTML
    function escapeHtml(text) {
        if (!text) return "";
        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Populate month dropdown options from transaction data & current dates
    function populateMonthFilter(transactions) {
        if (!monthSelect) return;
        const currentSelected = monthSelect.value;
        const monthsSet = new Set();

        // Add last 6 months minimum
        const today = new Date();
        for (let i = 0; i < 6; i++) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            monthsSet.add(ym);
        }

        // Add any months found in transactions
        transactions.forEach(tx => {
            if (tx.transaction_date && tx.transaction_date.length >= 7) {
                monthsSet.add(tx.transaction_date.slice(0, 7));
            }
        });

        const sortedMonths = Array.from(monthsSet).sort().reverse();
        monthSelect.innerHTML = '<option value="all">All Months</option>';

        sortedMonths.forEach(ym => {
            const [y, m] = ym.split("-");
            const d = new Date(parseInt(y), parseInt(m) - 1, 1);
            const monthName = d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
            const opt = document.createElement("option");
            opt.value = ym;
            opt.textContent = monthName;
            monthSelect.appendChild(opt);
        });

        if (currentSelected && monthsSet.has(currentSelected)) {
            monthSelect.value = currentSelected;
        }
    }

    // Fetch transactions from API
    async function loadTransactions() {
        if (countFooter) countFooter.textContent = "Loading transactions...";
        try {
            const res = await fetch("/api/transactions");
            const data = await res.json();

            if (res.ok && data.success) {
                allTransactions = data.transactions || [];
                populateMonthFilter(allTransactions);
                applyFilters();
            } else {
                tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:#ed5c68;">${data.message || "Failed to load transactions"}</td></tr>`;
            }
        } catch (err) {
            console.error("Load transactions error:", err);
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:#ed5c68;">Network error loading transactions.</td></tr>`;
        }
    }

    // Update KPI strip stats
    function updateKPIs(transactions) {
        let totalIncome = 0;
        let totalExpense = 0;

        transactions.forEach(tx => {
            const amt = Number(tx.amount) || 0;
            if (tx.type === "income") {
                totalIncome += amt;
            } else {
                totalExpense += amt;
            }
        });

        const net = totalIncome - totalExpense;

        if (totalTxCountEl) totalTxCountEl.textContent = transactions.length;
        if (totalTxIncomeEl) totalTxIncomeEl.textContent = formatCurrency(totalIncome);
        if (totalTxExpenseEl) totalTxExpenseEl.textContent = formatCurrency(totalExpense);
        if (totalTxNetEl) {
            totalTxNetEl.textContent = formatCurrency(net);
            totalTxNetEl.style.color = net >= 0 ? "#20a86b" : "#ed5c68";
        }
    }

    // Filter & Sort
    function applyFilters() {
        const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
        const cat = categorySelect ? categorySelect.value : "all";
        const month = monthSelect ? monthSelect.value : "all";
        const sort = sortSelect ? sortSelect.value : "date-desc";

        let filtered = allTransactions.filter(tx => {
            // Type
            if (currentTypeFilter !== "all" && tx.type !== currentTypeFilter) {
                return false;
            }
            // Category
            if (cat !== "all" && tx.category !== cat) {
                return false;
            }
            // Month
            if (month !== "all") {
                const txMonth = (tx.transaction_date || "").slice(0, 7);
                if (txMonth !== month) return false;
            }
            // Search
            if (query) {
                const desc = (tx.description || "").toLowerCase();
                const category = (tx.category || "").toLowerCase();
                const amt = String(tx.amount || "");
                if (!desc.includes(query) && !category.includes(query) && !amt.includes(query)) {
                    return false;
                }
            }
            return true;
        });

        // Sorting
        filtered.sort((a, b) => {
            if (sort === "date-desc") {
                return new Date(b.transaction_date) - new Date(a.transaction_date) || (b.id - a.id);
            } else if (sort === "date-asc") {
                return new Date(a.transaction_date) - new Date(b.transaction_date) || (a.id - b.id);
            } else if (sort === "amount-desc") {
                return (Number(b.amount) || 0) - (Number(a.amount) || 0);
            } else if (sort === "amount-asc") {
                return (Number(a.amount) || 0) - (Number(b.amount) || 0);
            }
            return 0;
        });

        updateKPIs(filtered);
        renderTable(filtered);

        // Reset button visibility
        const isFiltered = query || currentTypeFilter !== "all" || cat !== "all" || month !== "all" || sort !== "date-desc";
        if (resetFiltersBtn) {
            resetFiltersBtn.style.display = isFiltered ? "inline-block" : "none";
        }
    }

    // Render Table Rows
    function renderTable(transactions) {
        if (!tableBody) return;
        tableBody.innerHTML = "";

        if (transactions.length === 0) {
            if (emptyState) emptyState.style.display = "block";
            if (countFooter) countFooter.textContent = "Showing 0 transactions";
            return;
        }

        if (emptyState) emptyState.style.display = "none";
        if (countFooter) countFooter.textContent = `Showing ${transactions.length} of ${allTransactions.length} transactions`;

        transactions.forEach(tx => {
            const isIncome = tx.type === "income";
            const row = document.createElement("tr");

            const categoryClass = (tx.category || "other").toLowerCase();
            const badgeClass = `badge badge-${categoryClass}`;

            row.innerHTML = `
                <td>
                    <div class="transaction-row" style="padding:0; border:none;">
                        <div class="transaction-icon ${isIncome ? 'income' : 'expense'}" style="width:32px; height:32px; font-size:13px;">
                            ${isIncome ? '↙' : '↗'}
                        </div>
                    </div>
                </td>
                <td>
                    <strong style="color: #1f2937; font-size: 13px;">
                        ${escapeHtml(tx.description || tx.category)}
                    </strong>
                </td>
                <td>
                    <span class="${badgeClass}">
                        ${escapeHtml(tx.category || "Other")}
                    </span>
                </td>
                <td style="color: #6b7280; font-size: 12px;">
                    ${formatPrettyDate(tx.transaction_date)}
                </td>
                <td style="text-align: right; font-weight: 700; font-size: 13px;" class="transaction-amount ${isIncome ? 'income' : 'expense'}">
                    ${isIncome ? '+' : '-'}${formatCurrency(tx.amount)}
                </td>
                <td style="text-align: center;">
                    <button class="btn-delete" data-id="${tx.id}" title="Delete Transaction" aria-label="Delete Transaction">
                        🗑
                    </button>
                </td>
            `;

            tableBody.appendChild(row);
        });

        // Attach delete handlers
        tableBody.querySelectorAll(".btn-delete").forEach(btn => {
            btn.addEventListener("click", function () {
                const id = btn.getAttribute("data-id");
                deleteTransaction(id);
            });
        });
    }

    // Delete Transaction
    async function deleteTransaction(id) {
        if (!id) return;
        if (!window.confirm("Are you sure you want to delete this transaction?")) return;

        try {
            const res = await fetch(`/api/transactions/${id}`, {
                method: "DELETE"
            });
            const data = await res.json();

            if (res.ok && data.success) {
                if (typeof showAppToast === "function") {
                    showAppToast("Transaction deleted successfully");
                }
                allTransactions = allTransactions.filter(tx => String(tx.id) !== String(id));
                applyFilters();
            } else {
                alert(data.message || "Failed to delete transaction");
            }
        } catch (err) {
            alert("Error deleting transaction: " + err.message);
        }
    }

    // Event listeners
    if (searchInput) {
        searchInput.addEventListener("input", applyFilters);
    }

    typePills.forEach(pill => {
        pill.addEventListener("click", function () {
            typePills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            currentTypeFilter = pill.getAttribute("data-type") || "all";
            applyFilters();
        });
    });

    if (categorySelect) categorySelect.addEventListener("change", applyFilters);
    if (monthSelect) monthSelect.addEventListener("change", applyFilters);
    if (sortSelect) sortSelect.addEventListener("change", applyFilters);

    if (resetFiltersBtn) {
        resetFiltersBtn.addEventListener("click", function () {
            if (searchInput) searchInput.value = "";
            currentTypeFilter = "all";
            typePills.forEach(p => {
                if (p.getAttribute("data-type") === "all") p.classList.add("active");
                else p.classList.remove("active");
            });
            if (categorySelect) categorySelect.value = "all";
            if (monthSelect) monthSelect.value = "all";
            if (sortSelect) sortSelect.value = "date-desc";
            applyFilters();
        });
    }

    // Auto-refresh when modal adds a transaction
    window.addEventListener("transaction-added", function () {
        loadTransactions();
    });

    // Start
    loadTransactions();

});

