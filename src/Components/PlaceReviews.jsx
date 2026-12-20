import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  deletePlaceReview,
  fetchPlaceReviews,
  savePlaceReview,
  summarizeReviews,
} from '../lib/reviewsService';

const STARS = [1, 2, 3, 4, 5];

function formatDate(value, isArabic) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleDateString(isArabic ? 'ar-EG' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

/**
 * Ratings and comments for a place. Everybody can read them; only signed-in
 * users get the form, and each user has one review per place that they can
 * edit or delete.
 */
export default function PlaceReviews({ place, onSummary }) {
  const { session } = useAdminAuth();
  const { t, isArabic } = useLanguage();
  const userId = session?.user?.id || null;
  const placeId = place?.id || null;

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorText, setErrorText] = useState('');

  const load = useCallback(async () => {
    if (!placeId) return;
    setLoading(true);
    const { reviews: rows, unavailable: missing, error } = await fetchPlaceReviews(placeId);
    setReviews(rows);
    setUnavailable(missing);
    setLoadError(error ? t('reviews.loadError') : '');
    setLoading(false);
  }, [placeId, t]);

  useEffect(() => {
    load();
  }, [load]);

  const summary = useMemo(() => summarizeReviews(reviews), [reviews]);

  useEffect(() => {
    if (typeof onSummary === 'function') onSummary(summary);
  }, [summary, onSummary]);

  const myReview = useMemo(
    () => (userId ? reviews.find((review) => review.user_id === userId) || null : null),
    [reviews, userId]
  );

  useEffect(() => {
    setRating(myReview ? Number(myReview.rating) : 0);
    setComment(myReview?.comment || '');
  }, [myReview]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!userId) return;
    if (!rating) {
      setErrorText(t('reviews.ratingRequired'));
      return;
    }
    setSaving(true);
    setErrorText('');
    setNotice('');
    const { error, unavailable: missing } = await savePlaceReview({
      placeId,
      userId,
      rating,
      comment,
    });
    setSaving(false);
    if (missing) {
      setUnavailable(true);
      setErrorText(t('reviews.unavailable'));
      return;
    }
    if (error) {
      setErrorText(t('reviews.saveError'));
      return;
    }
    setNotice(t('reviews.saved'));
    await load();
  };

  const handleDelete = async () => {
    if (!myReview) return;
    setSaving(true);
    setErrorText('');
    const { error } = await deletePlaceReview({ reviewId: myReview.id, userId });
    setSaving(false);
    if (error) {
      setErrorText(t('reviews.saveError'));
      return;
    }
    setRating(0);
    setComment('');
    setNotice(t('reviews.removed'));
    await load();
  };

  const cardStyle = {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-card)',
    padding: 'clamp(20px, 3.5vw, 32px)',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-sm)',
    marginBottom: '28px',
  };

  return (
    <section id="reviews" style={cardStyle} aria-labelledby="reviews-title">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
        <span className="material-symbols-outlined" style={{ color: 'var(--secondary)', fontSize: '22px' }}>
          reviews
        </span>
        <h2 id="reviews-title" style={{ fontSize: 'clamp(18px, 2.4vw, 22px)', fontWeight: 900, color: 'var(--primary)', margin: 0 }}>
          {t('reviews.title')}
        </h2>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            backgroundColor: 'var(--gold-surface)',
            border: '1px solid var(--gold)',
            borderRadius: 'var(--radius-sm)',
            padding: '2px 10px',
            fontSize: '13px',
            fontWeight: 800,
            color: 'var(--primary)',
          }}
        >
          <span className="material-symbols-outlined material-filled" style={{ fontSize: '15px', color: 'var(--gold-dark)' }}>
            star
          </span>
          {summary.average ? summary.average.toFixed(1) : '0'}
        </span>
        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>
          {t('reviews.count', { count: summary.count })}
        </span>
      </div>

      <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 18px', lineHeight: 1.7 }}>
        {t('reviews.subtitle')}
      </p>

      {unavailable && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--surface)',
            border: '1px dashed var(--border)',
            color: 'var(--text-muted)',
            fontSize: '13px',
            fontWeight: 600,
            marginBottom: '16px',
          }}
        >
          {t('reviews.unavailable')}
        </div>
      )}

      {!userId ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            flexWrap: 'wrap',
            padding: '16px',
            borderRadius: 'var(--radius-card)',
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--secondary)' }}>
              lock
            </span>
            <div>
              <div style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '14px' }}>{t('reviews.guestTitle')}</div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.6 }}>{t('reviews.guestDesc')}</div>
            </div>
          </div>
          <Link
            to="/login"
            className="btn-primary"
            style={{ height: '40px', padding: '0 20px', fontSize: '13px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              login
            </span>
            <span>{t('reviews.guestBtn')}</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px', marginBottom: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary)' }}>{t('reviews.rateLabel')}</span>
            <div role="radiogroup" aria-label={t('reviews.rateLabel')} style={{ display: 'inline-flex', gap: '2px' }}>
              {STARS.map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={t('reviews.starLabel', { count: value })}
                  onClick={() => setRating(value)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    padding: '2px',
                    lineHeight: 1,
                    minWidth: '32px',
                    minHeight: '32px',
                  }}
                >
                  <span
                    className={`material-symbols-outlined ${rating >= value ? 'material-filled' : ''}`}
                    style={{ fontSize: '26px', color: rating >= value ? 'var(--gold-dark)' : 'var(--border)' }}
                  >
                    star
                  </span>
                </button>
              ))}
            </div>
            {myReview && (
              <span style={{ fontSize: '12px', color: 'var(--secondary)', fontWeight: 700 }}>{t('reviews.editingNote')}</span>
            )}
          </div>

          <label style={{ display: 'grid', gap: '6px' }}>
            <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary)' }}>{t('reviews.commentLabel')}</span>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={t('reviews.commentPlaceholder')}
              maxLength={2000}
              rows={3}
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                fontFamily: 'inherit',
                fontSize: '14px',
                lineHeight: 1.6,
                resize: 'vertical',
                backgroundColor: 'var(--surface)',
                color: 'var(--text)',
              }}
            />
          </label>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button type="submit" className="btn-primary" disabled={saving} style={{ height: '40px', padding: '0 22px', fontSize: '13px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                send
              </span>
              <span>{saving ? t('reviews.saving') : myReview ? t('reviews.updateBtn') : t('reviews.submitBtn')}</span>
            </button>
            {myReview && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                style={{
                  height: '40px',
                  padding: '0 16px',
                  fontSize: '13px',
                  fontWeight: 700,
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--error)',
                  cursor: 'pointer',
                }}
              >
                {t('reviews.removeBtn')}
              </button>
            )}
            {notice && <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--secondary)' }}>{notice}</span>}
            {errorText && <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--error)' }}>{errorText}</span>}
          </div>
        </form>
      )}

      {loading ? (
        <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600 }}>{t('reviews.loading')}</div>
      ) : loadError ? (
        <div style={{ fontSize: '13px', color: 'var(--error)', fontWeight: 600 }}>{loadError}</div>
      ) : reviews.length === 0 ? (
        <div
          style={{
            fontSize: '13px',
            color: 'var(--text-muted)',
            fontWeight: 600,
            padding: '14px 16px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--surface)',
            border: '1px dashed var(--border)',
          }}
        >
          {t('reviews.empty')}
        </div>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '12px' }}>
          {reviews.map((review) => (
            <li
              key={review.id}
              style={{
                padding: '14px 16px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
                <span style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '13.5px' }}>
                  {review.authorName || t('reviews.anonymous')}
                </span>
                <span style={{ display: 'inline-flex', gap: '1px' }} aria-label={t('reviews.starLabel', { count: review.rating })}>
                  {STARS.map((value) => (
                    <span
                      key={value}
                      className={`material-symbols-outlined ${Number(review.rating) >= value ? 'material-filled' : ''}`}
                      style={{ fontSize: '15px', color: Number(review.rating) >= value ? 'var(--gold-dark)' : 'var(--border)' }}
                    >
                      star
                    </span>
                  ))}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {formatDate(review.created_at, isArabic)}
                </span>
              </div>
              {review.comment && (
                <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.8, color: 'var(--text)' }}>{review.comment}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
