import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useAuth } from '../AuthContext';
import api from '../api';

const STATUS_EMOJI = { pending:'⏳', picked_up:'🚚', delivered:'✅' };

export default function NGOScreen() {
  const { logout } = useAuth();
  const [tab, setTab] = useState('available');
  const [listings, setListings] = useState([]);
  const [claims, setClaims] = useState([]);

  useEffect(() => {
    api.get('/api/food').then(r => setListings(r.data)).catch(() => {});
    api.get('/api/claims/my').then(r => setClaims(r.data)).catch(() => {});
  }, []);

  async function handleClaim(id) {
    try {
      const res = await api.post('/api/claims', { foodListingId: id });
      setListings(prev => prev.map(l => l._id === id ? {...l, status:'claimed'} : l));
      setClaims(prev => [res.data, ...prev]);
      setTab('tracking');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Claim failed');
    }
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.logo}>Surplus IQ — NGO</Text>
        <TouchableOpacity onPress={logout}><Text style={s.logout}>Logout</Text></TouchableOpacity>
      </View>

      <View style={s.tabs}>
        {[['available','🍱 Available'],['tracking','🚚 Tracking']].map(([k,l]) => (
          <TouchableOpacity key={k} style={[s.tab, tab===k && s.activeTab]} onPress={() => setTab(k)}>
            <Text style={[s.tabText, tab===k && s.activeTabText]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'available' && (
        <FlatList data={listings} keyExtractor={i => i._id}
          contentContainerStyle={{ padding:16 }}
          renderItem={({ item }) => (
            <View style={s.card}>
              <Text style={s.cardTitle}>{item.foodName}</Text>
              <Text style={s.cardMeta}>📦 {item.quantity} kg  •  📍 {item.location}</Text>
              <Text style={s.cardMeta}>⏰ {new Date(item.expiryTime).toLocaleString()}</Text>
              <Text style={s.cardMeta}>
                {item.disposition === 'sell' ? `🏷️ Sell at ${item.discount}% off` : '🤝 Donate'}
              </Text>
              {item.status === 'available' && (
                <TouchableOpacity style={s.claimBtn} onPress={() => handleClaim(item._id)}>
                  <Text style={s.claimBtnText}>Claim</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      )}

      {tab === 'tracking' && (
        <ScrollView contentContainerStyle={{ padding:16 }}>
          {claims.map(claim => (
            <View key={claim._id} style={s.trackCard}>
              <Text style={s.cardTitle}>{claim.foodListingId?.foodName}</Text>
              <Text style={s.status}>{STATUS_EMOJI[claim.status]} {claim.status?.replace('_',' ').toUpperCase()}</Text>

              {claim.foodListingId?.coordinates?.lat && (
                <MapView style={s.map}
                  initialRegion={{
                    latitude: claim.foodListingId.coordinates.lat,
                    longitude: claim.foodListingId.coordinates.lng,
                    latitudeDelta: 0.05, longitudeDelta: 0.05,
                  }}>
                  <Marker coordinate={{ latitude: claim.foodListingId.coordinates.lat, longitude: claim.foodListingId.coordinates.lng }}
                    title={claim.foodListingId.foodName} description={claim.foodListingId.location} />
                </MapView>
              )}

              <View style={s.agentBox}>
                <Text style={s.agentTitle}>Delivery Agent</Text>
                <Text>👤 {claim.deliveryAgent?.name}</Text>
                <Text>📞 {claim.deliveryAgent?.phone}</Text>
                <Text>✉️ {claim.deliveryAgent?.email}</Text>
              </View>

              {claim.deliveryUpdates?.map((u, i) => (
                <View key={i} style={s.update}>
                  <Text style={s.updateStatus}>{STATUS_EMOJI[u.status]} {u.status}</Text>
                  <Text style={s.updateMsg}>{u.message}</Text>
                  <Text style={s.updateTime}>{new Date(u.timestamp).toLocaleString()}</Text>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:'#f0f4f8' },
  header: { backgroundColor:'#2d6a4f', padding:16, flexDirection:'row', alignItems:'center' },
  logo: { color:'#fff', fontSize:18, fontWeight:'bold', flex:1 },
  logout: { color:'#fff', borderWidth:1, borderColor:'#fff', padding:6, borderRadius:4 },
  tabs: { flexDirection:'row', backgroundColor:'#fff', borderBottomWidth:2, borderBottomColor:'#2d6a4f' },
  tab: { flex:1, padding:12, alignItems:'center' },
  activeTab: { backgroundColor:'#2d6a4f' },
  tabText: { color:'#555' },
  activeTabText: { color:'#fff', fontWeight:'bold' },
  card: { backgroundColor:'#fff', borderRadius:8, padding:16, marginBottom:12, elevation:2 },
  cardTitle: { fontSize:16, fontWeight:'bold', color:'#2d6a4f', marginBottom:4 },
  cardMeta: { color:'#555', fontSize:13, marginBottom:2 },
  claimBtn: { backgroundColor:'#2d6a4f', borderRadius:6, padding:10, alignItems:'center', marginTop:8 },
  claimBtnText: { color:'#fff', fontWeight:'bold' },
  trackCard: { backgroundColor:'#fff', borderRadius:8, padding:16, marginBottom:16, elevation:2 },
  status: { fontSize:15, fontWeight:'bold', marginVertical:8 },
  map: { height:180, borderRadius:8, marginVertical:8 },
  agentBox: { backgroundColor:'#e8f5e9', borderRadius:6, padding:12, marginVertical:8 },
  agentTitle: { fontWeight:'bold', color:'#2d6a4f', marginBottom:4 },
  update: { borderLeftWidth:2, borderLeftColor:'#2d6a4f', paddingLeft:10, marginBottom:8 },
  updateStatus: { fontWeight:'bold', fontSize:13 },
  updateMsg: { color:'#444', fontSize:13 },
  updateTime: { color:'#999', fontSize:11 },
});
