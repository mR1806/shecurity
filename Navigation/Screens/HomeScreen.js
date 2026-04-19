import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { Audio } from 'expo-av';
import Ionicons from '@expo/vector-icons/Ionicons';
import MapView, { Marker } from 'react-native-maps';
import Colors from '../../assets/Colors/color';

const DEFAULT_REGION = {
  latitude: 19.1663,
  longitude: 73.2364,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

export default function HomeScreen() {
  const [locationLabel, setLocationLabel] = useState('Fetching your location...');
  const [region, setRegion] = useState(DEFAULT_REGION);
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSendingSos, setIsSendingSos] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [isAlarmEnabled, setIsAlarmEnabled] = useState(true);
  const soundRef = useRef(null);
  const stopTimeoutRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const loadLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        if (status !== 'granted') {
          if (isMounted) {
            setLocationLabel('Location permission denied');
            setIsLoadingLocation(false);
          }
          return;
        }

        const currentLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

        const nextRegion = {
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        };

        if (isMounted) {
          setRegion(nextRegion);
        }

        const addressResponse = await Location.reverseGeocodeAsync({
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
        });

        if (!isMounted) {
          return;
        }

        if (addressResponse.length > 0) {
          const address = addressResponse[0];
          const city =
            address.city || address.subregion || address.district || 'Unknown City';
          const state = address.region || address.country || 'Unknown Region';
          setLocationLabel(`${city}, ${state}`);
        } else {
          setLocationLabel('Current location available');
        }
      } catch (error) {
        if (isMounted) {
          setLocationLabel('Unable to fetch location');
        }
      } finally {
        if (isMounted) {
          setIsLoadingLocation(false);
        }
      }
    };

    loadLocation();

    return () => {
      isMounted = false;
      if (stopTimeoutRef.current) {
        clearTimeout(stopTimeoutRef.current);
      }
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  const stopSosAlert = async () => {
    if (stopTimeoutRef.current) {
      clearTimeout(stopTimeoutRef.current);
      stopTimeoutRef.current = null;
    }

    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }

    setIsPlaying(false);
    setAlertMessage('SOS alert stopped');

    setTimeout(() => {
      setAlertMessage('');
    }, 2500);
  };

  const playSosAlert = async () => {
    if (isPlaying || isSendingSos) {
      return;
    }

    setIsSendingSos(true);
    setIsPlaying(true);
    setAlertMessage('SOS alert is active');

    try {
      if (isAlarmEnabled) {
        try {
          await Audio.setAudioModeAsync({
            playsInSilentModeIOS: true,
            staysActiveInBackground: false,
          });
          const { sound } = await Audio.Sound.createAsync(
            require('../../assets/siren-alert-96052.mp3'),
            { shouldPlay: true }
          );
          soundRef.current = sound;
        } catch (error) {
          console.log('Error playing sound:', error);
        }
      }

      let activeRegion = region;
      try {
        activeRegion = await getLatestRegion();
        setRegion(activeRegion);
      } catch (error) {
        console.log('Using last known location for SOS:', error);
      }

      const sosMessage = `SOS! I need help. My location: https://www.google.com/maps/search/?api=1&query=${activeRegion.latitude},${activeRegion.longitude}`;
      await triggerEmergencyAction(sosMessage);

      stopTimeoutRef.current = setTimeout(() => {
        stopSosAlert();
      }, 10000);
    } catch (error) {
      console.log('SOS trigger error:', error);
      setIsPlaying(false);
      setAlertMessage('Unable to trigger SOS right now');
      Alert.alert('SOS failed', 'Unable to open emergency actions on this device.');
    } finally {
      setIsSendingSos(false);
    }
  };

  const openGoogleMaps = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${region.latitude},${region.longitude}`;
    Linking.openURL(url);
  };

  const getLatestRegion = async () => {
    const locationPromise = Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Location timeout')), 3000);
    });

    const liveLocation = await Promise.race([locationPromise, timeoutPromise]);

    return {
      latitude: liveLocation.coords.latitude,
      longitude: liveLocation.coords.longitude,
      latitudeDelta: 0.015,
      longitudeDelta: 0.015,
    };
  };

  const triggerEmergencyAction = async (message) => {
    const smsSeparator = Platform.OS === 'ios' ? '&' : '?';
    const smsUrl = `sms:112${smsSeparator}body=${encodeURIComponent(message)}`;
    const emergencyOptions = ['tel:112', 'tel:100', smsUrl];

    for (const url of emergencyOptions) {
      try {
        await Linking.openURL(url);
        return;
      } catch (error) {
        console.log(`Unable to open ${url}:`, error);
      }
    }

    throw new Error('No emergency action could be opened');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.locationCopy}>
              <Text style={styles.eyebrow}>Current location</Text>
              <Text style={styles.locationText}>{locationLabel}</Text>
            </View>
            <View style={styles.locationBadge}>
              <Ionicons name="location" size={22} color="#fff" />
            </View>
          </View>

          <View style={styles.mapShell}>
            {isLoadingLocation ? (
              <View style={styles.mapLoading}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.mapLoadingText}>Loading map...</Text>
              </View>
            ) : (
              <MapView
                style={styles.map}
                initialRegion={region}
                region={region}
                mapType="standard"
                loadingEnabled
                showsUserLocation
                showsMyLocationButton
              >
                <Marker coordinate={region} title="You are here" />
              </MapView>
            )}
          </View>

          <Pressable style={styles.mapAction} onPress={openGoogleMaps}>
            <Ionicons name="navigate" size={18} color={Colors.primary} />
            <Text style={styles.mapActionText}>Open in Google Maps</Text>
          </Pressable>
        </View>

        {alertMessage !== '' && (
          <View style={styles.alertMessageContainer}>
            <Ionicons name="shield-checkmark" size={18} color="#fff" />
            <Text style={styles.alertMessage}>{alertMessage}</Text>
          </View>
        )}

        <View style={styles.settingsRow}>
          <View>
            <Text style={styles.settingsTitle}>Alarm sound</Text>
            <Text style={styles.settingsSubtitle}>
              Play a siren when SOS is triggered
            </Text>
          </View>
          <Switch
            value={isAlarmEnabled}
            onValueChange={setIsAlarmEnabled}
            trackColor={{ false: '#cbd5e1', true: '#8bd7d4' }}
            thumbColor={isAlarmEnabled ? Colors.primary : '#f8fafc'}
          />
        </View>

        <View style={styles.sosSection}>
          <Text style={styles.sectionTitle}>Emergency Actions</Text>
          <Pressable
            style={[styles.sosButton, isPlaying && styles.sosButtonActive]}
            onPress={isPlaying ? stopSosAlert : playSosAlert}
            disabled={isSendingSos}
          >
            <Text style={styles.sosLabel}>
              {isSendingSos ? 'SENDING' : isPlaying ? 'STOP SOS' : 'SOS'}
            </Text>
            <Text style={styles.sosSubLabel}>
              {isSendingSos
                ? 'Preparing emergency action'
                : isPlaying
                  ? 'Tap to cancel alert'
                  : 'Tap for immediate alert'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.quickActions}>
          <Pressable
            style={styles.quickButton}
            onPress={() => Linking.openURL('tel:100')}
          >
            <Ionicons name="car-sport" size={22} color="#fff" />
            <Text style={styles.quickButtonText}>Police Helpline</Text>
          </Pressable>

          <Pressable
            style={styles.quickButton}
            onPress={() => Linking.openURL('tel:1091')}
          >
            <Ionicons name="woman" size={22} color="#fff" />
            <Text style={styles.quickButtonText}>Women Helpline</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f3f6f8',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 18,
  },
  heroCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 18,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  locationCopy: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: '#6b7280',
    marginBottom: 6,
  },
  locationText: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: '#172033',
  },
  locationBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapShell: {
    height: 260,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#dfe7eb',
  },
  map: {
    flex: 1,
  },
  mapLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  mapLoadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  mapAction: {
    marginTop: 14,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eef9f8',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  mapActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  alertMessageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#d7263d',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  alertMessage: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 4,
  },
  settingsTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172033',
  },
  settingsSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: '#64748b',
  },
  sosSection: {
    alignItems: 'center',
    gap: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172033',
  },
  sosButton: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#d7263d',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#d7263d',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 22,
    elevation: 10,
    borderWidth: 8,
    borderColor: '#f9c7cf',
  },
  sosButtonActive: {
    backgroundColor: '#8b1e2d',
  },
  sosLabel: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1,
  },
  sosSubLabel: {
    marginTop: 8,
    color: '#ffe2e6',
    fontSize: 13,
    fontWeight: '700',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
  },
  quickButton: {
    flex: 1,
    minHeight: 96,
    backgroundColor: Colors.primary,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 16,
    gap: 10,
  },
  quickButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
});
