-- Discover Egypt — place ratings & comments
--
-- Run this once in the Supabase SQL editor for the project used by the app
-- (Dashboard -> SQL Editor -> paste -> Run). Until it runs, the site shows
-- "no reviews yet" and refuses to save a rating, because the table does not
-- exist yet.
--
-- Rules encoded below:
--   * everybody can read published reviews;
--   * only a signed-in user can create, edit or delete a review, and only their own;
--   * one review per user per place (a second submission updates the first);
--   * a rating is required and must be 1..5; the comment is optional.

CREATE TABLE IF NOT EXISTS public.place_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id uuid NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text CHECK (char_length(comment) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT place_reviews_one_per_user UNIQUE (place_id, user_id)
);

CREATE INDEX IF NOT EXISTS place_reviews_place_id_idx ON public.place_reviews (place_id, created_at DESC);

ALTER TABLE public.place_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS place_reviews_read ON public.place_reviews;
CREATE POLICY place_reviews_read
  ON public.place_reviews
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS place_reviews_insert_own ON public.place_reviews;
CREATE POLICY place_reviews_insert_own
  ON public.place_reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS place_reviews_update_own ON public.place_reviews;
CREATE POLICY place_reviews_update_own
  ON public.place_reviews
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS place_reviews_delete_own ON public.place_reviews;
CREATE POLICY place_reviews_delete_own
  ON public.place_reviews
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.touch_place_reviews_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS place_reviews_touch_updated_at ON public.place_reviews;
CREATE TRIGGER place_reviews_touch_updated_at
  BEFORE UPDATE ON public.place_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_place_reviews_updated_at();
