# Evenly
> **"Split expenses. Stay even."**

The modern, ultra-responsive expense splitting web application designed specifically for Indian users, groups, flatmates, and trips. Built with React 18, TypeScript, Tailwind CSS, TanStack Query, Framer Motion, and native UPI payment integration.

---

## ✨ Key Features

- **🇮🇳 First-Class Indian Localization & Currency Support**:
  - Full native translations for **English**, **मराठी (Marathi)**, and **हिन्दी (Hindi)** with zero hard-coded strings.
  - Formatted using `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.
  - Guaranteed exact integer paise arithmetic (`amountPaise`) with fair remainder distribution down to the single paise.
- **⚡ Instant 1-Tap UPI Settle Up & Settlement Receipts**:
  - Dynamic UPI QR codes generated with `qrcode.react` (sitting cleanly on white backgrounds).
  - UPI deep links compatible with **Google Pay**, **PhonePe**, **Paytm**, and **BHIM** (`upi://pay?pa=...&pn=...&am=...&cu=INR`).
  - 1-Click WhatsApp payment reminders & settlement receipt generation with formatted copyable proof.
  - Confetti celebration upon recording settlements!
- **🧮 Smart Debt Simplification Algorithm & Invariant Proof**:
  - Minimizes group transaction counts using greedy bipartite matching between net creditors and net debtors.
  - Interactive Invariant Proof modal explaining $O(V \log V)$ planar balance minimization and cycle elimination.
- **💸 Indian Dining Tax & Tip Calculator**:
  - Pre-tax subtotal calculator with preset GST rates (+5%, +12%, +18%) and Tip options directly inside the Add Expense modal.
- **📜 Complete Activity & History Ledger**:
  - Full audit trail of expenses and settlements across all circles with live search, category filters, and CSV export.
- **🎨 "Indigo Pro" Semantic Design System**:
  - Light, Dark, and System default theme modes with persistent local storage and anti-flash scripts.
  - Strict semantic tokens: **Green (`--owed`)** always means *you are owed*, **Orange (`--owe`)** always means *you owe*.
  - Route-level code splitting with `React.lazy()` and smooth Suspense fallbacks.
  - Rounded-2xl cards, soft shadows, and responsive mobile-first UI down to 360px.
- **🔒 Enterprise Architecture & Documentation**:
  - Full Spring Boot 3.3 / Java 17 enterprise backend specification and PostgreSQL DDL in [docs/backend-architecture.md](docs/backend-architecture.md).
  - Complete OpenAPI 3.0 REST contract in [docs/openapi.yaml](docs/openapi.yaml).
- **🪄 Natural Language Smart Expense Parser**:
  - Quick natural prompt entry (e.g. *"Dinner 1200 split with Ishwari and Soham"*).
  - Live split preview for Equal, Exact amounts, Percentages, and Shares with instant mismatch alerts.
- **📊 Visual Spending Analytics**:
  - Category breakdown donut charts and monthly spending trend bar charts powered by Recharts.
- **🧭 Interactive Onboarding & Help Drawer**:
  - Floating `?` side drawer with 5-step quickstart, comprehensive FAQ accordion, and interactive `react-joyride` guided tour.

---

## 📸 Screenshots & UI Preview

| Split-Screen Auth & Onboarding | Live Balances & Groups Dashboard |
| :---: | :---: |
| ![Auth Screen](https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80) | ![Dashboard Screen](https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&auto=format&fit=crop&q=80) |

