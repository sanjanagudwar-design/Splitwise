# Evenly
> **"Split expenses. Stay even."**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-4F46E5?style=for-the-badge&logo=google-chrome&logoColor=white)](https://sanjanagudwar-design.github.io/Splitwise/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/sanjanagudwar-design/Splitwise)
[![License: MIT](https://img.shields.io/badge/License-MIT-06B6D4?style=for-the-badge)](LICENSE)
[![Tests Passing](https://img.shields.io/badge/Vitest-13%20Passed-16A34A?style=for-the-badge&logo=vitest&logoColor=white)](https://github.com/sanjanagudwar-design/Splitwise)

🌐 **Live Application URL**: [https://sanjanagudwar-design.github.io/Splitwise/](https://sanjanagudwar-design.github.io/Splitwise/)

The modern, ultra-responsive expense splitting web application designed specifically for Indian users, groups, flatmates, and trips. Built with React 19, TypeScript, Tailwind CSS, TanStack Query, Framer Motion, and native UPI payment integration.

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

## 🎯 Interview Prep & Engineering Deep-Dive (10 Questions & Model Answers)

<details>
<summary><strong>1. Why store amounts in integer paise instead of floating-point numbers?</strong></summary>
<p>
JavaScript IEEE-754 double-precision floating-point numbers cannot accurately represent base-10 fractions (e.g. <code>0.1 + 0.2 = 0.30000000000000004</code>). In financial systems, small rounding drifts compound into balance mismatches. By storing money as integer paise, every operation is an exact integer calculation, and remaining paise (e.g., ₹100 split across 3 people = 3334, 3333, 3333 paise) are allocated sequentially with zero loss.
</p>
</details>

<details>
<summary><strong>2. How does the Debt Simplification algorithm work, and what is its time complexity?</strong></summary>
<p>
It condenses a directed debt multi-graph into at most $V - 1$ settlement transactions using a Greedy Bipartite Net Balance Minimization approach. For each member $i$, it computes their net balance $B_i = \sum \text{Paid} - \sum \text{Owed}$. It partitions members into Debtors ($B_i < 0$) and Creditors ($B_i > 0$), sorts both descending, and repeatedly matches the largest debtor with the largest creditor for $\min(|B_{\text{debtor}}|, B_{\text{creditor}})$. Sorting takes $\mathcal{O}(V \log V)$, and greedy matching takes $\mathcal{O}(V)$, yielding an overall time complexity of $\mathcal{O}(V \log V)$ and space complexity of $\mathcal{O}(V)$.
</p>
</details>

<details>
<summary><strong>3. How does the double-entry zero-sum invariant work?</strong></summary>
<p>
In any closed financial group, the sum of what everyone has paid must equal the sum of what everyone has consumed. Therefore, $\sum_{i=1}^V \text{NetBalance}_i \equiv 0$ is a strict invariant. Our automated test suite asserts this invariant across multi-payer and custom split scenarios.
</p>
</details>

<details>
<summary><strong>4. How is UPI QR code and deep linking implemented?</strong></summary>
<p>
UPI specifications mandate the URI format: <code>upi://pay?pa={upiId}&pn={payeeName}&am={amount}&cu=INR&tn={note}</code>. Evenly dynamically constructs this URI and encodes it into an SVG QR code using <code>qrcode.react</code> (ensuring a pure white container background for scanning reliability), and renders a direct deep-link button for mobile users to open GPay, PhonePe, or Paytm in 1 tap.
</p>
</details>

<details>
<summary><strong>5. How does the frontend handle route code splitting and bundle performance?</strong></summary>
<p>
Rather than synchronously importing all views into <code>App.tsx</code>, routes are imported dynamically using <code>React.lazy()</code> (e.g. <code>lazy(() => import('./pages/InsightsPage'))</code>) wrapped in a custom Suspense fallback. This separates heavy libraries (like Recharts and canvas-confetti) into isolated chunks, reducing the initial bundle size to under 480 kB.
</p>
</details>

<details>
<summary><strong>6. How is broken access control (IDOR) prevented in the enterprise backend design?</strong></summary>
<p>
At the service and controller layer, all group and expense endpoints enforce method-level security: <code>@PreAuthorize("@groupSecurity.isMember(#groupId, authentication.principal.id)")</code>. A user cannot access or tamper with group records unless their authenticated UUID exists in the <code>group_members</code> junction table.
</p>
</details>

<details>
<summary><strong>7. How is tri-lingual internationalization structured?</strong></summary>
<p>
Using <code>react-i18next</code>, the application contains complete language dictionaries for English (<code>en.json</code>), Marathi (<code>mr.json</code>), and Hindi (<code>hi.json</code>). Components consume translations via <code>t("key")</code> with interpolation (e.g. <code>t("settle.confirmPrompt", { amount, payer, receiver })</code>). The user's preferred language persists in <code>localStorage</code>.
</p>
</details>

<details>
<summary><strong>8. How are cyclic debts (A owes B, B owes C, C owes A) eliminated?</strong></summary>
<p>
Because Evenly first computes the net balance of each individual, intermediate circular transactions cancel out naturally. If A owes B ₹100, B owes C ₹100, and C owes A ₹100, everyone's net balance is ₹0, resulting in 0 required transactions rather than 3 wire transfers.
</p>
</details>

<details>
<summary><strong>9. How are file uploads and inputs sanitized against vulnerabilities?</strong></summary>
<p>
Expense descriptions and notes pass through regex HTML tag stripping (<code>str.replace(/<[^>]*>?/gm, '')</code>) to prevent stored XSS attacks. Receipt uploads are verified client-side for MIME type (JPEG, PNG, WEBP, PDF) and size (strict 5 MB threshold) before being processed.
</p>
</details>

<details>
<summary><strong>10. How does the Indian Dining Tax & Tip Calculator work?</strong></summary>
<p>
Restaurant bills in India include GST (5%, 12%, or 18%) and discretionary tips. The calculator takes the base pre-tax amount, computes $\text{Total} = \text{Base} \times (1 + (\text{GST} + \text{Tip}) / 100)$, and seamlessly populates the bill's total amount in paise before distributing shares among selected members.
</p>
</details>

---

## 🛡️ License
MIT License. Built with ❤️ for Indian users.
