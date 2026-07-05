# Scrape Report — Egyptian Foods

Source: Open Food Facts public API (countries_tags=en:egypt), ToS-clean, zero-cost.

| Metric | Count |
|---|---|
| Raw products fetched | 935 |
| After dedup (barcode + brand+name) | 923 |
| With complete macros (cal+protein+carbs+fat) | 622 |
| Flagged incomplete | 301 |
| Branded | 791 |
| With Arabic name | 163 |
| Errors logged | see scrape_errors.log |

## Notes
- OFF Egypt-tagged catalog saturates ~273 unique items for the plain country query.
- To reach the 500-seed target, iteration 2 expands with per-brand queries
  (Juhayna, Almarai, Domty, Lamar, Panda, Americana, Halwani, Beyti, El Rashidi El Mizan…)
  plus a curated Egyptian-staples set (ful, koshari, taameya, molokhia, aish baladi,
  rice, mahshi) with reference macros — these traditional dishes are the backbone of
  the meal generator and are under-represented in a packaged-goods DB.