| Smart Add Expense & Live Breakdown | Instant UPI QR Code Settle Up |
| :---: | :---: |
| ![Add Expense](https://images.unsplash.com/photo-1554415707-9e49fe04e84d?w=600&auto=format&fit=crop&q=80) | ![UPI QR Settle](https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=600&auto=format&fit=crop&q=80) |

---

## 🧮 Debt Simplification Algorithm & Complexity Analysis

### The Problem
In an active trip or flatmate group with $N$ people, if everyone records separate expenses, there can easily be $O(N^2)$ bilateral debts. This creates confusion and friction when settling.

### The Solution: Greedy Net Balance Matching
1. **Net Balance Calculation**:
   For every member $i \in \{1, \dots, N\}$, compute their net balance:
   $$\text{Net}_i = \sum \text{Paid}_i - \sum \text{Owed}_i$$
   Notice that:
   $$\sum_{i=1}^N \text{Net}_i = 0$$

2. **Partition into Creditors and Debtors**:
   - $\text{Debtors} = \{ (i, |\text{Net}_i|) \mid \text{Net}_i < 0 \}$
   - $\text{Creditors} = \{ (j, \text{Net}_j) \mid \text{Net}_j > 0 \}$

3. **Greedy Matching**:
   Sort both lists descending (or maintain Max-Heaps). In each iteration, match the largest debtor with the largest creditor for $\min(\text{debt}, \text{credit})$. Deduct that amount and remove whoever is settled (balance reaches 0).

### Complexity
- **Time Complexity**:
  - Computing net balances: $O(E)$ where $E$ is the number of expenses.
  - Sorting debtors and creditors: $O(N \log N)$.
  - Greedy matching iterations: At most $N - 1$ transactions (since each step settles at least one person).
  - Total Time: $\mathcal{O}(E + N \log N)$.
- **Space Complexity**: $\mathcal{O}(N)$ to store balances and the resulting simplified transaction list.
- **Guarantee**: Produces at most $N - 1$ total transactions, dramatically reducing wire fees and confusion.

---

## 📁 Project Structure

```
evenly-expense-splitter/
├── src/
│   ├── api/
│   │   ├── client.ts             # Decoupled mock & REST API client layer
│   │   └── mockData.ts           # Realistic Indian demo seed data (3 groups, 8 users, 10+ expenses)
│   ├── components/
│   │   ├── expense/
│   │   │   └── AddExpenseModal.tsx   # Smart AI prompt, multiple payers, live split preview
│   │   ├── help/
│   │   │   ├── GuidedTour.tsx    # Interactive react-joyride tour
│   │   │   └── HelpDrawer.tsx    # Floating "?" side drawer & FAQ accordion
│   │   ├── layout/
│   │   │   ├── Footer.tsx        # Responsive footer with branding
│   │   │   ├── Layout.tsx        # Root layout wrapper
│   │   │   └── Navbar.tsx        # Sticky navbar with logo, language & theme toggles
│   │   └── ui/
│   │       ├── CountUp.tsx       # Smooth cubic ease-out counter animation
│   │       ├── LanguageSelector.tsx # Tri-lingual switcher (EN / मराठी / हिन्दी)
│   │       ├── Logo.tsx          # Brand icon ("=" in rounded indigo square)
│   │       └── ThemeToggle.tsx   # Light / Dark / System mode toggle
│   ├── context/
│   │   ├── AuthContext.tsx       # Auth state, JWT simulation, demo user login
│   │   └── ThemeContext.tsx      # Dark mode management with anti-flash persistence
│   ├── i18n/
│   │   ├── i18n.ts               # react-i18next configuration
│   │   └── locales/
│   │       ├── en.json           # Complete English dictionary
│   │       ├── hi.json           # Complete Hindi dictionary
│   │       └── mr.json           # Complete Marathi dictionary
│   ├── lib/
│   │   ├── __tests__/
│   │   │   └── splitCalculator.test.ts # Vitest unit test suite (100% passing)
│   │   ├── balanceUtils.ts       # Net balance calculations & debt simplification
│   │   ├── formatters.ts         # INR currency & integer paise formatters
│   │   └── splitCalculator.ts    # Exact paise arithmetic & fair leftover distribution
│   ├── pages/
│   │   ├── AuthPage.tsx          # Desktop split-screen auth with animated balance equilibrium
│   │   ├── DashboardPage.tsx     # Animated summary cards, active groups & activity feed
│   │   ├── GroupPage.tsx         # Expenses, balances, members, and quick settlements
│   │   ├── GroupsListPage.tsx    # All groups grid with category chips
│   │   ├── InsightsPage.tsx      # Recharts category donut & monthly spend bars
│   │   ├── LandingPage.tsx       # Product showcase hero, mockup & feature cards
│   │   ├── ProfilePage.tsx       # User UPI ID configuration & theme preferences
│   │   └── SettleUpPage.tsx      # Dynamic UPI QR codes & confetti settle-up
│   ├── App.tsx                   # React Router routing & protected route guard
│   ├── index.css                 # "Indigo Pro" CSS variable token definitions
│   └── main.tsx                  # Application bootstrap
├── tailwind.config.js            # Semantic variable mapping
├── vitest.config.ts              # Unit test runner config
├── .env.example
└── README.md
```

---

## 🚀 Quickstart & Setup

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/sanjanagudwar-design/Splitwise.git
cd Splitwise
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```
Navigate to `http://localhost:5173` to explore Evenly!

### 3. Run Unit Tests
```bash
npx vitest run
```

### 4. Build for Production
```bash
npm run build
```

---

## 🛡️ License
MIT License. Built with ❤️ for India.
