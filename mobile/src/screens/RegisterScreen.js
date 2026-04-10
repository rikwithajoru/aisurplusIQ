import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Picker } from 'react-native';
import { useAuth } from '../AuthContext';
import api from '../api';

export default function RegisterScreen({ navigation }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ name:'', email:'', password:'', role:'restaurant' });

  async function handleRegister() {
    try {
      const res = await api.post('/api/auth/register', form);
      await login(res.data.token);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Registration failed');
    }
  }

  return (
    <View style={s.container}>
      <Text style={s.title}>Create Account</Text>
      <TextInput style={s.input} placeholder="Name" value={form.name} onChangeText={v => setForm({...form, name:v})} />
      <TextInput style={s.input} placeholder="Email" value={form.email} onChangeText={v => setForm({...form, email:v})}
        keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={s.input} placeholder="Password" value={form.password}
        onChangeText={v => setForm({...form, password:v})} secureTextEntry />
      <View style={s.pickerWrap}>
        <Picker selectedValue={form.role} onValueChange={v => setForm({...form, role:v})}>
          <Picker.Item label="Restaurant" value="restaurant" />
          <Picker.Item label="NGO" value="ngo" />
          <Picker.Item label="Admin" value="admin" />
        </Picker>
      </View>
      <TouchableOpacity style={s.btn} onPress={handleRegister}>
        <Text style={s.btnText}>Register</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={s.link}>Already have an account? Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex:1, justifyContent:'center', padding:24, backgroundColor:'#f0f4f8' },
  title: { fontSize:24, fontWeight:'bold', color:'#2d6a4f', textAlign:'center', marginBottom:24 },
  input: { backgroundColor:'#fff', borderRadius:8, padding:12, marginBottom:12, fontSize:16, borderWidth:1, borderColor:'#ccc' },
  pickerWrap: { backgroundColor:'#fff', borderRadius:8, borderWidth:1, borderColor:'#ccc', marginBottom:12 },
  btn: { backgroundColor:'#2d6a4f', borderRadius:8, padding:14, alignItems:'center', marginTop:8 },
  btnText: { color:'#fff', fontSize:16, fontWeight:'bold' },
  link: { textAlign:'center', marginTop:16, color:'#2d6a4f' },
});
