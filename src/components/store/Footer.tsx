import Image from "next/image";
import Link from "next/link";
import { regionInfo, type Region } from "@/lib/region";

export function Footer({ region, links }: { region: Region; links: { href: string; label: string }[] }) {
  const info = regionInfo[region];
  return (
    <footer className="mt-24 bg-burgundy-deep text-paper/85">
      <div className="container-page grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Image src="/images/logo.png" alt="T&B Liquid Gold" width={84} height={84} className="h-20 w-20 rounded-full ring-1 ring-paper/20" />
          <p className="mt-5 max-w-xs font-display text-2xl leading-snug text-paper">
            A collection of flavored creamed honey, handcrafted in Israel.
          </p>
        </div>
        <div>
          <h2 className="eyebrow !text-honey-soft">Shop</h2>
          <ul className="mt-4 space-y-2.5 text-[15px]">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-paper hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="eyebrow !text-honey-soft">Get in touch</h2>
          <ul className="mt-4 space-y-2.5 text-[15px]">
            <li>
              <a href={info.whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-paper hover:underline">
                WhatsApp us
              </a>
            </li>
            <li>
              <a href={`tel:${info.phone.replace(/-/g, "")}`} className="hover:text-paper hover:underline">
                {info.phone}
              </a>
            </li>
            <li>
              <a href="mailto:tandbeeliquidgold@gmail.com" className="hover:text-paper hover:underline">
                tandbeeliquidgold@gmail.com
              </a>
            </li>
            <li>
              <Link href="/contact" className="hover:text-paper hover:underline">
                Send a message
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow !text-honey-soft">Kashrut</h2>
          <div className="mt-4 flex items-start gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-paper p-1.5">
              <Image src="/images/hechsher.png" alt="Vaad Hakashrus Rabbi Shmuel Weiner" width={60} height={60} />
            </span>
            <p className="text-sm leading-relaxed">
              Our honey jars are under the strict supervision of Rabbi Shmuel Weiner, Vaad Hakashrus. Other items in gift
              packages carry their own hashgachos, listed with each gift.
            </p>
          </div>
        </div>
      </div>
      <div className="border-t border-paper/15">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-[13px] text-paper/60 sm:flex-row">
          <p>© {new Date().getFullYear()} T&amp;B Liquid Gold. All rights reserved.</p>
          <p>
            Website by{" "}
            <a href="https://uxilitypro.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-paper">
              UXilityPRO
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
