import React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { DemoProvider } from '@/store/demoStore';
import { ToastProvider } from '@/components/ui/ToastProvider';

export const metadata: Metadata = {
  title: '智链运营中心',
  description: '通用双端业务管理台',
  icons: {
    icon: '/favicon.svg'
  },
  robots: {
    index: false,
    follow: false
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <ToastProvider>
          <DemoProvider>{children}</DemoProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
