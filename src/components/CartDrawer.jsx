import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCartStore } from '../store/useCartStore';
import { useMenuStore } from '../store/useMenuStore';
import { getItemText } from '../lib/menuFilter';
import { createOrder } from '../lib/orders';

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

  return (
    <div className="fixed inset-0 z-50 flex flex-col">
      {/* Backdrop */}
      <button
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        aria-label={t('cart.close', 'Mbyll portokalin')}
      />

      {/* Panel */}
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl border-l border-warm-200 flex flex-col">
        <div className="p-4 border-b border-warm-100 bg-warm-50 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-warm-900">{t('cart.title', 'Portokali')}</h2>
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
          {items.map((cartItem) => {
            const menuItem = menuItemById(cartItem.itemId);
            const name = menuItem
              ? getItemText(menuItem, lang, 'name')
              : t('cart.unknownItem', 'Objekt i panjohur');
            const priceCents = (menuItem?.prices?.default ?? 0) || 0;
            const lineTotal = priceCents * cartItem.quantity;
            return (
              <div
                key={`${cartItem.itemId}-${JSON.stringify(cartItem.selectedOptions)}`}
                className="flex flex-col gap-2 px-1"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-warm-900">{name}</div>
                    {cartItem.selectedOptions.length > 0 && (
                      <div className="text-[11px] text-warm-500">
                        {cartItem.selectedOptions.join(' · ')}
                      </div>
                    )}
                    {cartItem.note && (
                      <div className="text-[11px] text-warm-400 italic">
                        <strong>{t('cart.noteLabel', 'Shënim:')}</strong> {cartItem.note}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => removeItem(cartItem.itemId, cartItem.selectedOptions)}
                    className="text-warm-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-warm-100">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        updateQuantity(cartItem.itemId, cartItem.selectedOptions, cartItem.quantity - 1)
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
                        updateQuantity(cartItem.itemId, cartItem.selectedOptions, cartItem.quantity + 1)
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
                <button
                  onClick={() => {
                    const note = window.prompt(
                      t('cart.notePrompt', 'Shënim për këtë pizzë:'),
                      cartItem.note
                    );
                    if (note !== null) updateNote(cartItem.itemId, cartItem.selectedOptions, note);
                  }}
                  className="text-[11px] text-brand-600 hover:underline self-start"
                >
                  {t('cart.editNote', 'Ndrysho shënimin')}
                </button>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-warm-100 bg-warm-50">
          <div className="flex justify-between text-sm font-semibold text-warm-800 mb-1">
            <span>{t('cart.total', 'Totali (përbëhet në server)')}</span>
            <span id="cart-total">
              {(estimatedTotalCents / 100).toFixed(2)} L
            </span>
          </div>

          <button
            onClick={async () => {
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
            disabled={ordering}
            className="w-full py-3 rounded-lg font-semibold text-white bg-brand-500 hover:bg-brand-600 disabled:opacity-60 transition-all shadow-sm"
          >
            {ordering ? t('cart.sending', 'Duke dërguar…') : t('cart.checkout', 'Porosi')}
          </button>
        </div>
      </div>
    </div>
  );
}
