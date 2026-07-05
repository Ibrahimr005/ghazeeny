import { Pressable, Text, View } from 'react-native';
import { Colors, Radius, Shadow } from '@/constants/colors';
import type { Meal, MealTime } from '@/services/types';

type Props = {
  meal: Meal;
  mealTime: MealTime;
  eaten?: boolean;
  onToggleEaten?: () => void;
  onSwap?: () => void;
  onPress?: () => void;
};

const MEAL_TIME_LABEL: Record<MealTime, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

export function MealCard({ meal, mealTime, eaten, onToggleEaten, onSwap, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${MEAL_TIME_LABEL[mealTime]}: ${meal.name_en}, ${meal.calories} calories`}
      style={({ pressed }) => ({
        backgroundColor: Colors.surface,
        borderRadius: Radius.lg,
        padding: 16,
        marginBottom: 12,
        opacity: pressed && onPress ? 0.95 : 1,
        ...Shadow.md,
      })}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <Text
          style={{
            color: Colors.inkSecondary,
            fontSize: 12,
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}
        >
          {MEAL_TIME_LABEL[mealTime]}
        </Text>
        <View
          style={{
            backgroundColor: Colors.primaryLight,
            borderRadius: 8,
            paddingHorizontal: 8,
            paddingVertical: 4,
          }}
        >
          <Text style={{ color: Colors.primaryDark, fontSize: 12, fontWeight: '600' }}>
            {meal.calories} kcal
          </Text>
        </View>
      </View>
      <Text
        style={{
          fontFamily: 'Cairo_600SemiBold',
          fontSize: 18,
          color: Colors.ink,
          textAlign: 'right',
          writingDirection: 'rtl',
        }}
      >
        {meal.name_ar}
      </Text>
      <Text style={{ fontSize: 13, color: Colors.inkTertiary, marginTop: 2 }}>
        {meal.name_en}
      </Text>
      {meal.portion ? (
        <Text style={{ fontSize: 12, color: Colors.inkSecondary, marginTop: 4, fontWeight: '500' }}>
          🥄 {meal.portion}
        </Text>
      ) : null}
      {meal.notes ? (
        <Text
          style={{
            fontFamily: 'Cairo_400Regular',
            fontSize: 13,
            color: Colors.inkSecondary,
            marginTop: 8,
            textAlign: 'right',
            writingDirection: 'rtl',
          }}
        >
          {meal.notes}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <View style={{ backgroundColor: '#DBEAFE', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
          <Text style={{ color: '#1D4ED8', fontSize: 11, fontWeight: '600' }}>P {meal.protein}g</Text>
        </View>
        <View style={{ backgroundColor: '#FEF3C7', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
          <Text style={{ color: '#B45309', fontSize: 11, fontWeight: '600' }}>C {meal.carbs}g</Text>
        </View>
        <View style={{ backgroundColor: '#F3E8FF', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
          <Text style={{ color: '#7E22CE', fontSize: 11, fontWeight: '600' }}>F {meal.fat}g</Text>
        </View>
      </View>
      {(onToggleEaten || onSwap) && (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {onToggleEaten && (
            <Pressable
              onPress={onToggleEaten}
              accessibilityRole="button"
              accessibilityState={{ selected: !!eaten }}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor: eaten ? Colors.primary : Colors.background,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  color: eaten ? '#FFFFFF' : Colors.inkSecondary,
                  fontWeight: '600',
                  fontSize: 13,
                }}
              >
                {eaten ? '✓ Eaten' : 'Mark eaten'}
              </Text>
            </Pressable>
          )}
          {onSwap && (
            <Pressable
              onPress={onSwap}
              accessibilityRole="button"
              accessibilityLabel="Swap meal"
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor: Colors.background,
                borderWidth: 1,
                borderColor: Colors.line,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: Colors.inkSecondary, fontWeight: '600', fontSize: 13 }}>
                🔄 Swap
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </Pressable>
  );
}
