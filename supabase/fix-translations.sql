-- ============================================
-- Fix dish translations: add Albanian (sq) to EVERY item,
-- fix EN/IT/ES fields containing Albanian.
-- Run ONCE in Supabase SQL Editor (project: productx) AFTER seed-data.
-- Safe to re-run. Wrapped in a transaction.
-- ============================================
BEGIN;

WITH sq_data(slug, name, description) AS (VALUES
-- PIZZA
('margarita','Margherita','Salcë domatesh, mocarela'),
('kerpudha','Kërpudhë','Salcë domatesh, mocarela, kërpudha'),
('proshute','Proshutë','Salcë domatesh, mocarela, proshutë'),
('sallam','Sallam','Salcë domatesh, mocarela, sallam'),
('wudi','Wudi','Salcë domatesh, mocarela, wurstel'),
('proshute_kerpudha','Proshutë & Kërpudhë','Salcë domatesh, mocarela, proshutë, kërpudha'),
('proshute_pana','Proshutë & Panë','Proshutë, panë, mocarela'),
('speciale','Speciale','Salcë domatesh, mocarela, speca, sallam, proshutë, kërpudha, spec djegës i kuq'),
('benvenuto','Benvenuto','Salcë domatesh, mocarela, speca, sallam, sallam pikant, domate, djathë i bardhë, origano'),
('tono','Tono','Salcë domatesh, mocarela, ton'),
('vegjetariane','Vegjetariane','Salcë domatesh, mocarela, speca jeshile, kërpudha, ullinj, qepë, domate'),
('kapricoze','Kapricoze','Salcë domatesh, mocarela, speca, kërpudha, ullinj'),
('tono_qep_ullinj','Tono, Qepë & Ullinj','Salcë domatesh, mocarela, qepë, ullinj, ton'),
('diavolo','Diavolo','Salcë domatesh, mocarela, sallam pikant'),
('4_djathrat','Katër Djathrat','Salcë domatesh, mocarela, gorgonzola, parmixhan, kashkavall'),
('stinet','Stinët','Salcë domatesh, mocarela, ton, proshutë, speca, ullinj'),
('milano','Milano','Salcë domatesh, mocarela, proshutë e zier, proshutë krudo'),
('sallam_proshute','Sallam & Proshutë','Salcë domatesh, mocarela, sallam, proshutë'),
('sallam_proshute_kerpudha','Sallam, Proshutë & Kërpudhë','Salcë domatesh, mocarela, sallam, proshutë, kërpudha'),
('bejkon','Bekon','Salcë domatesh, mocarela, bekon'),
('fruta_deti','Fruta Deti','Salcë domatesh, mocarela, fruta deti'),
('rukola','Rukola','Salcë domatesh, mocarela, rukola, proshutë krudo, parmixhan'),
('delicioza','Delicioze','Salcë domatesh, mocarela, rukola, proshutë krudo, parmixhan, domate'),
('wudi_patate','Wudi & Patate','Salcë domatesh, mocarela, wurstel, patate'),
('mix_sallamrash','Mix Mishi','Salcë domatesh, mocarela, proshutë, sallam, wurstel, pikante, bekon'),
('acuge','Açuge','Salcë domatesh, mocarela, açuge'),
('tartuf','Tartuf','Salcë domatesh, mocarela, tartuf'),
('pana_karkalec','Panë & Karkalec','Panë, mocarela, karkalec, majdanoz'),
('4_djathrat_sallam_pikant','Katër Djathrat & Sallam Pikant','Salcë domatesh, mocarela, gorgonzola, parmixhan, sallam pikant'),
-- KALCONE
('kalcone_sipas_deshires','Kalcone sipas dëshirës','Çmimi i njëjtë me pizzën mesatare. Mbushje sipas zgjedhjes suaj.')
)
UPDATE menu_items m
SET translations = jsonb_set(
      COALESCE(m.translations,'{}'::jsonb), '{sq}',
      jsonb_build_object('name', s.name, 'description', s.description)),
    updated_at = now()
FROM sq_data s
WHERE m.slug = s.slug;

