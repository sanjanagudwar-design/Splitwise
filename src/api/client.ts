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
  FRIENDS: 'evenly_friends',
};

export function emitDataChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('evenly:data-changed'));
  }
}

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
  if (!localStorage.getItem(STORAGE_KEYS.FRIENDS)) {
    localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(DEMO_USERS.filter((u) => u.id !== CURRENT_USER.id)));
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

    emitDataChange();
    return updated;
  },

  getAllUsers: (): User[] => {
    initializeStorage();
    const current = api.getCurrentUser();
    const customFriends = safeGet<User[]>(STORAGE_KEYS.FRIENDS, []);
    const groups = api.getGroups();
    const map = new Map<string, User>();
    DEMO_USERS.forEach((u) => map.set(u.id, u));
    customFriends.forEach((u) => map.set(u.id, u));
    groups.forEach((g) => g.members.forEach((m) => map.set(m.id, m)));
    map.set(current.id, current);
    return Array.from(map.values());
  },

  getFriends: (): User[] => {
    const current = api.getCurrentUser();
    return api.getAllUsers().filter((u) => u.id !== current.id);
  },

  addFriend: (friendData: { name: string; email: string; upiId?: string }): User => {
    initializeStorage();
    const allUsers = api.getAllUsers();
    const cleanEmail = friendData.email.trim().toLowerCase();
    const existing = allUsers.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error(`${existing.name} (${existing.email}) is already in your friends list.`);
    }

    const colors = [
      'bg-teal-600',
      'bg-emerald-600',
      'bg-amber-600',
      'bg-orange-600',
      'bg-cyan-600',
      'bg-blue-600',
    ];
    const newFriend: User = {
      id: createId('u'),
      name: friendData.name.trim(),
      email: friendData.email.trim(),
      upiId:
        friendData.upiId?.trim() ||
        `${friendData.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@okaxis`,
      avatarColor: colors[Math.floor(Math.random() * colors.length)],
    };

    const stored = safeGet<User[]>(STORAGE_KEYS.FRIENDS, []);
    localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify([newFriend, ...stored]));
    emitDataChange();
    return newFriend;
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
    const allUsers = api.getAllUsers();
    const members = allUsers.filter((u) => memberIds.includes(u.id));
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
      simplifyDebts: true,
      createdAt: new Date().toISOString(),
      currency: 'INR',
    };

    const updated = [newGroup, ...groups];
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(updated));
    emitDataChange();
    return newGroup;
  },

  toggleGroupSimplifyDebts: (groupId: string): Group => {
    const groups = api.getGroups();
    const nextGroups = groups.map((g) =>
      g.id === groupId ? { ...g, simplifyDebts: g.simplifyDebts === false ? true : false } : g
    );
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(nextGroups));
    const updated = nextGroups.find((g) => g.id === groupId);
    if (!updated) throw new Error('Group not found');
    emitDataChange();
    return updated;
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
    const group = newExpense.groupId === 'non_group' ? undefined : api.getGroupById(newExpense.groupId);
    const allUsers = api.getAllUsers();
    const payerName =
      allUsers.find((m) => m.id === newExpense.paidBy[0]?.userId)?.name || currentUser.name;
    const isSettlement = newExpense.description.toLowerCase().startsWith('settlement:');
    if (!isSettlement) {
      api.addActivity({
        type: 'expense_added',
        description: `${payerName} added "${newExpense.description}" (₹${(newExpense.amountPaise / 100).toLocaleString('en-IN')})`,
        amountPaise: newExpense.amountPaise,
        groupId: newExpense.groupId,
        groupName: group?.name || 'Non-group',
        userName: payerName,
      });
    }

    emitDataChange();
    return newExpense;
  },

  updateExpense: (
    id: string,
    updates: Partial<Omit<Expense, 'id' | 'createdAt'>>
  ): Expense => {
    const expenses = api.getExpenses();
    const idx = expenses.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('Expense not found');

    const updatedExpense: Expense = {
      ...expenses[idx],
      ...updates,
    };
    const nextExpenses = [...expenses];
    nextExpenses[idx] = updatedExpense;
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(nextExpenses));

    const currentUser = api.getCurrentUser();
    const group =
      updatedExpense.groupId === 'non_group' ? undefined : api.getGroupById(updatedExpense.groupId);
    api.addActivity({
      type: 'expense_updated',
      description: `${currentUser.name} updated "${updatedExpense.description}" (₹${(updatedExpense.amountPaise / 100).toLocaleString('en-IN')})`,
      amountPaise: updatedExpense.amountPaise,
      groupId: updatedExpense.groupId,
      groupName: group?.name || 'Non-group',
      userName: currentUser.name,
    });

    emitDataChange();
    return updatedExpense;
  },

  addExpenseComment: (expenseId: string, text: string): Expense => {
    const clean = text.replace(/<[^>]*>?/gm, '').trim();
    if (!clean) throw new Error('Comment cannot be empty');
    const expenses = api.getExpenses();
    const idx = expenses.findIndex((e) => e.id === expenseId);
    if (idx === -1) throw new Error('Expense not found');

    const currentUser = api.getCurrentUser();
    const newComment = {
      id: createId('cmt'),
      userId: currentUser.id,
      userName: currentUser.name,
      text: clean,
      createdAt: new Date().toISOString(),
    };
    const updatedExpense: Expense = {
      ...expenses[idx],
      comments: [...(expenses[idx].comments || []), newComment],
    };
    const nextExpenses = [...expenses];
    nextExpenses[idx] = updatedExpense;
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(nextExpenses));
    emitDataChange();
    return updatedExpense;
  },

  deleteExpense: (id: string) => {
    const expenses = api.getExpenses();
    const updated = expenses.filter((e) => e.id !== id);
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(updated));
    emitDataChange();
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
    const group = groupId === 'non_group' ? undefined : api.getGroupById(groupId);
    const currentUser = api.getCurrentUser();
    const allUsers = api.getAllUsers();
    const findUser = (id: string) =>
      group?.members.find((u) => u.id === id) ||
      allUsers.find((u) => u.id === id) ||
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
      groupName: group?.name || 'Direct Settlement',
      userName: fromUser?.name || 'User',
    });
    emitDataChange();
  },

  resetDemoData: () => {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(CURRENT_USER));
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(DEMO_GROUPS));
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(INITIAL_EXPENSES));
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(INITIAL_ACTIVITIES));
    localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(DEMO_USERS.filter((u) => u.id !== CURRENT_USER.id)));
    emitDataChange();
  },
};
