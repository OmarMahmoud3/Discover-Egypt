/**
 * Curated bilingual lookup for places.
 *
 * The Supabase `places` table only stores the Arabic display fields (name, city,
 * category), so anything that needs the English label, the filter key, the
 * legacy slug (alias) or the curated rating reads it from this map instead of
 * pulling the whole PLACES_DATA bundle into the public app.
 *
 * Source of truth: src/data/placesData.js
 * Regenerate with: node scripts/generate_places_locale_map.mjs
 */
import placesLocaleMap from '../data/placesLocaleMap.json';

const aliasToSlug = Object.entries(placesLocaleMap).reduce((acc, [slug, entry]) => {
  if (entry.alias) acc[entry.alias] = slug;
  return acc;
}, {});

/** Curated locale entry for a canonical slug (or null). */
export function getCuratedLocale(slug) {
  if (!slug) return null;
  return placesLocaleMap[slug] || null;
}

/** Canonical slug for a slug or legacy alias, or null when unknown. */
export function resolveCanonicalSlug(value) {
  if (!value) return null;
  if (placesLocaleMap[value]) return value;
  return aliasToSlug[value] || null;
}

/** Every key a place can be addressed by: id-agnostic slugs plus its alias. */
export function getPlaceSlugKeys(value) {
  const canonical = resolveCanonicalSlug(value);
  if (!canonical) return value ? [value] : [];
  const keys = [canonical];
  const alias = placesLocaleMap[canonical]?.alias;
  if (alias) keys.push(alias);
  return keys;
}
