import os
import json
import uuid
import datetime
from threading import Lock

class JSONDatabase:
    def __init__(self, filepath="data/db.json"):
        self.filepath = filepath
        self.lock = Lock()
        self.data = {
            "users": [],
            "tasks": [],
            "comments": []
        }
        self._ensure_db()

    def _ensure_db(self):
        with self.lock:
            # Create folder if it doesn't exist
            folder = os.path.dirname(self.filepath)
            if folder and not os.path.exists(folder):
                os.makedirs(folder)
            
            # Create file if it doesn't exist, or load it
            if not os.path.exists(self.filepath):
                self._save_unlocked()
            else:
                try:
                    with open(self.filepath, "r", encoding="utf-8") as f:
                        loaded = json.load(f)
                        # Ensure all root collections exist
                        for key in self.data.keys():
                            if key not in loaded:
                                loaded[key] = []
                        self.data = loaded
                except Exception:
                    # In case of corruption, re-initialize
                    self._save_unlocked()

    def _save_unlocked(self):
        with open(self.filepath, "w", encoding="utf-8") as f:
            json.dump(self.data, f, indent=4, ensure_ascii=False)

    def save(self):
        with self.lock:
            self._save_unlocked()

    # User operations
    def get_users(self):
        with self.lock:
            return list(self.data["users"])

    def get_user(self, username):
        with self.lock:
            for user in self.data["users"]:
                if user["username"].lower() == username.lower():
                    return user
            return None

    def register_user(self, username, password_hash, full_name):
        with self.lock:
            # Check duplicate
            for user in self.data["users"]:
                if user["username"].lower() == username.lower():
                    return None
            
            new_user = {
                "username": username,
                "password_hash": password_hash,
                "full_name": full_name,
                "created_at": datetime.datetime.utcnow().isoformat()
            }
            self.data["users"].append(new_user)
            self._save_unlocked()
            return new_user

    # Task operations
    def get_tasks(self):
        with self.lock:
            return list(self.data["tasks"])

    def get_task(self, task_id):
        with self.lock:
            for task in self.data["tasks"]:
                if task["id"] == task_id:
                    return task
            return None

    def create_task(self, title, description, created_by, status="todo", priority="medium", due_date=None, tags=None, subtasks=None):
        with self.lock:
            task = {
                "id": str(uuid.uuid4()),
                "title": title,
                "description": description or "",
                "status": status,
                "priority": priority,
                "due_date": due_date,
                "tags": tags or [],
                "subtasks": subtasks or [], # list of {id, text, completed}
                "created_by": created_by,
                "created_at": datetime.datetime.utcnow().isoformat(),
                "updated_at": datetime.datetime.utcnow().isoformat(),
                "assignee": None
            }
            self.data["tasks"].append(task)
            self._save_unlocked()
            return task

    def update_task(self, task_id, update_fields):
        with self.lock:
            for task in self.data["tasks"]:
                if task["id"] == task_id:
                    # Update fields
                    for field in ["title", "description", "status", "priority", "due_date", "tags", "subtasks", "assignee"]:
                        if field in update_fields:
                            task[field] = update_fields[field]
                    task["updated_at"] = datetime.datetime.utcnow().isoformat()
                    self._save_unlocked()
                    return task
            return None

    def delete_task(self, task_id):
        with self.lock:
            original_len = len(self.data["tasks"])
            self.data["tasks"] = [t for t in self.data["tasks"] if t["id"] != task_id]
            # Also clean up comments
            self.data["comments"] = [c for c in self.data["comments"] if c["task_id"] != task_id]
            deleted = len(self.data["tasks"]) < original_len
            if deleted:
                self._save_unlocked()
            return deleted

    # Comment operations
    def get_comments(self, task_id):
        with self.lock:
            return [c for c in self.data["comments"] if c["task_id"] == task_id]

    def add_comment(self, task_id, username, text):
        with self.lock:
            # Check task exists
            task_exists = False
            for task in self.data["tasks"]:
                if task["id"] == task_id:
                    task_exists = True
                    break
            
            if not task_exists:
                return None
            
            comment = {
                "id": str(uuid.uuid4()),
                "task_id": task_id,
                "username": username,
                "text": text,
                "created_at": datetime.datetime.utcnow().isoformat()
            }
            self.data["comments"].append(comment)
            self._save_unlocked()
            return comment

# Global single instance of the database
base_dir = os.path.dirname(os.path.abspath(__file__))
db_path = os.path.join(base_dir, "data", "db.json")
db = JSONDatabase(filepath=db_path)
