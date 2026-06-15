# Ghazeeny — Screen Wireframes
# Palette: Nile Green (#1B5E3B) + Egyptian Gold (#C8971A)

---

## 1. Login Screen
```
┌─────────────────────────────────┐
│                                 │
│         ┌──────────┐            │
│         │  leaf    │  ← green  │
│         │  icon    │   square  │
│         └──────────┘            │
│              غذّيني              │
│        Egyptian nutritionist    │
│                                 │
│  ┌─────────────────────────┐   │
│  │    Welcome back         │   │
│  │    Sign in to continue  │   │
│  │                         │   │
│  │  [Email              ] │   │
│  │  [Password           ] │   │
│  │                         │   │
│  │  [    Sign in        ] │   │  <- green CTA button
│  │                         │   │
│  │    Forgot password?     │   │
│  └─────────────────────────┘   │
│                                 │
│   New here? Create an account   │
└─────────────────────────────────┘
```

---

## 2. Register Screen
```
┌─────────────────────────────────┐
│         ┌──────────┐            │
│         │  leaf    │            │
│         └──────────┘            │
│              غذّيني              │
│   Start your nutrition journey  │
│                                 │
│  ┌─────────────────────────┐   │
│  │    Create account       │   │
│  │  Free forever – upgrade anytime │
│  │                         │   │
│  │  [Email              ] │   │
│  │  [Password           ] │   │
│  │  [Confirm password   ] │   │
│  │                         │   │
│  │  [  Create account   ] │   │
│  │  By creating... Terms  │   │
│  └─────────────────────────┘   │
│  Already have an account? Sign in │
└─────────────────────────────────┘
```

---

## 3a. Onboarding — Step 0 (Welcome)
```
┌─────────────────────────────────┐
│ [░░░░░░░░░░]  progress bar 0/9  │
│                                 │
│         ┌──────────┐            │
│         │  leaf    │  (88px)    │
│         └──────────┘            │
│                                 │
│              غذّيني              │
│         Meet Ghazeeny           │
│   Your personal Egyptian        │
│         nutritionist            │
│                                 │
│         [     Next     ]        │
└─────────────────────────────────┘
```

## 3b. Onboarding — Step 4 (Goal)
```
┌─────────────────────────────────┐
│ [████████░░]  4/9               │
│  What's your goal?              │
│                                 │
│  ┌──────────────────────────┐  │
│  │ [trend-down] Lose Weight │  │  <- selected: green border
│  │              خسارة وزن  │  │
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ [barbell]  Gain Muscle   │  │
│  │             زيادة عضل    │  │
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ [heart]  Stay Healthy    │  │
│  │           صحة عامة       │  │
│  └──────────────────────────┘  │
│  [Back]       [  Next  ]        │
└─────────────────────────────────┘
```

## 3c. Onboarding — Step 8 (Summary)
```
┌─────────────────────────────────┐
│ [██████████]  9/9               │
│                                 │
│         ┌──────────┐            │
│         │ checkmark│  <- green  │
│         └──────────┘            │
│                                 │
│     You're all set, Ibrahim!    │
│                                 │
│  ┌──────────────────────────┐  │
│  │      2,200 kcal/day      │  │  <- dark green card
│  │   your personalised goal │  │     white text
│  └──────────────────────────┘  │
│                                 │
│  Goal:       Lose weight        │
│  Activity:   Moderately active  │
│  Age:        28                 │
│                                 │
│      [  Let's get started  ]    │
└─────────────────────────────────┘
```

---

