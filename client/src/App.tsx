import React, { Component, useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import '@/lib/authReady';
import { Route, Router, Switch } from 'wouter';
import AppShell from './app/AppShell';
import VerifyEmail from './pages/VerifyEmail';
import { ResetPassword } from './pages/ResetPassword';
import AuthConfirm from './pages/AuthConfirm';
import PrivacyPolicyPage from '@/components/PrivacyPolicy';
import { useSessionManager } from '@/hooks/useSessionManager';
import { PWAUpdateNotification } from '@/components/PWAUpdateNotification';

import { toast } from '@/hooks/use-toast';
import { Toaster } from '@/components/ui/toaster';
import { PullToRefresh } from '@/components/PullToRefresh';
import { startAutoSync } from '@/lib/appRefresh';

function AppContent() {
  useSessionManager();

  useEffect(() => {
    // The email verification link comes back here with its result in the address.
    const params = new URLSearchParams(window.location.search);
    const verified = params.get('verified');
    if (verified === 'true') {
      window.dispatchEvent(new CustomEvent('auth-state-change'));
      toast({
        title: 'Email verified',
        description: params.get('message') || 'You are signed in.',
        duration: 8000,
      });
      window.history.replaceState({}, '', window.location.pathname);
    } else if (verified === 'false' && params.get('error')) {
      toast({ title: "That link didn't work", description: params.get('error')!, variant: 'destructive', duration: 8000 });
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => startAutoSync(), []);

  return (
    <Router>
      <main>
        <Switch>
          <Route path="/verify-email" component={VerifyEmail} />
          <Route path="/auth/confirm" component={AuthConfirm} />
          <Route path="/reset-password" component={ResetPassword} />
          <Route path="/privacy" component={PrivacyPolicyPage} />
          <Route component={AppShell} />
        </Switch>
      </main>
      <PWAUpdateNotification />
      <PullToRefresh />
      <Toaster />
    </Router>
  );
}

class AppErrorBoundary extends Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#fff7ed', color: '#111827', fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}>
          <div>
            <h1 style={{ fontSize: 22, marginBottom: 8 }}>Bytewise couldn’t open</h1>
            <p style={{ marginBottom: 16 }}>{this.state.error.message || 'Something went wrong while starting.'}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{ background: '#111827', color: '#fff', border: 0, borderRadius: 8, padding: '10px 16px' }}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppErrorBoundary>
        <AppContent />
      </AppErrorBoundary>
    </QueryClientProvider>
  );
}
