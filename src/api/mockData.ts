export interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  avatarUrl?: string;
  authProvider?: 'email' | 'google';
  upiId?: string;
  phone?: string;
}

export interface SplitItem {
  userId: string;
  amountPaise: number; // Stored as integer paise
  percentage?: number;
  shares?: number;
}

export interface ExpenseComment {
  id: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  groupId: string; // Group ID or 'non_group' for direct 1-on-1 friend expenses
  description: string;
  amountPaise: number; // Total amount in paise
  category: 'Food' | 'Transport' | 'Utilities' | 'Entertainment' | 'Groceries' | 'Shopping' | 'Travel' | 'General';
  date: string;
  paidBy: { userId: string; amountPaise: number }[]; // Supports multiple payers
  splits: SplitItem[];
  splitType: 'equal' | 'exact' | 'percentage' | 'shares' | 'adjustment' | 'itemized';
  notes?: string;
  receiptUrl?: string;
  recurrence?: 'none' | 'weekly' | 'monthly';
  comments?: ExpenseComment[];
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  category: 'Trip' | 'Apartment' | 'Work' | 'Other';
  members: User[];
  simplifyDebts?: boolean;
  createdAt: string;
  currency: string;
}

export interface Activity {
  id: string;
  type:
    | 'expense_added'
    | 'expense_updated'
    | 'expense_deleted'
    | 'settlement'
    | 'group_created'
    | 'member_added';
  description: string;
  timestamp: string;
  createdAt?: string;
  amountPaise: number;
  groupId: string;
  groupName: string;
  userName: string;
}

export const CURRENT_USER: User = {
  id: 'u1',
  name: 'Rahul Sharma',
  email: 'rahul@example.com',
  avatarColor: 'bg-indigo-600',
  upiId: 'rahul.sharma@okaxis',
  phone: '+91 98200 12345',
};

export const DEMO_USERS: User[] = [
  CURRENT_USER,
  { id: 'u2', name: 'Priya Patel', email: 'priya@example.com', avatarColor: 'bg-emerald-600', upiId: 'priyapatel@oksbi' },
  { id: 'u3', name: 'Vikram Mehta', email: 'vikram@example.com', avatarColor: 'bg-amber-600', upiId: 'vikram@paytm' },
  { id: 'u4', name: 'Ishwari Deshmukh', email: 'ishwari@example.com', avatarColor: 'bg-purple-600', upiId: 'ishwari@ybl' },
  { id: 'u5', name: 'Soham Kulkarni', email: 'soham@example.com', avatarColor: 'bg-rose-600', upiId: 'soham@icici' },
  { id: 'u6', name: 'Ananya Roy', email: 'ananya@example.com', avatarColor: 'bg-cyan-600', upiId: 'ananya@oksbi' },
  { id: 'u7', name: 'Rohit Verma', email: 'rohit@example.com', avatarColor: 'bg-blue-600', upiId: 'rohit@paytm' },
  { id: 'u8', name: 'Sneha Nair', email: 'sneha@example.com', avatarColor: 'bg-teal-600', upiId: 'sneha@okaxis' },
];

export const DEMO_GROUPS: Group[] = [
  {
    id: 'g1',
    name: 'Goa Trip 2026',
    category: 'Trip',
    members: [DEMO_USERS[0], DEMO_USERS[1], DEMO_USERS[2], DEMO_USERS[3], DEMO_USERS[4]],
    simplifyDebts: true,
    createdAt: '2026-11-01T10:00:00Z',
    currency: 'INR',
  },
  {
    id: 'g2',
    name: 'Flat 302 Kharghar',
    category: 'Apartment',
    members: [DEMO_USERS[0], DEMO_USERS[4], DEMO_USERS[6]],
    simplifyDebts: true,
    createdAt: '2026-10-15T12:00:00Z',
    currency: 'INR',
  },
  {
    id: 'g3',
    name: 'Office Lunch Gang',
    category: 'Work',
    members: [DEMO_USERS[0], DEMO_USERS[1], DEMO_USERS[5], DEMO_USERS[7]],
    simplifyDebts: true,
    createdAt: '2026-11-10T14:30:00Z',
    currency: 'INR',
  },
];

