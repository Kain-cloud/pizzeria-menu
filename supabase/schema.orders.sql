-- ============================================
-- Pizzeria Ardi — Table Ordering & Kitchen
-- Run this in the Supabase SQL Editor (project: productx)
-- ============================================

-- 1. Tables (QR-validatable)
CREATE TABLE IF NOT EXISTS tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number INT UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Orders
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID REFERENCES tables(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'preparing', 'ready', 'served', 'cancelled')),
  customer_note TEXT,
  total_cents INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Order items
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  item_id UUID REFERENCES menu_items(id) ON DELETE CASCADE,
  quantity INT NOT NULL DEFAULT 1,
  selected_options JSONB NOT NULL DEFAULT '{}',
  customer_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_orders_table ON orders(table_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- 4. RPC: create_order — server-side pricing, rate limiting, secure
CREATE OR REPLACE FUNCTION create_order(
  p_table_id UUID,
  p_items JSONB,        -- [{item_id, quantity, selected_options, note}]
  p_customer_note TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_order_id UUID;
  v_total_cents INT := 0;
  v_order_count INT;
BEGIN
  -- Rate limit: max 5 orders per table per 10 minutes (anti-spam on public QR)
  SELECT COUNT(*) INTO v_order_count
  FROM orders
  WHERE table_id = p_table_id
    AND created_at > now() - interval '10 minutes';

  IF v_order_count >= 5 THEN
    RAISE EXCEPTION 'Keni vrapitur limitin. Maksimali 5 porosi per tavoline cdo 10 minuta.';
  END IF;

  -- Validate table exists and is active
  IF NOT EXISTS (SELECT 1 FROM tables WHERE id = p_table_id AND is_active) THEN
    RAISE EXCEPTION 'Tavolina nuk u gjet ose nuk eshte aktive.';
  END IF;

  -- Calculate total server-side — NEVER trust prices from the browser
  FOR i IN 0..jsonb_array_length(p_items) - 1 LOOP
    DECLARE
      v_item_id UUID := (p_items->i->>'item_id')::UUID;
      v_quantity INT := COALESCE((p_items->i->>'quantity')::INT, 1);
      v_price JSONB;
      v_price_cents INT := 0;
    BEGIN
      SELECT prices INTO v_price FROM menu_items WHERE id = v_item_id;

      IF v_price IS NOT NULL THEN
        -- Prefer 'default' price, fall back to first available size price
        v_price_cents := COALESCE(
          NULLIF((v_price->>'default')::INT, 0),
          (SELECT value::INT FROM jsonb_each_text(v_price) LIMIT 1),
          0
        );
      END IF;

      v_total_cents := v_total_cents + (v_price_cents * v_quantity);
    END;
  END LOOP;

  -- Insert order
  INSERT INTO orders (table_id, status, customer_note, total_cents)
  VALUES (p_table_id, 'new', p_customer_note, v_total_cents)
  RETURNING id INTO v_order_id;

  -- Insert order items
  FOR i IN 0..jsonb_array_length(p_items) - 1 LOOP
    INSERT INTO order_items (order_id, item_id, quantity, selected_options, customer_note)
    VALUES (
      v_order_id,
      (p_items->i->>'item_id')::UUID,
      COALESCE((p_items->i->>'quantity')::INT, 1),
      COALESCE(p_items->i->>'selected_options', '[]'::jsonb),
      p_items->i->>'note'
    );
  END LOOP;

  RETURN v_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Realtime for kitchen dashboard
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE order_items;

-- 6. RLS
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Tables: public read (for QR table validation)
CREATE POLICY IF NOT EXISTS "public_read_tables" ON tables FOR SELECT USING (true);

-- Orders: NO public insert policy (only via SECURITY DEFINER RPC)
-- Staff (authenticated) can read and update orders
CREATE POLICY IF NOT EXISTS "staff_read_orders" ON orders FOR SELECT
  USING (auth.role() = 'authenticated');
CREATE POLICY IF NOT EXISTS "staff_update_orders" ON orders FOR UPDATE
  USING (auth.role() = 'authenticated');

-- Order items: staff (authenticated) can read
CREATE POLICY IF NOT EXISTS "staff_read_order_items" ON order_items FOR SELECT
  USING (auth.role() = 'authenticated');

-- ============================================
-- Manual steps (Supabase Dashboard):
-- 1. Seed tables: INSERT INTO tables (table_number) VALUES (1),(2),(3)...;
-- 2. Storage bucket: menu-images (public) — already exists from Phase 1
-- ============================================
