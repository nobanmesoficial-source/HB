#!/bin/bash

# ========================================
#    Hello Bro - Quick Start
# ========================================

echo "========================================"
echo "    Hello Bro - Quick Start"
echo "========================================"
echo

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() { echo -e "${BLUE}[INFO]${NC} $1"; }
print_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
print_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

print_status "Checking Node.js installation..."
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed!"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js version 18+ is required. Current version: $(node --version)"
    exit 1
fi

print_success "Node.js $(node --version) is installed"

if ! command -v npm &> /dev/null; then
    print_error "npm is not installed!"
    exit 1
fi

print_status "Installing dependencies..."
npm install
if [ $? -ne 0 ]; then
    print_error "Failed to install dependencies!"
    exit 1
fi

print_success "Dependencies installed"

print_status "Creating environment file..."
if [ ! -f .env ]; then
    if [ -f env.example ]; then
        cp env.example .env
        print_success "Created .env file from template"
    else
        cat > .env << EOF
PORT=5000
NODE_ENV=development
DB_PATH=./data/hello_bro.db
JWT_SECRET=your-super-secret-jwt-key-change-in-production
CLIENT_URL=http://localhost:3000
EOF
        print_success "Created basic .env file"
    fi
fi

mkdir -p ./data

echo
echo "========================================"
echo "    Starting Hello Bro..."
echo "========================================"
echo

cleanup() {
    print_status "Shutting down services..."
    jobs -p | xargs -r kill
    print_success "All services stopped"
    exit 0
}

trap cleanup SIGINT SIGTERM

print_status "Starting server on port 5000..."
npm run server:dev &
SERVER_PID=$!

sleep 3

print_status "Starting client on port 3000..."
npm run client:dev &
CLIENT_PID=$!

sleep 5

echo
echo "========================================"
echo "    Hello Bro is running!"
echo "========================================"
echo
echo "Services:"
echo "  Server: http://localhost:5000"
echo "  Client: http://localhost:3000"
echo "  Database: SQLite (local)"
echo
echo "To stop all services, press Ctrl+C"
echo

print_status "Press Ctrl+C to stop all services..."
wait