## 4. Home Tab
```
┌─────────────────────────────────┐
│  Good morning, Ibrahim  [sun]   │
│  كل يوم خطوة للأمام             │
│                                 │
│       ╭─────────────╮           │
│       │  1,450      │           │
│       │ ─────────── │           │  <- CalorieRing
│       │  / 2,000    │           │
│       │   kcal      │           │
│       ╰─────────────╯           │
│                                 │
│  [P 45/120g][C 180/250g][F 30/65g]  <- MacroBars
│                                 │
│  Today's Plan                   │
│  ┌──────────────────────────┐  │
│  │ [ ] Breakfast  طعمية     │  │  <- MealCard
│  │     380 kcal  P12 C40 F18│  │
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ [x] Lunch      كشري      │  │  <- eaten: green check
│  │     520 kcal             │  │
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ [ ] Dinner     ملوخية    │  │
│  │     450 kcal             │  │
│  └──────────────────────────┘  │
│                                 │
│ [home][calendar][chart][chat][person]  <- tab bar
└─────────────────────────────────┘
```

---

## 5. Plan Tab
```
┌─────────────────────────────────┐
│ Your Week          [+ New Plan] │
│                                 │
│ [Sun][Mon*][Tue][Wed][Thu][Fri][Sat]  <- day selector, * = active
│                                 │
│  ┌──────────────────────────┐  │
│  │ Breakfast                │  │
│  │ طعمية بالبيض              │  │
│  │ 380 kcal · P12 C40 F18   │  │
│  │                 [Swap]   │  │
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ Lunch   كشري              │  │
│  │ 520 kcal                 │  │
│  │                 [Swap]   │  │
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ Dinner  ملوخية            │  │
│  │ 450 kcal                 │  │
│  │                 [Swap]   │  │
│  └──────────────────────────┘  │
│                                 │
│  > Previous Plans (3)          │
└─────────────────────────────────┘
```

## 5b. Plan Tab — Paywall gate (free limit reached)
```
┌─────────────────────────────────┐
│ Your Week          [+ New Plan] │
│  (tap New Plan → paywall sheet) │
│                                 │
│  ┌──────────────────────────┐  │
│  │ You've used 4/4 free     │  │
│  │ plan generations.        │  │
│  │                          │  │
│  │ Upgrade to Pro for       │  │
│  │ unlimited plans.         │  │
│  │                          │  │
│  │ [  Upgrade to Pro  ]     │  │
│  └──────────────────────────┘  │
└─────────────────────────────────┘
```

---

## 6. Progress Tab
```
┌─────────────────────────────────┐
│ Progress                        │
│                                 │
│  ┌──────────────────────────┐  │
│  │ Log this week            │  │
│  │ [   Start Check-in   ]   │  │
│  └──────────────────────────┘  │
│                                 │
│  [Weight]  [Waist]  <- toggle  │
│                                 │
│  ┌──────────────────────────┐  │
│  │  Weight over time        │  │
│  │  ▲                       │  │
│  │  █  ▄  ▃  ▂  ▁           │  │
│  │  W1 W2 W3 W4 W5          │  │
│  └──────────────────────────┘  │
│                                 │
│  ┌──────────┐  ┌──────────┐   │
│  │ Lost     │  │ BMI      │   │
│  │ ↓ 2.3kg  │  │ 24.1     │   │
│  └──────────┘  └──────────┘   │
│  ┌──────────┐  ┌──────────┐   │
│  │ To goal  │  │ Active   │   │
│  │ 5.0 kg   │  │ Week 6   │   │
│  └──────────┘  └──────────┘   │
└─────────────────────────────────┘
```

---

## 7. Chat Tab
```
┌─────────────────────────────────┐
│ [leaf] Ghazeeny  [●online]      │
│        Your nutritionist        │
├─────────────────────────────────┤
│                                 │
│  ╭──────────────────────────╮  │
│  │ أهلاً يا إبراهيم!         │  │  <- assistant bubble (RTL)
│  │ أنا غذّيني، طبيبك التغذوي │  │
│  │ الشخصي. تقدر تسألني...    │  │
│  ╰──────────────────────────╯  │
│                                 │
│                ╭────────────╮  │
│                │ User msg   │  │  <- user bubble
│                ╰────────────╯  │
│                                 │
│  [Log a meal][How am I doing?] │
│  [Swap a meal][I need motivation]│
├─────────────────────────────────┤
│  [Type a message…       ]  [↑] │
└─────────────────────────────────┘
```

---