export const INITIAL_EXPENSES: Expense[] = [
  {
    id: 'e1',
    groupId: 'g1',
    description: 'Beachside Seafood Dinner at Curlies',
    amountPaise: 485000, // ₹4,850.00
    category: 'Food',
    date: '2026-11-20',
    paidBy: [{ userId: 'u1', amountPaise: 485000 }],
    splits: [
      { userId: 'u1', amountPaise: 97000 },
      { userId: 'u2', amountPaise: 97000 },
      { userId: 'u3', amountPaise: 97000 },
      { userId: 'u4', amountPaise: 97000 },
      { userId: 'u5', amountPaise: 97000 },
    ],
    splitType: 'equal',
    notes: 'Includes drinks and fish thali',
    comments: [
      {
        id: 'c1',
        userId: 'u2',
        userName: 'Priya Patel',
        text: 'That butter garlic crab was worth every rupee!',
        createdAt: '2026-11-20T22:00:00Z',
      },
    ],
    createdAt: '2026-11-20T21:15:00Z',
  },
  {
    id: 'e2',
    groupId: 'g1',
    description: 'Scooter Rentals & Petrol (3 Days)',
    amountPaise: 360000, // ₹3,600.00
    category: 'Transport',
    date: '2026-11-19',
    paidBy: [{ userId: 'u2', amountPaise: 360000 }],
    splits: [
      { userId: 'u1', amountPaise: 72000 },
      { userId: 'u2', amountPaise: 72000 },
      { userId: 'u3', amountPaise: 72000 },
      { userId: 'u4', amountPaise: 72000 },
      { userId: 'u5', amountPaise: 72000 },
    ],
    splitType: 'equal',
    createdAt: '2026-11-19T11:00:00Z',
  },
  {
    id: 'e3',
    groupId: 'g1',
    description: 'Airbnb Villa in Anjuna',
    amountPaise: 2400000, // ₹24,000.00
    category: 'Travel',
    date: '2026-11-18',
    paidBy: [
      { userId: 'u1', amountPaise: 1200000 },
      { userId: 'u3', amountPaise: 1200000 },
    ],
    splits: [
      { userId: 'u1', amountPaise: 480000 },
      { userId: 'u2', amountPaise: 480000 },
      { userId: 'u3', amountPaise: 480000 },
      { userId: 'u4', amountPaise: 480000 },
      { userId: 'u5', amountPaise: 480000 },
    ],
    splitType: 'equal',
    notes: '4 nights stay with private pool',
    createdAt: '2026-11-18T16:00:00Z',
  },
  {
    id: 'e4',
    groupId: 'g1',
    description: 'Scuba Diving at Grand Island',
    amountPaise: 950000, // ₹9,500.00
    category: 'Entertainment',
    date: '2026-11-21',
    paidBy: [{ userId: 'u4', amountPaise: 950000 }],
    splits: [
      { userId: 'u1', amountPaise: 190000 },
      { userId: 'u2', amountPaise: 190000 },
      { userId: 'u3', amountPaise: 190000 },
      { userId: 'u4', amountPaise: 190000 },
      { userId: 'u5', amountPaise: 190000 },
    ],
    splitType: 'equal',
    createdAt: '2026-11-21T14:20:00Z',
  },
  {
    id: 'e5',
    groupId: 'g2',
    description: 'High-speed Wi-Fi Broadband (Airtel Xstream)',
    amountPaise: 117900, // ₹1,179.00
    category: 'Utilities',
    date: '2026-11-05',
    paidBy: [{ userId: 'u1', amountPaise: 117900 }],
    splits: [
      { userId: 'u1', amountPaise: 39300 },
      { userId: 'u5', amountPaise: 39300 },
      { userId: 'u7', amountPaise: 39300 },
    ],
    splitType: 'equal',
    notes: '200 Mbps unlimited plan',
    createdAt: '2026-11-05T09:00:00Z',
  },
  {
    id: 'e6',
    groupId: 'g2',
    description: 'Monthly Organic Milk & Veggies Delivery',
    amountPaise: 284000, // ₹2,840.00
    category: 'Groceries',
    date: '2026-11-12',
    paidBy: [{ userId: 'u5', amountPaise: 284000 }],
    splits: [
      { userId: 'u1', amountPaise: 94666 },
      { userId: 'u5', amountPaise: 94667 },
      { userId: 'u7', amountPaise: 94667 },
    ],
    splitType: 'equal',
    createdAt: '2026-11-12T18:00:00Z',
  },
  {
    id: 'e7',
    groupId: 'g2',
    description: 'Electricity Bill (MSEB)',
    amountPaise: 345000, // ₹3,450.00
    category: 'Utilities',
    date: '2026-11-16',
    paidBy: [{ userId: 'u7', amountPaise: 345000 }],
    splits: [
      { userId: 'u1', amountPaise: 115000 },
      { userId: 'u5', amountPaise: 115000 },
      { userId: 'u7', amountPaise: 115000 },
    ],
    splitType: 'equal',
    createdAt: '2026-11-16T15:30:00Z',
  },
  {
    id: 'e8',
    groupId: 'g3',
    description: 'Team Biryani & Starters at Behrouz',
    amountPaise: 245000, // ₹2,450.00
    category: 'Food',
    date: '2026-11-22',
    paidBy: [{ userId: 'u1', amountPaise: 245000 }],
    splits: [
      { userId: 'u1', amountPaise: 61250 },
      { userId: 'u2', amountPaise: 61250 },
      { userId: 'u6', amountPaise: 61250 },
      { userId: 'u8', amountPaise: 61250 },
    ],
    splitType: 'equal',
    createdAt: '2026-11-22T13:45:00Z',
  },
  {
    id: 'e9',
    groupId: 'g3',
    description: 'Blue Tokai Specialty Coffee & Croissants',
    amountPaise: 132000, // ₹1,320.00
    category: 'Food',
    date: '2026-11-24',
    paidBy: [{ userId: 'u6', amountPaise: 132000 }],
    splits: [
      { userId: 'u1', amountPaise: 33000 },
      { userId: 'u2', amountPaise: 33000 },
      { userId: 'u6', amountPaise: 33000 },
      { userId: 'u8', amountPaise: 33000 },
    ],
    splitType: 'equal',
    createdAt: '2026-11-24T17:10:00Z',
  },
  {
    id: 'e10',
    groupId: 'g1',
    description: 'Sunset Cruise Tickets at Panaji',
    amountPaise: 250000, // ₹2,500.00
    category: 'Entertainment',
    date: '2026-11-21',
    paidBy: [{ userId: 'u5', amountPaise: 250000 }],
    splits: [
      { userId: 'u1', amountPaise: 50000 },
      { userId: 'u2', amountPaise: 50000 },
      { userId: 'u3', amountPaise: 50000 },
      { userId: 'u4', amountPaise: 50000 },
      { userId: 'u5', amountPaise: 50000 },
    ],
    splitType: 'equal',
    createdAt: '2026-11-21T18:40:00Z',
  },
  {
    id: 'e11',
    groupId: 'non_group',
    description: 'Third Wave Cold Coffee & Sandwich',
    amountPaise: 64000, // ₹640.00 direct 1-on-1 split
    category: 'Food',
    date: '2026-11-26',
    paidBy: [{ userId: 'u1', amountPaise: 64000 }],
    splits: [
      { userId: 'u1', amountPaise: 32000 },
      { userId: 'u2', amountPaise: 32000 },
    ],
    splitType: 'equal',
    notes: '1-on-1 quick hangout before movie',
    createdAt: '2026-11-26T16:15:00Z',
  },
  {
    id: 'e12',
    groupId: 'non_group',
    description: 'Swiggy Instamart Snacks',
    amountPaise: 48000, // ₹480.00 direct 1-on-1 split with Soham
    category: 'Groceries',
    date: '2026-11-28',
    paidBy: [{ userId: 'u5', amountPaise: 48000 }],
    splits: [
      { userId: 'u1', amountPaise: 24000 },
      { userId: 'u5', amountPaise: 24000 },
    ],
    splitType: 'equal',
    createdAt: '2026-11-28T20:10:00Z',
  },
];

