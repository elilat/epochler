# Epochler Frontend

React + TypeScript single-page application for the Epochler ML research interface.

## Tech Stack

- **React 19** with TypeScript
- **Vite 7** (dev server and bundler)
- **TailwindCSS 4** with **shadcn/ui** components
- **Zustand** for state management
- **react-markdown** for rendering agent messages

## Development

```bash
npm install
npm run dev      # Start dev server on http://localhost:5173
npm run build    # Production build to dist/
npm run lint     # Run ESLint
```

During development, the Vite dev server proxies `/api` and `/ws` requests to the backend at `http://localhost:8000`.

## Directory Structure

```
src/
  components/
    chat/       # Chat pane, message rendering, decision cards
    studio/     # Mission control, experiments, contract, activity, console
    layout/     # Sidebar, login, project dialogs, theme toggle
    settings/   # Settings panels
    logs/       # Log viewer
    ui/         # shadcn/ui primitives
  hooks/        # WebSocket and messaging hooks
  stores/       # Zustand stores (auth, chat, experiments, toasts)
  lib/          # API client, auth tokens, utilities
  assets/       # Logos and static assets
```
