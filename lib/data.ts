// Store settings and categories. Products live in the database (lib/catalog.ts)
// and are managed from /admin/products.

export const store = {
  name: "SupplyCo",
  tagline: "Everyday supplies, delivered.",
  phone: "+254 700 000 000",
  email: "hello@supplyco.example",
  whatsapp: "254700000000",
  location: "Nairobi, Kenya",
  hours: "Mon–Sat, 8am–7pm",
  freeDeliveryOver: 5000, // default; zones in lib/delivery.ts can override
};

export type Category = { slug: string; name: string };

export type Product = {
  slug: string;
  name: string;
  description?: string;
  price: number;
  oldPrice?: number;
  category: string;
  image?: string; // optional — a placeholder is shown when missing
  variants?: string[];
  stock: number;
  tags?: string[];
};

// Tags with storefront meaning: they drive the home page rows and card badges.
export const productTags = [
  { key: "best-seller", label: "Best seller" },
  { key: "new", label: "New arrival" },
];

export const categories: Category[] = [
  { slug: "kitchen", name: "Kitchen" },
  { slug: "home", name: "Home & Bedding" },
  { slug: "bath", name: "Bath & Body" },
  { slug: "fitness", name: "Gym & Fitness" },
  { slug: "electronics", name: "Electronics" },
];

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);

export const formatPrice = (n: number) => `KES ${n.toLocaleString("en-KE")}`;
