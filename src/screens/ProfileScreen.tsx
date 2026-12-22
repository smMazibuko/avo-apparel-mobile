import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useNavigation } from '@react-navigation/native';
import { API_BASE_URL, COLORS, SIZES } from '../config';

interface OrderItem {
  orderItemId: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  imageUrl?: string;
}

interface Order {
  orderId: number;
  orderDate: string;
  status: string;
  totalAmount: number;
  shippingAddress?: string;
  items: OrderItem[];
}

export default function ProfileScreen() {
  const { user, token, isAuthenticated, logout } = useAuth();
  const { itemCount: wishlistCount } = useWishlist();
  const navigation = useNavigation<any>();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [showOrders, setShowOrders] = useState(false);

  const isAdmin = user?.email?.toLowerCase() === 'admin@avoapparel.com' || user?.email?.toLowerCase() === 'sphiwem715@gmail.com';

  const fetchMyOrders = async () => {
    if (!token) return;
    setLoadingOrders(true);
    setShowOrders(true);
    try {
      const res = await fetch(`${API_BASE_URL}/orders/my-orders`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to load orders');
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingOrders(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.unauthContainer}>
        <View style={styles.iconContainer}>
          <Image 
            source={require('../../assets/images/resources/user.png')} 
            style={styles.largeIcon} 
            tintColor="#6b7280"
          />
        </View>
        <Text style={styles.unauthTitle}>Join AVO Apparel</Text>
        <Text style={styles.unauthSubtitle}>Sign in to view your profile, track orders, and save your favorite items.</Text>
        
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => navigation.navigate('Login')}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryButtonText}>Sign In / Register</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.authContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.headerSection}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{user?.name ? user.name[0].toUpperCase() : 'U'}</Text>
        </View>
        <Text style={styles.userName}>{user?.name || 'Streetwear Enthusiast'}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
        {isAdmin && (
          <View style={styles.adminBadge}>
            <Text style={styles.adminBadgeText}>🛡️ STORE ADMINISTRATOR</Text>
          </View>
        )}
      </View>

      <View style={styles.menuSection}>
        <Text style={styles.sectionHeading}>My Activity</Text>

        {/* Wishlist Link */}
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigation.navigate('Wishlist')}
          activeOpacity={0.7}
        >
          <View style={styles.menuItemLeft}>
            <Image 
              source={require('../../assets/images/resources/heart.png')} 
              style={styles.menuItemIcon} 
              tintColor={COLORS.primary} 
            />
            <Text style={styles.menuItemText}>My Saved Wishlist</Text>
          </View>
          {wishlistCount > 0 ? (
            <View style={styles.menuItemBadge}>
              <Text style={styles.menuItemBadgeText}>{wishlistCount}</Text>
            </View>
          ) : (
            <Text style={styles.menuChevron}>&rsaquo;</Text>
          )}
        </TouchableOpacity>

        {/* Orders dropdown toggle */}
        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => {
            if (!showOrders) fetchMyOrders();
            else setShowOrders(false);
          }}
          activeOpacity={0.7}
        >
          <View style={styles.menuItemRow}>
            <Text style={styles.menuItemText}>📦 Order History</Text>
            <Text style={styles.menuChevron}>{showOrders ? '▲' : '▼'}</Text>
          </View>
        </TouchableOpacity>

        {showOrders && (
          <View style={styles.ordersContainer}>
            {loadingOrders ? (
              <ActivityIndicator color={COLORS.primary} style={{ padding: 20 }} />
            ) : orders.length === 0 ? (
              <View style={styles.emptyOrders}>
                <Text style={styles.emptyOrdersText}>No past orders found.</Text>
                <TouchableOpacity onPress={() => navigation.navigate('ShopTab')} style={styles.shopNowBtn}>
                  <Text style={styles.shopNowBtnText}>Browse Collection</Text>
                </TouchableOpacity>
              </View>
            ) : (
              orders.map((order) => {
                const totalItems = order.items ? order.items.reduce((sum, i) => sum + i.quantity, 0) : 0;
                return (
                  <View key={order.orderId} style={styles.orderCard}>
                    <View style={styles.orderCardHeader}>
                      <Text style={styles.orderIdText}>Order #{order.orderId}</Text>
                      <View style={[styles.statusPill, getStatusStyle(order.status)]}>
                        <Text style={styles.statusPillText}>{order.status}</Text>
                      </View>
                    </View>
                    <Text style={styles.orderDateText}>{formatDate(order.orderDate)} &bull; {totalItems} item{totalItems !== 1 ? 's' : ''}</Text>
                    <Text style={styles.orderTotalText}>R {order.totalAmount.toFixed(2)}</Text>
                  </View>
                );
              })
            )}
          </View>
        )}

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('ShopTab')}>
          <Text style={styles.menuItemText}>Shop Streetwear Catalog</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('CartTab')}>
          <Text style={styles.menuItemText}>Shopping Cart</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={styles.logoutButton}
        onPress={logout}
        activeOpacity={0.8}
      >
        <Text style={styles.logoutButtonText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function getStatusStyle(status: string) {
  switch (status.toLowerCase()) {
    case 'delivered':
      return { backgroundColor: '#dcfce7' };
    case 'shipped':
      return { backgroundColor: '#dbeafe' };
    case 'processing':
      return { backgroundColor: '#fef3c7' };
    case 'cancelled':
      return { backgroundColor: '#fee2e2' };
    default:
      return { backgroundColor: '#f1f5f9' };
  }
}

const styles = StyleSheet.create({
  unauthContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#ffffff',
  },
  iconContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  largeIcon: {
    width: 44,
    height: 44,
  },
  unauthTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 10,
    textAlign: 'center',
  },
  unauthSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  primaryButton: {
    backgroundColor: '#111827',
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 30,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  authContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  headerSection: {
    backgroundColor: COLORS.secondary,
    paddingTop: 60,
    paddingBottom: 36,
    alignItems: 'center',
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 13,
    color: '#cbd5e1',
  },
  adminBadge: {
    marginTop: 10,
    backgroundColor: '#10b981',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  adminBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  menuSection: {
    padding: 24,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 14,
  },
  menuItem: {
    backgroundColor: '#ffffff',
    padding: 18,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemIcon: {
    width: 18,
    height: 18,
    marginRight: 12,
  },
  menuItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
  },
  menuChevron: {
    fontSize: 18,
    color: '#9ca3af',
  },
  menuItemBadge: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  menuItemBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  ordersContainer: {
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  emptyOrders: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
  },
  emptyOrdersText: {
    color: '#6b7280',
    marginBottom: 10,
    fontSize: 14,
  },
  shopNowBtn: {
    backgroundColor: '#000000',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  shopNowBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  orderCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  orderCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  orderIdText: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#111827',
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#111827',
    textTransform: 'uppercase',
  },
  orderDateText: {
    color: '#6b7280',
    fontSize: 12,
    marginBottom: 4,
  },
  orderTotalText: {
    fontWeight: 'bold',
    fontSize: 15,
    color: '#111827',
  },
  logoutButton: {
    marginTop: 10,
    marginBottom: 40,
    marginHorizontal: 24,
    backgroundColor: '#fee2e2',
    paddingVertical: 16,
    borderRadius: 32,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '700',
  }
});
