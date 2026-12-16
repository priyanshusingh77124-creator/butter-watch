# Butter Watch

Reads prices off shop pages and says where to buy today. A portfolio demo by [HeadScratch](https://headscratch.vercel.app). The bakery, the shops and their prices are made up.

**Live:** https://butter-watch.vercel.app

- Compares six things a bakery buys across three shops, with 90 days of history
- Opens each shop's page and reads the price, even though each page is built differently
- Says when something drops to your price, and what the cheapest shop saves you in a month
- Writes a weekly price message for WhatsApp
- Reads the price from a real product page if you paste a link, and keeps off pages a shop asks robots to leave alone

Opening it with `?plain` hides the link to the portfolio, for freelance sites that don't allow contact links.

## Run it

```
npm install
npm run dev
npm test
```

## Deploy

`npx vercel deploy --prod`. The Vercel project is not connected to GitHub, so pushes do not deploy by themselves.

## Change it

Wording, shops and items are in `src/data/site.ts`. The price reader is `src/lib/read.ts`.

## What it doesn't do

- Check prices on a timer or send messages by itself. A real version adds a daily job, a database and alerts.
- Get past shops that block robots. Those need the shop's official price feed.
- Read prices that only appear after a page runs its scripts.

## Built with

Next.js 16, TypeScript, Tailwind CSS 4, `htmlparser2`, and the Caprasimo and Hanken Grotesk typefaces.
