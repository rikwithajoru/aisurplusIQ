import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, FlatList } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { useAuth } from '../AuthContext';
import api from '../api';

export default function RestaurantScreen() {
  const { logout } = useAuth();
  const [tab, setTab] = useState('post');
  const [form, setForm] = useState({ foodName:'', quantity:'', expiryTime:'', location:'', disposition:'donate', discount:'' });
  const [coords, setCoords] = useState(null);
  const [listings, setListings] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [predForm, setPredForm] = useState({ day_of_week:'0', previous_quantity:'', demand:'' });
  const [decision, setDecision] = useState(null);

  useEffect(() => {
    api.get('/api/food').then(r => setListings(r.data)).catch(() => {});
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      }
    })();
  }, []);

  async function handlePost() {
    if (!form.foodName || !form.quantity || !form.expiryTime || !form.location) {
      Alert.alert('Error', 'All fields are required'); return;
    }
    try {
      const res = await api.post('/api/food', {
        ...form, quantity: Number(form.quantity),
        coordinates: coords,
        disposition: decision?.disposition || form.disposition,
        discount: decision?.discount || 0,
      });
      setListings(prev => [res.data, ...prev]);
      setForm({ foodName:'', quantity:'', expiryTime:'', location:'', disposition:'donate', discount:'' });
      Alert.alert('Success', 'Food listing posted!');
      setTab('listings');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to post');
    }
  }

  async function handlePredict() {
    try {
      const res = await api.post('/api/food/predict', {
        day_of_week: Number(predForm.day_of_week),
        previous_quantity: Number(predForm.previous_quantity),
        demand: Number(predForm.demand),
      });
      setPrediction(res.data.predicted_surplus);
    } catch {
      Alert.alert('Error', 'Prediction failed — is the ML service running?');
    }
  }

  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.logo}>Surplus IQ — Restaurant</Text>
        <TouchableOpacity onPress={logout}><Text style={s.logout}>Logout</Text></TouchableOpacity>
      </View>

      <View style={s.tabs}>
        {[['post','🍱 Post'],['predict','🤖 Predict'],['listings','📋 Listings']].map(([k,l]) => (
          <TouchableOpacity key={k} style={[s.tab, tab===k && s.activeTab]} onPress={() => setTab(k)}>
            <Text style={[s.tabText, tab===k && s.activeTabText]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'post' && (
        <ScrollView contentContainerStyle={{ padding:16 }}>
          {coords && (
            <MapView style={s.map}
              initialRegion={{ latitude:coords.lat, longitude:coords.lng, latitudeDelta:0.05, longitudeDelta:0.05 }}
              onPress={e => setCoords({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })}>
              <Marker coordinate={{ latitude:coords.lat, longitude:coords.lng }} />
            </MapView>
          )}
          <TextInput style={s.input} placeholder="Food Name" value={form.foodName} onChangeText={v => setForm({...form, foodName:v})} />
          <TextInput style={s.input} placeholder="Quantity (kg)" value={form.quantity} onChangeText={v => setForm({...form, quantity:v})} keyboardType="numeric" />
          <TextInput style={s.input} placeholder="Expiry (YYYY-MM-DDTHH:MM)" value={form.expiryTime} onChangeText={v => setForm({...form, expiryTime:v})} />
          <TextInput style={s.input} placeholder="Location" value={form.location} onChangeText={v => setForm({...form, location:v})} />

          <View style={s.dispositionRow}>
            {['donate','sell'].map(d => (
              <TouchableOpacity key={d} style={[s.dispBtn, form.disposition===d && s.dispBtnActive]}
                onPress={() => setForm({...form, disposition:d})}>
                <Text style={form.disposition===d ? {color:'#fff'} : {color:'#2d6a4f'}}>
                  {d === 'donate' ? '🤝 Donate' : '🏷️ Sell'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {form.disposition === 'sell' && (
            <TextInput style={s.input} placeholder="Discount %" value={form.discount}
              onChangeText={v => setForm({...form, discount:v})} keyboardType="numeric" />
          )}

          <TouchableOpacity style={s.btn} onPress={handlePost}>
            <Text style={s.btnText}>Post Listing</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {tab === 'predict' && (
        <ScrollView contentContainerStyle={{ padding:16 }}>
          <Text style={s.sectionTitle}>Surplus Predictor</Text>
          <View style={s.dayRow}>
            {days.map((d,i) => (
              <TouchableOpacity key={i} style={[s.dayBtn, predForm.day_of_week===String(i) && s.dayBtnActive]}
                onPress={() => setPredForm({...predForm, day_of_week:String(i)})}>
                <Text style={predForm.day_of_week===String(i) ? {color:'#fff',fontSize:12} : {color:'#2d6a4f',fontSize:12}}>{d}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput style={s.input} placeholder="Previous Quantity (kg)" value={predForm.previous_quantity}
            onChangeText={v => setPredForm({...predForm, previous_quantity:v})} keyboardType="numeric" />
          <TextInput style={s.input} placeholder="Expected Demand (kg)" value={predForm.demand}
            onChangeText={v => setPredForm({...predForm, demand:v})} keyboardType="numeric" />
          <TouchableOpacity style={s.btn} onPress={handlePredict}>
            <Text style={s.btnText}>Predict</Text>
          </TouchableOpacity>

          {prediction !== null && (
            <View style={s.resultBox}>
              <Text style={s.resultText}>Predicted Surplus: {prediction.toFixed(2)} kg</Text>
              {prediction > 0 && (
                <>
                  <Text style={s.prompt}>What would you like to do?</Text>
                  <View style={s.dispositionRow}>
                    <TouchableOpacity style={[s.dispBtn, decision?.disposition==='donate' && s.dispBtnActive]}
                      onPress={() => setDecision({ disposition:'donate', discount:0 })}>
                      <Text style={decision?.disposition==='donate' ? {color:'#fff'} : {color:'#2d6a4f'}}>🤝 Donate</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[s.dispBtn, decision?.disposition==='sell' && s.dispBtnActive]}
                      onPress={() => setDecision({ disposition:'sell', discount:10 })}>
                      <Text style={decision?.disposition==='sell' ? {color:'#fff'} : {color:'#2d6a4f'}}>🏷️ Sell</Text>
                    </TouchableOpacity>
                  </View>
                  {decision && <Text style={s.decided}>✅ Decision set — go to Post tab to list it.</Text>}
                </>
              )}
            </View>
          )}
        </ScrollView>
      )}

      {tab === 'listings' && (
        <FlatList data={listings} keyExtractor={i => i._id}
          contentContainerStyle={{ padding:16 }}
          renderItem={({ item }) => (
            <View style={s.card}>
              <Text style={s.cardTitle}>{item.foodName}</Text>
              <Text style={s.cardMeta}>📦 {item.quantity} kg  •  {item.disposition === 'sell' ? `🏷️ ${item.discount}% off` : '🤝 Donate'}</Text>
              <Text style={s.cardMeta}>📍 {item.location}</Text>
              <Text style={[s.badge, { backgroundColor: item.status==='available' ? '#c8e6c9' : '#ffcdd2' }]}>{item.status}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:'#f0f4f8' },
  header: { backgroundColor:'#2d6a4f', padding:16, flexDirection:'row', alignItems:'center' },
  logo: { color:'#fff', fontSize:16, fontWeight:'bold', flex:1 },
  logout: { color:'#fff', borderWidth:1, borderColor:'#fff', padding:6, borderRadius:4 },
  tabs: { flexDirection:'row', backgroundColor:'#fff', borderBottomWidth:2, borderBottomColor:'#2d6a4f' },
  tab: { flex:1, padding:12, alignItems:'center' },
  activeTab: { backgroundColor:'#2d6a4f' },
  tabText: { color:'#555', fontSize:13 },
  activeTabText: { color:'#fff', fontWeight:'bold' },
  map: { height:180, borderRadius:8, marginBottom:12 },
  input: { backgroundColor:'#fff', borderRadius:8, padding:12, marginBottom:10, fontSize:15, borderWidth:1, borderColor:'#ccc' },
  btn: { backgroundColor:'#2d6a4f', borderRadius:8, padding:14, alignItems:'center', marginTop:4 },
  btnText: { color:'#fff', fontSize:15, fontWeight:'bold' },
  dispositionRow: { flexDirection:'row', gap:10, marginBottom:10 },
  dispBtn: { flex:1, borderWidth:2, borderColor:'#2d6a4f', borderRadius:8, padding:10, alignItems:'center' },
  dispBtnActive: { backgroundColor:'#2d6a4f' },
  sectionTitle: { fontSize:18, fontWeight:'bold', color:'#2d6a4f', marginBottom:12 },
  dayRow: { flexDirection:'row', gap:6, marginBottom:12, flexWrap:'wrap' },
  dayBtn: { borderWidth:1, borderColor:'#2d6a4f', borderRadius:6, padding:8, minWidth:40, alignItems:'center' },
  dayBtnActive: { backgroundColor:'#2d6a4f' },
  resultBox: { backgroundColor:'#e8f5e9', borderRadius:8, padding:16, marginTop:12 },
  resultText: { fontSize:16, fontWeight:'bold', color:'#2d6a4f', marginBottom:8 },
  prompt: { color:'#333', marginBottom:8 },
  decided: { color:'#2d6a4f', fontWeight:'bold', marginTop:8 },
  card: { backgroundColor:'#fff', borderRadius:8, padding:16, marginBottom:10, elevation:2 },
  cardTitle: { fontSize:15, fontWeight:'bold', color:'#2d6a4f', marginBottom:4 },
  cardMeta: { color:'#555', fontSize:13, marginBottom:2 },
  badge: { alignSelf:'flex-start', padding:4, paddingHorizontal:10, borderRadius:12, fontSize:12, marginTop:4 },
});
