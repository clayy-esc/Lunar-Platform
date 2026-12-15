import React from 'react';

interface AuthLayoutProps {
  children: React.ReactNode;
  variant?: 'login' | 'register' | 'forgot';
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children, variant = 'login' }) => {
  return (
    <div className="auth-page" data-auth-variant={variant}>
      <div className="auth-layout">
        <aside className="auth-brand-panel">
          <header className="auth-brand-header">
            <img className="auth-brand-logo" src="/Lunar.png" alt="Lunar" />
            <span className="auth-brand-caption">Survey workspace</span>
          </header>
          <div className="auth-brand-copy">
            <p className="auth-brand-eyebrow">Thoughtful surveys, clearer insights</p>
            <h2>Your questions.<br />Meaningful answers.</h2>
            <p>Build a survey, share it with your audience, and understand every response in one calm workspace.</p>
          </div>
          <span className="auth-brand-footnote">A clearer way to listen.</span>
        </aside>
        <main className="auth-form-area">
          <div className="auth-content">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
