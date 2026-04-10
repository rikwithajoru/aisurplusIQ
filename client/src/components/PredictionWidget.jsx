import { useState } from 'react';
import api from '../api/axios';

export default function PredictionWidget({ onDecision }) {
  const [form, setForm] = useState({ day_of_week: '0', previous_quantity: '', demand: '' });
  const [result, setResult] = useState(null);
  const [decision, setDecision] = useState(null);
  const [discount, setDiscount] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setResult(null); setDecision(null); setLoading(true);
    try {
      const res = await api.post('/api/food/predict', {
        day_of_week: Number(form.day_of_week),
        previous_quantity: Number(form.previous_quantity),
        demand: Number(form.demand),
      });
      setResult(res.data.predicted_surplus);
    } catch (err) {
      setError(err.response?.data?.error || 'Prediction failed — is the ML service running?');
    } finally { setLoading(false); }
  }

  function handleDecision(type) {
    setDecision(type);
    if (onDecision) onDecision({ disposition: type, discount: type === 'sell' ? Number(discount) : 0 });
  }

  return (
    <div style={s.box}>
      <h3 style={s.heading}>🤖 Surplus Predictor</h3>
      <form onSubmit={handleSubmit} style={s.form}>
        <select value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value })}>
          {days.map((d, i) => <option key={i} value={i}>{d}</option>)}
        </select>
        <input type="number" placeholder="Previous Quantity (kg)" value={form.previous_quantity}
          onChange={e => setForm({ ...form, previous_quantity: e.target.value })} min="0" required />
        <input type="number" placeholder="Expected Demand (kg)" value={form.demand}
          onChange={e => setForm({ ...form, demand: e.target.value })} min="0" required />
        <button style={s.btn} type="submit" disabled={loading}>
          {loading ? 'Predicting...' : 'Predict Surplus'}
        </button>
      </form>

      {error && <p style={s.error}>{error}</p>}

      {result !== null && (
        <div style={s.resultBox}>
          <p style={s.resultText}>Predicted Surplus: <strong>{result.toFixed(2)} kg</strong></p>
          {result > 0 ? (
            <>
              <p style={s.prompt}>What would you like to do with the surplus?</p>
              <div style={s.decisionRow}>
                <button style={{ ...s.decisionBtn, ...(decision === 'donate' ? s.donateActive : s.donateIdle) }}
                  onClick={() => handleDecision('donate')}>🤝 Donate</button>
                <button style={{ ...s.decisionBtn, ...(decision === 'sell' ? s.sellActive : s.sellIdle) }}
                  onClick={() => handleDecision('sell')}>🏷️ Sell with Discount</button>
              </div>
              {decision === 'sell' && (
                <div style={s.discountRow}>
                  <input type="number" placeholder="Discount %" value={discount}
                    onChange={e => setDiscount(e.target.value)} min="1" max="100" style={{ width:'130px' }} />
                  <button style={s.btn} onClick={() => handleDecision('sell')}>Apply</button>
                </div>
              )}
              {decision && (
                <p style={s.decided}>
                  {decision === 'donate' ? '✅ Set to Donate' : `✅ Sell at ${discount || 0}% discount`}
                </p>
              )}
            </>
          ) : (
            <p style={{ color:'var(--text-muted)', fontSize:'0.9rem' }}>No surplus predicted — no action needed.</p>
          )}
        </div>
      )}
    </div>
  );
}

const s = {
  box: { background:'var(--surface)', border:'1px solid var(--border)', borderRadius:'10px', padding:'1.25rem' },
  heading: { color:'var(--accent)', marginBottom:'1rem', fontSize:'1rem' },
  form: { display:'flex', flexDirection:'column', gap:'0.75rem' },
  btn: { padding:'0.65rem', background:'var(--accent)', color:'#0f1117', border:'none', borderRadius:'6px', fontWeight:'bold', fontSize:'0.95rem' },
  error: { color:'var(--danger)', fontSize:'0.85rem', marginTop:'0.5rem' },
  resultBox: { marginTop:'1rem', padding:'1rem', background:'var(--surface2)', borderRadius:'8px', border:'1px solid var(--border)' },
  resultText: { color:'var(--accent)', fontWeight:'bold', marginBottom:'0.75rem' },
  prompt: { color:'var(--text-muted)', marginBottom:'0.75rem', fontSize:'0.9rem' },
  decisionRow: { display:'flex', gap:'0.75rem', flexWrap:'wrap' },
  decisionBtn: { padding:'0.6rem 1.2rem', border:'2px solid', borderRadius:'6px', fontWeight:'bold', fontSize:'0.9rem' },
  donateIdle: { borderColor:'var(--donate)', color:'var(--donate)', background:'transparent' },
  donateActive: { borderColor:'var(--donate)', color:'#0f1117', background:'var(--donate)' },
  sellIdle: { borderColor:'var(--sell)', color:'var(--sell)', background:'transparent' },
  sellActive: { borderColor:'var(--sell)', color:'#0f1117', background:'var(--sell)' },
  discountRow: { display:'flex', gap:'0.5rem', alignItems:'center', marginTop:'0.75rem' },
  decided: { color:'var(--accent)', marginTop:'0.75rem', fontWeight:'bold', fontSize:'0.9rem' },
};
