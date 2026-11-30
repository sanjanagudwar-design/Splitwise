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

function safeGet<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch {
    return fallback;
  }
}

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
    return safeGet<User>(STORAGE_KEYS.USER, CURRENT_USER);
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
    return safeGet<Group[]>(STORAGE_KEYS.GROUPS, DEMO_GROUPS);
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

  addMemberToGroup: (
    groupId: string,
    memberData: { name: string; email: string; upiId?: string; phone?: string }
  ): Group => {
    const groups = api.getGroups();
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const colors = [
      'bg-indigo-600',
      'bg-emerald-600',
      'bg-amber-600',
      'bg-purple-600',
      'bg-rose-600',
      'bg-cyan-600',
      'bg-blue-600',
      'bg-teal-600',
      'bg-violet-600',
      'bg-orange-600',
    ];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const newMember: User = {
      id: `u_${Date.now()}`,
      name: memberData.name.trim(),
      email: memberData.email.trim(),
      upiId: memberData.upiId?.trim() || `${memberData.name.toLowerCase().replace(/\s+/g, '')}@okaxis`,
      phone: memberData.phone?.trim(),
      avatarColor: randomColor,
    };

    group.members.push(newMember);
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups));

    api.addActivity({
      type: 'expense_added',
      description: `${newMember.name} joined ${group.name}`,
      amountPaise: 0,
      groupId: group.id,
      groupName: group.name,
      userName: newMember.name,
    });

    return group;
  },

  updateGroupMember: (
    groupId: string,
    memberId: string,
    updates: Partial<User>
  ): Group => {
    const groups = api.getGroups();
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const memberIdx = group.members.findIndex((m) => m.id === memberId);
    if (memberIdx === -1) throw new Error('Member not found');

    group.members[memberIdx] = { ...group.members[memberIdx], ...updates };
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups));
    return group;
  },

  removeMemberFromGroup: (
    groupId: string,
    memberId: string
  ): { success: boolean; error?: string } => {
    const groups = api.getGroups();
    const group = groups.find((g) => g.id === groupId);
    if (!group) return { success: false, error: 'Group not found' };

    // Check if member is involved in unpaid group expenses
    const expenses = api.getExpenses(groupId);
    const hasUnsettled = expenses.some(
      (e) =>
        e.paidBy.some((p) => p.userId === memberId) ||
        e.splits.some((s) => s.userId === memberId)
    );

    if (hasUnsettled) {
      return {
        success: false,
        error: 'Cannot remove member with recorded group expenses or active balances. Please settle their dues first.',
      };
    }

    group.members = group.members.filter((m) => m.id !== memberId);
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups));
    return { success: true };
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
