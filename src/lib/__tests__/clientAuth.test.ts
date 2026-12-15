import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../api/client';
import { getGoogleClientId, saveGoogleClientId } from '../googleAuth';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

describe('googleAuth & per-user client workspaces', () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('window', {
      dispatchEvent: vi.fn(),
      localStorage: storage,
    });
  });

  it('validates Google OAuth Web Client ID format cleanly', () => {
    expect(() => saveGoogleClientId('')).toThrow(/apps\.googleusercontent\.com/);
    expect(() => saveGoogleClientId('not-a-google-id')).toThrow(/apps\.googleusercontent\.com/);

    const saved = saveGoogleClientId('  123456-abc.apps.googleusercontent.com  ');
    expect(saved).toBe('123456-abc.apps.googleusercontent.com');
    expect(getGoogleClientId()).toBe('123456-abc.apps.googleusercontent.com');
  });

  it('registers, authenticates, and rejects wrong passwords without demo fallback', async () => {
    const user = await api.registerEmailAccount('Asha Rao', 'asha@example.com', 'secret123');
    expect(user.email).toBe('asha@example.com');
    expect(user.authProvider).toBe('email');

    await expect(api.registerEmailAccount('Asha', 'asha@example.com', 'secret123')).rejects.toThrow(
      /already exists/
    );

    await expect(api.authenticateEmailAccount('asha@example.com', 'wrongpass')).rejects.toThrow(
      /Incorrect password/
    );

    await expect(api.authenticateEmailAccount('missing@example.com', 'secret123')).rejects.toThrow(
      /No account found/
    );

    const loggedIn = await api.authenticateEmailAccount('asha@example.com', 'secret123');
    expect(loggedIn.id).toBe(user.id);
  });

  it('upserts real Google OAuth profiles and blocks password login for Google-only accounts', async () => {
    const googleUser = api.upsertGoogleAccount({
      sub: '998877',
      name: 'Sanjana Gudwar',
      email: 'sanjana@gmail.com',
      picture: 'https://lh3.googleusercontent.com/a/avatar.png',
      email_verified: true,
    });

    expect(googleUser.id).toBe('google_998877');
    expect(googleUser.avatarUrl).toBe('https://lh3.googleusercontent.com/a/avatar.png');
    expect(googleUser.authProvider).toBe('google');

    await expect(api.authenticateEmailAccount('sanjana@gmail.com', 'secret123')).rejects.toThrow(
      /Continue with Google/
    );
  });

  it('isolates groups, friends, and expenses cleanly per signed-in user', async () => {
    await api.registerEmailAccount('User One', 'one@example.com', 'pass123');
    const friend = api.addFriend({ name: 'Riya', email: 'riya@example.com' });
    api.createGroup('One Trip', 'Trip', [friend.id]);
    expect(api.getGroups()).toHaveLength(1);
    expect(api.getFriends()).toHaveLength(1);

    // Switch to second user -> starts cleanly empty
    await api.registerEmailAccount('User Two', 'two@example.com', 'pass123');
    expect(api.getGroups()).toHaveLength(0);
    expect(api.getFriends()).toHaveLength(0);
    expect(api.getExpenses()).toHaveLength(0);
  });

  it('persists activity history across edits, deletes, logout, and re-login', async () => {
    const user = await api.registerEmailAccount('Meera', 'meera@example.com', 'pass123');
    const friend = api.addFriend({ name: 'Kabir', email: 'kabir@example.com' });
    const group = api.createGroup('Pune Flat', 'Apartment', [friend.id]);
    const exp = api.addExpense({
      groupId: group.id,
      description: 'WiFi Bill',
      amountPaise: 100000,
      category: 'Utilities',
      date: '2026-12-15',
      paidBy: [{ userId: user.id, amountPaise: 100000 }],
      splits: [
        { userId: user.id, amountPaise: 50000 },
        { userId: friend.id, amountPaise: 50000 },
      ],
      splitType: 'equal',
    });
    api.updateExpense(exp.id, { description: 'Airtel WiFi Bill' });
    api.deleteExpense(exp.id);

    api.clearSession();
    await api.authenticateEmailAccount('meera@example.com', 'pass123');

    const types = api.getActivities().map((a) => a.type);
    expect(types).toContain('group_created');
    expect(types).toContain('expense_added');
    expect(types).toContain('expense_updated');
    expect(types).toContain('expense_deleted');
  });
});
