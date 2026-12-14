import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/**
 * Money is always stored as an integer in minor units (agorot / cents).
 * Regions are "IL" (shekels) and "US" (dollars).
 */

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  /** Longer intro shown at the top of the collection page. */
  intro: text("intro").notNull().default(""),
  /** Small print shown under the intro (availability notes etc). */
  notice: text("notice").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  visibleIL: boolean("visible_il").notNull().default(true),
  visibleUS: boolean("visible_us").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    /** Product ID used by the old site / Google Sheet (for imports). */
    legacyId: text("legacy_id"),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    /** Small print: kashrut details, "board may vary", etc. */
    notes: text("notes").notNull().default(""),
    size: text("size").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
    /** "contain" = whole photo on a soft tile, "cover" = photo fills the tile. */
    imageFit: text("image_fit").notNull().default("contain"),

    priceIL: integer("price_il"),
    priceUS: integer("price_us"),
    /** Listed in this region's shop at all. */
    activeIL: boolean("active_il").notNull().default(true),
    activeUS: boolean("active_us").notNull().default(false),
    /** Manual "sold out" switch. */
    soldOutIL: boolean("sold_out_il").notNull().default(false),
    soldOutUS: boolean("sold_out_us").notNull().default(false),
    /** Units on hand. null = not counted (always available unless sold out). */
    stockIL: integer("stock_il"),
    stockUS: integer("stock_us"),
    lowStockAt: integer("low_stock_at").notNull().default(5),

    /** How many honey flavors the customer picks for this product. */
    flavorSlots: integer("flavor_slots").notNull().default(0),
    /** true = includes every flavor, no choosing (e.g. Honeycomb board). */
    allFlavors: boolean("all_flavors").notNull().default(false),
    minQty: integer("min_qty").notNull().default(1),
    /** false for items we deliver on the customer's behalf (sponsor a board). */
    needsDelivery: boolean("needs_delivery").notNull().default(true),
    featured: boolean("featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    archived: boolean("archived").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_category_idx").on(t.categoryId)],
);

export const flavors = pgTable("flavors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  activeIL: boolean("active_il").notNull().default(true),
  activeUS: boolean("active_us").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const deliveryOptions = pgTable("delivery_options", {
  id: serial("id").primaryKey(),
  /** Stable code (matches "Delivery ID" in the old Google Sheet). */
  code: text("code").notNull().unique(),
  region: text("region").notNull(), // "IL" | "US"
  label: text("label").notNull(),
  price: integer("price").notNull().default(0),
  active: boolean("active").notNull().default(true),
  /** Pickup: no delivery address is collected. */
  isPickup: boolean("is_pickup").notNull().default(false),
  /** Can't be paid online — customer is sent to WhatsApp instead. */
  whatsappOnly: boolean("whatsapp_only").notNull().default(false),
  /** Towns covered. When filled in, the customer confirms theirs is listed. */
  towns: text("towns").notNull().default(""),
  /** Shown once selected (pickup hours, delivery time). */
  note: text("note").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const promoCodes = pgTable("promo_codes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull().default(""),
  percent: integer("percent").notNull(),
  active: boolean("active").notNull().default(true),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  timesUsed: integer("times_used").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const ORDER_STATUSES = [
  "pending", // checkout started, not paid yet
  "new", // paid, nothing done yet
  "preparing",
  "ready", // ready for pickup / out for delivery / shipped
  "completed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    /** Customer-facing number, e.g. TB-1042. */
    number: text("number").notNull().unique(),
    /** Unguessable key so the customer can view their own confirmation page. */
    token: text("token").notNull(),
    status: text("status").$type<OrderStatus>().notNull().default("pending"),
    paymentStatus: text("payment_status").notNull().default("unpaid"), // unpaid | paid | refunded
    /** web | manual (entered by hand in the admin) | test */
    source: text("source").notNull().default("web"),
    region: text("region").notNull(),
    currency: text("currency").notNull(), // ILS | USD

    subtotal: integer("subtotal").notNull(),
    discount: integer("discount").notNull().default(0),
    deliveryFee: integer("delivery_fee").notNull().default(0),
    total: integer("total").notNull(),
    promoCode: text("promo_code").notNull().default(""),
    promoPercent: integer("promo_percent").notNull().default(0),

    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull().default(""),
    customerPhone: text("customer_phone").notNull().default(""),

    deliveryCode: text("delivery_code").notNull().default(""),
    deliveryLabel: text("delivery_label").notNull().default(""),
    isPickup: boolean("is_pickup").notNull().default(false),
    recipientName: text("recipient_name").notNull().default(""),
    recipientPhone: text("recipient_phone").notNull().default(""),
    address: text("address").notNull().default(""),
    homeType: text("home_type").notNull().default(""), // building | home | ""
    apartment: text("apartment").notNull().default(""),
    floor: text("floor").notNull().default(""),
    entryCode: text("entry_code").notNull().default(""),
    city: text("city").notNull().default(""),
    state: text("state").notNull().default(""),
    zip: text("zip").notNull().default(""),
    institution: text("institution").notNull().default(""),

    giftNote: text("gift_note").notNull().default(""),
    comments: text("comments").notNull().default(""),
    /** Private notes — only ever shown in the admin. */
    internalNotes: text("internal_notes").notNull().default(""),

    stripeSessionId: text("stripe_session_id"),
    stripePaymentIntent: text("stripe_payment_intent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_status_idx").on(t.status),
    index("orders_created_idx").on(t.createdAt),
    uniqueIndex("orders_stripe_session_idx").on(t.stripeSessionId),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    flavors: text("flavors").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

/** Timeline of everything that happened to an order. */
export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    message: text("message").notNull(),
    actor: text("actor").notNull().default("system"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  body: text("body").notNull(),
  region: text("region").notNull().default("IL"),
  topic: text("topic").notNull().default("general"), // general | wholesale | corporate
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: serial("id").primaryKey(),
    key: text("key").notNull(), // ip or email
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("login_attempts_key_idx").on(t.key, t.createdAt)],
);

/** Single-row-per-key site settings (see src/lib/settings.ts for the shape). */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));
export const productsRelations = relations(products, ({ one }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
}));
export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  events: many(orderEvents),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}));

export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Flavor = typeof flavors.$inferSelect;
export type DeliveryOption = typeof deliveryOptions.$inferSelect;
export type PromoCode = typeof promoCodes.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderEvent = typeof orderEvents.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