-- SPAGETI / PENNE, RIZOTO, KREPA
WITH sq_data(slug, name, description) AS (VALUES
('gjalp','Gjalpë & Djathë','Gjalpë, djathë'),
('napolitana','Napolitana','Salcë domatesh, djathë'),
('bolonjeze','Bolonjeze','Salcë domatesh, djathë, mish i grirë'),
('tonno_spageti','Spageti me Ton','Salcë domatesh, ton, djathë, kopër'),
('karbonara','Karbonara','Panë, pançeta, vezë, djathë'),
('benvenuto_spageti','Spageti Benvenuto','Panë, salcë domatesh, pançeta, kërpudha, djathë'),
('fruta_deti_spageti','Spageti Fruta Deti','Salcë domatesh, fruta deti, djathë'),
('rizoto_fruta_deti','Rizoto Fruta Deti','Salcë domatesh, fruta deti, djathë'),
('rizoto_ala_crema','Rizoto alla Crema','Panë, kërpudha, djathë'),
('krep_cokollate','Krep me Çokollatë','Çokollatë'),
('krep_cokollate_biskote','Krep Çokollatë & Biskotë','Çokollatë, biskotë'),
('krep_cokollate_biskote_banana','Krep Çokollatë, Biskotë & Banane','Çokollatë, biskotë, banane'),
('krep_proshute_pana','Krep Proshutë & Panë','Proshutë, panë, mocarela'),
('krep_proshute_kerpudha','Krep Proshutë & Kërpudhë','Proshutë, kërpudha, mocarela, panë'),
-- SALLATA
('sallate_jeshile','Sallatë Jeshile','Perime të përziera, ullinj, kastravec, qepë'),
('sallate_fshati','Sallatë Fshati','Domate, kastravec, speca, ullinj, qepë, djathë i bardhë'),
('sallate_shef','Sallatë Shefi','Perime të përziera, domate, kastravec, ullinj, proshutë, mocarela, salcë shefi, vezë'),
('sallate_rukola','Sallatë Rukole','Rukola, domate qershi, parmixhan'),
('fokace','Fokaçe','Bukë fokaçe')
)
UPDATE menu_items m
SET translations = jsonb_set(
      COALESCE(m.translations,'{}'::jsonb), '{sq}',
      jsonb_build_object('name', s.name, 'description', s.description)),
    updated_at = now()
FROM sq_data s
WHERE m.slug = s.slug;

-- PIJE: names are brands (same in every language); ensure sq + description key exist
WITH sq_data(slug, name) AS (VALUES
('coca_cola_033','Coca Cola 0.33L'),('coca_cola_040','Coca Cola 0.40L'),
('pije_freskuese','Pije Freskuese'),('uje_05','Ujë 0.5L'),
('effes_500ml','Effes 500ml'),('red_bull','Red Bull'),('b52','B52'),
('golden_eagle','Golden Eagle'),('bravo','Bravo'),
('birra_tirana_033','Birra Tirana 0.33L'),('birra_tirana_05','Birra Tirana 0.5L'),
('korça_05','Korça 0.5L'),('elbar_033','Elbar 0.33L'),('elbar_weiss','Elbar Weiss'),
('peroni_05','Peroni 0.5L'),('peroni_nastro_033','Peroni Nastro 0.33L'),
('tuborg_033','Tuborg 0.33L'),('tuborg_05','Tuborg 0.5L'),
('amstel_05','Amstel 0.5L'),('heineken','Heineken'),
('weiss_franziskaner','Weiss Franziskaner'),('paulaner','Paulaner'),
('grolsch_450ml','Grolsch 450ml'),('peja_05','Peja 0.5L'),('corona','Corona')
)
UPDATE menu_items m
SET translations = jsonb_set(
      jsonb_set(COALESCE(m.translations,'{}'::jsonb), '{sq}',
        jsonb_build_object('name', s.name, 'description', '')),
      '{en,description}', '""'::jsonb, true),
    updated_at = now()
FROM sq_data s
WHERE m.slug = s.slug;

-- FIX foreign-language errors in existing rows:
-- 1) margarita: EN/ES name "Margarita" -> "Margherita"
UPDATE menu_items SET translations = jsonb_set(jsonb_set(translations,
  '{en,name}','"Margherita"'::jsonb), '{es,name}','"Margherita"'::jsonb), updated_at = now()
WHERE slug = 'margarita';
-- 2) stinet: EN/IT/ES name "Stinët" (Albanian ë) -> Seasons / Stagioni / Estaciones
--    sq (AL) name stays "Stinët" (set by the sq backfill above)
UPDATE menu_items SET translations = jsonb_set(jsonb_set(jsonb_set(translations,
  '{en,name}','"Seasons"'::jsonb), '{it,name}','"Stagioni"'::jsonb), '{es,name}','"Estaciones"'::jsonb), updated_at = now()
WHERE slug = 'stinet';
-- 3) pana_karkalec: EN description contains Albanian "majdanoz" -> "parsley"
UPDATE menu_items SET translations = jsonb_set(translations, '{en,description}',
  '"Cream, mozzarella, shrimp, parsley"'::jsonb), updated_at = now()
WHERE slug = 'pana_karkalec';

-- VERIFY: every item must now have sq name; list any still missing/empty
SELECT slug,
       translations->'sq'->>'name' AS sq_name,
       translations->'en'->>'name' AS en_name,
       translations->'it'->>'name' AS it_name,
       translations->'es'->>'name' AS es_name
FROM menu_items
WHERE (translations->'sq'->>'name') IS NULL OR trim(translations->'sq'->>'name') = ''
ORDER BY slug;

COMMIT;
-- After running, confirm the VERIFY query returns 0 rows.

