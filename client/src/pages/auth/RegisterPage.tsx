import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { PasswordStrength } from '../../components/ui/PasswordStrength';
import { CopyButton } from '../../components/ui/CopyButton';
import { useAuth } from '../../contexts/useAuth';
import { useToast } from '../../components/ui/useToast';
import api from '../../lib/api';
import { Modal } from '../../components/ui/Modal';
import { AuthLayout } from '../../components/layout/AuthLayout';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const passwordsMatch = Boolean(confirmPassword && password === confirmPassword);

  const validate = () => {
    const nextEmailError = emailPattern.test(email.trim()) ? '' : 'Enter an email address in the format name@example.com';
    const nextPasswordError = password.length >= 8 ? '' : 'Use at least 8 characters for your password';
    const nextConfirmError = !confirmPassword
      ? 'Confirm your password'
      : password !== confirmPassword
        ? 'Passwords do not match'
        : '';

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setConfirmError(nextConfirmError);
    setConfirmTouched(true);

    if (nextEmailError) emailRef.current?.focus();
    else if (nextPasswordError) passwordRef.current?.focus();
    else if (nextConfirmError) confirmRef.current?.focus();

    return !nextEmailError && !nextPasswordError && !nextConfirmError;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setIsLoading(true);
    try {
      const res = await api.post('/auth/register', { email: email.trim(), password });
      setRecoveryCode(res.data.recoveryCode);
      login(res.data.token, res.data.user);
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Failed to create account', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout variant="register">
      <section className="auth-form-panel" aria-labelledby="register-heading">
        <div className="auth-heading">
          <h1 id="register-heading">Create your account</h1>
          <p>Start collecting insights today.</p>
        </div>
        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <div className="auth-field-region auth-register-fields">
            <Input
              id="full-name"
              type="text"
              label="Full name"
              placeholder="Your name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              icon={<UserRound className="h-[18px] w-[18px]" aria-hidden="true" />}
              autoComplete="name"
              disabled={isLoading}
            />
            <Input
              ref={emailRef}
              id="register-email"
              type="email"
              label="Email address"
              hint="name@example.com"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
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
              ref={passwordRef}
              id="register-password"
              type="password"
              label="Password"
              placeholder="Create a password"
              value={password}
              onChange={(event) => {
                const next = event.target.value;
                setPassword(next);
                if (passwordError && next.length >= 8) setPasswordError('');
                if (confirmTouched && confirmPassword) {
                  setConfirmError(next === confirmPassword ? '' : 'Passwords do not match');
                }
              }}
              onBlur={() => {
                if (password && password.length < 8) {
                  setPasswordError('Use at least 8 characters for your password');
                }
              }}
              error={passwordError}
              aria-describedby="register-password-strength"
              icon={<LockKeyhole className="h-[18px] w-[18px]" aria-hidden="true" />}
              autoComplete="new-password"
              required
              minLength={8}
              disabled={isLoading}
            />
            <PasswordStrength id="register-password-strength" password={password} />
            <div>
              <Input
                ref={confirmRef}
                id="confirm-password"
                type="password"
                label="Confirm password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(event) => {
                  const next = event.target.value;
                  setConfirmPassword(next);
                  if (confirmTouched) {
                    setConfirmError(!next || password === next ? '' : 'Passwords do not match');
                  }
                }}
                onBlur={() => {
                  if (confirmPassword) {
                    setConfirmTouched(true);
                    setConfirmError(password === confirmPassword ? '' : 'Passwords do not match');
                  }
                }}
                error={confirmError}
                icon={<LockKeyhole className="h-[18px] w-[18px]" aria-hidden="true" />}
                autoComplete="new-password"
                required
                disabled={isLoading}
              />
              {passwordsMatch && !confirmError && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-[#1f9d6a]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Passwords match
                </p>
              )}
            </div>
          </div>
          <Button type="submit" size="lg" className="auth-primary-button w-full" isLoading={isLoading}>
            {isLoading ? 'Creating account…' : 'Create account'}
          </Button>
          <div className="auth-footer">Already have an account? <Link to="/login" className="hover:underline">Sign in</Link></div>
        </form>
      </section>
      <Modal isOpen={!!recoveryCode} onClose={() => navigate('/dashboard')} title="Save your recovery code">
        <div className="space-y-4 py-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600">
            <KeyRound className="h-6 w-6" />
          </div>
          <p className="text-sm leading-relaxed text-[#6b7699]">
            Save this one-time recovery code somewhere secure. You will need it if you forget your password.
          </p>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e3e8f6] bg-[#f4f6fd] px-4 py-3.5">
            <code className="flex-1 text-center font-mono text-2xl font-bold tracking-widest text-[#14214a]">
              {recoveryCode}
            </code>
            <CopyButton
              value={recoveryCode || ''}
              ariaLabel="Copy recovery code"
              label="Copy"
              size="md"
              onCopySuccess={() => addToast('Recovery code copied', 'success')}
            />
          </div>
          <Button onClick={() => navigate('/dashboard')} size="lg" className="w-full">
            I saved it
          </Button>
        </div>
      </Modal>
    </AuthLayout>
  );
};
