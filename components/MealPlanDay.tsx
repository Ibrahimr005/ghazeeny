import { View } from 'react-native';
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

export function MealPlanDay({ day, onSwap, onPressMeal, eaten, onToggleEaten }: Props) {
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
    </View>
  );
}
