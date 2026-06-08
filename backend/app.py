import json
from flask import Flask, jsonify, request
from flask_cors import CORS
# pyrefly: ignore [missing-import]
from flask_sock import Sock
from werkzeug.security import generate_password_hash, check_password_hash

from db import db
from auth import generate_token, token_required

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes and origins
sock = Sock(app)

# Active websocket clients
connected_clients = set()

def broadcast_update(event_type, data):
    """
    Broadcasts updates to all connected websocket clients in JSON format.
    """
    message = json.dumps({
        "type": event_type,
        "payload": data
    })
    # Copy set to avoid concurrent modification issues during iteration
    for client in list(connected_clients):
        try:
            client.send(message)
        except Exception:
            connected_clients.discard(client)

@sock.route("/ws")
def handle_ws(ws):
    """
    Websocket route to maintain real-time sync with frontend clients.
    """
    connected_clients.add(ws)
    try:
        while True:
            # Wait for any incoming message to keep connection open.
            # Real CRUD mutations happen via HTTP REST APIs, which then call broadcast_update.
            msg = ws.receive()
            if msg is None:
                break
    except Exception:
        pass
    finally:
        connected_clients.discard(ws)

@app.route("/", methods=["GET"])
def index():
    return jsonify({"status": "running", "message": "TaskNexus Backend API is running successfully!"})

# --- AUTHENTICATION ROUTES ---

@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.json or {}
    username = data.get("username", "").strip()
    password = data.get("password", "").strip()
    full_name = data.get("full_name", "").strip()

    if not username or not password or not full_name:
        return jsonify({"message": "All fields are required"}), 400

    if db.get_user(username):
        return jsonify({"message": "Username already exists"}), 400

    password_hash = generate_password_hash(password)
    user = db.register_user(username, password_hash, full_name)
    
    if not user:
        return jsonify({"message": "Registration failed"}), 400

    token = generate_token(username)
    return jsonify({
        "token": token,
        "user": {
            "username": user["username"],
            "full_name": user["full_name"],
            "created_at": user["created_at"]
        }
    }), 201

@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.json or {}
    username = data.get("username", "").strip()
    password = data.get("password", "").strip()

    if not username or not password:
        return jsonify({"message": "Username and password are required"}), 400

    user = db.get_user(username)
    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"message": "Invalid username or password"}), 401

    token = generate_token(username)
    return jsonify({
        "token": token,
        "user": {
            "username": user["username"],
            "full_name": user["full_name"],
            "created_at": user["created_at"]
        }
    })

@app.route("/api/auth/me", methods=["GET"])
@token_required
def me(current_user):
    return jsonify({
        "username": current_user["username"],
        "full_name": current_user["full_name"],
        "created_at": current_user["created_at"]
    })

# --- TASK CRUD ROUTES ---

@app.route("/api/tasks", methods=["GET"])
@token_required
def get_tasks(current_user):
    tasks = db.get_tasks()
    return jsonify(tasks)

@app.route("/api/tasks", methods=["POST"])
@token_required
def create_task(current_user):
    data = request.json or {}
    title = data.get("title", "").strip()
    description = data.get("description", "").strip()
    status = data.get("status", "todo")
    priority = data.get("priority", "medium")
    due_date = data.get("due_date")
    tags = data.get("tags", [])
    subtasks = data.get("subtasks", [])

    if not title:
        return jsonify({"message": "Task title is required"}), 400

    task = db.create_task(
        title=title,
        description=description,
        created_by=current_user["username"],
        status=status,
        priority=priority,
        due_date=due_date,
        tags=tags,
        subtasks=subtasks
    )

    # Notify all clients about the new task
    broadcast_update("TASK_CREATED", {
        "task": task,
        "user": current_user["full_name"]
    })

    return jsonify(task), 201

@app.route("/api/tasks/<task_id>", methods=["PUT"])
@token_required
def update_task(current_user, task_id):
    data = request.json or {}
    
    # Ensure task exists
    existing_task = db.get_task(task_id)
    if not existing_task:
        return jsonify({"message": "Task not found"}), 404

    # Perform update
    updated_task = db.update_task(task_id, data)
    if not updated_task:
        return jsonify({"message": "Update failed"}), 400

    # Notify all clients about the update
    broadcast_update("TASK_UPDATED", {
        "task": updated_task,
        "user": current_user["full_name"]
    })

    return jsonify(updated_task)

@app.route("/api/tasks/<task_id>", methods=["DELETE"])
@token_required
def delete_task(current_user, task_id):
    existing_task = db.get_task(task_id)
    if not existing_task:
        return jsonify({"message": "Task not found"}), 404

    deleted = db.delete_task(task_id)
    if not deleted:
        return jsonify({"message": "Deletion failed"}), 400

    # Notify all clients about deletion
    broadcast_update("TASK_DELETED", {
        "id": task_id,
        "title": existing_task["title"],
        "user": current_user["full_name"]
    })

    return jsonify({"message": "Task deleted successfully"})

# --- COMMENT ROUTES ---

@app.route("/api/tasks/<task_id>/comments", methods=["GET"])
@token_required
def get_comments(current_user, task_id):
    # Verify task exists
    if not db.get_task(task_id):
        return jsonify({"message": "Task not found"}), 404
        
    comments = db.get_comments(task_id)
    return jsonify(comments)

@app.route("/api/tasks/<task_id>/comments", methods=["POST"])
@token_required
def add_comment(current_user, task_id):
    data = request.json or {}
    text = data.get("text", "").strip()

    if not text:
        return jsonify({"message": "Comment text cannot be empty"}), 400

    # Verify task exists
    task = db.get_task(task_id)
    if not task:
        return jsonify({"message": "Task not found"}), 404

    comment = db.add_comment(task_id, current_user["username"], text)
    if not comment:
        return jsonify({"message": "Could not add comment"}), 400

    # Broadcast comment addition
    broadcast_update("COMMENT_ADDED", {
        "comment": comment,
        "task_title": task["title"],
        "user": current_user["full_name"]
    })

    return jsonify(comment), 201

# --- GET ALL USERS (for assigning tasks) ---
@app.route("/api/users", methods=["GET"])
@token_required
def get_users(current_user):
    users = db.get_users()
    # Return safe user data
    safe_users = [{"username": u["username"], "full_name": u["full_name"]} for u in users]
    return jsonify(safe_users)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
