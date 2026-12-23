import React, { useState } from 'react';
import { UtensilsCrossed, Eye, EyeOff, Lock, Mail, AlertCircle, LogIn } from 'lucide-react';
import { AUTHORIZED_EMAIL, DEMO_PASSWORD, validateCredentials } from '../utils/auth';

interface LoginPageProps {
  restaurantName: string;
  onLoginSuccess: (email: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ restaurantName, onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorField, setErrorField] = useState<'email' | 'password' | 'both' | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateCredentials(email, password);
    if (!result.ok) {
      setErrorMessage(result.message);
      setErrorField(result.field);
      return;
    }
    setErrorMessage('');
    setErrorField(null);
    onLoginSuccess(email.trim().toLowerCase());
  };

  const emailHasError = errorField === 'email' || errorField === 'both';
  const passwordHasError = errorField === 'password' || errorField === 'both';

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-2xl bg-white border border-[#E6DDD0] overflow-hidden shadow-sm">
        {/* Left Brand Panel */}
        <div className="md:col-span-5 bg-[#231F1A] text-[#FAF6F0] p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D95D24] text-white shrink-0">
                <UtensilsCrossed className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                {restaurantName || 'Spice Garden'}
              </span>
            </div>

            <h1 className="mt-10 font-display text-2xl sm:text-3xl font-bold leading-tight text-white text-balance">
              Restaurant Database Management System
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#CFC6B8]">
              Sign in to manage menu items, customer records, dining tables, orders, GST billing,
              and sales reports from one workspace.
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 text-xs text-[#B5AB9C] space-y-1">
            <p className="font-medium text-[#EFE8DC]">Demo Access Notice</p>
            <p>
              This login uses client-side LocalStorage authentication for demonstration purposes.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#231F1A]">Sign In</h2>
            <p className="mt-1.5 text-sm text-[#6B6257]">
              Enter your authorized email and password to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[#F5B7B7] bg-[#FEE2E2] px-3.5 py-3 text-sm text-[#8F1D1D]"
              >
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-[#B91C1C]" />
                <span className="font-medium">{errorMessage}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-[#231F1A] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#7C7266] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) {
                      setErrorMessage('');
                      setErrorField(null);
                    }
                  }}
                  placeholder={AUTHORIZED_EMAIL}
                  className={`w-full rounded-lg border bg-[#FAF6F0]/40 pl-10 pr-3.5 py-2.5 text-sm text-[#231F1A] placeholder:text-[#9A9084] focus:bg-white transition-colors ${
                    emailHasError ? 'border-[#B91C1C]' : 'border-[#E6DDD0] focus:border-[#D95D24]'
                  }`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#231F1A] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#7C7266] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) {
                      setErrorMessage('');
                      setErrorField(null);
                    }
                  }}
                  placeholder="Enter your password"
                  className={`w-full rounded-lg border bg-[#FAF6F0]/40 pl-10 pr-16 py-2.5 text-sm text-[#231F1A] placeholder:text-[#9A9084] focus:bg-white transition-colors ${
                    passwordHasError
                      ? 'border-[#B91C1C]'
                      : 'border-[#E6DDD0] focus:border-[#D95D24]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#574F45] hover:bg-[#F3ECE1] hover:text-[#231F1A] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Show</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#D95D24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#BF4D1A] transition-colors cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </button>
          </form>

          {/* Helpful Demo Credentials Line */}
          <div className="mt-6 pt-5 border-t border-[#EFE8DC] text-xs text-[#6B6257] space-y-1">
            <p>
              Authorized Email:{' '}
              <span className="font-mono text-[#231F1A]">{AUTHORIZED_EMAIL}</span>
            </p>
            <p>
              Demo Password:{' '}
              <span className="font-mono text-[#231F1A]">{DEMO_PASSWORD}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
