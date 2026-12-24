# Wild RSS

A podcast RSS feed validator.
Built as a side project to experiment with TanStack Start.

## Stack

- TanStack Start (React), Tailwind, React Aria
- Deployed on Cloudflare Workers

## Commands

```sh
pnpm dev         # start on http://localhost:3000
pnpm format      # fix formatting and lint errors
pnpm verify      # lint, type check, run unit tests and build
pnpm run deploy  # build and deploy to Cloudflare
```

## Structure

- `src/routes`: page metadata and server-side loading
- `src/components`: user interface
- `src/lib/validation.ts`: downloads a feed, parses it and runs every check
- `src/lib/tests`: one file per check, named after its tag
  - `_suite.ts`: list of checks, in display order
  - `_index.tsx`: types and check names
  - `_tags.tsx`, `_values.tsx`: shared checks of tag counts, attributes and values
  - `_testing.tsx`: helpers for unit tests

To add a check, create its file in `src/lib/tests`, add its key to `_index.tsx` and list it in `_suite.ts`.

## Example

Podcasting 2.0 RSS feed: <https://wildrss.com/?url=https%3A%2F%2Ffeeds.podcastindex.org%2Fpc20.xml>
