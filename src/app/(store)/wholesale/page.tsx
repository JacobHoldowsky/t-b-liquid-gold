import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { getRegion } from "@/lib/region-server";
import { regionInfo } from "@/lib/region";
import { Photo } from "@/components/store/Photo";
import { ContactForm } from "@/components/store/ContactForm";

export const metadata: Metadata = { title: "Wholesale", description: "Wholesale orders of T&B Liquid Gold creamed honey — 2oz and 4oz jars, from 50 jars." };

export default async function WholesalePage() {
  const info = regionInfo[await getRegion()];
  return (
    <div className="container-page pt-10 md:pt-16">
      <header className="max-w-2xl">
        <p className="eyebrow">For shops, events &amp; simchas</p>
        <h1 className="mt-3 text-5xl md:text-7xl">Wholesale</h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">
          We offer wholesale orders of our creamed honeys. Minimum orders for 4oz jars and 2oz jars start at 50 jars. Tell
          us what you have in mind and we'll put together a quote.
        </p>
        <a href={info.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg mt-7">
          <MessageCircle size={18} /> Ask on WhatsApp
        </a>
      </header>
      <div className="mt-12 grid gap-5 md:grid-cols-2">
        {[
          { src: "/images/mini-jar-pyramid.jpg", title: "T&Bee 2oz jars", text: "Mini jars — perfect for favors, place settings and gift bags.", fit: "contain" },
          { src: "/images/hero.jpg", title: "T&Bee 4oz jars", text: "Our signature jar, in every flavor.", fit: "cover" },
        ].map((item) => (
          <div key={item.title}>
            <Photo src={item.src} alt={item.title} fit={item.fit} sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[4/3] rounded-3xl" />
            <h2 className="mt-5 text-3xl">{item.title}</h2>
            <p className="mt-1 text-muted">{item.text}</p>
          </div>
        ))}
      </div>
      <section className="mx-auto mt-20 max-w-2xl">
        <h2 className="mb-5 text-center text-4xl">Request a quote</h2>
        <ContactForm topic="wholesale" placeholder="Which jars, roughly how many, and when do you need them?" />
      </section>
    </div>
  );
}
