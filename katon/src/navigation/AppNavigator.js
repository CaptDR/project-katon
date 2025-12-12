import React, { useContext } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from 'react-native-paper';

import { AuthContext } from '../context/AuthContext';
import LoginScreen from '../screens/LoginScreen';
import ScanScreen from '../screens/warga/ScanScreen';
import HistoryScreen from '../screens/warga/HistoryScreen';
import AdminListScreen from '../screens/admin/AdminListScreen';
import AdminMapScreen from '../screens/admin/AdminMapScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Stack for Warga Tab (Header styling)
const WargaNavigator = () => {
  const { logout } = useContext(AuthContext);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if (route.name === 'Scan') iconName = 'camera-iris';
          else if (route.name === 'History') iconName = 'history';
          return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#00695C',
        tabBarInactiveTintColor: 'gray',
        headerRight: () => (
          <Button onPress={logout} icon="logout" compact textColor="#E64A19">
            Keluar
          </Button>
        ),
        headerTintColor: '#00695C',
        headerTitleStyle: { fontWeight: 'bold' }
      })}
    >
      <Tab.Screen name="Scan" component={ScanScreen} options={{ title: 'Lapor Sampah' }} />
      <Tab.Screen name="History" component={HistoryScreen} options={{ title: 'Riwayat' }} />
    </Tab.Navigator>
  );
};

// Stack for Admin Tab
const AdminNavigator = () => {
  const { logout } = useContext(AuthContext);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if (route.name === 'AdminList') iconName = 'format-list-bulleted';
          else if (route.name === 'AdminMap') iconName = 'map-marker-radius';
          return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#00695C',
        tabBarInactiveTintColor: 'gray',
        headerRight: () => (
          <Button onPress={logout} icon="logout" compact textColor="#E64A19">
            Keluar
          </Button>
        ),
        headerTintColor: '#00695C',
      })}
    >
      <Tab.Screen name="AdminList" component={AdminListScreen} options={{ title: 'Daftar Laporan' }} />
      <Tab.Screen name="AdminMap" component={AdminMapScreen} options={{ title: 'Peta Sebaran' }} />
    </Tab.Navigator>
  );
};

export default function AppNavigator() {
  const { user, userRole, loading } = useContext(AuthContext);

  if (loading) return null; // Or Splash Screen

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : userRole === 'admin' ? (
          <Stack.Screen name="AdminDashboard" component={AdminNavigator} />
        ) : (
          <Stack.Screen name="WargaDashboard" component={WargaNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}