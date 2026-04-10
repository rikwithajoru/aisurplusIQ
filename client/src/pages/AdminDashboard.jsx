import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import FoodListingsTable from '../components/FoodListingsTable';
import CSRDashboard from '../components/CSRDashboard';

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [listings, setListings] = useState([]);

  useEffect(() => {
    api.get('/api/food').then(r => setListings(r.data)).catch(() => {});
  }, []);

  return (
    <div style={s.page}>
      <header style={s.header}>
        <span style={s.logo}>🌿 Surplus IQ</span>
        <span style={s.role}>Admin</span>
        <button style={s.logout} onClick={logout}>Logout</button>
      </header>
      <main style={s.main}>
        <CSRDashboard />
        <h3 style={s.sectionTitle}>All Food Listings</h3>
        <FoodListingsTable listings={listings} />
      </main>
    </div>
  );
}

const s = {
  page: { minHeight:'100vh', background:'var(--bg)' },
  header: { background:'var(--surface)', borderBottom:'1px solid var(--border)', padding:'0.9rem 1.5rem', display:'flex', alignItems:'center', gap:'1rem' },
  logo: { fontSize:'1.2rem', fontWeight:'bold', color:'var(--accent)', flex:1 },
  role: { color:'var(--text-muted)', fontSize:'0.85rem', background:'var(--surface2)', padding:'0.3rem 0.8rem', borderRadius:'12px' },
  logout: { background:'transparent', border:'1px solid var(--border)', color:'var(--text-muted)', padding:'0.35rem 0.8rem', borderRadius:'6px', fontSize:'0.85rem' },
  main: { padding:'1.5rem', maxWidth:'960px', margin:'0 auto', display:'flex', flexDirection:'column', gap:'1.5rem' },
  sectionTitle: { color:'var(--text)', fontSize:'1rem' },
};
