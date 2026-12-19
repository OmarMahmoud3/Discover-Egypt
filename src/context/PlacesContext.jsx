/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import realPhotosMap from '../data/realPhotosMap.json';
import { getCuratedLocale, resolveCanonicalSlug, getPlaceSlugKeys } from '../lib/placeLocale';

const PlacesContext = createContext();

// Visiting information curated for every destination (identical across the
// dataset in src/data/placesData.js); used when the record has none of its own.
const DEFAULT_QUICK_INFO = {
  hours: '08:00 ص - 05:00 م',
  hoursEn: '08:00 AM - 05:00 PM',
  hoursSub: 'يومياً طوال العام',
  hoursSubEn: 'Daily year-round',
  season: 'أكتوبر — مايو',
  seasonEn: 'October — May',
  seasonSub: 'أفضل أوقات الزيارة',
  seasonSubEn: 'Optimal travel period',
  duration: 'ساعتان إلى 3 ساعات',
  durationEn: '2 to 3 hours',
  durationSub: 'لجولة ممتعة ومتكاملة',
  durationSubEn: 'For a complete visit',
  payment: 'بطاقات إلكترونية وتذاكر',
  paymentEn: 'Electronic Cards & Tickets',
  paymentSub: 'بوابات الدخول الرسمية',
  paymentSubEn: 'Official ticketing gate',
};

/**
 * Normalizes a place record fetched from Supabase
 * to ensure consistent properties and verified real-world photography across all views.
 */
export function normalizePlace(sp) {
  if (!sp) return null;
  const slug = sp.slug || sp.id;
  const realPhoto = realPhotosMap[slug] || realPhotosMap[sp.id];
  const activeImage = realPhoto || sp.image_url || '';
  // The `places` table only stores the Arabic display fields, so the English
  // labels, the filter keys, the legacy alias and the curated rating come from
  // the curated locale map (see src/lib/placeLocale.js).
  const curated = getCuratedLocale(slug) || {};
  const cityEn = sp.city_en || curated.cityEn || sp.city || 'Egypt';
  const categoryEn = sp.category_en || curated.categoryEn || sp.category || 'Attraction';
  // Ratings are earned on the site, not shipped with the seed data: a place
  // starts at zero and only real reviews (public.place_reviews) move it.
  const rating = Number(sp.rating) || 0;
  const reviewCount = Number(sp.review_count) || 0;

  const gallery = activeImage
    ? [{ url: activeImage, title: sp.name, alt: sp.name }]
    : Array.isArray(sp.gallery) && sp.gallery.length > 0
      ? sp.gallery.map((g) => (typeof g === 'string' ? { url: g, title: sp.name, alt: sp.name } : g))
      : [];

  return {
    ...sp,
    id: sp.id,
    slug: sp.slug || sp.id,
    name: sp.name || '',
    nameEn: sp.name_en || curated.nameEn || sp.name || '',
    name_en: sp.name_en || curated.nameEn || sp.name || '',
    alias: sp.alias || curated.alias || null,
    city: sp.city || 'مصر',
    cityEn,
    city_en: cityEn,
    cityKey: sp.city_en ? sp.city_en.toLowerCase() : (curated.cityKey || (sp.city || '').toLowerCase()),
    category: sp.category || 'معلم سياحي',
    categoryEn,
    category_en: categoryEn,
    categoryKey: sp.category_en ? sp.category_en.toLowerCase() : (curated.categoryKey || (sp.category || '').toLowerCase()),
    description: sp.description || '',
    historicalText: sp.description || '',
    historicalTextEn: sp.description_en || sp.description || '',
    image: activeImage,
    image_url: activeImage,
    gallery,
    latitude: typeof sp.latitude === 'number' && !isNaN(sp.latitude) ? sp.latitude : null,
    longitude: typeof sp.longitude === 'number' && !isNaN(sp.longitude) ? sp.longitude : null,
    is_published: sp.is_published ?? true,
    mapsUrl: sp.latitude && sp.longitude ? `https://maps.google.com/?q=${sp.latitude},${sp.longitude}` : null,
    rating,
    reviewCount,
    badges: sp.badges || curated.badges || [sp.category || 'معلم سياحي'],
    badgesEn: sp.badges_en || curated.badgesEn || [categoryEn],
    // The `places` table has no visiting-info columns, so the curated defaults
    // keep the detail cards filled instead of rendering empty rows.
    quickInfo: sp.quickInfo || DEFAULT_QUICK_INFO,
    metrics: sp.metrics || [
      { label: 'التقييم', value: `${rating} ★` },
      { label: 'المراجعات', value: reviewCount },
      { label: 'المدينة', value: sp.city || 'مصر' },
    ],
    metricsEn: sp.metrics_en || sp.metricsEn || [
      { label: 'Rating', value: `${rating} ★` },
      { label: 'Reviews', value: reviewCount },
      { label: 'City', value: cityEn },
    ],
    tips: Array.isArray(sp.tips) ? sp.tips : [],
    nearby: Array.isArray(sp.nearby) ? sp.nearby : [],
  };
}

