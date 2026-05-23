import { useState, useEffect } from 'react';
import Card from '../components/Card';
import { buyStock, sellStock, getTransactions, getStocks, getHoldings } from '../api';
import toast from 'react-hot-toast';

const DEMO_STOCKS = [
  { stock_id: 1, ticker: 'AAPL', company_name: 'Apple Inc.', current_price: 189.50 },
  { stock_id: 2, ticker: 'GOOGL', company_name: 'Alphabet Inc.', current_price: 141.80 },
  { stock_id: 3, ticker: 'MSFT', company_name: 'Microsoft Corp.', current_price: 378.90 },
  { stock_id: 4, ticker: 'AMZN', company_name: 'Amazon.com Inc.', current_price: 178.25 },
  { stock_id: 5, ticker: 'TSLA', company_name: 'Tesla Inc.', current_price: 248.40 },
  { stock_id: 6, ticker: 'NVDA', company_name: 'NVIDIA Corp.', current_price: 875.30 },
  { stock_id: 7, ticker: 'META', company_name: 'Meta Platforms', current_price: 505.75 },
  { stock_id: 8, ticker: 'JPM', company_name: 'JPMorgan Chase', current_price: 198.60 },
  { stock_id: 9, ticker: 'V', company_name: 'Visa Inc.', current_price: 279.30 },
  { stock_id: 10, ticker: 'JNJ', company_name: 'Johnson & Johnson', current_price: 156.20 },
];

const DEMO_TXN = [
  { txn_id: 1, ticker: 'AAPL', txn_type: 'BUY', quantity: 20, price: 182.00, total_amount: 3640.00, description: 'Bought 20 shares at $182.00', created_at: '2026-04-28T10:00:00' },
  { txn_id: 2, ticker: 'AAPL', txn_type: 'BUY', quantity: 15, price: 186.50, total_amount: 2797.50, description: 'Bought 15 shares at $186.50', created_at: '2026-04-29T11:00:00' },
  { txn_id: 3, ticker: 'MSFT', txn_type: 'BUY', quantity: 10, price: 370.00, total_amount: 3700.00, description: 'Bought 10 shares at $370.00', created_at: '2026-04-30T09:00:00' },
  { txn_id: 4, ticker: 'NVDA', txn_type: 'BUY', quantity: 5, price: 850.00, total_amount: 4250.00, description: 'Bought 5 shares at $850.00', created_at: '2026-05-01T14:00:00' },
  { txn_id: 5, ticker: 'JPM', txn_type: 'BUY', quantity: 25, price: 192.00, total_amount: 4800.00, description: 'Bought 25 shares at $192.00', created_at: '2026-05-01T15:00:00' },
];

