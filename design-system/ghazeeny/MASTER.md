# Ghazeeny — Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/ghazeeny/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** Ghazeeny (غذّيني) — Egyptian personal nutritionist mobile app
**Generated:** 2026-04-27 (overridden from auto-generated luxury template)
**Category:** Health & Wellness Mobile App (Premium International Feel)
**Reference Apps:** Noom, Headspace, Cal AI, Lifesum
**Stack:** React Native + Expo + NativeWind

---

## Design Soul

**English UI, Arabic chat content.** The interface should feel like a premium global health app — clean, calm, modern, confidence-inspiring. The Egyptian soul lives in the *content* (meal names, AI voice, food culture), never in the chrome (buttons, navigation, labels).

- Minimal, trustworthy, calm
- Generous whitespace, soft shadows, rounded corners
- Single primary action per screen
- NOT luxury, NOT gold, NOT brutalist, NOT glassmorphism
- NOT visually loud — health apps need calm

---

## Color Palette

| Role | Hex | Usage |
|------|-----|-------|
| **Primary** | `#00C896` | CTAs, active tab, calorie ring, brand mark |
| **Primary Dark** | `#00A57B` | Pressed state, hover-equivalent |
| **Primary Light** | `#E6FAF5` | AI chat bubble background, success tints |
| **Background** | `#F8FAFB` | App canvas |
| **Surface** | `#FFFFFF` | Cards, sheets, modals |
| **Text Primary** | `#0F172A` | Headings, body |
| **Text Secondary** | `#475569` | Subtext, captions, helper text |
| **Text Tertiary** | `#94A3B8` | Disabled, placeholders |
| **Border** | `#E2E8F0` | Card borders, dividers, input borders |
| **Success** | `#00C896` | Same as primary |
| **Warning** | `#F59E0B` | Streak fire, warning toasts |
| **Danger** | `#EF4444` | Errors, destructive actions |
| **Info** | `#3B82F6` | Informational banners |
| **Macro Protein** | `#3B82F6` | Protein bar/pill |
| **Macro Carbs** | `#F59E0B` | Carbs bar/pill |
| **Macro Fat** | `#A855F7` | Fat bar/pill |

**Contrast guarantees:** Text Primary on Background = 16.5:1. Text Secondary on Background = 7.6:1. Primary on white = 3.4:1 (use only for large text/icons or as fill behind white text).

---

## Typography

**Strategy:** System font for English UI (San Francisco on iOS, Roboto on Android). **Cairo** (Google Font, Arabic-optimized) ONLY for Arabic text rendered in chat bubbles, meal names, and AI responses.

| Token | Font | Size | Weight | Line Height | Letter Spacing |
|-------|------|------|--------|-------------|----------------|
| `display` | System | 32 | 700 | 38 | -0.5 |
| `h1` | System | 28 | 700 | 34 | -0.3 |
| `h2` | System | 22 | 600 | 28 | -0.2 |
| `h3` | System | 18 | 600 | 24 | 0 |
| `body` | System | 16 | 400 | 24 | 0 |
| `body-strong` | System | 16 | 600 | 24 | 0 |
| `small` | System | 14 | 400 | 20 | 0 |
| `caption` | System | 12 | 500 | 16 | 0.2 |
| `arabic-meal` | Cairo 600 | 18 | 600 | 28 | 0 |
| `arabic-chat` | Cairo 400 | 16 | 400 | 26 | 0 |
| `arabic-large` | Cairo 700 | 22 | 700 | 32 | 0 |

**Font loading:** `@expo-google-fonts/cairo` — Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold.

**Direction handling:** Detect Arabic via Unicode range `[؀-ۿ]`. Render the matched run with `writingDirection: 'rtl'` and `textAlign: 'right'` inside chat bubbles. The rest of the UI stays LTR.

---

## Spacing Scale (4-pt grid)

