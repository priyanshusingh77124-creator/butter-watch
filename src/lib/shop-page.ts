import { site, type Item, type Shop } from "../data/site.ts";
import { priceOn } from "./prices.ts";

const looks: Record<Shop["page"], string> = {
  data: "body{background:#fffaf2;color:#2b2016;font-family:Georgia,serif}.b{background:#c9922a;color:#1d1305}",
  tags: "body{background:#eef5fb;color:#12283b;font-family:Verdana,sans-serif}.b{background:#12466e;color:#fff}",
  words: "body{background:#fff0f2;color:#3b1019;font-family:'Trebuchet MS',sans-serif}.b{background:#9c2f47;color:#fff}",
};

/** A product page for a made-up shop. Each shop shows its price in a different way, as real shops do. */
export function shopPage(shop: Shop, item: Item, day: number): string {
  const { price, inStock } = priceOn(item, shop, day);
  const copy = site.shopPage;
  const name = `${item.name}, ${item.size}`;
  const status = inStock ? copy.inStock : copy.out;
  const availability = `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`;
  const was = Math.round(price * 1.12);

  const head = {
    data: `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name,
      offers: { "@type": "Offer", price: price.toFixed(2), priceCurrency: "INR", availability },
    })}</script>`,
    tags: `<meta property="og:title" content="${name}"><meta property="product:price:amount" content="${price}"><meta property="product:price:currency" content="INR"><meta property="product:availability" content="${inStock ? "in stock" : "out of stock"}">`,
    words: "",
  }[shop.page];
  const shown = { data: `₹${price}`, tags: `INR ${price}.00`, words: `<s class="old-price">Rs. ${was}</s> <b class="price">Rs. ${price}/-</b>` }[shop.page];

  return `<!DOCTYPE html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${name} | ${shop.name}</title>${head}
<style>body{margin:0;line-height:1.5}.b{padding:1rem 1.5rem;font-size:1.25rem;font-weight:700}main{padding:1.5rem;max-width:34rem}h1{font-size:2rem;line-height:1.15;margin:.5rem 0}.p{font-size:1.75rem;margin:.75rem 0}s{font-size:1.1rem}a{color:inherit;display:inline-block;padding:.6rem 0}${looks[shop.page]}</style></head>
<body><header class="b">${shop.name}</header><main><h1>${name}</h1><p class="p">${shown}</p><p>${status}</p><p>${copy.note}</p><a href="/">${copy.back}</a></main></body></html>`;
}
