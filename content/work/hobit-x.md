---
title: hobit-x
summary: A rebuild of hobit that works offline. It tracks daily routines, timers and streaks, keeps everything on your phone, and backs up to the cloud when you sign in.
year: 2026
role: Solo project
stack: [Expo, React Native, TypeScript, SQLite, meridian-lite, Supabase, NativeWind]
links:
  - { name: Source, url: "https://github.com/giridhar7632/hobit-x" }
weight: 2
---
## How it works
1. You create a habit in a few steps or start from a template. You pick what it is, the goal (check it off, a time or a count), the schedule (every day, chosen weekdays or every few days) and a reminder.
2. Each log is saved to SQLite on the phone and added to an outbox by meridian-lite, a small sync library I wrote. The whole app works without an account.
3. After you sign in with Google, the outbox is sent to Supabase in order, with retries. Habits you made as a guest move to your account.
4. Sync always pushes first, and only pulls when nothing is waiting to be sent.
5. Streaks are worked out on the phone from your history. A skipped day keeps the streak, a missed day resets it, and today never counts as missed until it is over.
6. Reminders are scheduled a week ahead, five minutes before the habit's time. They come with Done and Skip buttons that work while the app is closed.

## Decisions
### A pull never overwrites unsent changes
The app pulls from the server only when the outbox is empty, and skips the pull if the push failed. Rows are written with an upsert instead of a replace, because a replace deletes the row first and would take its unsent logs with it.

### The history decides the streak
Streak numbers saved on the server can be out of date. After every pull the app recalculates streaks from the logs on the phone, so the number you see always matches your history.

### A smaller Android app
The release build includes only the 64-bit ARM version of the native code, which covers every phone sold in recent years. It also strips unused code and resources, so the download is much smaller.

### Notification permission comes last
The app asks to send notifications only when you turn on a reminder, not when it first opens.
