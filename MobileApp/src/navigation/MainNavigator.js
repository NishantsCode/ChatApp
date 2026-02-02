import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/main/HomeScreen';
import ChatScreen from '../screens/main/ChatScreen';
import ContactsScreen from '../screens/main/ContactsScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import EditProfileScreen from '../screens/main/EditProfileScreen';
import UpdatePasswordScreen from '../screens/main/UpdatePasswordScreen';
import SettingsScreen from '../screens/main/SettingsScreen';
import UserProfileScreen from '../screens/main/UserProfileScreen';
import { SCREEN_NAMES } from '../utils/constants';
import { colors } from '../styles/colors';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const HomeStack = () => (
  <Stack.Navigator>
    <Stack.Screen 
      name="HomeMain" 
      component={HomeScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen 
      name={SCREEN_NAMES.CHAT} 
      component={ChatScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen 
      name={SCREEN_NAMES.USER_PROFILE} 
      component={UserProfileScreen}
      options={{ headerShown: false }}
    />
  </Stack.Navigator>
);

const ContactsStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: {
        backgroundColor: colors.background,
      },
      headerTintColor: colors.text,
      headerTitleStyle: {
        fontWeight: 'bold',
      },
    }}
  >
    <Stack.Screen 
      name="ContactsMain" 
      component={ContactsScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen 
      name={SCREEN_NAMES.USER_PROFILE} 
      component={UserProfileScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen 
      name={SCREEN_NAMES.CHAT} 
      component={ChatScreen}
      options={{ headerShown: false }}
    />
  </Stack.Navigator>
);

const ProfileStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: {
        backgroundColor: colors.background,
      },
      headerTintColor: colors.text,
      headerTitleStyle: {
        fontWeight: 'bold',
      },
    }}
  >
    <Stack.Screen 
      name="ProfileMain" 
      component={ProfileScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen 
      name={SCREEN_NAMES.EDIT_PROFILE} 
      component={EditProfileScreen}
      options={{ title: 'Edit Profile' }}
    />
    <Stack.Screen 
      name="UpdatePassword" 
      component={UpdatePasswordScreen}
      options={{ title: 'Update Password' }}
    />
    <Stack.Screen 
      name={SCREEN_NAMES.SETTINGS} 
      component={SettingsScreen}
      options={{ title: 'Settings' }}
    />
  </Stack.Navigator>
);

const MainNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 8,
          height: 65,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarIconStyle: {
          marginBottom: 0,
        },
        headerShown: false,
      }}
    >
      <Tab.Screen 
        name={SCREEN_NAMES.HOME} 
        component={HomeStack}
        options={({ route }) => ({
          title: 'Chats',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons 
              name={focused ? 'chatbubbles' : 'chatbubbles-outline'} 
              size={24} 
              color={color}
            />
          ),
          tabBarStyle: ((route) => {
            const routeName = getFocusedRouteNameFromRoute(route) ?? 'HomeMain';
            
            if (routeName === SCREEN_NAMES.CHAT) {
              return { display: 'none' };
            }
            
            return {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              borderTopWidth: 1,
              paddingBottom: 8,
              paddingTop: 8,
              height: 65,
              elevation: 0,
            };
          })(route),
        })}
      />
      <Tab.Screen 
        name={SCREEN_NAMES.CONTACTS} 
        component={ContactsStack}
        options={{ 
          title: 'Calls',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons 
              name={focused ? 'call' : 'call-outline'} 
              size={24} 
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen 
        name={SCREEN_NAMES.PROFILE} 
        component={ProfileStack}
        options={{ 
          title: 'Profile',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons 
              name={focused ? 'person' : 'person-outline'} 
              size={24} 
              color={color}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default MainNavigator;
