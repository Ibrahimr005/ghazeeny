// agent:scraper — Fetch Egyptian food products from Open Food Facts (public API).
// Zero-cost, ToS-clean source. Commercial-site scraping is intentionally avoided
// (bot-protected SPAs + ToS violations). OFF gives real branded Egyptian products
// with per-100g macros — exactly what the meal generator needs for brand injection.
import { writeFileSync, appendFileSync } from 'node:fs';

const UA = 'Ghazeeny/1.0 (Egyptian nutrition app; contact ibrahimr005@gmail.com)';
const PAGES = Number(process.env.PAGES ?? 18);
const PAGE_SIZE = 100;
const FIELDS = [
  'code', 'product_name', 'product_name_en', 'product_name_ar', 'brands',
  'categories', 'categories_tags', 'nutriments', 'serving_quantity',
  'serving_size', 'image_url', 'countries_tags',
].join(',');

const ERR_LOG = 'scrape_errors.log';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);

function mapProduct(p) {
  const n = p.nutriments ?? {};
  const nameEn = (p.product_name_en || p.product_name || '').trim();
  const nameAr = (p.product_name_ar || '').trim();
  const brand = (p.brands || '').split(',')[0]?.trim() || null;
  const cat = (p.categories || '').split(',').pop()?.trim() || null;
  return {
    name_en: nameEn,
    name_ar: nameAr || null,
    brand,
    category: cat,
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

async function fetchPage(page) {
  const url = `https://world.openfoodfacts.org/api/v2/search?countries_tags=en:egypt&page=${page}&page_size=${PAGE_SIZE}&fields=${FIELDS}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return data.products ?? [];
    } catch (e) {
      appendFileSync(ERR_LOG, `[page ${page}] attempt ${attempt}: ${e.message}\n`);
      if (attempt === 3) return [];
      await sleep(1500 * attempt);
    }
  }
  return [];
}

const all = [];
for (let page = 1; page <= PAGES; page++) {
  const products = await fetchPage(page);
  const mapped = products.map(mapProduct).filter((p) => p.name_en.length > 1);
  all.push(...mapped);
  process.stdout.write(`page ${page}: +${mapped.length} (total ${all.length})\n`);
  await sleep(1200); // polite delay
}

writeFileSync('egyptian_foods_raw.json', JSON.stringify(all, null, 2));
console.log(`\nWrote egyptian_foods_raw.json with ${all.length} products`);
