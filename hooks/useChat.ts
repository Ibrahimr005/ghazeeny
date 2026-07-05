import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import type { ChatMessage } from '@/services/types';
import { useAuth } from './useAuth';
import { aiChat, startSession } from '@/services/api';
import { toChronological } from '@/utils/chat';

const HISTORY_LIMIT = 50;

export function useChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [startingVisit, setStartingVisit] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    // The current "visit" — messages are scoped to it so each visit is a clean
    // thread. Long-term memory is maintained server-side across visits.
    const { data: session } = await supabase
      .from('chat_sessions')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_current', true)
      .order('last_message_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!session?.id) {
      setMessages([]);
      setLoading(false);
      return;
    }

    // Newest messages of this visit, re-ordered chronologically for display.
    const { data } = await supabase
      .from('chat_history')
      .select('*')
      .eq('session_id', session.id)
      .order('created_at', { ascending: false })
      .limit(HISTORY_LIMIT);
    setMessages(toChronological((data ?? []) as ChatMessage[]));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const send = useCallback(
    async (content: string) => {
      if (!user || !content.trim()) return;
      const trimmed = content.trim();
      const optimistic: ChatMessage = {
        id: `tmp-${Date.now()}`,
        user_id: user.id,
        role: 'user',
        content: trimmed,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimistic]);
      setSending(true);
      try {
        const { reply } = await aiChat(trimmed);
        const aiMsg: ChatMessage = {
          id: `tmp-${Date.now()}-ai`,
          user_id: user.id,
          role: 'assistant',
          content: reply,
          created_at: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, aiMsg]);
      } catch (e) {
        const err = e as { message?: string };
        const errMsg: ChatMessage = {
          id: `tmp-${Date.now()}-err`,
          user_id: user.id,
          role: 'assistant',
          content: `معلش، حصل خطأ. حاول تاني. (${err?.message ?? 'unknown'})`,
          created_at: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, errMsg]);
      } finally {
        setSending(false);
      }
    },
    [user],
  );

  // Ends the current visit (summarised into long-term memory server-side) and
  // opens a fresh thread. Ghazeeny still remembers the user across visits.
  const startNewVisit = useCallback(async () => {
    if (!user || startingVisit) return;
    setStartingVisit(true);
    try {
      await startSession();
      setMessages([]);
      await refresh();
    } finally {
      setStartingVisit(false);
    }
  }, [user, startingVisit, refresh]);

  return { messages, loading, sending, send, refresh, startNewVisit, startingVisit };
}
