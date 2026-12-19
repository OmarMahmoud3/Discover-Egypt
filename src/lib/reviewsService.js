/**
 * Ratings and comments for places.
 *
 * Reads are open to everyone; writes need a signed-in user and are limited to
 * that user's own row by row-level security. The backing table is created by
 * supabase/place_reviews_schema.sql.
 */
import { supabase } from './supabase';

const TABLE = 'place_reviews';
const MAX_COMMENT = 2000;

export function summarizeReviews(reviews) {
  const list = Array.isArray(reviews) ? reviews : [];
  const count = list.length;
  if (!count) return { count: 0, average: 0 };
  const total = list.reduce((sum, review) => sum + (Number(review.rating) || 0), 0);
  return { count, average: Math.round((total / count) * 10) / 10 };
}

function isMissingTable(error) {
  if (!error) return false;
  const message = String(error.message || '');
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    /could not find the table|does not exist/i.test(message)
  );
}

/** Reviews for one place, newest first, with the reviewer's display name. */
export async function fetchPlaceReviews(placeId) {
  if (!placeId) return { reviews: [], unavailable: false, error: null };

  const { data, error } = await supabase
    .from(TABLE)
    .select('id, place_id, user_id, rating, comment, created_at, updated_at')
    .eq('place_id', placeId)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    if (isMissingTable(error)) return { reviews: [], unavailable: true, error: null };
    return { reviews: [], unavailable: false, error };
  }

  const reviews = data || [];
  const userIds = [...new Set(reviews.map((review) => review.user_id).filter(Boolean))];
  if (!userIds.length) return { reviews, unavailable: false, error: null };

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .in('id', userIds);

  const byId = new Map((profiles || []).map((profile) => [profile.id, profile]));
  return {
    reviews: reviews.map((review) => ({
      ...review,
      authorName: byId.get(review.user_id)?.display_name || '',
      authorAvatar: byId.get(review.user_id)?.avatar_url || '',
    })),
    unavailable: false,
    error: null,
  };
}

/** Create or update the signed-in user's review for a place. */
export async function savePlaceReview({ placeId, userId, rating, comment }) {
  if (!placeId || !userId) return { error: { message: 'missing place or user' } };

  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { error: { message: 'rating must be between 1 and 5' } };
  }

  const trimmed = String(comment || '').trim().slice(0, MAX_COMMENT);

  const { data, error } = await supabase
    .from(TABLE)
    .upsert(
      {
        place_id: placeId,
        user_id: userId,
        rating: stars,
        comment: trimmed || null,
      },
      { onConflict: 'place_id,user_id' }
    )
    .select('id, place_id, user_id, rating, comment, created_at, updated_at')
    .single();

  return { review: data || null, error: error || null, unavailable: isMissingTable(error) };
}

/** Remove the signed-in user's own review. */
export async function deletePlaceReview({ reviewId, userId }) {
  if (!reviewId || !userId) return { error: { message: 'missing review or user' } };
  const { error } = await supabase
    .from(TABLE)
    .delete()
    .eq('id', reviewId)
    .eq('user_id', userId);
  return { error: error || null };
}
