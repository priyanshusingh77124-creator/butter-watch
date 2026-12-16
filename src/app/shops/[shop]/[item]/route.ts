import { site } from "@/data/site";
import { todayInIndia } from "@/lib/prices";
import { shopPage } from "@/lib/shop-page";

/** Pages of the made-up shops, for the tracker to read */
export async function GET(_request: Request, { params }: RouteContext<"/shops/[shop]/[item]">) {
  const { shop: shopId, item: itemId } = await params;
  const shop = site.shops.find((s) => s.id === shopId);
  const item = site.items.find((i) => i.id === itemId);
  if (!shop || !item) return new Response("Not found", { status: 404 });
  return new Response(shopPage(shop, item, todayInIndia()), {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}
