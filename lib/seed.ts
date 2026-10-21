import type { Product } from "./data";

// Starter catalogue, inserted once into a new database.

export const seedCategories = [
  { slug: "kitchen", name: "Kitchen", icon: "restaurant" },
  { slug: "home", name: "Home & Bedding", icon: "bed" },
  { slug: "bath", name: "Bath & Body", icon: "water" },
  { slug: "fitness", name: "Gym & Fitness", icon: "barbell" },
  { slug: "electronics", name: "Electronics", icon: "headset" },
];

const img = (seed: string) => `https://picsum.photos/seed/${seed}/600/600`;

export const seedProducts: Product[] = [
  { slug: "pressure-cooker", name: "Electric Pressure Cooker 6L", price: 8999, oldPrice: 10999, category: "kitchen", image: img("cooker"), stock: 12, tags: ["best-seller"] },
  { slug: "air-fryer", name: "Digital Air Fryer 5L", price: 7499, category: "kitchen", image: img("fryer"), stock: 3, tags: ["new"] },
  { slug: "blender", name: "Glass Jar Blender", price: 3999, category: "kitchen", image: img("blender"), stock: 20 },
  { slug: "kettle", name: "Stainless Kettle 1.8L", price: 1899, category: "kitchen", image: img("kettle"), stock: 0 },
  { slug: "duvet-set", name: "Cotton Duvet Set", price: 4500, category: "home", image: img("duvet"), variants: ["4x6", "5x6", "6x6"], stock: 8, tags: ["best-seller"] },
  { slug: "fleece-blanket", name: "Fleece Blanket", price: 1999, category: "home", image: img("blanket"), variants: ["Grey", "Navy", "Beige"], stock: 15 },
  { slug: "bath-mat", name: "Non-slip Bath Mat", price: 899, category: "home", stock: 30 },
  { slug: "umbrella", name: "Windproof Umbrella", price: 1200, category: "home", image: img("umbrella"), stock: 25, tags: ["new"] },
  { slug: "shower-gel", name: "Shower Gel 500ml", price: 650, category: "bath", image: img("gel"), variants: ["Aloe", "Lavender"], stock: 40 },
  { slug: "shampoo", name: "Herbal Shampoo 400ml", price: 720, category: "bath", image: img("shampoo"), stock: 18 },
  { slug: "treadmill", name: "Foldable Treadmill", price: 45999, oldPrice: 52000, category: "fitness", image: img("treadmill"), stock: 2, tags: ["best-seller"] },
  { slug: "dumbbells", name: "Adjustable Dumbbells", price: 6999, category: "fitness", image: img("dumbbell"), variants: ["10kg", "20kg"], stock: 10 },
  { slug: "yoga-mat", name: "Yoga Mat 6mm", price: 1500, category: "fitness", stock: 22 },
  { slug: "headphones", name: "Wireless Headphones", price: 3499, category: "electronics", image: img("headphones"), variants: ["Black", "White"], stock: 9, tags: ["new"] },
  { slug: "earbuds", name: "Bluetooth Earbuds", price: 2299, oldPrice: 2999, category: "electronics", image: img("earbuds"), stock: 14 },
];
