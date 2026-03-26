# ParentGuard Installer Script
# This script installs all necessary dependencies for ParentGuard

Write-Host "--- ParentGuard Installation ---" -ForegroundColor Cyan

# 1. Check for Node.js
Write-Host "Checking for Node.js..."
try {
    $nodeVersion = node -v
    Write-Host "Found Node.js version: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "Error: Node.js is not installed." -ForegroundColor Red
    Write-Host "Please download and install it from https://nodejs.org/"
    exit
}

# 2. Install Backend dependencies
Write-Host "`nInstalling Backend dependencies..." -ForegroundColor Cyan
cd backend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error installing backend dependencies." -ForegroundColor Red
    exit
}
cd ..

# 3. Install Frontend dependencies
Write-Host "`nInstalling Frontend dependencies..." -ForegroundColor Cyan
cd frontend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error installing frontend dependencies." -ForegroundColor Red
    exit
}
cd ..

Write-Host "`n--- Installation Complete! ---" -ForegroundColor Green
Write-Host "To start the application, run: ./start-parentguard.ps1"
Write-Host "`nIMPORTANT: To enable tracking, install the Chrome Extension manually:"
Write-Host "1. Open Chrome and go to chrome://extensions/"
Write-Host "2. Enable 'Developer mode' (top right)"
Write-Host "3. Click 'Load unpacked' and select the 'extension' folder in this directory."
