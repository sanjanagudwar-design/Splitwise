import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  X,
  UserPlus,
  Users,
  Edit2,
  Trash2,
  Check,
  AlertCircle,
  QrCode,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { type Group, type User } from '../../api/mockData';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

interface ManageMembersModalProps {
  group: Group;
  isOpen: boolean;
  onClose: () => void;
  onGroupUpdated: () => void;
}

export const ManageMembersModal: React.FC<ManageMembersModalProps> = ({
  group,
  isOpen,
  onClose,
  onGroupUpdated,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'add' | 'manage'>('add');

  // Add Member Form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newUpiId, setNewUpiId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Edit Member Inline
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUpiId, setEditUpiId] = useState('');

  // Keyboard accessibility: Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const existingMemberIds = group.members.map((m) => m.id);
  const availableUsers = api.getAllUsers().filter((u) => !existingMemberIds.includes(u.id));

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;

    try {
      api.addMemberToGroup(group.id, {
        name: newName.trim(),
        email: newEmail.trim(),
        upiId: newUpiId.trim() || undefined,
      });

      setSuccessMsg(t('members.addedSuccess', { name: newName.trim(), group: group.name }));
      setNewName('');
      setNewEmail('');
      setNewUpiId('');
      setErrorMsg(null);
      onGroupUpdated();

      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('members.addFailed'));
    }
  };

  const handleQuickAddExisting = (contact: User) => {
    try {
      api.addMemberToGroup(group.id, {
        id: contact.id,
        name: contact.name,
        email: contact.email,
        upiId: contact.upiId,
        avatarColor: contact.avatarColor,
      });
      setErrorMsg(null);
      setSuccessMsg(t('members.addedSuccess', { name: contact.name, group: group.name }));
      onGroupUpdated();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('members.addFailed'));
    }
  };

  const startEditing = (member: User) => {
    setEditingMemberId(member.id);
    setEditName(member.name);
    setEditUpiId(member.upiId || '');
  };

  const saveMemberEdit = (memberId: string) => {
    if (!editName.trim()) return;
    api.updateGroupMember(group.id, memberId, {
      name: editName.trim(),
      upiId: editUpiId.trim() || undefined,
    });
    setEditingMemberId(null);
    onGroupUpdated();
  };

  const handleRemoveMember = (member: User) => {
    if (member.id === user?.id) {
      setErrorMsg(t('members.cannotRemoveSelf'));
      return;
    }

    if (confirm(t('members.confirmRemove', { name: member.name, group: group.name }))) {
      const res = api.removeMemberFromGroup(group.id, member.id);
      if (!res.success) {
        setErrorMsg(res.error || t('common.error'));
      } else {
        setErrorMsg(null);
        setSuccessMsg(t('members.removedSuccess', { name: member.name }));
        onGroupUpdated();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text">{t('members.title')}</h2>
              <p className="text-xs text-muted">
                {group.name} • {t('members.memberCount', { count: group.members.length })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-muted hover:text-text hover:bg-bg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-bg border border-border text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setActiveTab('add');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl text-center flex items-center justify-center gap-2 transition-all ${
              activeTab === 'add'
                ? 'bg-primary text-white shadow-sm'
                : 'text-muted hover:text-text'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>{t('members.tabAdd')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('manage');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl text-center flex items-center justify-center gap-2 transition-all ${
              activeTab === 'manage'
                ? 'bg-primary text-white shadow-sm'
                : 'text-muted hover:text-text'
            }`}
          >
            <Edit2 className="w-4 h-4" />
            <span>{t('members.tabManage')}</span>
          </button>
        </div>

        {/* Alerts */}
        {errorMsg && (
          <div className="p-3 rounded-2xl bg-danger/10 border border-danger/20 text-danger text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-2xl bg-owed/10 border border-owed/20 text-owed text-xs font-semibold flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* TAB 1: ADD MEMBER */}
        {activeTab === 'add' && (
          <div className="space-y-5">
            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <UserIcon className="w-3.5 h-3.5 text-muted" />
                  <span>{t('members.fullName')} *</span>
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={t('members.fullNamePlaceholder')}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-muted" />
                  <span>{t('members.email')} *</span>
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder={t('members.emailPlaceholder')}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-accent" />
                  <span>{t('members.upiId')}</span>
                </label>
                <input
                  type="text"
                  value={newUpiId}
                  onChange={(e) => setNewUpiId(e.target.value)}
                  placeholder={t('members.upiIdPlaceholder')}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <button
                type="submit"
                className="w-full btn-primary text-xs font-bold !py-3 shadow-md flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                <span>{t('members.addButton')}</span>
              </button>
            </form>

            {/* Quick Add From Contacts */}
            {availableUsers.length > 0 && (
              <div className="pt-4 border-t border-border">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted block mb-2.5">
                  {t('members.quickAdd')}
                </span>
                <div className="flex flex-wrap gap-2">
                  {availableUsers.map((contact) => (
                    <button
                      key={contact.id}
                      type="button"
                      onClick={() => handleQuickAddExisting(contact)}
                      className="px-3 py-1.5 rounded-xl bg-bg border border-border hover:border-primary/50 text-text text-xs font-semibold flex items-center gap-2 transition-colors"
                    >
                      <div
                        className={`w-5 h-5 rounded-full ${contact.avatarColor || 'bg-primary'} text-white text-[9px] font-bold flex items-center justify-center uppercase`}
                      >
                        {contact.name.slice(0, 2)}
                      </div>
                      <span>+ {contact.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MANAGE & EDIT MEMBERS */}
        {activeTab === 'manage' && (
          <div className="space-y-3">
            <p className="text-xs text-muted">
              {t('members.manageSubtitle')}
            </p>

            <div className="divide-y divide-border">
              {group.members.map((member) => {
                const isEditing = editingMemberId === member.id;
                const isCurrentUser = member.id === user?.id;

                return (
                  <div key={member.id} className="py-3 flex items-center justify-between gap-3">
                    {isEditing ? (
                      <div className="flex-1 space-y-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-border bg-bg text-xs font-semibold"
                          placeholder={t('members.fullName')}
                        />
                        <input
                          type="text"
                          value={editUpiId}
                          onChange={(e) => setEditUpiId(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-border bg-bg text-xs font-mono"
                          placeholder={t('members.upiIdPlaceholder')}
                        />
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => saveMemberEdit(member.id)}
                            className="px-3 py-1 rounded-md bg-primary text-white text-[11px] font-bold"
                          >
                            {t('members.save')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMemberId(null)}
                            className="px-3 py-1 rounded-md text-muted hover:bg-bg text-[11px]"
                          >
                            {t('members.cancel')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-full ${member.avatarColor || 'bg-primary'} text-white text-xs font-bold flex items-center justify-center uppercase shrink-0`}
                          >
                            {member.name.slice(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-text truncate">
                              {member.name} {isCurrentUser && `(${t('common.you')})`}
                            </p>
                            <p className="text-[11px] text-muted font-mono truncate">
                              {member.upiId || t('members.noUpi')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditing(member)}
                            className="p-1.5 rounded-lg text-muted hover:text-text hover:bg-bg transition-colors"
                            title={t('members.editDetails')}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {!isCurrentUser && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(member)}
                              className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors"
                              title={t('members.removeFromGroup')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
