import { create } from 'zustand';

export const useCartStore = create((set, get) => ({
  items: [], // { itemId, quantity, selectedOptions: string[], note: string }
  tableId: null,
  tableNumber: null,

  setTable: (tableId, tableNumber) =>
    set({ tableId, tableNumber }),

  clearTable: () => set({ tableId: null, tableNumber: null }),

  addItem: (itemId, quantity = 1, selectedOptions = [], note = '') =>
    set((state) => {
      const key = JSON.stringify(selectedOptions.sort());
      const existing = state.items.find(
        (i) => i.itemId === itemId && JSON.stringify(i.selectedOptions.sort()) === key
      );
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.itemId === itemId && JSON.stringify(i.selectedOptions.sort()) === key
              ? { ...i, quantity: i.quantity + quantity }
              : i
          ),
        };
      }
      return {
        items: [...state.items, { itemId, quantity, selectedOptions, note }],
      };
    }),

  updateQuantity: (itemId, selectedOptions, quantity) =>
    set((state) => ({
      items: state.items.map((i) => {
        const key = JSON.stringify(selectedOptions.sort());
        if (
          i.itemId === itemId &&
          JSON.stringify(i.selectedOptions.sort()) === key
        ) {
          return { ...i, quantity: Math.max(0, quantity) };
        }
        return i;
      }),
    })),

  removeItem: (itemId, selectedOptions) =>
    set((state) => {
      const key = JSON.stringify(selectedOptions.sort());
      return {
        items: state.items.filter(
          (i) =>
            !(
              i.itemId === itemId &&
              JSON.stringify(i.selectedOptions.sort()) === key
            )
        ),
      };
    }),

  updateNote: (itemId, selectedOptions, note) =>
    set((state) => ({
      items: state.items.map((i) => {
        const key = JSON.stringify(selectedOptions.sort());
        if (
          i.itemId === itemId &&
          JSON.stringify(i.selectedOptions.sort()) === key
        ) {
          return { ...i, note };
        }
        return i;
      }),
    })),

  clearCart: () => set({ items: [] }),

  itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

  // Build the payload for the RPC (item IDs + quantities only; prices server-side)
  buildPayload: (customerNote = '') => {
    const { items } = get();
    return {
      items: items.map((i) => ({
        item_id: i.itemId,
        quantity: i.quantity,
        selected_options: i.selectedOptions,
        note: i.note,
      })),
      customer_note: customerNote,
    };
  },
}));