// Instant fallback featured destination for frame-0 LCP discovery and rendering
const INITIAL_FEATURED_PLACE = {
  id: 'e4d9ddcf-9939-4f18-8cf7-1e81d1419a5f',
  slug: 'grand-egyptian-museum',
  name: 'المتحف المصري الكبير',
  nameEn: 'Grand Egyptian Museum',
  name_en: 'Grand Egyptian Museum',
  city: 'الجيزة',
  cityEn: 'Giza',
  city_en: 'Giza',
  cityKey: 'giza',
  category: 'متاحف',
  categoryEn: 'Museums',
  category_en: 'Museums',
  categoryKey: 'museum',
  description: 'أكبر متحف أثري في العالم مخصص لحضارة واحدة، يقع بالقرب من أهرامات الجيزة.',
  historicalText: 'أكبر متحف أثري في العالم مخصص لحضارة واحدة، يقع بالقرب من أهرامات الجيزة.',
  historicalTextEn: 'The largest archaeological museum complex in the world dedicated to a single civilization.',
  image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/The_Grand_Egyptian_Museum.jpg/1280px-The_Grand_Egyptian_Museum.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail',
  image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/The_Grand_Egyptian_Museum.jpg/1280px-The_Grand_Egyptian_Museum.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail',
  gallery: [{ url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/The_Grand_Egyptian_Museum.jpg/1280px-The_Grand_Egyptian_Museum.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail', title: 'المتحف المصري الكبير', alt: 'المتحف المصري الكبير' }],
  latitude: 29.9953,
  longitude: 31.1197,
  is_published: true,
  rating: 4.9,
  reviewCount: '2,800+',
  badges: ['معلم موثق', 'صرح عالمي'],
  badgesEn: ['Documented Landmark', 'Global Wonder'],
  quickInfo: { duration: '3 ساعات مقترحة', durationEn: '3 hours suggested' },
  metrics: [
    { label: 'التقييم', value: '4.9 ★' },
    { label: 'المراجعات', value: '2,800+' },
    { label: 'المدينة', value: 'الجيزة' },
  ],
  metricsEn: [
    { label: 'Rating', value: '4.9 ★' },
    { label: 'Reviews', value: '2,800+' },
    { label: 'City', value: 'Giza' },
  ],
  tips: [],
  nearby: [],
};

export function PlacesProvider({ children }) {
  const [places, setPlaces] = useState(() => [INITIAL_FEATURED_PLACE]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPlaces = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchErr } = await supabase
        .from('places')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: true });

      if (fetchErr) throw fetchErr;

      const normalized = (data || []).map(normalizePlace);
      setPlaces(normalized);
    } catch (err) {
      console.error('PlacesContext: Error fetching places from Supabase:', err);
      setError(err?.message || 'Failed to load places');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  const getPlaceByIdOrSlug = useCallback(
    (idOrSlug) => {
      if (!idOrSlug) return null;
      // Legacy links use a place's alias (e.g. /places/karnak-temple) instead of
      // its canonical slug, so resolve those to the same record.
      const canonicalSlug = resolveCanonicalSlug(idOrSlug);
      const slugKeys = getPlaceSlugKeys(idOrSlug);
      return (
        places.find(
          (p) =>
            p.id === idOrSlug ||
            p.slug === idOrSlug ||
            p.alias === idOrSlug ||
            (canonicalSlug && p.slug === canonicalSlug) ||
            (p.slug && slugKeys.includes(p.slug))
        ) || null
      );
    },
    [places]
  );

  return (
    <PlacesContext.Provider
      value={{
        places,
        loading,
        error,
        refreshPlaces: fetchPlaces,
        getPlaceByIdOrSlug,
      }}
    >
      {children}
    </PlacesContext.Provider>
  );
}

export function usePlaces() {
  const context = useContext(PlacesContext);
  if (!context) {
    throw new Error('usePlaces must be used within a PlacesProvider');
  }
  return context;
}
