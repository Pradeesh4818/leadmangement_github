import React, { useState } from 'react';
import { Card, Input, Button, Alert, Tag, Divider, message } from 'antd';
import { Lock, Mail, ShieldCheck, Sparkles, UserCheck, ArrowRight, RotateCcw } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { resetMockDb } from '../../mocks/mockCacheStore';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const isGlass = useThemeStore((s) => s.isGlass);
  const mode = useThemeStore((s) => s.mode);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    await login(email, password);
  };

  const handleQuickFill = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    clearError();
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        position: 'relative',
        background: mode === 'dark' ? '#0f172a' : '#f8fafc',
      }}
    >
      {/* Background Decorative Glow */}
      <div
        style={{
          position: 'absolute',
          width: 500,
          height: 500,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.18) 0%, rgba(99, 102, 241, 0) 70%)',
          top: '20%',
          left: '30%',
          filter: 'blur(50px)',
          pointerEvents: 'none',
        }}
      />

      <Card
        style={{
          width: '100%',
          maxWidth: 440,
          borderRadius: 16,
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.12)',
          border: isGlass ? '1px solid var(--crm-glass-border)' : '1px solid var(--crm-border)',
          background: isGlass ? 'var(--crm-glass-bg)' : 'var(--crm-bg-surface)',
          backdropFilter: isGlass ? 'blur(16px)' : 'none',
          position: 'relative',
          zIndex: 1,
        }}
        bodyStyle={{ padding: 36 }}
      >
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              boxShadow: '0 8px 16px rgba(99, 102, 241, 0.35)',
              color: '#fff',
            }}
          >
            <ShieldCheck size={28} />
          </div>

          <h2
            style={{
              margin: 0,
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: '-0.5px',
              color: 'var(--crm-text-primary)',
            }}
          >
            WELCOME CRM
          </h2>
          <p style={{ margin: '6px 0 0', color: 'var(--crm-text-secondary)', fontSize: 13 }}>
            Enterprise Cloud Workspace & Sales Intelligence
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 12 }}>
            <Tag color="indigo" style={{ borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
              v2.0 Enterprise
            </Tag>
            <Tag color="cyan" style={{ borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
              Local Cache Store
            </Tag>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert
            message={error}
            type="error"
            showIcon
            closable
            onClose={clearError}
            style={{ marginBottom: 20, borderRadius: 8 }}
          />
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 18 }}>
            <label
              style={{
                display: 'block',
                marginBottom: 6,
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--crm-text-secondary)',
              }}
            >
              Email Address
            </label>
            <Input
              size="large"
              placeholder="name@welcometech.qa"
              prefix={<Mail size={16} style={{ color: 'var(--crm-text-muted)', marginRight: 6 }} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ borderRadius: 8 }}
              required
            />
          </div>

          <div style={{ marginBottom: 22 }}>
            <label
              style={{
                display: 'block',
                marginBottom: 6,
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--crm-text-secondary)',
              }}
            >
              Password
            </label>
            <Input.Password
              size="large"
              placeholder="••••••••••••"
              prefix={<Lock size={16} style={{ color: 'var(--crm-text-muted)', marginRight: 6 }} />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ borderRadius: 8 }}
              required
            />
          </div>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={isLoading}
            icon={<ArrowRight size={16} />}
            style={{
              height: 44,
              borderRadius: 8,
              fontWeight: 600,
              fontSize: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
              border: 'none',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.35)',
            }}
          >
            Sign In to CRM
          </Button>
        </form>

        <Divider style={{ margin: '22px 0 16px', fontSize: 12, color: 'var(--crm-text-muted)' }}>
          Quick Demo Access
        </Divider>

        {/* 1-Click Demo Accounts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Button
            size="small"
            onClick={() => handleQuickFill('admin@welcometech.qa', 'Admin@12345')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderRadius: 6,
              height: 32,
              fontSize: 12,
              borderColor: 'var(--crm-border)',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <UserCheck size={13} color="#6366f1" />
              <strong>System Administrator</strong>
            </span>
            <span style={{ color: 'var(--crm-text-muted)', fontSize: 11 }}>admin@welcometech.qa</span>
          </Button>

          <Button
            size="small"
            onClick={() => handleQuickFill('manager@welcometech.qa', 'Manager@12345')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderRadius: 6,
              height: 32,
              fontSize: 12,
              borderColor: 'var(--crm-border)',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <UserCheck size={13} color="#0ea5e9" />
              <strong>Sales Manager</strong>
            </span>
            <span style={{ color: 'var(--crm-text-muted)', fontSize: 11 }}>manager@welcometech.qa</span>
          </Button>

          <Button
            size="small"
            onClick={() => handleQuickFill('test.rep1@welcometech.qa', 'Password123!')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderRadius: 6,
              height: 32,
              fontSize: 12,
              borderColor: 'var(--crm-border)',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={13} color="#10b981" />
              <strong>Sales Representative</strong>
            </span>
            <span style={{ color: 'var(--crm-text-muted)', fontSize: 11 }}>test.rep1@welcometech.qa</span>
          </Button>

          <Button
            type="text"
            size="small"
            icon={<RotateCcw size={12} />}
            onClick={() => {
              resetMockDb();
              message.success('Demo cache reset to initial seeded CRM records');
            }}
            style={{ marginTop: 4, fontSize: 11, color: 'var(--crm-text-muted)' }}
          >
            Reset Local Demo Cache
          </Button>
        </div>
      </Card>
    </div>
  );
};
