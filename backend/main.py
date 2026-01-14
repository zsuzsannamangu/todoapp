from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import sqlite3
import os

app = FastAPI(title="Todo API", version="1.0.0")

# Global exception handler to ensure CORS headers on errors
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    response = JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS, PATCH"
    response.headers["Access-Control-Allow-Headers"] = "*"
    return response

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    response = JSONResponse(
        status_code=422,
        content={"detail": exc.errors()}
    )
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS, PATCH"
    response.headers["Access-Control-Allow-Headers"] = "*"
    return response

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    response = JSONResponse(
        status_code=500,
        content={"detail": str(exc)}
    )
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS, PATCH"
    response.headers["Access-Control-Allow-Headers"] = "*"
    return response

# CORS middleware - MUST be added after exception handlers but before routes
# Using explicit origins list for better compatibility
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Database setup
DATABASE = "todos.db"

def migrate_db():
    """Migrate existing database to add category_id column if it doesn't exist"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    try:
        # Check if todos table exists
        cursor.execute("""
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='todos'
        """)
        if cursor.fetchone():
            # Check if category_id column exists in todos table
            cursor.execute("PRAGMA table_info(todos)")
            columns = [column[1] for column in cursor.fetchall()]
            
            if 'category_id' not in columns:
                # Add category_id column to existing todos table
                cursor.execute("ALTER TABLE todos ADD COLUMN category_id INTEGER")
                conn.commit()
                print("✓ Migration: Added category_id column to todos table")
            
            if 'parent_id' not in columns:
                # Add parent_id column for hierarchical todos
                cursor.execute("ALTER TABLE todos ADD COLUMN parent_id INTEGER")
                conn.commit()
                print("✓ Migration: Added parent_id column to todos table")
            
            if 'todo_type' not in columns:
                # Add todo_type column (goal, sub-goal, task, daily, weekly, monthly)
                cursor.execute("ALTER TABLE todos ADD COLUMN todo_type TEXT DEFAULT 'task'")
                conn.commit()
                print("✓ Migration: Added todo_type column to todos table")
            
            if 'due_date' not in columns:
                # Add due_date column for completion deadlines
                cursor.execute("ALTER TABLE todos ADD COLUMN due_date TEXT")
                conn.commit()
                print("✓ Migration: Added due_date column to todos table")
        
        # Check if goal_steps table exists and add parent_step_id if needed
        cursor.execute("""
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='goal_steps'
        """)
        if cursor.fetchone():
            cursor.execute("PRAGMA table_info(goal_steps)")
            columns = [column[1] for column in cursor.fetchall()]
            
            if 'parent_step_id' not in columns:
                cursor.execute("ALTER TABLE goal_steps ADD COLUMN parent_step_id INTEGER REFERENCES goal_steps(id) ON DELETE CASCADE")
                conn.commit()
                print("✓ Migration: Added parent_step_id column to goal_steps table")
        
        # Migrate jobs to goals if jobs table exists and has data
        cursor.execute("""
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='jobs'
        """)
        if cursor.fetchone():
            cursor.execute("SELECT COUNT(*) FROM jobs")
            job_count = cursor.fetchone()[0]
            
            if job_count > 0:
                # Check if goals table exists and is empty
                cursor.execute("""
                    SELECT name FROM sqlite_master 
                    WHERE type='table' AND name='goals'
                """)
                if cursor.fetchone():
                    cursor.execute("SELECT COUNT(*) FROM goals")
                    goal_count = cursor.fetchone()[0]
                    
                    if goal_count == 0:
                        # Create "Jobs" category in unified categories table if it doesn't exist
                        cursor.execute("""
                            SELECT id FROM categories 
                            WHERE name = 'Jobs'
                        """)
                        jobs_category = cursor.fetchone()
                        
                        if not jobs_category:
                            cursor.execute("""
                                INSERT INTO categories (name, color)
                                VALUES ('Jobs', '#667eea')
                            """)
                            jobs_category_id = cursor.lastrowid
                        else:
                            jobs_category_id = jobs_category[0]
                        
                        # Migrate all jobs to goals
                        cursor.execute("SELECT * FROM jobs")
                        jobs = cursor.fetchall()
                        
                        for job in jobs:
                            cursor.execute("""
                                INSERT INTO goals (
                                    title, description, goal_type, category_id,
                                    field, ease_to_enter, salary_min, salary_max, salary_senior,
                                    education_required, time_to_hire_ready, why_qualified,
                                    education_needed, education_recommended, skills_prep_needed,
                                    created_at, updated_at
                                ) VALUES (?, ?, 'long-term', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                            """, (
                                job[1] if len(job) > 1 else '',  # job_title -> title
                                '',  # description
                                jobs_category_id,
                                job[2] if len(job) > 2 else None,  # field
                                job[3] if len(job) > 3 else None,  # ease_to_enter
                                job[4] if len(job) > 4 else None,  # salary_min
                                job[5] if len(job) > 5 else None,  # salary_max
                                job[6] if len(job) > 6 else None,  # salary_senior
                                job[7] if len(job) > 7 else None,  # education_required
                                job[8] if len(job) > 8 else None,  # time_to_hire_ready
                                job[9] if len(job) > 9 else None,  # why_qualified
                                job[10] if len(job) > 10 else None,  # education_needed
                                job[11] if len(job) > 11 else None,  # education_recommended
                                job[12] if len(job) > 12 else None,  # skills_prep_needed
                                job[13] if len(job) > 13 else None,  # created_at
                                job[14] if len(job) > 14 else None,  # updated_at
                            ))
                        
                        conn.commit()
                        print(f"✓ Migration: Migrated {len(jobs)} jobs to long-term goals with 'Jobs' category")
    except Exception as e:
        print(f"Migration error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        conn.close()

def init_db():
    """Initialize the database with categories and todos tables"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    # Create categories table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            color TEXT DEFAULT '#667eea',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Create todos table with category_id and hierarchical support
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS todos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            completed BOOLEAN DEFAULT 0,
            category_id INTEGER,
            parent_id INTEGER,
            todo_type TEXT DEFAULT 'task',
            due_date TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
            FOREIGN KEY (parent_id) REFERENCES todos(id) ON DELETE CASCADE
        )
    """)
    
    # Create long_term_goals table (main goals that become subcategories)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS long_term_goals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            category_id INTEGER,
            completed BOOLEAN DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
        )
    """)
    
    # Create goal_steps table (steps within each long-term goal, supports nesting)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS goal_steps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            long_term_goal_id INTEGER NOT NULL,
            parent_step_id INTEGER,
            title TEXT NOT NULL,
            description TEXT,
            completed BOOLEAN DEFAULT 0,
            step_order INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (long_term_goal_id) REFERENCES long_term_goals(id) ON DELETE CASCADE,
            FOREIGN KEY (parent_step_id) REFERENCES goal_steps(id) ON DELETE CASCADE
        )
    """)
    
    # Add parent_step_id column if it doesn't exist (for existing databases)
    try:
        cursor.execute("ALTER TABLE goal_steps ADD COLUMN parent_step_id INTEGER REFERENCES goal_steps(id) ON DELETE CASCADE")
    except sqlite3.OperationalError:
        pass  # Column already exists
    
    # Create custom_fields table (customizable fields for goal steps)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS custom_fields (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            long_term_goal_id INTEGER NOT NULL,
            field_name TEXT NOT NULL,
            field_label TEXT NOT NULL,
            field_type TEXT DEFAULT 'text',
            field_order INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (long_term_goal_id) REFERENCES long_term_goals(id) ON DELETE CASCADE
        )
    """)
    
    # Create goal_step_values table (values for custom fields)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS goal_step_values (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            goal_step_id INTEGER NOT NULL,
            custom_field_id INTEGER NOT NULL,
            field_value TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (goal_step_id) REFERENCES goal_steps(id) ON DELETE CASCADE,
            FOREIGN KEY (custom_field_id) REFERENCES custom_fields(id) ON DELETE CASCADE,
            UNIQUE(goal_step_id, custom_field_id)
        )
    """)
    
    # Keep goals table for backward compatibility (will be migrated)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS goals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            goal_type TEXT NOT NULL,
            category_id INTEGER,
            field TEXT,
            ease_to_enter TEXT,
            salary_min INTEGER,
            salary_max INTEGER,
            salary_senior INTEGER,
            education_required TEXT,
            time_to_hire_ready TEXT,
            why_qualified TEXT,
            education_needed TEXT,
            education_recommended TEXT,
            skills_prep_needed TEXT,
            completed BOOLEAN DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
        )
    """)
    
    # Keep jobs table for backward compatibility during migration
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            job_title TEXT NOT NULL,
            field TEXT,
            ease_to_enter TEXT,
            salary_min INTEGER,
            salary_max INTEGER,
            salary_senior INTEGER,
            education_required TEXT,
            time_to_hire_ready TEXT,
            why_qualified TEXT,
            education_needed TEXT,
            education_recommended TEXT,
            skills_prep_needed TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Don't create default category - user must create categories first
    
    conn.commit()
    conn.close()
    
    # Run migration for existing databases
    migrate_db()

