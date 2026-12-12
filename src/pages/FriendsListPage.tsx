import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { UserPlus, Search, CheckCircle2, X, AlertCircle, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { useEvenlyData } from '../lib/useEvenlyData';
import { getFriendBalances, getUserOverallBalance } from '../lib/balanceUtils';
import { formatCurrency } from '../lib/formatters';

export const FriendsListPage: React.FC = () => {
  const { user } = useAuth();
  const { currentUser, groups, expenses, friends } = useEvenlyData();
  const [search, setSearch] = useState('');
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [friendEmail, setFriendEmail] = useState('');
  const [friendUpi, setFriendUpi] = useState('');
  const [err, setErr] = useState<string | null>(null);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const summaries = getFriendBalances(currentUser.id, expenses, groups, friends);
  const { netPaise } = getUserOverallBalance(currentUser.id, expenses, groups, friends);

  const filtered = summaries.filter((s) =>
    s.friend.name.toLowerCase().includes(search.toLowerCase()) ||
    s.friend.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim() || !friendEmail.trim()) return;
    try {
      api.addFriend({
        name: friendName.trim(),
        email: friendEmail.trim(),
        upiId: friendUpi.trim() || undefined,
      });
      setFriendName('');
      setFriendEmail('');
      setFriendUpi('');
      setErr(null);
      setShowAddFriend(false);
    } catch (eObj: unknown) {
      setErr(eObj instanceof Error ? eObj.message : 'Failed to add friend');
    }
  };

  return (
    <div>
      {/* Splitwise Android & Web Friends Overall Banner */}
      <div className="px-4 py-3.5 bg-[#EEEEEE] dark:bg-slate-800/80 border-b border-[#DDDDDD] dark:border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-muted">
            {netPaise > 0 ? (
              <>
                Overall, you are owed{' '}
                <span className="font-mono font-black text-[#16A34A]">
                  {formatCurrency(netPaise / 100)}
                </span>
              </>
            ) : netPaise < 0 ? (
              <>
                Overall, you owe{' '}
                <span className="font-mono font-black text-[#EA580C]">
                  {formatCurrency(Math.abs(netPaise) / 100)}
                </span>
              </>
            ) : (
              'Overall, you are all settled up!'
            )}
          </p>
          <h1 className="text-xl font-bold text-text">Friends</h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setErr(null);
            setShowAddFriend(true);
          }}
          className="px-3 py-1.5 rounded-[4px] bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-[13px] font-medium border-b-2 border-[#115E59] transition-colors flex items-center gap-1.5"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Add friend</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-3 border-b border-[#EEEEEE] dark:border-border">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends by name or email..."
            className="w-full pl-8 pr-3 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card text-xs sm:text-sm focus:outline-none focus:border-[#0F766E]"
          />
        </div>
      </div>

      {/* Friends Balance List */}
      <div className="divide-y divide-border">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-muted space-y-2">
            <CheckCircle2 className="w-8 h-8 text-muted mx-auto opacity-50" />
            <p>
              {friends.length === 0
                ? 'No friends yet — click “Add friend” above to add your first contact.'
                : 'No friends match your search.'}
            </p>
          </div>
        ) : (
          filtered.map((item) => (
            <Link
              key={item.friend.id}
              to={`/friend/${item.friend.id}`}
              className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-bg/60 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-full ${item.friend.avatarColor || 'bg-primary'} text-white text-xs font-bold flex items-center justify-center uppercase shrink-0`}
                >
                  {item.friend.name.slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-text truncate">{item.friend.name}</h3>
                  <p className="text-[11px] text-muted truncate font-mono">
                    {item.friend.upiId || item.friend.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right">
                  {item.netPaise === 0 ? (
                    <span className="text-xs text-muted font-medium">settled up</span>
                  ) : (
                    <>
                      <span
                        className={`block text-[10px] font-bold ${
                          item.netPaise > 0 ? 'text-[#16A34A]' : 'text-[#EA580C]'
                        }`}
                      >
                        {item.netPaise > 0 ? 'owes you' : 'you owe'}
                      </span>
                      <span
                        className={`text-sm font-mono font-black ${
                          item.netPaise > 0 ? 'text-[#16A34A]' : 'text-[#EA580C]'
                        }`}
                      >
                        {formatCurrency(Math.abs(item.netPaise) / 100)}
                      </span>
                    </>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-muted" />
              </div>
            </Link>
          ))
        )}
      </div>

      {showAddFriend &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowAddFriend(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-card border border-border rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="px-5 py-3.5 bg-[#0F766E] text-white flex items-center justify-between">
                <h3 className="font-bold text-sm">Add a friend</h3>
                <button type="button" onClick={() => setShowAddFriend(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleAddFriend} className="p-5 space-y-3.5 text-xs">
                {err && (
                  <div className="p-2.5 rounded-xl bg-danger/10 text-danger font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{err}</span>
                  </div>
                )}
                <div>
                  <label className="block font-bold uppercase text-muted mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={friendName}
                    onChange={(e) => setFriendName(e.target.value)}
                    placeholder="e.g. Aarav Joshi"
                    className="w-full px-3.5 py-2 rounded-xl border border-border bg-bg text-text text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-muted mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={friendEmail}
                    onChange={(e) => setFriendEmail(e.target.value)}
                    placeholder="aarav@example.com"
                    className="w-full px-3.5 py-2 rounded-xl border border-border bg-bg text-text text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-muted mb-1">UPI ID (Optional)</label>
                  <input
                    type="text"
                    value={friendUpi}
                    onChange={(e) => setFriendUpi(e.target.value)}
                    placeholder="aarav@okaxis"
                    className="w-full px-3.5 py-2 rounded-xl border border-border bg-bg text-text text-sm font-mono"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddFriend(false)}
                    className="px-4 py-2 rounded-xl text-muted font-semibold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary text-xs !py-2 !px-4">
                    Add friend
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
