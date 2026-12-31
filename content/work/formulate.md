---
title: FormUlate
summary: Forms from a sentence. Describe a form in plain language, get a shareable form page, then read or export the responses.
year: 2024
role: Solo project
stack: [TypeScript, Next.js, Gemini API, Zod, Firebase Auth, Firestore]
links:
  - { name: Live app, url: "https://formulate-six.vercel.app/" }
  - { name: Source, url: "https://github.com/giridhar7632/FormUlate" }
weight: 2
---
## How it works

1. The creator describes the form in plain language.
2. A Next.js server action sends the prompt to Gemini with a JSON response schema, then validates the reply with Zod.
3. The form config is saved to a Firestore forms collection under a unique slug.
4. Anyone with the link opens `/form/[slug]`, which renders the fields from that config.
5. Each submission is written to a Firestore collection for that form.
6. The owner reads responses in a paginated table and can export them to Excel.

## Decisions

### The reply is checked before anything is saved

The model’s reply is checked against a schema with Zod before anything is saved.