| Token | Value | Usage |
|-------|-------|-------|
| `xs` | 4 | Icon-to-label gap |
| `sm` | 8 | Inline element gap |
| `md` | 12 | Compact card padding |
| `base` | 16 | Standard padding, list-item gap |
| `lg` | 20 | Card padding |
| `xl` | 24 | Section gap |
| `2xl` | 32 | Screen-edge to first card on hero |
| `3xl` | 48 | Onboarding step vertical breathing room |
| `screen-x` | 20 | Horizontal screen padding |

---

## Radius

| Token | Value | Usage |
|-------|-------|-------|
| `sm` | 8 | Pills, chips, small buttons |
| `md` | 12 | Inputs, secondary buttons |
| `lg` | 16 | Cards, sheets |
| `xl` | 24 | Hero cards, bottom sheets top edge |
| `full` | 9999 | Avatar, FAB, calorie ring stroke caps |

---

## Shadows (RN-compatible)

| Token | Value (iOS) | Elevation (Android) |
|-------|-------------|---------------------|
| `sm` | `shadowColor:#0F172A, shadowOpacity:0.04, shadowRadius:6, shadowOffset:{0,2}` | 1 |
| `md` | `shadowColor:#0F172A, shadowOpacity:0.06, shadowRadius:12, shadowOffset:{0,4}` | 2 |
| `lg` | `shadowColor:#0F172A, shadowOpacity:0.08, shadowRadius:20, shadowOffset:{0,8}` | 4 |
| `xl` | `shadowColor:#0F172A, shadowOpacity:0.12, shadowRadius:32, shadowOffset:{0,12}` | 8 |

Cards use `md`. Floating CTAs/sheets use `lg`. Modals use `xl`.

---

## Component Specs (React Native + NativeWind)

### Primary Button
```tsx
className="bg-primary h-14 rounded-2xl items-center justify-center px-6 active:bg-primary-dark"
text: "text-white font-semibold text-base"
disabled: "bg-text-tertiary"
loading: spinner color="#FFFFFF"
```

### Secondary Button
```tsx
className="bg-white border border-border h-14 rounded-2xl items-center justify-center px-6"
text: "text-text-primary font-semibold text-base"
```

### Card
```tsx
className="bg-white rounded-2xl p-5 mb-4"
shadow: shadow-md tokens above
```

### Chip (selected/unselected)
```tsx
unselected: "bg-white border border-border rounded-full px-4 py-2"
selected:   "bg-primary-light border border-primary rounded-full px-4 py-2"
text-unselected: "text-text-secondary text-sm"
text-selected:   "text-primary-dark text-sm font-semibold"
```

### Input
```tsx
className="bg-white border border-border rounded-xl h-12 px-4 text-base text-text-primary"
focused: "border-primary"
error:   "border-danger"
```

### Bottom Tab Bar
```tsx
height: 84 (with safe area), 64 base
background: white
top-border: 1px solid border
active-color: primary (#00C896)
inactive-color: text-tertiary (#94A3B8)
icons: Heroicons outline (inactive) / solid (active) — 24px
labels: caption token
```

### Calorie Ring
```tsx
size: 220
strokeWidth: 16
trackColor: #E6FAF5
progressColor: #00C896
strokeLinecap: round
center: { large number = consumed kcal, label = "of TARGET kcal" }
animation: ease-out 600ms on update
```

### Chat Bubble
```tsx
ai (left):  "bg-primary-light max-w-[78%] self-start rounded-2xl rounded-bl-sm px-4 py-3"
user (right): "bg-white border border-border max-w-[78%] self-end rounded-2xl rounded-br-sm px-4 py-3"
arabic-text: font Cairo, writingDirection rtl, textAlign right
en-text: system font, default LTR
```

### Macro Pill
```tsx
className="flex-row items-center gap-1 px-2 py-1 rounded-full"
protein: bg-blue-50 text-blue-600 ; "P 18g"
carbs:   bg-amber-50 text-amber-700 ; "C 45g"
fat:     bg-purple-50 text-purple-600 ; "F 10g"
```

