import React, { useRef, useEffect, useState } from "react";
import { View, TouchableOpacity, Text, StyleSheet } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from "expo-location";
import Communications from "react-native-communications";

const CameraScreen = ({ navigation }) => {
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    (async () => {
      if (!permission) {
        return;
      }

      if (!permission.granted) {
        await requestPermission();
      }
    })();
  }, [permission, requestPermission]);

  const sendSOS = () => {
    if (isSending) {
      return;
    }

    setIsSending(true);

    (async () => {
      try {
        const locationPermission = await Location.requestForegroundPermissionsAsync();
        if (locationPermission.status !== "granted") {
          return;
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

        const message = `Emergency! Help needed at: https://maps.google.com/?q=${position.coords.latitude},${position.coords.longitude}`;
        Communications.text("911", message);
      } catch (error) {
        console.log(error);
      } finally {
        setIsSending(false);
      }
    })();
  };

  if (!permission) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>Checking camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>Camera access is required to use this screen.</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Allow camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back" />
      <View style={styles.overlay}>
        <Text style={styles.message}>
          Live preview is available in Expo Go. Tap SOS to send your location.
        </Text>
        <TouchableOpacity style={styles.sosButton} onPress={sendSOS}>
          <Text style={styles.sosButtonText}>{isSending ? "Sending..." : "Send SOS"}</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
        <Ionicons name="close-circle" size={40} color="white" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "black" },
  camera: { flex: 1 },
  centered: {
    flex: 1,
    backgroundColor: "black",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  overlay: {
    position: "absolute",
    bottom: 32,
    left: 20,
    right: 20,
    gap: 16,
  },
  message: {
    color: "white",
    textAlign: "center",
    fontSize: 16,
  },
  permissionButton: {
    marginTop: 16,
    backgroundColor: "#ffffff",
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  permissionButtonText: {
    color: "#111111",
    fontWeight: "600",
  },
  sosButton: {
    alignSelf: "center",
    backgroundColor: "#d62828",
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  sosButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "700",
  },
  closeButton: {
    position: "absolute",
    top: 20,
    right: 20,
  },
});

export default CameraScreen;
