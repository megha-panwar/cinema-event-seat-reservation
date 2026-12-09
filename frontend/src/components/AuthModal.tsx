import { useState } from 'react';

interface AuthModalProps {
  open: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
}

export function AuthModal({
  open,
  busy,
  error,
  onClose,
  onLogin,
  onRegister,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('alice@example.com');
  const [password, setPassword] = useState('password');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      await onLogin(email, password);
    } else {
      await onRegister(name, email, password);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#181614]/40 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-6">
        <div className="flex items-center justify-between pb-3 border-b border-[#D8D1C4]">
          <h3 className="font-editorial text-xl font-medium text-[#181614]">
            {mode === 'login' ? 'Sign in to Box Office' : 'Create Guest Account'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-sm text-[#635E55] hover:text-[#181614]"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          {mode === 'register' && (
            <div>
              <label className="block text-[#635E55] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded border border-[#D8D1C4] bg-[#F5F2EB] text-[#181614]"
              />
            </div>
          )}

          <div>
            <label className="block text-[#635E55] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded border border-[#D8D1C4] bg-[#F5F2EB] text-[#181614]"
            />
          </div>

          <div>
            <label className="block text-[#635E55] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded border border-[#D8D1C4] bg-[#F5F2EB] text-[#181614]"
            />
          </div>

          {error && (
            <p className="text-[#8F241B] bg-[#FDF2F0] border border-[#B43227] rounded px-2.5 py-1.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded bg-[#B43227] hover:bg-[#96271E] text-[#FFFDF9] font-medium"
          >
            {busy ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-[#EAE5DA] text-center text-xs text-[#635E55]">
          {mode === 'login' ? (
            <button type="button" onClick={() => setMode('register')} className="underline">
              Need an account? Register
            </button>
          ) : (
            <button type="button" onClick={() => setMode('login')} className="underline">
              Already registered? Sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
