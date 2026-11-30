'use client';

import { useMemo, useState } from 'react';
import { useAdmin } from '@/context/AdminContext';
import StatCard from '@/components/admin/StatCard';

export default function AdminReportsPage() {
  const { customers, farmers, products, orders, payments, reviews, settings, totalRevenue, platformEarnings } = useAdmin();
  const [selectedPeriod, setSelectedPeriod] = useState('ALL');
  const [referenceTime] = useState(() => Date.now());

  const filteredOrders = useMemo(() => {
    if (selectedPeriod === 'ALL') return orders;
    const days = selectedPeriod === '7D' ? 7 : 30;
    const cutoff = referenceTime - days * 24 * 60 * 60 * 1000;
    return orders.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
  }, [orders, selectedPeriod, referenceTime]);

  const validOrders = useMemo(
    () => filteredOrders.filter((o) => o.status !== 'Cancelled' && o.paymentStatus !== 'Refunded'),
    [filteredOrders]
  );

  const periodRevenue = useMemo(
    () => validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0),
    [validOrders]
  );

  const commissionRate = Number(settings?.platformCommissionRate ?? 10);
  const periodPlatformFee = Math.round(periodRevenue * (commissionRate / 100) * 100) / 100;
  const periodProducerPayouts = Math.round((periodRevenue - periodPlatformFee) * 100) / 100;

  // Live Top Products computed from real orders
  const topProducts = useMemo(() => {
    const map = new Map();
    for (const order of validOrders) {
      for (const item of order.items || []) {
        const key = item.productId?.toString() || item.name;
        const cur = map.get(key) || {
          name: item.name,
          farmer: item.farmerName || 'Marketplace Farmer',
          sales: 0,
          units: 0,
          orders: 0,
        };
        cur.sales += Number(item.price || 0) * Number(item.quantity || 0);
        cur.units += Number(item.quantity || 0);
        cur.orders += 1;
        map.set(key, cur);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);
  }, [validOrders]);

  // Live Top Farmers computed from real farmers + orders
  const topFarmers = useMemo(() => {
    return [...farmers]
      .sort((a, b) => (b.totalRevenue || 0) - (a.totalRevenue || 0) || (b.totalProducts || 0) - (a.totalProducts || 0))
      .slice(0, 5);
  }, [farmers]);

  // Real operational telemetry
  const deliveredOrdersCount = filteredOrders.filter((o) => o.status === 'Delivered').length;
  const refundedCount = filteredOrders.filter((o) => o.paymentStatus === 'Refunded' || o.status === 'Cancelled').length;
  const refundRatio = filteredOrders.length ? ((refundedCount / filteredOrders.length) * 100).toFixed(1) : '0.0';
  const fulfillmentRate = filteredOrders.length
    ? (((filteredOrders.length - refundedCount) / filteredOrders.length) * 100).toFixed(1)
    : '100.0';
  const avgProductRating = useMemo(() => {
    const rated = products.filter((p) => Number(p.rating) > 0);
    if (!rated.length) return 'N/A';
    return (rated.reduce((s, p) => s + Number(p.rating), 0) / rated.length).toFixed(1);
  }, [products]);

  const handleDownloadCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Report Window', selectedPeriod],
      ['Total Customers', customers.length],
      ['Total Farmers', farmers.length],
      ['Total Products', products.length],
      ['Total Orders', filteredOrders.length],
      ['Gross Revenue (INR)', periodRevenue.toFixed(2)],
      [`Platform Commission (${commissionRate}%)`, periodPlatformFee.toFixed(2)],
      ['Net Producer Payouts (INR)', periodProducerPayouts.toFixed(2)],
      ['Active Payments Recorded', payments.length],
      ['Customer Reviews', reviews.length],
      ['Fulfillment Rate (%)', fulfillmentRate],
      ['Refund / Cancellation Rate (%)', refundRatio],
      [],
      ['Order ID', 'Customer', 'Producer', 'Items', 'Total (INR)', 'Status', 'Payment Status', 'Date'],
      ...filteredOrders.map((o) => [
        o.id,
        `"${(o.customerName || '').replace(/"/g, '""')}"`,
        `"${(o.farmerName || '').replace(/"/g, '""')}"`,
        `"${(o.itemsSummary || '').replace(/"/g, '""')}"`,
        Number(o.total || 0).toFixed(2),
        o.status,
        o.paymentStatus,
        new Date(o.createdAt).toISOString(),
      ]),
    ];

    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `farm-fresh-report-${selectedPeriod.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Marketplace Analytics & Financial Reports
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Live MongoDB revenue totals, product sales rankings, producer incomes, and operational telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="border border-gray-200 bg-white rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 cursor-pointer focus:ring-2 focus:ring-green-500"
          >
            <option value="ALL">All Time</option>
            <option value="30D">Last 30 Days</option>
            <option value="7D">Last 7 Days</option>
          </select>

          <button
            onClick={handleDownloadCsv}
            className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition shadow-xs flex items-center gap-1.5"
          >
            Download CSV report
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Gross Sales Volume"
          value={`₹${(selectedPeriod === 'ALL' ? totalRevenue : periodRevenue).toFixed(2)}`}
          icon="chart"
          subtitle={`${validOrders.length} active orders`}
        />
        <StatCard
          title={`Platform Fee (${commissionRate}%)`}
          value={`₹${(selectedPeriod === 'ALL' ? platformEarnings : periodPlatformFee).toFixed(2)}`}
          icon="money"
          subtitle="retained margin"
        />
        <StatCard
          title="Producer Payouts"
          value={`₹${periodProducerPayouts.toFixed(2)}`}
          icon="farmer"
          subtitle="net earnings to farmers"
        />
        <StatCard
          title="Registered Buyers"
          value={customers.length}
          icon="users"
          subtitle={`${farmers.length} farms · ${products.length} listings`}
        />
      </div>

      {/* Top Products and Top Farmers 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-900 text-base">Top Performing Products</h3>
              <p className="text-xs text-gray-400">Ranked by real order revenue</p>
            </div>
            <span className="text-xs bg-green-50 text-green-700 font-bold px-2.5 py-1 rounded-full">
              Live Sales
            </span>
          </div>

          <div className="space-y-3">
            {topProducts.length === 0 ? (
              <p className="text-xs text-gray-400 py-8 text-center">No completed product sales in this period yet.</p>
            ) : (
              topProducts.map((p, index) => (
                <div
                  key={`${p.name}-${index}`}
                  className="flex items-center justify-between p-3 rounded-2xl bg-gray-50/70 hover:bg-gray-100/70 transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-extrabold text-sm text-gray-400">#{index + 1}</span>
                    <div>
                      <p className="text-xs font-bold text-gray-900">{p.name}</p>
                      <p className="text-[11px] text-gray-400">{p.farmer}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-extrabold text-green-700">₹{p.sales.toFixed(2)}</p>
                    <p className="text-[10px] text-emerald-600 font-semibold">{p.units} units · {p.orders} orders</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-900 text-base">Top Producer Incomes</h3>
              <p className="text-xs text-gray-400">Live net earnings per farm profile</p>
            </div>
            <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full">
              Live Roster
            </span>
          </div>

          <div className="space-y-3">
            {topFarmers.length === 0 ? (
              <p className="text-xs text-gray-400 py-8 text-center">No farm profiles registered yet.</p>
            ) : (
              topFarmers.map((f, index) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-gray-50/70 hover:bg-gray-100/70 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center font-extrabold text-sm text-gray-400 flex-shrink-0">
                      #{index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">
                        {f.farmName} ({f.name})
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {f.location} · {f.totalProducts} products
                      </p>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-extrabold text-green-700">₹{(f.totalRevenue || 0).toFixed(2)}</p>
                    <p className="text-[10px] text-yellow-600 font-bold">
                      {f.rating > 0 ? `Rating ${Number(f.rating).toFixed(1)}` : 'No ratings yet'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Live Quality & Operational Telemetry */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs">
        <h3 className="font-bold text-gray-900 text-base mb-1">Live Quality & Operational Telemetry</h3>
        <p className="text-xs text-gray-400 mb-6">Calculated directly from MongoDB orders and customer reviews</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
          <div className="p-4 rounded-2xl bg-green-50/60 border border-green-100">
            <p className="text-3xl font-extrabold text-green-700">{fulfillmentRate}%</p>
            <p className="text-xs font-bold text-gray-800 mt-1">Order Completion Health</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{deliveredOrdersCount} orders marked Delivered</p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100">
            <p className="text-3xl font-extrabold text-emerald-700">{refundRatio}%</p>
            <p className="text-xs font-bold text-gray-800 mt-1">Refund & Cancellation Ratio</p>
            <p className="text-[11px] text-gray-500 mt-0.5">{refundedCount} cancelled/refunded out of {filteredOrders.length}</p>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100">
            <p className="text-3xl font-extrabold text-blue-700">{avgProductRating}</p>
            <p className="text-xs font-bold text-gray-800 mt-1">Average Product Rating</p>
            <p className="text-[11px] text-gray-500 mt-0.5">Across {reviews.length} customer reviews</p>
          </div>
        </div>
      </div>
    </div>
  );
}
