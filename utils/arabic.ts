const ARABIC_RANGE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

export function containsArabic(text: string): boolean {
  return ARABIC_RANGE.test(text);
}

export function detectDirection(text: string): 'rtl' | 'ltr' {
  return containsArabic(text) ? 'rtl' : 'ltr';
}

export function dominantLanguage(text: string): 'ar' | 'en' {
  let ar = 0;
  let en = 0;
  for (const ch of text) {
    if (ARABIC_RANGE.test(ch)) ar++;
    else if (/[a-zA-Z]/.test(ch)) en++;
  }
  return ar >= en ? 'ar' : 'en';
}
