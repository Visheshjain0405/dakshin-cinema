'use client';

import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import NewsListView from '@/components/NewsListView';

export default function AllNewsPage() {
  return (
    <AdminLayout title="All News" subtitle="Browse, filter, and manage all editorial and scraped articles">
      <NewsListView mode="all" />
    </AdminLayout>
  );
}
