import {
  type Group,
  type Expense,
  type User,
  type Activity,
  CURRENT_USER,
  DEMO_USERS,
  DEMO_GROUPS,
  INITIAL_EXPENSES,
  INITIAL_ACTIVITIES,
} from './mockData';

const STORAGE_KEYS = {
  USER: 'evenly_user',
  GROUPS: 'evenly_groups',
  EXPENSES: 'evenly_expenses',
  ACTIVITIES: 'evenly_activities',
};

// Initialize localStorage with demo data if not already set
function initializeStorage() {
  if (!localStorage.getItem(STORAGE_KEYS.USER)) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(CURRENT_USER));
  }
  if (!localStorage.getItem(STORAGE_KEYS.GROUPS)) {
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(DEMO_GROUPS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.EXPENSES)) {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(INITIAL_EXPENSES));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ACTIVITIES)) {
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(INITIAL_ACTIVITIES));
  }
}

initializeStorage();

export const api = {
  getCurrentUser: (): User => {
    initializeStorage();
    const stored = localStorage.getItem(STORAGE_KEYS.USER);
    return stored ? JSON.parse(stored) : CURRENT_USER;
  },

  updateCurrentUser: (updates: Partial<User>): User => {
    const current = api.getCurrentUser();
    const updated = { ...current, ...updates };
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updated));
    return updated;
  },

  getAllUsers: (): User[] => {
    return DEMO_USERS;
  },

  getGroups: (): Group[] => {
    initializeStorage();
    const stored = localStorage.getItem(STORAGE_KEYS.GROUPS);
    return stored ? JSON.parse(stored) : DEMO_GROUPS;
  },

  getGroupById: (id: string): Group | undefined => {
    const groups = api.getGroups();
    return groups.find((g) => g.id === id);
  },

  createGroup: (name: string, category: 'Trip' | 'Apartment' | 'Work' | 'Other', memberIds: string[]): Group => {
    const groups = api.getGroups();
    const members = DEMO_USERS.filter((u) => memberIds.includes(u.id));
    // Ensure current user is always included
    const currentUser = api.getCurrentUser();
    if (!members.find((m) => m.id === currentUser.id)) {
      members.push(currentUser);
    }

    const newGroup: Group = {
      id: `g_${Date.now()}`,
      name,
      category,
      members,
      createdAt: new Date().toISOString(),
      currency: 'INR',
    };

    const updated = [newGroup, ...groups];
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(updated));
    return newGroup;
  },

  getExpenses: (groupId?: string): Expense[] => {
    initializeStorage();
    const stored = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    const expenses: Expense[] = stored ? JSON.parse(stored) : INITIAL_EXPENSES;
    if (groupId) {
      return expenses.filter((e) => e.groupId === groupId);
    }
    return expenses;
  },

  addExpense: (expenseData: Omit<Expense, 'id' | 'createdAt'>): Expense => {
    const expenses = api.getExpenses();
    const newExpense: Expense = {
      ...expenseData,
      id: `e_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const updated = [newExpense, ...expenses];
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(updated));

    // Log activity
    const currentUser = api.getCurrentUser();
    const group = api.getGroupById(newExpense.groupId);
    api.addActivity({
      type: 'expense_added',
      description: `${currentUser.name} added "${newExpense.description}" (₹${(newExpense.amountPaise / 100).toLocaleString('en-IN')})`,
      amountPaise: newExpense.amountPaise,
      groupId: newExpense.groupId,
      groupName: group?.name || 'Group',
      userName: currentUser.name,
    });

    return newExpense;
  },

  deleteExpense: (id: string) => {
    const expenses = api.getExpenses();
    const updated = expenses.filter((e) => e.id !== id);
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(updated));
  },

  getActivities: (): Activity[] => {
    initializeStorage();
    const stored = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
    return stored ? JSON.parse(stored) : INITIAL_ACTIVITIES;
  },

  addActivity: (activity: Omit<Activity, 'id' | 'timestamp'>): Activity => {
    const activities = api.getActivities();
    const newActivity: Activity = {
      ...activity,
      id: `act_${Date.now()}`,
      timestamp: 'Just now',
    };
    const updated = [newActivity, ...activities.slice(0, 20)];
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(updated));
    return newActivity;
  },

  recordSettlement: (fromUserId: string, toUserId: string, amountPaise: number, groupId: string) => {
    const fromUser = DEMO_USERS.find((u) => u.id === fromUserId);
    const toUser = DEMO_USERS.find((u) => u.id === toUserId);
    const group = api.getGroupById(groupId);

    // Create a settlement expense
    api.addExpense({
      groupId,
      description: `Settlement: ${fromUser?.name || 'Payer'} paid ${toUser?.name || 'Receiver'}`,
      amountPaise,
      category: 'General',
      date: new Date().toISOString().split('T')[0],
      paidBy: [{ userId: fromUserId, amountPaise }],
      splits: [{ userId: toUserId, amountPaise }],
      splitType: 'exact',
      notes: 'Recorded via UPI settlement',
    });

    api.addActivity({
      type: 'settlement',
      description: `${fromUser?.name || 'Payer'} paid ${toUser?.name || 'Receiver'} ₹${(amountPaise / 100).toLocaleString('en-IN')} via UPI`,
      amountPaise,
      groupId,
      groupName: group?.name || 'Settlement',
      userName: fromUser?.name || 'User',
    });
  },

  resetDemoData: () => {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(CURRENT_USER));
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(DEMO_GROUPS));
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(INITIAL_EXPENSES));
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(INITIAL_ACTIVITIES));
  },
};
