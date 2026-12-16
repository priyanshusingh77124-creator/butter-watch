import assert from "node:assert/strict";
import { test } from "node:test";
import { site } from "../src/data/site.ts";
import { isPublicAddress, parseAddress } from "../src/lib/address.ts";
import { best, mondayMessage, priceOn, quotes, todayInIndia } from "../src/lib/prices.ts";
import { keepsOff, readPrice, toNumber } from "../src/lib/read.ts";
import { shopPage } from "../src/lib/shop-page.ts";

const day = 20_800;

test("reads the right price off every shop's page, whichever way it's shown", () => {
  for (const shop of site.shops)
    for (const item of site.items)
      for (let d = day; d < day + 40; d++) {
        const found = readPrice(shopPage(shop, item, d));
        const real = priceOn(item, shop, d);
        assert.equal(found?.price, real.price, `${shop.id} ${item.id}`);
        assert.equal(found?.currency, "INR");
        assert.equal(found?.how, shop.page);
        assert.equal(found?.inStock ?? true, real.inStock);
        assert.match(found?.name ?? "", new RegExp(item.name));
      }
});

test("understands numbers written in different countries", () => {
  for (const [t, n] of Object.entries({ "1,20,000.50": 120000.5, "1.234,56": 1234.56, "1,234.56": 1234.56, "268": 268, "1.299": 1299, "19,99": 19.99, "12.5": 12.5, "Rs. 99/-": 99 })) assert.equal(toNumber(t.replace(/^Rs\./, "")), n, t);
  for (const t of ["", "free", "0"]) assert.equal(toNumber(t), undefined);
});

test("handles the ways real shops publish prices", () => {
  const wrap = (v: unknown) => `<h1>X</h1><script type="application/ld+json">${JSON.stringify(v)}</script>`;
  assert.equal(readPrice(wrap({ "@graph": [{ "@type": "WebPage" }, { "@type": ["Product"], name: "A", offers: { "@type": "AggregateOffer", lowPrice: "12.50", priceCurrency: "GBP" } }] }))?.price, 12.5);
  assert.equal(readPrice(wrap({ "@type": "ProductGroup", name: "A", hasVariant: [{ "@type": "Product", offers: [{ price: 30 }] }] }))?.price, 30);
  assert.equal(readPrice(wrap({ "@type": "Product", offers: { priceSpecification: { price: 9, priceCurrency: "EUR" } } }))?.currency, "EUR");
  const micro = readPrice('<div itemscope><h1 itemprop="name">Knife</h1><span itemprop="price" content="45.00">£45</span><meta itemprop="priceCurrency" content="GBP"><link itemprop="availability" href="https://schema.org/OutOfStock"></div>');
  assert.deepEqual(micro, { name: "Knife", price: 45, currency: "GBP", inStock: false, how: "tags" });
});

test("skips crossed-out prices, delivery offers and broken data", () => {
  assert.equal(readPrice('<p>Free delivery over £50</p><h1>Pan</h1><span class="was-price">£40</span><span class="product-price">£25.99</span>')?.price, 25.99);
  assert.equal(readPrice('<script type="application/ld+json">{oops</script><h1>Pan</h1><p><del>$99</del> $79</p>')?.price, 79);
  assert.equal(readPrice("<h1>About us</h1><p>We opened in 1998.</p>"), undefined);
  assert.equal(readPrice(""), undefined);
  assert.equal(readPrice('<script>var price="£5"</script><h1>Hello</h1>'), undefined);
});

test("keeps off pages a shop asks robots to leave alone", () => {
  const robots = "User-agent: *\nDisallow: /cart\nDisallow: /*?sort=\nAllow: /cart/help\n\nUser-agent: BadBot\nDisallow: /";
  assert.equal(keepsOff(robots, "/cart/1"), true);
  assert.equal(keepsOff(robots, "/cart/help"), false);
  assert.equal(keepsOff(robots, "/shoes?sort=price"), true);
  assert.equal(keepsOff(robots, "/products/pan"), false);
  assert.equal(keepsOff("User-agent: a\nUser-agent: *\nDisallow: /x$", "/x"), true);
  assert.equal(keepsOff("User-agent: *\nDisallow: /x$", "/xy"), false);
  assert.equal(keepsOff("User-agent: *\nDisallow:", "/x"), false);
  assert.equal(keepsOff("", "/x"), false);
});

test("won't open anything on a private network", () => {
  for (const bad of ["http://localhost", "127.0.0.1", "http://169.254.169.254/latest", "file:///etc/passwd", "http://a:b@c.com", "x.internal"]) assert.equal(parseAddress(bad), null, bad);
  for (const bad of ["10.0.0.1", "192.168.1.1", "::1", "::ffff:10.0.0.1", "169.254.169.254"]) assert.equal(isPublicAddress(bad), false, bad);
  assert.equal(parseAddress("example.com/a")?.href, "https://example.com/a");
});

test("prices are steady within a day and stay believable", () => {
  for (const item of site.items)
    for (const shop of site.shops)
      for (let d = day; d < day + 200; d++) {
        const { price } = priceOn(item, shop, d);
        assert.deepEqual(priceOn(item, shop, d).price, price);
        assert.ok(price > item.usual * 0.75 && price < item.usual * 1.25, `${item.id} ${price}`);
      }
});

test("best price skips shops that are out of stock", () => {
  const [a, b, c] = quotes(site.items[0], day);
  assert.equal(best([{ ...a, price: 1, inStock: false }, { ...b, price: 5, inStock: true }, { ...c, price: 9, inStock: true }]).price, 5);
});

test("the message fills every blank and follows India's day", () => {
  const text = mondayMessage(day, { butter: 9999 });
  assert.doesNotMatch(text, /\{|undefined|NaN/);
  assert.match(text, /Butter: ₹\d+ at .+buy now/);
  assert.equal(todayInIndia(new Date("2026-12-16T19:00:00Z")) - todayInIndia(new Date("2026-12-16T18:00:00Z")), 1);
});