## 8. Profile Tab
```
┌─────────────────────────────────┐
│ Me                  [Free >]    │  <- tier badge: green pill
│                      taps to   │     (gold if Pro)
│                      paywall   │
│                                 │
│  ┌──────────────────────────┐  │
│  │ My Info                  │  │
│  │ Name         Ibrahim     │  │
│  │ Age          28          │  │
│  │ Height       175 cm      │  │
│  │ Goal         Lose weight │  │
│  │ Activity     Moderate    │  │
│  └──────────────────────────┘  │
│                                 │
│  ┌──────────────────────────┐  │
│  │ Health Conditions        │  │
│  │ [Diabetes][High BP][Chol]│  │
│  └──────────────────────────┘  │
│                                 │
│  ┌──────────────────────────┐  │
│  │ [heart] Foods I love     │  │
│  │ [طعمية x] [فول x]        │  │
│  │ [___________] [Add]      │  │
│  │                          │  │
│  │ [x-circle] Foods I avoid │  │
│  │ [سكر x]                  │  │
│  │ [___________] [Add]      │  │
│  └──────────────────────────┘  │
│                                 │
│  My Stats  /  About & Legal     │
│                                 │
│              Logout             │
│          Delete account         │
└─────────────────────────────────┘
```

---

## 9. Paywall Modal (pageSheet from bottom)
```
┌─────────────────────────────────┐
│                              [x]│
│                                 │
│         ┌──────────┐            │
│         │   star   │  <- gold  │
│         └──────────┘            │
│                                 │
│         Ghazeeny Pro            │
│  غذّيني برو — خليك على المسار   │
│                                 │
│  Unlock: Unlimited meal plans   │  <- triggered feature
│                                 │
│  ✓ Unlimited meal plans        │
│  ✓ Unlimited AI chat           │
│  ✓ Unlimited meal swaps        │
│  ✓ Advanced analytics          │
│  ✓ Priority AI responses       │
│  ✓ Early access features       │
│                                 │
│  ┌──────────────────────────┐  │
│  │ Annual           SAVE 37%│  │  <- dark green (#1B5E3B)
│  │ 599 EGP/year ≈ 50 EGP/mo │  │
│  │ [  Start Annual Plan   ] │  │  <- white button
│  └──────────────────────────┘  │
│  ┌──────────────────────────┐  │
│  │ Monthly         79 EGP/mo│  │  <- outlined card
│  │ [  Start Monthly Plan  ] │  │
│  └──────────────────────────┘  │
│                                 │
│    Cancel anytime. No hidden    │
│    fees. Billed in EGP.         │
└─────────────────────────────────┘
```

---

## Freemium Model

| Feature              | Free        | Pro (79 EGP/mo or 599/yr) |
|----------------------|-------------|---------------------------|
| Meal plan gen/month  | 4           | Unlimited                 |
| AI chat msgs/day     | 20          | Unlimited                 |
| Meal swaps/month     | 10          | Unlimited                 |
| Food logging         | Unlimited   | Unlimited                 |
| Progress tracking    | Basic       | Advanced                  |
| AI response speed    | Standard    | Priority                  |

Annual plan: 599 EGP/year (37% savings vs monthly)

---

## Design Token Reference

| Token         | Hex       | Usage                       |
|---------------|-----------|-----------------------------|
| primary       | #1B5E3B   | CTA buttons, active states  |
| primaryDark   | #0D3D22   | Pressed/hover states        |
| primaryLight  | #E8F5EE   | Icon backgrounds, chips     |
| accent        | #C8971A   | Gold — Pro badge, savings   |
| accentLight   | #FDF4DC   | Pro annual card background  |
| background    | #F5F8F5   | App background              |
| surface       | #FFFFFF   | Cards                       |
| ink           | #111C14   | Primary text                |
| inkSecondary  | #4D6355   | Labels, secondary text      |
| inkTertiary   | #8FA396   | Placeholders, hints         |
| line          | #DDE8DF   | Borders, dividers           |
| danger        | #C0392B   | Error states, delete        |
