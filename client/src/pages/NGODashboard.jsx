import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import FoodListingsTable from '../components/FoodListingsTable';
import MapPicker from '../components/MapPicker';

const STATUS_LABEL = { pending:'⏳ Pending', picked_up:'🚚 Picked Up', delivered:'✅ Delivered' };
const STATUS_COLOR = { pending:'rgba(251,191,36,0.15)', picked_up:'rgba(96,165,250,0.15)', delivered:'rgba(74,222,128,0.15)' };
const STATUS_TEXT  = { pending:'var(--warn)', picked_up:'#60a5fa', delivered:'var(--accent)' };

export default function NGODashboard() {
  const { logout } = useAuth();
  const [tab, setTab] = useState('available');
  const [listings, setListings] = useState([]);
  const [claims, setClaims] = useState([]);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    api.get('/api/food').then(r => setListings(r.data)).catch(() => setError('Failed to load listings'));
    api.get('/api/claims/my').then(r => setClaims(r.data)).catch(() => {});
  }, []);

  async function handleClaim(id) {
    setError('');
    try {
      const res = await api.post('/api/claims', { foodListingId: id });
      setListings(prev => prev.map(l => l._id === id ? { ...l, status:'claimed' } : l));
      setClaims(prev => [res.data, ...prev]);
      setTab('tracking');
    } catch (err) {
      setError(err.response?.data?.error || 'Claim failed');
    }
  }

  return (
    <div style={s.page}>
      <header style={s.header}>
        <span style={s.logo}>🌿 Surplus IQ</span>
        <span style={s.role}>NGO</span>
        <button style={s.logout} onClick={logout}>Logout</button>
      </header>

      <nav style={s.nav}>
        {[['available','🍱 Available Food'],['tracking','🚚 My Deliveries']].map(([k,l]) => (
          <button key={k} style={{ ...s.tab, ...(tab===k ? s.activeTab : {}) }} onClick={() => setTab(k)}>{l}</button>
        ))}
      </nav>

      <main style={s.main}>
        {tab === 'available' && (
          <>
            {error && <p style={{ color:'var(--danger)', marginBottom:'1rem' }}>{error}</p>}
            <FoodListingsTable listings={listings} onClaim={handleClaim} />
          </>
        )}

        {tab === 'tracking' && (
          <>
            <MapPicker
              height="280px"
              markers={claims.map(c => ({
                lat: c.foodListingId?.coordinates?.lat,
                lng: c.foodListingId?.coordinates?.lng,
                label: `${c.foodListingId?.foodName} — ${c.status}`,
              })).filter(m => m.lat)}
            />
            <h3 style={s.sectionTitle}>Delivery Tracking</h3>
            {claims.length === 0 && <p style={{ color:'var(--text-muted)' }}>No claims yet.</p>}
            {claims.map(claim => (
              <div key={claim._id} style={{ ...s.claimCard, background: STATUS_COLOR[claim.status] || 'var(--surface)' }}>
                <div style={s.claimHeader}>
                  <strong style={{ color:'var(--text)' }}>{claim.foodListingId?.foodName || 'Food Item'}</strong>
                  <span style={{ ...s.badge, color: STATUS_TEXT[claim.status] }}>{STATUS_LABEL[claim.status]}</span>
                </div>
                <p style={s.meta}>📍 {claim.foodListingId?.location}</p>
                <p style={s.meta}>📦 {claim.foodListingId?.quantity} kg</p>

                <div style={s.agentBox}>
                  <p style={s.agentTitle}>Delivery Agent</p>
                  <p style={s.meta}>👤 {claim.deliveryAgent?.name}</p>
                  <p style={s.meta}>📞 <a href={`tel:${claim.deliveryAgent?.phone}`}>{claim.deliveryAgent?.phone}</a></p>
                  <p style={s.meta}>✉️ <a href={`mailto:${claim.deliveryAgent?.email}`}>{claim.deliveryAgent?.email}</a></p>
                </div>

                <button style={s.toggleBtn} onClick={() => setExpanded(expanded === claim._id ? null : claim._id)}>
                  {expanded === claim._id ? 'Hide Timeline ▲' : 'View Timeline ▼'}
                </button>

                {expanded === claim._id && (
                  <div style={s.timeline}>
                    {claim.deliveryUpdates?.map((u, i) => (
                      <div key={i} style={s.timelineItem}>
                        <div style={s.dot} />
                        <div>
                          <p style={{ color: STATUS_TEXT[u.status] || 'var(--text)', fontWeight:'bold', margin:0, fontSize:'0.85rem' }}>
                            {STATUS_LABEL[u.status] || u.status}
                          </p>
                          <p style={{ color:'var(--text-muted)', margin:0, fontSize:'0.82rem' }}>{u.message}</p>
                          <p style={{ color:'var(--border)', margin:0, fontSize:'0.75rem' }}>{new Date(u.timestamp).toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </>
        )}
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
  nav: { display:'flex', background:'var(--surface)', borderBottom:'1px solid var(--border)' },
  tab: { padding:'0.8rem 1.25rem', border:'none', background:'transparent', color:'var(--text-muted)', fontSize:'0.9rem', borderBottom:'2px solid transparent' },
  activeTab: { color:'var(--accent)', borderBottom:'2px solid var(--accent)' },
  main: { padding:'1.5rem', maxWidth:'960px', margin:'0 auto' },
  map: { height:'280px', borderRadius:'10px', border:'1px solid var(--border)', marginBottom:'1.5rem' },
  sectionTitle: { color:'var(--text)', marginBottom:'1rem', fontSize:'1rem' },
  claimCard: { borderRadius:'10px', padding:'1.25rem', marginBottom:'1rem', border:'1px solid var(--border)' },
  claimHeader: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'0.5rem' },
  badge: { fontSize:'0.85rem', fontWeight:'bold' },
  meta: { color:'var(--text-muted)', fontSize:'0.875rem', margin:'0.2rem 0' },
  agentBox: { background:'var(--surface2)', borderRadius:'8px', padding:'0.85rem', margin:'0.75rem 0', border:'1px solid var(--border)' },
  agentTitle: { color:'var(--accent)', fontWeight:'bold', marginBottom:'0.4rem', fontSize:'0.875rem' },
  toggleBtn: { background:'transparent', border:'1px solid var(--border)', color:'var(--text-muted)', padding:'0.35rem 0.8rem', borderRadius:'6px', fontSize:'0.8rem' },
  timeline: { marginTop:'0.75rem', paddingLeft:'1rem', borderLeft:'2px solid var(--accent)' },
  timelineItem: { display:'flex', gap:'0.75rem', marginBottom:'0.75rem', alignItems:'flex-start' },
  dot: { width:'10px', height:'10px', borderRadius:'50%', background:'var(--accent)', marginTop:'4px', flexShrink:0 },
};
