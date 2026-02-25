import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import * as Notifications from 'expo-notifications';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { useAuthStore } from './src/context/store';
import { authAPI, notifAPI } from './src/services/api';
import MainNavigator from './src/navigation/MainNavigator';
import AuthNavigator from './src/navigation/AuthNavigator';
import { COLORS } from './src/utils/theme';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Configure Google Sign-In
// REPLACE with your Web Client ID from Firebase Console → Authentication → Sign-in method → Google
GoogleSignin.configure({
  webClientId: 'YOUR_WEB_CLIENT_ID.apps.googleusercontent.com',
  offlineAccess: true,
});

export default function App() {
  const { isAuthenticated, isLoading, setUser, setToken, setLoading } = useAuthStore();

  useEffect(() => {
    bootstrapApp();
  }, []);

  const bootstrapApp = async () => {
    try {
      // Check saved token for auto-login
      const savedToken = await SecureStore.getItemAsync('userToken');
      
      if (savedToken) {
        setToken(savedToken);
        // Fetch current user profile
        const response = await authAPI.getProfile();
        setUser(response.data.user);
        
        // Register push notification token
        await registerPushToken();
      }
    } catch (error) {
      // Token invalid or expired — user needs to login again
      await SecureStore.deleteItemAsync('userToken');
    } finally {
      setLoading(false);
    }
  };

  const registerPushToken = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status === 'granted') {
        const tokenData = await Notifications.getExpoPushTokenAsync();
        await notifAPI.registerToken(tokenData.data);
      }
    } catch (e) {
      console.log('Push token registration failed:', e);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
});
