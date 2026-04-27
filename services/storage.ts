import AsyncStorage from '@react-native-async-storage/async-storage';

const EATEN_PREFIX = 'ghazeeny:eaten:';

function eatenKey(date: string, mealTime: string) {
  return `${EATEN_PREFIX}${date}:${mealTime}`;
}

export async function getEaten(date: string, mealTime: string): Promise<boolean> {
  const v = await AsyncStorage.getItem(eatenKey(date, mealTime));
  return v === '1';
}

export async function setEaten(date: string, mealTime: string, value: boolean) {
  await AsyncStorage.setItem(eatenKey(date, mealTime), value ? '1' : '0');
}

export async function getTodayEaten(date: string): Promise<Record<string, boolean>> {
  const result: Record<string, boolean> = {};
  for (const mt of ['breakfast', 'lunch', 'dinner', 'snack']) {
    result[mt] = await getEaten(date, mt);
  }
  return result;
}
