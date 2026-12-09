'use client';

import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import NewsListView from '@/components/NewsListView';

export default function PublishedPage() {
  return (
    <AdminLayout title="Published News" subtitle="Live articles ready for public consumption">
      <NewsListView mode="published" />
    </AdminLayout>
  );
}
