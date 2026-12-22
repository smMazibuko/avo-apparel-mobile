import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';

export interface CartItem {
  id: number;
  productId: number;
  name: string;
  brand: string;
  color: string;
  size: string;
  price: number;
  quantity: number;
  image: string;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: Omit<CartItem, "id">) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  itemCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);

  // Load from local storage when user logs in or out
  useEffect(() => {
    const loadCart = async () => {
      if (isAuthenticated && user?.id) {
        try {
          const userCartKey = `avo_cart_${user.id}`;
          const savedCart = await AsyncStorage.getItem(userCartKey);
          if (savedCart) {
            setItems(JSON.parse(savedCart));
          } else {
            // Check for unassigned legacy cart
            const legacyCart = await AsyncStorage.getItem("avo_cart");
            if (legacyCart) {
              setItems(JSON.parse(legacyCart));
              await AsyncStorage.setItem(userCartKey, legacyCart);
              await AsyncStorage.removeItem("avo_cart");
            } else {
              setItems([]);
            }
          }
        } catch (e) {
          console.error("Failed to parse cart data", e);
          setItems([]);
        }
      } else {
        // User logged out: clear cart
        setItems([]);
        AsyncStorage.removeItem("avo_cart").catch(() => {});
      }
    };
    loadCart();
  }, [isAuthenticated, user?.id]);

  // Save to user's storage whenever items change
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      AsyncStorage.setItem(`avo_cart_${user.id}`, JSON.stringify(items)).catch(e => 
        console.error("Failed to save cart", e)
      );
    }
  }, [items, isAuthenticated, user?.id]);

  const addToCart = (newItem: Omit<CartItem, "id">) => {
    if (!isAuthenticated) return;

    setItems((prev) => {
      // Check if exact same product variant is already in cart
      const existingItemIndex = prev.findIndex(
        (i) =>
          i.productId === newItem.productId &&
          i.size === newItem.size &&
          i.color === newItem.color,
      );

      if (existingItemIndex >= 0) {
        const newItems = [...prev];
        newItems[existingItemIndex].quantity += newItem.quantity;
        return newItems;
      }

      // Add new item with a generated local ID
      return [...prev, { ...newItem, id: Date.now() }];
    });
  };

  const removeFromCart = (id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateQuantity = (id: number, quantity: number) => {
    if (quantity < 1) return;
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item)),
    );
  };

  const clearCart = () => {
    setItems([]);
    if (user?.id) {
      AsyncStorage.removeItem(`avo_cart_${user.id}`).catch(() => {});
    }
    AsyncStorage.removeItem("avo_cart").catch(() => {});
  };

  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = items.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        itemCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
