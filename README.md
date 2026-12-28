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

Open [TruthLens AI](https://truthlens-lso6.onrender.com/). The GitHub Pages
URL redirects here. The app needs `GEMINI_API_KEY` set in Render; GitHub Pages
only serves the redirect and cannot run the server-side analysis routes.
