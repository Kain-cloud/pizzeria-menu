import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchOrders, updateOrderStatus, cancelOrder, subscribeToOrders } from '../lib/orders';

const STATUS_LABELS = {
  al: { new: 'E re', preparing: 'Duke u pregjedh', ready: 'E gatshme', served: 'Shërbyer', cancelled: 'Anulluar' },
  sq: { new: 'E re', preparing: 'Duke u pregjedh', ready: 'E gatshme', served: 'Shërbyer', cancelled: 'Anulluar' },
  en: { new: 'New', preparing: 'Preparing', ready: 'Ready', served: 'Served', cancelled: 'Cancelled' },
  it: { new: 'Nuovo', preparing: 'In preparazione', ready: 'Pronto', served: 'Servito', cancelled: 'Annullato' },
  es: { new: 'Nuevo', preparing: 'En preparación', ready: 'Listo', served: 'Servido', cancelled: 'Cancelado' },
};

const STATUS_COLORS = {
  new: 'bg-amber-100 text-amber-800 border-amber-200',
  preparing: 'bg-blue-100 text-blue-800 border-blue-200',
  ready: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  served: 'bg-warm-100 text-warm-800 border-warm-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200',
};

const NEXT_STATUS = { new: 'preparing', preparing: 'ready', ready: 'served' };

export default function KitchenDashboard() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const audioRef = useRef(null);

  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
      ctx.close();
    } catch {}
  };

  useEffect(() => {
    load();
    const cleanup = subscribeToOrders(() => load());
    return cleanup;
  }, []);

  async function load() {
    try {
      setLoading(true);
      const data = await fetchOrders();
      setOrders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
  }}

  // Detect new orders and play sound
  const prevOrderIds = useRef(new Set());
  useEffect(() => {
    const currentIds = new Set(orders.map((o) => o.id));
    const isNew = orders.length > 0 && prevOrderIds.current.size > 0
      && orders.some((o) => !prevOrderIds.current.has(o.id));
    if (isNew) playBeep();
    prevOrderIds.current = currentIds;
  }, [orders]);

  if (loading) return <div className="p-8 text-warm-500">{t('kitchen.loading', 'Duke ngarkuar porosite…')}</div>;

  // Group by table
  const byTable = {};
  orders.forEach((o) => {
    if (!byTable[o.table_id]) byTable[o.table_id] = [];
    byTable[o.table_id].push(o);
  });

  return (
    <div className="flex h-screen bg-warm-50 font-sans">
      <div className="w-80 bg-warm-900 text-white shrink-0 hidden md:flex flex-col">
        <div className="p-6 border-b border-warm-800">
          <h1 className="text-xl font-bold">{t('kitchen.title', 'Kuzhina')}</h1>
          <p className="text-warm-400 text-sm mt-1">Pizzeria Ardi · Durrës</p>
        </div>
        <nav className="p-4 space-y-2">
          <a
            href="/admin"
            className="px-4 py-3 rounded-lg text-warm-400 hover:bg-warm-800 hover:text-white transition-colors"
          >
            ← {t('kitchen.backToAdmin', 'Kthehu në admin')}
          </a>
        </nav>
        <div className="mt-auto p-6 border-t border-warm-800">
          <button
            onClick={() => { /* sign out handled by app */ }}
            className="w-full px-4 py-2 rounded-lg bg-transparent border border-warm-800 text-warm-400 hover:text-brand-400 hover:border-brand-500 transition-colors"
          >
            {t('kitchen.logout', 'Dilje')}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-warm-900">{t('kitchen.title', 'Kuzhina')}</h1>
            <div className="flex gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${orders.filter(o => o.status === 'new').length > 0 ? 'bg-red-500 text-white' : 'bg-warm-200 text-warm-600'}`}>
                {orders.filter(o => o.status === 'new').length} {t('kitchen.new', 'të reja')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(byTable).map(([tableId, tableOrders]) => {
              const tableOrdersSorted = tableOrders.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
              return (
                <div key={tableId} className="bg-white rounded-xl border border-warm-200 shadow-sm overflow-hidden flex flex-col h-full">
                  <div className="p-4 border-b border-warm-100 bg-warm-50 flex items-center justify-between">
                    <h2 className="font-bold text-warm-900">{t('kitchen.table', 'Tavolina')} #{tableOrders[0].table_id}</h2>
                    <span className="text-xs font-bold text-warm-400 uppercase tracking-wider">
                      {tableOrdersSorted.length} {t('kitchen.items', 'porosi')}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    {tableOrdersSorted.map((order) => (
                      <div key={order.id} className="mb-4 p-3 rounded-lg border border-warm-100 bg-white flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${STATUS_COLORS[order.status]}`}>
                              {STATUS_LABELS[lang]?.[order.status] || order.status}
                            </span>
                            <span className="text-xs text-warm-500">• #{order.id.slice(0, 8)}</span>
                          </div>
                          <span className="text-[11px] font-mono text-warm-400">
                            {ageText(order.created_at)}
                          </span>
                        </div>

                        <div className="space-y-1">
                          {order.order_items?.map((oi) => (
                            <div key={oi.id} className="flex items-start gap-2 text-sm text-warm-700">
                              <span className="font-semibold text-warm-900 shrink-0">{oi.quantity}×</span>
                              <span>{oi.menu_items?.translations?.sq?.name || 'Porosi'}</span>
                              {oi.selected_options?.length > 0 && (
                                <span className="text-[10px] text-warm-500 italic">({oi.selected_options.join(', ')})</span>
                              )}
                              {oi.customer_note && (
                                <div className="mt-0.5 text-[10px] text-red-600 italic">
                                  <strong>{t('kitchen.customerNote', 'Shënim nga klienti:')}</strong> {oi.customer_note}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 flex gap-2">
                          {NEXT_STATUS[order.status] && (
                            <button
                              onClick={() => updateOrderStatus(order.id, NEXT_STATUS[order.status])}
                              className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                                order.status === 'new' ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100' :
                                order.status === 'preparing' ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100' :
                                'bg-warm-50 border-warm-200 text-warm-700 hover:bg-warm-100'
                              }`}
                            >
                              {t(`kitchen.status.${NEXT_STATUS[order.status]}`, NEXT_STATUS[order.status])}
                            </button>
                          )}
                          <button
                            onClick={() => cancelOrder(order.id)}
                            className="px-4 py-2 rounded-lg text-sm font-semibold border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                          >
                            {t('kitchen.cancel', 'Anullo')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function ageText(createdAt) {
  const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
  return mins < 1 ? 'tani' : `${mins}m`;
}
