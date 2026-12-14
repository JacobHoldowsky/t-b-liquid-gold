/**
 * Fills an empty database with the catalog exactly as it was on the old site
 * (prices and wording taken from the old code). Safe to run again: existing
 * products, delivery options and settings are left untouched.
 *
 *   npm run db:seed            catalog only
 *   npm run db:seed -- --demo  also adds practice orders + a demo admin login
 */
import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "../src/db/schema";

const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
const db = drizzle(sql, { schema: s });
const demo = process.argv.includes("--demo");

const ILS = (n: number) => Math.round(n * 100);
const USD = (n: number) => Math.round(n * 100);
/** The old site priced Israel at dollars × 3.5, rounded up. */
const fromUsd = (usd: number) => ILS(Math.ceil(usd * 3.5));

const WEINER = "Honey: Vaad Hakashrus Rabbi Shmuel Weiner.";
const BOARD = "This gift may be displayed on a board.";
const BADATZ_CHOC = "Hashgacha of chocolate: Badatz Eida Hachareidis Yerushalayim.";

type P = Partial<typeof s.products.$inferInsert> & { slug: string; name: string };

const honeyJars: P[] = [
  ["chocolate", "Chocolate", 45, 15],
  ["cinnamon", "Cinnamon", 45, 15],
  ["pumpkin", "Pumpkin", 45, 15],
  ["sea-salt", "Sea Salt", 45, 15],
  ["vanilla", "Vanilla", 45, 15],
  ["bourbon", "Bourbon", 54, 16],
  ["strawberry", "Strawberry", 54, 16],
  ["blueberry", "Blueberry", 54, 16],
].map(([slug, flavor, il, us], i) => ({
  slug: `${slug}-creamed-honey`,
  legacyId: `${String(slug).replace(/-(.)/g, (_, c) => c.toUpperCase())}CreamedHoney`,
  name: `${flavor} Creamed Honey`,
  description: `Smooth, spreadable creamed honey with ${String(flavor).toLowerCase()} — handcrafted in small batches in Israel.`,
  notes: "Dairy-free, gluten-free and nut-free. Store at room temperature for up to a year.",
  size: "120 ml / 4 oz jar",
  imageUrl: `/images/${slug}.jpg`,
  imageFit: "cover",
  priceIL: ILS(il as number),
  priceUS: USD(us as number),
  activeIL: true,
  activeUS: true,
  soldOutUS: slug === "blueberry",
  featured: i < 4,
  sortOrder: i * 10,
}));

const gift = (
  slug: string,
  legacyId: string,
  name: string,
  description: string,
  o: Partial<P> & { usd?: number; ilFromUsd?: number; slots?: number; board?: boolean; warn?: string },
): P => ({
  slug,
  legacyId,
  name,
  description,
  notes: [o.warn, o.board ? BOARD : ""].filter(Boolean).join(" "),
  imageUrl: `/images/${o.imageUrl ?? slug}.jpg`,
  priceIL: o.ilFromUsd != null ? fromUsd(o.ilFromUsd) : null,
  priceUS: o.usd != null ? USD(o.usd) : null,
  activeIL: o.ilFromUsd != null,
  activeUS: o.usd != null,
  flavorSlots: o.slots ?? 0,
  allFlavors: o.allFlavors ?? false,
  featured: o.featured ?? false,
});

