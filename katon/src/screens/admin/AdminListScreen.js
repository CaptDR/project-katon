import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Image, Modal, ScrollView, Alert } from 'react-native';
import { Text, Card, Button, IconButton, Chip, Divider } from 'react-native-paper';
import { collection, onSnapshot, doc, updateDoc, orderBy, query } from 'firebase/firestore';
import { db } from '../../config/firebase';

export default function AdminListScreen() {
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null); // State untuk Modal
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    // Ambil semua laporan, urutkan dari terbaru
    const q = query(collection(db, "reports"), orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setReports(data);
    });
    return () => unsubscribe();
  }, []);

  const handleUpdateStatus = async (status) => {
    if (!selectedReport) return;
    try {
        const reportRef = doc(db, "reports", selectedReport.id);
        await updateDoc(reportRef, { status: status });
        Alert.alert("Sukses", `Status diubah menjadi ${status}`);
        setModalVisible(false);
    } catch (error) {
        Alert.alert("Error", "Gagal update status");
    }
  };

  const openDetail = (item) => {
    setSelectedReport(item);
    setModalVisible(true);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "-";
    // Fix Invalid Date: Cek method toDate()
    return timestamp.toDate().toLocaleDateString('id-ID', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute:'2-digit' 
    });
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={reports}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <Card style={styles.card} onPress={() => openDetail(item)}>
            <Card.Title 
                title={item.type} 
                subtitle={`Status: ${item.status}`} 
                left={(props) => <Image source={{uri: item.imageBase64}} style={styles.avatar} />}
                right={(props) => <IconButton {...props} icon="chevron-right" />}
            />
          </Card>
        )}
      />

      {/* MODAL DETAIL LAPORAN */}
      <Modal animationType="slide" visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Detail Laporan</Text>
                <IconButton icon="close" onPress={() => setModalVisible(false)} />
            </View>
            
            <ScrollView contentContainerStyle={styles.modalContent}>
                {selectedReport && (
                    <>
                        <Image source={{ uri: selectedReport.imageBase64 }} style={styles.detailImage} />
                        
                        <View style={styles.detailSection}>
                            <Text style={styles.label}>Jenis Limbah:</Text>
                            <Text style={styles.value}>{selectedReport.type}</Text>
                        </View>

                        <View style={styles.detailSection}>
                            <Text style={styles.label}>Tingkat Bahaya:</Text>
                            <Chip icon="alert" style={{alignSelf:'flex-start', backgroundColor:'#ffebee'}}>{selectedReport.danger_level}</Chip>
                        </View>

                        <View style={styles.detailSection}>
                            <Text style={styles.label}>Waktu Laporan:</Text>
                            <Text style={styles.value}>{formatDate(selectedReport.createdAt)}</Text>
                        </View>

                        <View style={styles.detailSection}>
                            <Text style={styles.label}>Deskripsi AI:</Text>
                            <Text style={styles.desc}>"{selectedReport.description}"</Text>
                        </View>

                        <Divider style={{marginVertical: 20}} />
                        
                        <Text style={styles.label}>Update Status:</Text>
                        <View style={styles.actionRow}>
                            <Button mode="contained" buttonColor="#4CAF50" onPress={() => handleUpdateStatus('DONE')} style={styles.btnAction}>
                                Selesai
                            </Button>
                            <Button mode="contained" buttonColor="#F44336" onPress={() => handleUpdateStatus('REJECTED')} style={styles.btnAction}>
                                Tolak
                            </Button>
                        </View>
                        <Button mode="outlined" onPress={() => handleUpdateStatus('PENDING')} style={{marginTop:10}}>
                            Set Pending
                        </Button>
                    </>
                )}
            </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 10 },
  card: { marginBottom: 8, backgroundColor: 'white' },
  avatar: { width: 50, height: 50, borderRadius: 4, backgroundColor: '#eee' },
  
  modalContainer: { flex: 1, backgroundColor: '#fff' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginLeft: 10 },
  modalContent: { padding: 20 },
  detailImage: { width: '100%', height: 250, borderRadius: 10, marginBottom: 20, resizeMode: 'cover' },
  detailSection: { marginBottom: 15 },
  label: { fontSize: 12, color: '#777', marginBottom: 2 },
  value: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  desc: { fontSize: 16, fontStyle: 'italic', color: '#555' },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  btnAction: { flex: 1, marginHorizontal: 5 }
});