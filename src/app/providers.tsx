'use client';
import { Toaster } from '@/components/ui/sonner';
import getQueryClient from '@/lib/get-query-client';
import { ThemeProvider } from '@/providers/theme-provider';
import { QueryClientProvider } from '@tanstack/react-query';

const Providers = ({ children }: { children: React.ReactNode }) => {
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        {children}
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
};
export default Providers;
