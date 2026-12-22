import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL, COLORS, SIZES } from '../config';
import { useToast } from '../context/ToastContext';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login } = useAuth();
  const navigation = useNavigation<any>();
  const { showToast } = useToast();

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    
    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed. Please check your credentials.');
      }

      await login(data.customer, data.token);
      showToast('Logged in successfully', 'success');
      navigation.navigate('MainTabs');
    } catch (err: any) {
      setError(err.message || 'An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.formContainer}>
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>Log in to access your orders, wishlist, and profile.</Text>

        {/* Demo Account Quick-Fill Buttons */}
        <View style={styles.demoBox}>
          <Text style={styles.demoLabel}>Demo Quick Fill:</Text>
          <View style={styles.demoRow}>
            <TouchableOpacity 
              style={styles.demoPill} 
              onPress={() => { setEmail('admin@avoapparel.com'); setPassword('AdminPassword123!'); }}
            >
              <Text style={styles.demoPillText}>🛡️ Admin</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.demoPill} 
              onPress={() => { setEmail('sphiwem715@gmail.com'); setPassword('Password123!'); }}
            >
              <Text style={styles.demoPillText}>👤 Customer</Text>
            </TouchableOpacity>
          </View>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput 
            style={styles.input}
            placeholder="hello@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput 
            style={styles.input}
            placeholder="••••••••"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        <TouchableOpacity 
          style={[styles.loginBtn, loading && styles.loginBtnDisabled]} 
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color={COLORS.background} /> : <Text style={styles.loginBtnText}>LOGIN</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('SignUp')} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>Don't have an account? Sign Up</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('MainTabs')} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>Continue as Guest</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center' },
  formContainer: { padding: SIZES.padding },
  title: { fontSize: 32, fontWeight: 'bold', color: COLORS.text, marginBottom: 6 },
  subtitle: { color: COLORS.textSecondary, marginBottom: 20, lineHeight: 20 },
  demoBox: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  demoLabel: { fontSize: 11, fontWeight: 'bold', color: COLORS.textSecondary, textTransform: 'uppercase' },
  demoRow: { flexDirection: 'row', gap: 8 },
  demoPill: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  demoPillText: { fontSize: 12, fontWeight: 'bold', color: COLORS.text },
  errorText: { color: COLORS.error, backgroundColor: '#ffebee', padding: 10, borderRadius: 5, marginBottom: 20 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: SIZES.small, fontWeight: 'bold', color: COLORS.text, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 14, fontSize: SIZES.font },
  loginBtn: { backgroundColor: COLORS.primary, padding: 15, borderRadius: 30, alignItems: 'center', marginTop: 10 },
  loginBtnDisabled: { opacity: 0.7 },
  loginBtnText: { color: COLORS.background, fontWeight: 'bold', fontSize: SIZES.medium },
  cancelBtn: { marginTop: 16, alignItems: 'center' },
  cancelBtnText: { color: COLORS.textSecondary, textDecorationLine: 'underline' }
});
