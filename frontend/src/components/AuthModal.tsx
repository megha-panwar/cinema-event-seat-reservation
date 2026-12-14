import { useEffect, useState } from 'react';
import { Modal } from './ui/Modal';
import { StatusBanner } from './ui/StatusBanner';

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onClearError: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
}

export function AuthModal({
  open,
  initialMode,
  busy,
  error,
  onClose,
  onClearError,
  onLogin,
  onRegister,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setShowPassword(false);
  }, [initialMode, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      await onLogin(email, password);
    } else {
      await onRegister(name, email, password);
    }
  };

  return (
    <Modal
      open={open}
      eyebrow="BIGLIETTI DEHRADUN"
      title={mode === 'login' ? 'Customer Sign In' : 'Create Guest Account'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-full-name" className="block text-[#635E55] mb-1">
              Full Name
            </label>
            <input
              id="auth-full-name"
              type="text"
              required
              placeholder="e.g. Rohan Negi"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded border border-[#D8D1C4] bg-[#F5F2EB] text-[#181614]"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-[#635E55] mb-1">
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded border border-[#D8D1C4] bg-[#F5F2EB] text-[#181614]"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="block text-[#635E55] mb-1">
            Password
          </label>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 pr-14 rounded border border-[#D8D1C4] bg-[#F5F2EB] text-[#181614]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-2 px-1.5 font-mono text-[11px] text-[#635E55] hover:text-[#181614]"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        {error && <StatusBanner text={error} tone="error" />}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded bg-[#B43227] hover:bg-[#96271E] text-[#FFFDF9] font-medium disabled:opacity-60"
        >
          {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>
      </form>

      {mode === 'login' && (
        <div className="mt-4 pt-3 border-t border-[#EAE5DA] text-xs">
          <p className="text-[#635E55] mb-2">Seeded demo accounts (for quick 2-user testing):</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void onLogin('alice@example.com', 'password')}
              className="px-2 py-1.5 rounded border border-[#D8D1C4] bg-[#F5F2EB] hover:border-[#181614] text-left font-mono text-[11px]"
            >
              Aarav Rawat
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onLogin('bob@example.com', 'password')}
              className="px-2 py-1.5 rounded border border-[#D8D1C4] bg-[#F5F2EB] hover:border-[#181614] text-left font-mono text-[11px]"
            >
              Priya Bisht
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-[#EAE5DA] text-center text-xs text-[#635E55]">
        {mode === 'login' ? (
          <button
            type="button"
            onClick={() => {
              onClearError();
              setMode('register');
            }}
            className="underline"
          >
            New customer? Create an account
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onClearError();
              setMode('login');
            }}
            className="underline"
          >
            Already have an account? Sign in
          </button>
        )}
      </div>
    </Modal>
  );
}
