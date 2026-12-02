'use client';

import Icon from '@/components/Icon';

const STAGES = [
  { key: 'pending', label: 'Order Placed', desc: 'Received by marketplace' },
  { key: 'confirmed', label: 'Confirmed', desc: 'Farmer packing fresh harvest' },
  { key: 'shipped', label: 'Out for Delivery', desc: 'Dispatched on local route' },
  { key: 'delivered', label: 'Delivered', desc: 'Handed over fresh' },
];

export default function DeliveryTimeline({ status = 'pending', statusHistory = [], deliverySlot = '', createdAt }) {
  const normalized = String(status || 'pending').toLowerCase();

  if (normalized === 'cancelled') {
    const cancelEntry = [...(statusHistory || [])].reverse().find((h) => String(h.status).toLowerCase() === 'cancelled');
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-rose-600 text-white grid place-items-center shrink-0">
            <Icon name="close" className="w-3.5 h-3.5" />
          </span>
          <div>
            <p className="font-black">Order Cancelled</p>
            <p className="text-[11px] text-rose-700">
              {cancelEntry?.note || 'This order was cancelled and product stock was restored.'}
            </p>
          </div>
        </div>
        {cancelEntry?.timestamp && (
          <span className="text-[10px] font-mono text-rose-600 whitespace-nowrap">
            {new Date(cancelEntry.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>
    );
  }

  const currentIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.key === normalized)
  );

  const historyByStage = new Map();
  for (const entry of statusHistory || []) {
    const k = String(entry.status || '').toLowerCase();
    if (k) historyByStage.set(k, entry);
  }
  if (!historyByStage.has('pending') && createdAt) {
    historyByStage.set('pending', { status: 'pending', timestamp: createdAt });
  }

  const progressPercent = (currentIdx / (STAGES.length - 1)) * 100;

  return (
    <div className="rounded-2xl bg-white border border-[#155d38]/12 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-black uppercase tracking-wider text-[#155d38] inline-flex items-center gap-1.5">
          <Icon name="truck" className="w-3.5 h-3.5" />
          Delivery Timeline
        </span>
        {deliverySlot && (
          <span className="text-gray-500 font-semibold">
            Expected Slot: <strong className="text-gray-800">{deliverySlot}</strong>
          </span>
        )}
      </div>

      {/* Progress Track */}
      <div className="relative pt-1">
        <div className="hidden sm:block absolute top-4 left-4 right-4 h-1 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#155d38] to-[#79e87e] transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 relative z-10">
          {STAGES.map((stage, idx) => {
            const isCompleted = idx <= currentIdx;
            const isActive = idx === currentIdx;
            const log = historyByStage.get(stage.key);
            return (
              <div key={stage.key} className="flex sm:flex-col items-start sm:items-center sm:text-center gap-2">
                <div
                  className={`w-7 h-7 rounded-full grid place-items-center text-[11px] font-black shrink-0 transition ${
                    isCompleted
                      ? 'bg-[#155d38] text-white shadow-xs'
                      : 'bg-gray-100 text-gray-400 border border-gray-200'
                  } ${isActive ? 'ring-4 ring-[#79e87e]/45' : ''}`}
                >
                  {isCompleted ? <Icon name="check" className="w-3.5 h-3.5" /> : idx + 1}
                </div>
                <div className="min-w-0">
                  <p className={`text-[11px] font-extrabold leading-tight ${isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>
                    {stage.label}
                  </p>
                  <p className="text-[10px] text-gray-400 leading-tight mt-0.5 hidden sm:block">{stage.desc}</p>
                  {log?.timestamp && (
                    <p className="text-[10px] font-mono text-[#155d38] mt-0.5">
                      {new Date(log.timestamp).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
