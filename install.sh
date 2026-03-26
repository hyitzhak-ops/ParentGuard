#!/bin/bash

# ParentGuard Installer Script for macOS/Linux
# This script installs all necessary dependencies for ParentGuard

echo "--- ParentGuard Installation ---"

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR" || exit

# 1. Check for Node.js
echo "Checking for Node.js..."
if ! command -v node &> /dev/null
then
    echo "Error: Node.js is not installed."
    echo "Please download and install it from https://nodejs.org/"
    exit 1
fi

node_version=$(node -v)
echo "Found Node.js version: $node_version"

# 2. Install Backend dependencies
echo -e "\nInstalling Backend dependencies..."
cd backend || exit
npm install
if [ $? -ne 0 ]; then
    echo "Error installing backend dependencies."
    exit 1
fi
cd ..

# 3. Install Frontend dependencies
echo -e "\nInstalling Frontend dependencies..."
cd frontend || exit
npm install
if [ $? -ne 0 ]; then
    echo "Error installing frontend dependencies."
    exit 1
fi
cd ..

echo -e "\n--- Installation Complete! ---"
echo "To start the application, run: ./start.sh"
echo -e "\nIMPORTANT: To enable tracking, install the Chrome Extension manually:"
echo "1. Open Chrome and go to chrome://extensions/"
echo "2. Enable 'Developer mode' (top right)"
echo "3. Click 'Load unpacked' and select the 'extension' folder in this directory."
