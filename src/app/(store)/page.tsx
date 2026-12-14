import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HeartHandshake, Leaf, Star, Truck } from "lucide-react";
import { getRegion } from "@/lib/region-server";
import { getCategoryWithProducts, getFeaturedProducts, getVisibleCategories } from "@/lib/queries";
import { formatMoney, regionInfo } from "@/lib/region";
import { flavorOf } from "@/lib/flavor-style";
import { Reveal } from "@/components/store/Reveal";
import { Seal } from "@/components/store/Seal";
import { ProductCard } from "@/components/store/ProductCard";
import { Photo } from "@/components/store/Photo";
import { Faq } from "@/components/store/Faq";

const marquee = [
  "All natural ingredients",
  "Handcrafted in Israel",
  "Dairy-free · Gluten-free · Nut-free",
  "Kosher — Vaad Hakashrus Rabbi Shmuel Weiner",
  "Delivering across Israel & the USA",
];

const testimonials = [
  { quote: "The most amazing honey I've ever tasted. Also they have the best customer service.", name: "Tamar Gold" },
  { quote: "This was a perfect way to gift our company employees. They all loved it.", name: "Natan Ben Chaim" },
  {
    quote: "We tasted this by our friends and decided that we needed to buy it for ourselves for Rosh Hashana. It was incredible!",
    name: "Temima Hershkowitz",
  },
];

