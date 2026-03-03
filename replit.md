# جمعية إيلا | Ella Jam3eya

## Overview
A smart Arabic RTL mobile application for managing monthly savings groups (Jam3eya). Used by friends, families, and small groups to organize payments, track monthly contributions, and manage payout rotation transparently.

## Current State
- **Status**: MVP Complete with Modern Design
- **Last Updated**: March 2026
- **Authentication**: Admin login with username/password (ELLA / Ella12@#)

## Tech Stack
- **Frontend**: React Native with Expo
- **Backend**: Express.js (serving static files)
- **Database**: Supabase (PostgreSQL) for cloud persistence
- **UI**: Custom components with Arabic RTL support, animated transitions
- **Fonts**: Tajawal (Google Fonts)
- **Animations**: react-native-reanimated (FadeInDown, FadeInUp, FadeInRight/Left, withSpring)
- **Gradients**: expo-linear-gradient for gradient backgrounds and buttons

## Supabase Database
- **URL**: https://pqibnnctnotkwkbyvyqp.supabase.co
- **Tables**: jam3eyas, members, payments, payouts
- **Schema**: See `supabase-schema.sql` for table definitions
- **Client**: `client/lib/supabase.ts`

## Key Features
1. **Authentication** - Admin login with fixed credentials
2. **Dashboard** - Overview stats cards (total amount, monthly payment, members count, current month date, recipient, unpaid count)
3. **Jam3eya Management** - Create/edit jam3eya with title, monthly amount, total months, start date
4. **Members Management** - Add/edit/delete members with name, phone, shares (0.5-3), per-share payout orders, and profile photo (base64 in Supabase)
5. **Fractional Shares** - Members can have 0.5 (نصف فرد) to 3 (ثلاثة أفراد) shares; monthly amount = base * shares
6. **Per-Share Payout Orders** - Members with multiple shares get separate payout month inputs for each share (e.g., 2 shares = 2 payout months)
7. **Half-Share Shared Payouts** - Two members with 0.5 shares can share the same payout month; displayed as "استلام مشترك" with both names in Schedule and Dashboard
7. **Payments Tracking** - Monthly payment status (paid/unpaid) with toggle for admin
8. **Payout Schedule** - Visual schedule with full dates (dd/MM/yyyy), per-share recipient tracking, and delivery button (admin marks "تم التسليم")
9. **Reports** - Monthly summaries with collection stats, dates displayed as dd/MM/yyyy
10. **Date Display** - All dates shown as dd/MM/yyyy calculated from jam3eya start date
11. **Members Summary** - Stats header showing member count, total shares, monthly installment, total months, and full jam3eya amount
12. **Total Jam3eya Amount** - Gold-highlighted display of the complete jam3eya amount (monthly collection × total months)
13. **Multi-Jam3eya for Members** - Members can participate in multiple jam3eyas; tappable cards in member dashboard to switch between them (via switchMemberJam3eya in AuthContext)
14. **Enhanced Animations** - FadeInDown/FadeInUp/springify animations across all screens (Dashboard, Schedule, Payments, Member Dashboard)

## Project Structure
```
client/
├── App.tsx                    # Main app with providers
├── components/                # Reusable UI components
│   ├── Button.tsx
│   ├── Card.tsx
│   ├── EmptyState.tsx
│   ├── HeaderTitle.tsx
│   ├── InputField.tsx
│   ├── LoadingSkeleton.tsx
│   ├── MemberCard.tsx
│   ├── PaymentCard.tsx
│   ├── ScheduleCell.tsx
│   ├── StatCard.tsx
│   ├── ThemedText.tsx
│   └── ThemedView.tsx
├── constants/
│   └── theme.ts               # Colors, spacing, typography (Arabic)
├── contexts/
│   ├── AuthContext.tsx        # Authentication state
│   └── Jam3eyaContext.tsx     # Jam3eya, members, payments data
├── hooks/
│   ├── useScreenOptions.ts
│   └── useTheme.ts
├── navigation/
│   ├── DashboardStackNavigator.tsx
│   ├── MainTabNavigator.tsx
│   ├── MembersStackNavigator.tsx
│   ├── PaymentsStackNavigator.tsx
│   ├── ProfileStackNavigator.tsx
│   ├── RootStackNavigator.tsx
│   └── ScheduleStackNavigator.tsx
└── screens/
    ├── DashboardScreen.tsx
    ├── Jam3eyaScreen.tsx
    ├── LoginScreen.tsx
    ├── MembersScreen.tsx
    ├── PaymentsScreen.tsx
    ├── ProfileScreen.tsx
    ├── ReportsScreen.tsx
    └── ScheduleScreen.tsx
```

## Login Credentials

### Admin Login
- **Username**: ELLA
- **Password**: Ella12@#

### Member Login
- Members login using their **phone number only**
- Phone must be registered in the members table by admin
- If phone not found: "رقم الجوال غير مسجل في جمعية إيلا، الرجاء التواصل مع المسؤول"

## User Roles

### Admin Role
- Full access to all features
- Can create/edit/delete jam3eyas
- Can add/edit/delete members
- Can confirm payments
- 5 tabs: الرئيسية، الأعضاء، المدفوعات، الجدول، الحساب

### Member Role
- View-only access
- Can see their payment history
- Can see their payout month
- Can see jam3eya overview
- Cannot edit any data
- 2 tabs: الرئيسية، الحساب

## Design Guidelines
- Primary Green: #22C55E (trust, money)
- Primary Blue: #3B82F6 (stability)
- Gold: #D4A017 (payout highlights)
- Warning: #F59E0B (current month)
- Error: #EF4444 (unpaid)
- Arabic RTL layout throughout
- Tajawal font family
- Light/Dark mode toggle in Profile screen
- Soft, eye-friendly light mode colors
- Profile picture upload (expo-image-picker)

## User Preferences
- Arabic language throughout
- SAR (Saudi Riyal) currency
- Modern fintech style with soft colors
- Mobile-first design

## Workflows
- **Start Frontend**: Runs Expo dev server on port 8081
- **Start Backend**: Runs Express server on port 5000
