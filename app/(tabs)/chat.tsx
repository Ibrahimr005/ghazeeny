import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { ChatBubble } from '@/components/ChatBubble';
import { FadeIn } from '@/components/FadeIn';
import { Screen } from '@/components/Screen';
import { TypingIndicator } from '@/components/TypingIndicator';
import { Colors } from '@/constants/colors';
import { useChat } from '@/hooks/useChat';
import { useProfile } from '@/hooks/useProfile';
import type { ChatMessage } from '@/services/types';

const QUICK_ACTIONS: { label: string; text: string }[] = [
  { label: 'Log a meal', text: 'I want to log a meal' },
  { label: 'How am I doing?', text: 'How am I doing this week?' },
  { label: 'Swap a meal', text: 'Can I swap one of my meals?' },
  { label: 'I need motivation', text: 'I need motivation' },
];

export default function Chat() {
  const params = useLocalSearchParams<{ prefill?: string }>();
  const { profile } = useProfile();
  const { messages, sending, send, startNewVisit, startingVisit } = useChat();
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    if (params.prefill && typeof params.prefill === 'string') {
      setInput(params.prefill);
    }
  }, [params.prefill]);

  useEffect(() => {
    const id = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(id);
  }, [messages.length, sending]);

  const onSend = () => {
    if (!input.trim()) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const t = input.trim();
    setInput('');
    void send(t);
  };

  const onNewVisit = () => {
    if (startingVisit) return;
    Alert.alert(
      'Start a new visit?',
      'Ghazeeny will start a fresh chat but still remembers everything about you — your goals, your foods, and your past visits.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start',
          onPress: () => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            void startNewVisit();
          },
        },
      ],
    );
  };

  // Warm continuation — Ghazeeny already knows the user, so it never
  // re-introduces itself.
  const greeting = profile
    ? `أهلاً يا ${profile.name}! 👋 إزيك النهاردة؟ نتكلم في إيه — أكلك، وزنك، وللا محتاج تشجيع؟ 💪`
    : 'أهلاً! 👋 إزيك النهاردة؟';

  const data: ChatMessage[] =
    messages.length === 0
      ? [{ id: 'welcome', role: 'assistant', content: greeting, user_id: '', created_at: '' }]
      : messages;

  return (
    <Screen edges={['top']}>
      <FadeIn>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 }}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: Colors.primaryLight,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="leaf" size={20} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.ink }}>Ghazeeny</Text>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: Colors.primary,
                  marginLeft: 8,
                }}
              />
            </View>
            <Text style={{ fontSize: 13, color: Colors.inkSecondary }}>Your nutritionist</Text>
          </View>
          <Pressable
            onPress={onNewVisit}
            disabled={startingVisit}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Start a new visit"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: startingVisit ? 0.5 : 1,
            }}
          >
            <Ionicons name="create-outline" size={22} color={Colors.inkSecondary} />
          </Pressable>
        </View>
      </FadeIn>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={80}
      >
        <FlatList
          ref={listRef}
          data={data}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <ChatBubble role={item.role} content={item.content} />}
          contentContainerStyle={{ paddingVertical: 12 }}
          ListFooterComponent={sending ? <TypingIndicator /> : null}
          showsVerticalScrollIndicator={false}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ paddingVertical: 8 }}
        >
          {QUICK_ACTIONS.map((qa) => (
            <Pressable
              key={qa.label}
              onPress={() => {
                void Haptics.selectionAsync();
                setInput(qa.text);
              }}
              accessibilityRole="button"
              accessibilityLabel={qa.label}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: Colors.surface,
                borderWidth: 1,
                borderColor: Colors.line,
                marginRight: 8,
              }}
            >
              <Text style={{ color: Colors.inkSecondary, fontSize: 13, fontWeight: '600' }}>
                {qa.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View
          style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingVertical: 12 }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: Colors.surface,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: Colors.line,
              paddingHorizontal: 16,
              paddingVertical: 8,
              maxHeight: 120,
            }}
          >
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Type a message…"
              placeholderTextColor={Colors.inkTertiary}
              multiline
              style={{ fontSize: 16, color: Colors.ink, minHeight: 28 }}
            />
          </View>
          <Pressable
            onPress={onSend}
            disabled={!input.trim() || sending}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: input.trim() ? Colors.primary : Colors.inkTertiary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '700' }}>↑</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