# Initialize database on startup
@app.on_event("startup")
def startup():
    init_db()

# Pydantic models
class CategoryCreate(BaseModel):
    name: str
    color: Optional[str] = "#667eea"

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    color: Optional[str] = None

class Category(BaseModel):
    id: int
    name: str
    color: str
    created_at: str

    class Config:
        from_attributes = True

class TodoCreate(BaseModel):
    title: str
    description: Optional[str] = None
    category_id: int  # Required - must provide a category
    parent_id: Optional[int] = None
    todo_type: Optional[str] = 'task'  # goal, sub-goal, task, daily, weekly, monthly
    due_date: Optional[str] = None  # ISO format date string (YYYY-MM-DD)

class TodoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    completed: Optional[bool] = None
    category_id: Optional[int] = None
    parent_id: Optional[int] = None
    todo_type: Optional[str] = None
    due_date: Optional[str] = None  # ISO format date string (YYYY-MM-DD)

class Todo(BaseModel):
    id: int
    title: str
    description: Optional[str]
    completed: bool
    category_id: Optional[int]
    parent_id: Optional[int] = None
    todo_type: Optional[str] = 'task'
    due_date: Optional[str] = None
    category: Optional[Category] = None
    children: Optional[List['Todo']] = None
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True

# Job models
class JobCreate(BaseModel):
    job_title: str
    field: Optional[str] = None
    ease_to_enter: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_senior: Optional[int] = None
    education_required: Optional[str] = None
    time_to_hire_ready: Optional[str] = None
    why_qualified: Optional[str] = None
    education_needed: Optional[str] = None
    education_recommended: Optional[str] = None
    skills_prep_needed: Optional[str] = None

class JobUpdate(BaseModel):
    job_title: Optional[str] = None
    field: Optional[str] = None
    ease_to_enter: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_senior: Optional[int] = None
    education_required: Optional[str] = None
    time_to_hire_ready: Optional[str] = None
    why_qualified: Optional[str] = None
    education_needed: Optional[str] = None
    education_recommended: Optional[str] = None
    skills_prep_needed: Optional[str] = None

class Job(BaseModel):
    id: int
    job_title: str
    field: Optional[str]
    ease_to_enter: Optional[str]
    salary_min: Optional[int]
    salary_max: Optional[int]
    salary_senior: Optional[int]
    education_required: Optional[str]
    time_to_hire_ready: Optional[str]
    why_qualified: Optional[str]
    education_needed: Optional[str]
    education_recommended: Optional[str]
    skills_prep_needed: Optional[str]
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True

# Legacy Goal models (for backward compatibility with old Goals component)
class GoalCreate(BaseModel):
    title: str
    description: Optional[str] = None
    goal_type: str  # 'long-term' or 'short-term'
    category_id: Optional[int] = None
    field: Optional[str] = None
    ease_to_enter: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_senior: Optional[int] = None
    education_required: Optional[str] = None
    time_to_hire_ready: Optional[str] = None
    why_qualified: Optional[str] = None
    education_needed: Optional[str] = None
    education_recommended: Optional[str] = None
    skills_prep_needed: Optional[str] = None
    completed: Optional[bool] = False

class GoalUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[int] = None
    field: Optional[str] = None
    ease_to_enter: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_senior: Optional[int] = None
    education_required: Optional[str] = None
    time_to_hire_ready: Optional[str] = None
    why_qualified: Optional[str] = None
    education_needed: Optional[str] = None
    education_recommended: Optional[str] = None
    skills_prep_needed: Optional[str] = None
    completed: Optional[bool] = None

class Goal(BaseModel):
    id: int
    title: str
    description: Optional[str]
    goal_type: str
    category_id: Optional[int]
    category: Optional[Category] = None
    field: Optional[str]
    ease_to_enter: Optional[str]
    salary_min: Optional[int]
    salary_max: Optional[int]
    salary_senior: Optional[int]
    education_required: Optional[str]
    time_to_hire_ready: Optional[str]
    why_qualified: Optional[str]
    education_needed: Optional[str]
    education_recommended: Optional[str]
    skills_prep_needed: Optional[str]
    completed: bool
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True

# Long-term Goal models
class LongTermGoalCreate(BaseModel):
    title: str
    description: Optional[str] = None
    category_id: Optional[int] = None

class LongTermGoalUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[int] = None
    completed: Optional[bool] = None

class LongTermGoal(BaseModel):
    id: int
    title: str
    description: Optional[str]
    category_id: Optional[int]
    category: Optional[Category] = None
    completed: bool
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True

# Custom Field models
class CustomFieldCreate(BaseModel):
    long_term_goal_id: int
    field_name: str
    field_label: str
    field_type: str = 'text'  # text, number, date, textarea
    field_order: int = 0

class CustomFieldUpdate(BaseModel):
    field_name: Optional[str] = None
    field_label: Optional[str] = None
    field_type: Optional[str] = None
    field_order: Optional[int] = None

class CustomField(BaseModel):
    id: int
    long_term_goal_id: int
    field_name: str
    field_label: str
    field_type: str
    field_order: int
    created_at: str

    class Config:
        from_attributes = True

# Goal Step models
class GoalStepCreate(BaseModel):
    long_term_goal_id: int
    parent_step_id: Optional[int] = None  # For nested steps (sub-goals)
    title: str
    description: Optional[str] = None
    step_order: int = 0
    custom_values: Optional[dict] = None  # {field_id: value}

class GoalStepUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    completed: Optional[bool] = None
    step_order: Optional[int] = None
    parent_step_id: Optional[int] = None
    custom_values: Optional[dict] = None  # {field_id: value}

class GoalStep(BaseModel):
    id: int
    long_term_goal_id: int
    parent_step_id: Optional[int] = None
    title: str
    description: Optional[str]
    completed: bool
    step_order: int
    custom_values: Optional[dict] = None
    children: Optional[List['GoalStep']] = None  # Nested steps
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True

# Helper functions to convert rows to dicts
def category_row_to_dict(row):
    return {
        "id": row[0],
        "name": row[1],
        "color": row[2],
        "created_at": row[3]
    }

def job_row_to_dict(row):
    """Convert database row to job dict"""
    if len(row) < 15:
        raise ValueError(f"Invalid row length: expected 15 columns, got {len(row)}")
    
    return {
        "id": int(row[0]),
        "job_title": str(row[1]) if row[1] else "",
        "field": str(row[2]) if row[2] else None,
        "ease_to_enter": str(row[3]) if row[3] else None,
        "salary_min": int(row[4]) if row[4] is not None else None,
        "salary_max": int(row[5]) if row[5] is not None else None,
        "salary_senior": int(row[6]) if row[6] is not None else None,
        "education_required": str(row[7]) if row[7] else None,
        "time_to_hire_ready": str(row[8]) if row[8] else None,
        "why_qualified": str(row[9]) if row[9] else None,
        "education_needed": str(row[10]) if row[10] else None,
        "education_recommended": str(row[11]) if row[11] else None,
        "skills_prep_needed": str(row[12]) if row[12] else None,
        "created_at": str(row[13]) if row[13] else "",
        "updated_at": str(row[14]) if row[14] else ""
    }

def long_term_goal_row_to_dict(row, category=None):
    """Convert database row to long-term goal dict"""
    return {
        "id": int(row[0]),
        "title": str(row[1]) if row[1] else "",
        "description": str(row[2]) if row[2] else None,
        "category_id": int(row[3]) if row[3] is not None else None,
        "completed": bool(row[4]) if row[4] is not None else False,
        "created_at": str(row[5]) if len(row) > 5 and row[5] else "",
        "updated_at": str(row[6]) if len(row) > 6 and row[6] else "",
        "category": category
    }

