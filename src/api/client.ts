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

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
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

    // Propagate user profile updates (e.g. name, upiId) into group member snapshots
    const groups = api.getGroups();
    let changed = false;
    const nextGroups = groups.map((g) => {
      const hasMember = g.members.some((m) => m.id === updated.id);
      if (!hasMember) return g;
      changed = true;
      return {
        ...g,
        members: g.members.map((m) => (m.id === updated.id ? { ...m, ...updates } : m)),
      };
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(nextGroups));
    }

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
      id: createId('g'),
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
    memberData: { id?: string; name: string; email: string; upiId?: string; phone?: string; avatarColor?: string }
  ): Group => {
    const groups = api.getGroups();
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const cleanEmail = memberData.email.trim().toLowerCase();
    const duplicate = group.members.find(
      (m) => (memberData.id && m.id === memberData.id) || m.email.toLowerCase() === cleanEmail
    );
    if (duplicate) {
      throw new Error(`${duplicate.name} is already a member of ${group.name}.`);
    }

    const colors = [
      'bg-teal-600',
      'bg-emerald-600',
      'bg-amber-600',
      'bg-orange-600',
      'bg-rose-600',
      'bg-cyan-600',
      'bg-blue-600',
      'bg-slate-600',
    ];
    const randomColor = memberData.avatarColor || colors[Math.floor(Math.random() * colors.length)];

    const newMember: User = {
      id: memberData.id || createId('u'),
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
      id: createId('e'),
      createdAt: new Date().toISOString(),
    };

    const updated = [newExpense, ...expenses];
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(updated));

    // Log activity
    const currentUser = api.getCurrentUser();
    const group = api.getGroupById(newExpense.groupId);
    const payerName =
      group?.members.find((m) => m.id === newExpense.paidBy[0]?.userId)?.name || currentUser.name;
    const isSettlement = newExpense.description.toLowerCase().startsWith('settlement:');
    if (!isSettlement) {
      api.addActivity({
        type: 'expense_added',
        description: `${payerName} added "${newExpense.description}" (₹${(newExpense.amountPaise / 100).toLocaleString('en-IN')})`,
        amountPaise: newExpense.amountPaise,
        groupId: newExpense.groupId,
        groupName: group?.name || 'Group',
        userName: payerName,
      });
    }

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
      id: createId('act'),
      timestamp: 'Just now',
    };
    const updated = [newActivity, ...activities.slice(0, 20)];
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(updated));
    return newActivity;
  },

  recordSettlement: (fromUserId: string, toUserId: string, amountPaise: number, groupId: string) => {
    if (!Number.isFinite(amountPaise) || amountPaise <= 0) return;
    const group = api.getGroupById(groupId);
    const currentUser = api.getCurrentUser();
    const findUser = (id: string) =>
      group?.members.find((u) => u.id === id) ||
      DEMO_USERS.find((u) => u.id === id) ||
      (currentUser.id === id ? currentUser : undefined);

    const fromUser = findUser(fromUserId);
    const toUser = findUser(toUserId);

    // Create a settlement expense
    api.addExpense({
      groupId,
      description: `Settlement: ${fromUser?.name || 'Payer'} paid ${toUser?.name || 'Receiver'}`,
      amountPaise: Math.round(amountPaise),
      category: 'General',
      date: new Date().toISOString().split('T')[0],
      paidBy: [{ userId: fromUserId, amountPaise: Math.round(amountPaise) }],
      splits: [{ userId: toUserId, amountPaise: Math.round(amountPaise) }],
      splitType: 'exact',
      notes: 'Recorded via UPI settlement',
    });

    api.addActivity({
      type: 'settlement',
      description: `${fromUser?.name || 'Payer'} paid ${toUser?.name || 'Receiver'} ₹${(Math.round(amountPaise) / 100).toLocaleString('en-IN')} via UPI`,
      amountPaise: Math.round(amountPaise),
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
