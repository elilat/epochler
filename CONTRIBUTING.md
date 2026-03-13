# Contributing to Epochler

Thanks for your interest in contributing. This guide covers setup, code style, and the PR process.

## Development Setup

### Prerequisites

- Python 3.11+
- Node.js 20+
- An Anthropic API key and a Google AI (Gemini) API key

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
# Edit .env with your API keys and a secure password/secret
```

### Frontend

```bash
cd frontend
npm install
```

### Running

From the repo root:

```bash
./dev.sh
```

This starts the backend on `:8000` and the frontend on `:5173`. Open http://localhost:5173.

Or run them separately:

```bash
# Terminal 1
cd backend && source .venv/bin/activate && uvicorn epochler.main:app --reload --port 8000

# Terminal 2
cd frontend && npm run dev
```

## Code Style

### Python (backend)

We use [Ruff](https://docs.astral.sh/ruff/) for linting and formatting:

```bash
cd backend
ruff check .
ruff format .
```

### TypeScript (frontend)

We use ESLint:

```bash
cd frontend
npm run lint
```

## Running Tests

```bash
cd backend
pytest
```

## Submitting Changes

1. Fork the repo and create a branch from `main`.
2. Make your changes. Keep commits focused: one logical change per commit.
3. Run linters and tests before pushing.
4. Open a pull request with a clear title and description of what changed and why.
5. If your PR addresses an issue, reference it in the description (e.g., "Fixes #42").

## Reporting Issues

- Use GitHub Issues.
- For bugs, include steps to reproduce, expected behavior, and actual behavior.
- For feature requests, describe the use case and why it matters.
- For security vulnerabilities, see [SECURITY.md](SECURITY.md) instead.
