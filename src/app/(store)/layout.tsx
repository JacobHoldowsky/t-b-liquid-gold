import { Analytics } from "@vercel/analytics/next";
import { getRegion } from "@/lib/region-server";
import { getVisibleCategories } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { StoreProvider } from "@/components/store/StoreProvider";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { CartDrawer } from "@/components/store/CartDrawer";
import { WhatsAppButton } from "@/components/store/WhatsAppButton";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const region = await getRegion();
  const [categories, settings] = await Promise.all([getVisibleCategories(region), getSettings()]);
  const shopLinks = categories.map((c) => ({ href: `/shop/${c.slug}`, label: c.name.replace(" Collection", "s") }));
  const links = [
    ...shopLinks,
    ...(region === "IL" ? [{ href: "/wholesale", label: "Wholesale" }] : []),
    { href: "/about", label: "Our Story" },
    { href: "/contact", label: "Contact" },
  ];
  return (
    <StoreProvider region={region}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-paper focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Header links={links} announcement={settings.announcementEnabled && settings.announcement ? settings.announcement : null} />
      <main id="main">{children}</main>
      <Footer region={region} links={links} />
      <CartDrawer />
      <WhatsAppButton region={region} />
      <Analytics />
    </StoreProvider>
  );
}
