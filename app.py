from flask import Flask, render_template, session, redirect

from routes.auth import auth
from routes.transactions import transactions


# =====================================
# CREATE FLASK APP
# =====================================

app = Flask(__name__)

# Secret key for sessions
app.secret_key = "personal-finance-secret-key"


# =====================================
# HELPER FUNCTIONS
# =====================================

def get_user_initials(name):
    if not name:
        return "MA"
    parts = name.strip().split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[1][0]).upper()
    return name[:2].upper()


# =====================================
# REGISTER API BLUEPRINTS
# =====================================

app.register_blueprint(
    auth,
    url_prefix="/api"
)

app.register_blueprint(
    transactions,
    url_prefix="/api"
)


# =====================================
# DASHBOARD PAGE
# =====================================

@app.route("/")
@app.route("/dashboard")
def dashboard():

    # Check if user is logged in
    if "user_id" not in session:
        return redirect("/login")

    user_name = session.get("user_name", "Mohammed")
    return render_template(
        "dashboard.html",
        active_page="dashboard",
        user_name=user_name,
        user_initials=get_user_initials(user_name)
    )


# =====================================
# TRANSACTIONS PAGE
# =====================================

@app.route("/transactions")
def transactions_page():

    if "user_id" not in session:
        return redirect("/login")

    user_name = session.get("user_name", "Mohammed")
    return render_template(
        "transactions.html",
        active_page="transactions",
        user_name=user_name,
        user_initials=get_user_initials(user_name)
    )


# =====================================
# ANALYTICS PAGE
# =====================================

@app.route("/analytics")
def analytics_page():

    if "user_id" not in session:
        return redirect("/login")

    user_name = session.get("user_name", "Mohammed")
    return render_template(
        "analytics.html",
        active_page="analytics",
        user_name=user_name,
        user_initials=get_user_initials(user_name)
    )


# =====================================
# FORECAST PAGE
# =====================================

@app.route("/forecast")
def forecast_page():

    if "user_id" not in session:
        return redirect("/login")

    user_name = session.get("user_name", "Mohammed")
    return render_template(
        "forecast.html",
        active_page="forecast",
        user_name=user_name,
        user_initials=get_user_initials(user_name)
    )


# =====================================
# BUDGETS PAGE
# =====================================

@app.route("/budgets")
def budgets_page():

    if "user_id" not in session:
        return redirect("/login")

    user_name = session.get("user_name", "Mohammed")
    return render_template(
        "budgets.html",
        active_page="budgets",
        user_name=user_name,
        user_initials=get_user_initials(user_name)
    )


# =====================================
# SETTINGS PAGE
# =====================================

@app.route("/settings")
def settings_page():

    if "user_id" not in session:
        return redirect("/login")

    user_name = session.get("user_name", "Mohammed")
    user_email = session.get("user_email", "mohammed@example.com")
    return render_template(
        "settings.html",
        active_page="settings",
        user_name=user_name,
        user_email=user_email,
        user_initials=get_user_initials(user_name)
    )


# =====================================
# REGISTER PAGE
# =====================================

@app.route("/register")
def register_page():

    # If already logged in, go to dashboard
    if "user_id" in session:
        return redirect("/")

    return render_template("register.html")


# =====================================
# LOGIN PAGE
# =====================================

@app.route("/login")
def login_page():

    # If already logged in, go to dashboard
    if "user_id" in session:
        return redirect("/")

    return render_template("login.html")


# =====================================
# DATABASE CONNECTION TEST
# =====================================

@app.route("/test-db")
def test_db():

    try:

        from database import get_db_connection

        connection = get_db_connection()

        if connection.is_connected():

            connection.close()

            return "Database connected successfully! ✅"

        return "Database connection failed! ❌"

    except Exception as error:

        return f"Database error: {error}"


# =====================================
# RUN APPLICATION
# =====================================

if __name__ == "__main__":
    app.run(debug=True)
