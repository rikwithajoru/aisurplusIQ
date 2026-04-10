import { useState } from 'react';
import MapPicker from './MapPicker';

export default function FoodListingForm({ onSubmit }) {
  const [form, setForm] = useState({ foodName:'', quantity:'', expiryTime:'', location:'', disposition:'donate', discount:'' });
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState('');

  function handleMapPick({ lat, lng }) {
    setCoords({ lat, lng });
    // Reverse geocode using free Nominatim API
    fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
      .then(r => r.json())
      .then(d => setForm(f => ({ ...f, location: d.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}` })))
      .catch(() => setForm(f => ({ ...f, location: `${lat.toFixed(4)}, ${lng.toFixed(4)}` })));
  }

  async function handleSubmit(e) {
    e.preventDefault(); setError('');
    if (!form.foodName || !form.quantity || !form.expiryTime || !form.location) {
      setError('All fields are required'); return;
    }
    try {
      await onSubmit({ ...form, quantity: Number(form.quantity), coordinates: coords,
        discount: form.disposition === 'sell' ? Number(form.discount) : 0 });
      setForm({ foodName:'', quantity:'', expiryTime:'', location:'', disposition:'donate', discount:'' });
      setCoords(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create listing');
    }
  }

  return (
    <div style={s.wrapper}>
      <div style={s.box}>
        <h3 style={s.heading}>🍱 Post Food Listing</h3>
        <form onSubmit={handleSubmit} style={s.form}>
          <input placeholder="Food Name" value={form.foodName} onChange={e => setForm({...form, foodName:e.target.value})} />
          <input type="number" placeholder="Quantity (kg)" value={form.quantity} onChange={e => setForm({...form, quantity:e.target.value})} min="0" />
          <input type="datetime-local" value={form.expiryTime} onChange={e => setForm({...form, expiryTime:e.target.value})} />
          <input placeholder="Location (click map to auto-fill)" value={form.location}
            onChange={e => setForm({...form, location:e.target.value})} />

          <div style={s.dispRow}>
            <span style={s.dispLabel}>Disposition:</span>
            {['donate','sell'].map(d => (
              <label key={d} style={s.radio}>
                <input type="radio" value={d} checked={form.disposition===d}
                  onChange={() => setForm({...form, disposition:d, discount:''})}
                  style={{ width:'auto', marginRight:'4px' }} />
                {d === 'donate' ? '🤝 Donate' : '🏷️ Sell with Discount'}
              </label>
            ))}
          </div>

          {form.disposition === 'sell' && (
            <input type="number" placeholder="Discount %" value={form.discount}
              onChange={e => setForm({...form, discount:e.target.value})} min="1" max="100" />
          )}

          {error && <p style={s.error}>{error}</p>}
          <button style={s.btn} type="submit">Post Listing</button>
        </form>
      </div>

      <p style={s.mapHint}>📍 Click on the map to set pickup location</p>
      <MapPicker onPick={handleMapPick} height="260px" />
    </div>
  );
}

const s = {
  wrapper: { display:'flex', flexDirection:'column', gap:'0.75rem' },
  box: { background:'var(--surface)', border:'1px solid var(--border)', borderRadius:'10px', padding:'1.25rem' },
  heading: { color:'var(--accent)', marginBottom:'1rem', fontSize:'1rem' },
  form: { display:'flex', flexDirection:'column', gap:'0.75rem' },
  btn: { padding:'0.7rem', background:'var(--accent)', color:'#0f1117', border:'none', borderRadius:'6px', fontWeight:'bold', fontSize:'0.95rem' },
  error: { color:'var(--danger)', fontSize:'0.85rem' },
  dispRow: { display:'flex', alignItems:'center', gap:'1rem', flexWrap:'wrap' },
  dispLabel: { color:'var(--text-muted)', fontSize:'0.9rem' },
  radio: { display:'flex', alignItems:'center', gap:'4px', color:'var(--text)', fontSize:'0.9rem', cursor:'pointer' },
  mapHint: { color:'var(--text-muted)', fontSize:'0.8rem' },
};
