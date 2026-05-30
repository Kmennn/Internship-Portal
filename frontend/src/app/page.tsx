'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Loader2 } from 'lucide-react';

export default function HomePage() {
  const { isAuthenticated, isLoading, accountType, mustChangePassword } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (mustChangePassword) {
      router.push('/change-password');
      return;
    }

    const dashboardMap: Record<string, string> = {
      ADMIN: '/admin',
      MENTOR: '/mentor',
      GROUP: '/group',
    };

    router.push(dashboardMap[accountType!] || '/login');
  }, [isAuthenticated, isLoading, accountType, mustChangePassword, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
    </div>
  );
}
