import { useEffect, useState } from 'react';

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
}

export function AuthModal({
  open,
  initialMode,
  busy,
  error,
  onClose,
  onLogin,
  onRegister,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, open]);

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
    <div className="fixed inset-0 z-50 bg-[#181614]/45 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#FFFDF9] border border-[#D8D1C4] rounded-md p-6">
        <div className="flex items-center justify-between pb-3 border-b border-[#D8D1C4]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#635E55]">
              BIGLIETTI DEHRADUN
            </p>
            <h3 className="font-editorial text-xl font-medium text-[#181614]">
              {mode === 'login' ? 'Customer Sign In' : 'Create Guest Account'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-base text-[#635E55] hover:text-[#181614] px-1"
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
                placeholder="e.g. Rohan Negi"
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
              placeholder="you@example.com"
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
              placeholder="Minimum 8 characters"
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
            <button type="button" onClick={() => setMode('register')} className="underline">
              New customer? Create an account
            </button>
          ) : (
            <button type="button" onClick={() => setMode('login')} className="underline">
              Already have an account? Sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
