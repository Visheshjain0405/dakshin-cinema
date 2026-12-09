'use client';

import React, { useEffect, useState } from 'react';
import { Save, Loader2, Settings as SettingsIcon } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import { fetchSettings, updateSettings } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

export default function SettingsPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [siteName, setSiteName] = useState('Dakshin Cinema');
  const [siteDescription, setSiteDescription] = useState('');
  const [rateLimitMs, setRateLimitMs] = useState(10000);
  const [maxArticlesPerRun, setMaxArticlesPerRun] = useState(15);

  useEffect(() => {
    fetchSettings()
      .then((data) => {
        setSiteName(data.siteName || 'Dakshin Cinema');
        setSiteDescription(data.siteDescription || '');
        setRateLimitMs(data.scraper?.rateLimitMs || 10000);
        setMaxArticlesPerRun(data.scraper?.maxArticlesPerRun || 15);
      })
      .catch((err) => showToast(err.message || 'Failed to load settings', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSettings({
        siteName: siteName.trim(),
        siteDescription: siteDescription.trim(),
        scraper: {
          enabled: true,
          adapterKey: '123telugu',
          targetName: '123Telugu',
          targetUrl: 'https://www.123telugu.com',
          rateLimitMs: Math.max(10000, Number(rateLimitMs) || 10000),
          maxArticlesPerRun: Math.min(50, Math.max(1, Number(maxArticlesPerRun) || 15))
        }
      });
      showToast('Settings saved successfully', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:border-amber-500';

  return (
    <AdminLayout title="Settings" subtitle="Platform & 123Telugu scraper configuration">
      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>Loading settings...</span>
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="max-w-2xl rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-white">
            <SettingsIcon className="w-4 h-4 text-amber-600" />
            <span>General & Scraper Settings</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
              Platform Name
            </label>
            <input
              type="text"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
              Platform Description
            </label>
            <textarea
              rows={2}
              value={siteDescription}
              onChange={(e) => setSiteDescription(e.target.value)}
              className={`${inputClass} resize-none`}
            />
          </div>

          <div className="pt-3 border-t border-stone-100 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                Crawl Delay (ms, min 10000)
              </label>
              <input
                type="number"
                min={10000}
                max={30000}
                value={rateLimitMs}
                onChange={(e) => setRateLimitMs(Number(e.target.value))}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                Max Articles Per Run
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={maxArticlesPerRun}
                onChange={(e) => setMaxArticlesPerRun(Number(e.target.value))}
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </form>
      )}
    </AdminLayout>
  );
}
