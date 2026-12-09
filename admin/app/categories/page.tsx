'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { FolderTree, Plus, Edit3, Trash2, Loader2, Check, X } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { Category } from '@/types';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory
} from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

export default function CategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchCategories();
      setCategories(data);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await createCategory({ name: name.trim(), description: description.trim() });
      showToast('Category created', 'success');
      setName('');
      setDescription('');
      await loadCategories();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to create category', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) return;
    try {
      await updateCategory(id, { name: editName.trim(), description: editDesc.trim() });
      showToast('Category updated', 'success');
      setEditingId(null);
      await loadCategories();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update category', 'error');
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat._id);
      showToast('Category deleted', 'success');
      await loadCategories();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete category', 'error');
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:border-amber-500';

  return (
    <AdminLayout title="Categories" subtitle="Manage Tollywood, Kollywood, Sandalwood, Mollywood & custom categories">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create Form */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-white">
            <Plus className="w-4 h-4 text-amber-600" />
            <span>Add Category</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
              Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tollywood"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description..."
              className={`${inputClass} resize-none`}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create Category'}
          </button>
        </form>

        {/* Categories List */}
        <div className="lg:col-span-8 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 overflow-hidden shadow-xs">
          {loading ? (
            <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-zinc-400">
              <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
              <span>Loading categories...</span>
            </div>
          ) : categories.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <FolderTree className="w-10 h-10 text-stone-300 dark:text-zinc-700 mx-auto" />
              <div className="text-sm font-medium text-stone-600 dark:text-zinc-400">
                No categories yet
              </div>
            </div>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-zinc-800">
              {categories.map((cat) => (
                <div key={cat._id} className="p-4 flex items-center justify-between gap-4">
                  {editingId === cat._id ? (
                    <div className="flex-1 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
                      />
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Description"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
                      />
                      <button
                        onClick={() => handleSaveEdit(cat._id)}
                        className="p-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-stone-900 dark:text-white">
                            {cat.name}
                          </span>
                          <span className="text-[11px] font-mono text-stone-400">/{cat.slug}</span>
                          <span className="px-2 py-0.5 rounded-full bg-stone-100 dark:bg-zinc-800 text-[11px] font-medium text-stone-600 dark:text-zinc-300">
                            {cat.articleCount ?? 0} articles
                          </span>
                        </div>
                        {cat.description && (
                          <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                            {cat.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setEditingId(cat._id);
                            setEditName(cat.name);
                            setEditDesc(cat.description || '');
                          }}
                          className="p-1.5 rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(cat)}
                          className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