def custom_field_row_to_dict(row):
    """Convert database row to custom field dict"""
    return {
        "id": int(row[0]),
        "long_term_goal_id": int(row[1]),
        "field_name": str(row[2]),
        "field_label": str(row[3]),
        "field_type": str(row[4]) if len(row) > 4 and row[4] else 'text',
        "field_order": int(row[5]) if len(row) > 5 and row[5] is not None else 0,
        "created_at": str(row[6]) if len(row) > 6 and row[6] else ""
    }

def goal_step_row_to_dict(row, custom_values=None):
    """Convert database row to goal step dict
    Expected row: [id, long_term_goal_id, parent_step_id, title, description, completed, step_order, created_at, updated_at]
    or older format: [id, long_term_goal_id, title, description, completed, step_order, created_at, updated_at]
    """
    # Handle both old format (7-8 columns) and new format (9 columns with parent_step_id)
    if len(row) >= 9:
        # New format with parent_step_id
        return {
            "id": int(row[0]),
            "long_term_goal_id": int(row[1]),
            "parent_step_id": int(row[2]) if row[2] is not None else None,
            "title": str(row[3]) if row[3] else "",
            "description": str(row[4]) if row[4] else None,
            "completed": bool(row[5]) if row[5] is not None else False,
            "step_order": int(row[6]) if len(row) > 6 and row[6] is not None else 0,
            "created_at": str(row[7]) if len(row) > 7 and row[7] else "",
            "updated_at": str(row[8]) if len(row) > 8 and row[8] else "",
            "custom_values": custom_values or {}
        }
    else:
        # Old format without parent_step_id
        return {
            "id": int(row[0]),
            "long_term_goal_id": int(row[1]),
            "parent_step_id": None,
            "title": str(row[2]) if row[2] else "",
            "description": str(row[3]) if row[3] else None,
            "completed": bool(row[4]) if row[4] is not None else False,
            "step_order": int(row[5]) if len(row) > 5 and row[5] is not None else 0,
            "created_at": str(row[6]) if len(row) > 6 and row[6] else "",
            "updated_at": str(row[7]) if len(row) > 7 and row[7] else "",
            "custom_values": custom_values or {}
        }

def goal_row_to_dict(row, category=None):
    """Convert database row to goal dict (legacy goals table)
    Expected row structure: [id, title, description, goal_type, category_id, field, ease_to_enter,
    salary_min, salary_max, salary_senior, education_required, time_to_hire_ready, why_qualified,
    education_needed, education_recommended, skills_prep_needed, completed, created_at, updated_at]
    """
    if len(row) < 19:
        raise ValueError(f"Invalid row length: expected at least 19 columns, got {len(row)}")
    
    return {
        "id": int(row[0]),
        "title": str(row[1]) if row[1] else "",
        "description": str(row[2]) if row[2] else None,
        "goal_type": str(row[3]) if row[3] else "long-term",
        "category_id": int(row[4]) if row[4] is not None else None,
        "field": str(row[5]) if row[5] else None,
        "ease_to_enter": str(row[6]) if row[6] else None,
        "salary_min": int(row[7]) if row[7] is not None else None,
        "salary_max": int(row[8]) if row[8] is not None else None,
        "salary_senior": int(row[9]) if row[9] is not None else None,
        "education_required": str(row[10]) if row[10] else None,
        "time_to_hire_ready": str(row[11]) if row[11] else None,
        "why_qualified": str(row[12]) if row[12] else None,
        "education_needed": str(row[13]) if row[13] else None,
        "education_recommended": str(row[14]) if row[14] else None,
        "skills_prep_needed": str(row[15]) if row[15] else None,
        "completed": bool(row[16]) if row[16] is not None else False,
        "created_at": str(row[17]) if len(row) > 17 and row[17] else "",
        "updated_at": str(row[18]) if len(row) > 18 and row[18] else "",
        "category": category
    }

def todo_row_to_dict(row, category=None, children=None):
    """
    Convert database row to todo dict.
    Expected row structure from explicit SELECT:
    [id, title, description, completed, category_id, parent_id, todo_type, created_at, updated_at]
    """
    if len(row) < 9:
        raise ValueError(f"Invalid row length: expected 9 columns, got {len(row)}. Row: {row}")
    
    # Ensure category_id is an integer (handle None)
    category_id = row[4] if row[4] is not None else None
    if category_id is not None:
        try:
            category_id = int(category_id)
        except (ValueError, TypeError):
            category_id = None
    
    # Ensure parent_id is an integer (handle None)
    parent_id = row[5] if len(row) > 5 and row[5] is not None else None
    if parent_id is not None:
        try:
            parent_id = int(parent_id)
        except (ValueError, TypeError):
            parent_id = None
    
    return {
        "id": int(row[0]),
        "title": str(row[1]) if row[1] else "",
        "description": str(row[2]) if row[2] else None,
        "completed": bool(row[3]),
        "category_id": category_id,
        "parent_id": parent_id,
        "todo_type": str(row[6]) if len(row) > 6 and row[6] else 'task',
        "due_date": str(row[7]) if len(row) > 7 and row[7] else None,
        "category": category,
        "children": children or [],
        "created_at": str(row[8]) if len(row) > 8 and row[8] else "",
        "updated_at": str(row[9]) if len(row) > 9 and row[9] else ""
    }

# API Routes
@app.get("/")
def read_root():
    return {"message": "Todo API is running"}

@app.get("/health")
def health_check():
    """Health check endpoint to verify server is running"""
    return {"status": "ok", "message": "Server is running"}

@app.get("/test-cors")
def test_cors():
    """Test endpoint to verify CORS is working"""
    return {"message": "CORS test", "cors_working": True}

@app.get("/api/todos/test")
def test_todos_endpoint():
    """Simple test to verify todos endpoint is accessible"""
    try:
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM todos")
        count = cursor.fetchone()[0]
        conn.close()
        return {"message": "Todos endpoint is working", "todo_count": count}
    except Exception as e:
        return {"message": "Error", "error": str(e)}

@app.options("/api/todos")
@app.options("/api/categories")
@app.options("/api/categories/{category_id}")
@app.options("/api/todos/{todo_id}")
async def options_handler():
    """Handle CORS preflight requests"""
    return JSONResponse(
        content={},
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "*",
        }
    )

