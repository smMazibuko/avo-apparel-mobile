import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { API_BASE_URL, COLORS, SIZES } from '../config';
import { useWishlist } from '../context/WishlistContext';

interface Product {
  productId: number;
  name: string;
  price: number;
  stockQuantity: number;
  categoryId: number;
  description?: string;
  imageUrl?: string;
}

type CategoryFilter = 'ALL' | 'TOPS' | 'OUTERWEAR' | 'CAPS';

const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=800";
const CATEGORIES: { id: CategoryFilter; name: string }[] = [
  { id: 'ALL', name: 'ALL' },
  { id: 'TOPS', name: 'TOPS' },
  { id: 'OUTERWEAR', name: 'OUTERWEAR' },
  { id: 'CAPS', name: 'CAPS' },
];

export default function ShopScreen() {
  const navigation = useNavigation<any>();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('ALL');

  const fetchProducts = useCallback(async (isPullToRefresh = false) => {
    if (!isPullToRefresh && products.length === 0) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/Products`);
      if (!res.ok) throw new Error(`Server returned status: ${res.status}`);
      
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError('Unable to connect to the store server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [products.length]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProducts(true);
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (p.description?.toLowerCase().includes(searchQuery.toLowerCase()));

    let matchesCategory = true;
    if (activeCategory === 'TOPS') {
      matchesCategory = p.categoryId === 2 || 
                        p.name.toLowerCase().includes('tee') || 
                        p.name.toLowerCase().includes('shirt') || 
                        p.name.toLowerCase().includes('top');
    } else if (activeCategory === 'OUTERWEAR') {
      matchesCategory = p.categoryId === 1 || 
                        p.name.toLowerCase().includes('hoodie') || 
                        p.name.toLowerCase().includes('jumper') || 
                        p.name.toLowerCase().includes('jacket');
    } else if (activeCategory === 'CAPS') {
      matchesCategory = p.categoryId === 3 || 
                        p.name.toLowerCase().includes('cap') || 
                        p.name.toLowerCase().includes('hat');
    }

    return matchesSearch && matchesCategory;
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.title}>Products</Text>
          <TouchableOpacity 
            style={styles.headerWishlistBtn}
            onPress={() => navigation.navigate('Wishlist')}
            activeOpacity={0.7}
          >
            <Image 
              source={require('../../assets/images/resources/heart.png')} 
              style={styles.headerWishlistIcon} 
              tintColor="#ffffff" 
            />
          </TouchableOpacity>
        </View>
        <TextInput 
          style={styles.searchInput}
          placeholder="Search products..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>
      
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity 
              key={cat.id} 
              style={[styles.filterBtn, activeCategory === cat.id && styles.filterBtnActive]}
              onPress={() => setActiveCategory(cat.id)}
            >
              <Text style={[styles.filterText, activeCategory === cat.id && styles.filterTextActive]}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {loading && !refreshing ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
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
        ) : filteredProducts.length === 0 ? (
          <Text style={styles.emptyText}>No products match your criteria.</Text>
        ) : (
          <View style={styles.grid}>
            {filteredProducts.map(product => {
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SIZES.padding, paddingBottom: 14, backgroundColor: COLORS.secondary },
  headerTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, marginTop: 20 },
  title: { fontSize: SIZES.extraLarge, fontWeight: 'bold', color: '#fff' },
  headerWishlistBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerWishlistIcon: { width: 18, height: 18 },
  searchInput: { backgroundColor: '#fff', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 8 },
  filterScroll: { paddingHorizontal: SIZES.padding, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: COLORS.border, maxHeight: 65 },
  filterBtn: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, marginRight: 10, backgroundColor: '#f0f0f0' },
  filterBtnActive: { backgroundColor: COLORS.primary },
  filterText: { color: COLORS.text, fontWeight: 'bold' },
  filterTextActive: { color: '#fff' },
  content: { flex: 1, padding: SIZES.padding },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingBottom: 30 },
  card: { width: '48%', marginBottom: 16, backgroundColor: '#f9f9f9', borderRadius: SIZES.radius, overflow: 'hidden' },
  cardImageContainer: { position: 'relative', width: '100%', height: 180 },
  cardImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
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
  heartIcon: {
    width: 15,
    height: 15,
  },
  cardInfo: { padding: 10 },
  productName: { fontSize: SIZES.font, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  productPrice: { fontSize: SIZES.small, color: COLORS.textSecondary },
  loader: { marginVertical: 40 },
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
  emptyText: { textAlign: 'center', marginTop: 40, color: COLORS.textSecondary },
});
