// agent:scraper — Brand-expansion pull from Open Food Facts.
// The plain Egypt country query saturates ~273 items; querying by major Egyptian
// brands surfaces many more branded packaged products for the meal generator's
// brand-injection logic. Appends to egyptian_foods_raw.json (deduped downstream).
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';

const UA = 'Ghazeeny/1.0 (Egyptian nutrition app; contact ibrahimr005@gmail.com)';
const ERR_LOG = 'scrape_errors.log';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);

const BRANDS = [
  'juhayna', 'almarai', 'domty', 'lamar', 'beyti', 'panda', 'americana',
  'halwani', 'el-rashidi-el-mizan', 'edita', 'chipsy', 'molto', 'corona',
  'abu-auf', 'faragello', 'labanita', 'greenland', 'obour-land', 'katilo',
  'el-doha', 'harvest', 'best', 'vitrac', 'heinz-egypt',
];
const FIELDS = [
  'code', 'product_name', 'product_name_en', 'product_name_ar', 'brands',
  'categories', 'nutriments', 'serving_quantity', 'serving_size', 'image_url',
].join(',');

function mapProduct(p) {
  const n = p.nutriments ?? {};
  const nameEn = (p.product_name_en || p.product_name || '').trim();
  const nameAr = (p.product_name_ar || '').trim();
  return {
    name_en: nameEn,
    name_ar: nameAr || null,
    brand: (p.brands || '').split(',')[0]?.trim() || null,
    category: (p.categories || '').split(',').pop()?.trim() || null,
    calories_per_100g: num(n['energy-kcal_100g']),
    protein_per_100g: num(n.proteins_100g),
    carbs_per_100g: num(n.carbohydrates_100g),
    fat_per_100g: num(n.fat_100g),
    fiber_per_100g: num(n.fiber_100g),
    sugar_per_100g: num(n.sugars_100g),
    serving_size_g: num(p.serving_quantity),
    serving_size_label: p.serving_size || null,
    barcode: p.code || null,
    image_url: p.image_url || null,
    source_url: p.code ? `https://world.openfoodfacts.org/product/${p.code}` : null,
    source_store: 'openfoodfacts',
  };
}

async function fetchBrand(brand) {
  const url = `https://world.openfoodfacts.org/api/v2/search?brands_tags=${brand}&page_size=100&fields=${FIELDS}`;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return data.products ?? [];
    } catch (e) {
      appendFileSync(ERR_LOG, `[brand ${brand}] attempt ${attempt}: ${e.message}\n`);
      if (attempt === 2) return [];
      await sleep(1500);
    }
  }
  return [];
}

const existing = JSON.parse(readFileSync('egyptian_foods_raw.json', 'utf8'));
const all = [...existing];
for (const brand of BRANDS) {
  const products = await fetchBrand(brand);
  const mapped = products.map(mapProduct).filter((p) => p.name_en.length > 1);
  all.push(...mapped);
  process.stdout.write(`${brand}: +${mapped.length} (total ${all.length})\n`);
  await sleep(1000);
}

writeFileSync('egyptian_foods_raw.json', JSON.stringify(all, null, 2));
console.log(`\nRaw now ${all.length} (pre-dedup)`);
