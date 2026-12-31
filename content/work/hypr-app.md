---
title: hypr-app
summary: Trading signals from market sentiment. It reads the news and social posts about a stock and turns their mood into a Hype Index and a buy, sell or hold signal.
year: 2025
role: Solo project
stack: [Python, FastAPI, FinBERT, Docker, Supabase (PostgreSQL), Next.js, SSE, WebSockets]
links:
  - { name: Live app, url: "https://hypr-app.vercel.app/" }
  - { name: Source, url: "https://github.com/giridhar7632/hypr-app" }
weight: 1
---
## How it works

1. A user asks for an analysis of a stock from the Next.js dashboard.
2. The FastAPI backend pulls news and fundamentals from Finnhub and Yahoo Finance, and asks GPT-4 for search terms about the company.
3. It searches Reddit and Bluesky for posts that use those terms.
4. Each post goes to the FinBERT service for a sentiment score.
5. While the pipeline runs, the backend streams its progress to the browser over Server-Sent Events.
6. The Hype Index and the buy, sell or hold signal are saved in Supabase (PostgreSQL).
7. A WebSocket broadcasts market data to every connected dashboard.

## Decisions

### The model runs in its own container

FinBERT runs as a separate Docker service, so the API stays responsive while the model works, and each side can be maintained and scaled on its own.

### Progress streams instead of a spinner

A full analysis takes more than 30 seconds. Server-Sent Events push each stage to the page as it finishes, so you watch it happen instead of waiting.
