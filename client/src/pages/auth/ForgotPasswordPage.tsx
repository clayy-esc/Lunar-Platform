import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { CopyButton } from '../../components/ui/CopyButton';
import { PasswordStrength } from '../../components/ui/PasswordStrength';
import { useToast } from '../../components/ui/useToast';
import api from '../../lib/api';
import { RefreshCcw, ArrowLeft, KeyRound, LockKeyhole, Mail } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [newCode, setNewCode] = useState('');

  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const validate = () => {
    const nextEmailError = emailPattern.test(email.trim()) ? '' : 'Enter an email address in the format name@example.com';
    const nextCodeError = recoveryCode.trim() ? '' : 'Enter your recovery code';
    const nextPasswordError = newPassword.length >= 8 ? '' : 'Use at least 8 characters for your new password';
    setEmailError(nextEmailError);
    setCodeError(nextCodeError);
    setPasswordError(nextPasswordError);

    if (nextEmailError) emailRef.current?.focus();
    else if (nextCodeError) codeRef.current?.focus();
    else if (nextPasswordError) passwordRef.current?.focus();

    return !nextEmailError && !nextCodeError && !nextPasswordError;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsLoading(true);

    try {
      const res = await api.post('/auth/forgot-password', {
        email: email.trim(),
        recoveryCode: recoveryCode.trim(),
        newPassword,
      });
      setNewCode(res.data.recoveryCode);
      setSuccess(true);
      addToast('Password reset successfully', 'success');
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Failed to reset password', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <AuthLayout variant="forgot">
        <section className="auth-panel auth-form-panel auth-state-panel text-center" aria-labelledby="reset-success-heading">
          <div className="auth-heading">
            <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <span>✓</span> Reset successful
            </div>
            <h1 id="reset-success-heading">Password changed</h1>
            <p>Your account credentials have been updated.</p>
          </div>
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-[#6b7699]">
              A <strong>new</strong> recovery code has been generated. Please save this immediately as the previous code is invalid:
            </p>
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e3e8f6] bg-[#f4f6fd] px-4 py-3.5">
              <code className="flex-1 text-center font-mono text-2xl font-bold tracking-widest text-[#14214a]">
                {newCode}
              </code>
              <CopyButton
                value={newCode}
                ariaLabel="Copy new recovery code"
                label="Copy"
                size="md"
                onCopySuccess={() => addToast('Recovery code copied', 'success')}
              />
            </div>
            <Button onClick={() => navigate('/login')} size="lg" className="auth-primary-button w-full">
              Return to login
            </Button>
          </div>
        </section>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout variant="forgot">
      <section className="auth-panel auth-form-panel" aria-labelledby="forgot-heading">
        <div className="auth-heading">
          <h1 id="forgot-heading">Reset your password</h1>
          <p>Enter your email and recovery details to regain access.</p>
        </div>
        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <div className="auth-field-region">
            <Input
              ref={emailRef}
              id="email"
              type="email"
              label="Email address"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError('');
              }}
              onBlur={() => {
                if (email.trim() && !emailPattern.test(email.trim())) {
                  setEmailError('Enter an email address in the format name@example.com');
                }
              }}
              error={emailError}
              icon={<Mail className="h-[18px] w-[18px]" aria-hidden="true" />}
              autoComplete="email"
              required
              disabled={isLoading}
            />
            <Input
              ref={codeRef}
              id="code"
              type="text"
              label="Recovery code"
              placeholder="8-character code"
              value={recoveryCode}
              onChange={(e) => {
                setRecoveryCode(e.target.value);
                if (codeError) setCodeError('');
              }}
              error={codeError}
              icon={<KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />}
              required
              disabled={isLoading}
              className="tracking-normal"
            />
            <Input
              ref={passwordRef}
              id="new-password"
              type="password"
              label="New password"
              placeholder="Enter your new password"
              value={newPassword}
              onChange={(e) => {
                const next = e.target.value;
                setNewPassword(next);
                if (passwordError && next.length >= 8) setPasswordError('');
              }}
              onBlur={() => {
                if (newPassword && newPassword.length < 8) {
                  setPasswordError('Use at least 8 characters for your new password');
                }
              }}
              error={passwordError}
              aria-describedby="forgot-password-strength"
              icon={<LockKeyhole className="h-[18px] w-[18px]" aria-hidden="true" />}
              autoComplete="new-password"
              required
              disabled={isLoading}
              minLength={8}
            />
            <PasswordStrength id="forgot-password-strength" password={newPassword} />
          </div>
          <Button type="submit" size="lg" className="auth-primary-button w-full" isLoading={isLoading}>
            <RefreshCcw className="mr-2 h-4 w-4" />
            {isLoading ? 'Resetting password…' : 'Reset password'}
          </Button>
          <div className="auth-footer">
            <Link to="/login" className="inline-flex items-center justify-center hover:underline">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to login
            </Link>
          </div>
        </form>
      </section>
    </AuthLayout>
  );
};
