# Kaagaz

Paper registers in, programme dashboard out. Live at https://kaagaz.gofor8-achal-dev.workers.dev

Small NGOs keep attendance registers and reading checks on paper. Kaagaz reads photos of those pages with an AI model, then uses the paper to check the AI:

1. Every page is read twice, in two different orders. A mark counts only when both readings agree.
2. Each day's marks must add up to the "Total present" written on the page. A day that does not add up is held until a person fixes a mark or keeps the marks.
3. A person fixes only the flagged cells. Unread marks stay out of every number and are listed under "What's missing".

The dashboard shows sessions held, children reached, children who moved up a reading level, and what is missing. The export is a CSV with one row per mark and who checked it: the AI, a person, or nobody yet.

## Run it

```sh
pnpm install
pnpm dev
```

"Use the sample fortnight" never calls the model. It replays readings recorded from real model runs, stored in `fixtures/recorded`.

Reading your own photos needs a Gemini API key as `AI_API_KEY`. `AI_MODEL` and `AI_BASE_URL` are optional and default to `gemini-3.5-flash-lite` on Gemini's OpenAI-compatible endpoint. Put the key in `.dev.vars`, not in a `.env*` file: the Cloudflare adapter copies every `.env*` file into the uploaded Worker. `pnpm preview` builds the Worker and runs it locally with `.dev.vars`.

## Deploy

The app runs on Cloudflare Workers through `@opennextjs/cloudflare`.

```sh
pnpm exec opennextjs-cloudflare build
pnpm exec opennextjs-cloudflare deploy --secrets-file .dev.vars
```

The second command uploads the key as a Worker secret.

## Sample data

`public/samples` holds 10 made-up pages from three centres of an imaginary NGO. No real children. `fixtures/truth` holds what each page really says, with three planted problems: a smudged mark, a wrong handwritten total, and a misspelled name.

## Checks

```sh
pnpm test
pnpm test:e2e
pnpm typecheck && pnpm lint && pnpm build
```

`pnpm test` includes a check that the recorded readings never pass a wrong mark without a flag. `pnpm test:e2e` runs the sample from photos to dashboard to CSV in Chrome.

Measured on the 10 sample pages with `gemini-3.5-flash-lite` in one run on 21 Dec 2026:

- Both readings agreed, and were right, on 482 of 483 marks.
- The other mark, the planted smudge, was flagged.
- No wrong mark passed without a flag.
- The planted wrong total was caught.
- The misspelled name was not caught. The model wrote it with the usual spelling.