const giftPackages: P[] = [
  gift("for-him", "forHim", "For Him", "2 flavored creamed honeys, Moscato, wooden honey dipper.", { ilFromUsd: 55, slots: 2, board: true }),
  gift("for-her", "forHer", "For Her", "2 flavored creamed honeys, Rosato, wooden honey dipper.", { ilFromUsd: 55, slots: 2, board: true }),
  gift("board-of-four", "boardOfFour", "Board of Four", "4 flavored creamed honeys on a serving board.", {
    ilFromUsd: 70, usd: 70, slots: 4, warn: "Board may vary based on availability.", featured: true,
  }),
  gift("chocolate-delight", "chocolateDelight", "Chocolate Delight", "2 flavored creamed honeys, 4 dairy Belgian chocolates, wooden honey dipper.", {
    ilFromUsd: 65, slots: 2, board: true,
  }),
  gift("chocolate-delight-us", "chocolateDelight", "Chocolate Delight", "2 flavored creamed honeys, 5 dairy Belgian chocolates, wooden honey dipper, wooden serving board.", {
    usd: 65, slots: 2, warn: BADATZ_CHOC,
  }),
  gift("waterdale-collection", "waterdaleCollection", "Waterdale Collection", "2 flavored creamed honeys, Lucite Simanim board with stand, honey stick, wooden serving board.", {
    usd: 70, slots: 2,
  }),
  gift("chocoholic", "chocoholic", "Chocoholic", "2 flavored creamed honeys, 9 dairy Belgian chocolates, wooden serving board.", {
    usd: 75, slots: 2, warn: BADATZ_CHOC,
  }),
  gift("tb-collection", "tnBeeCollection", "T&Bee Collection", "6 flavored creamed honeys wrapped in a beautiful gift box with a wooden honey dipper.", {
    ilFromUsd: 95, slots: 6, board: true, featured: true,
  }),
  gift("honey-a-la-connoisseur", "HoneyALaConnoisseur", "Honey à la Connoisseur", "2 flavored creamed honeys, 375 ml bottle of wine, 5 dairy Belgian chocolates, wooden honey dipper.", {
    ilFromUsd: 90, slots: 2, board: true, warn: "Wine bottle may vary based on availability.",
  }),
  gift("bee-caring", "beeCaring", "Bee Caring", "4 flavored creamed honeys, 7 dairy Belgian chocolates in a heart-shaped box, wooden honey dipper, serving board.", {
    usd: 110, slots: 4, board: true, warn: `Board may vary based on availability. ${BADATZ_CHOC}`,
  }),
  gift("premium-plus", "belgianBox", "Premium Plus", "4 flavored creamed honeys, 12 dairy Belgian chocolates, wooden honey dipper.", {
    ilFromUsd: 115, slots: 4, board: true,
  }),
  gift("honeycomb-collection-board", "honeycombCollectionBoard", "Honeycomb Collection Board", "7 delicious flavored creamed honeys on a serving board.", {
    ilFromUsd: 120, usd: 125, allFlavors: true, warn: "Board may vary based on availability.", featured: true,
  }),
  gift("collection-plus", "collectionPlusBox", "Collection Plus", "6 flavored creamed honeys, 5 dairy Belgian chocolates, wooden honey dipper.", {
    ilFromUsd: 125, slots: 6, board: true, warn: "Board may vary based on availability.",
  }),
  gift("bee-kind", "beeKind", "Bee Kind", "4 flavored creamed honeys, bottle of Tura wine, 5 dairy Belgian chocolates, wooden honey dipper, serving board.", {
    usd: 130, slots: 4, board: true, warn: `Wine and board may vary based on availability. ${BADATZ_CHOC} Hashgacha of wine: OU.`,
  }),
  gift("golden-sweets", "deluxeBox", "Golden Sweets", "5 flavored creamed honeys, 375 ml bottle of wine, 5 dairy Belgian chocolates, wooden honey dipper.", {
    ilFromUsd: 140, slots: 5, board: true, warn: "Wine bottle may vary based on availability.",
  }),
  gift("scotch-n-sweets-board", "scotchNSweetsBoard", "Scotch n' Sweets Board", "4 flavored creamed honeys, 5 dairy Belgian chocolates, 700 ml bottle of Glenlivet, wooden honey dipper, honey board.", {
    ilFromUsd: 180, usd: 175, slots: 4, warn: "Board may vary based on availability.", imageUrl: "scotch-n-sweets",
  }),
  gift("deluxe-board", "deluxeBoard", "Deluxe Board", "5 flavored creamed honeys, bottle of Isaac Ram wine, 5 dairy Belgian chocolates, wooden honey dipper, serving board.", {
    usd: 180, slots: 5, board: true, warn: `Wine and board may vary based on availability. ${BADATZ_CHOC} Hashgacha of wine: OU.`,
  }),
  gift("the-boss-board", "theBossBoard", "The Boss Board", "6 flavored creamed honeys, bottle of wine, 9 dairy Belgian chocolates, wooden honey dipper, serving board.", {
    ilFromUsd: 195, slots: 6, warn: "Wine bottle and board may vary based on availability.",
  }),
];

