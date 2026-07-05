import { Text, View } from 'react-native';
import { Colors, Radius, Shadow } from '@/constants/colors';
import type { Day, MealTime } from '@/services/types';
import { MealCard } from './MealCard';

type Props = {
  day: Day;
  onSwap?: (mealTime: MealTime) => void;
  onPressMeal?: (mealTime: MealTime) => void;
  eaten?: Partial<Record<MealTime, boolean>>;
  onToggleEaten?: (mealTime: MealTime) => void;
};

const ORDER: MealTime[] = ['breakfast', 'lunch', 'dinner', 'snack'];

function MacroPill({ label, value, bg, fg }: { label: string; value: number; bg: string; fg: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{label} {Math.round(value)}g</Text>
    </View>
  );
}

export function MealPlanDay({ day, onSwap, onPressMeal, eaten, onToggleEaten }: Props) {
  const meals = ORDER.map((mt) => day.meals[mt]).filter(Boolean);
  const totalProtein = meals.reduce((s, m) => s + (m?.protein ?? 0), 0);
  const totalCarbs = meals.reduce((s, m) => s + (m?.carbs ?? 0), 0);
  const totalFat = meals.reduce((s, m) => s + (m?.fat ?? 0), 0);
  const totalCalories = day.total_calories ?? meals.reduce((s, m) => s + (m?.calories ?? 0), 0);

  return (
    <View>
      {ORDER.map((mt) => {
        const meal = day.meals[mt];
        if (!meal) return null;
        return (
          <MealCard
            key={mt}
            meal={meal}
            mealTime={mt}
            eaten={eaten?.[mt]}
            onToggleEaten={onToggleEaten ? () => onToggleEaten(mt) : undefined}
            onSwap={onSwap ? () => onSwap(mt) : undefined}
            onPress={onPressMeal ? () => onPressMeal(mt) : undefined}
          />
        );
      })}

      <View
        style={{
          backgroundColor: Colors.surface,
          borderRadius: Radius.lg,
          padding: 16,
          marginTop: 4,
          marginBottom: 12,
          ...Shadow.sm,
          borderLeftWidth: 3,
          borderLeftColor: Colors.primary,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.inkSecondary }}>Day Total</Text>
          <View style={{ backgroundColor: Colors.primaryLight, borderRadius: Radius.sm, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Text style={{ color: Colors.primaryDark, fontSize: 14, fontWeight: '700' }}>{totalCalories} kcal</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <MacroPill label="P" value={totalProtein} bg="#DBEAFE" fg="#1D4ED8" />
          <MacroPill label="C" value={totalCarbs} bg="#FEF3C7" fg="#B45309" />
          <MacroPill label="F" value={totalFat} bg="#F3E8FF" fg="#7E22CE" />
        </View>
      </View>
    </View>
  );
}
