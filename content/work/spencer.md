---
title: Spencer
summary: An expense tracker for people who pay with UPI, card and cash in the same day. It works with no account and no signal, and backs up and syncs once you sign in.
year: 2026
role: Solo project
stack: [Expo, React Native, SQLite, Drizzle, Supabase (PostgreSQL), FastAPI, OpenAI]
links:
  - { name: Android app, url: "https://github.com/giridhar7632/spencer/releases" }
  - { name: Source, url: "https://github.com/giridhar7632/spencer" }
weight: 1
---
## How it works
1. You tap Add, type an amount and pick a category. The entry can be an expense, income, a refund, an investment or a transfer.
2. It is saved to SQLite on the phone first, with an ID made on the phone, so adding one needs no signal and no account.
3. Every change also goes into an outbox. When you are signed in and online, the app pushes the outbox to Supabase in batches, then pulls what changed on your other devices.
4. If two devices edit the same entry, the later edit wins. Deleted entries are marked as deleted instead of removed, so deletes sync like any other change.
5. For voice, the phone turns your speech into text itself. Only the text goes to a small server function, which asks an OpenAI model to split "450 on lunch and 200 on auto" into separate entries. Each one shows up as a card you can edit before saving.
6. Insights, the monthly report and every balance are worked out from the entries each time they are shown. None of them are stored.
7. Row-level security in PostgreSQL makes sure each person can only read and change their own rows.

## Decisions
### The phone talks to Supabase directly
Sync first ran through a FastAPI server. The app now calls PostgreSQL functions in Supabase straight from the phone, so there is one less service to run. The FastAPI backend stays as the reference: the Supabase SQL is generated from its migrations, so the two can't drift apart.

### Money is never a decimal
Every amount is stored as whole paise, and percentages as whole basis points. The same test fixtures run against the Python and the TypeScript code, so the server and the phone always get the same totals.

### Transfers never count as spending
A cash withdrawal or a card bill moves money between your own accounts. Spencer records those as transfers, so they are never counted as spending or income a second time.

### The model's answer is checked, not trusted
The model only suggests amounts, categories and types. Plain code on the phone checks every field before it becomes a card, and audio never leaves the phone.
