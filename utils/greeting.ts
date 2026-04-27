export function timeBasedGreeting(now = new Date()): { en: string; ar: string; emoji: string } {
  const h = now.getHours();
  if (h < 12) return { en: 'Good morning', ar: 'صباح الخير', emoji: 'sun' };
  if (h < 17) return { en: 'Good afternoon', ar: 'مساء النور', emoji: 'cloud' };
  if (h < 21) return { en: 'Good evening', ar: 'مساء الخير', emoji: 'moon' };
  return { en: 'Good night', ar: 'تصبح على خير', emoji: 'moon' };
}

const MOTIVATIONAL: { en: string; ar: string }[] = [
  { en: 'Keep it up!', ar: 'يلا نبدأ يوم صح' },
  { en: "You're doing great", ar: 'النهارده أحسن من إمبارح' },
  { en: 'Small wins, big change', ar: 'خطوة خطوة بنوصل' },
  { en: 'Trust the process', ar: 'متستعجلش، الصبر مفتاح الفرج' },
  { en: 'Strong choices today', ar: 'النهارده يوم جامد، يلا' },
];

export function rotatingMotivation(seed = new Date().getDate()): { en: string; ar: string } {
  return MOTIVATIONAL[seed % MOTIVATIONAL.length];
}