const corporate: P[] = [
  {
    slug: "mini-four-collection-board", legacyId: "miniFourCollectionBoard", name: "Mini Four Collection Board",
    description: "4 flavored creamed honeys, wooden honey dipper, serving board.",
    notes: "Minimum order is 5 boards. Wooden board may vary based on availability.",
    size: "2 oz jars", imageUrl: "/images/mini-four-board.jpg", priceIL: ILS(138), activeIL: true, activeUS: false, flavorSlots: 4, minQty: 5,
  },
  {
    slug: "mini-six-collection-board", legacyId: "miniSixCollectionBoard", name: "Mini Six Collection Board",
    description: "6 flavored creamed honeys, wooden honey dipper, serving board.",
    notes: "Minimum order is 5 boards. Wooden board may vary based on availability.",
    size: "2 oz jars", imageUrl: "/images/mini-six-board.jpg", priceIL: ILS(190), activeIL: true, activeUS: false, minQty: 5,
  },
];

const purim: P[] = (
  [
    ["tea-party", "teaParty", "Tea Party", 35, "1 flavored creamed honey, 4 Lotus cookies, 5 tea packets and a wooden honey dipper.", `${WEINER} Wissotzky tea: Badatz Rav Rubin. Lotus cookies: Badatz Chasam Sofer Bnei Brak.`],
    ["nosh-box", "noshBox", "Nosh Box", 35, "2 snack bags, Mike and Ikes, Gushers, chocolate bar (dairy), Klik (dairy) and mints/gum.", "Snack bags and Klik chocolates: Badatz Eida Hachareidis. Mike and Ikes, Gushers: OU. Bazooka: Badatz Igud Rabbanim."],
    ["jerky-box", "jerkyBox", "Jerky Box", 55, "Beef jerky, Oreos, Coke, Pringles, Mike and Ikes and a snack bag.", "Beef jerky: Rabbi Akiva Dershowitz. Oreo cookies: Badatz Igud Rabbanim. Coke: Badatz Rav Rubin. Mike and Ikes, Pringles: OU. Snacks: Badatz Eida Hachareidis."],
    ["israels-gold", "israelsGold", "Israel's Gold", 70, "2 flavored creamed honeys, 200 ml Blue Nun, Schmerling chocolate (dairy) and a wooden honey dipper.", `${WEINER} Blue Nun: OU. Fruit jam: Badatz Chasam Sofer Bnei Brak. Schmerling chocolate: Badatz Zurich.`],
    ["family-fun", "familyFun", "Family Fun", 100, "750 ml bottle of wine, box of Gushers, Twizzlers, Mentos, Mike and Ikes, 5 praline chocolates (dairy), Purim chocolates and crackers.", "Wine and praline chocolates: Badatz Eida Hachareidis. Twizzlers, Mike and Ikes, Gushers: OU. Mentos: Badatz Chasam Sofer Bnei Brak."],
    ["whiskey-n-chocolates", "whiskeyNChocolates", "Whiskey n' Chocolates", 105, "375 ml Jack Daniel's and 12 praline chocolates (dairy).", "Praline chocolates: Badatz Eida Hachareidis."],
    ["lchaim-board", "lchaim", "L'chaim Board", 130, "375 ml bottle of wine and 18 praline chocolates (dairy).", "Wine and praline chocolates: Badatz Eida Hachareidis."],
    ["scotch-n-pop", "scotchNPop", "Scotch n' Pop", 165, "750 ml Glenlivet, 2 bags of flavored popcorn and 12 praline chocolates (dairy).", "Praline chocolates: Badatz Eida Hachareidis. Popcorn: OU."],
  ] as const
).map(([slug, legacyId, name, usd, description, notes]) => ({
  slug, legacyId, name, description, notes,
  imageUrl: `/images/${slug === "lchaim-board" ? "lchaim" : slug}.jpg`,
  priceIL: fromUsd(usd), activeIL: true, activeUS: false,
}));

