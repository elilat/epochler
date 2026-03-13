#!/bin/bash
# Build the Epochler Python package with the frontend bundled in.
#
# Usage:
#   ./scripts/build.sh
#
# Output:
#   backend/dist/epochler-*.whl  (pip-installable wheel)
#
# Prerequisites:
#   - Node.js 20+ and npm
#   - Python 3.11+ with 'build' package: pip install build
set -e

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "Building frontend..."
cd "$REPO_ROOT/frontend"
npm ci
npm run build

echo "Copying frontend dist into Python package..."
rm -rf "$REPO_ROOT/backend/epochler/static"
cp -r "$REPO_ROOT/frontend/dist" "$REPO_ROOT/backend/epochler/static"

echo "Copying README and LICENSE into backend for packaging..."
cp "$REPO_ROOT/README.md" "$REPO_ROOT/backend/README.md"
cp "$REPO_ROOT/LICENSE" "$REPO_ROOT/backend/LICENSE"

echo "Building Python package..."
cd "$REPO_ROOT/backend"
source .venv/bin/activate 2>/dev/null || true
python -m build

rm -f "$REPO_ROOT/backend/README.md" "$REPO_ROOT/backend/LICENSE"

echo ""
echo "Done. Package artifacts:"
ls -lh "$REPO_ROOT/backend/dist/"
echo ""
echo "To install locally:  pip install backend/dist/epochler-*.whl"
echo "To publish to PyPI:  twine upload backend/dist/*"
