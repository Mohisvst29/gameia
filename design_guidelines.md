# جمعية إيلا | Ella Jam3eya - Design Guidelines

## Brand Identity

**Purpose**: A trust-based fintech tool for managing monthly savings groups (Jam3eya) among friends and families. Transparency and simplicity are core values.

**Aesthetic Direction**: **Financial Trust & Clarity** - Clean, professional fintech interface with Arabic-first design. Not playful or casual, but approachable and trustworthy. Think banking app meets community tool.

**Memorable Element**: The payout schedule visualization - a color-coded monthly calendar that instantly communicates who paid, who's receiving, and what's coming next. This is the app's signature feature.

## Navigation Architecture

**Root Navigation**: Sidebar navigation (desktop) + Bottom drawer (mobile)

**Screen List**:
- Dashboard (Home) - Overview of current Jam3eya status
- Jam3eya Management - Create/edit Jam3eya details
- Members - List and manage members (Admin only)
- Payments - Track monthly payments
- Payout Schedule - Visual rotation calendar
- Reports - Monthly summaries
- Profile/Settings - User info and preferences
- Login - Authentication screen

## Screen-by-Screen Specifications

### Login Screen
- Purpose: Authenticate admin or member
- Layout: Centered card on clean background
- Components: Logo, role selector (Admin/Member), phone number input, submit button
- No header, full-screen centered layout

### Dashboard (Home)
- Purpose: Quick overview of Jam3eya status
- Header: App logo "جمعية إيلا" (right-aligned for RTL), notification icon
- Layout: Grid of stat cards (2 cols desktop, 1 col mobile)
  - Total monthly amount
  - Monthly payment value
  - Number of members
  - Current month
  - Current month recipient (highlighted)
  - Unpaid members count (red alert if >0)
- Below cards: Mini payout schedule preview (3 months view)
- Scrollable content, no floating elements

### Jam3eya Management
- Purpose: Create or edit Jam3eya settings (Admin only)
- Header: Title, Save button (left for RTL)
- Layout: Scrollable form
  - Jam3eya title input
  - Monthly amount (SAR)
  - Number of months
  - Start date picker
  - Automatic payout order preview
- Submit/Cancel buttons below form
- Empty state (if no Jam3eya): Illustration + "إنشاء جمعية جديدة" button

### Members
- Purpose: Manage member list
- Header: Title, Add Member button (left)
- Layout: Searchable list/table
  - Member name, phone, payout order, status badge
  - Each row expandable to show payment history
- Empty state: "لا يوجد أعضاء" with illustration
- Admin: Edit/delete icons per row
- Member view: Read-only list

### Payments
- Purpose: Track and update monthly payments
- Header: Title, month filter dropdown
- Layout: List grouped by month
  - Member cards showing payment status (Paid ✓ green / Unpaid ✗ red)
  - Admin: Toggle payment status
  - Payment date shown if paid
- Empty state: "لا توجد مدفوعات بعد"

### Payout Schedule
- Purpose: Visual calendar of rotation
- Header: Title only
- Layout: Table/calendar view
  - Rows: Members
  - Columns: Months
  - Cell colors:
    - Green: Paid and received
    - Yellow: Current month (highlight)
    - Gray: Upcoming
    - Red: Unpaid past months
- Desktop: Full table
- Mobile: Horizontal scroll or vertical timeline

### Reports
- Purpose: View monthly summaries
- Header: Title, Export button (future)
- Layout: Monthly cards showing collected amount, paid members, unpaid members
- Simple list, scrollable

### Profile/Settings
- Purpose: User info and app preferences
- Header: Title
- Layout: Form fields (name, phone, role badge)
- Logout button at bottom (red)

## Color Palette

**Primary Colors**:
- Primary Green: `#10B981` (trust, money received)
- Primary Blue: `#3B82F6` (stability, information)

**Semantic Colors**:
- Success/Paid: `#10B981`
- Warning/Current: `#F59E0B`
- Error/Unpaid: `#EF4444`
- Info: `#3B82F6`

**Neutral Scale**:
- Background: `#F9FAFB`
- Surface: `#FFFFFF`
- Border: `#E5E7EB`
- Text Primary: `#111827`
- Text Secondary: `#6B7280`
- Text Muted: `#9CA3AF`

## Typography

**Font**: Use **Noto Sans Arabic** (Google Font) for full Arabic support with excellent readability.

**Type Scale**:
- Heading 1: 32px Bold (Dashboard title)
- Heading 2: 24px Bold (Section headers)
- Heading 3: 20px SemiBold (Card titles)
- Body: 16px Regular
- Small: 14px Regular (metadata, labels)
- Tiny: 12px Regular (timestamps, hints)

**RTL Considerations**:
- All text right-aligned by default
- Numeric values left-aligned for readability
- Icons positioned on the right of labels

## Visual Design

- Card-based layout with subtle shadows: `0 1px 3px rgba(0,0,0,0.1)`
- Rounded corners: 8px for cards, 6px for buttons
- Icons: Use Lucide icons or Heroicons (clear, minimal)
- Status badges: Pill-shaped with colored background
- Buttons: Solid primary color, white text, slight hover darken
- No emojis - use icons for all visual indicators
- Floating action button for "Add Member" on mobile (green, bottom-right with RTL flip)

## Assets to Generate

1. **app-logo.png** - "جمعية إيلا" logo (Arabic calligraphy + modern geometric element)
   - WHERE USED: Login screen, dashboard header, sidebar

2. **empty-jam3eya.png** - Illustration of people in a circle (community concept)
   - WHERE USED: Jam3eya Management empty state

3. **empty-members.png** - Illustration of group silhouettes
   - WHERE USED: Members screen empty state

4. **empty-payments.png** - Illustration of calendar with checkmarks
   - WHERE USED: Payments screen empty state

5. **dashboard-hero.png** - Abstract financial growth graphic (charts, coins)
   - WHERE USED: Dashboard background decoration (subtle, top-right)

6. **avatar-placeholder.png** - Generic user avatar (initials style)
   - WHERE USED: Member cards, profile screen

**Asset Style**: Flat, 2-color illustrations (green + blue) matching the brand palette. Simple geometric shapes, not overly detailed.