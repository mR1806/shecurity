import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Button, Icon } from 'react-native-paper';

export default function CaseScreen() {
  const [victimName, setVictimName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [caseDescription, setCaseDescription] = useState('');
  const [file, setFile] = useState(null);
  const [image, setImage] = useState(null);

  const pickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (res.canceled) {
        return;
      }

      const pickedFile = res.assets?.[0] || null;
      setFile(pickedFile);
    } catch (error) {
      console.log('Document picker error:', error);
      Alert.alert(
        'Document picker unavailable',
        'This phone cannot open the file picker. You can still attach an image from the gallery or camera.'
      );
    }
  };

  const openCamera = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission denied', 'Camera access is required to capture an image.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const openGallery = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission denied', 'Gallery access is required to attach an image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleSubmit = () => {
    if (!victimName || !phoneNumber || !caseDescription || (!file && !image)) {
      Alert.alert('Missing details', 'Please complete all fields and attach a file or image.');
      return;
    }

    Alert.alert('Case submitted', 'Your case has been filed successfully.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>File A Case</Text>

      <Text style={styles.label}>Name of Victim</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter victim's name"
        value={victimName}
        onChangeText={setVictimName}
      />

      <Text style={styles.label}>Phone Number</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter phone number"
        keyboardType="phone-pad"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
      />

      <Text style={styles.label}>Describe Your Case</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Provide details of the incident"
        multiline
        numberOfLines={4}
        value={caseDescription}
        onChangeText={setCaseDescription}
      />

      <Text style={styles.label}>Upload Supporting Document</Text>
      <TouchableOpacity style={styles.uploadButton} onPress={pickDocument}>
        <Icon source="file-upload" size={22} color="#00796B" />
        <Text style={styles.uploadText}>
          {file ? file.name || 'Selected document' : 'Choose document'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.label}>Capture Image</Text>
      <TouchableOpacity style={styles.uploadButton} onPress={openCamera}>
        <Icon source="camera" size={22} color="#00796B" />
        <Text style={styles.uploadText}>Open Camera</Text>
      </TouchableOpacity>

      <Text style={styles.label}>Pick From Gallery</Text>
      <TouchableOpacity style={styles.uploadButton} onPress={openGallery}>
        <Icon source="image" size={22} color="#00796B" />
        <Text style={styles.uploadText}>Choose image</Text>
      </TouchableOpacity>

      {image && (
        <View style={styles.imagePreviewContainer}>
          <Image source={{ uri: image }} style={styles.imagePreview} />
        </View>
      )}

      <Button mode="contained" onPress={handleSubmit} style={styles.submitButton}>
        Submit Case
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    paddingBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 10,
    textAlign: 'center',
    color: '#00796B',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 5,
    marginTop: 10,
    paddingHorizontal: 20,
  },
  input: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    marginHorizontal: 20,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2F1',
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 20,
    marginTop: 5,
  },
  uploadText: {
    marginLeft: 10,
    color: '#00796B',
    fontWeight: '600',
    flexShrink: 1,
  },
  imagePreviewContainer: {
    alignItems: 'center',
    marginVertical: 14,
  },
  imagePreview: {
    width: 170,
    height: 170,
    borderRadius: 12,
  },
  submitButton: {
    marginTop: 20,
    backgroundColor: '#00796B',
    marginHorizontal: 20,
  },
});
