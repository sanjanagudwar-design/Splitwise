import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import {
  Flag,
  List,
  Tag,
  User as UserIcon,
  Plus,
  X,
  Check,
  Send,
  AlertCircle,
  Search,
  BarChart3,
} from 'lucide-react';
import { api } from '../../api/client';
import { useEvenlyData } from '../../lib/useEvenlyData';

export const SplitwiseSidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { groups, friends } = useEvenlyData();

  const [filterText, setFilterText] = useState('');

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

  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(filterText.toLowerCase())
  );
  const filteredFriends = friends.filter((f) =>
    f.name.toLowerCase().includes(filterText.toLowerCase())
  );

  return (
    <aside className="hidden md:flex flex-col w-[190px] shrink-0 pt-3.5 space-y-3 text-[13px] select-none">
      {/* Classic Splitwise Left Top Navigation */}
      <nav className="space-y-0.5">
        <Link
          to="/dashboard"
          className={`flex items-center gap-2 px-2 py-1.5 border-l-[6px] transition-colors ${
            location.pathname === '/dashboard'
              ? 'border-[#0F766E] text-[#0F766E] font-bold'
              : 'border-transparent text-muted hover:text-text hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
          }`}
        >
          <span className="w-4 h-4 rounded-sm bg-[#0F766E] text-white text-[10px] font-black flex items-center justify-center leading-none shrink-0">
            =
          </span>
          <span>Dashboard</span>
        </Link>

        <Link
          to="/history"
          className={`flex items-center gap-2 px-2 py-1.5 border-l-[6px] transition-colors ${
            location.pathname === '/history'
              ? 'border-[#0F766E] text-[#0F766E] font-bold'
              : 'border-transparent text-muted hover:text-text hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
          }`}
        >
          <Flag className="w-3.5 h-3.5 shrink-0" />
          <span>Recent activity</span>
        </Link>

        <Link
          to="/expenses"
          className={`flex items-center gap-2 px-2 py-1.5 border-l-[6px] transition-colors ${
            location.pathname === '/expenses'
              ? 'border-[#0F766E] text-[#0F766E] font-bold'
              : 'border-transparent text-muted hover:text-text hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
          }`}
        >
          <List className="w-3.5 h-3.5 shrink-0" />
          <span>All expenses</span>
        </Link>

        <Link
          to="/insights"
          className={`flex items-center gap-2 px-2 py-1.5 border-l-[6px] transition-colors ${
            location.pathname === '/insights'
              ? 'border-[#0F766E] text-[#0F766E] font-bold'
              : 'border-transparent text-muted hover:text-text hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 shrink-0" />
          <span>Charts</span>
        </Link>
      </nav>

      {/* Filter by name (Classic Splitwise) */}
      <div className="relative px-0.5">
        <Search className="w-3 h-3 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter by name"
          className="w-full h-7 pl-6 pr-2 rounded-[3px] border border-[#CCCCCC] dark:border-border bg-card text-text text-xs placeholder:text-muted/80 focus:outline-none focus:border-[#0F766E]"
        />
      </div>

      {/* GROUPS HEADER + LIST */}
      <div className="space-y-0.5">
        <div className="px-2 py-0.5 bg-[#F6F6F6] dark:bg-slate-800/70 border-y border-[#EEEEEE] dark:border-border/60 flex items-center justify-between">
          <Link
            to="/groups"
            className="text-[11px] font-medium uppercase tracking-wide text-[#999999] hover:text-text"
          >
            Groups
          </Link>
          <button
            type="button"
            onClick={() => setShowGroupModal(true)}
            className="text-[11px] font-medium text-[#999999] hover:text-[#0F766E] flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" />
            <span>add</span>
          </button>
        </div>

        <div className="space-y-0.5 max-h-44 overflow-y-auto pt-0.5">
          {filteredGroups.length === 0 ? (
            <button
              type="button"
              onClick={() => setShowGroupModal(true)}
              className="w-full text-left px-2 py-1.5 text-[11px] text-muted italic hover:text-[#0F766E]"
            >
              {groups.length === 0 ? 'No groups yet — click + add' : 'No matching groups'}
            </button>
          ) : (
            filteredGroups.map((g) => {
              const active = location.pathname === `/group/${g.id}`;
              return (
                <Link
                  key={g.id}
                  to={`/group/${g.id}`}
                  className={`flex items-center gap-1.5 px-2 py-1 border-l-[6px] transition-colors truncate text-xs ${
                    active
                      ? 'border-[#0F766E] text-[#0F766E] font-bold'
                      : 'border-transparent text-muted hover:text-text hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <Tag className="w-3 h-3 shrink-0 opacity-70" />
                  <span className="truncate">{g.name}</span>
                </Link>
              );
            })
          )}
        </div>
      </div>

      {/* FRIENDS HEADER + LIST */}
      <div className="space-y-0.5">
        <div className="px-2 py-0.5 bg-[#F6F6F6] dark:bg-slate-800/70 border-y border-[#EEEEEE] dark:border-border/60 flex items-center justify-between">
          <Link
            to="/friends"
            className="text-[11px] font-medium uppercase tracking-wide text-[#999999] hover:text-text"
          >
            Friends
          </Link>
          <button
            type="button"
            onClick={() => {
              setFriendError(null);
              setShowFriendModal(true);
            }}
            className="text-[11px] font-medium text-[#999999] hover:text-[#0F766E] flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" />
            <span>add</span>
          </button>
        </div>

        <div className="space-y-0.5 max-h-56 overflow-y-auto pt-0.5">
          {filteredFriends.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                setFriendError(null);
                setShowFriendModal(true);
              }}
              className="w-full text-left px-2 py-1.5 text-[11px] text-muted italic hover:text-[#0F766E]"
            >
              {friends.length === 0 ? 'No friends yet — click + add' : 'No matching friends'}
            </button>
          ) : (
            filteredFriends.map((f) => {
              const active = location.pathname === `/friend/${f.id}`;
              return (
                <Link
                  key={f.id}
                  to={`/friend/${f.id}`}
                  className={`flex items-center gap-1.5 px-2 py-1 border-l-[6px] transition-colors truncate text-xs ${
                    active
                      ? 'border-[#0F766E] text-[#0F766E] font-bold'
                      : 'border-transparent text-muted hover:text-text hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <UserIcon className="w-3 h-3 shrink-0 opacity-70" />
                  <span className="truncate">{f.name}</span>
                </Link>
              );
            })
          )}
        </div>
      </div>

      {/* Invite Friends Mini Box (Signature Splitwise Widget) */}
      <div className="rounded-[3px] border border-[#CCCCCC] dark:border-border bg-card overflow-hidden">
        <div className="px-2.5 py-1 bg-[#0F766E] text-white font-bold text-xs">
          Invite friends
        </div>
        <form onSubmit={handleInvite} className="p-2 space-y-1.5">
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Enter an email address"
            className="w-full px-2 py-1 rounded-[3px] border border-[#CCCCCC] dark:border-border bg-card text-text text-xs focus:outline-none focus:border-[#0F766E]"
          />
          <button
            type="submit"
            className="px-2.5 py-1 rounded-[3px] bg-[#F5F5F5] dark:bg-slate-800 hover:bg-[#0F766E] hover:text-white border border-[#CCCCCC] dark:border-border text-text font-semibold text-[11px] transition-colors inline-flex items-center gap-1"
          >
            <Send className="w-3 h-3" />
            <span>Send invite</span>
          </button>
          {inviteSent && (
            <p className="text-[10px] text-[#16A34A] font-bold flex items-center gap-1">
              <Check className="w-3 h-3" /> Invite sent!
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
