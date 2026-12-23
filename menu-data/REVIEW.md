# REVIEW — things to double-check

## Renamed dishes (duplicate names across categories)

The kitchen screen must be unambiguous, so these got their category word:

| Printed name | Category | Stored as |
|---|---|---|
| Benvenuto | spageti-penne | **Spageti Benvenuto** |
| Fruta Deti | spageti-penne | **Spageti Fruta Deti** |

(The pizza "Benvenuto" and pizza "Fruta Deti" keep their names.)

## Albanian spelling / variants kept exactly as printed

Not "corrected" on purpose. Confirm which form the family prefers:

- `mocarela` (elsewhere often *mozzarella* / *mocarella*)
- `pançetë` (Karbonara) vs `pancetë` (Benvenuto) — same ingredient, two spellings
- `rigon` (Benvenuto) — usually *origano*
- `kaçkavall` (4 Djathrat) — also written *kaçkaval*
- `kastraveca` (Sallata) — usually *kastravec*
- `djath` (several) — usually *djathë*
- `speca jeshil` (Vegjetariane) — usually *speca jeshilë*
- `gjalp` (Gjalp) — usually *gjalpë*
- `pomodorini` (Delicioza, Sallatë rukola) — Italian word in an Albanian list
- `wudi`, `pikant`, `açuge`, `fokace`

## Names starting with a digit

- `4 Stinët`, `4 Djathrat`, `4 Djathrat + Sallam Pikant` → slugs
  `4-stinet`, `4-djathrat`, `4-djathrat-sallam-pikant`.

## Phone roles

The menu lists three numbers. Assumed: WhatsApp = 067 26 06 767 and
069 33 99 668; telephone = 052 2 30 303. Please confirm.

## Extra toppings

- The pizza extra price (30/50/80 for small/medium/family) is printed between
  the pizza and kalcone sections; kalcone extras are not specified.
- Extras are stored in `extras.csv` only and are **not** seeded.

## Numbered crêpe names

The menu prints "Krep i ëmbël 1/2/3" and "Krep i kripur 1/2". Kept as printed;
rename to the actual filling names later if preferred.

## Schema check

This repo's `supabase/schema.sql` defines `categories(id, sort_order, emoji,
is_visible)` with no `translations` column, but `build/seed.sql` follows the
requested shape `categories(slug, sort_order, translations jsonb)`. If the live
database still uses the old shape, the seed will fail until the schema is
updated.
