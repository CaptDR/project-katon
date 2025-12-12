import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Image, RefreshControl } from 'react-native';
import { Text, Card, Chip, ActivityIndicator, IconButton } from 'react-native-paper';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../../config/firebase';

export default function HistoryScreen() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Query: Ambil laporan dari collection 'reports' dimana userId == uid user yang login
    // Catatan: Jika error "Index", cek console firebase dan buat index sesuai link yang muncul.
    const q = query(
      collection(db, "reports"),
      // where("userId", "==", auth.currentUser?.uid), // Pastikan saat upload di ScanScreen anda simpan userId
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setReports(data);
      setLoading(false);
    }, (error) => {
        console.error("Error fetch history:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const formatDate = (timestamp) => {
    if (!timestamp) return "Baru saja";
    // Konversi Firestore Timestamp ke JS Date
    const date = timestamp.toDate(); 
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute:'2-digit' });
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'DONE': return '#4CAF50'; // Hijau
      case 'REJECTED': return '#F44336'; // Merah
      default: return '#FF9800'; // Kuning (Pending)
    }
  };

  const renderItem = ({ item }) => (
    <Card style={styles.card}>
      <Card.Content style={styles.cardContent}>
        <Image source={{ uri: item.imageBase64 }} style={styles.image} />
        <View style={styles.infoContainer}>
            <View style={styles.headerRow}>
                <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
                <Chip 
                    textStyle={{color: 'white', fontSize: 10}} 
                    style={{backgroundColor: getStatusColor(item.status), height: 24}}
                >
                    {item.status}
                </Chip>
            </View>
            <Text style={styles.type}>{item.type}</Text>
            <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Riwayat Laporan Anda</Text>
      {loading ? (
        <ActivityIndicator animating={true} color="#27ae60" style={{marginTop: 20}} />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={{paddingBottom: 20}}
          ListEmptyComponent={<Text style={styles.emptyText}>Belum ada laporan.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', padding: 16 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, color: '#2c3e50' },
  card: { marginBottom: 12, elevation: 3, backgroundColor: 'white' },
  cardContent: { flexDirection: 'row', alignItems: 'flex-start' },
  image: { width: 70, height: 70, borderRadius: 8, marginRight: 12, backgroundColor: '#eee' },
  infoContainer: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  date: { fontSize: 11, color: '#7f8c8d', marginTop: 4 },
  type: { fontWeight: 'bold', fontSize: 16, color: '#2c3e50' },
  desc: { fontSize: 13, color: '#34495e', marginTop: 2 },
  emptyText: { textAlign: 'center', marginTop: 50, color: '#95a5a6' }
});