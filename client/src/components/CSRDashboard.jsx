import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function CSRDashboard() {
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/csr/metrics')
      .then(r => setMetrics(r.data))
      .catch(() => setError('Failed to load CSR metrics'));
  }, []);

  if (error) return <p style={{ color: 'var(--danger)' }}>{error}</p>;
  if (!metrics) return <p style={{ color: 'var(--text-muted)' }}>Loading metrics...</p>;

  return (
    <div style={s.box}>
      <h3 style={s.heading}>🌱 CSR Impact</h3>
      <div style={s.grid}>
        <Stat label="Food Saved" value={`${metrics.totalFoodSaved} kg`} icon="🥗" />
        <Stat label="People Fed" value={metrics.peopleFed} icon="👥" />
        <Stat label="CO₂ Reduced" value={`${metrics.co2Reduced} kg`} icon="🌍" />
      </div>
    </div>
  );
}

function Stat({ label, value, icon }) {
  return (
    <div style={s.stat}>
      <div style={s.icon}>{icon}</div>
      <div style={s.value}>{value}</div>
      <div style={s.label}>{label}</div>
    </div>
  );
}

const s = {
  box: { background:'var(--surface)', border:'1px solid var(--border)', borderRadius:'10px', padding:'1.25rem' },
  heading: { color:'var(--accent)', marginBottom:'1rem', fontSize:'1rem' },
  grid: { display:'flex', gap:'0.75rem', flexWrap:'wrap' },
  stat: { background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:'8px', padding:'1rem 1.25rem', textAlign:'center', flex:1, minWidth:'90px' },
  icon: { fontSize:'1.5rem', marginBottom:'0.4rem' },
  value: { fontSize:'1.4rem', fontWeight:'bold', color:'var(--accent)' },
  label: { fontSize:'0.75rem', color:'var(--text-muted)', marginTop:'0.25rem' },
};
