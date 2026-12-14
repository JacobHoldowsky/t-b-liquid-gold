import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our Story",
  description: "How Batya's Rosh Hashana hobby became T&B Liquid Gold — flavored creamed honey handcrafted in Israel.",
};

export default function AboutPage() {
  return (
    <div className="container-page pt-10 md:pt-16">
      <div className="grid items-start gap-10 md:grid-cols-[1fr_1.1fr] md:gap-16">
        <div className="relative mx-auto w-full max-w-md md:sticky md:top-28">
          <div className="photo-tile aspect-[4/5] rounded-t-[999px] rounded-b-3xl">
            <Image src="/images/tb-collection-open.jpg" alt="A T&Bee Collection gift box with six creamed honeys" fill priority sizes="(min-width: 768px) 40vw, 90vw" className="object-contain p-8" />
          </div>
        </div>
        <div className="max-w-xl">
          <p className="eyebrow">Our story</p>
          <h1 className="mt-3 text-5xl md:text-7xl">Hi, I'm Batya.</h1>
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink/80">
            <p>
              About twelve years ago I began handcrafting a unique line of flavored creamed honeys for Rosh Hashana. It
              started as a fun hobby. I loved creating something different from the classic honey that most people dip
              their apples into.
            </p>
            <p>
              This was a different honey experience — it tasted incredible, and added an extra touch to the Rosh Hashana
              table. Very quickly that hobby turned into a deep passion for sharing sweetness with people all over the
              world.
            </p>
            <p>Today we make a full collection of rich, flavored creamed honeys, all handcrafted in Israel. Every jar is made with lots of love.</p>
            <p>We look forward to sharing the goodness with you.</p>
          </div>
          <p className="mt-8 text-lg">Warmly,</p>
          <p className="font-display text-5xl italic text-burgundy">Batya</p>
          <Link href="/shop/honey-jars" className="btn btn-primary btn-lg mt-10">
            Browse our collection
          </Link>
        </div>
      </div>
    </div>
  );
}
