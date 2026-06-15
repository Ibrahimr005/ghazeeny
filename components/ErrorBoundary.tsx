import { Component, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';

type Props = { children: ReactNode };
type State = { hasError: boolean };

// Catches render-time crashes anywhere below it and shows a recoverable screen
// instead of an unstyled red/white error view. Wraps the whole app at the root.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[ErrorBoundary]', error instanceof Error ? error.message : error);
  }

  reset = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: Colors.background,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 32,
        }}
      >
        <Text style={{ fontSize: 48, marginBottom: 16 }}>🌿</Text>
        <Text
          style={{
            fontSize: 20,
            fontWeight: '700',
            color: Colors.ink,
            marginBottom: 8,
            textAlign: 'center',
          }}
        >
          Something went wrong
        </Text>
        <Text
          style={{
            fontSize: 15,
            color: Colors.inkSecondary,
            textAlign: 'center',
            marginBottom: 24,
          }}
        >
          Sorry about that. Please try again.
        </Text>
        <Pressable
          onPress={this.reset}
          accessibilityRole="button"
          accessibilityLabel="Try again"
          style={{
            backgroundColor: Colors.primary,
            paddingHorizontal: 32,
            height: 52,
            borderRadius: 16,
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 16 }}>Try again</Text>
        </Pressable>
      </View>
    );
  }
}
