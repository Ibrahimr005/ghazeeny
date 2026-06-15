// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';

// Permanently deletes the authenticated user's account and all associated data.
// Every domain table has `on delete cascade` against auth.users, so removing the
// auth user removes profiles, check-ins, meal plans, food logs, chat history,
// memory, and usage rows in one step. Required by App Store Guideline 5.1.1(v)
// and Google Play's data-deletion policy.
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await getUserFromRequest(req);
    const svc = getServiceClient();

    const { error } = await svc.auth.admin.deleteUser(user.id);
    if (error) throw error;

    return jsonResponse({ success: true });
  } catch (e) {
    console.error('[delete-account]', e);
    return jsonResponse({ error: 'An unexpected error occurred. Please try again.' }, 500);
  }
});
