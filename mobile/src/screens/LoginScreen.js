import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../AuthContext';
import api from '../api';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleLogin() {
    try {
      const res = await api.post('/api/auth/login', { email, password });
      await login(res.data.token);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Login failed');
    }
  }

  return (
    <View style={s.container}>
      <Text style={s.title}>Surplus IQ</Text>
      <TextInput style={s.input} placeholder="Email" value={email}
        onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={s.input} placeholder="Password" value={password}
        onChangeText={setPassword} secureTextEntry />
      <TouchableOpacity style={s.btn} onPress={handleLogin}>
        <Text style={s.btnText}>Login</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={s.link}>No account? Register</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex:1, justifyContent:'center', padding:24, backgroundColor:'#f0f4f8' },
  title: { fontSize:28, fontWeight:'bold', color:'#2d6a4f', textAlign:'center', marginBottom:32 },
  input: { backgroundColor:'#fff', borderRadius:8, padding:12, marginBottom:12, fontSize:16, borderWidth:1, borderColor:'#ccc' },
  btn: { backgroundColor:'#2d6a4f', borderRadius:8, padding:14, alignItems:'center', marginTop:8 },
  btnText: { color:'#fff', fontSize:16, fontWeight:'bold' },
  link: { textAlign:'center', marginTop:16, color:'#2d6a4f' },
});
