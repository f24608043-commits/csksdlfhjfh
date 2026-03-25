import { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { lovable } from '@/integrations/lovable/index';

export default function LoginPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(false);

  // Rate limiting via sessionStorage
  useEffect(() => {
    const attempts = parseInt(sessionStorage.getItem('login_attempts') || '0');
    const lockUntil = parseInt(sessionStorage.getItem('login_lock_until') || '0');
    if (lockUntil > Date.now()) {
      setCooldown(true);
      setError('Too many attempts. Wait 60 seconds.');
      const timer = setTimeout(() => {
        setCooldown(false);
        setError('');
        sessionStorage.setItem('login_attempts', '0');
        sessionStorage.removeItem('login_lock_until');
      }, lockUntil - Date.now());
      return () => clearTimeout(timer);
    }
    if (attempts >= 5) {
      const lockTime = Date.now() + 60000;
      sessionStorage.setItem('login_lock_until', lockTime.toString());
      setCooldown(true);
      setError('Too many attempts. Wait 60 seconds.');
      const timer = setTimeout(() => {
        setCooldown(false);
        setError('');
        sessionStorage.setItem('login_attempts', '0');
        sessionStorage.removeItem('login_lock_until');
      }, 60000);
      return () => clearTimeout(timer);
    }
  }, []);

  if (loading) return <div className="p-8 text-foreground">Loading...</div>;
  if (user) return <Navigate to="/dashboard" replace />;

  const handleGoogleSignIn = async () => {
    const { error } = await lovable.auth.signInWithOAuth('google', {
      redirect_uri: window.location.origin,
    });
    if (error) setError(String(error));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldown) return;
    setError('');
    setSubmitting(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      const attempts = parseInt(sessionStorage.getItem('login_attempts') || '0') + 1;
      sessionStorage.setItem('login_attempts', attempts.toString());
      if (attempts >= 5) {
        const lockTime = Date.now() + 60000;
        sessionStorage.setItem('login_lock_until', lockTime.toString());
        setCooldown(true);
        setError('Too many attempts. Wait 60 seconds.');
        setTimeout(() => {
          setCooldown(false);
          setError('');
          sessionStorage.setItem('login_attempts', '0');
          sessionStorage.removeItem('login_lock_until');
        }, 60000);
      } else {
        setError(err.message);
      }
      setSubmitting(false);
      setTimeout(() => setSubmitting(false), 2000);
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-sm border border-border p-8">
        <h1 className="text-2xl font-bold text-center text-foreground mb-6">WorkHive</h1>

        <button
          onClick={handleGoogleSignIn}
          className="w-full border border-border flex items-center justify-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-secondary/50 mb-4"
        >
          Continue with Google
        </button>

        <div className="text-xs text-muted-foreground text-center my-4">or</div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-foreground mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full border border-input px-3 py-2 text-sm text-foreground bg-background focus:outline-none focus:border-primary"
            />
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium text-foreground mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={8}
              className="w-full border border-input px-3 py-2 text-sm text-foreground bg-background focus:outline-none focus:border-primary"
            />
          </div>
          <div className="text-right mb-4">
            <span className="text-xs text-muted-foreground">Forgot password?</span>
          </div>
          {error && <p className="text-xs text-destructive mb-4">{error}</p>}
          <button
            type="submit"
            disabled={submitting || cooldown}
            className="w-full bg-primary text-primary-foreground py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">
          Don't have an account? <Link to="/register" className="text-primary hover:underline">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
