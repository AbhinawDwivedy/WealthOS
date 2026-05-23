import { useState, useEffect } from 'react';
import Card from '../components/Card';
import { getAlerts, createAlert, deleteAlert, getStocks } from '../api';
import toast from 'react-hot-toast';

const DEMO_STOCKS = [
  { stock_id: 1, ticker: 'AAPL', company_name: 'Apple Inc.', current_price: 189.50 },
  { stock_id: 2, ticker: 'GOOGL', company_name: 'Alphabet Inc.', current_price: 141.80 },
  { stock_id: 3, ticker: 'MSFT', company_name: 'Microsoft Corp.', current_price: 378.90 },
  { stock_id: 5, ticker: 'TSLA', company_name: 'Tesla Inc.', current_price: 248.40 },
  { stock_id: 6, ticker: 'NVDA', company_name: 'NVIDIA Corp.', current_price: 875.30 },
];

const DEMO_ALERTS = [
  { alert_id: 1, ticker: 'AAPL', company_name: 'Apple Inc.', target_price: 200.00, condition_type: 'ABOVE', is_triggered: 0, current_price: 189.50, created_at: '2026-05-01T10:00:00' },
  { alert_id: 2, ticker: 'TSLA', company_name: 'Tesla Inc.', target_price: 200.00, condition_type: 'BELOW', is_triggered: 0, current_price: 248.40, created_at: '2026-05-01T11:00:00' },
  { alert_id: 3, ticker: 'NVDA', company_name: 'NVIDIA Corp.', target_price: 900.00, condition_type: 'ABOVE', is_triggered: 0, current_price: 875.30, created_at: '2026-05-01T12:00:00' },
];

const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [form, setForm] = useState({ stock_id: '', target_price: '', condition_type: 'ABOVE' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    getAlerts().then(setAlerts).catch(() => setAlerts(DEMO_ALERTS));
    getStocks().then(setStocks).catch(() => setStocks(DEMO_STOCKS));
  };

  useEffect(() => { loadData(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.stock_id || !form.target_price) {
      toast.error('Select a stock and set target price');
      return;
    }
    setSubmitting(true);
    try {
      await createAlert(Number(form.stock_id), Number(form.target_price), form.condition_type);
      toast.success('Alert created! 🔔');
      setForm({ stock_id: '', target_price: '', condition_type: 'ABOVE' });
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create alert');
    }
    setSubmitting(false);
  };

  const handleDelete = async (id) => {
    try {
      await deleteAlert(id);
      toast.success('Alert removed');
      setAlerts(alerts.filter(a => a.alert_id !== id));
    } catch {
      toast.error('Failed to delete');
    }
  };

  return (
    <div>
      <div className="page-header animate-in">
        <h2>Alerts</h2>
        <p>Set price alerts and get notified when targets are hit</p>
      </div>

      <div className="two-col">
        {/* Create Alert Form */}
        <Card noHover className="animate-in animate-in-delay-1">
          <div className="chart-header">🔔 Create Alert</div>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Stock</label>
              <select className="form-select" value={form.stock_id}
                onChange={e => setForm({ ...form, stock_id: e.target.value })}>
                <option value="">Select stock...</option>
                {stocks.map(s => (
                  <option key={s.stock_id} value={s.stock_id}>
                    {s.ticker} — ${fmt(s.current_price)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Condition</label>
              <select className="form-select" value={form.condition_type}
                onChange={e => setForm({ ...form, condition_type: e.target.value })}>
                <option value="ABOVE">Price Goes Above ▲</option>
                <option value="BELOW">Price Goes Below ▼</option>
              </select>
            </div>
            <div className="form-group">
              <label>Target Price ($)</label>
              <input type="number" className="form-input" step="0.01" placeholder="e.g. 200.00"
                value={form.target_price} onChange={e => setForm({ ...form, target_price: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Alert'}
            </button>
          </form>
        </Card>

        {/* Alert Stats */}
        <Card noHover className="animate-in animate-in-delay-2">
          <div className="chart-header">📊 Alert Summary</div>
          <div className="stats-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ padding: 20, background: 'rgba(99,102,241,0.08)', borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800 }}>{alerts.length}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>Total Alerts</div>
            </div>
            <div style={{ padding: 20, background: 'var(--green-bg)', borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--green)' }}>
                {alerts.filter(a => a.is_triggered).length}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>Triggered</div>
            </div>
            <div style={{ padding: 20, background: 'var(--amber-bg)', borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--amber)' }}>
                {alerts.filter(a => !a.is_triggered).length}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>Pending</div>
            </div>
            <div style={{ padding: 20, background: 'var(--red-bg)', borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--cyan)' }}>
                {new Set(alerts.map(a => a.ticker)).size}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>Stocks Tracked</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Active Alerts Table */}
      <Card noHover className="animate-in" style={{ animationDelay: '0.2s' }}>
        <div className="chart-header">Active Alerts</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Stock</th>
                <th>Condition</th>
                <th>Target Price</th>
                <th>Current Price</th>
                <th>Status</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map(a => (
                <tr key={a.alert_id}>
                  <td>
                    <div className="ticker">{a.ticker}</div>
                    <div className="company">{a.company_name}</div>
                  </td>
                  <td>
                    <span style={{
                      color: a.condition_type === 'ABOVE' ? 'var(--green)' : 'var(--red)',
                      fontWeight: 600,
                    }}>
                      {a.condition_type === 'ABOVE' ? '▲ Above' : '▼ Below'}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600 }}>${fmt(a.target_price)}</td>
                  <td>${fmt(a.current_price)}</td>
                  <td>
                    <span className={`badge ${a.is_triggered ? 'triggered' : 'pending'}`}>
                      {a.is_triggered ? '✓ Triggered' : '⏳ Pending'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                    {new Date(a.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(a.alert_id)}>
                      ✕ Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {alerts.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">🔔</div>
              <p>No alerts set. Create one above!</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
