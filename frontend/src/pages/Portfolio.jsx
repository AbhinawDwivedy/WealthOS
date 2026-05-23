import { useState, useEffect } from 'react';
import Card from '../components/Card';
import Table from '../components/Table';
import { getPortfolio } from '../api';

const DEMO_HOLDINGS = [
  { ticker: 'AAPL', company_name: 'Apple Inc.', sector: 'Technology', quantity: 35, avg_price: 183.71, current_price: 189.50, current_value: 6632.50, invested_value: 6430.00, unrealized_gain: 202.50, gain_pct: 3.15 },
  { ticker: 'MSFT', company_name: 'Microsoft Corp.', sector: 'Technology', quantity: 10, avg_price: 370.00, current_price: 378.90, current_value: 3789.00, invested_value: 3700.00, unrealized_gain: 89.00, gain_pct: 2.41 },
  { ticker: 'NVDA', company_name: 'NVIDIA Corp.', sector: 'Semiconductors', quantity: 5, avg_price: 850.00, current_price: 875.30, current_value: 4376.50, invested_value: 4250.00, unrealized_gain: 126.50, gain_pct: 2.98 },
  { ticker: 'JPM', company_name: 'JPMorgan Chase', sector: 'Finance', quantity: 25, avg_price: 192.00, current_price: 198.60, current_value: 4965.00, invested_value: 4800.00, unrealized_gain: 165.00, gain_pct: 3.44 },
  { ticker: 'TSLA', company_name: 'Tesla Inc.', sector: 'Automotive', quantity: 8, avg_price: 240.00, current_price: 248.40, current_value: 1987.20, invested_value: 1920.00, unrealized_gain: 67.20, gain_pct: 3.50 },
  { ticker: 'META', company_name: 'Meta Platforms', sector: 'Social Media', quantity: 15, avg_price: 490.00, current_price: 505.75, current_value: 7586.25, invested_value: 7350.00, unrealized_gain: 236.25, gain_pct: 3.21 },
];

const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Portfolio() {
  const [holdings, setHoldings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPortfolio()
      .then(setHoldings)
      .catch(() => setHoldings(DEMO_HOLDINGS))
      .finally(() => setLoading(false));
  }, []);

  const totalValue = holdings.reduce((s, h) => s + Number(h.current_value), 0);
  const totalInvested = holdings.reduce((s, h) => s + Number(h.invested_value), 0);
  const totalGain = totalValue - totalInvested;

  const columns = [
    {
      header: 'Stock',
      render: (r) => (
        <div>
          <div className="ticker">{r.ticker}</div>
          <div className="company">{r.company_name}</div>
        </div>
      ),
    },
    { header: 'Sector', render: (r) => <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{r.sector}</span> },
    { header: 'Qty', accessor: 'quantity' },
    { header: 'Avg Price', render: (r) => `$${fmt(r.avg_price)}` },
    { header: 'Current', render: (r) => `$${fmt(r.current_price)}` },
    {
      header: 'Market Value',
      render: (r) => (
        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
          ${fmt(r.current_value)}
        </span>
      ),
    },
    {
      header: 'Gain/Loss',
      render: (r) => {
        const gain = Number(r.unrealized_gain);
        const pct = Number(r.gain_pct);
        const positive = gain >= 0;
        return (
          <div>
            <div style={{ color: positive ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>
              {positive ? '+' : ''}${fmt(gain)}
            </div>
            <div style={{ fontSize: '0.78rem', color: positive ? 'var(--green)' : 'var(--red)' }}>
              {positive ? '▲' : '▼'} {pct.toFixed(2)}%
            </div>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <div className="page-header animate-in">
        <h2>Portfolio</h2>
        <p>Your current stock holdings and performance</p>
      </div>

      {/* Summary Bar */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 24 }}>
        <Card className="stat-card animate-in animate-in-delay-1">
          <div className="stat-label">Total Market Value</div>
          <div className="stat-value" style={{ fontSize: '1.4rem' }}>${fmt(totalValue)}</div>
        </Card>
        <Card className="stat-card animate-in animate-in-delay-2">
          <div className="stat-label">Total Invested</div>
          <div className="stat-value" style={{ fontSize: '1.4rem' }}>${fmt(totalInvested)}</div>
        </Card>
        <Card className="stat-card animate-in animate-in-delay-3">
          <div className="stat-label">Unrealized P&L</div>
          <div className="stat-value" style={{ fontSize: '1.4rem', color: totalGain >= 0 ? 'var(--green)' : 'var(--red)' }}>
            {totalGain >= 0 ? '+' : ''}${fmt(totalGain)}
          </div>
        </Card>
      </div>

      {/* Holdings Table */}
      <Card noHover className="animate-in" style={{ animationDelay: '0.2s' }}>
        <div className="chart-header">Holdings</div>
        {loading ? (
          <div className="skeleton" style={{ height: 200 }} />
        ) : (
          <Table columns={columns} data={holdings} emptyMessage="No holdings yet. Start trading!" />
        )}
      </Card>
    </div>
  );
}