const sponsor: P[] = (
  [
    ["sponsor-a-mini-four-board", "sponsorAMiniFourCollectionBoard", "Sponsor a Mini Four Collection Board", 35, "4 flavored creamed honeys, wooden honey dipper, serving board.", "mini-four-board"],
    ["sponsor-a-sweet-board", "sponsorASweetBoard", "Sponsor a Sweet Board", 50, "3 flavored creamed honeys, 5 dairy Belgian chocolates, wooden honey dipper.", "sponsor-sweet-board"],
    ["sponsor-a-family-board", "sponsorAHoneyBoard", "Sponsor a Family Board", 75, "5 flavored creamed honeys, half bottle of wine, 5 dairy Belgian chocolates, wooden honey dipper.", "sponsor-family-board"],
  ] as const
).map(([slug, legacyId, name, usd, description, image]) => ({
  slug, legacyId, name, description,
  notes: "We deliver this gift on your behalf to a family affected by the war — no delivery details needed.",
  imageUrl: `/images/${image}.jpg`,
  priceIL: fromUsd(usd), priceUS: USD(usd), activeIL: true, activeUS: true, needsDelivery: false,
}));

async function main() {
  const [{ count }] = await sql<{ count: number }[]>`select count(*)::int as count from categories`;
  if (count === 0) {
    const cats = await db
      .insert(s.categories)
      .values([
        {
          slug: "honey-jars", name: "Honey Jar Collection", tagline: "Flavored creamed honeys, by the jar",
          intro: "Our signature creamed honeys — silky, spreadable, and unlike anything you've dipped an apple into.",
          imageUrl: "/images/honey-stack.jpg", sortOrder: 10,
        },
        {
          slug: "gift-packages", name: "Gift Packages", tagline: "Boards and boxes, ready to gift",
          intro: "Hand-assembled boards and boxes pairing our honeys with wine, Belgian chocolates and more.",
          notice: "Items may vary based on availability. If a flavor you choose is out of stock, it will be replaced with a different flavor.",
          imageUrl: "/images/golden-sweets.jpg", sortOrder: 20,
        },
        {
          slug: "corporate-gifts", name: "Corporate Gifts", tagline: "Sweeten the whole team",
          intro: "Mini collection boards for employees, clients and events. Minimum order of 5 boards.",
          imageUrl: "/images/mini-four-board.jpg", visibleUS: false, sortOrder: 30,
        },
        {
          slug: "purim", name: "Purim", tagline: "Mishloach manos, done beautifully",
          intro: "Our Purim collection.", notice: "Items and packaging may vary based on availability.",
          imageUrl: "/images/family-fun.jpg", visibleIL: false, visibleUS: false, sortOrder: 40,
        },
        {
          slug: "sponsor-a-board", name: "Sponsor a Honey Board", tagline: "Send sweetness to a family who needs it",
          intro:
            "Many families in Israel are grieving, waiting, or holding down the home alone while loved ones serve. Sponsor a honey board and we will deliver it on your behalf to a family on our list. Thank you for helping us spread sweetness to those who need it most.",
          notice: "These gifts are distributed to families affected by the war. To send one to a particular recipient, please reach out on WhatsApp.",
          imageUrl: "/images/sponsor-family-board.jpg", visibleIL: false, visibleUS: false, sortOrder: 50,
        },
      ])
      .returning();
    const cat = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
    const withCat = (list: P[], slug: string) =>
      list.map((p, i) => ({ sortOrder: i * 10, ...p, categoryId: cat[slug] }));
    await db.insert(s.products).values([
      ...withCat(honeyJars, "honey-jars"),
      ...withCat(giftPackages, "gift-packages"),
      ...withCat(corporate, "corporate-gifts"),
      ...withCat(purim, "purim"),
      ...withCat(sponsor, "sponsor-a-board"),
    ]);
    await db.insert(s.flavors).values(
      ["Chocolate", "Cinnamon", "Pumpkin", "Sea Salt", "Vanilla", "Bourbon", "Strawberry", "Blueberry"].map((name, i) => ({
        name, sortOrder: i * 10, activeIL: name !== "Blueberry", activeUS: name !== "Blueberry",
      })),
    );
    await db.insert(s.deliveryOptions).values([
      { code: "israel_pickup_ramat_eshkol", region: "IL", label: "Pickup in Ramat Eshkol (Sderot Eshkol 14)", price: 0, isPickup: true, note: "Open daily in the morning until 3pm and in the evenings.", sortOrder: 10 },
      { code: "israel_jerusalem", region: "IL", label: "Jerusalem (Ramat Eshkol, Maalot Dafna, Sanhedria, French Hill, Arzei)", price: fromUsd(15), sortOrder: 20 },
      { code: "israel_rbs", region: "IL", label: "RBS / Beit Shemesh", price: fromUsd(20), sortOrder: 30 },
      { code: "israel_givat_zeev_modiin", region: "IL", label: "Givat Zeev, Modiin, Mevaseret Tzion", price: fromUsd(30), sortOrder: 40 },
      { code: "israel_gush", region: "IL", label: "The Gush", price: fromUsd(50), towns: "Beitar, Efrat, Neve Daniel, Elazar, Kfar Etzion, Tekoa, Alon Shvut, Bat Ayin", sortOrder: 50 },
      { code: "israel_central", region: "IL", label: "Central Israel", price: fromUsd(50), towns: "Tel Aviv, Hertzliyah, Netanya, Rishon L'tzion, Bnei Brak, Petach Tikva, Kfar Saba, Ranaana, Givat Shmuel, Ramat Gan, Rechovot, Givatayim, Ramat Hasharon", sortOrder: 60 },
      { code: "israel_other", region: "IL", label: "Somewhere else — contact us for a delivery price", price: 0, whatsappOnly: true, sortOrder: 70 },
      { code: "us_five_towns_small", region: "US", label: "Anywhere in the Five Towns, or a small order (1–4 regular jars)", price: USD(15), note: "Delivery in the Five Towns takes 1–2 business days.", sortOrder: 10 },
      { code: "us_standard", region: "US", label: "Standard shipping", price: USD(20), note: "Shipping takes 5–7 business days.", sortOrder: 20 },
    ]);
    console.log("Catalog, flavors and delivery options added.");
  } else {
    console.log("Catalog already present — left as is.");
  }

  if (demo) {
    const email = process.env.SEED_ADMIN_EMAIL || "batya@tandbee.test";
    const password = process.env.SEED_ADMIN_PASSWORD || "liquidgold-demo";
    const salt = randomBytes(16);
    const hash = `scrypt$${salt.toString("hex")}$${scryptSync(password, salt, 64).toString("hex")}`;
    await sql`insert into admin_users (email, name, password_hash) values (${email}, 'Batya', ${hash})
              on conflict (email) do update set password_hash = excluded.password_hash`;
    console.log(`Demo admin login: ${email} / ${password}`);
    await seedDemoOrders();
  }
  await sql.end();
}

