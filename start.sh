#!/bin/bash

# ParentGuard Startup Script for macOS/Linux
# This script starts both the backend and frontend servers

echo "--- Starting ParentGuard ---"

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR" || exit

# Function to kill child processes on exit
cleanup() {
    echo -e "\nStopping servers..."
    kill $BACKEND_PID
    kill $FRONTEND_PID
    exit
}

trap cleanup SIGINT SIGTERM

# Start Backend
echo "Starting Backend server..."
cd backend || exit
node server.js &
BACKEND_PID=$!
cd ..

# Start Frontend
echo "Starting Frontend (Vite)..."
cd frontend || exit
npm run dev &
FRONTEND_PID=$!
cd ..

echo -e "\nApplication is starting!"
echo "1. Dashboard: http://localhost:5173"
echo "2. Backend API: http://localhost:3030"
echo -e "\nPress Ctrl+C to stop both servers."

# Keep the script running
wait
