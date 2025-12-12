import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Dimensions, Image, Alert } from 'react-native';
import MapView, { Marker, Callout, PROVIDER_GOOGLE } from 'react-native-maps';
import { Text, Button } from 'react-native-paper';
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

// KOORDINAT CIREBON (Alun-alun / Balai Kota)
const CIREBON_REGION = {
  latitude: -6.7063, // Pusat Kota Cirebon
  longitude: 108.5570,
  latitudeDelta: 0.05, // Zoom level ideal untuk 1 kota
  longitudeDelta: 0.05,
};

export default function AdminMapScreen() {
  const [reports, setReports] = useState([]);

  useEffect(() => {
    // Realtime listener untuk mengambil SEMUA titik laporan
    const unsubscribe = onSnapshot(collection(db, "reports"), (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setReports(data);
    });
    return () => unsubscribe();
  }, []);

  const handleSelesaikan = async (id) => {
    try {
        await updateDoc(doc(db, "reports", id), { status: 'DONE' });
        Alert.alert("Sukses", "Laporan diselesaikan dari Peta.");
    } catch (e) {
        Alert.alert("Gagal", e.message);
    }
  }

  return (
    <View style={styles.container}>
      <MapView
        provider={PROVIDER_GOOGLE} // Penting untuk performa di Android
        style={styles.map}
        initialRegion={CIREBON_REGION} // Fokus Cirebon
        showsUserLocation={true}
      >
        {reports.map((report, index) => (
          <Marker
            key={report.id || index}
            coordinate={{
              latitude: report.location?.latitude || 0,
              longitude: report.location?.longitude || 0,
            }}
            // Warna Pin: Hijau jika selesai, Merah jika Pending
            pinColor={report.status === 'DONE' ? 'green' : 'red'}
          >
            {/* CALLOUT BUBBLE */}
            <Callout tooltip>
                <View style={styles.bubble}>
                    <Text style={styles.bubbleTitle}>{report.type}</Text>
                    {/* Catatan: Image di dalam Callout Android kadang glitchy, gunakan Text jika Gambar gagal loading */}
                    <Text style={styles.bubbleStatus}>Status: {report.status}</Text>
                    
                    {report.status !== 'DONE' && (
                        <View style={styles.btnContainer}>
                           <Text style={{color: 'blue', fontWeight:'bold'}}>Klik untuk Selesaikan</Text>
                        </View>
                    )}
                </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
      
      {/* Overlay Info (Optional) */}
      <View style={styles.overlay}>
        <Text style={styles.overlayText}>Total Laporan: {reports.length}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: Dimensions.get('window').width, height: Dimensions.get('window').height },
  bubble: {
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 8,
    width: 150,
    alignItems: 'center',
    elevation: 5, // Shadow Android
    marginBottom: 5
  },
  bubbleTitle: { fontWeight: 'bold', fontSize: 14, marginBottom: 5 },
  bubbleStatus: { fontSize: 12, marginBottom: 5, color: '#555' },
  btnContainer: { marginTop: 5, padding: 5, backgroundColor: '#eee', borderRadius: 4 },
  overlay: {
    position: 'absolute',
    top: 40,
    left: 20,
    backgroundColor: 'rgba(255,255,255,0.8)',
    padding: 8,
    borderRadius: 8,
    elevation: 3
  },
  overlayText: { fontWeight: 'bold', color: '#d32f2f' }
});