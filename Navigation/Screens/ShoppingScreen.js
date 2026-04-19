import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button, Card } from 'react-native-paper';
import { AntDesign, Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Constants from 'expo-constants';
import Colors from '../../assets/Colors/color';
import fallbackProducts from '../../assets/data/products.json';

const fallbackProductImages = {
  pepperSpray: require('../../assets/products/pepper-sprays.jpg'),
  soundAlarm: require('../../assets/products/sound-alarm.jpg'),
  tacticalFlashlight: require('../../assets/products/tactical-flashlight.jpg'),
  smartwatch: require('../../assets/products/smartwatch.jpg'),
  keychain: require('../../assets/products/keychain.jpg'),
};

const extractHost = (value) => {
  if (!value || typeof value !== 'string') {
    return '';
  }

  const sanitizedValue = value
    .replace(/^exp:\/\//, '')
    .replace(/^http:\/\//, '')
    .replace(/^https:\/\//, '');

  return sanitizedValue.split('/')[0].split(':')[0];
};

const getConfiguredApiBaseUrl = () => {
  const configuredValue =
    Constants.expoConfig?.extra?.apiBaseUrl ||
    Constants.manifest2?.extra?.apiBaseUrl ||
    Constants.manifest?.extra?.apiBaseUrl;

  if (typeof configuredValue !== 'string') {
    return '';
  }

  return configuredValue.replace(/\/+$/, '');
};

const getApiBaseUrls = () => {
  const configuredApiBaseUrl = getConfiguredApiBaseUrl();
  const hostCandidates = [
    Constants.expoConfig?.hostUri,
    Constants.manifest2?.extra?.expoClient?.hostUri,
    Constants.expoGoConfig?.debuggerHost,
    Constants.manifest?.debuggerHost,
    Constants.linkingUri,
  ];

  const host = hostCandidates.map(extractHost).find(Boolean);
  const urls = [];

  if (configuredApiBaseUrl) {
    urls.push(configuredApiBaseUrl);
  }

  if (host) {
    urls.push(`http://${host}:8000`);
  }

  if (Platform.OS === 'android') {
    urls.push('http://10.0.2.2:8000');
  }

  urls.push('http://127.0.0.1:8000');
  urls.push('http://localhost:8000');

  return [...new Set(urls)];
};

const normalizeImageUrl = (img, apiBaseUrl) => {
  if (!img) {
    return null;
  }

  if (img.startsWith('http://') || img.startsWith('https://')) {
    return img;
  }

  if (img.startsWith('/')) {
    return `${apiBaseUrl}${img}`;
  }

  return `${apiBaseUrl}/${img}`;
};

const mapProduct = (item, apiBaseUrl) => ({
  id: item.id,
  title: item.name || item.title,
  description: item.description || `Personal safety item: ${item.name || item.title}`,
  price: Number(item.price || 0),
  imageUrl: normalizeImageUrl(item.img || item.imageUrl, apiBaseUrl),
  localImage: fallbackProductImages[item.localImageKey] || null,
});

const fetchWithTimeout = async (url, timeoutMs = 4000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
};

export default function ShoppingScreen({ navigation, route }) {
  const [cart, setCart] = useState({});
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [imageErrors, setImageErrors] = useState({});

  const apiBaseUrls = useMemo(() => getApiBaseUrls(), []);

  useFocusEffect(
    React.useCallback(() => {
      if (route.params?.cartItems) {
        const updatedCart = {};
        route.params.cartItems.forEach((item) => {
          updatedCart[item.id] = { ...item };
        });
        setCart(updatedCart);
      }
    }, [route.params?.cartItems])
  );

  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);
        setStatusMessage('');

        let lastError = null;

        for (const baseUrl of apiBaseUrls) {
          try {
            const response = await fetchWithTimeout(`${baseUrl}/api/ecommerce/`);
            if (!response.ok) {
              throw new Error(`Request failed with ${response.status}`);
            }

            const data = await response.json();
            setProducts(data.map((item) => mapProduct(item, baseUrl)));
            setStatusMessage('');
            return;
          } catch (fetchError) {
            lastError = fetchError;
          }
        }

        throw lastError || new Error('No API base URL responded');
      } catch (fetchError) {
        console.log('Failed to fetch products:', fetchError);
        setProducts(fallbackProducts.map((item) => mapProduct(item, '')));
        setStatusMessage('Live catalog is unreachable right now. Showing bundled products instead.');
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [apiBaseUrls]);

  const increaseQuantity = (item) => {
    setCart((prevCart) => ({
      ...prevCart,
      [item.id]: { ...item, quantity: (prevCart[item.id]?.quantity || 0) + 1 },
    }));
  };

  const decreaseQuantity = (item) => {
    setCart((prevCart) => {
      if (prevCart[item.id]?.quantity > 1) {
        return {
          ...prevCart,
          [item.id]: { ...item, quantity: prevCart[item.id].quantity - 1 },
        };
      }

      const updatedCart = { ...prevCart };
      delete updatedCart[item.id];
      return updatedCart;
    });
  };

  const buyNow = (item) => {
    const updatedCart = {
      ...cart,
      [item.id]: { ...item, quantity: cart[item.id]?.quantity || 1 },
    };

    navigation.navigate('Cart', { cartItems: Object.values(updatedCart) });
  };

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={styles.checkoutButton}
          onPress={() => navigation.navigate('Cart', { cartItems: Object.values(cart) })}
        >
          <Text style={styles.checkoutText}>Checkout</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, cart]);

  const renderImage = (item) => {
    if (item.localImage) {
      return <Image source={item.localImage} style={styles.cardImage} resizeMode="cover" />;
    }

    if (!item.imageUrl || imageErrors[item.id]) {
      return (
        <View style={styles.imageFallback}>
          <Ionicons name="image-outline" size={40} color="#94a3b8" />
          <Text style={styles.imageFallbackText}>Image unavailable</Text>
        </View>
      );
    }

    return (
      <Image
        source={{ uri: item.imageUrl }}
        style={styles.cardImage}
        resizeMode="cover"
        onError={() =>
          setImageErrors((prevState) => ({
            ...prevState,
            [item.id]: true,
          }))
        }
      />
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.stateText}>Loading products...</Text>
        </View>
      ) : (
        <>
          {statusMessage ? (
            <View style={styles.noticeBanner}>
              <Ionicons name="cloud-offline-outline" size={18} color="#92400e" />
              <Text style={styles.noticeText}>{statusMessage}</Text>
            </View>
          ) : null}
          <FlatList
            data={products}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <Card style={styles.card}>
                {renderImage(item)}
                <Card.Content style={styles.cardContent}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.description}>{item.description}</Text>
                  <Text style={styles.priceText}>${item.price.toFixed(2)}</Text>
                </Card.Content>
                <Card.Actions style={styles.cardActions}>
                  <View style={styles.quantityContainer}>
                    <TouchableOpacity
                      onPress={() => decreaseQuantity(item)}
                      style={styles.quantityButton}
                    >
                      <AntDesign name="minus" size={20} color="#0f172a" />
                    </TouchableOpacity>
                    <Text style={styles.quantityText}>{cart[item.id]?.quantity || 0}</Text>
                    <TouchableOpacity
                      onPress={() => increaseQuantity(item)}
                      style={styles.quantityButton}
                    >
                      <AntDesign name="plus" size={20} color="#0f172a" />
                    </TouchableOpacity>
                  </View>
                  <Button
                    mode="contained"
                    buttonColor={Colors.primary}
                    onPress={() => buyNow(item)}
                  >
                    Buy
                  </Button>
                </Card.Actions>
              </Card>
            )}
          />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f7f8',
  },
  listContent: {
    padding: 14,
    gap: 14,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 14,
    marginTop: 14,
    marginBottom: -2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#fef3c7',
  },
  noticeText: {
    flex: 1,
    color: '#92400e',
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: '#fff',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 5,
  },
  cardImage: {
    width: '100%',
    height: 240,
    backgroundColor: '#e5e7eb',
  },
  imageFallback: {
    width: '100%',
    height: 240,
    backgroundColor: '#eef2f5',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  imageFallbackText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '600',
  },
  cardContent: {
    paddingTop: 18,
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#172033',
  },
  description: {
    fontSize: 16,
    lineHeight: 23,
    color: '#475569',
  },
  priceText: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.primary,
  },
  cardActions: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quantityButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    color: '#172033',
  },
  checkoutButton: {
    marginRight: 15,
    backgroundColor: '#0f766e',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  checkoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  stateTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#172033',
  },
  stateText: {
    textAlign: 'center',
    fontSize: 15,
    color: '#64748b',
  },
});
