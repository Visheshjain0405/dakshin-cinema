'use client';

import React, { useState } from 'react';
import { UserCircle, KeyRound, Save, Loader2 } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { changeAdminPassword, updateAdminProfile } from '@/services/api';

export default function ProfilePage() {
  const { admin, setAdmin } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(admin?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast('Name must be at least 2 characters', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await updateAdminProfile(name.trim());
      setAdmin(updated);
      showToast('Profile updated', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await changeAdminPassword(currentPassword, newPassword);
      showToast('Password changed successfully', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to change password', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:border-amber-500';

  return (
    <AdminLayout title="Admin Profile" subtitle="Manage your account details and password">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start max-w-4xl">
        {/* Profile Details */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-white">
            <UserCircle className="w-4 h-4 text-amber-600" />
            <span>Profile Details</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={admin?.email || ''}
              className={`${inputClass} opacity-60 cursor-not-allowed`}
            />
          </div>

          <div className="text-xs text-stone-500 dark:text-zinc-400">
            Role: <span className="font-semibold uppercase">{admin?.role}</span>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Update Profile</span>
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-white">
            <KeyRound className="w-4 h-4 text-amber-600" />
            <span>Change Password</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 text-stone-800 dark:text-zinc-200 text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            <span>Change Password</span>
          </button>
        </form>
      </div>
    </AdminLayout>
  );
}
