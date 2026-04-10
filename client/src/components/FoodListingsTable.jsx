export default function FoodListingsTable({ listings, onClaim }) {
  if (!listings.length) return <p style={{ color:'var(--text-muted)', padding:'1rem 0' }}>No listings found.</p>;

  return (
    <div style={{ overflowX:'auto', borderRadius:'8px', border:'1px solid var(--border)' }}>
      <table style={s.table}>
        <thead>
          <tr>
            {['Food Name','Qty (kg)','Expiry','Location','Disposition','Status', onClaim ? 'Action' : null]
              .filter(Boolean).map(h => <th key={h} style={s.th}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {listings.map((l, i) => (
            <tr key={l._id} style={{ ...s.tr, background: i % 2 === 0 ? 'var(--surface)' : 'var(--surface2)' }}>
              <td style={s.td}>{l.foodName}</td>
              <td style={s.td}>{l.quantity}</td>
              <td style={s.td}>{new Date(l.expiryTime).toLocaleString()}</td>
              <td style={s.td}>{l.location}</td>
              <td style={s.td}>
                {l.disposition === 'sell'
                  ? <span style={s.sell}>🏷️ {l.discount}% off</span>
                  : <span style={s.donate}>🤝 Donate</span>}
              </td>
              <td style={s.td}>
                <span style={l.status === 'available' ? s.available : s.claimed}>{l.status}</span>
              </td>
              {onClaim && (
                <td style={s.td}>
                  {l.status === 'available' && (
                    <button style={s.btn} onClick={() => onClaim(l._id)}>Claim</button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const s = {
  table: { width:'100%', borderCollapse:'collapse', fontSize:'0.875rem' },
  th: { background:'var(--surface2)', color:'var(--accent)', padding:'0.75rem 1rem', textAlign:'left', fontWeight:'600', borderBottom:'1px solid var(--border)' },
  tr: { borderBottom:'1px solid var(--border)' },
  td: { padding:'0.7rem 1rem', color:'var(--text)' },
  btn: { padding:'0.3rem 0.9rem', background:'var(--accent)', color:'#0f1117', border:'none', borderRadius:'4px', fontWeight:'bold', fontSize:'0.8rem' },
  available: { padding:'0.2rem 0.7rem', borderRadius:'12px', background:'rgba(74,222,128,0.15)', color:'var(--accent)', fontSize:'0.8rem' },
  claimed: { padding:'0.2rem 0.7rem', borderRadius:'12px', background:'rgba(248,113,113,0.15)', color:'var(--danger)', fontSize:'0.8rem' },
  donate: { padding:'0.2rem 0.7rem', borderRadius:'12px', background:'rgba(74,222,128,0.15)', color:'var(--donate)', fontSize:'0.8rem' },
  sell: { padding:'0.2rem 0.7rem', borderRadius:'12px', background:'rgba(251,146,60,0.15)', color:'var(--sell)', fontSize:'0.8rem' },
};
