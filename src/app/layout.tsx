import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

export const metadata: Metadata = {
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  title: { default: "T&B Liquid Gold — Flavored Creamed Honey, Handcrafted in Israel", template: "%s · T&B Liquid Gold" },
  description:
    "A collection of flavored creamed honeys handcrafted in Israel. Honey jars, gift boards and boxes delivered across Israel and the USA. Kosher under Rabbi Shmuel Weiner.",
  openGraph: { siteName: "T&B Liquid Gold", type: "website", images: ["/images/honey-stack.jpg"] },
};
export const viewport: Viewport = { themeColor: "#7c2234", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable}`}>
      <body>{children}</body>
    </html>
  );
}
