import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { API_BASE_URL, COLORS, SIZES } from '../config';
import { useWishlist } from '../context/WishlistContext';

interface Product {
  productId: number;
  name: string;
  price: number;
  stockQuantity: number;
  categoryId: number;
  imageUrl?: string;
}

const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=800";

export default function HomeScreen({ navigation }: any) {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isInWishlist, toggleWishlist } = useWishlist();

  const fetchProducts = useCallback(async (isPullToRefresh = false) => {
    if (!isPullToRefresh && featuredProducts.length === 0) {
      setLoading(true);
    }
    setError(null);

    const attemptFetch = async (retriesLeft = 2): Promise<void> => {
      try {
        const res = await fetch(`${API_BASE_URL}/Products`);
        if (!res.ok) throw new Error(`Server returned status: ${res.status}`);
        
        const data = await res.json();
        if (data && Array.isArray(data)) {
          // Take top 4 pieces to display a balanced 2x2 grid
          setFeaturedProducts(data.slice(0, 4));
          setError(null);
        } else {
          setFeaturedProducts([]);
        }
      } catch (err: unknown) {
        if (retriesLeft > 0) {
          // Retry once after 1.5 seconds in case Azure was waking up from cold sleep
          await new Promise((resolve) => setTimeout(resolve, 1500));
          return attemptFetch(retriesLeft - 1);
        }
        console.error('Fetch error:', err);
        setError('Unable to load featured products.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };

    await attemptFetch();
  }, [featuredProducts.length]);

  // Initial load
  useEffect(() => {
    fetchProducts();
  }, []);

  // Refresh if empty when the user switches to this tab
  useFocusEffect(
    useCallback(() => {
      if (featuredProducts.length === 0 && !loading) {
        fetchProducts();
      }
    }, [featuredProducts.length, loading, fetchProducts])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchProducts(true);
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
    >
      <View style={styles.heroSection}>
        <Text style={styles.heroSubtitle}>AVO APPAREL</Text>
        <Text style={styles.heroTitle}>NEVER OVER</Text>
        <Text style={styles.heroText}>
          A curated collection of premium streetwear shapes designed for the modern, urban trendsetter.
        </Text>
        <TouchableOpacity
          style={styles.btn}
          onPress={() => navigation.navigate('ShopTab')}
          activeOpacity={0.85}
        >
          <Text style={styles.btnText}>SHOP COLLECTION</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.collectionSection}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>The Collection</Text>
            <Text style={styles.sectionDesc}>Discover our latest drops.</Text>
          </View>
          <TouchableOpacity 
            style={styles.wishlistPillBtn}
            onPress={() => navigation.navigate('Wishlist')}
            activeOpacity={0.7}
          >
            <Image 
              source={require('../../assets/images/resources/heart.png')} 
              style={styles.wishlistPillIcon} 
              tintColor={COLORS.primary} 
            />
            <Text style={styles.wishlistPillText}>Wishlist</Text>
          </TouchableOpacity>
        </View>

        {loading && !refreshing ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loaderText}>Loading featured collection...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryBtn} 
              onPress={() => fetchProducts()}
              activeOpacity={0.8}
            >
              <Text style={styles.retryBtnText}>Retry Connection</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid}>
            {featuredProducts.map((product) => {
              const inWishlist = isInWishlist(product.productId);

              return (
                <TouchableOpacity 
                  key={product.productId} 
                  style={styles.card} 
                  onPress={() => navigation.navigate('ProductDetails', { id: product.productId })}
                  activeOpacity={0.9}
                >
                  <View style={styles.cardImageContainer}>
                    <Image source={{ uri: product.imageUrl || DEFAULT_IMAGE }} style={styles.cardImage} />
                    <TouchableOpacity
                      style={[styles.heartBtn, inWishlist && styles.heartBtnActive]}
                      onPress={() => toggleWishlist({
                        productId: product.productId,
                        name: product.name,
                        price: product.price,
                        imageUrl: product.imageUrl,
                        categoryId: product.categoryId,
                        stockQuantity: product.stockQuantity,
                      })}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      activeOpacity={0.8}
                    >
                      <Image
                        source={require('../../assets/images/resources/heart.png')}
                        style={[
                          styles.heartIcon,
                          { tintColor: inWishlist ? '#ffffff' : '#1e293b' }
                        ]}
                      />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.productName} numberOfLines={1}>{product.name}</Text>
                    <Text style={styles.productPrice}>R {product.price.toFixed(2)}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  heroSection: {
    backgroundColor: COLORS.secondary,
    padding: SIZES.padding * 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 350,
  },
  heroSubtitle: { color: COLORS.accent, fontSize: SIZES.small, fontWeight: 'bold', letterSpacing: 2, marginBottom: 5 },
  heroTitle: { color: '#ffffff', fontSize: 36, fontWeight: '900', letterSpacing: 1, marginBottom: 15, textAlign: 'center' },
  heroText: { color: '#e5e7eb', fontSize: SIZES.font, textAlign: 'center', lineHeight: 22, marginBottom: 25 },
  btn: { backgroundColor: '#ffffff', paddingVertical: 12, paddingHorizontal: 25, borderRadius: 25 },
  btnText: { color: COLORS.secondary, fontWeight: 'bold', fontSize: SIZES.font },
  collectionSection: { padding: SIZES.padding },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  sectionTitle: { fontSize: SIZES.extraLarge, fontWeight: 'bold', color: COLORS.text },
  sectionDesc: { color: COLORS.textSecondary, fontSize: SIZES.font, marginTop: 4 },
  wishlistPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  wishlistPillIcon: { width: 14, height: 14, marginRight: 6 },
  wishlistPillText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '48%', marginBottom: 15, backgroundColor: '#f9f9f9', borderRadius: SIZES.radius, overflow: 'hidden' },
  cardImageContainer: { position: 'relative', width: '100%', height: 160 },
  cardImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  heartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  heartBtnActive: {
    backgroundColor: '#ef4444',
  },
  heartIcon: { width: 14, height: 14 },
  cardInfo: { padding: 10 },
  productName: { fontSize: SIZES.font, fontWeight: 'bold', color: COLORS.text, marginBottom: 5 },
  productPrice: { fontSize: SIZES.small, color: COLORS.textSecondary },
  loaderWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  loaderText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 14,
  },
  errorText: { color: COLORS.error, textAlign: 'center', fontSize: 14 },
  retryBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
