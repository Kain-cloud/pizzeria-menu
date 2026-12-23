# menu-data — Benvenuto Ardi menu source of truth

This folder holds the full menu for **Pizzeria Benvenuto Ardi** (Durrës).
Staff edit the CSVs; the scripts validate them and generate files for a later
Supabase import. Nothing here is uploaded automatically.

## Structure

```
menu-data/
├── source/benvenuto_ardi_menu.md   Original printed menu (read-only reference)
├── categories.csv                 8 categories
├── dishes.csv                     78 dishes
├── sizes.csv                      Pizza size labels (small/medium/family)
├── extras.csv                     "Çdo asortiment shtesë" prices (data only, not seeded)
├── info.json                      Address, phones, hours, socials, delivery
├── images/                        Your own photos: <slug>.jpg (empty for now)
├── scripts/validate.js            Checks the CSVs
├── scripts/build.js               Validates, then writes build/menu.json + build/seed.sql
├── build/                         Generated output (do not edit)
├── MISSING.md                     Data that still needs to be collected
└── REVIEW.md                      Things to double-check with the family
```

## Editing the CSVs

- Open in Excel or Google Sheets. Files are **UTF-8 with BOM** so `ë` and `ç`
  display correctly.
- Both **comma and semicolon** delimiters are accepted by the scripts; quoted
  fields are supported. Save as UTF-8 CSV.
- **Albanian (`*_sq`) is required** for every dish and category.
- EN/IT/ES columns stay **empty** unless the family writes them by hand.
  Never auto-translate and never copy Albanian into another language.
- Slugs: lowercase ASCII with hyphens only (`^[a-z0-9]+(-[a-z0-9]+)*$`),
  unique. Example: `4-djathrat`, `coca-cola-033`.

## dishes.csv columns

`slug, category_slug, sort_order, is_new, name_sq, description_sq,
name_en, description_en, name_it, description_it, name_es, description_es,
price_small, price_medium, price_family, price_default, allergens,
allergens_verified, is_available, image_file`

- `description_sq` = the printed ingredients. Empty when the menu prints "–".
- Price mode: **either** `price_default` alone **or** all three of
  `price_small` / `price_medium` / `price_family`. Pizzas use three sizes.
- `allergens`: pipe-separated keys, only from: gluten, crustaceans, eggs, fish,
  peanuts, soybeans, milk, nuts, celery, mustard, sesame, sulphites, lupin,
  molluscs. Never guessed from a dish name.

## Running the scripts

```bash
node menu-data/scripts/validate.js   # pass/fail report
node menu-data/scripts/build.js      # validate + generate build/menu.json and build/seed.sql
```

`build.js` stops if validation fails. It only **writes** `build/seed.sql`;
nothing is executed against the database.

## Generated output

- `build/menu.json` — structured menu data for any future tooling.
- `build/seed.sql` — `INSERT … ON CONFLICT (slug) DO NOTHING` for
  `categories(slug, sort_order, translations)` and
  `menu_items(category_id, slug, translations, prices, allergens, image_url,
  is_available, sort_order)`. Prices use keys `s/m/l` for pizza sizes and
  `default` otherwise.
