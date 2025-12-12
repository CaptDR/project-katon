import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Image, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { Text, Button, Card, Chip, IconButton } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'; 
import { db } from '../../config/firebase'; // Pastikan path ini sesuai
import { analyzeWaste } from '../../api/gemini'; // Pastikan path ini sesuai

export default function ScanScreen({ navigation }) {
  const [imageUri, setImageUri] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [location, setLocation] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  // 1. Ambil Lokasi di Background saat Screen Load
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Ditolak', 'Aplikasi butuh akses lokasi untuk geo-tagging sampah.');
        return;
      }
      // High Accuracy untuk presisi titik sampah
      let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLocation(loc.coords);
    })();
  }, []);

  // 2. Fungsi Kamera & Auto-Analyze
  const takePhoto = async () => {
    // Reset state sebelumnya
    setAiResult(null);
    
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Maaf', 'Aplikasi butuh akses kamera.');
      return;
    }

    let result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, // User bisa crop agar fokus ke sampah
      aspect: [4, 3],
      quality: 0.5, // Kompresi 0.5 cukup untuk AI tapi ringan upload
      base64: true, // PENTING: Untuk dikirim ke Gemini & disimpan (MVP)
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setImageBase64(result.assets[0].base64);
      
      // Trigger AI Analysis otomatis setelah foto diambil
      performAnalysis(result.assets[0].base64);
    }
  };

  // 3. Logic AI
  const performAnalysis = async (base64) => {
    setAnalyzing(true);
    try {
      const result = await analyzeWaste(base64);
      setAiResult(result);
      
      // Validasi logika bisnis: Jika bukan sampah, beri peringatan
      if (result.type === 'Unknown' || result.type === 'Bukan Sampah') {
        Alert.alert('Info', 'Objek tidak terdeteksi sebagai limbah berbahaya/liar.');
      }
    } catch (error) {
      Alert.alert('Error AI', 'Gagal menganalisa gambar.');
    } finally {
      setAnalyzing(false);
    }
  };

  // 4. Upload ke Firebase
  const submitReport = async () => {
    if (!location) {
      Alert.alert('Menunggu GPS', 'Sedang mencari titik koordinat presisi...');
      // Coba ambil lokasi lagi jika null
      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "reports"), {
        // Data Laporan
        type: aiResult.type || "Unidentified",
        danger_level: aiResult.danger_level || "Low",
        description: aiResult.description || "-",
        
        // Data Teknis
        imageBase64: `data:image/jpeg;base64,${imageBase64}`, // Simpan string base64 (Utk MVP UAS)
        location: {
            latitude: location.latitude,
            longitude: location.longitude
        },
        status: 'PENDING', // Status awal laporan
        createdAt: serverTimestamp(),
      });

      Alert.alert("Berhasil!", "Laporan sampah ilegal telah terkirim ke sistem.", [
        { text: "OK", onPress: () => resetForm() }
      ]);
    } catch (error) {
      console.error(error);
      Alert.alert("Gagal", "Terjadi kesalahan saat upload data.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setImageUri(null);
    setImageBase64(null);
    setAiResult(null);
    // Location tidak di-reset agar user tidak perlu nunggu lock GPS lagi
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      
      {/* Header Info Lokasi */}
      <View style={styles.locationBadge}>
        <Text style={styles.locText}>
            📍 {location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : "Mencari GPS..."}
        </Text>
      </View>

      {/* Area Preview Foto */}
      <Card style={styles.cardImage}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.imagePreview} />
        ) : (
          <View style={styles.placeholder}>
             <IconButton icon="camera" size={60} iconColor="#ccc" onPress={takePhoto}/>
             <Text style={{color:'#aaa'}}>Ketuk untuk foto sampah</Text>
          </View>
        )}
      </Card>

      {/* Tombol Aksi */}
      {!imageUri && (
        <Button mode="contained" onPress={takePhoto} style={styles.btnCamera} icon="camera">
          Ambil Foto Bukti
        </Button>
      )}

      {/* Loading Indicator AI */}
      {analyzing && (
        <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#E64A19" />
            <Text style={{marginTop: 10}}>AI sedang menganalisa jenis limbah...</Text>
        </View>
      )}

      {/* Hasil Analisa AI */}
      {aiResult && !analyzing && (
        <Card style={styles.resultCard}>
            <Card.Title title="Hasil Analisa Forensik" left={(props) => <IconButton {...props} icon="robot" />} />
            <Card.Content>
                <View style={styles.row}>
                    <Chip icon="shape" style={styles.chip}>{aiResult.type}</Chip>
                    <Chip icon="alert" style={{backgroundColor: aiResult.danger_level === 'High' ? '#ffcdd2' : '#c8e6c9'}}>
                        {aiResult.danger_level} Risk
                    </Chip>
                </View>
                <Text style={styles.desc}>"{aiResult.description}"</Text>
                
                <Button 
                    mode="contained" 
                    onPress={submitReport} 
                    loading={loading}
                    disabled={loading}
                    buttonColor="#D32F2F"
                    style={{marginTop: 15}}
                >
                    LAPORKAN TEMUAN
                </Button>
                
                <Button mode="text" onPress={resetForm} style={{marginTop: 5}}>
                    Batalkan
                </Button>
            </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#f5f5f5' },
  locationBadge: { 
    backgroundColor: '#fff', padding: 8, borderRadius: 20, 
    alignSelf: 'center', marginBottom: 20, elevation: 2 
  },
  locText: { fontSize: 12, fontWeight: 'bold', color: '#555' },
  cardImage: { 
    height: 300, marginBottom: 20, elevation: 4, overflow: 'hidden', borderRadius: 15 
  },
  imagePreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  placeholder: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#e0e0e0' },
  btnCamera: { paddingVertical: 8, backgroundColor: '#212121' },
  loadingBox: { alignItems: 'center', padding: 20 },
  resultCard: { marginTop: 10, elevation: 5, backgroundColor: '#fff' },
  row: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 15 },
  chip: { backgroundColor: '#e0e0e0' },
  desc: { fontStyle: 'italic', color: '#666', textAlign: 'center', marginVertical: 10 }
});