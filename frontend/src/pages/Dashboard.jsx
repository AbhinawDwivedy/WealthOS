import { useState, useEffect } from 'react';
import Card from '../components/Card';
import { DoughnutChart, BarChart } from '../components/StockChart';
import { getDashboard } from '../api';
import { HiOutlineCurrencyDollar, HiOutlineArrowTrendingUp, HiOutlineBriefcase, HiOutlineBanknotes } from 'react-icons/hi2';

// Demo data used when backend is unavailable
const DEMO = {
  balance: 82230.00,
  totalValue: 34520.50,
  totalInvested: 32770.00,
  totalGain: 1750.50,
  totalRealizedGain: 0,
  gainPct: '5.34',
  holdingsCount: 6,
  holdings: [
    { ticker: 'AAPL', company_name: 'Apple Inc.', quantity: 35, avg_price: 183.71, current_price: 189.50, current_value: 6632.50, invested_value: 6430.00, unrealized_gain: 202.50, gain_pct: 3.15, sector: 'Technology' },
    { ticker: 'MSFT', company_name: 'Microsoft Corp.', quantity: 10, avg_price: 370.00, current_price: 378.90, current_value: 3789.00, invested_value: 3700.00, unrealized_gain: 89.00, gain_pct: 2.41, sector: 'Technology' },
    { ticker: 'NVDA', company_name: 'NVIDIA Corp.', quantity: 5, avg_price: 850.00, current_price: 875.30, current_value: 4376.50, invested_value: 4250.00, unrealized_gain: 126.50, gain_pct: 2.98, sector: 'Semiconductors' },
    { ticker: 'JPM', company_name: 'JPMorgan Chase', quantity: 25, avg_price: 192.00, current_price: 198.60, current_value: 4965.00, invested_value: 4800.00, unrealized_gain: 165.00, gain_pct: 3.44, sector: 'Finance' },
    { ticker: 'TSLA', company_name: 'Tesla Inc.', quantity: 8, avg_price: 240.00, current_price: 248.40, current_value: 1987.20, invested_value: 1920.00, unrealized_gain: 67.20, gain_pct: 3.50, sector: 'Automotive' },
    { ticker: 'META', company_name: 'Meta Platforms', quantity: 15, avg_price: 490.00, current_price: 505.75, current_value: 7586.25, invested_value: 7350.00, unrealized_gain: 236.25, gain_pct: 3.21, sector: 'Social Media' },
  ],
  recentTransactions: [
    { txn_id: 6, ticker: 'TSLA', txn_type: 'BUY', quantity: 8, price: 240.00, total_amount: 1920.00, created_at: new Date().toISOString() },
    { txn_id: 5, ticker: 'JPM', txn_type: 'BUY', quantity: 25, price: 192.00, total_amount: 4800.00, created_at: new Date().toISOString() },
    { txn_id: 4, ticker: 'NVDA', txn_type: 'BUY', quantity: 5, price: 850.00, total_amount: 4250.00, created_at: new Date().toISOString() },
    { txn_id: 3, ticker: 'MSFT', txn_type: 'BUY', quantity: 10, price: 370.00, total_amount: 3700.00, created_at: new Date().toISOString() },
    { txn_id: 2, ticker: 'AAPL', txn_type: 'BUY', quantity: 15, price: 186.50, total_amount: 2797.50, created_at: new Date().toISOString() },
  ],
};

const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch(() => setData(DEMO))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div>
        <div className="page-header"><h2>Dashboard</h2><p>Loading your financial overview...</p></div>
        <div className="stats-grid">
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 140, borderRadius: 16 }} />)}
        </div>
      </div>
    );
  }

  const d = data || DEMO;
  const gainIsPositive = Number(d.totalGain) >= 0;

  return (
    <div>
      <div className="page-header animate-in">
        <h2>Dashboard</h2>
        <p>Your financial overview at a glance</p>
      </div>

      {/* Stat Cards */}
      <div className="stats-grid">
        <Card className="stat-card animate-in animate-in-delay-1">
          <div className="stat-icon purple"><HiOutlineCurrencyDollar /></div>
          <div className="stat-label">Portfolio Value</div>
          <div className="stat-value">${fmt(d.totalValue)}</div>
          <div className={`stat-change ${gainIsPositive ? 'positive' : 'negative'}`}>
            {gainIsPositive ? '▲' : '▼'} {d.gainPct}%
          </div>
        </Card>
        <Card className="stat-card animate-in animate-in-delay-2">
          <div className="stat-icon green"><HiOutlineArrowTrendingUp /></div>
          <div className="stat-label">Total P&L</div>
          <div className="stat-value" style={{ color: gainIsPositive ? 'var(--green)' : 'var(--red)' }}>
            {gainIsPositive ? '+' : ''}${fmt(d.totalGain)}
          </div>
          <div className={`stat-change ${gainIsPositive ? 'positive' : 'negative'}`}>
            Unrealized gains
          </div>
        </Card>
        <Card className="stat-card animate-in animate-in-delay-3">
          <div className="stat-icon cyan"><HiOutlineBriefcase /></div>
          <div className="stat-label">Holdings</div>
          <div className="stat-value">{d.holdingsCount}</div>
          <div className="stat-change" style={{ color: 'var(--text-muted)' }}>Active positions</div>
        </Card>
        <Card className="stat-card animate-in animate-in-delay-4">
          <div className="stat-icon amber"><HiOutlineBanknotes /></div>
          <div className="stat-label">Cash Balance</div>
          <div className="stat-value">${fmt(d.balance)}</div>
          <div className="stat-change" style={{ color: 'var(--text-muted)' }}>Available to trade</div>
        </Card>
      </div>

      {/* Charts */}
      <div className="charts-grid animate-in" style={{ animationDelay: '0.25s' }}>
        <Card noHover>
          <div className="chart-header">Portfolio Allocation</div>
          <DoughnutChart
            labels={d.holdings.map(h => h.ticker)}
            values={d.holdings.map(h => Number(h.current_value))}
          />
        </Card>
        <Card noHover>
          <div className="chart-header">Profit by Stock</div>
          <BarChart
            labels={d.holdings.map(h => h.ticker)}
            datasets={[{
              label: 'Unrealized Gain ($)',
              data: d.holdings.map(h => Number(h.unrealized_gain)),
              backgroundColor: d.holdings.map(h =>
                Number(h.unrealized_gain) >= 0 ? 'rgba(16, 185, 129, 0.7)' : 'rgba(239, 68, 68, 0.7)'
              ),
            }]}
          />
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card noHover className="animate-in" style={{ animationDelay: '0.35s' }}>
        <div className="chart-header">Recent Transactions</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Stock</th>
                <th>Type</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {d.recentTransactions.slice(0, 8).map((txn, i) => (
                <tr key={txn.txn_id || i}>
                  <td className="ticker">{txn.ticker || '—'}</td>
                  <td>
                    <span className={`badge ${txn.txn_type === 'BUY' ? 'buy' : 'sell'}`}>
                      {txn.txn_type}
                    </span>
                  </td>
                  <td>{txn.quantity}</td>
                  <td>${fmt(txn.price)}</td>
                  <td>${fmt(txn.total_amount)}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                    {new Date(txn.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
