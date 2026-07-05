// Generate batched INSERT SQL for the foods table from egyptian_foods_clean.json.
// Uses jsonb_to_recordset with dollar-quoting so there is zero manual escaping.
// Drops image_url/source_url from the seed — irrelevant to meal-gen/search, and
// they dominate payload size. Writes seed_batch_N.sql files for execute_sql.
import { readFileSync, writeFileSync } from 'node:fs';

const outDir = process.argv[2] || '.';
const BATCH = Number(process.env.BATCH ?? 240);
const completeOnly = process.env.COMPLETE_ONLY === '1';
let rows = JSON.parse(readFileSync('egyptian_foods_clean.json', 'utf8'));
if (completeOnly) rows = rows.filter((p) => !p.incomplete);

const pick = (p) => ({
  name_en: p.name_en,
  name_ar: p.name_ar ?? null,
  brand: p.brand ?? null,
  category: p.category ?? null,
  calories_per_100g: p.calories_per_100g ?? null,
  protein_per_100g: p.protein_per_100g ?? null,
  carbs_per_100g: p.carbs_per_100g ?? null,
  fat_per_100g: p.fat_per_100g ?? null,
  fiber_per_100g: p.fiber_per_100g ?? null,
  sugar_per_100g: p.sugar_per_100g ?? null,
  serving_size_g: p.serving_size_g ?? null,
  serving_size_label: p.serving_size_label ?? null,
  barcode: p.barcode ?? null,
  source_store: p.source_store ?? null,
  incomplete: p.incomplete ?? false,
});

const COLS = 'name_en,name_ar,brand,category,calories_per_100g,protein_per_100g,carbs_per_100g,fat_per_100g,fiber_per_100g,sugar_per_100g,serving_size_g,serving_size_label,barcode,source_store,incomplete';
const RECDEF = 'name_en text,name_ar text,brand text,category text,calories_per_100g float,protein_per_100g float,carbs_per_100g float,fat_per_100g float,fiber_per_100g float,sugar_per_100g float,serving_size_g float,serving_size_label text,barcode text,source_store text,incomplete boolean';

let batchCount = 0;
for (let i = 0; i < rows.length; i += BATCH) {
  const slice = rows.slice(i, i + BATCH).map(pick);
  const json = JSON.stringify(slice);
  const sql = `insert into public.foods (${COLS})\nselect ${COLS}\nfrom jsonb_to_recordset($json$${json}$json$::jsonb) as x(${RECDEF})\non conflict do nothing;`;
  batchCount += 1;
  writeFileSync(`${outDir}/seed_batch_${batchCount}.sql`, sql);
}
console.log(`rows=${rows.length} batches=${batchCount} dir=${outDir}`);
