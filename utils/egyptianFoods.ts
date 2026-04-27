export type EgyptianFood = {
  name_ar: string;
  name_en: string;
  unit: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
};

export const EGYPTIAN_FOODS: EgyptianFood[] = [
  { name_ar: 'فول مدمس', name_en: 'Foul Medammes', unit: '100g', calories: 150, protein: 9, carbs: 20, fat: 4 },
  { name_ar: 'طعمية (فلافل)', name_en: 'Falafel', unit: 'piece', calories: 55, protein: 2, carbs: 6, fat: 3 },
  { name_ar: 'كشري', name_en: 'Koshari', unit: 'bowl', calories: 400, protein: 14, carbs: 70, fat: 8 },
  { name_ar: 'خبزة بلدي', name_en: 'Baladi Bread', unit: 'piece', calories: 130, protein: 4, carbs: 27, fat: 1 },
  { name_ar: 'أرز أبيض', name_en: 'White Rice', unit: '100g', calories: 130, protein: 3, carbs: 28, fat: 0 },
  { name_ar: 'فراخة كاملة مشوية', name_en: 'Whole Grilled Chicken', unit: 'whole', calories: 700, protein: 90, carbs: 0, fat: 35 },
  { name_ar: 'نص فراخة', name_en: 'Half Chicken', unit: 'half', calories: 350, protein: 45, carbs: 0, fat: 17 },
  { name_ar: 'ربع فراخة', name_en: 'Quarter Chicken', unit: 'quarter', calories: 175, protein: 22, carbs: 0, fat: 9 },
  { name_ar: 'بيضة مسلوقة', name_en: 'Boiled Egg', unit: 'piece', calories: 80, protein: 6, carbs: 0, fat: 5 },
  { name_ar: 'جبنة بيضا', name_en: 'White Cheese', unit: 'piece', calories: 70, protein: 4, carbs: 1, fat: 5 },
  { name_ar: 'زبادي', name_en: 'Yogurt', unit: 'cup', calories: 100, protein: 6, carbs: 12, fat: 3 },
  { name_ar: 'لبن', name_en: 'Milk', unit: 'cup', calories: 150, protein: 8, carbs: 12, fat: 8 },
  { name_ar: 'ملوخية', name_en: 'Mulukhiyah', unit: 'cup', calories: 60, protein: 3, carbs: 8, fat: 2 },
  { name_ar: 'شوربة عدس', name_en: 'Lentil Soup', unit: 'bowl', calories: 180, protein: 12, carbs: 30, fat: 1 },
  { name_ar: 'سلطة خضرا', name_en: 'Green Salad', unit: 'bowl', calories: 50, protein: 2, carbs: 8, fat: 1 },
  { name_ar: 'موزة', name_en: 'Banana', unit: 'piece', calories: 90, protein: 1, carbs: 23, fat: 0 },
  { name_ar: 'تفاحة', name_en: 'Apple', unit: 'piece', calories: 80, protein: 0, carbs: 21, fat: 0 },
  { name_ar: 'برتقالة', name_en: 'Orange', unit: 'piece', calories: 60, protein: 1, carbs: 15, fat: 0 },
  { name_ar: 'مكسرات مشكلة', name_en: 'Mixed Nuts', unit: '30g', calories: 170, protein: 6, carbs: 6, fat: 14 },
];

export function buildFoodPromptList(): string {
  return EGYPTIAN_FOODS
    .map((f) => `${f.name_ar} (${f.name_en}): ${f.calories} cal/${f.unit}`)
    .join('\n');
}
