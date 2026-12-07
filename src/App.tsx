import React, { useEffect } from 'react';
import { ConfigProvider } from 'antd';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { useThemeStore } from './store/themeStore';
import { useAuthStore } from './store/authStore';
import { getAntdTheme, syncCssVariables } from './theme/themeConfig';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './pages/Auth/LoginPage';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30000,
      retry: 1,
    },
  },
});

export const App: React.FC = () => {
  const themeSettings = useThemeStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const checkAuth = useAuthStore((s) => s.checkAuth);

  // Check auth session on startup
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Keep Ant Design tokens and CSS Variables in sync on render
  useEffect(() => {
    syncCssVariables(themeSettings);
  }, [
    themeSettings.mode,
    themeSettings.brandColor,
    themeSettings.isGlass,
    themeSettings.density,
    themeSettings.borderRadius,
    themeSettings.bgBlur,
  ]);

  // Global keyboard shortcut handler for Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchPill = document.querySelector('.crm-search-pill') as HTMLElement | null;
        if (searchPill) {
          searchPill.click();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const antdTheme = getAntdTheme(themeSettings);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ConfigProvider theme={antdTheme}>
          {isAuthenticated ? <AppShell /> : <LoginPage />}
        </ConfigProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
