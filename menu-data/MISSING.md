# MISSING — data still to collect

## Allergens to verify with the kitchen

Every dish has `allergens` **empty** and `allergens_verified=false`. Nothing was
guessed from names. The kitchen must confirm each dish's allergens before
import (allowed keys: gluten, crustaceans, eggs, fish, peanuts, soybeans, milk,
nuts, celery, mustard, sesame, sulphites, lupin, molluscs).

- All 78 dishes in `dishes.csv`

## Prices taken from the menu photo (not in the source MD)

The source markdown had no price for these; the printed menu photo shows them.
Please confirm:

| Dish | Price used | Source note |
|---|---|---|
| Patate të skuqura | 250 | MD: "çmimi mungon në menu" |
| Verëra të ndryshme | 150 | MD: "–" |

## Special cases (no seeding)

- **Kalcone sipas dëshirës** — no fixed price: "çmimi si pica e mesme" (the
  medium pizza price of the chosen filling). Needs a pricing rule at order
  time; `is_available=false` until then.
- **Patate të skuqura** and **Verëra të ndryshme** as above.

## Other gaps

- **EN/IT/ES names and descriptions** are empty for every dish and category
  (by design — they are written by hand, never auto-translated).
- **Images**: `images/` is empty. Add your own photos as `<slug>.jpg`.
- **Fokace**: the menu prints "–" for ingredients, so `description_sq` is
  empty.