async function seedDemoOrders() {
  const [{ count }] = await sql<{ count: number }[]>`select count(*)::int as count from orders`;
  if (count > 0) return;
  const all = await db.select().from(s.products);
  const bySlug = Object.fromEntries(all.map((p) => [p.slug, p]));
  // A little realism for the stock screen.
  await sql`update products set stock_il = 6, low_stock_at = 8 where slug = 'bourbon-creamed-honey'`;
  await sql`update products set stock_il = 24 where slug = 'chocolate-creamed-honey'`;
  await sql`update products set stock_il = 3, low_stock_at = 4 where slug = 'the-boss-board'`;
  await sql`update products set stock_us = 12 where slug = 'board-of-four'`;

  type Demo = {
    region: "IL" | "US"; status: s.OrderStatus; hoursAgo: number; name: string; email: string; phone: string;
    items: [string, number, string?][]; delivery: [string, string, number, boolean?]; city: string; address: string;
    recipient?: string; gift?: string; comments?: string; institution?: string; state?: string; zip?: string;
  };
  const demoOrders: Demo[] = [
    { region: "IL", status: "new", hoursAgo: 1, name: "Rivka Stern", email: "rivka.s@example.com", phone: "052-555-0142", items: [["tb-collection", 1, "Chocolate, Cinnamon, Vanilla, Sea Salt, Pumpkin, Bourbon"], ["vanilla-creamed-honey", 2]], delivery: ["israel_jerusalem", "Jerusalem (Ramat Eshkol, Maalot Dafna, Sanhedria, French Hill, Arzei)", 5300], city: "Jerusalem", address: "Paran 12", recipient: "The Goldberg Family", gift: "Shana tova! With love from the Sterns." },
    { region: "IL", status: "new", hoursAgo: 3, name: "Daniel Katz", email: "dkatz@example.com", phone: "054-555-0171", items: [["mini-four-collection-board", 12, "Chocolate, Vanilla, Cinnamon, Sea Salt"]], delivery: ["israel_central", "Central Israel", 17500], city: "Ramat Gan", address: "Bialik 40", recipient: "Katz & Partners, reception", comments: "Please deliver before Thursday — company event." },
    { region: "US", status: "new", hoursAgo: 5, name: "Leah Friedman", email: "leahf@example.com", phone: "516-555-0133", items: [["board-of-four", 1, "Chocolate, Cinnamon, Vanilla, Strawberry"], ["bourbon-creamed-honey", 2]], delivery: ["us_five_towns_small", "Anywhere in the Five Towns, or a small order (1–4 regular jars)", 1500], city: "Cedarhurst", state: "NY", zip: "11516", address: "418 Central Ave", recipient: "Leah Friedman" },
    { region: "IL", status: "preparing", hoursAgo: 20, name: "Miriam Adler", email: "miriam.adler@example.com", phone: "050-555-0188", items: [["golden-sweets", 1, "Chocolate, Cinnamon, Vanilla, Sea Salt, Pumpkin"]], delivery: ["israel_rbs", "RBS / Beit Shemesh", 7000], city: "Beit Shemesh", address: "Nahal Dolev 8", recipient: "Avigail Adler", gift: "Mazal tov on the new home!" },
    { region: "IL", status: "preparing", hoursAgo: 26, name: "Yosef Levi", email: "ylevi@example.com", phone: "053-555-0110", items: [["for-her", 2, "Strawberry, Vanilla"], ["for-him", 1, "Bourbon, Sea Salt"]], delivery: ["israel_pickup_ramat_eshkol", "Pickup in Ramat Eshkol (Sderot Eshkol 14)", 0, true], city: "", address: "" },
    { region: "IL", status: "ready", hoursAgo: 30, name: "Shira Cohen", email: "shira.c@example.com", phone: "058-555-0125", items: [["honeycomb-collection-board", 1, "All flavors"]], delivery: ["israel_givat_zeev_modiin", "Givat Zeev, Modiin, Mevaseret Tzion", 10500], city: "Modiin", address: "Emek Dotan 23", recipient: "Shira Cohen" },
    { region: "US", status: "ready", hoursAgo: 49, name: "Aaron Weiss", email: "aweiss@example.com", phone: "347-555-0156", items: [["deluxe-board", 1, "Chocolate, Cinnamon, Vanilla, Sea Salt, Bourbon"]], delivery: ["us_standard", "Standard shipping", 2000], city: "Baltimore", state: "MD", zip: "21209", address: "2600 Smith Ave", recipient: "Rabbi & Mrs. Weiss", gift: "Thank you for everything this year." },
    { region: "IL", status: "completed", hoursAgo: 75, name: "Tamar Gold", email: "tamar.gold@example.com", phone: "052-555-0199", items: [["chocolate-creamed-honey", 3], ["cinnamon-creamed-honey", 3], ["sea-salt-creamed-honey", 2]], delivery: ["israel_jerusalem", "Jerusalem (Ramat Eshkol, Maalot Dafna, Sanhedria, French Hill, Arzei)", 5300], city: "Jerusalem", address: "Sderot Eshkol 3", recipient: "Tamar Gold" },
    { region: "IL", status: "completed", hoursAgo: 100, name: "Natan Ben Chaim", email: "natan@example.com", phone: "054-555-0102", items: [["mini-six-collection-board", 20]], delivery: ["israel_central", "Central Israel", 17500], city: "Petach Tikva", address: "HaSivim 7", recipient: "Ben Chaim Ltd." },
    { region: "IL", status: "completed", hoursAgo: 150, name: "Chaya Berger", email: "chaya.b@example.com", phone: "050-555-0167", items: [["premium-plus", 1, "Chocolate, Vanilla, Pumpkin, Strawberry"]], delivery: ["israel_jerusalem", "Jerusalem (Ramat Eshkol, Maalot Dafna, Sanhedria, French Hill, Arzei)", 5300], city: "Jerusalem", address: "Yam Suf 15", recipient: "Esti Berger", institution: "Michlalah Seminary" },
    { region: "US", status: "completed", hoursAgo: 200, name: "Temima Hershkowitz", email: "temima@example.com", phone: "718-555-0144", items: [["chocoholic", 2, "Chocolate, Sea Salt"]], delivery: ["us_standard", "Standard shipping", 2000], city: "Brooklyn", state: "NY", zip: "11230", address: "1200 Ave J", recipient: "Temima Hershkowitz" },
    { region: "IL", status: "pending", hoursAgo: 2, name: "Unfinished checkout", email: "someone@example.com", phone: "", items: [["pumpkin-creamed-honey", 1]], delivery: ["israel_rbs", "RBS / Beit Shemesh", 7000], city: "Beit Shemesh", address: "" },
  ];

  for (const d of demoOrders) {
    const lines = d.items.map(([slug, qty, fl]) => {
      const p = bySlug[slug];
      const unit = (d.region === "US" ? p.priceUS : p.priceIL) ?? 0;
      return { p, qty, fl: fl ?? "", unit };
    });
    const subtotal = lines.reduce((t, l) => t + l.unit * l.qty, 0);
    const created = new Date(Date.now() - d.hoursAgo * 3600_000);
    const paid = d.status !== "pending";
    const [o] = await db
      .insert(s.orders)
      .values({
        number: `tmp-${randomBytes(6).toString("hex")}`, token: randomBytes(18).toString("base64url"),
        status: d.status, paymentStatus: paid ? "paid" : "unpaid", source: "test", region: d.region,
        currency: d.region === "US" ? "USD" : "ILS", subtotal, deliveryFee: d.delivery[2], total: subtotal + d.delivery[2],
        customerName: d.name, customerEmail: d.email, customerPhone: d.phone,
        deliveryCode: d.delivery[0], deliveryLabel: d.delivery[1], isPickup: d.delivery[3] ?? false,
        recipientName: d.recipient ?? "", recipientPhone: d.recipient ? d.phone : "", address: d.address,
        homeType: d.region === "IL" && d.address ? "building" : "", apartment: d.region === "IL" && d.address ? "4" : "",
        city: d.city, state: d.state ?? "", zip: d.zip ?? "", institution: d.institution ?? "",
        giftNote: d.gift ?? "", comments: d.comments ?? "", createdAt: created, paidAt: paid ? created : null, updatedAt: created,
      })
      .returning();
    await sql`update orders set number = ${"TB-" + (1000 + o.id)} where id = ${o.id}`;
    await db.insert(s.orderItems).values(
      lines.map((l) => ({ orderId: o.id, productId: l.p.id, name: l.p.name, flavors: l.fl, imageUrl: l.p.imageUrl, quantity: l.qty, unitPrice: l.unit, lineTotal: l.unit * l.qty })),
    );
    await db.insert(s.orderEvents).values([
      { orderId: o.id, message: "Checkout started", actor: "customer", createdAt: created },
      ...(paid ? [{ orderId: o.id, message: "Payment received (practice order)", createdAt: created }] : []),
    ]);
  }
  await db.insert(s.messages).values([
    { name: "Esther Klein", email: "esther.k@example.com", phone: "052-555-0119", topic: "wholesale", region: "IL", body: "Hi Batya! We run a small gift shop in Efrat and would love to stock your 4oz jars before Rosh Hashana. What are your wholesale prices for 100 jars?" },
    { name: "David Rosen", email: "drosen@example.com", phone: "917-555-0177", topic: "general", region: "US", body: "Do you ship to Florida? Looking to send three Deluxe Boards to my kids.", read: true },
  ]);
  console.log("Practice orders and messages added.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
