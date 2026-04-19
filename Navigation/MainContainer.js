import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Colors from '../assets/Colors/color';

import HomeScreen from './Screens/HomeScreen';
import ShoppingScreen from './Screens/ShoppingScreen';
import TrustedPeople from './Screens/TrustedPeople';
import CardScreen from './Screens/CartScreen';
import CaseScreen from './Screens/CaseScreen';
import CameraScreen from './Screens/CameraScreen';

const HomeName = 'Home';
const ShoppingName = 'Shop';
const TrustedPeopleName = 'Trusted People';
const CardScreenName = 'Cart';
const CaseScreenName = 'Case';

const Tab = createBottomTabNavigator();

export default function MainContainer() {
    return (
        <NavigationContainer>
            <Tab.Navigator
                initialRouteName={HomeName}
                screenOptions={({ route, navigation }) => ({
                    tabBarIcon: ({ focused, color, size }) => {
                        let iconName;
                        const rn = route.name;

                        if (rn === HomeName) {
                            iconName = focused ? 'home' : 'home-outline';
                        } else if (rn === ShoppingName) {
                            iconName = focused ? 'cart' : 'cart-outline';
                        } else if (rn === TrustedPeopleName) {
                            iconName = focused ? 'people' : 'people-outline';
                        } else if (rn === CardScreenName) {
                            iconName = focused ? 'card' : 'card-outline';
                        } else if (rn === CaseScreenName) {
                            iconName = focused ? 'briefcase' : 'briefcase-outline';
                        }

                        return (
                            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
                                <Ionicons name={iconName} size={focused ? size + 1 : size} color={color} />
                            </View>
                        );
                    },
                    tabBarActiveTintColor: Colors.primary,
                    tabBarInactiveTintColor: '#8b8b8b',
                    tabBarLabelStyle: {
                        fontSize: 11,
                        fontWeight: '600',
                        marginBottom: 4,
                        textAlign: 'center',
                        width: '100%',
                    },
                    tabBarIconStyle: {
                        marginTop: 4,
                    },
                    tabBarItemStyle: {
                        flex: 1,
                        paddingVertical: 4,
                        alignItems: 'center',
                        justifyContent: 'center',
                    },
                    tabBarStyle: {
                        height: 68,
                        paddingTop: 4,
                        paddingBottom: 6,
                        borderTopWidth: 0,
                        borderTopLeftRadius: 24,
                        borderTopRightRadius: 24,
                        backgroundColor: '#eeecec',
                        elevation: 18,
                        shadowColor: '#0f172a',
                        shadowOffset: { width: 0, height: -6 },
                        shadowOpacity: 0.08,
                        shadowRadius: 16,
                    },
                    tabBarBackground: () => <View style={styles.tabBarBackground} />,
                    tabBarHideOnKeyboard: true,
                    tabBarLabelPosition: 'below-icon',
                    headerTitleAlign: 'center',
                    headerStyle: { backgroundColor: Colors.primary },
                    headerTintColor: '#f6f3f3',
                    headerTitleStyle: { fontSize: 25, fontWeight: 'bold' },
                    headerRight: () => (
                        <TouchableOpacity style={{ marginRight: 15 }} onPress={() => navigation.navigate('Camera')}>
                            <Ionicons name="camera" size={28} color="white" />
                        </TouchableOpacity>
                    ),
                })}
            >
                <Tab.Screen
                    name={TrustedPeopleName}
                    component={TrustedPeople}
                    options={{
                        headerTitle: 'Trusted People',
                        tabBarLabel: 'People',
                    }}
                />
                <Tab.Screen
                    name={HomeName}
                    component={HomeScreen}
                    options={{ headerTitle: 'SheCurity' }}
                />
                <Tab.Screen
                    name={ShoppingName}
                    component={ShoppingScreen}
                    options={{ headerTitle: 'Shop' }}
                />
                <Tab.Screen
                    name={CardScreenName}
                    component={CardScreen}
                    options={{ headerTitle: 'Cart' }}
                />
                <Tab.Screen
                    name="Camera"
                    component={CameraScreen}
                    options={{ headerTitle: 'Camera', tabBarButton: () => null }}
                />
                <Tab.Screen
                    name={CaseScreenName}
                    component={CaseScreen}
                    options={{ headerTitle: 'Case Register' }}
                />
            </Tab.Navigator>
        </NavigationContainer>
    );
}

const styles = StyleSheet.create({
    tabBarBackground: {
        flex: 1,
        backgroundColor: '#f3f1f1',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
    },
    iconWrap: {
        minWidth: 44,
        minHeight: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 18,
    },
    iconWrapActive: {
        backgroundColor: '#f4f7f7',
    },
});
