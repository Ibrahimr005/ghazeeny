-- Add subscription tier to profiles.
-- Existing rows default to 'free'; the column is set by a server-side webhook
-- or admin tool when a payment is confirmed (RevenueCat / App Store webhook).
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS subscription_tier text NOT NULL DEFAULT 'free'
  CHECK (subscription_tier IN ('free', 'pro'));
