from flask import Blueprint, request, jsonify, session
from database import get_db_connection
from datetime import datetime


transactions = Blueprint("transactions", __name__)


# =========================================================
# ADD TRANSACTION
# =========================================================

@transactions.route("/transactions", methods=["POST"])
def add_transaction():

    if "user_id" not in session:
        return jsonify({
            "success": False,
            "message": "Please login first"
        }), 401

    user_id = session["user_id"]

    data = request.get_json()

    if not data:
        return jsonify({
            "success": False,
            "message": "Invalid request data"
        }), 400

    transaction_type = data.get("type")
    amount = data.get("amount")
    category = data.get("category")
    description = data.get("description")
    transaction_date = data.get("date")

    if (
        not transaction_type
        or not amount
        or not category
        or not transaction_date
    ):
        return jsonify({
            "success": False,
            "message": "Required fields are missing"
        }), 400

    if transaction_type not in ["income", "expense"]:
        return jsonify({
            "success": False,
            "message": "Transaction type must be income or expense"
        }), 400

    try:

        amount = float(amount)

        if amount <= 0:
            return jsonify({
                "success": False,
                "message": "Amount must be greater than 0"
            }), 400

    except (ValueError, TypeError):

        return jsonify({
            "success": False,
            "message": "Invalid amount"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    try:

        cursor.execute("""
            INSERT INTO transactions
            (
                user_id,
                type,
                amount,
                category,
                description,
                transaction_date
            )
            VALUES
            (
                %s,
                %s,
                %s,
                %s,
                %s,
                %s
            )
        """, (
            user_id,
            transaction_type,
            amount,
            category,
            description,
            transaction_date
        ))

        connection.commit()

        return jsonify({
            "success": True,
            "message": "Transaction added successfully",
            "transaction_id": cursor.lastrowid
        }), 201

    except Exception as error:

        connection.rollback()

        print(
            "Add transaction error:",
            error
        )

        return jsonify({
            "success": False,
            "message": "Failed to add transaction"
        }), 500

    finally:

        cursor.close()
        connection.close()
# =========================================================
# GET ALL TRANSACTIONS
# =========================================================

@transactions.route("/transactions", methods=["GET"])
def get_transactions():

    if "user_id" not in session:
        return jsonify({
            "success": False,
            "message": "Please login first"
        }), 401

    user_id = session["user_id"]

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute("""
            SELECT
                id,
                type,
                amount,
                category,
                description,
                transaction_date,
                created_at

            FROM transactions

            WHERE user_id = %s

            ORDER BY
                transaction_date DESC,
                id DESC
        """, (
            user_id,
        ))

        result = cursor.fetchall()

        for transaction in result:

            transaction["amount"] = float(
                transaction["amount"] or 0
            )

            if transaction["transaction_date"]:

                transaction["transaction_date"] = str(
                    transaction["transaction_date"]
                )

            if transaction["created_at"]:

                transaction["created_at"] = str(
                    transaction["created_at"]
                )

        return jsonify({
            "success": True,
            "transactions": result
        }), 200

    except Exception as error:

        print(
            "Get transactions error:",
            error
        )

        return jsonify({
            "success": False,
            "message": "Failed to load transactions"
        }), 500

    finally:

        cursor.close()
        connection.close()
# =========================================================
# DASHBOARD ANALYTICS
# =========================================================

@transactions.route("/dashboard-analytics", methods=["GET"])
def dashboard_analytics():

    if "user_id" not in session:
        return jsonify({
            "success": False,
            "message": "Please login first"
        }), 401

    user_id = session["user_id"]

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        # =====================================================
        # TOTAL BALANCE
        # =====================================================

        cursor.execute("""
            SELECT
                COALESCE(
                    SUM(
                        CASE
                            WHEN type = 'income'
                                THEN amount
                            WHEN type = 'expense'
                                THEN -amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS balance

            FROM transactions

            WHERE user_id = %s
        """, (
            user_id,
        ))

        balance_result = cursor.fetchone()

        total_balance = float(
            balance_result["balance"] or 0
        )


        # =====================================================
        # CURRENT MONTH INCOME
        # =====================================================

        cursor.execute("""
            SELECT
                COALESCE(SUM(amount), 0) AS income

            FROM transactions

            WHERE user_id = %s

              AND type = 'income'

              AND YEAR(transaction_date) = YEAR(CURDATE())

              AND MONTH(transaction_date) = MONTH(CURDATE())
        """, (
            user_id,
        ))

        current_income = float(
            cursor.fetchone()["income"] or 0
        )


        # =====================================================
        # CURRENT MONTH EXPENSE
        # =====================================================

        cursor.execute("""
            SELECT
                COALESCE(SUM(amount), 0) AS expense

            FROM transactions

            WHERE user_id = %s

              AND type = 'expense'

              AND YEAR(transaction_date) = YEAR(CURDATE())

              AND MONTH(transaction_date) = MONTH(CURDATE())
        """, (
            user_id,
        ))

        current_expense = float(
            cursor.fetchone()["expense"] or 0
        )


        # =====================================================
        # SAVINGS RATE
        # =====================================================

        current_savings = (
            current_income - current_expense
        )

        if current_income > 0:

            savings_rate = (
                current_savings /
                current_income
            ) * 100

        else:

            savings_rate = 0


        # =====================================================
        # PREVIOUS MONTH INCOME
        # =====================================================

        cursor.execute("""
            SELECT
                COALESCE(SUM(amount), 0) AS income

            FROM transactions

            WHERE user_id = %s

              AND type = 'income'

              AND YEAR(transaction_date)
                  = YEAR(
                      DATE_SUB(
                          CURDATE(),
                          INTERVAL 1 MONTH
                      )
                  )

              AND MONTH(transaction_date)
                  = MONTH(
                      DATE_SUB(
                          CURDATE(),
                          INTERVAL 1 MONTH
                      )
                  )
        """, (
            user_id,
        ))

        previous_income = float(
            cursor.fetchone()["income"] or 0
        )


        # =====================================================
        # PREVIOUS MONTH EXPENSE
        # =====================================================

        cursor.execute("""
            SELECT
                COALESCE(SUM(amount), 0) AS expense

            FROM transactions

            WHERE user_id = %s

              AND type = 'expense'

              AND YEAR(transaction_date)
                  = YEAR(
                      DATE_SUB(
                          CURDATE(),
                          INTERVAL 1 MONTH
                      )
                  )

              AND MONTH(transaction_date)
                  = MONTH(
                      DATE_SUB(
                          CURDATE(),
                          INTERVAL 1 MONTH
                      )
                  )
        """, (
            user_id,
        ))

        previous_expense = float(
            cursor.fetchone()["expense"] or 0
        )


        # =====================================================
        # INCOME CHANGE
        # =====================================================

        if previous_income > 0:

            income_change = (
                (
                    current_income -
                    previous_income
                )
                /
                previous_income
            ) * 100

        else:

            income_change = 0


        # =====================================================
        # EXPENSE CHANGE
        # =====================================================

        if previous_expense > 0:

            expense_change = (
                (
                    current_expense -
                    previous_expense
                )
                /
                previous_expense
            ) * 100

        else:

            expense_change = 0


        # =====================================================
        # CASH FLOW - LAST 6 MONTHS
        # =====================================================

        cursor.execute("""
            SELECT

                DATE_FORMAT(
                    transaction_date,
                    '%%Y-%%m'
                ) AS month,

                COALESCE(
                    SUM(
                        CASE
                            WHEN type = 'income'
                                THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS income,

                COALESCE(
                    SUM(
                        CASE
                            WHEN type = 'expense'
                                THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS expense

            FROM transactions

            WHERE user_id = %s

              AND transaction_date >=
                  DATE_FORMAT(
                      DATE_SUB(
                          CURDATE(),
                          INTERVAL 5 MONTH
                      ),
                      '%%Y-%%m-01'
                  )

            GROUP BY
                DATE_FORMAT(
                    transaction_date,
                    '%%Y-%%m'
                )

            ORDER BY month ASC

        """, (
            user_id,
        ))

        cash_flow_result = cursor.fetchall()

        for month in cash_flow_result:

            month["income"] = float(
                month["income"] or 0
            )

            month["expense"] = float(
                month["expense"] or 0
            )


        # =====================================================
        # CURRENT MONTH EXPENSE BREAKDOWN
        # =====================================================

        cursor.execute("""
            SELECT

                category,

                COALESCE(
                    SUM(amount),
                    0
                ) AS amount

            FROM transactions

            WHERE user_id = %s

              AND type = 'expense'

              AND YEAR(transaction_date)
                  = YEAR(CURDATE())

              AND MONTH(transaction_date)
                  = MONTH(CURDATE())

            GROUP BY category

            ORDER BY amount DESC

        """, (
            user_id,
        ))

        expense_breakdown_result = cursor.fetchall()

        expense_breakdown = []

        for item in expense_breakdown_result:

            expense_breakdown.append({
                "category": item["category"],
                "amount": float(
                    item["amount"] or 0
                )
            })


        return jsonify({

            "success": True,

            "summary": {

                "balance":
                    total_balance,

                "income":
                    current_income,

                "expense":
                    current_expense,

                "savings_rate":
                    round(
                        savings_rate,
                        2
                    ),

                "income_change":
                    round(
                        income_change,
                        2
                    ),

                "expense_change":
                    round(
                        expense_change,
                        2
                    )
            },

            "cash_flow":
                cash_flow_result,

            "expense_breakdown":
                expense_breakdown

        }), 200


    except Exception as error:

        print(
            "Dashboard analytics error:",
            error
        )

        return jsonify({
            "success": False,
            "message":
                "Failed to load dashboard analytics"
        }), 500

    finally:

        cursor.close()
        connection.close()
# =========================================================
# DASHBOARD ANALYTICS BY SELECTED MONTH
# =========================================================

@transactions.route(
    "/dashboard-analytics-by-month",
    methods=["GET"]
)
def dashboard_analytics_by_month():

    # =====================================================
    # LOGIN CHECK
    # =====================================================

    if "user_id" not in session:

        return jsonify({
            "success": False,
            "message": "Please login first"
        }), 401


    user_id = session["user_id"]


    # =====================================================
    # GET MONTH
    # =====================================================

    selected_month = request.args.get("month")


    if not selected_month:

        selected_month = datetime.now().strftime(
            "%Y-%m"
        )


    # =====================================================
    # VALIDATE MONTH
    # =====================================================

    try:

        selected_date = datetime.strptime(
            selected_month,
            "%Y-%m"
        )

        selected_month = selected_date.strftime(
            "%Y-%m"
        )

    except ValueError:

        return jsonify({
            "success": False,
            "message":
                "Invalid month format. Use YYYY-MM."
        }), 400


    # =====================================================
    # CREATE DATE RANGE
    #
    # Example:
    #
    # selected month = 2026-10
    #
    # start = 2026-10-01
    # end   = 2026-11-01
    #
    # =====================================================

    month_start = selected_date.replace(
        day=1
    )

    if selected_date.month == 12:

        next_month_start = selected_date.replace(
            year=selected_date.year + 1,
            month=1,
            day=1
        )

    else:

        next_month_start = selected_date.replace(
            month=selected_date.month + 1,
            day=1
        )


    start_date = month_start.strftime(
        "%Y-%m-%d"
    )

    end_date = next_month_start.strftime(
        "%Y-%m-%d"
    )


    connection = get_db_connection()

    cursor = connection.cursor(
        dictionary=True
    )


    try:

        # =================================================
        # SELECTED MONTH INCOME
        # =================================================

        cursor.execute("""
            SELECT
                COALESCE(
                    SUM(amount),
                    0
                ) AS income

            FROM transactions

            WHERE user_id = %s

              AND type = 'income'

              AND transaction_date >= %s

              AND transaction_date < %s

        """, (
            user_id,
            start_date,
            end_date
        ))

        income_result = cursor.fetchone()

        selected_income = float(
            income_result["income"] or 0
        )


        # =================================================
        # SELECTED MONTH EXPENSE
        # =================================================

        cursor.execute("""
            SELECT
                COALESCE(
                    SUM(amount),
                    0
                ) AS expense

            FROM transactions

            WHERE user_id = %s

              AND type = 'expense'

              AND transaction_date >= %s

              AND transaction_date < %s

        """, (
            user_id,
            start_date,
            end_date
        ))

        expense_result = cursor.fetchone()

        selected_expense = float(
            expense_result["expense"] or 0
        )


        # =================================================
        # SAVINGS
        # =================================================

        selected_savings = (
            selected_income -
            selected_expense
        )


        if selected_income > 0:

            savings_rate = (
                selected_savings /
                selected_income
            ) * 100

        else:

            savings_rate = 0


        # =================================================
        # BALANCE AT END OF SELECTED MONTH
        # =================================================

        cursor.execute("""
            SELECT

                COALESCE(
                    SUM(
                        CASE

                            WHEN type = 'income'
                                THEN amount

                            WHEN type = 'expense'
                                THEN -amount

                            ELSE 0

                        END
                    ),
                    0
                ) AS balance

            FROM transactions

            WHERE user_id = %s

              AND transaction_date < %s

        """, (
            user_id,
            end_date
        ))

        balance_result = cursor.fetchone()

        selected_balance = float(
            balance_result["balance"] or 0
        )


        # =================================================
        # PREVIOUS MONTH DATE RANGE
        # =================================================

        previous_month_start_date = (
            month_start
            .replace(day=1)
        )


        if month_start.month == 1:

            previous_month_start = month_start.replace(
                year=month_start.year - 1,
                month=12,
                day=1
            )

        else:

            previous_month_start = month_start.replace(
                month=month_start.month - 1,
                day=1
            )


        previous_start_date = (
            previous_month_start.strftime(
                "%Y-%m-%d"
            )
        )


        # =================================================
        # PREVIOUS MONTH INCOME + EXPENSE
        # =================================================

        cursor.execute("""
            SELECT

                COALESCE(
                    SUM(
                        CASE
                            WHEN type = 'income'
                                THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS income,

                COALESCE(
                    SUM(
                        CASE
                            WHEN type = 'expense'
                                THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS expense

            FROM transactions

            WHERE user_id = %s

              AND transaction_date >= %s

              AND transaction_date < %s

        """, (
            user_id,
            previous_start_date,
            start_date
        ))

        previous_result = cursor.fetchone()

        previous_income = float(
            previous_result["income"] or 0
        )

        previous_expense = float(
            previous_result["expense"] or 0
        )


        # =================================================
        # INCOME CHANGE
        # =================================================

        if previous_income > 0:

            income_change = (
                (
                    selected_income -
                    previous_income
                )
                /
                previous_income
            ) * 100

        else:

            income_change = 0


        # =================================================
        # EXPENSE CHANGE
        # =================================================

        if previous_expense > 0:

            expense_change = (
                (
                    selected_expense -
                    previous_expense
                )
                /
                previous_expense
            ) * 100

        else:

            expense_change = 0


        # =================================================
        # EXPENSE BREAKDOWN
        # =================================================

        cursor.execute("""
            SELECT

                category,

                COALESCE(
                    SUM(amount),
                    0
                ) AS amount

            FROM transactions

            WHERE user_id = %s

              AND type = 'expense'

              AND transaction_date >= %s

              AND transaction_date < %s

            GROUP BY category

            ORDER BY amount DESC

        """, (
            user_id,
            start_date,
            end_date
        ))

        expense_breakdown_result = (
            cursor.fetchall()
        )


        expense_breakdown = []


        for item in expense_breakdown_result:

            expense_breakdown.append({

                "category":
                    item["category"],

                "amount":
                    float(
                        item["amount"] or 0
                    )
            })


        # =================================================
        # SELECTED MONTH TRANSACTIONS
        # =================================================

        cursor.execute("""
            SELECT

                id,
                type,
                amount,
                category,
                description,
                transaction_date,
                created_at

            FROM transactions

            WHERE user_id = %s

              AND transaction_date >= %s

              AND transaction_date < %s

            ORDER BY
                transaction_date DESC,
                id DESC

        """, (
            user_id,
            start_date,
            end_date
        ))


        selected_transactions = (
            cursor.fetchall()
        )


        for transaction in selected_transactions:

            transaction["amount"] = float(
                transaction["amount"] or 0
            )


            if transaction["transaction_date"]:

                transaction["transaction_date"] = str(
                    transaction["transaction_date"]
                )


            if transaction["created_at"]:

                transaction["created_at"] = str(
                    transaction["created_at"]
                )


        # =================================================
        # SELECTED MONTH BUDGET
        # =================================================

        cursor.execute("""
            SELECT

                id,
                amount,
                month

            FROM budgets

            WHERE user_id = %s

              AND month = %s

            LIMIT 1

        """, (
            user_id,
            selected_month
        ))


        budget_result = cursor.fetchone()


        if budget_result:

            budget = {

                "id":
                    budget_result["id"],

                "amount":
                    float(
                        budget_result["amount"] or 0
                    ),

                "month":
                    str(
                        budget_result["month"]
                    )
            }

        else:

            budget = {

                "id":
                    None,

                "amount":
                    0,

                "month":
                    selected_month
            }


        # =================================================
        # FINAL RESPONSE
        # =================================================

        response_data = {

            "success": True,

            "month":
                selected_month,

            "summary": {

                "balance":
                    selected_balance,

                "income":
                    selected_income,

                "expense":
                    selected_expense,

                "savings":
                    selected_savings,

                "savings_rate":
                    round(
                        savings_rate,
                        2
                    ),

                "income_change":
                    round(
                        income_change,
                        2
                    ),

                "expense_change":
                    round(
                        expense_change,
                        2
                    )
            },

            "expense_breakdown":
                expense_breakdown,

            "transactions":
                selected_transactions,

            "budget":
                budget
        }


        print(
            "\n===================================="
        )

        print(
            "SELECTED MONTH:",
            selected_month
        )

        print(
            "START DATE:",
            start_date
        )

        print(
            "END DATE:",
            end_date
        )

        print(
            "INCOME:",
            selected_income
        )

        print(
            "EXPENSE:",
            selected_expense
        )

        print(
            "SAVINGS:",
            selected_savings
        )

        print(
            "TRANSACTIONS:",
            len(selected_transactions)
        )

        print(
            "====================================\n"
        )


        return jsonify(
            response_data
        ), 200


    except Exception as error:

        print(
            "\nSelected month analytics error:",
            error
        )

        return jsonify({

            "success": False,

            "message":
                "Failed to load selected month analytics",

            "error":
                str(error)

        }), 500


    finally:

        cursor.close()
        connection.close()
# =========================================================
# GET CURRENT MONTH BUDGET
# =========================================================

@transactions.route("/budget", methods=["GET"])
def get_budget():

    if "user_id" not in session:

        return jsonify({
            "success": False,
            "message": "Please login first"
        }), 401


    user_id = session["user_id"]

    current_month = datetime.now().strftime(
        "%Y-%m"
    )


    connection = get_db_connection()

    cursor = connection.cursor(
        dictionary=True
    )


    try:

        cursor.execute("""
            SELECT

                id,
                amount,
                month

            FROM budgets

            WHERE user_id = %s

              AND month = %s

            LIMIT 1

        """, (
            user_id,
            current_month
        ))


        budget = cursor.fetchone()


        if budget:

            return jsonify({

                "success": True,

                "budget": {

                    "id":
                        budget["id"],

                    "amount":
                        float(
                            budget["amount"] or 0
                        ),

                    "month":
                        str(
                            budget["month"]
                        )
                }

            }), 200


        return jsonify({

            "success": True,

            "budget": {

                "id":
                    None,

                "amount":
                    0,

                "month":
                    current_month
            }

        }), 200


    except Exception as error:

        print(
            "Get budget error:",
            error
        )

        return jsonify({

            "success": False,

            "message":
                "Failed to load budget"

        }), 500


    finally:

        cursor.close()
        connection.close()


# =========================================================
# SAVE / UPDATE CURRENT MONTH BUDGET
# =========================================================

@transactions.route("/budget", methods=["POST"])
def save_budget():

    if "user_id" not in session:

        return jsonify({
            "success": False,
            "message": "Please login first"
        }), 401


    data = request.get_json()


    if not data:

        return jsonify({
            "success": False,
            "message": "Invalid request data"
        }), 400


    amount = data.get("amount")


    if amount is None:

        return jsonify({
            "success": False,
            "message":
                "Budget amount is required"
        }), 400


    try:

        amount = float(amount)

        if amount <= 0:

            return jsonify({
                "success": False,
                "message":
                    "Budget must be greater than 0"
            }), 400

    except (ValueError, TypeError):

        return jsonify({
            "success": False,
            "message":
                "Invalid budget amount"
        }), 400


    user_id = session["user_id"]

    current_month = datetime.now().strftime(
        "%Y-%m"
    )


    connection = get_db_connection()

    cursor = connection.cursor()


    try:

        # =================================================
        # CHECK EXISTING BUDGET
        # =================================================

        cursor.execute("""
            SELECT id

            FROM budgets

            WHERE user_id = %s

              AND month = %s

            LIMIT 1

        """, (
            user_id,
            current_month
        ))


        existing_budget = cursor.fetchone()


        # =================================================
        # UPDATE
        # =================================================

        if existing_budget:

            cursor.execute("""
                UPDATE budgets

                SET amount = %s

                WHERE id = %s

            """, (
                amount,
                existing_budget[0]
            ))


        # =================================================
        # INSERT
        # =================================================

        else:

            cursor.execute("""
                INSERT INTO budgets
                (
                    user_id,
                    amount,
                    month
                )

                VALUES
                (
                    %s,
                    %s,
                    %s
                )

            """, (
                user_id,
                amount,
                current_month
            ))


        connection.commit()


        return jsonify({

            "success": True,

            "message":
                "Budget saved successfully",

            "amount":
                amount,

            "month":
                current_month

        }), 200


    except Exception as error:

        connection.rollback()

        print(
            "Save budget error:",
            error
        )

        return jsonify({

            "success": False,

            "message":
                "Failed to save budget"

        }), 500


    finally:

        cursor.close()
        connection.close()


# =========================================================
# DELETE TRANSACTION
# =========================================================

@transactions.route("/transactions/<int:transaction_id>", methods=["DELETE"])
def delete_transaction(transaction_id):

    if "user_id" not in session:
        return jsonify({
            "success": False,
            "message": "Please login first"
        }), 401

    user_id = session["user_id"]
    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute(
            "DELETE FROM transactions WHERE id = %s AND user_id = %s",
            (transaction_id, user_id)
        )
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "success": False,
                "message": "Transaction not found or unauthorized"
            }), 404

        return jsonify({
            "success": True,
            "message": "Transaction deleted successfully"
        }), 200

    except Exception as error:
        connection.rollback()
        print("Delete transaction error:", error)
        return jsonify({
            "success": False,
            "message": "Failed to delete transaction"
        }), 500

    finally:
        cursor.close()
        connection.close()
