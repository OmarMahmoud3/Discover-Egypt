/**
 * Generates src/data/placesLocaleMap.json from src/data/placesData.js
 *
 * The Supabase `places` table stores only the Arabic display fields (name, city,
 * category) plus a few basics. The curated PLACES_DATA file also holds the
 * English labels, the filter keys, the legacy slugs (alias) and the rating data.
 * Shipping the whole 330 kB PLACES_DATA bundle to every visitor just for those
 * small lookups is wasteful, so this script extracts only the fields the public
 * app needs, keyed by slug.
 *
 * Run with: node scripts/generate_places_locale_map.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PLACES_DATA } from '../src/data/placesData.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const target = path.join(here, '..', 'src', 'data', 'placesLocaleMap.json');

const map = {};
for (const place of PLACES_DATA) {
  const key = place.slug || place.id;
  if (!key) continue;
  map[key] = {
    alias: place.alias && place.alias !== key ? place.alias : null,
    nameEn: place.nameEn || null,
    cityEn: place.cityEn || null,
    cityKey: place.cityKey || null,
    categoryEn: place.categoryEn || null,
    categoryKey: place.categoryKey || null,
    rating: typeof place.rating === 'number' ? place.rating : null,
    reviewCount: place.reviewCount || null,
    badges: Array.isArray(place.badges) && place.badges.length ? place.badges : null,
    badgesEn: Array.isArray(place.badgesEn) && place.badgesEn.length ? place.badgesEn : null,
  };
}

fs.writeFileSync(target, JSON.stringify(map, null, 0) + '\n', 'utf8');
console.log(`Wrote ${Object.keys(map).length} entries to ${path.relative(process.cwd(), target)}`);
