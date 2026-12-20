import React from 'react';
import { useTranslation } from 'react-i18next';

export default function OrderSent({ onNewOrder }) {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-warm-50 p-6">
      <div className="bg-white rounded-2xl shadow-2xl border border-warm-200 p-8 text-center max-w-md w-full">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
          <span className="text-4xl">✅</span>
        </div>
        <h2 className="text-xl font-bold text-warm-900 mb-2">
          {t('orderSent.title', 'Porosia u dërgua!')}
        </h2>
        <p className="text-warm-600 mb-6">
          {t('orderSent.body', 'Porosia juaj për tavolinën është dërguar në kuzhinë.')}
        </p>
        <button
          onClick={onNewOrder}
          className="w-full py-3 rounded-lg font-semibold text-white bg-brand-500 hover:bg-brand-600 transition-all shadow-sm"
        >
          {t('orderSent.newOrder', 'Porosi tjetër')}
        </button>
      </div>
    </div>
  );
}
