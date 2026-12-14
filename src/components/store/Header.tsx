"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import clsx from "clsx";
import { regionInfo, type Region } from "@/lib/region";
import { setRegionAction } from "@/lib/store-actions";
import { useStore } from "./StoreProvider";

type NavLink = { href: string; label: string };

export function Header({ links, announcement }: { links: NavLink[]; announcement: string | null }) {
  const { region, count, openDrawer, ready } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function switchRegion(next: Region) {
    if (next === region || pending) return;
    startTransition(async () => {
      await setRegionAction(next);
      router.refresh();
    });
  }

  const regionSwitch = (
    <div
      role="group"
      aria-label="Choose where we deliver"
      className={clsx("inline-flex rounded-full border border-line bg-paper p-0.5 text-[13px]", pending && "opacity-60")}
    >
      {(["IL", "US"] as Region[]).map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => switchRegion(r)}
          aria-pressed={region === r}
          className={clsx(
            "rounded-full px-3 py-1.5 font-medium transition",
            region === r ? "bg-burgundy text-paper" : "text-muted hover:text-ink",
          )}
        >
          {regionInfo[r].short} <span className="opacity-70">{regionInfo[r].symbol}</span>
        </button>
      ))}
    </div>
  );

  return (
    <>
      {announcement ? (
        <div className="bg-burgundy px-4 py-2 text-center text-[13px] tracking-wide text-paper">{announcement}</div>
      ) : null}
      <header
        className={clsx(
          "sticky top-0 z-40 border-b transition-colors duration-300",
          scrolled || menuOpen ? "border-line bg-cream/95 backdrop-blur" : "border-transparent bg-cream",
        )}
      >
        <div className="container-page flex h-[4.5rem] items-center gap-4">
          <button
            type="button"
            className="-ml-2 grid h-11 w-11 place-items-center rounded-full hover:bg-sand lg:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <Link href="/" className="flex items-center gap-3" aria-label="T&B Liquid Gold — home">
            <Image src="/images/logo.png" alt="" width={48} height={48} priority className="h-11 w-11 rounded-full lg:h-12 lg:w-12" />
            <span className="hidden font-display text-[1.45rem] leading-none tracking-wide sm:block">
              T&amp;B <span className="italic text-burgundy">Liquid Gold</span>
            </span>
          </Link>

          <nav aria-label="Main" className="ml-6 hidden items-center gap-7 lg:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={clsx(
                  "text-[15px] transition hover:text-burgundy",
                  pathname === l.href ? "text-burgundy" : "text-ink",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:block">{regionSwitch}</div>
            <button
              type="button"
              onClick={openDrawer}
              className="relative grid h-11 w-11 place-items-center rounded-full hover:bg-sand"
              aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
            >
              <ShoppingBag size={21} strokeWidth={1.6} />
              {ready && count > 0 ? (
                <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-burgundy px-1 text-[11px] font-medium text-paper">
                  {count}
                </span>
              ) : null}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div className="animate-fade border-t border-line bg-cream lg:hidden">
            <nav aria-label="Mobile" className="container-page flex flex-col py-3">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="border-b border-line/70 py-3.5 font-display text-2xl last:border-0">
                  {l.label}
                </Link>
              ))}
              <div className="flex items-center justify-between py-4">
                <span className="text-sm text-muted">Delivering to</span>
                {regionSwitch}
              </div>
            </nav>
          </div>
        ) : (
          <div className="flex items-center justify-between border-t border-line/60 px-5 py-2 sm:hidden">
            <span className="text-[13px] text-muted">Delivering to</span>
            {regionSwitch}
          </div>
        )}
      </header>
    </>
  );
}
