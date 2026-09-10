import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ActivePage, CartItem, Product, StylistMessage } from "../types";

interface AuraState {
  // Navigation
  activePage: ActivePage;
  setActivePage: (page: ActivePage) => void;
  activeProductId: number | null;
  setActiveProductId: (id: number | null) => void;

  // Cart
  cart: CartItem[];
  addToCart: (
    product: Product,
    quantity: number,
    size?: string,
    color?: string,
  ) => void;
  removeFromCart: (id: number, size?: string, color?: string) => void;
  updateCartQuantity: (
    id: number,
    qty: number,
    size?: string,
    color?: string,
  ) => void;
  clearCart: () => void;

  // Wishlist
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isWishlisted: (id: number) => boolean;

  // Search state
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchHistory: string[];
  addSearchHistory: (query: string) => void;
  clearSearchHistory: () => void;
  isSearchActive: boolean;
  setSearchActive: (active: boolean) => void;

  // Stylist AI Messages
  stylistMessages: StylistMessage[];
  addStylistMessage: (message: StylistMessage) => void;
  isStylistTyping: boolean;
  setIsStylistTyping: (typing: boolean) => void;

  // Toast System
  toast: { message: string; type: "success" | "info" | "error" } | null;
  showToast: (message: string, type?: "success" | "info" | "error") => void;
  dismissToast: () => void;
}

export const useStore = create<AuraState>()(
  persist(
    (set, get) => ({
      // Navigation Defaults
      activePage: (window.location.hash.slice(1).split("/")[0] ||
        "home") as ActivePage,
      setActivePage: (page) => {
        set({ activePage: page });
        window.location.hash =
          page === "details" ? "details/" + get().activeProductId : page;
        // Smooth scroll to top on page change
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
      activeProductId: Number(window.location.hash.split("/")[1]) || null,
      setActiveProductId: (id) => {
        set({ activeProductId: id });
        if (get().activePage === "details")
          window.location.hash = "details/" + id;
      },

      // Cart Management
      cart: [],
      addToCart: (product, quantity, size, color) => {
        const existing = get()
          .cart.filter((i) => i.product.id === product.id)
          .reduce((n, i) => n + i.quantity, 0);
        if (
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          existing + quantity > product.stock
        )
          throw new Error("The requested quantity is unavailable.");

        set((state) => {
          const existingIndex = state.cart.findIndex(
            (item) =>
              item.product.id === product.id &&
              item.selectedSize === size &&
              item.selectedColor === color,
          );

          if (existingIndex > -1) {
            const newCart = [...state.cart];
            newCart[existingIndex] = {
              ...newCart[existingIndex],
              quantity: newCart[existingIndex].quantity + quantity,
            };
            return { cart: newCart };
          }

          return {
            cart: [
              ...state.cart,
              { product, selectedSize: size, selectedColor: color, quantity },
            ],
          };
        });
      },
      removeFromCart: (id, size, color) => {
        set((state) => ({
          cart: state.cart.filter(
            (item) =>
              !(
                item.product.id === id &&
                item.selectedSize === size &&
                item.selectedColor === color
              ),
          ),
        }));
      },
      updateCartQuantity: (id, qty, size, color) => {
        set((state) => ({
          cart: state.cart.map((item) =>
            item.product.id === id &&
            item.selectedSize === size &&
            item.selectedColor === color
              ? {
                  ...item,
                  quantity: Math.min(
                    item.product.stock,
                    Math.max(1, Math.trunc(qty)),
                  ),
                }
              : item,
          ),
        }));
      },
      clearCart: () => set({ cart: [] }),

      // Wishlist Management
      wishlist: [],
      toggleWishlist: (product) => {
        set((state) => {
          const exists = state.wishlist.some((item) => item.id === product.id);
          if (exists) {
            return {
              wishlist: state.wishlist.filter((item) => item.id !== product.id),
            };
          } else {
            return { wishlist: [...state.wishlist, product] };
          }
        });
      },
      isWishlisted: (id) => {
        return get().wishlist.some((item) => item.id === id);
      },

      // Search Engine
      searchQuery: "",
      setSearchQuery: (query) => set({ searchQuery: query }),
      searchHistory: [],
      addSearchHistory: (query) => {
        if (!query.trim()) return;
        set((state) => {
          const filtered = state.searchHistory.filter(
            (q) => q.toLowerCase() !== query.toLowerCase(),
          );
          return { searchHistory: [query, ...filtered].slice(0, 8) };
        });
      },
      clearSearchHistory: () => set({ searchHistory: [] }),
      isSearchActive: false,
      setSearchActive: (active) => set({ isSearchActive: active }),

      // Stylist Chat Engine
      stylistMessages: [
        {
          id: "welcome",
          sender: "stylist",
          text: "Welcome to AuraStyle. I am your personal AI fashion curator and stylist. Ask me anything about our collections, request curated outfits for specific occasions, or tell me your style preferences to personalize your store experience.",
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ],
      addStylistMessage: (message) =>
        set((state) => ({
          stylistMessages: [...state.stylistMessages, message],
        })),
      isStylistTyping: false,
      setIsStylistTyping: (typing) => set({ isStylistTyping: typing }),

      // Toast System Implementation
      toast: null,
      showToast: (message, type = "success") => {
        set({ toast: { message, type } });
        // Auto-dismiss after 3.5 seconds
        const existingTimeout = (window as any).__toastTimeout;
        if (existingTimeout) clearTimeout(existingTimeout);
        (window as any).__toastTimeout = setTimeout(() => {
          get().dismissToast();
        }, 3500);
      },
      dismissToast: () => {
        set({ toast: null });
      },
    }),
    {
      name: "aurastyle-shopping-v1",
      partialize: (state) => ({
        cart: state.cart,
        wishlist: state.wishlist,
        searchHistory: state.searchHistory,
      }),
    },
  ),
);

window.addEventListener("hashchange", () => {
  const [page, id] = window.location.hash.slice(1).split("/");
  useStore.setState({
    activePage: (page || "home") as ActivePage,
    activeProductId: Number(id) || null,
  });
});
