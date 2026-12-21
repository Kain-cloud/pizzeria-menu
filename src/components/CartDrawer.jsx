import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCartStore } from '../store/useCartStore';
import { useMenuStore } from '../store/useMenuStore';
import { getItemText } from '../lib/menuFilter';
import { createOrder } from '../lib/orders';

const CART_PRESETS = [
  { key: 'no_onions', label: 'Pa qengje', en: 'No onions', it: 'Senza cipolla', es: 'Sin cebolla' },
  { key: 'extra_cheese', label: 'Extra djathë', en: 'Extra cheese', it: 'Formaggio extra', es: 'Queso extra' },
  { key: 'allergy', label: 'Alergi', en: 'Allergy', it: 'Allergia', es: 'Alergia' },
  { key: 'well_done', label: 'E pjekur mirë', en: 'Well done', it: 'Ben cotta', es: 'Bien hecho' },
];

const presetLabel = (key, lang) => {
  const p = CART_PRESETS.find((x) => x.key === key);
  if (!p) return key;
  const map = { al: 'label', sq: 'label', en: 'en', it: 'it', es: 'es' };
  return p[map[lang] || 'label'] || key;
};

export default function CartDrawer({ onClose }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const {
    items,
    tableNumber,
    tableId,
    updateQuantity,
    removeItem,
    updateNote,
    clearCart,
    buildPayload,
  } = useCartStore();
  const { items: menuItems } = useMenuStore();
  const [ordering, setOrdering] = useState(false);
  const [error, setError] = useState(null);

  const menuItemById = (id) => menuItems.find((m) => m.id === id);

  if (items.length === 0) return null;

  // Estimate total client-side for display (final total is server-side)
  let estimatedTotalCents = 0;
  items.forEach((cartItem) => {
    const menuItem = menuItemById(cartItem.itemId);
    if (!menuItem) return;
    const price = (menuItem.prices?.default ?? 0) || 0;
    estimatedTotalCents += price * cartItem.quantity;
  });

  const togglePreset = (cartItem, presetKey) => {
    const current = cartItem.selectedOptions || [];
    if (current.includes(presetKey)) {
      updateNote(cartItem.itemId, current.filter((o) => o !== presetKey), cartItem.note);
    } else {
      updateNote(cartItem.itemId, [...current, presetKey], cartItem.note);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col">
      {/* Backdrop */}
      <button
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        aria-label={t('cart.close', 'Mbyll portokalin')}
      />

      {/* Basket panel */}
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl border-l border-warm-200 flex flex-col">
        <div className="p-4 border-b border-warm-100 bg-warm-50 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-warm-900">{t('cart.title', 'Portokali / Basket')}</h2>
            <p className="text-[12px] text-warm-500">
              {t('cart.table', 'Tavolina')} {tableNumber}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-warm-400 hover:text-warm-900"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <p className="text-[11px] font-semibold text-warm-500 uppercase tracking-wider px-1">
            {t('cart.basketItems', 'Objetë në portokali')}
          </p>

          {items.map((cartItem) => {
            const menuItem = menuItemById(cartItem.itemId);
            const name = menuItem
              ? getItemText(menuItem, lang, 'name')
              : t('cart.unknownItem', 'Objekt i panjohur');
            const priceCents = (menuItem?.prices?.default ?? 0) || 0;
            const lineTotal = priceCents * cartItem.quantity;
            const selectedOptions = cartItem.selectedOptions || [];

            return (
              <div
                key={`${cartItem.itemId}-${JSON.stringify(selectedOptions)}`}
                className="px-2 pb-2 border-b border-warm-100 last:border-0 flex flex-col gap-2"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-warm-900">{name}</div>
                    {selectedOptions.length > 0 && (
                      <div className="text-[11px] text-warm-500 flex gap-1 flex-wrap">
                        {selectedOptions.map((o) => (
                          <span
                            key={o}
                            className="px-1.5 py-0.5 rounded bg-warm-100 text-warm-700 text-[10px] font-medium"
                          >
                            {presetLabel(o, lang)}
                          </span>
                        ))}
                      </div>
                    )}
                    {cartItem.note && (
                      <div className="mt-0.5 text-[11px] text-red-600 italic">
                        <strong>{t('cart.noteLabel', 'Shënim nga klienti:')}</strong> {cartItem.note}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => removeItem(cartItem.itemId, selectedOptions)}
                    className="text-warm-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-warm-100">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        updateQuantity(cartItem.itemId, selectedOptions, cartItem.quantity - 1)
                      }
                      disabled={cartItem.quantity <= 1}
                      className="w-7 h-7 rounded border border-warm-200 flex items-center justify-center text-warm-700 hover:bg-warm-50 disabled:opacity-50"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-warm-900 font-medium">
                      {cartItem.quantity}
                    </span>
                    <button
                      onClick={() =>
                        updateQuantity(cartItem.itemId, selectedOptions, cartItem.quantity + 1)
                      }
                      className="w-7 h-7 rounded border border-warm-200 flex items-center justify-center text-warm-700 hover:bg-warm-50"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-sm font-semibold text-warm-800">
                    {(lineTotal / 100).toFixed(2)} L
                  </span>
                </div>

                {/* Preset options (Albanian labels, stored as keys) */}
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {CART_PRESETS.map((p) => {
                    const active = selectedOptions.includes(p.key);
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => togglePreset(cartItem, p.key)}
                        className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                          active
                            ? 'bg-brand-100 text-brand-700 border border-brand-200'
                            : 'bg-white text-warm-600 border border-warm-200 hover:bg-warm-50'
                        }`}
                      >
                        {presetLabel(p.key, lang)}
                      </button>
                    );
                  })}
                </div>

                {/* Free-text note — raw, NO auto-translation (allergy safety) */}
                <div className="mt-1">
                  <label className="text-[11px] font-semibold text-warm-600 uppercase tracking-wider block mb-1">
                    {t('cart.addNote', 'Shto shënim (p.sh. alergi):')}
                  </label>
                  <input
                    type="text"
                    value={cartItem.note || ''}
                    onChange={(e) =>
                      updateNote(cartItem.itemId, selectedOptions, e.target.value)
                    }
                    placeholder={t('cart.notePlaceholder', 'Shënim nga klienti…')}
                    className="w-full px-2.5 py-1.5 rounded border border-warm-200 text-[12px] text-warm-800 bg-warm-50 focus:outline-none focus:border-brand-500 focus:bg-white transition-all"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-warm-100 bg-warm-50">
          <div className="flex justify-between text-sm font-semibold text-warm-800 mb-3">
            <span>{t('cart.total', 'Totali (përbëhet në server)')}</span>
            <span id="cart-total">
              {(estimatedTotalCents / 100).toFixed(2)} L
            </span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => {
                clearCart();
                onClose();
              }}
              className="flex-1 py-3 rounded-lg font-semibold text-warm-600 bg-white border border-warm-200 hover:bg-warm-100 transition-all shadow-sm"
            >
              {t('cart.clearBasket', 'Hap portokalin')}
            </button>
            <button
              onClick={async () => {
                // Require a table before submitting
                if (!tableId) {
                  const n = window.prompt(t('cart.tablePrompt', 'Numri i tavolines:'));
                  if (n) {
                    window.dispatchEvent(new CustomEvent('set-table', { detail: { tableNumber: parseInt(n) } }));
                  }
                  return;
                }
                setError(null);
                setOrdering(true);
                try {
                  const payload = buildPayload();
                  await createOrder({
                    tableId,
                    items: payload.items,
                    customerNote: payload.customer_note,
                  });
                  clearCart();
                  window.dispatchEvent(new CustomEvent('order-sent'));
                } catch (err) {
                  setError(err.message || t('cart.orderFailed', 'Porosia deshtoi. Provoni përsëri.'));
                } finally {
                  setOrdering(false);
                }
              }}
              disabled={ordering || !tableId}
              className="flex-1 py-3 rounded-lg font-semibold text-white bg-brand-500 hover:bg-brand-600 disabled:opacity-60 transition-all shadow-sm"
            >
              {!tableId ? t('cart.selectTableFirst', 'Zgjedh tavolinën para') : ordering ? t('cart.sending', 'Duke dërguar…') : t('cart.checkout', 'Porosi')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