# Category endpoints
@app.get("/api/categories", response_model=List[Category])
def get_categories():
    """Get all categories"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM categories ORDER BY name")
    rows = cursor.fetchall()
    conn.close()
    return [category_row_to_dict(row) for row in rows]

@app.get("/api/categories/{category_id}", response_model=Category)
def get_category(category_id: int):
    """Get a specific category by ID"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM categories WHERE id = ?", (category_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row is None:
        raise HTTPException(status_code=404, detail="Category not found")
    
    return category_row_to_dict(row)

@app.post("/api/categories", response_model=Category)
def create_category(category: CategoryCreate):
    """Create a new category"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO categories (name, color) VALUES (?, ?)",
            (category.name, category.color)
        )
        category_id = cursor.lastrowid
        conn.commit()
        cursor.execute("SELECT * FROM categories WHERE id = ?", (category_id,))
        row = cursor.fetchone()
        conn.close()
        return category_row_to_dict(row)
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=400, detail="Category name already exists")

@app.put("/api/categories/{category_id}", response_model=Category)
def update_category(category_id: int, category: CategoryUpdate):
    """Update a category"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM categories WHERE id = ?", (category_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Category not found")
    
    updates = []
    values = []
    
    if category.name is not None:
        updates.append("name = ?")
        values.append(category.name)
    if category.color is not None:
        updates.append("color = ?")
        values.append(category.color)
    
    if not updates:
        conn.close()
        raise HTTPException(status_code=400, detail="No fields to update")
    
    values.append(category_id)
    query = f"UPDATE categories SET {', '.join(updates)} WHERE id = ?"
    
    try:
        cursor.execute(query, values)
        conn.commit()
        cursor.execute("SELECT * FROM categories WHERE id = ?", (category_id,))
        row = cursor.fetchone()
        conn.close()
        return category_row_to_dict(row)
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=400, detail="Category name already exists")

@app.delete("/api/categories/{category_id}")
def delete_category(category_id: int):
    """Delete a category"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    # Check if category exists
    cursor.execute("SELECT * FROM categories WHERE id = ?", (category_id,))
    category = cursor.fetchone()
    if category is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Check if it's the last category
    cursor.execute("SELECT COUNT(*) FROM categories")
    category_count = cursor.fetchone()[0]
    if category_count <= 1:
        conn.close()
        raise HTTPException(
            status_code=400, 
            detail="Cannot delete the last category. You must have at least one category to organize your todos."
        )
    
    # Delete the category (todos with this category_id will have it set to NULL due to foreign key)
    cursor.execute("DELETE FROM categories WHERE id = ?", (category_id,))
    conn.commit()
    conn.close()
    
    return {"message": "Category deleted successfully"}

# Todo endpoints
@app.get("/api/todos", response_model=List[Todo])
def get_todos(category_id: Optional[int] = None):
    """Get all todos, optionally filtered by category"""
    try:
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        if category_id:
            # Use explicit column selection to ensure correct order (including parent_id, todo_type, and due_date)
            # Sort by: 1) parent_id (top-level first), 2) due_date (earliest first, NULLs last), 3) created_at (newest first)
            cursor.execute("""
                SELECT 
                    t.id, t.title, t.description, t.completed, t.category_id, t.parent_id, t.todo_type, t.due_date, t.created_at, t.updated_at,
                    c.id as cat_id, c.name as cat_name, c.color as cat_color, c.created_at as cat_created
                FROM todos t
                LEFT JOIN categories c ON t.category_id = c.id
                WHERE t.category_id = ?
                ORDER BY 
                    t.parent_id NULLS FIRST,
                    CASE 
                        WHEN t.due_date IS NULL OR t.due_date = '' THEN 1 
                        ELSE 0 
                    END,
                    t.due_date ASC,
                    t.created_at DESC
            """, (category_id,))
        else:
            # Use explicit column selection to ensure correct order (including parent_id, todo_type, and due_date)
            # Sort by: 1) parent_id (top-level first), 2) due_date (earliest first, NULLs last), 3) created_at (newest first)
            cursor.execute("""
                SELECT 
                    t.id, t.title, t.description, t.completed, t.category_id, t.parent_id, t.todo_type, t.due_date, t.created_at, t.updated_at,
                    c.id as cat_id, c.name as cat_name, c.color as cat_color, c.created_at as cat_created
                FROM todos t
                LEFT JOIN categories c ON t.category_id = c.id
                ORDER BY 
                    t.parent_id NULLS FIRST,
                    CASE 
                        WHEN t.due_date IS NULL OR t.due_date = '' THEN 1 
                        ELSE 0 
                    END,
                    t.due_date ASC,
                    t.created_at DESC
            """)
        
        rows = cursor.fetchall()
        conn.close()
        
        # Build hierarchical structure
        todos_dict = {}
        root_todos = []
        
        # First pass: create all todo objects
        for row in rows:
            category = None
            if len(row) > 10 and row[10]:  # cat_id exists
                category = {
                    "id": row[10],
                    "name": row[11],
                    "color": row[12],
                    "created_at": row[13]
                }
            # Extract todo data (first 9 columns: id through updated_at)
            todo_data = todo_row_to_dict(row[:9], category)
            todos_dict[todo_data["id"]] = todo_data
        
        # Second pass: build hierarchy
        for todo_id, todo in todos_dict.items():
            if todo["parent_id"] and todo["parent_id"] in todos_dict:
                parent = todos_dict[todo["parent_id"]]
                if not parent.get("children"):
                    parent["children"] = []
                parent["children"].append(todo)
            else:
                root_todos.append(todo)
        
        return root_todos
    except Exception as e:
        print(f"Error in get_todos: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error fetching todos: {str(e)}")

@app.get("/api/todos/{todo_id}", response_model=Todo)
def get_todo(todo_id: int):
    """Get a specific todo by ID"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    # Use explicit column selection to ensure correct order (including parent_id, todo_type, and due_date)
    cursor.execute("""
        SELECT 
            t.id, t.title, t.description, t.completed, t.category_id, t.parent_id, t.todo_type, t.due_date, t.created_at, t.updated_at,
            c.id as cat_id, c.name as cat_name, c.color as cat_color, c.created_at as cat_created
        FROM todos t
        LEFT JOIN categories c ON t.category_id = c.id
        WHERE t.id = ?
    """, (todo_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row is None:
        raise HTTPException(status_code=404, detail="Todo not found")
    
    category = None
    if len(row) > 10 and row[10]:  # cat_id exists
        category = {
            "id": row[10],
            "name": row[11],
            "color": row[12],
            "created_at": row[13]
        }
    
    return todo_row_to_dict(row[:10], category)

@app.post("/api/todos", response_model=Todo)
def create_todo(todo: TodoCreate):
    """Create a new todo - requires category_id"""
    try:
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        print(f"Received todo data: title={todo.title}, category_id={todo.category_id}, type={type(todo.category_id)}")
        
        # Ensure category_id is an integer
        try:
            category_id = int(todo.category_id) if todo.category_id is not None else None
        except (ValueError, TypeError) as e:
            conn.close()
            raise HTTPException(status_code=400, detail=f"Invalid category_id: {todo.category_id}. Error: {str(e)}")
        
        if not category_id:
            conn.close()
            raise HTTPException(status_code=400, detail="Category ID is required.")
        
        # Verify category exists
        cursor.execute("SELECT id, name FROM categories WHERE id = ?", (category_id,))
        category_result = cursor.fetchone()
        if category_result is None:
            # Get all categories for debugging
            cursor.execute("SELECT id, name FROM categories")
            all_categories = cursor.fetchall()
            conn.close()
            categories_list = [{'id': c[0], 'name': c[1]} for c in all_categories]
            raise HTTPException(
                status_code=400, 
                detail=f"Category with ID {category_id} not found. Available categories: {categories_list}"
            )
        
        print(f"Category verified: {category_result[1]} (ID: {category_result[0]})")
        
        # Handle parent_id validation if provided
        parent_id = None
        if todo.parent_id:
            parent_id = int(todo.parent_id)
            # Verify parent exists
            cursor.execute("SELECT id FROM todos WHERE id = ?", (parent_id,))
            if cursor.fetchone() is None:
                conn.close()
                raise HTTPException(status_code=400, detail=f"Parent todo with ID {parent_id} not found")
        
        todo_type = todo.todo_type or 'task'
    
        cursor.execute(
            "INSERT INTO todos (title, description, category_id, parent_id, todo_type, due_date) VALUES (?, ?, ?, ?, ?, ?)",
            (todo.title, todo.description, category_id, parent_id, todo_type, todo.due_date)
        )
        todo_id = cursor.lastrowid
        conn.commit()
        print(f"Todo created with ID: {todo_id}, parent_id: {parent_id}, type: {todo_type}")
        
        # Use explicit column selection to ensure correct order (including parent_id, todo_type, and due_date)
        cursor.execute("""
            SELECT 
                t.id, t.title, t.description, t.completed, t.category_id, t.parent_id, t.todo_type, t.due_date, t.created_at, t.updated_at,
                c.id as cat_id, c.name as cat_name, c.color as cat_color, c.created_at as cat_created
            FROM todos t
            LEFT JOIN categories c ON t.category_id = c.id
            WHERE t.id = ?
        """, (todo_id,))
        row = cursor.fetchone()
        conn.close()
        
        if row is None:
            raise HTTPException(status_code=500, detail="Failed to retrieve created todo")
        
        category = None
        if len(row) > 10 and row[10]:  # cat_id exists
            category = {
                "id": row[10],
                "name": row[11],
                "color": row[12],
                "created_at": row[13]
            }
        
        return todo_row_to_dict(row[:10], category)
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error creating todo: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.put("/api/todos/{todo_id}", response_model=Todo)
def update_todo(todo_id: int, todo: TodoUpdate):
    """Update a todo"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    # Check if todo exists
    cursor.execute("SELECT * FROM todos WHERE id = ?", (todo_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Todo not found")
    
    # Build update query dynamically based on provided fields
    updates = []
    values = []
    
    if todo.title is not None:
        updates.append("title = ?")
        values.append(todo.title)
    if todo.description is not None:
        updates.append("description = ?")
        values.append(todo.description)
    if todo.completed is not None:
        updates.append("completed = ?")
        values.append(1 if todo.completed else 0)
    if todo.category_id is not None:
        updates.append("category_id = ?")
        values.append(todo.category_id)
    if todo.parent_id is not None:
        updates.append("parent_id = ?")
        values.append(todo.parent_id)
    if todo.todo_type is not None:
        updates.append("todo_type = ?")
        values.append(todo.todo_type)
    if todo.due_date is not None:
        updates.append("due_date = ?")
        values.append(todo.due_date)
    
    if not updates:
        conn.close()
        raise HTTPException(status_code=400, detail="No fields to update")
    
    updates.append("updated_at = ?")
    values.append(datetime.now().isoformat())
    values.append(todo_id)
    
    query = f"UPDATE todos SET {', '.join(updates)} WHERE id = ?"
    cursor.execute(query, values)
    conn.commit()
    
    # If todo was marked as completed, check if parent should be auto-completed
    if todo.completed is not None and todo.completed:
        check_and_complete_parent(cursor, todo_id)
        conn.commit()
    
    # Use explicit column selection to ensure correct order (including parent_id, todo_type, and due_date)
    cursor.execute("""
        SELECT 
            t.id, t.title, t.description, t.completed, t.category_id, t.parent_id, t.todo_type, t.due_date, t.created_at, t.updated_at,
            c.id as cat_id, c.name as cat_name, c.color as cat_color, c.created_at as cat_created
        FROM todos t
        LEFT JOIN categories c ON t.category_id = c.id
        WHERE t.id = ?
    """, (todo_id,))
    row = cursor.fetchone()
    conn.close()
    
    category = None
    if len(row) > 10 and row[10]:  # cat_id exists
        category = {
            "id": row[10],
            "name": row[11],
            "color": row[12],
            "created_at": row[13]
        }
    
    return todo_row_to_dict(row[:10], category)

def check_and_complete_parent(cursor, child_id):
    """Check if all children of a parent are completed, and auto-complete parent if so"""
    # Get parent_id of the completed todo
    cursor.execute("SELECT parent_id FROM todos WHERE id = ?", (child_id,))
    result = cursor.fetchone()
    if not result or not result[0]:
        return  # No parent
    
    parent_id = result[0]
    
    # Get all children of the parent
    cursor.execute("SELECT id, completed FROM todos WHERE parent_id = ?", (parent_id,))
    children = cursor.fetchall()
    
    if not children:
        return
    
    # Check if all children are completed
    all_completed = all(child[1] for child in children)
    
    if all_completed:
        # Auto-complete the parent
        cursor.execute("UPDATE todos SET completed = 1, updated_at = ? WHERE id = ?", 
                      (datetime.now().isoformat(), parent_id))
        print(f"Auto-completed parent todo {parent_id} - all children are done")
        
        # Recursively check the parent's parent
        check_and_complete_parent(cursor, parent_id)

@app.delete("/api/todos/{todo_id}")
def delete_todo(todo_id: int):
    """Delete a todo"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
    conn.commit()
    deleted = cursor.rowcount
    conn.close()
    
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Todo not found")
    
    return {"message": "Todo deleted successfully"}

# Job endpoints
@app.get("/api/jobs", response_model=List[Job])
def get_jobs():
    """Get all jobs"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM jobs ORDER BY job_title")
    rows = cursor.fetchall()
    conn.close()
    return [job_row_to_dict(row) for row in rows]

@app.get("/api/jobs/{job_id}", response_model=Job)
def get_job(job_id: int):
    """Get a specific job by ID"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row is None:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return job_row_to_dict(row)

@app.post("/api/jobs", response_model=Job)
def create_job(job: JobCreate):
    """Create a new job"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("""
        INSERT INTO jobs (
            job_title, field, ease_to_enter, salary_min, salary_max, salary_senior,
            education_required, time_to_hire_ready, why_qualified,
            education_needed, education_recommended, skills_prep_needed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        job.job_title, job.field, job.ease_to_enter,
        job.salary_min, job.salary_max, job.salary_senior,
        job.education_required, job.time_to_hire_ready, job.why_qualified,
        job.education_needed, job.education_recommended, job.skills_prep_needed
    ))
    
    job_id = cursor.lastrowid
    conn.commit()
    
    cursor.execute("SELECT * FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    conn.close()
    
    return job_row_to_dict(row)

@app.put("/api/jobs/{job_id}", response_model=Job)
def update_job(job_id: int, job: JobUpdate):
    """Update a job"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM jobs WHERE id = ?", (job_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Job not found")
    
    updates = []
    values = []
    
    if job.job_title is not None:
        updates.append("job_title = ?")
        values.append(job.job_title)
    if job.field is not None:
        updates.append("field = ?")
        values.append(job.field)
    if job.ease_to_enter is not None:
        updates.append("ease_to_enter = ?")
        values.append(job.ease_to_enter)
    if job.salary_min is not None:
        updates.append("salary_min = ?")
        values.append(job.salary_min)
    if job.salary_max is not None:
        updates.append("salary_max = ?")
        values.append(job.salary_max)
    if job.salary_senior is not None:
        updates.append("salary_senior = ?")
        values.append(job.salary_senior)
    if job.education_required is not None:
        updates.append("education_required = ?")
        values.append(job.education_required)
    if job.time_to_hire_ready is not None:
        updates.append("time_to_hire_ready = ?")
        values.append(job.time_to_hire_ready)
    if job.why_qualified is not None:
        updates.append("why_qualified = ?")
        values.append(job.why_qualified)
    if job.education_needed is not None:
        updates.append("education_needed = ?")
        values.append(job.education_needed)
    if job.education_recommended is not None:
        updates.append("education_recommended = ?")
        values.append(job.education_recommended)
    if job.skills_prep_needed is not None:
        updates.append("skills_prep_needed = ?")
        values.append(job.skills_prep_needed)
    
    if not updates:
        conn.close()
        raise HTTPException(status_code=400, detail="No fields to update")
    
    updates.append("updated_at = ?")
    values.append(datetime.now().isoformat())
    values.append(job_id)
    
    query = f"UPDATE jobs SET {', '.join(updates)} WHERE id = ?"
    cursor.execute(query, values)
    conn.commit()
    
    cursor.execute("SELECT * FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    conn.close()
    
    return job_row_to_dict(row)

@app.delete("/api/jobs/{job_id}")
def delete_job(job_id: int):
    """Delete a job"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
    conn.commit()
    deleted = cursor.rowcount
    conn.close()
    
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return {"message": "Job deleted successfully"}

# Long-term Goal endpoints
@app.get("/api/long-term-goals", response_model=List[LongTermGoal])
def get_long_term_goals(category_id: Optional[int] = None):
    """Get all long-term goals, optionally filtered by category_id"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    query = """
        SELECT ltg.id, ltg.title, ltg.description, ltg.category_id, ltg.completed, ltg.created_at, ltg.updated_at,
               c.id as cat_id, c.name as cat_name, 
               c.color as cat_color, c.created_at as cat_created_at
        FROM long_term_goals ltg
        LEFT JOIN categories c ON ltg.category_id = c.id
        WHERE 1=1
    """
    params = []
    
    if category_id:
        query += " AND ltg.category_id = ?"
        params.append(category_id)
    
    query += " ORDER BY ltg.title"
    
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    
    goals = []
    for row in rows:
        goal_data = row[:7]
        category = None
        if row[7] is not None:
            category = category_row_to_dict([row[7], row[8], row[9], row[10]])
        goals.append(long_term_goal_row_to_dict(goal_data, category))
    
    return goals

@app.get("/api/long-term-goals/{goal_id}", response_model=LongTermGoal)
def get_long_term_goal(goal_id: int):
    """Get a specific long-term goal by ID"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT ltg.id, ltg.title, ltg.description, ltg.category_id, ltg.completed, ltg.created_at, ltg.updated_at,
               c.id as cat_id, c.name as cat_name, 
               c.color as cat_color, c.created_at as cat_created_at
        FROM long_term_goals ltg
        LEFT JOIN categories c ON ltg.category_id = c.id
        WHERE ltg.id = ?
    """, (goal_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row is None:
        raise HTTPException(status_code=404, detail="Long-term goal not found")
    
    goal_data = row[:7]
    category = None
    if row[7] is not None:
        category = category_row_to_dict([row[7], row[8], row[9], row[10]])
    
    return long_term_goal_row_to_dict(goal_data, category)

@app.post("/api/long-term-goals", response_model=LongTermGoal)
def create_long_term_goal(goal: LongTermGoalCreate):
    """Create a new long-term goal"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    # Validate category if provided
    if goal.category_id:
        cursor.execute("SELECT id FROM categories WHERE id = ?", (goal.category_id,))
        if cursor.fetchone() is None:
            conn.close()
            raise HTTPException(status_code=404, detail="Category not found")
    
    cursor.execute("""
        INSERT INTO long_term_goals (title, description, category_id)
        VALUES (?, ?, ?)
    """, (goal.title, goal.description, goal.category_id))
    
    goal_id = cursor.lastrowid
    conn.commit()
    
    cursor.execute("""
        SELECT ltg.id, ltg.title, ltg.description, ltg.category_id, ltg.completed, ltg.created_at, ltg.updated_at,
               c.id as cat_id, c.name as cat_name, 
               c.color as cat_color, c.created_at as cat_created_at
        FROM long_term_goals ltg
        LEFT JOIN categories c ON ltg.category_id = c.id
        WHERE ltg.id = ?
    """, (goal_id,))
    row = cursor.fetchone()
    conn.close()
    
    goal_data = row[:7]
    category = None
    if row[7] is not None:
        category = category_row_to_dict([row[7], row[8], row[9], row[10]])
    
    return long_term_goal_row_to_dict(goal_data, category)

@app.put("/api/long-term-goals/{goal_id}", response_model=LongTermGoal)
def update_long_term_goal(goal_id: int, goal: LongTermGoalUpdate):
    """Update a long-term goal"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM long_term_goals WHERE id = ?", (goal_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Long-term goal not found")
    
    updates = []
    values = []
    
    if goal.title is not None:
        updates.append("title = ?")
        values.append(goal.title)
    if goal.description is not None:
        updates.append("description = ?")
        values.append(goal.description)
    if goal.category_id is not None:
        updates.append("category_id = ?")
        values.append(goal.category_id)
    if goal.completed is not None:
        updates.append("completed = ?")
        values.append(goal.completed)
    
    if updates:
        values.append(goal_id)
        cursor.execute(f"UPDATE long_term_goals SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE id = ?", values)
        conn.commit()
    
    cursor.execute("""
        SELECT ltg.id, ltg.title, ltg.description, ltg.category_id, ltg.completed, ltg.created_at, ltg.updated_at,
               c.id as cat_id, c.name as cat_name, 
               c.color as cat_color, c.created_at as cat_created_at
        FROM long_term_goals ltg
        LEFT JOIN categories c ON ltg.category_id = c.id
        WHERE ltg.id = ?
    """, (goal_id,))
    row = cursor.fetchone()
    conn.close()
    
    goal_data = row[:7]
    category = None
    if row[7] is not None:
        category = category_row_to_dict([row[7], row[8], row[9], row[10]])
    
    return long_term_goal_row_to_dict(goal_data, category)

@app.delete("/api/long-term-goals/{goal_id}")
def delete_long_term_goal(goal_id: int):
    """Delete a long-term goal"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM long_term_goals WHERE id = ?", (goal_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Long-term goal not found")
    
    cursor.execute("DELETE FROM long_term_goals WHERE id = ?", (goal_id,))
    conn.commit()
    conn.close()
    
    return {"message": "Long-term goal deleted successfully"}

# Custom Field endpoints
@app.get("/api/long-term-goals/{goal_id}/custom-fields", response_model=List[CustomField])
def get_custom_fields(goal_id: int):
    """Get all custom fields for a long-term goal"""
    try:
        import sys
        print(f"[API] get_custom_fields called with goal_id={goal_id}", file=sys.stderr, flush=True)
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT id, long_term_goal_id, field_name, field_label, field_type, field_order, created_at
            FROM custom_fields
            WHERE long_term_goal_id = ?
            ORDER BY field_order, id
        """, (goal_id,))
        rows = cursor.fetchall()
        
        print(f"[API] Found {len(rows)} rows in database", file=sys.stderr, flush=True)
        if len(rows) > 0:
            print(f"[API] First row: {rows[0]}", file=sys.stderr, flush=True)
        
        result = []
        for row in rows:
            try:
                field_dict = custom_field_row_to_dict(row)
                # Validate with Pydantic
                field_obj = CustomField(**field_dict)
                result.append(field_obj.dict())
            except Exception as e:
                print(f"[API] Error converting row {row}: {e}", file=sys.stderr, flush=True)
                import traceback
                traceback.print_exc(file=sys.stderr)
        
        print(f"[API] Returning {len(result)} custom fields", file=sys.stderr, flush=True)
        
        conn.close()
        return result
    except Exception as e:
        print(f"[API] ERROR in get_custom_fields: {e}", file=sys.stderr, flush=True)
        import traceback
        traceback.print_exc(file=sys.stderr)
        raise

@app.post("/api/custom-fields", response_model=CustomField)
def create_custom_field(field: CustomFieldCreate):
    """Create a new custom field"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    # Validate long-term goal exists
    cursor.execute("SELECT id FROM long_term_goals WHERE id = ?", (field.long_term_goal_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Long-term goal not found")
    
    cursor.execute("""
        INSERT INTO custom_fields (long_term_goal_id, field_name, field_label, field_type, field_order)
        VALUES (?, ?, ?, ?, ?)
    """, (field.long_term_goal_id, field.field_name, field.field_label, field.field_type, field.field_order))
    
    field_id = cursor.lastrowid
    conn.commit()
    
    cursor.execute("""
        SELECT id, long_term_goal_id, field_name, field_label, field_type, field_order, created_at
        FROM custom_fields
        WHERE id = ?
    """, (field_id,))
    row = cursor.fetchone()
    conn.close()
    
    return custom_field_row_to_dict(row)

@app.put("/api/custom-fields/{field_id}", response_model=CustomField)
def update_custom_field(field_id: int, field: CustomFieldUpdate):
    """Update a custom field"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM custom_fields WHERE id = ?", (field_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Custom field not found")
    
    updates = []
    values = []
    
    if field.field_name is not None:
        updates.append("field_name = ?")
        values.append(field.field_name)
    if field.field_label is not None:
        updates.append("field_label = ?")
        values.append(field.field_label)
    if field.field_type is not None:
        updates.append("field_type = ?")
        values.append(field.field_type)
    if field.field_order is not None:
        updates.append("field_order = ?")
        values.append(field.field_order)
    
    if updates:
        values.append(field_id)
        cursor.execute(f"UPDATE custom_fields SET {', '.join(updates)} WHERE id = ?", values)
        conn.commit()
    
    cursor.execute("""
        SELECT id, long_term_goal_id, field_name, field_label, field_type, field_order, created_at
        FROM custom_fields
        WHERE id = ?
    """, (field_id,))
    row = cursor.fetchone()
    conn.close()
    
    return custom_field_row_to_dict(row)

@app.delete("/api/custom-fields/{field_id}")
def delete_custom_field(field_id: int):
    """Delete a custom field"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM custom_fields WHERE id = ?", (field_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Custom field not found")
    
    cursor.execute("DELETE FROM custom_fields WHERE id = ?", (field_id,))
    conn.commit()
    conn.close()
    
    return {"message": "Custom field deleted successfully"}

# Goal Step endpoints
@app.get("/api/long-term-goals/{goal_id}/steps", response_model=List[GoalStep])
def get_goal_steps(goal_id: int):
    """Get all steps for a long-term goal"""
    try:
        import sys
        print(f"[API] get_goal_steps called with goal_id={goal_id}", file=sys.stderr, flush=True)
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        # Get steps (including parent_step_id)
        cursor.execute("""
            SELECT id, long_term_goal_id, parent_step_id, title, description, completed, step_order, created_at, updated_at
            FROM goal_steps
            WHERE long_term_goal_id = ?
            ORDER BY CASE WHEN parent_step_id IS NULL THEN 0 ELSE 1 END, parent_step_id, step_order, id
        """, (goal_id,))
        step_rows = cursor.fetchall()
        
        print(f"[API] Found {len(step_rows)} step rows in database", file=sys.stderr, flush=True)
        if len(step_rows) > 0:
            print(f"[API] First step row: {step_rows[0]}", file=sys.stderr, flush=True)
        
        # Get custom field values for each step and build hierarchy
        all_steps = {}
        for step_row in step_rows:
            try:
                step_id = step_row[0]
                cursor.execute("""
                    SELECT custom_field_id, field_value
                    FROM goal_step_values
                    WHERE goal_step_id = ?
                """, (step_id,))
                value_rows = cursor.fetchall()
                
                custom_values = {}
                for value_row in value_rows:
                    custom_values[str(value_row[0])] = value_row[1] if value_row[1] else ""
                
                print(f"[API] Step {step_id} has {len(custom_values)} custom values: {custom_values}", file=sys.stderr, flush=True)
                
                step_dict = goal_step_row_to_dict(step_row, custom_values)
                step_dict["children"] = []
                all_steps[step_id] = step_dict
                
                print(f"[API] Step {step_id} dict has custom_values: {step_dict.get('custom_values')}", file=sys.stderr, flush=True)
            except Exception as e:
                print(f"[API] Error converting step row {step_row}: {e}", file=sys.stderr, flush=True)
                import traceback
                traceback.print_exc(file=sys.stderr)
        
        # Build hierarchy: attach children to parents
        top_level_steps = []
        for step_id, step_dict in all_steps.items():
            if step_dict.get("parent_step_id") is None:
                top_level_steps.append(step_dict)
            else:
                parent_id = step_dict["parent_step_id"]
                if parent_id in all_steps:
                    if "children" not in all_steps[parent_id]:
                        all_steps[parent_id]["children"] = []
                    print(f"[API] Adding child step {step_id} to parent {parent_id}, child has custom_values: {step_dict.get('custom_values')}", file=sys.stderr, flush=True)
                    all_steps[parent_id]["children"].append(step_dict)
        
        # Convert to list of dicts for Pydantic
        def convert_to_dict(step):
            result = step.copy()
            if result.get("children"):
                result["children"] = [convert_to_dict(child) for child in result["children"]]
            return result
        
        result_steps = [convert_to_dict(step) for step in top_level_steps]
        
        print(f"[API] Returning {len(result_steps)} top-level goal steps (with nested children)", file=sys.stderr, flush=True)
        
        conn.close()
        return result_steps
    except Exception as e:
        print(f"[API] ERROR in get_goal_steps: {e}", file=sys.stderr, flush=True)
        import traceback
        traceback.print_exc(file=sys.stderr)
        raise

@app.get("/api/goal-steps/{step_id}", response_model=GoalStep)
def get_goal_step(step_id: int):
    """Get a specific goal step by ID"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT id, long_term_goal_id, parent_step_id, title, description, completed, step_order, created_at, updated_at
        FROM goal_steps
        WHERE id = ?
    """, (step_id,))
    step_row = cursor.fetchone()
    
    if step_row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Goal step not found")
    
    # Get custom field values
    cursor.execute("""
        SELECT custom_field_id, field_value
        FROM goal_step_values
        WHERE goal_step_id = ?
    """, (step_id,))
    value_rows = cursor.fetchall()
    
    custom_values = {}
    for value_row in value_rows:
        custom_values[str(value_row[0])] = value_row[1] if value_row[1] else ""
    
    conn.close()
    return goal_step_row_to_dict(step_row, custom_values)

@app.post("/api/goal-steps", response_model=GoalStep)
def create_goal_step(step: GoalStepCreate):
    """Create a new goal step"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    # Validate long-term goal exists
    cursor.execute("SELECT id FROM long_term_goals WHERE id = ?", (step.long_term_goal_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Long-term goal not found")
    
    # Validate parent step if provided
    if step.parent_step_id:
        cursor.execute("SELECT id FROM goal_steps WHERE id = ? AND long_term_goal_id = ?", (step.parent_step_id, step.long_term_goal_id))
        if cursor.fetchone() is None:
            conn.close()
            raise HTTPException(status_code=404, detail="Parent step not found")
    
    cursor.execute("""
        INSERT INTO goal_steps (long_term_goal_id, parent_step_id, title, description, step_order)
        VALUES (?, ?, ?, ?, ?)
    """, (step.long_term_goal_id, step.parent_step_id, step.title, step.description, step.step_order))
    
    step_id = cursor.lastrowid
    
    # Insert custom field values if provided
    print(f"[API] create_goal_step: custom_values = {step.custom_values}", file=sys.stderr, flush=True)
    if step.custom_values:
        print(f"[API] create_goal_step: Processing {len(step.custom_values)} custom values", file=sys.stderr, flush=True)
        for field_id, value in step.custom_values.items():
            print(f"[API] create_goal_step: Saving field_id={field_id}, value={value}", file=sys.stderr, flush=True)
            cursor.execute("""
                INSERT OR REPLACE INTO goal_step_values (goal_step_id, custom_field_id, field_value)
                VALUES (?, ?, ?)
            """, (step_id, int(field_id), str(value) if value else None))
            print(f"[API] create_goal_step: Saved field_id={field_id} for step_id={step_id}", file=sys.stderr, flush=True)
    else:
        print(f"[API] create_goal_step: custom_values is empty or None", file=sys.stderr, flush=True)
    
    conn.commit()
    
    # Fetch the created step with custom values
    cursor.execute("""
        SELECT id, long_term_goal_id, parent_step_id, title, description, completed, step_order, created_at, updated_at
        FROM goal_steps
        WHERE id = ?
    """, (step_id,))
    step_row = cursor.fetchone()
    
    cursor.execute("""
        SELECT custom_field_id, field_value
        FROM goal_step_values
        WHERE goal_step_id = ?
    """, (step_id,))
    value_rows = cursor.fetchall()
    
    custom_values = {}
    for value_row in value_rows:
        custom_values[str(value_row[0])] = value_row[1] if value_row[1] else ""
    
    conn.close()
    return goal_step_row_to_dict(step_row, custom_values)

@app.put("/api/goal-steps/{step_id}", response_model=GoalStep)
def update_goal_step(step_id: int, step: GoalStepUpdate):
    """Update a goal step"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM goal_steps WHERE id = ?", (step_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Goal step not found")
    
    updates = []
    values = []
    
    if step.title is not None:
        updates.append("title = ?")
        values.append(step.title)
    if step.description is not None:
        updates.append("description = ?")
        values.append(step.description)
    if step.completed is not None:
        updates.append("completed = ?")
        values.append(step.completed)
    if step.step_order is not None:
        updates.append("step_order = ?")
        values.append(step.step_order)
    if step.parent_step_id is not None:
        # Validate parent step if provided
        if step.parent_step_id:
            cursor.execute("SELECT id FROM goal_steps WHERE id = ?", (step.parent_step_id,))
            if cursor.fetchone() is None:
                conn.close()
                raise HTTPException(status_code=404, detail="Parent step not found")
        updates.append("parent_step_id = ?")
        values.append(step.parent_step_id)
    
    if updates:
        values.append(step_id)
        cursor.execute(f"UPDATE goal_steps SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE id = ?", values)
    
    # Update custom field values if provided
    print(f"[API] update_goal_step: custom_values = {step.custom_values}", file=sys.stderr, flush=True)
    if step.custom_values is not None:
        print(f"[API] update_goal_step: Processing {len(step.custom_values)} custom values", file=sys.stderr, flush=True)
        for field_id, value in step.custom_values.items():
            print(f"[API] update_goal_step: Saving field_id={field_id}, value={value}", file=sys.stderr, flush=True)
            cursor.execute("""
                INSERT OR REPLACE INTO goal_step_values (goal_step_id, custom_field_id, field_value)
                VALUES (?, ?, ?)
            """, (step_id, int(field_id), str(value) if value else None))
            print(f"[API] update_goal_step: Saved field_id={field_id} for step_id={step_id}", file=sys.stderr, flush=True)
    else:
        print(f"[API] update_goal_step: custom_values is None, skipping", file=sys.stderr, flush=True)
    
    conn.commit()
    
    # Fetch updated step
    cursor.execute("""
        SELECT id, long_term_goal_id, parent_step_id, title, description, completed, step_order, created_at, updated_at
        FROM goal_steps
        WHERE id = ?
    """, (step_id,))
    step_row = cursor.fetchone()
    
    cursor.execute("""
        SELECT custom_field_id, field_value
        FROM goal_step_values
        WHERE goal_step_id = ?
    """, (step_id,))
    value_rows = cursor.fetchall()
    
    custom_values = {}
    for value_row in value_rows:
        custom_values[str(value_row[0])] = value_row[1] if value_row[1] else ""
    
    conn.close()
    return goal_step_row_to_dict(step_row, custom_values)

@app.delete("/api/goal-steps/{step_id}")
def delete_goal_step(step_id: int):
    """Delete a goal step"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM goal_steps WHERE id = ?", (step_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Goal step not found")
    
    cursor.execute("DELETE FROM goal_steps WHERE id = ?", (step_id,))
    conn.commit()
    conn.close()
    
    return {"message": "Goal step deleted successfully"}

# Legacy Goal endpoints (keeping for backward compatibility, but will be deprecated)
@app.get("/api/goals", response_model=List[Goal])
def get_goals(goal_type: Optional[str] = None, category_id: Optional[int] = None):
    """Get all goals, optionally filtered by goal_type and category_id"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    query = """
        SELECT g.id, g.title, g.description, g.goal_type, g.category_id,
               g.field, g.ease_to_enter, g.salary_min, g.salary_max, g.salary_senior,
               g.education_required, g.time_to_hire_ready, g.why_qualified,
               g.education_needed, g.education_recommended, g.skills_prep_needed,
               g.completed, g.created_at, g.updated_at,
               c.id as cat_id, c.name as cat_name, 
               c.color as cat_color, c.created_at as cat_created_at
        FROM goals g
        LEFT JOIN categories c ON g.category_id = c.id
        WHERE 1=1
    """
    params = []
    
    if goal_type:
        query += " AND g.goal_type = ?"
        params.append(goal_type)
    if category_id:
        query += " AND g.category_id = ?"
        params.append(category_id)
    
    query += " ORDER BY g.title"
    
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    
    goals = []
    for row in rows:
        goal_data = row[:19]  # First 19 columns are goal data
        category = None
        if row[19] is not None:  # If category exists
            category = category_row_to_dict([row[19], row[20], row[21], row[22]])
        goals.append(goal_row_to_dict(goal_data, category))
    
    return goals

@app.get("/api/goals/{goal_id}", response_model=Goal)
def get_goal(goal_id: int):
    """Get a specific goal by ID"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT g.id, g.title, g.description, g.goal_type, g.category_id,
               g.field, g.ease_to_enter, g.salary_min, g.salary_max, g.salary_senior,
               g.education_required, g.time_to_hire_ready, g.why_qualified,
               g.education_needed, g.education_recommended, g.skills_prep_needed,
               g.completed, g.created_at, g.updated_at,
               c.id as cat_id, c.name as cat_name, 
               c.color as cat_color, c.created_at as cat_created_at
        FROM goals g
        LEFT JOIN categories c ON g.category_id = c.id
        WHERE g.id = ?
    """, (goal_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    goal_data = row[:19]
    category = None
    if row[19] is not None:
        category = category_row_to_dict([row[19], row[20], row[21], row[22]])
    
    return goal_row_to_dict(goal_data, category)

@app.post("/api/goals", response_model=Goal)
def create_goal(goal: GoalCreate):
    """Create a new goal"""
    if goal.goal_type not in ['long-term', 'short-term']:
        raise HTTPException(status_code=400, detail="goal_type must be 'long-term' or 'short-term'")
    
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    # Validate category if provided
    if goal.category_id:
        cursor.execute("SELECT id FROM categories WHERE id = ?", (goal.category_id,))
        if cursor.fetchone() is None:
            conn.close()
            raise HTTPException(status_code=404, detail="Category not found")
    
    cursor.execute("""
        INSERT INTO goals (
            title, description, goal_type, category_id,
            field, ease_to_enter, salary_min, salary_max, salary_senior,
            education_required, time_to_hire_ready, why_qualified,
            education_needed, education_recommended, skills_prep_needed, completed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        goal.title, goal.description, goal.goal_type, goal.category_id,
        goal.field, goal.ease_to_enter, goal.salary_min, goal.salary_max, goal.salary_senior,
        goal.education_required, goal.time_to_hire_ready, goal.why_qualified,
        goal.education_needed, goal.education_recommended, goal.skills_prep_needed, goal.completed
    ))
    
    goal_id = cursor.lastrowid
    conn.commit()
    
    cursor.execute("""
        SELECT g.id, g.title, g.description, g.goal_type, g.category_id,
               g.field, g.ease_to_enter, g.salary_min, g.salary_max, g.salary_senior,
               g.education_required, g.time_to_hire_ready, g.why_qualified,
               g.education_needed, g.education_recommended, g.skills_prep_needed,
               g.completed, g.created_at, g.updated_at,
               c.id as cat_id, c.name as cat_name, 
               c.color as cat_color, c.created_at as cat_created_at
        FROM goals g
        LEFT JOIN categories c ON g.category_id = c.id
        WHERE g.id = ?
    """, (goal_id,))
    row = cursor.fetchone()
    conn.close()
    
    goal_data = row[:19]
    category = None
    if row[19] is not None:
        category = category_row_to_dict([row[19], row[20], row[21], row[22]])
    
    return goal_row_to_dict(goal_data, category)

@app.put("/api/goals/{goal_id}", response_model=Goal)
def update_goal(goal_id: int, goal: GoalUpdate):
    """Update a goal"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM goals WHERE id = ?", (goal_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Goal not found")
    
    updates = []
    values = []
    
    if goal.title is not None:
        updates.append("title = ?")
        values.append(goal.title)
    if goal.description is not None:
        updates.append("description = ?")
        values.append(goal.description)
    if goal.category_id is not None:
        updates.append("category_id = ?")
        values.append(goal.category_id)
    if goal.field is not None:
        updates.append("field = ?")
        values.append(goal.field)
    if goal.ease_to_enter is not None:
        updates.append("ease_to_enter = ?")
        values.append(goal.ease_to_enter)
    if goal.salary_min is not None:
        updates.append("salary_min = ?")
        values.append(goal.salary_min)
    if goal.salary_max is not None:
        updates.append("salary_max = ?")
        values.append(goal.salary_max)
    if goal.salary_senior is not None:
        updates.append("salary_senior = ?")
        values.append(goal.salary_senior)
    if goal.education_required is not None:
        updates.append("education_required = ?")
        values.append(goal.education_required)
    if goal.time_to_hire_ready is not None:
        updates.append("time_to_hire_ready = ?")
        values.append(goal.time_to_hire_ready)
    if goal.why_qualified is not None:
        updates.append("why_qualified = ?")
        values.append(goal.why_qualified)
    if goal.education_needed is not None:
        updates.append("education_needed = ?")
        values.append(goal.education_needed)
    if goal.education_recommended is not None:
        updates.append("education_recommended = ?")
        values.append(goal.education_recommended)
    if goal.skills_prep_needed is not None:
        updates.append("skills_prep_needed = ?")
        values.append(goal.skills_prep_needed)
    if goal.completed is not None:
        updates.append("completed = ?")
        values.append(goal.completed)
    
    if updates:
        values.append(goal_id)
        cursor.execute(f"UPDATE goals SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE id = ?", values)
        conn.commit()
    
    cursor.execute("""
        SELECT g.id, g.title, g.description, g.goal_type, g.category_id,
               g.field, g.ease_to_enter, g.salary_min, g.salary_max, g.salary_senior,
               g.education_required, g.time_to_hire_ready, g.why_qualified,
               g.education_needed, g.education_recommended, g.skills_prep_needed,
               g.completed, g.created_at, g.updated_at,
               c.id as cat_id, c.name as cat_name, 
               c.color as cat_color, c.created_at as cat_created_at
        FROM goals g
        LEFT JOIN categories c ON g.category_id = c.id
        WHERE g.id = ?
    """, (goal_id,))
    row = cursor.fetchone()
    conn.close()
    
    goal_data = row[:19]
    category = None
    if row[19] is not None:
        category = category_row_to_dict([row[19], row[20], row[21], row[22]])
    
    return goal_row_to_dict(goal_data, category)

@app.delete("/api/goals/{goal_id}")
def delete_goal(goal_id: int):
    """Delete a goal"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM goals WHERE id = ?", (goal_id,))
    if cursor.fetchone() is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Goal not found")
    
    cursor.execute("DELETE FROM goals WHERE id = ?", (goal_id,))
    conn.commit()
    conn.close()
    
    return {"message": "Goal deleted successfully"}

if __name__ == "__main__":
    import uvicorn
    print("=" * 50)
    print("Starting FastAPI server with CORS enabled")
    print("Server will run on: http://0.0.0.0:8000")
    print("API docs available at: http://localhost:8000/docs")
    print("=" * 50)
    uvicorn.run(
        app, 
        host="0.0.0.0", 
        port=8000,
        reload=False,  # Disable reload to avoid CORS issues
        log_level="info"
    )
