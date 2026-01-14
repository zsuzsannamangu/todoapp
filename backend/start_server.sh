#!/bin/bash

# Start the FastAPI backend server

cd "$(dirname "$0")"

# Activate virtual environment
source venv/bin/activate

# Start the server
echo "Starting FastAPI server on http://localhost:8000"
echo "Press Ctrl+C to stop the server"
echo ""

python main.py
