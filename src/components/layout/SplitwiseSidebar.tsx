import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import {
  LayoutDashboard,
  Clock,
  Receipt,
  PieChart,
  Tag,
  User as UserIcon,
  Plus,
  X,
  Check,
  Send,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../api/client';
import { useEvenlyData } from '../../lib/useEvenlyData';
import { getFriendBalances } from '../../lib/balanceUtils';
import { formatCurrency } from '../../lib/formatters';

export const SplitwiseSidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, groups, expenses, friends } = useEvenlyData();

  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupCategory, setGroupCategory] = useState<'Trip' | 'Apartment' | 'Work' | 'Other'>('Trip');

  const [showFriendModal, setShowFriendModal] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [friendEmail, setFriendEmail] = useState('');
  const [friendUpi, setFriendUpi] = useState('');
  const [friendError, setFriendError] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteSent, setInviteSent] = useState(false);

  const friendSummaries = getFriendBalances(currentUser.id, expenses, groups, friends);
  const friendBalMap = new Map(friendSummaries.map((s) => [s.friend.id, s.netPaise]));

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const memberIds = friends.slice(0, 3).map((f) => f.id);
    const created = api.createGroup(groupName.trim(), groupCategory, memberIds);
    setGroupName('');
    setShowGroupModal(false);
    navigate(`/group/${created.id}`);
  };

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim() || !friendEmail.trim()) return;
    try {
      const added = api.addFriend({
        name: friendName.trim(),
        email: friendEmail.trim(),
        upiId: friendUpi.trim() || undefined,
      });
      setFriendName('');
      setFriendEmail('');
      setFriendUpi('');
      setFriendError(null);
      setShowFriendModal(false);
      navigate(`/friend/${added.id}`);
    } catch (err: unknown) {
      setFriendError(err instanceof Error ? err.message : 'Could not add friend');
    }
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviteSent(true);
    setInviteEmail('');
    setTimeout(() => setInviteSent(false), 3000);
  };

  const mainLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/history', label: 'Recent activity', icon: Clock },
    { to: '/expenses', label: 'All expenses', icon: Receipt },
    { to: '/insights', label: 'Charts & analytics', icon: PieChart },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-56 shrink-0 space-y-5 text-xs select-none">
      {/* Primary Navigation Links (Splitwise Style) */}
      <nav className="space-y-0.5">
        {mainLinks.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              id={item.to === '/dashboard' ? 'tour-summary-nav' : undefined}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg font-semibold border-l-4 transition-colors ${
                active
                  ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E] font-bold'
                  : 'border-transparent text-muted hover:text-text hover:bg-card'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#0F766E]' : 'text-muted'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* GROUPS SECTION */}
      <div className="space-y-1.5">
        <div className="px-2 py-1 bg-card border border-border rounded-md flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
            Groups
          </span>
          <button
            type="button"
            onClick={() => setShowGroupModal(true)}
            className="text-[10px] font-bold text-[#0F766E] hover:underline flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" />
            <span>add</span>
          </button>
        </div>

        <div className="space-y-0.5 max-h-48 overflow-y-auto pr-0.5">
          {groups.map((g) => {
            const active = location.pathname === `/group/${g.id}`;
            return (
              <Link
                key={g.id}
                to={`/group/${g.id}`}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border-l-4 transition-colors truncate ${
                  active
                    ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E] font-bold'
                    : 'border-transparent text-muted hover:text-text hover:bg-card'
                }`}
              >
                <Tag className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{g.name}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* FRIENDS SECTION */}
      <div className="space-y-1.5">
        <div className="px-2 py-1 bg-card border border-border rounded-md flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
            Friends
          </span>
          <button
            type="button"
            onClick={() => {
              setFriendError(null);
              setShowFriendModal(true);
            }}
            className="text-[10px] font-bold text-[#0F766E] hover:underline flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" />
            <span>add</span>
          </button>
        </div>

        <div className="space-y-0.5 max-h-60 overflow-y-auto pr-0.5">
          {friends.map((f) => {
            const active = location.pathname === `/friend/${f.id}`;
            const net = friendBalMap.get(f.id) || 0;
            return (
              <Link
                key={f.id}
                to={`/friend/${f.id}`}
                className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border-l-4 transition-colors ${
                  active
                    ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E] font-bold'
                    : 'border-transparent text-muted hover:text-text hover:bg-card'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <UserIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{f.name}</span>
                </div>
                {net !== 0 && (
                  <span
                    className={`font-mono text-[10px] font-bold shrink-0 ${
                      net > 0 ? 'text-[#16A34A]' : 'text-[#EA580C]'
                    }`}
                  >
                    {net > 0 ? '+' : '-'}
                    {formatCurrency(Math.abs(net) / 100)}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Invite Friends Mini Box (Signature Splitwise Widget) */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="px-3 py-1.5 bg-[#0F766E] text-white font-bold text-[11px]">
          Invite friends
        </div>
        <form onSubmit={handleInvite} className="p-2.5 space-y-2">
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Enter an email address"
            className="w-full px-2.5 py-1.5 rounded-lg border border-border bg-bg text-text text-[11px] focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button
            type="submit"
            className="w-full py-1.5 rounded-lg bg-bg hover:bg-primary hover:text-white border border-border text-text font-bold text-[11px] transition-colors flex items-center justify-center gap-1"
          >
            <Send className="w-3 h-3" />
            <span>Send invite</span>
          </button>
          {inviteSent && (
            <p className="text-[10px] text-[#16A34A] font-bold flex items-center gap-1">
              <Check className="w-3 h-3" /> Invite link sent!
            </p>
          )}
        </form>
      </div>

      {/* Create Group Modal */}
      {showGroupModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowGroupModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-card border border-border rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="px-5 py-3.5 bg-[#0F766E] text-white flex items-center justify-between">
                <h3 className="font-bold text-sm">Start a new group</h3>
                <button type="button" onClick={() => setShowGroupModal(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateGroup} className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block font-bold uppercase text-muted mb-1">Group Name *</label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g. Manali Trip, Flat 402"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-muted mb-1">Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Trip', 'Apartment', 'Work', 'Other'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setGroupCategory(cat)}
                        className={`py-2 rounded-xl border font-bold ${
                          groupCategory === cat
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-bg text-muted'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowGroupModal(false)}
                    className="px-4 py-2 rounded-xl text-muted font-semibold"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary text-xs !py-2 !px-4">
                    Save group
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Add Friend Modal */}
      {showFriendModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowFriendModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-card border border-border rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="px-5 py-3.5 bg-[#0F766E] text-white flex items-center justify-between">
                <h3 className="font-bold text-sm">Add a friend</h3>
                <button type="button" onClick={() => setShowFriendModal(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleAddFriend} className="p-5 space-y-3.5 text-xs">
                {friendError && (
                  <div className="p-2.5 rounded-xl bg-danger/10 border border-danger/20 text-danger font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{friendError}</span>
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
                  <label className="block font-bold uppercase text-muted mb-1">Email Address *</label>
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
                    onClick={() => setShowFriendModal(false)}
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
    </aside>
  );
};
