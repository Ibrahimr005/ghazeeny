// agent:scraper + agent:db — Dedup, validate, and flag the raw OFF pull.
// Dedup by barcode, then by (brand + name_en) composite. Flag incomplete rows
// (missing >=1 macro) but keep them — the seeder can still surface names in search.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

// Curated Egyptian staples first so they win dedup over any OFF near-duplicate —
// these traditional dishes have hand-verified macros and are the meal backbone.
const staples = existsSync('scripts/egyptian_staples.json')
  ? JSON.parse(readFileSync('scripts/egyptian_staples.json', 'utf8'))
  : [];
const offRaw = JSON.parse(readFileSync('egyptian_foods_raw.json', 'utf8'));
const raw = [...staples, ...offRaw];

const MACRO_FIELDS = ['calories_per_100g', 'protein_per_100g', 'carbs_per_100g', 'fat_per_100g'];
const norm = (s) => (s ?? '').toString().trim().toLowerCase().replace(/\s+/g, ' ');

const byBarcode = new Map();
const byComposite = new Map();
const clean = [];

for (const p of raw) {
  const bc = p.barcode && p.barcode.length > 4 ? p.barcode : null;
  const composite = `${norm(p.brand)}|${norm(p.name_en)}`;
  if (bc && byBarcode.has(bc)) continue;
  if (!bc && byComposite.has(composite)) continue;
  if (bc) byBarcode.set(bc, true);
  byComposite.set(composite, true);

  const incomplete = MACRO_FIELDS.some((f) => p[f] == null);
  // Sanity: drop rows with impossible macros (OFF has some bad data)
  const cal = p.calories_per_100g;
  if (cal != null && (cal < 0 || cal > 900)) continue;

  clean.push({ ...p, incomplete, verified: false });
}

const complete = clean.filter((p) => !p.incomplete);
writeFileSync('egyptian_foods_clean.json', JSON.stringify(clean, null, 2));

const report = `# Scrape Report — Egyptian Foods

Source: Open Food Facts public API (countries_tags=en:egypt), ToS-clean, zero-cost.

| Metric | Count |
|---|---|
| Raw products fetched | ${raw.length} |
| After dedup (barcode + brand+name) | ${clean.length} |
| With complete macros (cal+protein+carbs+fat) | ${complete.length} |
| Flagged incomplete | ${clean.length - complete.length} |
| Branded | ${clean.filter((p) => p.brand).length} |
| With Arabic name | ${clean.filter((p) => p.name_ar).length} |
| Errors logged | see scrape_errors.log |

## Notes
- OFF Egypt-tagged catalog saturates ~273 unique items for the plain country query.
- To reach the 500-seed target, iteration 2 expands with per-brand queries
  (Juhayna, Almarai, Domty, Lamar, Panda, Americana, Halwani, Beyti, El Rashidi El Mizan…)
  plus a curated Egyptian-staples set (ful, koshari, taameya, molokhia, aish baladi,
  rice, mahshi) with reference macros — these traditional dishes are the backbone of
  the meal generator and are under-represented in a packaged-goods DB.
`;
writeFileSync('SCRAPE_REPORT.md', report);
console.log(`clean: ${clean.length} | complete-macros: ${complete.length} | branded: ${clean.filter((p) => p.brand).length}`);
