import { useEffect, useRef } from 'react';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { supabase } from '@/services/supabase';

function parseAuthParams(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const hashPart = url.includes('#') ? url.split('#')[1] : '';
  const queryPart = url.includes('?') ? url.split('?')[1].split('#')[0] : '';
  for (const segment of [hashPart, queryPart]) {
    if (!segment) continue;
    for (const pair of segment.split('&')) {
      const [k, v] = pair.split('=');
      if (k) out[decodeURIComponent(k)] = decodeURIComponent(v ?? '');
    }
  }
  return out;
}

const ALLOWED_LINK_TYPES = ['recovery', 'email_change', 'signup'] as const;
type AllowedLinkType = typeof ALLOWED_LINK_TYPES[number];

function isAllowedType(t: string): t is AllowedLinkType {
  return (ALLOWED_LINK_TYPES as readonly string[]).includes(t);
}

/**
 * Handles inbound auth deep links (password recovery and email confirmation).
 * Supabase appends the tokens to the redirect URL fragment; we exchange them for
 * a session and, for recovery links, route the user to set a new password.
 *
 * Mounted once at the root. Returns nothing.
 */
export function useDeepLinkAuth() {
  const router = useRouter();
  const url = Linking.useURL();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!url || handled.current === url) return;
    if (!url.startsWith('ghazeeny://') && !url.startsWith('exp+ghazeeny://')) return;
    const params = parseAuthParams(url);
    const { access_token, refresh_token, type } = params;
    if (!access_token || !refresh_token) return;
    if (!isAllowedType(type)) return;

    handled.current = url;
    supabase.auth
      .setSession({ access_token, refresh_token })
      .then(({ error }) => {
        if (error) return;
        if (type === 'recovery') {
          router.replace('/reset-password');
        }
      })
      .catch(() => {});
  }, [url, router]);
}
