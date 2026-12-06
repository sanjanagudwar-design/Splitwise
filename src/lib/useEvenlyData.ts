import { useEffect, useState } from 'react';
import { api } from '../api/client';

/**
 * Subscribes to `evenly:data-changed` and returns live snapshot of groups, expenses, friends, and activities.
 */
export function useEvenlyData() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const onChange = () => setTick((t) => t + 1);
    window.addEventListener('evenly:data-changed', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener('evenly:data-changed', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);

  // Reading inside render guarantees fresh view on every data-changed tick
  void tick;
  const currentUser = api.getCurrentUser();
  const groups = api.getGroups();
  const expenses = api.getExpenses();
  const friends = api.getFriends();
  const allUsers = api.getAllUsers();
  const activities = api.getActivities();

  return {
    currentUser,
    groups,
    expenses,
    friends,
    allUsers,
    activities,
    refresh: () => setTick((t) => t + 1),
  };
}
