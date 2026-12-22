import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { API_BASE_URL, COLORS, SIZES } from '../config';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface Product {
  productId: number;
  name: string;
  price: number;
  stockQuantity: number;
  categoryId: number;
  colour?: string;
  size?: string;
  description?: string;
  imageUrl?: string;
}

const DEFAULT_IMAGE = "https://via.placeholder.com/300";

export default function ProductDetailsScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { id } = route.params;
  
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/Products/${id}`);
        if (!res.ok) {
          if (res.status === 404) throw new Error('Product not found.');
          throw new Error(`Server returned status: ${res.status}`);
        }
        const data = await res.json();
        setProduct(data);
      } catch (err: any) {
        setError(err.message || 'An error occurred');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;

    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please log in to add items to your cart.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log In', onPress: () => navigation.navigate('Login') }
      ]);
      return;
    }
    
    addToCart({
      productId: product.productId,
      name: product.name,
      brand: "AVO Apparel",
      color: product.colour || "Standard",
      size: product.size || "M",
      price: product.price,
      quantity: quantity,
      image: product.imageUrl || DEFAULT_IMAGE
    });
    showToast(`Added ${quantity} ${product.name} to cart`, 'success');
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  if (error || !product) return (
    <View style={styles.center}>
      <Text style={styles.errorText}>{error || 'Product not found.'}</Text>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.btn}><Text style={styles.btnText}>Go Back</Text></TouchableOpacity>
    </View>
  );

  const inWishlist = isInWishlist(product.productId);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.imageContainer}>
        <Image source={{ uri: product.imageUrl || DEFAULT_IMAGE }} style={styles.image} />
        <TouchableOpacity 
          style={[styles.floatingHeartBtn, inWishlist && styles.floatingHeartBtnActive]}
          onPress={() => toggleWishlist({
            productId: product.productId,
            name: product.name,
            price: product.price,
            imageUrl: product.imageUrl,
            categoryId: product.categoryId,
            stockQuantity: product.stockQuantity,
            size: product.size,
            colour: product.colour,
          })}
          activeOpacity={0.8}
        >
          <Image 
            source={require('../../assets/images/resources/heart.png')} 
            style={[styles.floatingHeartIcon, { tintColor: inWishlist ? '#ffffff' : '#1e293b' }]} 
          />
        </TouchableOpacity>
      </View>
      
      <View style={styles.content}>
        <Text style={styles.title}>{product.name}</Text>
        <Text style={styles.price}>R {product.price.toFixed(2)}</Text>
        
        <View style={styles.meta}>
          <Text style={[styles.stock, { color: product.stockQuantity > 0 ? '#16a34a' : COLORS.error }]}>
            {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of stock'}
          </Text>
          <Text>Color: {product.colour || 'Standard'}</Text>
          <Text>Size: {product.size || 'M'}</Text>
        </View>

        <Text style={styles.descTitle}>Description</Text>
        <Text style={styles.desc}>{product.description || 'Premium heavyweight streetwear piece designed and crafted for durability and comfort.'}</Text>

        <View style={styles.actions}>
          {product.stockQuantity > 0 ? (
            <>
              <View style={styles.quantitySelector}>
                <TouchableOpacity onPress={() => setQuantity(q => Math.max(1, q - 1))} style={styles.qBtn}><Text style={styles.qBtnText}>-</Text></TouchableOpacity>
                <Text style={styles.qText}>{quantity}</Text>
                <TouchableOpacity onPress={() => setQuantity(q => Math.min(product.stockQuantity, q + 1))} style={styles.qBtn}><Text style={styles.qBtnText}>+</Text></TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.addBtn} onPress={handleAddToCart} activeOpacity={0.85}>
                <Text style={styles.addBtnText}>Add to Cart</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.soldOutBanner}>
              <Text style={styles.soldOutText}>Item Sold Out - Saved in Vault</Text>
            </View>
          )}

          <TouchableOpacity 
            style={[styles.wishlistActionBtn, inWishlist && styles.wishlistActionBtnActive]}
            onPress={() => toggleWishlist({
              productId: product.productId,
              name: product.name,
              price: product.price,
              imageUrl: product.imageUrl,
              categoryId: product.categoryId,
              stockQuantity: product.stockQuantity,
              size: product.size,
              colour: product.colour,
            })}
            activeOpacity={0.85}
          >
            <Image
              source={require('../../assets/images/resources/heart.png')}
              style={[
                styles.wishlistActionIcon,
                { tintColor: inWishlist ? '#ef4444' : COLORS.text }
              ]}
            />
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  imageContainer: { position: 'relative', width: '100%', height: 350 },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  floatingHeartBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  floatingHeartBtnActive: {
    backgroundColor: '#ef4444',
  },
  floatingHeartIcon: { width: 20, height: 20 },
  content: { padding: SIZES.padding },
  title: { fontSize: SIZES.extraLarge, fontWeight: 'bold', color: COLORS.text, marginBottom: 5 },
  price: { fontSize: SIZES.large, color: COLORS.textSecondary, marginBottom: 15 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  stock: { fontWeight: 'bold' },
  descTitle: { fontSize: SIZES.medium, fontWeight: 'bold', marginBottom: 10 },
  desc: { color: COLORS.textSecondary, lineHeight: 22, marginBottom: 30 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  quantitySelector: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: 25 },
  qBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  qBtnText: { fontSize: 20, fontWeight: 'bold' },
  qText: { paddingHorizontal: 12, fontSize: 16 },
  addBtn: { flex: 1, backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: 25, alignItems: 'center' },
  addBtnText: { color: COLORS.background, fontWeight: 'bold', fontSize: 15 },
  wishlistActionBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  wishlistActionBtnActive: {
    backgroundColor: '#fee2e2',
    borderColor: '#fca5a5',
  },
  wishlistActionIcon: { width: 20, height: 20 },
  soldOutBanner: {
    flex: 1,
    backgroundColor: '#fee2e2',
    paddingVertical: 14,
    borderRadius: 25,
    alignItems: 'center',
  },
  soldOutText: { color: COLORS.error, fontWeight: 'bold', fontSize: 13 },
  errorText: { color: COLORS.error, fontSize: 16, marginBottom: 15 },
  btn: { backgroundColor: COLORS.primary, padding: 10, borderRadius: 5 },
  btnText: { color: COLORS.background },
});
