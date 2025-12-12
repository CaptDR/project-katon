import React, { useState, useContext, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Image } from 'react-native';
import { Text, Button, Card, ActivityIndicator, Chip } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, addDoc, GeoPoint } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { AuthContext } from '../../context/AuthContext';
import { analyzeWaste } from '../../api/gemini';

export default function ScanScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [imageUri, setImageUri] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Permission to access location was denied');
        return;
      }
      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc);
    })();
  }, []);

  const pickImage = async (sourceType) => {
    setAnalysisResult(null);
    let result;
    
    const options = {
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.2, // HIGH COMPRESSION for Firestore
      base64: true, // Need this string
    };

    if (sourceType === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (permission.granted) {
        result = await ImagePicker.launchCameraAsync(options);
      }
    } else {
      result = await ImagePicker.launchImageLibraryAsync(options);
    }

    if (result && !result.canceled) {
      const asset = result.assets[0];
      // Check size (rough estimate: base64 length * 0.75)
      const sizeInBytes = asset.base64.length * 0.75;
      if (sizeInBytes > 900000) { // Limit near 900KB to be safe for 1MB doc limit
        Alert.alert("File Terlalu Besar", "Gunakan kamera langsung atau gambar yang lebih kecil.");
        return;
      }

      setImageUri(asset.uri);
      setImageBase64(asset.base64); // Store raw base64 for Gemini
      analyzeImage(asset.base64);
    }
  };

  const analyzeImage = async (b64) => {
    setAnalyzing(true);
    try {
      const result = await analyzeWaste(b64);
      setAnalysisResult(result);
    } catch (e) {
      Alert.alert("AI Error", "Gagal menganalisa gambar.");
    } finally {
      setAnalyzing(false);
    }
  };

  const submitReport = async () => {
    if (!imageBase64 || !analysisResult || !location) {
      Alert.alert("Data Belum Lengkap", "Pastikan foto, analisa, dan lokasi tersedia.");
      return;
    }

    setLoading(true);
    try {
      // Store full data string for Image component
      const fullBase64 = `data:image/jpeg;base64,${imageBase64}`;

      await addDoc(collection(db, "reports"), {
        userId: user.uid,
        userEmail: user.email,
        imageBase64: fullBase64, // Stored in Firestore
        type: analysisResult.type,
        danger_level: analysisResult.danger_level,
        description: analysisResult.description,
        status: 'PENDING',
        location: new GeoPoint(location.coords.latitude, location.coords.longitude),
        createdAt: new Date().toISOString()
      });

      Alert.alert("Sukses", "Laporan berhasil dikirim!", [
        { text: "OK", onPress: () => {
            setImageUri(null);
            setImageBase64(null);
            setAnalysisResult(null);
            navigation.navigate('History');
        }}
      ]);
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Gagal menyimpan laporan. Koneksi atau database bermasalah.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.headerTitle}>Lapor Sampah</Text>
      
      <View style={styles.buttonRow}>
        <Button 
          mode="contained" 
          icon="camera" 
          onPress={() => pickImage('camera')}
          style={[styles.actionBtn, { marginRight: 10 }]}
          buttonColor="#00695C"
        >
          Kamera
        </Button>
        <Button 
          mode="contained" 
          icon="image" 
          onPress={() => pickImage('gallery')}
          style={styles.actionBtn}
          buttonColor="#00695C"
        >
          Galeri
        </Button>
      </View>

      {imageUri && (
        <Card style={styles.previewCard}>
          <Card.Cover source={{ uri: imageUri }} style={styles.imagePreview} />
          <Card.Content style={styles.analysisContainer}>
            {analyzing ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator animating={true} color="#E64A19" />
                <Text style={{ marginTop: 8 }}>Menganalisa dengan AI...</Text>
              </View>
            ) : analysisResult ? (
              <View>
                <Text variant="titleMedium" style={{fontWeight: 'bold', marginTop: 10}}>Hasil Analisa:</Text>
                <View style={styles.chipRow}>
                  <Chip icon="recycle" style={styles.chip}>{analysisResult.type}</Chip>
                  <Chip icon="alert" style={styles.chip} textStyle={{color: '#E64A19'}}>{analysisResult.danger_level}</Chip>
                </View>
                <Text variant="bodyMedium" style={{ marginTop: 5 }}>{analysisResult.description}</Text>
              </View>
            ) : null}
          </Card.Content>
        </Card>
      )}

      {analysisResult && !analyzing && (
        <Button 
          mode="contained" 
          onPress={submitReport} 
          loading={loading}
          disabled={loading}
          icon="send"
          style={styles.submitBtn}
          buttonColor="#E64A19"
        >
          Kirim Laporan
        </Button>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  headerTitle: {
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  buttonRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 8,
  },
  previewCard: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'white',
    elevation: 3,
  },
  imagePreview: {
    height: 250,
  },
  analysisContainer: {
    paddingVertical: 10,
  },
  loadingBox: {
    alignItems: 'center',
    padding: 20,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: '#F0F0F0',
  },
  submitBtn: {
    marginTop: 20,
    paddingVertical: 6,
    borderRadius: 8,
  }
});