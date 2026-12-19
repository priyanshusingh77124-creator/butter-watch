/**
 * ALL wording, shops and things to buy live in this file.
 * The bakery, the three shops and their prices are made up.
 */
export type Item = { id: string; name: string; size: string; /** Usual price in rupees */ usual: number; /** What the bakery buys in a week */ weekly: number };
export type Shop = { id: string; name: string; /** Compared with the usual price */ level: number; /** Each shop's pages are built differently, like real ones */ page: "data" | "tags" | "words"; color: string };

export const site = {
  name: "Butter Watch",
  title: "Butter Watch: know which shop is cheapest today",
  description: "A demo price tracker for a made-up bakery. It reads prices off shop pages, shows how they’ve moved and says when to buy.",
  url: "https://butter-watch.vercel.app",
  skipLink: "Skip to the prices",
  newTab: "(opens in a new tab)",
  /** Personal previews for cold messages: ?for=Business+Name&city=City. See PreviewFor. */
  preview: {
    names: [],
    madeFor: "Preview made for {name}.",
    note: "The bakery, shops and prices are made up. Yours would watch your own suppliers every morning.",
    cta: "Make it mine",
    dismiss: "Close the preview bar",
    whatsapp: "919555895510",
    message: "Hi Priyanshu! I saw the price tracker preview you made for {name}. I’d like to talk about one like it.",
    newTab: "(opens in a new tab)",
  },
  loading: "Fetching this morning’s prices…",

  hero: {
    heading: "Buy butter on the right day",
    text: "A small bakery buys the same six things every week, and the price is never the same twice. Butter Watch reads three shops’ pages and tells the baker who’s cheapest today.",
    demo: "The bakery, the shops and their prices are made up. The price reading is real, and you can try it on any shop’s page below.",
  },

  items: [
    { id: "butter", name: "Butter", size: "500 g", usual: 285, weekly: 24 },
    { id: "flour", name: "Flour", size: "10 kg", usual: 420, weekly: 6 },
    { id: "eggs", name: "Eggs", size: "tray of 30", usual: 210, weekly: 8 },
    { id: "chocolate", name: "Dark chocolate", size: "1 kg", usual: 640, weekly: 3 },
    { id: "cream", name: "Cream", size: "1 litre", usual: 245, weekly: 10 },
    { id: "sugar", name: "Caster sugar", size: "5 kg", usual: 310, weekly: 4 },
  ] as Item[],

  /** Colours were checked for contrast and colour blindness on the `cocoa-light` background */
  shops: [
    { id: "morning-cart", name: "Morning Cart", level: 1, page: "data", color: "#c9922a" },
    { id: "big-sack", name: "Big Sack Wholesale", level: 0.99, page: "tags", color: "#4f9bd8" },
    { id: "corner-cold", name: "Corner Cold Store", level: 1.01, page: "words", color: "#e0607a" },
  ] as Shop[],

  board: {
    pick: "What are you buying?",
    today: "{price} today",
    down: "{n} down this week",
    up: "{n} up this week",
    same: "same as last week",
    heading: "{item}, {size}",
    cheapest: "Cheapest today",
    less: "{n} less",
    out: "Out of stock today",
    check: "Read the three pages now",
    checking: "Opening the page…",
    read: "Read just now",
    readFailed: "Couldn’t open the page",
    checked: "Read at 6 this morning",
    page: "See the shop’s page",
    target: "Tell me when it’s",
    targetAfter: "or less",
    targetHit: "Buy now. {shop} has it for {price}.",
    targetMiss: "Not yet. The best price is {n} too much.",
    weekly: "We buy",
    weeklyAfter: "a week",
    saving: "Buying today’s cheapest instead of the dearest saves about {n} a month.",
    noSaving: "Every shop costs the same today.",
  },

  chart: {
    heading: "How the price has moved",
    range: "Show",
    ranges: { 30: "30 days", 90: "90 days" } as Record<number, string>,
    label: "{item} prices at three shops over {days} days. Lowest {low}, highest {high}. Use the arrow keys to read each day.",
    target: "Your price, {price}",
    table: "See the numbers",
    tableCaption: "{item}, price at the start of each week",
    week: "Week of",
    none: "none",
  },

  message: {
    heading: "The Monday message",
    text: "A real tracker would send this by itself. Here it’s written from today’s prices.",
    open: "Prices for {day}",
    line: "{item}: {price} at {shop}",
    lineDown: ", {n} less than last week",
    lineUp: ", {n} more than last week",
    hit: " (under your price, buy now)",
    button: "Send it on WhatsApp",
  },

  real: {
    heading: "Try it on a real page",
    text: "Paste a link to one product in any online shop. It opens the page once and looks for the price. Nothing is saved.",
    label: "Link to a product",
    placeholder: "shop.com/products/butter-knife",
    button: "Read the price",
    reading: "Opening the page…",
    found: "{price}",
    how: {
      data: "Found in the product details the shop publishes for Google.",
      tags: "Found in the page’s hidden tags.",
      words: "Found in the words on the page, so check it’s the right number.",
    },
    inStock: "In stock",
    outOfStock: "Out of stock",
    problems: {
      invalid: "That doesn’t look like a web address.",
      busy: "That’s a lot of pages in one minute. Try again shortly.",
      robots: "This shop asks robots not to read that page, so I didn’t.",
      blocked: "The shop didn’t let me in. Big marketplaces often don’t. A proper tracker uses the price feeds they offer instead.",
      noprice: "I opened the page but couldn’t find a price on it. Is it the page of a single product?",
      notfound: "I couldn’t find that website. Check the spelling.",
      unreachable: "The page didn’t open. The shop may be slow or down.",
    },
  },

  how: {
    heading: "What you could watch",
    points: [
      { title: "What you buy", text: "Ingredients, packaging, fabric, fuel. Know which supplier to call this week." },
      { title: "What others charge", text: "Keep an eye on a few competitors’ public prices, without opening fifteen tabs every morning." },
      { title: "Your own shop", text: "Get told when a marketplace lists your product at the wrong price, or says it’s out of stock." },
      { title: "Done politely", text: "It reads public pages slowly, follows the shop’s rules for robots, and uses the official feed wherever there is one." },
    ],
  },

  shopPage: {
    back: "Back to Butter Watch",
    note: "This shop is made up. Its page is here so the tracker has something real to read.",
    inStock: "In stock",
    out: "Out of stock",
  },

  footer: {
    text: "Butter Watch is a demo by HeadScratch. The bakery, the shops and their prices are made up.",
    link: "Want something watched?",
    href: "https://headscratch.in/#contact",
  },
};
