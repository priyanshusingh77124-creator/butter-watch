import { RealPage } from "@/components/RealPage";
import { Tracker } from "@/components/Tracker";
import { site } from "@/data/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: `${site.name} (demo)`,
  url: site.url,
  description: site.description,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  creator: { "@type": "Organization", name: "HeadScratch", url: "https://headscratch.vercel.app" },
};

export default function Home() {
  const { hero, how } = site;
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-5xl px-4 pt-5 pb-16 sm:px-8 sm:pt-8 sm:pb-20">
        <p className="font-soft text-2xl text-butter">{site.name}</p>
        <h1 className="mt-7 max-w-[14ch] font-soft text-5xl leading-[1.05] text-balance sm:text-7xl">{hero.heading}</h1>
        <p className="mt-5 max-w-[62ch] text-xl leading-normal text-pretty">{hero.text}</p>
        <p className="mt-3 max-w-[62ch] text-milk text-pretty">{hero.demo}</p>
        <Tracker />
      </div>
      <section aria-labelledby="real" className="bg-butter text-cocoa [&_:focus-visible]:outline-cocoa">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-8 sm:py-16">
          <h2 id="real" className="font-soft text-4xl leading-tight sm:text-5xl">
            {site.real.heading}
          </h2>
          <p className="mt-3 max-w-[58ch] text-lg text-pretty">{site.real.text}</p>
          <RealPage />
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-8 sm:py-20">
        <h2 className="font-soft text-4xl leading-tight sm:text-5xl">{how.heading}</h2>
        <dl className="mt-8 grid gap-x-14 gap-y-8 md:grid-cols-2">
          {how.points.map((p) => (
            <div key={p.title}>
              <dt className="text-xl font-bold text-butter">{p.title}</dt>
              <dd className="mt-1 max-w-[52ch] text-pretty">{p.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
