export interface Product {
  id: number;
  name: string;
  brand: string;
  price: number;
  description: string;
  details: string[];
  category: string;
  stock: number;
  active: boolean;
  version: number;
  images: string[];
  sizes?: string[];
  colors?: { name: string; hex: string }[];
  rating: number;
  reviewCount: number;
  badge?: "New" | "Trending" | "Limited" | "Sale";
  aspectRatio: "portrait" | "square" | "wide"; // For Masonry Layout
  modelColor?: string; // Color for the 3D viewer model fallback
  is3DAvailable?: boolean;
}

export interface CartItem {
  product: Product;
  selectedSize?: string;
  selectedColor?: string;
  quantity: number;
}

export interface WishlistItem {
  product: Product;
}

export interface StylistMessage {
  id: string;
  sender: "user" | "stylist";
  text: string;
  timestamp: string;
  suggestedProducts?: number[]; // Product IDs recommended by AI
}

export type ActivePage =
  | "home"
  | "shop"
  | "details"
  | "wishlist"
  | "stylist"
  | "profile"
  | "admin"
  | "checkout"
  | "forgot-password"
  | "reset-password"
  | "verify-email";

export interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "customer";
  active: boolean;
  createdAt: string;
  emailVerified: boolean;
}
export interface Address {
  id?: number;
  name: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
  country: string;
}
export interface Order {
  id: string;
  userId: number;
  status: string;
  paymentStatus: string;
  subtotal: number;
  shipping: number;
  total: number;
  address: Address;
  createdAt: string;
  items: {
    productId: number;
    name: string;
    image: string;
    price: number;
    quantity: number;
    size: string;
    color: string;
    subtotal: number;
  }[];
}
