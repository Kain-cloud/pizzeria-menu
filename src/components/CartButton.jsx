import React from 'react';
import { useTranslation } from 'react-i18next';
import { useCartStore } from '../store/useCartStore';

const CartIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </svg>
);

export default function CartButton({ onOpen }) {
  const { t } = useTranslation();
  const itemCount = useCartStore((s) => s.itemCount());
  const tableNumber = useCartStore((s) => s.tableNumber);

  // Only show when there are items in the basket
  if (itemCount === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <button
        onClick={() => {
          if (!tableNumber) {
            const n = window.prompt(t('cart.tablePrompt', 'Numri i tavolines:'));
            if (n) {
              window.dispatchEvent(new CustomEvent('set-table', { detail: { tableNumber: parseInt(n) } }));
            }
          }
          onOpen();
        }}
        aria-label={t('cart.open', 'Portokali')}
        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg border-none cursor-pointer transition-all active:scale-95 ${
          itemCount > 0
            ? 'bg-brand-500 text-white'
            : 'bg-white text-brand-500 border border-warm-200'
        }`}
      >
        <CartIcon />
        <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
          {itemCount > 9 ? '9+' : itemCount}
        </span>
      </button>
    </div>
  );
}
