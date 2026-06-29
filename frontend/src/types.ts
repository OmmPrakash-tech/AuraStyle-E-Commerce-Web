export interface Product {
  id: number;
  name: string;
  brand: string;
  price: number;
  description: string;
  details: string[];
  category: 'Apparel' | 'Accessories' | 'Footwear' | 'Tech';
  images: string[];
  sizes?: string[];
  colors?: { name: string; hex: string }[];
  rating: number;
  reviewCount: number;
  badge?: 'New' | 'Trending' | 'Limited' | 'Sale';
  aspectRatio: 'portrait' | 'square' | 'wide'; // For Masonry Layout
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
  sender: 'user' | 'stylist';
  text: string;
  timestamp: string;
  suggestedProducts?: number[]; // Product IDs recommended by AI
}

export type ActivePage = 'home' | 'shop' | 'details' | 'wishlist' | 'stylist' | 'profile' | 'admin';
