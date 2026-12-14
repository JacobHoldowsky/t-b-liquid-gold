import type { Metadata } from "next";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { getRegion } from "@/lib/region-server";
import { regionInfo } from "@/lib/region";
import { ContactForm } from "@/components/store/ContactForm";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with T&B Liquid Gold by WhatsApp, phone or email." };

export default async function ContactPage() {
  const info = regionInfo[await getRegion()];
  const ways = [
    { icon: MessageCircle, label: "WhatsApp", value: "Chat with us", href: info.whatsapp, external: true },
    { icon: Phone, label: "Call", value: info.phone, href: `tel:${info.phone.replace(/-/g, "")}` },
    { icon: Mail, label: "Email", value: "tandbeeliquidgold@gmail.com", href: "mailto:tandbeeliquidgold@gmail.com" },
  ];
  return (
    <div className="container-page grid gap-12 pt-10 md:grid-cols-[1fr_1.2fr] md:gap-16 md:pt-16">
      <div>
        <p className="eyebrow">Contact</p>
        <h1 className="mt-3 text-5xl md:text-7xl">We'd love to hear from you.</h1>
        <p className="mt-5 text-lg text-muted">Questions about an order, a custom gift, or anything else — the fastest way to reach us is WhatsApp.</p>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {ways.map(({ icon: Icon, label, value, href, external }) => (
            <li key={label}>
              <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group flex items-center gap-4 py-4">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-sand text-honey-deep transition group-hover:bg-burgundy group-hover:text-paper">
                  <Icon size={19} strokeWidth={1.6} />
                </span>
                <span>
                  <span className="block text-xs uppercase tracking-[0.18em] text-muted">{label}</span>
                  <span className="block break-all text-lg group-hover:text-burgundy">{value}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="mb-5 text-3xl">Send us a message</h2>
        <ContactForm />
      </div>
    </div>
  );
}
