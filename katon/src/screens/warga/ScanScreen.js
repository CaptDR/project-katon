import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Dimensions, Image, Alert } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { Text, Button } from 'react-native-paper';
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

const { width, height } = Dimensions.get('window');

// Kota Cirebon Coordinates
const INITIAL_REGION = {
  latitude: -6.7320,
  longitude: 108.5523,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

export default function AdminMapScreen({ route }) {
  const [reports, setReports] = useState([]);
  const params = route.params;

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "reports"), (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setReports(data);
    });
    return () => unsubscribe();
  }, []);

  const markAsDone = async (reportId) => {
    try {
      const reportRef = doc(db, "reports", reportId);
      await updateDoc(reportRef, {
        status: 'DONE'
      });
      Alert.alert("Sukses", "Laporan ditandai selesai.");
    } catch (e) {
      Alert.alert("Error", "Gagal mengupdate status.");
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={INITIAL_REGION}
        region={params?.selectedCoordinate ? {
          ...params.selectedCoordinate,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01
        } : undefined}
      >
        {reports.map((report) => (
          <Marker
            key={report.id}
            coordinate={{
              latitude: report.location.latitude,
              longitude: report.location.longitude,
            }}
            pinColor={report.status === 'DONE' ? 'green' : 'red'}
          >
            <Callout tooltip>
              <View style={styles.calloutContainer}>
                <Text style={styles.calloutTitle}>{report.type}</Text>
                <Image 
                  source={{ uri: report.imageBase64 }} 
                  style={styles.calloutImage} 
                />
                <Text style={styles.statusText}>Status: {report.status}</Text>
                {report.status !== 'DONE' && (
                  <Button 
                    mode="contained" 
                    compact 
                    buttonColor="#E64A19" 
                    onPress={() => markAsDone(report.id)}
                    style={{marginTop: 5}}
                  >
                    Selesaikan
                  </Button>
                )}
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  map: {
    width: width,
    height: height,
  },
  calloutContainer: {
    width: 160,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    elevation: 5,
  },
  calloutTitle: {
    fontWeight: 'bold',
    marginBottom: 5,
  },
  calloutImage: {
    width: 120,
    height: 80,
    borderRadius: 4,
    backgroundColor: '#ddd',
  },
  statusText: {
    fontSize: 12,
    marginTop: 5,
    marginBottom: 5,
  }
});