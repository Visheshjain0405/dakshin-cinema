'use client';

import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import NewsListView from '@/components/NewsListView';

export default function TrashPage() {
  return (
    <AdminLayout title="Trash" subtitle="Restore soft-deleted articles or delete them permanently">
      <NewsListView mode="trash" />
    </AdminLayout>
  );
}