const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Transactions() {
  const [stocks, setStocks] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [holdings, setHoldings] = useState([]);
  const [buyForm, setBuyForm] = useState({ stock_id: '', quantity: '', price: '' });
  const [sellForm, setSellForm] = useState({ stock_id: '', quantity: '', price: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    getStocks().then(setStocks).catch(() => setStocks(DEMO_STOCKS));
    getTransactions().then(setTransactions).catch(() => setTransactions(DEMO_TXN));
    getHoldings().then(setHoldings).catch(() => setHoldings([]));
  };

  useEffect(() => { loadData(); }, []);

  const handleBuy = async (e) => {
    e.preventDefault();
    if (!buyForm.stock_id || !buyForm.quantity || !buyForm.price) {
      toast.error('Fill all fields'); return;
    }
    setSubmitting(true);
    try {
      await buyStock(Number(buyForm.stock_id), Number(buyForm.quantity), Number(buyForm.price));
      toast.success(`Bought ${buyForm.quantity} shares successfully! ✅`);
      setBuyForm({ stock_id: '', quantity: '', price: '' });
      loadData();
    } catch (err) {
      toast.error(err.message || 'Buy failed');
    }
    setSubmitting(false);
  };

  const handleSell = async (e) => {
    e.preventDefault();
    if (!sellForm.stock_id || !sellForm.quantity || !sellForm.price) {
      toast.error('Fill all fields'); return;
    }
    setSubmitting(true);
    try {
      const res = await sellStock(Number(sellForm.stock_id), Number(sellForm.quantity), Number(sellForm.price));
      toast.success(`Sold ${sellForm.quantity} shares! Gain: $${fmt(res.data?.realized_gain || 0)} 💰`);
      setSellForm({ stock_id: '', quantity: '', price: '' });
      loadData();
    } catch (err) {
      toast.error(err.message || 'Sell failed');
    }
    setSubmitting(false);
  };

  const onBuyStockSelect = (stock_id) => {
    const stock = stocks.find(s => s.stock_id === Number(stock_id));
    setBuyForm({ ...buyForm, stock_id, price: stock ? stock.current_price : '' });
  };

  const onSellStockSelect = (stock_id) => {
    const stock = stocks.find(s => s.stock_id === Number(stock_id));
    setSellForm({ ...sellForm, stock_id, price: stock ? stock.current_price : '' });
  };

  return (
    <div>
      <div className="page-header animate-in">
        <h2>Transactions</h2>
        <p>Buy and sell stocks, view transaction history</p>
      </div>

      {/* Buy & Sell Forms */}
      <div className="two-col">
        <Card noHover className="animate-in animate-in-delay-1">
          <div className="chart-header" style={{ color: 'var(--green)' }}>🛒 Buy Stock</div>
          <form onSubmit={handleBuy}>
            <div className="form-group">
              <label>Select Stock</label>
              <select className="form-select" value={buyForm.stock_id} onChange={e => onBuyStockSelect(e.target.value)}>
                <option value="">Choose a stock...</option>
                {stocks.map(s => (
                  <option key={s.stock_id} value={s.stock_id}>{s.ticker} — {s.company_name} (${fmt(s.current_price)})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Quantity</label>
              <input type="number" className="form-input" placeholder="e.g. 10" min="1"
                value={buyForm.quantity} onChange={e => setBuyForm({...buyForm, quantity: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Price per Share ($)</label>
              <input type="number" className="form-input" placeholder="e.g. 189.50" step="0.01"
                value={buyForm.price} onChange={e => setBuyForm({...buyForm, price: e.target.value})} />
            </div>
            {buyForm.quantity && buyForm.price && (
              <div style={{ padding: '12px 16px', background: 'var(--green-bg)', borderRadius: 8, marginBottom: 16, fontSize: '0.9rem' }}>
                <strong>Estimated Cost:</strong> ${fmt(buyForm.quantity * buyForm.price)}
              </div>
            )}
            <button type="submit" className="btn btn-success" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Processing...' : 'Buy Now'}
            </button>
          </form>
        </Card>

        <Card noHover className="animate-in animate-in-delay-2">
          <div className="chart-header" style={{ color: 'var(--red)' }}>💸 Sell Stock (FIFO)</div>
          <form onSubmit={handleSell}>
            <div className="form-group">
              <label>Select Stock</label>
              <select className="form-select" value={sellForm.stock_id} onChange={e => onSellStockSelect(e.target.value)}>
                <option value="">Choose a stock...</option>
                {stocks.map(s => (
                  <option key={s.stock_id} value={s.stock_id}>{s.ticker} — {s.company_name} (${fmt(s.current_price)})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Quantity</label>
              <input type="number" className="form-input" placeholder="e.g. 5" min="1"
                value={sellForm.quantity} onChange={e => setSellForm({...sellForm, quantity: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Sell Price ($)</label>
              <input type="number" className="form-input" placeholder="e.g. 195.00" step="0.01"
                value={sellForm.price} onChange={e => setSellForm({...sellForm, price: e.target.value})} />
            </div>
            {sellForm.quantity && sellForm.price && (
              <div style={{ padding: '12px 16px', background: 'var(--red-bg)', borderRadius: 8, marginBottom: 16, fontSize: '0.9rem' }}>
                <strong>Estimated Proceeds:</strong> ${fmt(sellForm.quantity * sellForm.price)}
              </div>
            )}
            <button type="submit" className="btn btn-danger" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Processing...' : 'Sell (FIFO)'}
            </button>
          </form>
        </Card>
      </div>

      {/* Transaction History */}
      <Card noHover className="animate-in" style={{ animationDelay: '0.2s' }}>
        <div className="chart-header">Transaction History</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th><th>Stock</th><th>Type</th><th>Qty</th><th>Price</th><th>Total</th><th>Description</th><th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t, i) => (
                <tr key={t.txn_id || i}>
                  <td style={{ color: 'var(--text-muted)' }}>#{t.txn_id}</td>
                  <td className="ticker">{t.ticker || '—'}</td>
                  <td><span className={`badge ${t.txn_type === 'BUY' ? 'buy' : 'sell'}`}>{t.txn_type}</span></td>
                  <td>{t.quantity}</td>
                  <td>${fmt(t.price)}</td>
                  <td style={{ fontWeight: 600 }}>${fmt(t.total_amount)}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.description || '—'}
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                    {new Date(t.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {transactions.length === 0 && (
            <div className="empty-state"><div className="empty-icon">📋</div><p>No transactions yet</p></div>
          )}
        </div>
      </Card>
    </div>
  );
}
