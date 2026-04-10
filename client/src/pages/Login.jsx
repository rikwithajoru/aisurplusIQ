import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/api/auth/login', form);
      login(res.data.token);
      const payload = JSON.parse(atob(res.data.token.split('.')[1]));
      navigate(`/dashboard/${payload.role}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    }
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>🌿 Surplus IQ</div>
        <p style={s.sub}>Sign in to your account</p>
        <form onSubmit={handleSubmit} style={s.form}>
          <input type="email" placeholder="Email" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })} required />
          <input type="password" placeholder="Password" value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })} required />
          {error && <p style={s.error}>{error}</p>}
          <button style={s.btn} type="submit">Login</button>
        </form>
        <p style={s.link}>No account? <Link to="/register">Register</Link></p>
      </div>
    </div>
  );
}

const s = {
  page: { display:'flex', justifyContent:'center', alignItems:'center', minHeight:'100vh', background:'var(--bg)' },
  card: { background:'var(--surface)', border:'1px solid var(--border)', borderRadius:'12px', padding:'2.5rem', width:'380px', boxShadow:'0 8px 32px rgba(0,0,0,0.4)' },
  logo: { fontSize:'1.6rem', fontWeight:'bold', color:'var(--accent)', textAlign:'center', marginBottom:'0.4rem' },
  sub: { color:'var(--text-muted)', textAlign:'center', marginBottom:'1.75rem', fontSize:'0.9rem' },
  form: { display:'flex', flexDirection:'column', gap:'0.85rem' },
  btn: { padding:'0.75rem', background:'var(--accent)', color:'#0f1117', border:'none', borderRadius:'6px', fontWeight:'bold', fontSize:'1rem', marginTop:'0.25rem' },
  error: { color:'var(--danger)', fontSize:'0.85rem' },
  link: { textAlign:'center', marginTop:'1.25rem', fontSize:'0.875rem', color:'var(--text-muted)' },
};