export const INITIAL_ACTIVITIES: Activity[] = [
  {
    id: 'act1',
    type: 'expense_added',
    description: 'Rahul added "Beachside Seafood Dinner at Curlies" (₹4,850)',
    amountPaise: 485000,
    groupId: 'g1',
    groupName: 'Goa Trip 2026',
    userName: 'Rahul Sharma',
    timestamp: '2 hours ago',
  },
  {
    id: 'act2',
    type: 'expense_added',
    description: 'Ananya added "Blue Tokai Coffee & Croissants" (₹1,320)',
    amountPaise: 132000,
    groupId: 'g3',
    groupName: 'Office Lunch Gang',
    userName: 'Ananya Roy',
    timestamp: '5 hours ago',
  },
  {
    id: 'act3',
    type: 'settlement',
    description: 'Vikram paid Priya ₹1,450 via UPI',
    amountPaise: 145000,
    groupId: 'g1',
    groupName: 'Goa Trip 2026',
    userName: 'Vikram Mehta',
    timestamp: '1 day ago',
  },
  {
    id: 'act4',
    type: 'expense_added',
    description: 'Rohit added "Electricity Bill (MSEB)" (₹3,450)',
    amountPaise: 345000,
    groupId: 'g2',
    groupName: 'Flat 302 Kharghar',
    userName: 'Rohit Verma',
    timestamp: '2 days ago',
  },
];
