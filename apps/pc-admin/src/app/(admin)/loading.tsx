import React from 'react';

export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <div className="flex items-center justify-between">
        <div className="h-7 w-44 animate-pulse rounded bg-slate-200" />
        <div className="h-8 w-24 animate-pulse rounded bg-slate-200" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-20 animate-pulse rounded-[var(--control-radius)] border border-slate-200 bg-white" />
        <div className="h-20 animate-pulse rounded-[var(--control-radius)] border border-slate-200 bg-white" />
        <div className="h-20 animate-pulse rounded-[var(--control-radius)] border border-slate-200 bg-white" />
        <div className="h-20 animate-pulse rounded-[var(--control-radius)] border border-slate-200 bg-white" />
      </div>
      <div className="h-14 animate-pulse rounded-[var(--control-radius)] border border-slate-200 bg-white" />
      <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white p-4 space-y-3">
        <div className="h-8 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  );
}
