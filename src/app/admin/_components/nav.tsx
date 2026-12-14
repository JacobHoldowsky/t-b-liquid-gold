"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ExternalLink, Home, LayoutGrid, LogOut, Mail, Menu, Package, Settings, ShoppingBag, Tag, Truck, Boxes, X,
} from "lucide-react";

type Counts = { newOrders: number; unread: number };

const items = [
  { href: "/admin", label: "Home", icon: Home },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, count: "newOrders" as const },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/stock", label: "Stock", icon: Boxes },
  { href: "/admin/delivery", label: "Delivery", icon: Truck },
  { href: "/admin/promos", label: "Promo codes", icon: Tag },
  { href: "/admin/collections", label: "Collections", icon: LayoutGrid },
  { href: "/admin/messages", label: "Messages", icon: Mail, count: "unread" as const },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/");
}

function CountPill({ n, active }: { n: number; active?: boolean }) {
  if (!n) return null;
  return (
    <span
      className={`ml-auto min-w-6 rounded-full px-1.5 text-center text-xs font-semibold leading-6 ${
        active ? "bg-paper text-burgundy" : "bg-burgundy text-paper"
      }`}
    >
      {n}
    </span>
  );
}

function NavList({ counts, onNavigate }: { counts: Counts; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {items.map(({ href, label, icon: Icon, count }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium transition-colors ${
              active ? "bg-burgundy text-paper" : "text-ink hover:bg-sand"
            }`}
          >
            <Icon className="size-[1.15rem] shrink-0" strokeWidth={1.75} />
            {label}
            {count && <CountPill n={counts[count]} active={active} />}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo.png" alt="" className="size-10" />
      <span className="leading-tight">
        <span className="font-display block text-xl">T&amp;B Liquid Gold</span>
        <span className="block text-[0.7rem] uppercase tracking-[0.2em] text-muted">Shop admin</span>
      </span>
    </Link>
  );
}

function Foot({ name, logout }: { name: string; logout: () => Promise<void> }) {
  return (
    <div className="space-y-1 border-t border-line pt-3">
      <a href="/" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] text-muted hover:bg-sand hover:text-ink">
        <ExternalLink className="size-[1.15rem]" strokeWidth={1.75} /> View shop
      </a>
      <form action={logout}>
        <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[0.95rem] text-muted hover:bg-sand hover:text-ink">
          <LogOut className="size-[1.15rem]" strokeWidth={1.75} />
          <span className="truncate">Sign out{name ? ` (${name})` : ""}</span>
        </button>
      </form>
    </div>
  );
}

export function AdminNav({ counts, name, logout }: { counts: Counts; name: string; logout: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const tabs = [items[0], items[1], items[3], items[2]];

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-paper px-4 py-6 lg:flex">
        <div className="mb-7 px-1"><Brand /></div>
        <div className="flex-1 overflow-y-auto"><NavList counts={counts} /></div>
        <Foot name={name} logout={logout} />
      </aside>

      {/* Mobile top bar */}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/95 px-4 backdrop-blur lg:hidden">
        <Brand />
        <button type="button" aria-label="Open menu" onClick={() => setOpen(true)} className="-mr-2 flex size-11 items-center justify-center rounded-full hover:bg-sand">
          <Menu className="size-6" strokeWidth={1.75} />
        </button>
      </header>

      {/* Mobile bottom tabs: the four things used every day */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {tabs.map(({ href, label, icon: Icon, count }) => {
          const active = isActive(pathname, href);
          const n = count ? counts[count] : 0;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-medium ${active ? "text-burgundy" : "text-muted"}`}>
              <span className="relative">
                <Icon className="size-6" strokeWidth={active ? 2 : 1.6} />
                {n > 0 && <span className="absolute -right-2.5 -top-1.5 min-w-[1.1rem] rounded-full bg-burgundy px-1 text-center text-[0.65rem] font-semibold leading-[1.1rem] text-paper">{n}</span>}
              </span>
              {label}
            </Link>
          );
        })}
        <button type="button" onClick={() => setOpen(true)} className="relative flex h-16 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-medium text-muted">
          <span className="relative">
            <Menu className="size-6" strokeWidth={1.6} />
            {counts.unread > 0 && <span className="absolute -right-1 -top-0.5 size-2.5 rounded-full bg-burgundy" />}
          </span>
          More
        </button>
      </nav>

      {/* Mobile slide-over menu */}
      {open && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 animate-fade bg-ink/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[19rem] max-w-[88vw] animate-drawer flex-col bg-paper px-4 py-4 shadow-lift">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display px-2 text-2xl">Menu</span>
              <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="flex size-11 items-center justify-center rounded-full hover:bg-sand">
                <X className="size-6" strokeWidth={1.75} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto"><NavList counts={counts} onNavigate={() => setOpen(false)} /></div>
            <Foot name={name} logout={logout} />
          </div>
        </div>
      )}
    </>
  );
}
