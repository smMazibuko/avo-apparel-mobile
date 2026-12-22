import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { API_BASE_URL } from "../config";

export interface WishlistItem {
  wishlistItemId: number;
  productId: number;
  productName: string;
  price: number;
  imageUrl?: string;
  categoryName?: string;
  categoryId?: number;
  stockQuantity: number;
  size?: string;
  colour?: string;
  addedAt?: string;
}

export interface WishlistProductInput {
  productId: number;
  name?: string;
  productName?: string;
  price: number;
  imageUrl?: string;
  categoryName?: string;
  categoryId?: number;
  stockQuantity?: number;
  size?: string;
  colour?: string;
}

interface WishlistContextType {
  wishlistItems: WishlistItem[];
  itemCount: number;
  isLoading: boolean;
  isInWishlist: (productId: number) => boolean;
  toggleWishlist: (product: WishlistProductInput) => Promise<boolean>;
  addToWishlist: (product: WishlistProductInput) => Promise<void>;
  removeFromWishlist: (productId: number) => Promise<void>;
  clearWishlist: () => void;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, token, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const getStorageKey = () => (isAuthenticated && user?.id ? `avo_wishlist_${user.id}` : "avo_wishlist");

  const loadWishlist = async () => {
    if (isAuthenticated && token) {
      setIsLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/wishlist`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          const items: WishlistItem[] = data.items || [];
          setWishlistItems(items);
          await AsyncStorage.setItem(getStorageKey(), JSON.stringify(items));
        } else {
          const saved = await AsyncStorage.getItem(getStorageKey());
          if (saved) setWishlistItems(JSON.parse(saved));
        }
      } catch (err) {
        console.warn("Failed to fetch wishlist from API on mobile, reading cache", err);
        const saved = await AsyncStorage.getItem(getStorageKey());
        if (saved) setWishlistItems(JSON.parse(saved));
      } finally {
        setIsLoading(false);
      }
    } else {
      try {
        const saved = await AsyncStorage.getItem("avo_wishlist");
        if (saved) setWishlistItems(JSON.parse(saved));
        else setWishlistItems([]);
      } catch {
        setWishlistItems([]);
      }
    }
  };

  useEffect(() => {
    loadWishlist();
  }, [isAuthenticated, user?.id, token]);

  const isInWishlist = (productId: number) => {
    return wishlistItems.some((item) => item.productId === productId);
  };

  const toggleWishlist = async (product: WishlistProductInput): Promise<boolean> => {
    const pId = product.productId;
    const isCurrentlyIn = isInWishlist(pId);
    const prodName = product.name || product.productName || "Streetwear item";

    if (isAuthenticated && token) {
      try {
        const res = await fetch(`${API_BASE_URL}/wishlist/toggle/${pId}`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          const items: WishlistItem[] = data.wishlist?.items || [];
          setWishlistItems(items);
          await AsyncStorage.setItem(getStorageKey(), JSON.stringify(items));
          if (data.isInWishlist) {
            showToast(`Saved to wishlist: ${prodName}`, "success");
            return true;
          } else {
            showToast(`Removed from wishlist: ${prodName}`, "info");
            return false;
          }
        }
      } catch (e) {
        console.warn("Failed to toggle wishlist via API on mobile, performing offline fallback", e);
      }
    }

    if (isCurrentlyIn) {
      const updated = wishlistItems.filter((item) => item.productId !== pId);
      setWishlistItems(updated);
      await AsyncStorage.setItem(getStorageKey(), JSON.stringify(updated));
      showToast(`Removed from wishlist`, "info");
      return false;
    } else {
      const newItem: WishlistItem = {
        wishlistItemId: Date.now(),
        productId: pId,
        productName: prodName,
        price: product.price,
        imageUrl: product.imageUrl,
        categoryName: product.categoryName,
        categoryId: product.categoryId,
        stockQuantity: product.stockQuantity ?? 10,
        size: product.size,
        colour: product.colour,
        addedAt: new Date().toISOString(),
      };
      const updated = [newItem, ...wishlistItems];
      setWishlistItems(updated);
      await AsyncStorage.setItem(getStorageKey(), JSON.stringify(updated));
      showToast(`Saved to wishlist!`, "success");
      return true;
    }
  };

  const addToWishlist = async (product: WishlistProductInput) => {
    if (!isInWishlist(product.productId)) {
      await toggleWishlist(product);
    }
  };

  const removeFromWishlist = async (productId: number) => {
    if (isAuthenticated && token) {
      try {
        const res = await fetch(`${API_BASE_URL}/wishlist/items/${productId}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          const items: WishlistItem[] = data.items || [];
          setWishlistItems(items);
          await AsyncStorage.setItem(getStorageKey(), JSON.stringify(items));
          showToast("Item removed from wishlist", "info");
          return;
        }
      } catch (e) {
        console.warn("Failed to remove item via API on mobile", e);
      }
    }

    const updated = wishlistItems.filter((item) => item.productId !== productId);
    setWishlistItems(updated);
    await AsyncStorage.setItem(getStorageKey(), JSON.stringify(updated));
    showToast("Item removed from wishlist", "info");
  };

  const clearWishlist = async () => {
    setWishlistItems([]);
    await AsyncStorage.removeItem(getStorageKey());
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        itemCount: wishlistItems.length,
        isLoading,
        isInWishlist,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        clearWishlist,
        refreshWishlist: loadWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}

