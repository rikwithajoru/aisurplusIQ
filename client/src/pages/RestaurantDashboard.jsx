import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import FoodListingForm from '../components/FoodListingForm';
import FoodListingsTable from '../components/FoodListingsTable';
import PredictionWidget from '../components/PredictionWidget';
import CSRDashboard from '../components/CSRDashboard';

const TABS = [['post','🍱 Post Food'],['predict','🤖 Predict'],['listings','📋 Listings'],['csr','🌱 CSR']];

export default function RestaurantDashboard() {
  const { logout } = useAuth();
  const [tab, setTab] = useState('post');
  const [listings, setListings] = useState([]);

  useEffect(() => {
    api.get('/api/food').then(r => setListings(r.data)).catch(() => {});
  }, []);

  async function handlePost(data) {
    const res = await api.post('/api/food', data);
    setListings(prev => [res.data, ...prev]);
  }

  return (
    <div style={s.page}>
      <header style={s.header}>
        <span style={s.logo}>🌿 Surplus IQ</span>
        <span style={s.role}>Restaurant</span>
        <button style={s.logout} onClick={logout}>Logout</button>
      </header>

      <nav style={s.nav}>
        {TABS.map(([k, l]) => (
          <button key={k} style={{ ...s.tab, ...(tab === k ? s.activeTab : {}) }} onClick={() => setTab(k)}>{l}</button>
        ))}
      </nav>

      <main style={s.main}>
        {tab === 'post'     && <FoodListingForm onSubmit={handlePost} />}
        {tab === 'predict'  && <PredictionWidget />}
        {tab === 'listings' && <><h3 style={s.sectionTitle}>Your Listings</h3><FoodListingsTable listings={listings} /></>}
        {tab === 'csr'      && <CSRDashboard />}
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
  nav: { display:'flex', background:'var(--surface)', borderBottom:'1px solid var(--border)', overflowX:'auto' },
  tab: { padding:'0.8rem 1.25rem', border:'none', background:'transparent', color:'var(--text-muted)', fontSize:'0.9rem', whiteSpace:'nowrap', borderBottom:'2px solid transparent' },
  activeTab: { color:'var(--accent)', borderBottom:'2px solid var(--accent)' },
  main: { padding:'1.5rem', maxWidth:'960px', margin:'0 auto' },
  sectionTitle: { color:'var(--text)', marginBottom:'1rem', fontSize:'1rem' },
};
