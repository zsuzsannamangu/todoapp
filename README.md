# Todo Application

A full-stack todo application built with FastAPI (Python) backend and React frontend.

## Features

- ✅ Create, read, update, and delete todos
- ✅ Mark todos as complete/incomplete
- ✅ Add descriptions to todos
- ✅ Modern, responsive UI
- ✅ Real-time updates
- ✅ RESTful API with automatic documentation

## Project Structure

```
todoapp/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── requirements.txt     # Python dependencies
│   └── todos.db             # SQLite database (created automatically)
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── services/        # API service layer
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
└── README.md
```

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment (recommended):
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
   
   **Note**: If you're using Python 3.13 and encounter build errors, consider using Python 3.11 or 3.12 for better package compatibility:
   ```bash
   python3.12 -m venv venv  # or python3.11
   ```

3. Upgrade pip first:
   ```bash
   pip install --upgrade pip
   ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Run the FastAPI server:
   ```bash
   python main.py
   ```
   
   Or using uvicorn directly:
   ```bash
   uvicorn main:app --reload
   ```

   The API will be available at `http://localhost:8000`
   - API documentation: `http://localhost:8000/docs`
   - Alternative docs: `http://localhost:8000/redoc`

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

   The app will open at `http://localhost:3000`

## API Endpoints

- `GET /api/todos` - Get all todos
- `GET /api/todos/{id}` - Get a specific todo
- `POST /api/todos` - Create a new todo
- `PUT /api/todos/{id}` - Update a todo
- `DELETE /api/todos/{id}` - Delete a todo

## Usage

1. Start the backend server first (port 8000)
2. Start the frontend development server (port 3000)
3. Open your browser to `http://localhost:3000`
4. Start adding and managing your todos!

## Technologies Used

- **Backend**: FastAPI, SQLite, Pydantic
- **Frontend**: React, Axios, CSS3
- **Database**: SQLite (can be easily upgraded to PostgreSQL)

## Development

The backend includes CORS middleware configured to allow requests from:
- `http://localhost:3000` (React default)
- `http://localhost:5173` (Vite default)

If you're using a different port, update the CORS configuration in `backend/main.py`.

## Troubleshooting

### Python 3.13 Build Errors

If you encounter errors building `pydantic-core` with Python 3.13:

**Option 1: Use Python 3.11 or 3.12 (Recommended)**
```bash
# Install Python 3.12 via Homebrew (macOS)
brew install python@3.12

# Create venv with Python 3.12
python3.12 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

**Option 2: Install Rust (if you want to use Python 3.13)**
```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Then try installing again
pip install -r requirements.txt
```

**Option 3: Use pre-built wheels**
```bash
pip install --only-binary :all: -r requirements.txt
```
