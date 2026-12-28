# TruthLens AI

TruthLens analyzes images, videos, and audio for signs of manipulation.
It includes a web app and an optional Python detection API.

## Tech stack

- React, TypeScript, TanStack Start, Vite, and Tailwind CSS
- Python, FastAPI, PyTorch, and OpenCV

## Project layout

```text
src/       Frontend, routes, and analysis logic
backend/   FastAPI service and media detectors
public/    Static assets
```

## Run the web app

```powershell
npm install
Copy-Item .env.example .env
```

Add your `GEMINI_API_KEY` to `.env`, then run:

```powershell
npm run dev
```

## Run the backend (optional)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

## Deploy

Create a Blueprint on Render from this repository and add `GEMINI_API_KEY` when
prompted. The web app runs as a Node server; GitHub Pages does not run its
server-side analysis routes.