export default async function HomePage() {
  const region = await getRegion();
  const [categories, jars, featured] = await Promise.all([
    getVisibleCategories(region),
    getCategoryWithProducts("honey-jars", region),
    getFeaturedProducts(region, 12),
  ]);
  const palette = (jars?.products ?? []).flatMap((p) => {
    const flavor = flavorOf(p.name);
    return flavor && p.size.startsWith("4") ? [{ ...flavor, slug: p.slug, available: p.available }] : [];
  });
  const paletteFallback = (jars?.products ?? []).flatMap((p) => {
    const flavor = flavorOf(p.name);
    return flavor ? [{ ...flavor, slug: p.slug, available: p.available }] : [];
  });
  const swatches = (palette.length >= 4 ? palette : paletteFallback).filter((f, i, all) => all.findIndex((x) => x.name === f.name) === i);
  const spotlight = featured.find((p) => p.categorySlug !== "honey-jars" && p.available) ?? null;
  const showcase = (jars?.products ?? []).filter((p) => p.available).slice(0, 4);
  const tiles = categories.slice(0, 3);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container-page grid items-end gap-6 pt-10 md:grid-cols-[1.05fr_1fr] md:gap-4 md:pt-16 lg:pt-20">
          <div className="animate-rise pb-4 md:pb-20 lg:pb-28">
            <p className="eyebrow">Flavored creamed honey · Handcrafted in Israel</p>
            <h1 className="mt-5 text-[3.1rem] sm:text-7xl lg:text-[5.4rem]">
              Honey, but <em className="text-burgundy">nothing</em> like you know it.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
              Silky creamed honeys in flavors like chocolate, cinnamon and sea salt — made by hand in small batches. A
              sweeter table, and the gift everyone asks about.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop/honey-jars" className="btn btn-primary btn-lg">
                Shop the honeys <ArrowRight size={18} />
              </Link>
              <Link href="/shop/gift-packages" className="btn btn-outline btn-lg">
                Browse gifts
              </Link>
            </div>
          </div>
          <div className="relative -mr-5 md:-mr-8 lg:-mr-[max(2rem,calc((100vw-76rem)/2+2rem))]">
            <div className="relative aspect-[1275/990] w-full">
              <Image
                src="/images/hero.jpg"
                alt="A stack of T&B Liquid Gold creamed honey jars — bourbon, cinnamon, vanilla, sea salt, chocolate and pumpkin — on a wood slice"
                fill
                priority
                sizes="(min-width: 768px) 52vw, 100vw"
                className="object-cover object-left-bottom mix-blend-multiply"
              />
            </div>
          </div>
        </div>
        <div className="overflow-hidden bg-burgundy py-3.5 text-paper">
          <div className="flex w-max animate-[marquee_38s_linear_infinite] gap-10 whitespace-nowrap text-[13px] uppercase tracking-[0.22em]">
            {[...marquee, ...marquee, ...marquee].map((t, i) => (
              <span key={i} className="flex items-center gap-10">
                {t} <span className="text-honey-soft">✦</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* The honeys */}
      {showcase.length ? (
        <section className="container-page pt-20 md:pt-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">The collection</p>
              <h2 className="mt-3 text-4xl md:text-6xl">Pick your flavor</h2>
            </div>
            <Link href="/shop/honey-jars" className="group inline-flex items-center gap-2 border-b border-ink pb-1 text-[15px] hover:border-burgundy hover:text-burgundy">
              See all {jars?.products.length} flavors <ArrowRight size={16} className="transition group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
            {showcase.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Flavor library */}
      {swatches.length ? (
        <section className="mt-20 bg-ink text-paper md:mt-28">
          <div className="container-page py-16 md:py-24">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="eyebrow !text-honey-soft">The flavor library</p>
              <h2 className="mt-3 text-4xl md:text-6xl">
                {swatches.length} flavors. <em className="text-honey-soft">One obsession.</em>
              </h2>
              <p className="mt-4 text-paper/70">Creamed slowly until it spreads like butter — then blended by hand with real ingredients.</p>
            </Reveal>
            <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-4 lg:grid-cols-8 lg:gap-x-2">
              {swatches.map((f, i) => (
                <li key={f.name}>
                  <Reveal delay={i * 60}>
                    <Link href={`/product/${f.slug}`} className="group flex flex-col items-center text-center">
                      <span
                        className="relative h-20 w-20 rounded-full shadow-[inset_0_-10px_18px_rgb(0_0_0/0.28),inset_0_8px_14px_rgb(255_255_255/0.28)] ring-1 ring-paper/15 transition duration-500 group-hover:-translate-y-1.5 group-hover:scale-105 md:h-24 md:w-24"
                        style={{ backgroundColor: f.color }}
                      >
                        <span className="absolute left-[22%] top-[16%] h-[22%] w-[34%] rotate-[-24deg] rounded-full bg-white/25 blur-[3px]" />
                      </span>
                      <span className="mt-4 font-display text-2xl leading-none">{f.name}</span>
                      <span className="mt-1.5 max-w-[11rem] text-[13px] leading-snug text-paper/60">{f.available ? f.note : "Back soon"}</span>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Gift spotlight */}
      {spotlight ? (
        <section className="container-page pt-20 md:pt-28">
          <Reveal>
            <div className="grid overflow-hidden rounded-[2rem] bg-paper shadow-soft md:grid-cols-2">
              <Link href={`/product/${spotlight.slug}`} className="group block">
                <Photo
                  src={spotlight.imageUrl}
                  alt={spotlight.name}
                  fit={spotlight.imageFit}
                  zoom
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="aspect-square h-full md:aspect-auto md:min-h-[30rem]"
                />
              </Link>
              <div className="flex flex-col justify-center p-8 md:p-14">
                <p className="eyebrow">The gift everyone asks about</p>
                <h2 className="mt-3 text-4xl md:text-5xl">{spotlight.name}</h2>
                {spotlight.description ? <p className="mt-4 line-clamp-4 text-lg leading-relaxed text-ink/75">{spotlight.description}</p> : null}
                <p className="mt-5 font-display text-3xl text-burgundy">{formatMoney(spotlight.price, region)}</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href={`/product/${spotlight.slug}`} className="btn btn-primary btn-lg">
                    Send this gift <ArrowRight size={18} />
                  </Link>
                  <Link href={`/shop/${spotlight.categorySlug}`} className="btn btn-ghost btn-lg">
                    All gift packages
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      ) : null}

      {/* Collections */}
      <section className="container-page pt-20 md:pt-28">
        <p className="eyebrow">Shop by occasion</p>
        <h2 className="mt-3 text-4xl md:text-6xl">For your table, or theirs</h2>
        <div className={`mt-10 grid gap-5 ${tiles.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {tiles.map((c, i) => (
            <Reveal key={c.id} delay={i * 90}>
            <Link href={`/shop/${c.slug}`} className="group block">
              <Photo
                src={c.imageUrl}
                alt=""
                fit={c.slug === "honey-jars" ? "cover" : "contain"}
                zoom
                sizes="(min-width: 768px) 33vw, 100vw"
                className="aspect-[4/5] rounded-3xl"
              />
              <div className="mt-5 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-3xl">{c.name}</h3>
                  <p className="mt-1 text-muted">{c.tagline}</p>
                </div>
                <span className="mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line transition group-hover:border-burgundy group-hover:bg-burgundy group-hover:text-paper">
                  <ArrowRight size={18} />
                </span>
              </div>
            </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Story */}
      <section className="mt-20 bg-sand md:mt-28">
        <div className="container-page grid items-center gap-10 py-16 md:grid-cols-2 md:gap-16 md:py-24">
          <div className="relative mx-auto w-full max-w-md">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-3xl bg-paper">
              <Image src="/images/jars-pedestals.jpg" alt="T&B Liquid Gold honey jars" fill sizes="(min-width: 768px) 40vw, 90vw" className="object-cover" />
            </div>
            <Seal className="absolute -bottom-10 -right-3 h-32 w-32 drop-shadow-xl md:-right-12 md:h-40 md:w-40" />
          </div>
          <div>
            <p className="eyebrow">Our story</p>
            <h2 className="mt-3 text-4xl md:text-5xl">It started as a Rosh Hashana hobby.</h2>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-ink/80">
              <p>
                “About twelve years ago I began handcrafting a line of flavored creamed honeys for Rosh Hashana. I loved
                creating something different from the classic honey most people dip their apples into.
              </p>
              <p>Very quickly that hobby turned into a deep passion for sharing sweetness with people all over the world. Every jar is made with lots of love.”</p>
            </div>
            <p className="mt-6 font-display text-3xl italic text-burgundy">— Batya</p>
            <Link href="/about" className="btn btn-outline mt-8">
              Read our story
            </Link>
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="container-page pt-20 md:pt-28">
        <div className="grid gap-10 md:grid-cols-3">
          {[
            { icon: Leaf, title: "Natural ingredients", text: "Our honey is made from 100% natural ingredients — dairy-free, gluten-free and nut-free." },
            { icon: HeartHandshake, title: "Made by hand", text: "Each jar is handcrafted in small batches, with lots of love, in the land of Israel." },
            {
              icon: Truck,
              title: region === "US" ? "Shipped across the USA" : "Delivered across Israel",
              text:
                region === "US"
                  ? "Imported from Israel and shipped to your door anywhere in the United States."
                  : "From Jerusalem to the Gush to Tel Aviv — or pick up in Ramat Eshkol.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="border-t border-line pt-6">
              <Icon size={26} strokeWidth={1.4} className="text-honey-deep" />
              <h3 className="mt-4 text-2xl">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="container-page pt-20 md:pt-28">
        <p className="eyebrow text-center">Kind words</p>
        <h2 className="mt-3 text-center text-4xl md:text-6xl">Loved at every table</h2>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 90} className="h-full">
              <figure className="card flex h-full flex-col justify-between p-8">
                <div>
                  <p className="flex gap-0.5 text-honey" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }, (_, s) => (
                      <Star key={s} size={15} fill="currentColor" strokeWidth={0} />
                    ))}
                  </p>
                  <blockquote className="mt-4 font-display text-2xl leading-snug">“{t.quote}”</blockquote>
                </div>
                <figcaption className="mt-6 text-sm uppercase tracking-[0.18em] text-muted">{t.name}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page grid gap-10 pt-20 md:grid-cols-[1fr_1.5fr] md:pt-28">
        <div>
          <p className="eyebrow">Good to know</p>
          <h2 className="mt-3 text-4xl md:text-5xl">Questions, answered</h2>
          <p className="mt-4 text-muted">
            Anything else?{" "}
            <a href={regionInfo[region].whatsapp} target="_blank" rel="noopener noreferrer" className="text-burgundy underline underline-offset-4">
              Message us on WhatsApp
            </a>
            .
          </p>
        </div>
        <Faq region={region} />
      </section>

      {/* CTA */}
      <section className="container-page pt-20 md:pt-28">
        <div className="relative overflow-hidden rounded-[2rem] bg-burgundy px-6 py-16 text-center text-paper md:py-24">
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_center,#fff_1.5px,transparent_1.5px)] [background-size:22px_22px]" />
          <h2 className="relative mx-auto max-w-2xl text-4xl md:text-6xl">Ready to taste the best honey on earth?</h2>
          <Link href="/shop/honey-jars" className="btn btn-gold btn-lg relative mt-8">
            Shop now <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
