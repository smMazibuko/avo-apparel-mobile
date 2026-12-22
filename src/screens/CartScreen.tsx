import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useCart } from '../context/CartContext';
import { API_BASE_URL, COLORS, SIZES } from '../config';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function CartScreen() {
  const { items, updateQuantity, removeFromCart, subtotal, clearCart } = useCart();
  const { user, token, isAuthenticated } = useAuth();
  const navigation = useNavigation<any>();
  const { showToast } = useToast();

  const [checkingOut, setCheckingOut] = useState(false);
  const [isCheckoutModalVisible, setIsCheckoutModalVisible] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<any | null>(null);

  const handleOpenCheckoutModal = () => {
    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please log in to proceed to checkout.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log In', onPress: () => navigation.navigate('Login') }
      ]);
      return;
    }

    setConfirmedOrder(null);
    setIsCheckoutModalVisible(true);
  };

  const processOrder = async () => {
    if (!token) return;
    setCheckingOut(true);
    try {
      const res = await fetch(`${API_BASE_URL}/orders/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          shippingAddress: user?.address || 'Standard Express Courier Delivery (Pretoria / Gauteng)',
          paymentMethod: 'Credit / Debit Card',
          items: items.map(item => ({
            productId: item.productId,
            quantity: item.quantity
          }))
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        let errorMsg = errorData.message;
        if (!errorMsg && errorData.errors) {
          errorMsg = Object.values(errorData.errors).flat().join(' ');
        }
        throw new Error(errorMsg || 'Failed to complete checkout');
      }

      const orderData = await res.json();
      setConfirmedOrder(orderData);
      clearCart();
      showToast('Order confirmed!', 'success');
    } catch (err: any) {
      Alert.alert('Checkout Error', err.message || 'An error occurred while creating your order.');
    } finally {
      setCheckingOut(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <View style={[styles.container, styles.emptyContainer]}>
        <Text style={styles.emptyTitle}>Your Cart</Text>
        <Text style={styles.emptyText}>Please log in to view your shopping cart.</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.btnText}>Log In</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (items.length === 0 && !isCheckoutModalVisible) {
    return (
      <View style={[styles.container, styles.emptyContainer]}>
        <Text style={styles.emptyTitle}>Your cart is empty</Text>
        <Text style={styles.emptyText}>Looks like you haven't added anything yet.</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('ShopTab')}>
          <Text style={styles.btnText}>Start Shopping</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const shippingAddress = user?.address || 'Standard Courier Delivery (Pretoria / Gauteng)';
  const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Cart ({items.length})</Text>
      </View>
      
      <ScrollView style={styles.content}>
        {items.map((item) => (
          <View key={item.id} style={styles.cartItem}>
            <Image source={{ uri: item.image }} style={styles.itemImage} />
            <View style={styles.itemDetails}>
              <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.itemMeta}>Size: {item.size} | Color: {item.color}</Text>
              <Text style={styles.itemPrice}>R {item.price.toFixed(2)}</Text>
              
              <View style={styles.itemActions}>
                <View style={styles.quantity}>
                  <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity - 1)} style={styles.qBtn}>
                    <Text style={styles.qBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.qValue}>{item.quantity}</Text>
                  <TouchableOpacity onPress={() => updateQuantity(item.id, item.quantity + 1)} style={styles.qBtn}>
                    <Text style={styles.qBtnText}>+</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={() => removeFromCart(item.id)}>
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalPrice}>R {subtotal.toFixed(2)}</Text>
        </View>
        <TouchableOpacity 
          style={styles.checkoutBtn} 
          onPress={handleOpenCheckoutModal}
          activeOpacity={0.85}
        >
          <Text style={styles.checkoutBtnText}>Checkout & Pay</Text>
        </TouchableOpacity>
      </View>

      {/* ====================================================
          PRETTY STREETWEAR CHECKOUT & CONFIRMATION MODAL
      ==================================================== */}
      <Modal
        visible={isCheckoutModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!checkingOut) setIsCheckoutModalVisible(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContainer}>
            {/* Close Icon */}
            {!checkingOut && (
              <TouchableOpacity
                style={styles.modalCloseIcon}
                onPress={() => setIsCheckoutModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            )}

            {confirmedOrder ? (
              /* Success / Order Confirmed View */
              <View style={styles.modalBody}>
                <View style={styles.successIconCircle}>
                  <Text style={styles.successEmoji}>🎉</Text>
                </View>

                <Text style={styles.modalTitle}>Order Confirmed!</Text>
                <Text style={styles.modalSubtitle}>
                  Order <Text style={styles.boldText}>#{confirmedOrder.orderId}</Text> has been successfully placed and is now being packaged at the AVO Atelier.
                </Text>

                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Total Paid</Text>
                    <Text style={styles.summaryHighlightPrice}>
                      R {confirmedOrder.totalAmount?.toFixed(2) || subtotal.toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Payment</Text>
                    <Text style={styles.summaryValue}>Card Authorization</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Delivery</Text>
                    <Text style={styles.summaryValue} numberOfLines={1}>
                      Standard Express (Pretoria)
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.modalPrimaryBtn}
                  onPress={() => {
                    setIsCheckoutModalVisible(false);
                    navigation.navigate('ProfileTab');
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.modalPrimaryBtnText}>VIEW ORDER IN PROFILE</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => {
                    setIsCheckoutModalVisible(false);
                    navigation.navigate('ShopTab');
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSecondaryBtnText}>CONTINUE SHOPPING</Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* Review & Confirm View */
              <View style={styles.modalBody}>
                <View style={styles.badgeCircle}>
                  <Text style={styles.badgeEmoji}>🛍️</Text>
                </View>

                <Text style={styles.modalTitle}>Confirm Checkout</Text>
                <Text style={styles.modalSubtitle}>
                  Review your drop order summary before final payment authorization.
                </Text>

                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Items in Bag</Text>
                    <Text style={styles.summaryValue}>
                      {totalItemCount} {totalItemCount === 1 ? 'piece' : 'pieces'} ({items.length} styles)
                    </Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Payment Method</Text>
                    <View style={styles.pillBadge}>
                      <Text style={styles.pillBadgeText}>💳 Credit / Debit Card</Text>
                    </View>
                  </View>

                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryLabel}>Delivery Address</Text>
                    <Text style={styles.summaryAddressText} numberOfLines={2}>
                      📍 {shippingAddress}
                    </Text>
                  </View>

                  <View style={[styles.summaryRow, styles.summaryTotalDivider]}>
                    <Text style={styles.summaryTotalLabel}>Total Due</Text>
                    <Text style={styles.summaryTotalPrice}>
                      R {subtotal.toFixed(2)}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.modalPrimaryBtn, checkingOut && styles.btnDisabled]}
                  onPress={processOrder}
                  disabled={checkingOut}
                  activeOpacity={0.85}
                >
                  {checkingOut ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Text style={styles.modalPrimaryBtnText}>
                      PLACE ORDER • R {subtotal.toFixed(2)}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => setIsCheckoutModalVisible(false)}
                  disabled={checkingOut}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSecondaryBtnText}>CANCEL</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  emptyContainer: { justifyContent: 'center', alignItems: 'center', padding: SIZES.padding },
  emptyTitle: { fontSize: SIZES.large, fontWeight: 'bold', color: COLORS.text, marginBottom: 10 },
  emptyText: { color: COLORS.textSecondary, marginBottom: 20 },
  header: { padding: SIZES.padding, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  title: { fontSize: SIZES.extraLarge, fontWeight: 'bold', color: COLORS.text },
  content: { flex: 1, padding: SIZES.padding },
  cartItem: { flexDirection: 'row', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingBottom: 20 },
  itemImage: { width: 80, height: 80, borderRadius: 8, backgroundColor: '#000' },
  itemDetails: { flex: 1, marginLeft: 15, justifyContent: 'space-between' },
  itemName: { fontSize: SIZES.medium, fontWeight: 'bold', color: COLORS.text },
  itemMeta: { color: COLORS.textSecondary, fontSize: 12 },
  itemPrice: { fontSize: SIZES.medium, fontWeight: 'bold', color: COLORS.primary },
  itemActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  quantity: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: 15 },
  qBtn: { width: 30, height: 30, justifyContent: 'center', alignItems: 'center' },
  qBtnText: { fontSize: 16, fontWeight: 'bold', color: COLORS.text },
  qValue: { paddingHorizontal: 10, fontSize: 14, color: COLORS.text },
  removeText: { color: COLORS.error, fontSize: 12 },
  footer: { padding: SIZES.padding, borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.background },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  totalLabel: { fontSize: SIZES.large, color: COLORS.textSecondary },
  totalPrice: { fontSize: SIZES.large, fontWeight: 'bold', color: COLORS.text },
  checkoutBtn: { backgroundColor: COLORS.secondary, padding: 15, borderRadius: 25, alignItems: 'center' },
  btnDisabled: { opacity: 0.6 },
  checkoutBtnText: { color: COLORS.background, fontWeight: 'bold', fontSize: SIZES.medium },
  btn: { backgroundColor: COLORS.primary, paddingVertical: 12, paddingHorizontal: 25, borderRadius: 25 },
  btnText: { color: COLORS.background, fontWeight: 'bold' },

  /* Modal Styles */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 5, 5, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalCloseIcon: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  modalCloseText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#64748b',
  },
  modalBody: {
    alignItems: 'center',
  },
  badgeCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#eef2ff',
    borderWidth: 1,
    borderColor: '#c7d2fe',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  badgeEmoji: {
    fontSize: 26,
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  successEmoji: {
    fontSize: 28,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
    marginBottom: 6,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  boldText: {
    fontWeight: '700',
    color: '#0f172a',
  },
  summaryCard: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryCol: {
    flexDirection: 'column',
    gap: 4,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  summaryAddressText: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 16,
  },
  pillBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  pillBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  summaryTotalDivider: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 12,
    marginTop: 4,
  },
  summaryTotalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryTotalPrice: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
  },
  summaryHighlightPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: '#16a34a',
  },
  modalPrimaryBtn: {
    width: '100%',
    backgroundColor: '#0f172a',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  modalPrimaryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  modalSecondaryBtn: {
    width: '100%',
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalSecondaryBtnText: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
});
