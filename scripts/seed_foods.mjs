// agent:db — Bulk-seed the foods table directly via the service-role client.
// Runs server-side with the service role key (from .env, gitignored), so it
// bypasses RLS. Deduped clean data → plain batched inserts. No context routing.
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

function loadEnv() {
  const env = {};
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return env;
}

const env = loadEnv();
const url = env.EXPO_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing SUPABASE URL or service role key');
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const rows = JSON.parse(readFileSync('egyptian_foods_clean.json', 'utf8'));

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
  image_url: p.image_url ?? null,
  source_url: p.source_url ?? null,
  source_store: p.source_store ?? null,
  incomplete: p.incomplete ?? false,
});

const BATCH = 200;
let inserted = 0;
for (let i = 0; i < rows.length; i += BATCH) {
  const batch = rows.slice(i, i + BATCH).map(pick);
  const { error, count } = await supabase
    .from('foods')
    .insert(batch, { count: 'exact' });
  if (error) {
    console.error(`batch ${i / BATCH + 1} error:`, error.message);
    // Continue — a duplicate barcode in one batch shouldn't abort the whole seed.
  } else {
    inserted += count ?? batch.length;
  }
  process.stdout.write(`batch ${i / BATCH + 1}: total ~${inserted}\n`);
}

const { count } = await supabase.from('foods').select('*', { count: 'exact', head: true });
console.log(`\nfoods table now has ${count} rows`);
