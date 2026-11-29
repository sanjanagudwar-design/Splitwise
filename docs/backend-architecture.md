# Evenly — Backend Architecture & Engineering Specification

## 1. System Overview
Evenly's backend is designed following clean enterprise architecture in **Java 17 / Spring Boot 3.3**, utilizing **Spring Security 6**, **Spring Data JPA**, and **PostgreSQL**.

```mermaid
graph TD
    Client["React Frontend (Client)"] -->|"HTTPS / REST + JWT"| Gateway["Spring Boot API Gateway / Filter Chain"]
    Gateway --> Security["Spring Security + JWT Validation Filter"]
    Security --> RateLimit["Bucket4j Rate Limiter (Login & AI endpoints)"]
    RateLimit --> Controller["REST Controllers (Auth, Groups, Expenses, Settlements)"]
    Controller --> Service["Service Layer (Business Logic & Debt Simplifier)"]
    Service --> Repo["Spring Data JPA Repositories"]
    Repo --> DB[("PostgreSQL 16 (BigInt Paise)")]
    Service -.->|"Natural Language Parse"| ClaudeAPI["Anthropic Claude 3.5 Sonnet API"]
```

---

## 2. Security Architecture

### 2.1 Password Hashing & Authentication
- **BCrypt**: Passwords hashed using BCrypt with work factor 12 (`BCryptPasswordEncoder(12)`).
- **JWT**: Stateless bearer token signed with HMAC-SHA256 (`HS256`) using a 256-bit secret key. Access token TTL: 1 hour; Refresh token TTL: 30 days stored in HttpOnly, SameSite=Strict cookies.

### 2.2 Broken Object Level Authorization (IDOR Prevention)
Every group, expense, and settlement endpoint is strictly guarded at the method level:
```java
@PreAuthorize("@groupSecurity.isMember(#groupId, authentication.principal.id)")
@GetMapping("/{groupId}/expenses")
public ResponseEntity<Page<ExpenseResponse>> getExpenses(@PathVariable UUID groupId, Pageable pageable) {
    return ResponseEntity.ok(expenseService.getGroupExpenses(groupId, pageable));
}
```

### 2.3 Rate Limiting
- `/api/v1/auth/login`: Maximum 5 attempts per IP per minute using a Token Bucket algorithm (Bucket4j).
- `/api/v1/expenses/parse-smart`: Maximum 10 requests per user per minute to safeguard AI API quotas.

---

## 3. Database Schema (PostgreSQL)

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(120) NOT NULL,
    upi_id VARCHAR(100),
    avatar_color VARCHAR(30) DEFAULT 'bg-indigo-600',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

-- Groups Table
CREATE TABLE groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Group Members (Junction Table)
CREATE TABLE group_members (
    group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (group_id, user_id)
);

-- Expenses Table (Financial Rule: Stored in Integer Paise)
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    description VARCHAR(255) NOT NULL,
    amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
    category VARCHAR(50) NOT NULL,
    split_type VARCHAR(30) NOT NULL, -- equal, exact, percentage, shares
    expense_date DATE NOT NULL,
    notes TEXT,
    receipt_url VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_expenses_group_date ON expenses(group_id, expense_date DESC);

-- Expense Payers
CREATE TABLE expense_payers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    amount_paise BIGINT NOT NULL CHECK (amount_paise > 0)
);

-- Expense Splits
CREATE TABLE expense_splits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0),
    percentage NUMERIC(5, 2),
    shares INT
);

-- Settlements Ledger
CREATE TABLE settlements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    from_user_id UUID NOT NULL REFERENCES users(id),
    to_user_id UUID NOT NULL REFERENCES users(id),
    amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
    settled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## 4. Debt Minimization Algorithm

### 4.1 Problem Definition
Given a directed debt multi-graph $G = (V, E)$, find an equivalent credit-conserving transfer graph $G' = (V, E')$ such that $|E'| \le |V| - 1$ and for each vertex $v \in V$:
$$\sum_{(u, v) \in E'} \text{weight}(u, v) - \sum_{(v, w) \in E'} \text{weight}(v, w) = \text{NetBalance}(v)$$

### 4.2 Algorithm Steps
1. **Net Balance Reduction**: For each member, aggregate all amounts paid and all amounts owed:
   $$\text{NetPaise}_i = \sum \text{Paid}_i - \sum \text{Owed}_i$$
   *Zero-Sum Accounting Invariant*: $\sum_{i=1}^V \text{NetPaise}_i \equiv 0$.
2. **Bipartite Partition**:
   - $\text{Debtors} = \{ u \mid \text{NetPaise}_u < 0 \}$
   - $\text{Creditors} = \{ v \mid \text{NetPaise}_v > 0 \}$
3. **Greedy Matching**:
   Sort Debtors ascending (largest negative debt first) and Creditors descending (largest credit first). Settle:
   $$\text{SettleAmount} = \min(|\text{Debtor}|, \text{Creditor})$$
   Advance the pointer for whichever party is fully settled ($= 0$).

### 4.3 Complexity
- Sorting Debtors & Creditors: $O(V \log V)$
- Greedy settlement iteration: $O(V)$
- **Overall Time Complexity**: $\mathcal{O}(V \log V)$
- **Overall Space Complexity**: $\mathcal{O}(V)$
- **Transaction Bound**: At most $V - 1$ transactions, eliminating all cyclic debts ($A \to B \to C \to A$).
