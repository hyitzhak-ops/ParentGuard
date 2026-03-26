# ParentGuard Startup Script
# This script starts both the backend and frontend servers

Write-Host "--- Starting ParentGuard ---" -ForegroundColor Cyan

# Start Backend
Write-Host "Starting Backend server..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; node server.js"

# Start Frontend
Write-Host "Starting Frontend (Vite)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Write-Host "`nApplication is starting!" -ForegroundColor Green
Write-Host "1. Dashboard: http://localhost:5173"
Write-Host "2. Backend API: http://localhost:3000"
Write-Host "`nClose the newly opened windows to stop the servers."
