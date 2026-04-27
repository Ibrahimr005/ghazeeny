import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import type { ChatMessage } from '@/services/types';
import { useAuth } from './useAuth';
import { aiChat } from '@/services/api';

const HISTORY_LIMIT = 50;

export function useChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('chat_history')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(HISTORY_LIMIT);
    setMessages((data ?? []) as ChatMessage[]);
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

  return { messages, loading, sending, send, refresh };
}
