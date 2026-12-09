'use client';

import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import NewsListView from '@/components/NewsListView';

export default function DraftsPage() {
  return (
    <AdminLayout title="Drafts" subtitle="Unpublished articles and scraped stories awaiting review">
      <NewsListView mode="drafts" />
    </AdminLayout>
  );
}
