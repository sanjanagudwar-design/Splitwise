# Evenly
> **"Split expenses. Stay even."**

[![Live Site](https://img.shields.io/badge/Live%20Site-GitHub%20Pages-0F766E?style=for-the-badge&logo=google-chrome&logoColor=white)](https://sanjanagudwar-design.github.io/Splitwise/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/sanjanagudwar-design/Splitwise)
[![License: MIT](https://img.shields.io/badge/License-MIT-0F766E?style=for-the-badge)](LICENSE)
[![Tests Passing](https://img.shields.io/badge/Vitest-27%20Passed-16A34A?style=for-the-badge&logo=vitest&logoColor=white)](src/lib/__tests__/splitCalculator.test.ts)
[![Lint Clean](https://img.shields.io/badge/oxlint-0%20Errors-0F766E?style=for-the-badge)](package.json)

### Live Links
- **Live Website:** https://sanjanagudwar-design.github.io/Splitwise/
- **GitHub Repository (`main`):** https://github.com/sanjanagudwar-design/Splitwise
- **Deployed Site Branch (`gh-pages`):** https://github.com/sanjanagudwar-design/Splitwise/tree/gh-pages

Evenly is a modern, portfolio-grade expense splitting and debt settlement web application built specifically for Indian flatmates, trip squads, and friend circles. Engineered with **React 19**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Recharts**, **react-i18next**, and native **UPI QR & deep-link settlement**.

> **Live Authentication**: Sign up or log in with your email & password, or connect **Google OAuth 2.0** (`VITE_GOOGLE_CLIENT_ID`) on the [Live Application](https://sanjanagudwar-design.github.io/Splitwise/) — each user gets an isolated personal workspace.

---

## 🎨 Executive Fintech Design & Clean Architecture

- **🏛️ Solid Executive Color System**:
  - **Deep Forest Teal (`#0F766E`)** for primary actions, navigation highlights, and brandmark.
  - **Crisp Emerald (`#16A34A`)** strictly for incoming balances (*You are owed*).
  - **Warm Amber-Coral (`#EA580C`)** strictly for outgoing debts (*You owe*) and instant settle-up triggers.
  - **Deep Obsidian Slate (`#0B1120`)** & **Porcelain White (`#FFFFFF`)** with crisp Slate (`#E2E8F0`) borders and full Light / Dark / System mode support.
- **🔐 Real Google Sign-In & Per-User Workspaces**:
  - Clean Splitwise-style `#/login` and `#/signup` sheet with **Google Identity Services OAuth 2.0** (`src/lib/googleAuth.ts`) fetching real Google profile name, email, and avatar — plus email/password registration with per-user scoped local workspaces (`evenly_groups_<userId>`, `evenly_friends_<userId>`, `evenly_expenses_<userId>`).
  - Supports setting `VITE_GOOGLE_CLIENT_ID` in `.env` or configuring your OAuth Web Client ID directly from the **Connect Real Google Sign-In** drawer on `/#/login`.
- **📊 Authentic Splitwise 3-Column Web & 4-Tab Android Architecture**:
  - **Left Sidebar**: Dashboard, Recent Activity, All Expenses, Charts & Analytics, **Groups (`+ add`)**, **Friends (`+ add`)** with live net balance tags, and Invite Friends box.
  - **Center Workspace**: Classic Splitwise Dashboard (`total balance` / `you owe` / `you are owed`, dual-column **YOU OWE** vs **YOU ARE OWED** friend breakdowns with `view as list` / `view as chart` toggle), Group Ledgers, 1-on-1 Friend Ledgers, and month-grouped expandable expense rows with **Edit**, **Delete**, and **Comments**.
  - **Right Balances Rail**: Live per-member Group Balances, iconic **`Simplify group debts`** toggle switch, Friend balance breakdown, and personal UPI Receive QR code.
  - **Android Mobile & Phone View**: 4-tab Android bottom bar (`Groups`, `Friends`, `Activity`, `Account`) + floating **`+ Add expense`** pill FAB + interactive desktop **Phone View** simulator.

---

## ✨ Key Features

- **🇮🇳 First-Class Indian Localization & Currency Precision**:
  - Complete translations across **English**, **मराठी (Marathi)**, and **हिन्दी (Hindi)** (`211` verified keys per locale).
  - Formatted with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.
  - **Integer Paise Arithmetic (`amountPaise`)**: Zero floating-point drift across Equal, Exact, Percentage, and Shares splits (including `0`-share exclusion and fair remainder paise distribution).
- **⚡ Instant 1-Tap UPI Settle Up & Receipts**:
  - Dynamic UPI QR codes generated via `qrcode.react` on guaranteed high-contrast white backgrounds.
  - Native UPI deep links (`upi://pay?pa=...&pn=...&am=...&cu=INR`) compatible with **Google Pay**, **PhonePe**, **Paytm**, and **BHIM**.
  - 1-Click WhatsApp payment reminders, copyable formatted settlement receipts, and confetti celebration upon settling.
- **🧮 Greedy Bipartite Debt Simplification & Mathematical Proof**:
  - Resolves circular debts down to the single paise in $\mathcal{O}(V \log V)$ time with at most $V - 1$ total transfers.
  - Interactive **Proof & Math** modal inside the Settle Up page showing edge reduction metrics and the double-entry conservation invariant ($\sum B_i \equiv 0$).
- **💸 6 Splitwise Split Modes, Multiple Payers, Itemized Bills & GST/Tip Calculator**:
  - Split **Equally (`=`)**, **Unequally (`1.23`)**, **Percentages (`%`)**, **Shares**, **`+/-` Adjustments**, and **Itemized Receipt Line Items** (assign items to specific people with proportional tax & tip), plus **1-on-1 Non-Group Friend Expenses**, **Recurring Bills (`Weekly`/`Monthly`)**, and **Edit Expense**.
- **🪄 Natural Language Smart Expense Bar**:
  - Type quick expenses (e.g., *"Goa Shack Dinner 2400 paid by Rahul split with everyone"*) to auto-fill amount, category, and participants.
- **📜 Complete Ledger History & CSV Export**:
  - Searchable, filterable ledger across expenses and UPI settlements with formula-injection-safe CSV export.
- **📊 Visual Spending Analytics**:
  - Category donut breakdown and dynamic monthly trend bar charts via Recharts (excluding settlement transfers so actual spending isn't double-counted).
- **🧭 Guided Tour & Help Drawer**:
  - Floating `?` side drawer with quickstart steps, FAQ accordion, and interactive `react-joyride` dashboard tour.
- **🔒 Enterprise Backend Architecture & OpenAPI Spec**:
  - Full Spring Boot 3.3 / Java 17 layered architecture, JWT + RBAC security, and PostgreSQL schema in [docs/backend-architecture.md](docs/backend-architecture.md).
  - Complete OpenAPI 3.0 REST contract in [docs/openapi.yaml](docs/openapi.yaml).

---

## 🧮 Debt Simplification Algorithm & Complexity Analysis

### The Problem
In an active trip or flatmate group with $N$ people, recording separate bills creates up to $\mathcal{O}(N^2)$ pairwise debts, causing confusion and redundant transfers.

### The Solution: Greedy Net Balance Matching
1. **Net Balance Calculation**:
   For every member $i \in \{1, \dots, N\}$, compute their net balance in integer paise:
   $$\text{Net}_i = \sum \text{Paid}_i - \sum \text{Owed}_i$$
   By double-entry conservation:
   $$\sum_{i=1}^N \text{Net}_i \equiv 0$$

2. **Partition into Creditors and Debtors**:
   - $\text{Debtors} = \{ (i, |\text{Net}_i|) \mid \text{Net}_i < 0 \}$
   - $\text{Creditors} = \{ (j, \text{Net}_j) \mid \text{Net}_j > 0 \}$

3. **Greedy Matching**:
   Sort both lists descending and iteratively match the largest debtor with the largest creditor for $\min(\text{debt}, \text{credit})$, settling at least one member per step down to the single paise.

### Complexity
- **Time Complexity**: $\mathcal{O}(E + N \log N)$ where $E$ is the number of expenses and $N$ is the number of members.
- **Space Complexity**: $\mathcal{O}(N)$.
- **Guarantee**: Produces at most $N - 1$ total transactions and eliminates circular debts automatically.

---

## 📁 Project Structure

```
evenly-expense-splitter/
├── docs/
│   ├── backend-architecture.md   # Spring Boot 3.3, JPA, JWT Security & PostgreSQL schema
│   └── openapi.yaml              # OpenAPI 3.0 REST API specification
├── src/
│   ├── api/
│   │   ├── client.ts             # Per-user scoped storage API, auth registry & member sync
│   │   └── mockData.ts           # Core domain TypeScript interfaces & shared defaults
│   ├── components/
│   │   ├── expense/
│   │   │   ├── AddExpenseModal.tsx   # Multi-payer, 6 split modes, itemized bill, GST/tip & recurrence
│   │   │   └── ExpenseLedgerList.tsx # Month-grouped ledger rows with Edit, Delete & Comments
│   │   ├── group/
│   │   │   └── ManageMembersModal.tsx # Add, quick-add, edit & safely remove group members
│   │   ├── help/
│   │   │   ├── GuidedTour.tsx    # Interactive react-joyride dashboard tour
│   │   │   └── HelpDrawer.tsx    # Floating "?" drawer & FAQ accordion
│   │   ├── layout/
│   │   │   ├── Footer.tsx        # Responsive footer
│   │   │   ├── Layout.tsx        # Splitwise 3-column paper-sheet workspace wrapper
│   │   │   ├── MobileBottomNav.tsx # Splitwise Android 4-tab bottom navigation bar
│   │   │   ├── Navbar.tsx        # Slim #0F766E brand top bar & Google avatar menu
│   │   │   ├── SplitwiseRightRail.tsx # Group balances, Simplify Debts toggle & UPI QR rail
│   │   │   └── SplitwiseSidebar.tsx # Groups, Friends, filter & Invite Friends sidebar
│   │   └── ui/
│   │       ├── CountUp.tsx       # rAF-cleaned cubic ease-out number animator
│   │       ├── LanguageSelector.tsx # Tri-lingual switcher (EN / मराठी / हिन्दी)
│   │       ├── Logo.tsx          # High-contrast dual balance vector brandmark
│   │       ├── PhoneViewModal.tsx # Interactive Android Phone View iframe simulator
│   │       └── ThemeToggle.tsx   # Light / Dark / System mode toggle
│   ├── context/
│   │   ├── AuthContext.tsx       # Real Email & Google OAuth 2.0 authentication state
│   │   └── ThemeContext.tsx      # Light-first theme management with anti-flash persistence
│   ├── i18n/
│   │   ├── i18n.ts               # react-i18next configuration
│   │   └── locales/
│   │       ├── en.json           # English dictionary
│   │       ├── hi.json           # Hindi dictionary
│   │       └── mr.json           # Marathi dictionary
│   ├── lib/
│   │   ├── __tests__/
│   │   │   ├── balanceUtils.test.ts  # Balance graph, pairwise & debt simplification tests
│   │   │   ├── clientAuth.test.ts    # Google OAuth validation & per-user workspace isolation tests
│   │   │   ├── formatters.test.ts    # INR currency & paise conversion tests
│   │   │   └── splitCalculator.test.ts # Split math & debt simplification tests
│   │   ├── balanceUtils.ts       # Pairwise & simplified net balances in integer paise
│   │   ├── formatters.ts         # en-IN currency & paise helpers
│   │   ├── googleAuth.ts         # Google Identity Services OAuth 2.0 Web client
│   │   ├── phonePreview.ts       # Android phone preview frame helpers
│   │   ├── splitCalculator.ts    # Exact paise arithmetic & fair remainder distribution
│   │   └── useEvenlyData.ts      # Reactive LocalStorage data hook
│   ├── pages/
│   │   ├── AllExpensesPage.tsx   # Filterable global expense ledger & CSV export
│   │   ├── AuthPage.tsx          # Clean Splitwise-style login, signup & Google OAuth sheet
│   │   ├── DashboardPage.tsx     # Splitwise Dashboard (YOU OWE / YOU ARE OWED + chart toggle)
│   │   ├── FriendPage.tsx        # 1-on-1 friend ledger, reminders & UPI settle-up
│   │   ├── FriendsListPage.tsx   # Friends directory & add-friend workflow
│   │   ├── GroupPage.tsx         # Group expenses, balances, members & category insights
│   │   ├── GroupsListPage.tsx    # All groups overview & creation modal
│   │   ├── HistoryPage.tsx       # Chronological activity feed & CSV export
│   │   ├── InsightsPage.tsx      # Recharts spending donut & monthly trend bar chart
│   │   ├── LandingPage.tsx       # Splitwise-style public homepage & UI preview
│   │   ├── ProfilePage.tsx       # User profile, UPI ID validation & preferences
│   │   └── SettleUpPage.tsx      # UPI QR codes, WhatsApp reminders, receipts & math proof
│   ├── App.tsx                   # Lazy-loaded route code-splitting & route guards
│   ├── index.css                 # Executive fintech CSS variable tokens
│   └── main.tsx                  # HashRouter & provider bootstrap
├── .env.example
├── LICENSE                       # MIT License
├── package.json
├── tailwind.config.js
├── vite.config.ts
└── README.md
```

---

## 🚀 Quickstart & Verification

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/sanjanagudwar-design/Splitwise.git
cd Splitwise
npm install
```

### 2. Optional: Configure Google OAuth 2.0
Copy `.env.example` to `.env` and set your Google Web OAuth Client ID (with `http://localhost:5173`, `http://127.0.0.1:5173`, and `https://sanjanagudwar-design.github.io` added to Authorized JavaScript origins in Google Cloud Console):
```bash
VITE_GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
```

### 3. Run Development Server
```bash
npm run dev
```

### 4. Lint, Test & Build
```bash
npm run lint     # oxlint static checks (0 errors)
npm test         # Vitest suite (27/27 tests passing)
npm run build    # TypeScript check + Vite production bundle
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
In any closed financial group, the sum of what everyone has paid must equal the sum of what everyone has consumed. Therefore, $\sum_{i=1}^V \text{NetBalance}_i \equiv 0$ is a strict invariant. Our automated test suite asserts this invariant across multi-payer, remainder-paise, and custom split scenarios.
</p>
</details>

<details>
<summary><strong>4. How is UPI QR code and deep linking implemented?</strong></summary>
<p>
UPI specifications mandate the URI format: <code>upi://pay?pa={upiId}&pn={payeeName}&am={amount}&cu=INR&tn={note}</code>. Evenly dynamically constructs this URI and encodes it into an SVG QR code using <code>qrcode.react</code> (inside a pure white container for reliable camera scanning), and renders a direct deep-link button for mobile users to open GPay, PhonePe, or Paytm in 1 tap.
</p>
</details>

<details>
<summary><strong>5. How does the frontend handle route code splitting and bundle performance?</strong></summary>
<p>
Rather than synchronously importing all views into <code>App.tsx</code>, routes are imported dynamically using <code>React.lazy()</code> wrapped in a Suspense fallback. Heavy dependencies such as Recharts are isolated into route-specific chunks, keeping the main entry chunk lean.
</p>
</details>

<details>
<summary><strong>6. How is broken access control (IDOR) prevented in the enterprise backend design?</strong></summary>
<p>
As documented in <code>docs/backend-architecture.md</code>, all group and expense endpoints enforce method-level security: <code>@PreAuthorize("@groupSecurity.isMember(#groupId, authentication.principal.id)")</code>. A user cannot access or mutate group records unless their authenticated UUID exists in the <code>group_members</code> junction table.
</p>
</details>

<details>
<summary><strong>7. How is tri-lingual internationalization structured?</strong></summary>
<p>
Using <code>react-i18next</code>, the application ships complete dictionaries for English (<code>en.json</code>), Marathi (<code>mr.json</code>), and Hindi (<code>hi.json</code>) with 211 matched keys each. Components consume translations via <code>t("key")</code> with interpolation, and preferences persist across reloads.
</p>
</details>

<details>
<summary><strong>8. How are cyclic debts (A owes B, B owes C, C owes A) eliminated?</strong></summary>
<p>
Because Evenly first computes the net balance of each individual, intermediate circular transactions cancel out naturally. If A owes B ₹100, B owes C ₹100, and C owes A ₹100, everyone's net balance is ₹0, resulting in 0 required transactions rather than 3 transfers.
</p>
</details>

<details>
<summary><strong>9. How are file uploads, user inputs, and CSV exports hardened?</strong></summary>
<p>
Expense descriptions and notes strip HTML tags before storage, receipt uploads validate MIME type (JPEG, PNG, WEBP, PDF) and file size (strict 5 MB limit), and CSV exports neutralize leading formula characters (<code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>) to prevent spreadsheet formula injection.
</p>
</details>

<details>
<summary><strong>10. How does the Indian Dining Tax & Tip Calculator work?</strong></summary>
<p>
Restaurant bills in India include GST (5%, 12%, or 18%) plus discretionary tips. The helper takes the pre-tax subtotal, computes $\text{Total} = \text{Base} \times (1 + (\text{GST} + \text{Tip}) / 100)$, and populates the bill total in paise before splitting among selected members.
</p>
</details>

---

## 🛡️ License
Released under the [MIT License](LICENSE). Built with ❤️ for Indian users.
