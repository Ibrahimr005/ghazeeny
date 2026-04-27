import { Text, View } from 'react-native';
import { Colors, Radius } from '@/constants/colors';
import { containsArabic } from '@/utils/arabic';

type Props = {
  role: 'user' | 'assistant';
  content: string;
};

export function ChatBubble({ role, content }: Props) {
  const isUser = role === 'user';
  const isArabic = containsArabic(content);
  return (
    <View
      style={{
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        backgroundColor: isUser ? Colors.surface : Colors.primaryLight,
        borderColor: isUser ? Colors.line : 'transparent',
        borderWidth: isUser ? 1 : 0,
        maxWidth: '78%',
        borderRadius: Radius.lg,
        borderBottomLeftRadius: isUser ? Radius.lg : 4,
        borderBottomRightRadius: isUser ? 4 : Radius.lg,
        paddingHorizontal: 14,
        paddingVertical: 10,
        marginBottom: 8,
      }}
      accessibilityLabel={`${isUser ? 'Your' : 'Ghazeeny'} message`}
    >
      <Text
        style={{
          color: Colors.ink,
          fontSize: 15,
          lineHeight: 22,
          fontFamily: isArabic ? 'Cairo_400Regular' : undefined,
          writingDirection: isArabic ? 'rtl' : 'ltr',
          textAlign: isArabic ? 'right' : 'left',
        }}
      >
        {content}
      </Text>
    </View>
  );
}
