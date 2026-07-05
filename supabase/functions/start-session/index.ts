// deno-lint-ignore-file no-explicit-any
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, getUserFromRequest } from '../_shared/auth.ts';
import { chatWithFallback } from '../_shared/llm.ts';
import { enforceRateLimit } from '../_shared/rateLimit.ts';

const SUMMARY_MESSAGE_LIMIT = 100;

// Best-effort: roll the closing visit's transcript into a short summary that
// future visits read as "notes from previous visits". Never blocks the new
// visit if the LLM call fails.
async function summariseVisit(
  svc: any,
  userId: string,
  sessionId: string,
): Promise<void> {
  const { data: msgs } = await svc
    .from('chat_history')
    .select('role,content')
    .eq('user_id', userId)
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })
    .limit(SUMMARY_MESSAGE_LIMIT);
  if (!msgs || msgs.length === 0) return;
  try {
    const summary = await chatWithFallback(
      [
        {
          role: 'system',
          content:
            'You are writing private notes for a nutritionist after a coaching visit. Summarise the visit in 2-4 short bullet points (plain text, English, max 100 words): what the user ate or struggled with, any wins, decisions made, and anything to remember for next time. No preamble, no greeting.',
        },
        {
          role: 'user',
          content: msgs.map((m: any) => `${m.role}: ${m.content}`).join('\n'),
        },
      ],
      { maxTokens: 300 },
    );
    await svc.from('chat_sessions').update({ summary }).eq('id', sessionId);
  } catch {
    // Summary is best-effort.
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const user = await getUserFromRequest(req);
    const svc = getServiceClient();

    const limited = await enforceRateLimit(svc, user.id, 'start-session');
    if (limited) return limited;

    // Summarise the visit that is about to close, while it is still the current
    // one (awaited so the summary is guaranteed to land before we move on).
    const { data: current } = await svc
      .from('chat_sessions')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_current', true)
      .maybeSingle();
    if (current?.id) {
      await summariseVisit(svc, user.id, current.id as string);
    }

    // Link the new visit to the latest check-in, if any.
    const { data: checkin } = await svc
      .from('weekly_checkins')
      .select('id')
      .eq('user_id', user.id)
      .order('checkin_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    // Atomic close-current + open-new in a single serialised write so the
    // one-current-visit-per-user invariant can't be broken by concurrent calls.
    const { data: newSessionId, error } = await svc.rpc('start_new_visit', {
      p_user_id: user.id,
      p_checkin_id: checkin?.id ?? null,
    });
    if (error) throw error;

    return jsonResponse({ sessionId: newSessionId });
  } catch (e) {
    console.error('[start-session]', e);
    return jsonResponse({ error: 'An unexpected error occurred. Please try again.' }, 500);
  }
});
