import {
  type Group,
  type Expense,
  type User,
  type Activity,
} from './mockData';
import type { GoogleUserProfile } from '../lib/googleAuth';

interface StoredAccount extends User {
  passwordHash?: string;
}

const STORAGE_KEYS = {
  USER: 'evenly_user',
  ACCOUNTS: 'evenly_accounts',
  GROUPS_PREFIX: 'evenly_groups_',
  EXPENSES_PREFIX: 'evenly_expenses_',
  ACTIVITIES_PREFIX: 'evenly_activities_',
  FRIENDS_PREFIX: 'evenly_friends_',
};

const AVATAR_COLORS = [
  'bg-teal-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-orange-600',
  'bg-cyan-600',
  'bg-blue-600',
];

const FALLBACK_GUEST: User = {
  id: 'guest',
  name: 'Guest',
  email: '',
  avatarColor: 'bg-teal-600',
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

async function hashPassword(password: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(`evenly_v1:${password}`);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below when SubtleCrypto is unavailable
  }
  let h = 2166136261;
  for (let i = 0; i < password.length; i += 1) {
    h ^= password.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

function getActiveUserId(): string {
  const user = safeGet<User | null>(STORAGE_KEYS.USER, null);
  return user?.id || 'guest';
}

function scopedKey(prefix: string, userId?: string): string {
  return `${prefix}${userId || getActiveUserId()}`;
}

function getAccounts(): StoredAccount[] {
  return safeGet<StoredAccount[]>(STORAGE_KEYS.ACCOUNTS, []);
}

function saveAccounts(accounts: StoredAccount[]): void {
  localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
}

function toPublicUser(account: StoredAccount): User {
  const { passwordHash: _ignored, ...user } = account;
  return user;
}

export const api = {
  getCurrentUser: (): User => {
    return safeGet<User>(STORAGE_KEYS.USER, FALLBACK_GUEST);
  },

  registerEmailAccount: async (name: string, email: string, password: string): Promise<User> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const accounts = getAccounts();
    const existing = accounts.find((a) => a.email.toLowerCase() === cleanEmail);

    if (existing) {
      if (existing.authProvider === 'google' && !existing.passwordHash) {
        throw new Error('This email is registered with Google Sign-In. Please click "Continue with Google".');
      }
      throw new Error('An account with this email already exists. Please log in instead.');
    }

    const passwordHash = await hashPassword(password);
    const newAccount: StoredAccount = {
      id: createId('u'),
      name: cleanName,
      email: email.trim(),
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      authProvider: 'email',
      upiId: `${cleanEmail.split('@')[0]}@okaxis`,
      passwordHash,
    };

    saveAccounts([newAccount, ...accounts]);
    const publicUser = toPublicUser(newAccount);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(publicUser));
    emitDataChange();
    return publicUser;
  },

  authenticateEmailAccount: async (email: string, password: string): Promise<User> => {
    const cleanEmail = email.trim().toLowerCase();
    const accounts = getAccounts();
    const existing = accounts.find((a) => a.email.toLowerCase() === cleanEmail);

    if (!existing) {
      throw new Error('No account found with that email. Please Sign up or Continue with Google.');
    }
    if (existing.authProvider === 'google' && !existing.passwordHash) {
      throw new Error('This account uses Google Sign-In. Please click "Continue with Google".');
    }

    const passwordHash = await hashPassword(password);
    if (existing.passwordHash !== passwordHash) {
      throw new Error('Incorrect password. Please try again.');
    }

    const publicUser = toPublicUser(existing);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(publicUser));
    emitDataChange();
    return publicUser;
  },

  upsertGoogleAccount: (profile: GoogleUserProfile): User => {
    const cleanEmail = profile.email.trim().toLowerCase();
    const googleId = `google_${profile.sub}`;
    const accounts = getAccounts();
    const existingIdx = accounts.findIndex(
      (a) => a.id === googleId || a.email.toLowerCase() === cleanEmail
    );

    let savedAccount: StoredAccount;
    if (existingIdx >= 0) {
      savedAccount = {
        ...accounts[existingIdx],
        name: profile.name || accounts[existingIdx].name,
        email: profile.email,
        avatarUrl: profile.picture || accounts[existingIdx].avatarUrl,
        authProvider: 'google',
      };
      const next = [...accounts];
      next[existingIdx] = savedAccount;
      saveAccounts(next);
    } else {
      savedAccount = {
        id: googleId,
        name: profile.name,
        email: profile.email,
        avatarColor: 'bg-[#0F766E]',
        avatarUrl: profile.picture,
        authProvider: 'google',
        upiId: `${cleanEmail.split('@')[0]}@okaxis`,
      };
      saveAccounts([savedAccount, ...accounts]);
    }

    const publicUser = toPublicUser(savedAccount);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(publicUser));
    emitDataChange();
    return publicUser;
  },

  clearSession: (): void => {
    localStorage.removeItem(STORAGE_KEYS.USER);
    emitDataChange();
  },

  updateCurrentUser: (updates: Partial<User>): User => {
    const current = api.getCurrentUser();
    const updated = { ...current, ...updates };
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updated));

    // Persist profile changes back to accounts registry
    const accounts = getAccounts();
    const accIdx = accounts.findIndex((a) => a.id === updated.id);
    if (accIdx >= 0) {
      accounts[accIdx] = { ...accounts[accIdx], ...updates };
      saveAccounts(accounts);
    }

    // Propagate user profile updates into group member snapshots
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
      localStorage.setItem(scopedKey(STORAGE_KEYS.GROUPS_PREFIX), JSON.stringify(nextGroups));
    }

    emitDataChange();
    return updated;
  },

  getAllUsers: (): User[] => {
    const current = api.getCurrentUser();
    const customFriends = safeGet<User[]>(scopedKey(STORAGE_KEYS.FRIENDS_PREFIX), []);
    const groups = api.getGroups();
    const map = new Map<string, User>();
    customFriends.forEach((u) => map.set(u.id, u));
    groups.forEach((g) => g.members.forEach((m) => map.set(m.id, m)));
    if (current.id !== 'guest') {
      map.set(current.id, current);
    }
    return Array.from(map.values());
  },

  getFriends: (): User[] => {
    const current = api.getCurrentUser();
    return api.getAllUsers().filter((u) => u.id !== current.id);
  },

  addFriend: (friendData: { name: string; email: string; upiId?: string }): User => {
    const allUsers = api.getAllUsers();
    const cleanEmail = friendData.email.trim().toLowerCase();
    const existing = allUsers.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error(`${existing.name} (${existing.email}) is already in your friends list.`);
    }

    const newFriend: User = {
      id: createId('u'),
      name: friendData.name.trim(),
      email: friendData.email.trim(),
      upiId:
        friendData.upiId?.trim() ||
        `${friendData.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@okaxis`,
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    };

    const key = scopedKey(STORAGE_KEYS.FRIENDS_PREFIX);
    const stored = safeGet<User[]>(key, []);
    localStorage.setItem(key, JSON.stringify([newFriend, ...stored]));
    emitDataChange();
    return newFriend;
  },

  getGroups: (): Group[] => {
    return safeGet<Group[]>(scopedKey(STORAGE_KEYS.GROUPS_PREFIX), []);
  },

  getGroupById: (id: string): Group | undefined => {
    const groups = api.getGroups();
    return groups.find((g) => g.id === id);
  },

  createGroup: (name: string, category: 'Trip' | 'Apartment' | 'Work' | 'Other', memberIds: string[]): Group => {
    const groups = api.getGroups();
    const allUsers = api.getAllUsers();
    const members = allUsers.filter((u) => memberIds.includes(u.id));
    const currentUser = api.getCurrentUser();
    if (currentUser.id !== 'guest' && !members.find((m) => m.id === currentUser.id)) {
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
    localStorage.setItem(scopedKey(STORAGE_KEYS.GROUPS_PREFIX), JSON.stringify(updated));

    api.addActivity({
      type: 'group_created',
      description: `${currentUser.name} created group "${newGroup.name}"`,
      amountPaise: 0,
      groupId: newGroup.id,
      groupName: newGroup.name,
      userName: currentUser.name,
    });

    emitDataChange();
    return newGroup;
  },

  toggleGroupSimplifyDebts: (groupId: string): Group => {
    const groups = api.getGroups();
    const nextGroups = groups.map((g) =>
      g.id === groupId ? { ...g, simplifyDebts: g.simplifyDebts === false ? true : false } : g
    );
    localStorage.setItem(scopedKey(STORAGE_KEYS.GROUPS_PREFIX), JSON.stringify(nextGroups));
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

    const randomColor = memberData.avatarColor || AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const newMember: User = {
      id: memberData.id || createId('u'),
      name: memberData.name.trim(),
      email: memberData.email.trim(),
      upiId: memberData.upiId?.trim() || `${memberData.name.toLowerCase().replace(/\s+/g, '')}@okaxis`,
      phone: memberData.phone?.trim(),
      avatarColor: randomColor,
    };

    group.members.push(newMember);
    localStorage.setItem(scopedKey(STORAGE_KEYS.GROUPS_PREFIX), JSON.stringify(groups));

    // Also add into friends directory if not already saved
    const friendsKey = scopedKey(STORAGE_KEYS.FRIENDS_PREFIX);
    const friends = safeGet<User[]>(friendsKey, []);
    if (!friends.some((f) => f.id === newMember.id || f.email.toLowerCase() === cleanEmail)) {
      localStorage.setItem(friendsKey, JSON.stringify([newMember, ...friends]));
    }

    api.addActivity({
      type: 'member_added',
      description: `${newMember.name} joined ${group.name}`,
      amountPaise: 0,
      groupId: group.id,
      groupName: group.name,
      userName: newMember.name,
    });

    emitDataChange();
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
    localStorage.setItem(scopedKey(STORAGE_KEYS.GROUPS_PREFIX), JSON.stringify(groups));
    emitDataChange();
    return group;
  },

  removeMemberFromGroup: (
    groupId: string,
    memberId: string
  ): { success: boolean; error?: string } => {
    const groups = api.getGroups();
    const group = groups.find((g) => g.id === groupId);
    if (!group) return { success: false, error: 'Group not found' };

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
    localStorage.setItem(scopedKey(STORAGE_KEYS.GROUPS_PREFIX), JSON.stringify(groups));
    emitDataChange();
    return { success: true };
  },

  getExpenses: (groupId?: string): Expense[] => {
    const expenses = safeGet<Expense[]>(scopedKey(STORAGE_KEYS.EXPENSES_PREFIX), []);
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
    localStorage.setItem(scopedKey(STORAGE_KEYS.EXPENSES_PREFIX), JSON.stringify(updated));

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
    localStorage.setItem(scopedKey(STORAGE_KEYS.EXPENSES_PREFIX), JSON.stringify(nextExpenses));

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
    localStorage.setItem(scopedKey(STORAGE_KEYS.EXPENSES_PREFIX), JSON.stringify(nextExpenses));
    emitDataChange();
    return updatedExpense;
  },

  deleteExpense: (id: string) => {
    const expenses = api.getExpenses();
    const target = expenses.find((e) => e.id === id);
    const updated = expenses.filter((e) => e.id !== id);
    localStorage.setItem(scopedKey(STORAGE_KEYS.EXPENSES_PREFIX), JSON.stringify(updated));

    if (target) {
      const currentUser = api.getCurrentUser();
      const group = target.groupId === 'non_group' ? undefined : api.getGroupById(target.groupId);
      api.addActivity({
        type: 'expense_deleted',
        description: `${currentUser.name} deleted "${target.description}" (₹${(target.amountPaise / 100).toLocaleString('en-IN')})`,
        amountPaise: target.amountPaise,
        groupId: target.groupId,
        groupName: group?.name || 'Non-group',
        userName: currentUser.name,
      });
    }

    emitDataChange();
  },

  getActivities: (): Activity[] => {
    return safeGet<Activity[]>(scopedKey(STORAGE_KEYS.ACTIVITIES_PREFIX), []);
  },

  addActivity: (activity: Omit<Activity, 'id' | 'timestamp'>): Activity => {
    const activities = api.getActivities();
    const nowIso = new Date().toISOString();
    const newActivity: Activity = {
      ...activity,
      id: createId('act'),
      createdAt: nowIso,
      timestamp: nowIso.split('T')[0],
    };
    const updated = [newActivity, ...activities.slice(0, 499)];
    localStorage.setItem(scopedKey(STORAGE_KEYS.ACTIVITIES_PREFIX), JSON.stringify(updated));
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
};
