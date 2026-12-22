import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useWishlist, WishlistItem } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { COLORS, SIZES } from '../config';

const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=800";

export default function WishlistScreen() {
  const navigation = useNavigation<any>();
  const { wishlistItems, isLoading, removeFromWishlist, clearWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const handleMoveToCart = (item: WishlistItem) => {
    if (item.stockQuantity <= 0) {
      showToast(`${item.productName} is currently sold out.`, 'error');
      return;
    }

    addToCart({
      productId: item.productId,
      name: item.productName,
      brand: "AVO Apparel",
      color: item.colour || "Standard",
      size: item.size || "M",
      price: item.price,
      quantity: 1,
      image: item.imageUrl || DEFAULT_IMAGE,
    });

    showToast(`Added to cart!`, 'success');
  };

  const renderWishlistItem = ({ item }: { item: WishlistItem }) => {
    const inStock = item.stockQuantity > 0;
    const imgUri = item.imageUrl || DEFAULT_IMAGE;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.9}
        onPress={() => navigation.navigate('ProductDetails', { id: item.productId })}
      >
        <Image source={{ uri: imgUri }} style={styles.cardImage} />

        <View style={styles.cardDetails}>
          <View style={styles.cardTopRow}>
            <Text style={styles.categoryBadge}>{item.categoryName || 'STREETWEAR'}</Text>
            <TouchableOpacity
              onPress={() => removeFromWishlist(item.productId)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.removeIconBtn}
            >
              <Text style={styles.removeIconText}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.productTitle} numberOfLines={2}>
            {item.productName}
          </Text>

          <Text style={styles.productPrice}>R {item.price.toFixed(2)}</Text>

          <View style={styles.actionRow}>
            <Text style={[styles.stockStatus, { color: inStock ? '#16a34a' : COLORS.error }]}>
              {inStock ? `${item.stockQuantity} in stock` : 'Sold out'}
            </Text>

            <TouchableOpacity
              style={[styles.moveBtn, !inStock && styles.moveBtnDisabled]}
              onPress={() => handleMoveToCart(item)}
              disabled={!inStock}
              activeOpacity={0.8}
            >
              <Text style={styles.moveBtnText}>{inStock ? 'Add to Cart' : 'Sold Out'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.7}
          >
            <Text style={styles.backBtnText}>‹</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerEyebrow}>VAULT</Text>
            <Text style={styles.headerTitle}>My Wishlist</Text>
          </View>
        </View>

        {wishlistItems.length > 0 && (
          <TouchableOpacity onPress={clearWishlist} style={styles.clearBtn} activeOpacity={0.7}>
            <Text style={styles.clearBtnText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Syncing saved drops...</Text>
        </View>
      ) : wishlistItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Image
              source={require('../../assets/images/resources/heart.png')}
              style={styles.emptyIcon}
              tintColor="#9ca3af"
            />
          </View>
          <Text style={styles.emptyTitle}>Your Wishlist is Empty</Text>
          <Text style={styles.emptySubtitle}>
            Save pieces from our curated drops to easily track stock levels and grab them on payday.
          </Text>
          <TouchableOpacity
            style={styles.exploreBtn}
            onPress={() => navigation.navigate('MainTabs', { screen: 'ShopTab' })}
            activeOpacity={0.85}
          >
            <Text style={styles.exploreBtnText}>EXPLORE THE DROP</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={wishlistItems}
          keyExtractor={(item) => String(item.wishlistItemId || item.productId)}
          renderItem={renderWishlistItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingTop: 54,
    paddingBottom: 16,
    paddingHorizontal: SIZES.padding,
    backgroundColor: COLORS.secondary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnText: {
    color: '#ffffff',
    fontSize: 28,
    lineHeight: 30,
    fontWeight: '300',
    marginTop: -2,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#93c5fd',
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: SIZES.extraLarge,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  clearBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  clearBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  listContent: {
    padding: SIZES.padding,
    paddingBottom: 40,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  cardImage: {
    width: 110,
    height: 130,
    resizeMode: 'cover',
    backgroundColor: '#0f172a',
  },
  cardDetails: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryBadge: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  removeIconBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeIconText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#64748b',
  },
  productTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginVertical: 4,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stockStatus: {
    fontSize: 11,
    fontWeight: '600',
  },
  moveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  moveBtnDisabled: {
    backgroundColor: '#cbd5e1',
  },
  moveBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyIcon: {
    width: 40,
    height: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  exploreBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 10,
    elevation: 2,
  },
  exploreBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
