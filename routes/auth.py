from flask import Blueprint, request, jsonify, session
from database import get_db_connection
from werkzeug.security import generate_password_hash, check_password_hash


# =====================================
# CREATE AUTH BLUEPRINT
# =====================================

auth = Blueprint("auth", __name__)


# =====================================
# REGISTER
# =====================================

@auth.route("/register", methods=["POST"])
def register():

    data = request.get_json()

    name = data.get("name")
    email = data.get("email")
    password = data.get("password")

    # Check required fields
    if not name or not email or not password:

        return jsonify({
            "success": False,
            "message": "All fields are required"
        }), 400

    # Connect to database
    connection = get_db_connection()
    cursor = connection.cursor()

    try:

        # Check whether email already exists
        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        existing_user = cursor.fetchone()

        if existing_user:

            return jsonify({
                "success": False,
                "message": "Email already registered"
            }), 409

        # =====================================
        # HASH PASSWORD
        # =====================================

        hashed_password = generate_password_hash(password)

        # =====================================
        # INSERT USER INTO DATABASE
        # =====================================

        cursor.execute(
            """
            INSERT INTO users
            (name, email, password)
            VALUES (%s, %s, %s)
            """,
            (
                name,
                email,
                hashed_password
            )
        )

        # Save changes
        connection.commit()

        return jsonify({
            "success": True,
            "message": "Registration successful"
        }), 201

    except Exception as error:

        connection.rollback()

        return jsonify({
            "success": False,
            "message": f"Registration failed: {error}"
        }), 500

    finally:

        cursor.close()
        connection.close()


# =====================================
# LOGIN
# =====================================

@auth.route("/login", methods=["POST"])
def login():

    data = request.get_json()

    email = data.get("email")
    password = data.get("password")

    if not email or not password:

        return jsonify({
            "success": False,
            "message": "Email and password are required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:

        cursor.execute(
            """
            SELECT id, name, email, password
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        user = cursor.fetchone()

        if not user:

            return jsonify({
                "success": False,
                "message": "Invalid email or password"
            }), 401

        # Check hashed password
        if not check_password_hash(user["password"], password):

            return jsonify({
                "success": False,
                "message": "Invalid email or password"
            }), 401

        # Store user information in session
        session["user_id"] = user["id"]
        session["user_name"] = user["name"]
        session["user_email"] = user["email"]

        return jsonify({
            "success": True,
            "message": "Login successful",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"]
            }
        }), 200

    finally:

        cursor.close()
        connection.close()


# =====================================
# LOGOUT
# =====================================

@auth.route("/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "success": True,
        "message": "Logout successful"
    }), 200