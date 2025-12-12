import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Card, Text, Chip, ActivityIndicator } from 'react-native-paper';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function AdminListScreen({ navigation }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "reports"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setReports(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const renderItem = ({ item }) => {
    return (
      <TouchableOpacity 
        onPress={() => navigation.navigate('AdminMap', { 
          selectedCoordinate: {
            latitude: item.location.latitude,
            longitude: item.location.longitude,
          }
        })}
      >
        <Card style={styles.card}>
          <Card.Content style={styles.cardContent}>
            <View style={styles.header}>
              <View style={{flexDirection: 'row', alignItems: 'center'}}>
                <MaterialCommunityIcons 
                  name={item.type === 'Hazardous' ? 'alert-circle' : 'trash-can'} 
                  size={24} 
                  color={item.type === 'Hazardous' ? '#D32F2F' : '#00695C'}
                />
                <Text variant="titleMedium" style={styles.title}>{item.type}</Text>
              </View>
              <Chip icon="clock" style={{backgroundColor: item.status === 'DONE' ? '#E8F5E9' : '#FFEBEE'}}>
                {item.status}
              </Chip>
            </View>
            
            <View style={styles.body}>
              <Text numberOfLines={1}>Pelapor: {item.userEmail}</Text>
              <Text numberOfLines={1} style={{color: '#666', marginTop: 4}}>{item.description}</Text>
            </View>

            <View style={styles.footer}>
              <Image 
                source={{ uri: item.imageBase64 }} 
                style={styles.thumbnail} 
              />
              <Text style={styles.date}>{new Date(item.createdAt).toLocaleString()}</Text>
            </View>
          </Card.Content>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator style={{marginTop: 50}} color="#00695C" size="large" />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  card: {
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: 'white',
  },
  cardContent: {
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    marginLeft: 8,
    fontWeight: 'bold',
  },
  body: {
    marginBottom: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    paddingTop: 8,
  },
  thumbnail: {
    width: 40,
    height: 40,
    borderRadius: 4,
  },
  date: {
    fontSize: 12,
    color: '#999',
  }
});