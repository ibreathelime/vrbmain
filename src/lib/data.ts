import hero from "@/assets/hero-jacket.jpg";
import sneaker from "@/assets/product-sneaker.jpg";
import backpack from "@/assets/product-backpack.jpg";
import hoodie from "@/assets/product-hoodie.jpg";
import cargo from "@/assets/product-cargo.jpg";
import brand1 from "@/assets/brand-1.jpg";
import brand2 from "@/assets/brand-2.jpg";
import brand3 from "@/assets/brand-3.jpg";

export type Availability = "ready_to_ship" | "made_to_order";

export type Product = {
  id: string;
  name: string;
  brand: string;
  brandSlug: string;
  price: number;
  image: string;
  images?: string[];
  description: string;
  sizes: string[];
  category: string;
  availability: Availability;
  leadTimeDays: number;
  depositPercent: number;
  sizeChartUrl?: string;
};

export const brands = [
  { slug: "daily-paper", name: "Daily Paper", logo: brand1, verified: true },
  { slug: "ashluxe", name: "Ashluxe", logo: brand2, verified: true },
  { slug: "free-the-youth", name: "Free The Youth", logo: brand3, verified: true },
  { slug: "urbania", name: "Urbania", logo: brand1, verified: true },
];

export const products: Product[] = [
  {
    id: "varsity-bordeaux",
    name: "Daily Paper x Dreamville Bordeaux Cream Varsity Jacket",
    brand: "Daily Paper",
    brandSlug: "daily-paper",
    price: 1390,
    image: hero,
    images: [hero, hero, hoodie, cargo, sneaker],
    description:
      "Classic varsity silhouette in bordeaux wool and cream leather sleeves. Iconic Dreamville collaboration patches.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    category: "outerwear",
    availability: "ready_to_ship",
    leadTimeDays: 3,
    depositPercent: 100,
  },
  {
    id: "fty-hockey-silver",
    name: "FTY Hockey Jersey — Silver",
    brand: "Free The Youth",
    brandSlug: "free-the-youth",
    price: 1390,
    image: hoodie,
    images: [hoodie, cargo, hero, sneaker, backpack],
    description: "Heavyweight ice hockey jersey with embroidered FTY graphics and contrast trim.",
    sizes: ["S", "M", "L", "XL"],
    category: "tops",
    availability: "made_to_order",
    leadTimeDays: 21,
    depositPercent: 50,
  },
  {
    id: "fty-hockey-red",
    name: "FTY Hockey Jersey — Red",
    brand: "Free The Youth",
    brandSlug: "free-the-youth",
    price: 1590,
    image: cargo,
    images: [cargo, hoodie, hero, sneaker, backpack],
    description:
      "American football inspired mesh jersey with bold #02 graphic, eagle motif and contrast piping.",
    sizes: ["S", "M", "L", "XL"],
    category: "tops",
    availability: "made_to_order",
    leadTimeDays: 21,
    depositPercent: 50,
  },
  {
    id: "vertex-run-02",
    name: "Vertex Run 02",
    brand: "Ashluxe",
    brandSlug: "ashluxe",
    price: 420,
    image: sneaker,
    images: [sneaker, backpack, hero, cargo, hoodie],
    description: "Sculpted midsole with reactive foam core. Cream-on-bone neutral colorway.",
    sizes: ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10"],
    category: "footwear",
    availability: "ready_to_ship",
    leadTimeDays: 2,
    depositPercent: 100,
  },
  {
    id: "modular-pack-l1",
    name: "Modular Pack L1",
    brand: "Ashluxe",
    brandSlug: "ashluxe",
    price: 185,
    image: backpack,
    images: [backpack, hero, cargo, sneaker, hoodie],
    description: "Matte technical fabric, modular MOLLE attachment grid, hidden laptop sleeve.",
    sizes: ["One Size"],
    category: "accessories",
    availability: "ready_to_ship",
    leadTimeDays: 4,
    depositPercent: 100,
  },
];

export const categories = [
  { slug: "tops", name: "Tops" },
  { slug: "bottoms", name: "Bottoms" },
  { slug: "outerwear", name: "Outerwear" },
  { slug: "footwear", name: "Footwear" },
  { slug: "accessories", name: "Accessories" },
];

export const getProduct = (id: string) => products.find((p) => p.id === id);
export const getBrand = (slug: string) => brands.find((b) => b.slug === slug);
export const productsByCategory = (slug: string) => products.filter((p) => p.category === slug);
export const productsByBrand = (slug: string) => products.filter((p) => p.brandSlug === slug);

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
