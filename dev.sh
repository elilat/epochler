#!/bin/bash
# Start both backend and frontend for development
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Load LOG_LEVEL from .env (default: INFO)
export LOG_LEVEL="${LOG_LEVEL:-$(grep -s '^LOG_LEVEL=' "$SCRIPT_DIR/backend/.env" | cut -d= -f2 || echo INFO)}"

cleanup() {
    echo "Shutting down..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    exit 0
}
trap cleanup INT TERM

# Start backend (stderr has all app logs)
echo "Starting backend on :8000 (LOG_LEVEL=$LOG_LEVEL)..."
cd "$SCRIPT_DIR/backend"
source .venv/bin/activate 2>/dev/null || true
uvicorn epochler.main:app --reload --host 0.0.0.0 --port 8000 --log-level warning 2>&1 &
BACKEND_PID=$!

# Start frontend
echo "Starting frontend on :5173..."
cd "$SCRIPT_DIR/frontend"
npm run dev 2>&1 &
FRONTEND_PID=$!

echo ""
echo "Epochler is running:"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:8000"
echo "  API docs: http://localhost:8000/docs"
echo "  Logs:     LOG_LEVEL=$LOG_LEVEL (set in backend/.env)"
echo ""
echo "Press Ctrl+C to stop."

wait
