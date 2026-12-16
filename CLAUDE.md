@AGENTS.md

# Butter Watch (price tracker)

## Goal
A freelance portfolio demo: read prices off shop pages, show how they moved, say when to buy. The bakery, shops and prices are fictional. Reading a price from a real page is real.

## Stack
- Next.js 16 (App Router, TypeScript, Turbopack), Tailwind CSS v4 (tokens in `@theme` in `src/app/globals.css`). `htmlparser2` reads pages. The chart is plain SVG.
- No database: made-up prices are worked out from the date (`src/lib/prices.ts`), and the visitor's own numbers stay in their browser (key `butter-watch`).
- Read `node_modules/next/dist/docs/` before using a Next API.

## Pages
- `/` the tracker
- `/shops/[shop]/[item]` pages of the made-up shops. Each shop shows its price in a different way, so the tracker has something real to read.
- `/api/read?url=` opens one real product page and reads its price

## Design direction: "a stick of butter"
Each price is a stick of butter with the eight tablespoon marks from the wrapper. What you'd save is the slice cut off the end, so sticks always start at zero.

| Token | Hex | Use |
|---|---|---|
| `cocoa` / `cocoa-light` / `cocoa-line` | `#3A1E14` / `#43241A` / `#7D594A` | Page / panels / borders |
| `cream` / `milk` | `#FFF6E0` / `#DCC6B4` | Text / secondary text |
| `butter` | `#FFE08A` | Sticks, buttons, the chosen item |
| `jam` | `#FFB3A6` | Out of stock |

Chart colours (`#C9922A`, `#4F9BD8`, `#E0607A`) belong to the shops, in that order. They passed the colour-blindness and contrast checks on `cocoa-light`. Check again if you change one.

- **Type:** Caprasimo (soft as butter) for the name, headings and prices. Hanken Grotesk for the rest.

## Rules
- **All wording, shops and items live in `src/data/site.ts`.**
- **Be polite:** follow robots.txt, open a page once, say who we are in the user agent, never try to get round a block.
- `/api/read` must only ever open public addresses (`src/lib/address.ts`, `open.ts`). Never loosen that.
- If the price came only from words on the page, say so.
- Run `npm test` after any change to `src/lib`.
- Mobile-first, Lighthouse 90+ on mobile, WCAG AA, one h1. Screenshots at 375, 768 and 1440 px after UI changes.
- Push after each commit (branch `main`). Never commit `.env*` files or secrets.