---

## Iconography

- **Library:** `react-native-heroicons` (outline for inactive, solid for active states).
- The product spec calls for emoji in tab labels and contextual banners. This is an explicit product decision — use them as **content** in tab labels and contextual banners, but NEVER as functional icons inside cards/buttons (use Heroicons there).
- Icons inside cards/buttons: 20–24px, stroke 1.5, color matches text token.

---

## Motion

- **Duration:** 150ms (micro), 250ms (standard), 400ms (sheets/modals)
- **Easing:** `Easing.out(Easing.cubic)` for entrances, `Easing.inOut(Easing.cubic)` for transitions
- **Calorie ring update:** 600ms ease-out on value change
- **Streak flame:** subtle pulse 1.6s loop
- **Chat typing indicator:** 3 dots, 1.2s loop, ease-in-out
- **Respect** `AccessibilityInfo.isReduceMotionEnabled()` — replace transitions with instant changes when true.

---

## Layout Rules

- Screen horizontal padding: 20
- Card vertical gap: 16
- Section header gap (above): 24
- Safe-area: always wrap screens with `SafeAreaView` from `react-native-safe-area-context`
- Bottom tab takes 84pt — content scroll views need bottom padding 24 to clear it
- Onboarding cards center vertically; primary CTA pinned to bottom 32pt above safe area

---

## Accessibility Floor

- Touch targets: minimum 44×44pt (48 preferred)
- Body text minimum 16pt (Arabic minimum 16pt Cairo 400)
- All interactive elements: `accessibilityRole` + `accessibilityLabel`
- `accessibilityState={{ selected }}` on chips/tabs
- Form inputs paired with visible labels (no placeholder-only labels)
- Color is never the only signal (use icon + text + color together)

---

## Egyptian Soul Through Content (NOT Through Chrome)

The interface chrome stays internationally minimal. The Egyptian-ness comes from:

1. **Meal names** rendered in Cairo Arabic (فول، كشري، طعمية)
2. **AI voice** — warm Egyptian-Arabic colloquial dialect
3. **Motivational micro-copy** — bilingual mix in subtle places ("يلا نبدأ يوم صح" + "Keep going!")
4. **Food cards** — Arabic name large, English transliteration small/gray
5. **Never** depict camels/pyramids/pharaonic motifs — that would feel touristy, not native

---

## Anti-Patterns (Do NOT Use)

- Gold or luxury palettes — wrong category
- Glassmorphism / heavy backdrop-blur — clutters health data
- Arabic text in navigation, buttons, or system labels
- English transliterations of Arabic dish names as the primary label (Arabic stays primary)
- Imported-food imagery (avocado, quinoa, salmon, granola) — culturally tone-deaf
- Overly playful illustrations — this is a tool, not a game
- Multiple primary CTAs per screen
- Layout-shifting press states (use opacity/color, not scale-shift)
- Pure-white backgrounds for the canvas (use #F8FAFB so cards lift visually)

---

## Pre-Delivery Checklist

- [ ] Primary color `#00C896`, never gold/luxury
- [ ] Background `#F8FAFB`, cards `#FFFFFF` with shadow-md
- [ ] All Arabic text uses Cairo font with proper weight
- [ ] Arabic detected runs render RTL inside chat
- [ ] All UI strings (buttons/labels/nav) in English
- [ ] Touch targets ≥ 44pt
- [ ] Safe-area respected top + bottom on every screen
- [ ] Loading states for every async action (skeleton or spinner)
- [ ] Empty states for every list/chart
- [ ] Error states surfaced with `danger` color + retry affordance
- [ ] `prefers-reduced-motion` honored
- [ ] Tested at iPhone SE (375×667), iPhone 15 (393×852), iPhone 15 Pro Max (430×932)
