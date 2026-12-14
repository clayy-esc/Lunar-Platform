import React from 'react';

interface AuthLayoutProps {
  children: React.ReactNode;
  variant?: 'login' | 'register' | 'forgot';
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children, variant = 'login' }) => {
  return (
    <div className="auth-page" data-auth-variant={variant}>
      <div className="auth-layout">
        <header className="auth-brand-header">
          <span className="auth-brand-name">Lunar</span>
          <span className="auth-brand-caption">Survey workspace</span>
        </header>
        <main className="auth-form-area">
          <div className="auth-content">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
