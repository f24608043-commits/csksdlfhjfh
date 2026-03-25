import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { lovable } from '@/integrations/lovable/index';
import { sanitizeUsername, sanitizeText } from '@/lib/utils';

export default function RegisterPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <div className="p-8 text-foreground">Loading...</div>;
  if (user) return <Navigate to="/dashboard" replace />;

  const handleGoogleSignIn = async () => {
    const { error } = await lovable.auth.signInWithOAuth('google', {
      redirect_uri: window.location.origin,
    });
    if (error) setError(String(error));
  };

  const checkUsername = async () => {
    if (!username.trim()) return;
    const { data } = await supabase.from('profiles').select('id').eq('username', username.trim()).maybeSingle();
    if (data) setFieldErrors(prev => ({ ...prev, username: '✗ Taken' }));
    else setFieldErrors(prev => { const n = { ...prev }; delete n.username; return { ...n, usernameOk: '' }; });
  };

  const handleUsernameChange = (val: string) => {
    setUsername(sanitizeUsername(val));
    setFieldErrors(prev => { const n = { ...prev }; delete n.username; delete n.usernameOk; return n; });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fieldErrors.username) return;
    if (password !== confirmPassword) {
      setFieldErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match.' }));
      return;
    }
    setSubmitting(true);
    const { data: authData, error: authErr } = await supabase.auth.signUp({ email: email.trim(), password });
    if (authErr) { setError(authErr.message); setSubmitting(false); return; }
    if (authData.user) {
      const { error: profileErr } = await supabase.from('profiles').insert({
        id: authData.user.id,
        username: username.trim(),
        display_name: sanitizeText(displayName.trim()),
      });
      if (profileErr) {
        setError(profileErr.message.includes('unique') ? 'Username already taken.' : profileErr.message);
        setSubmitting(false);
        return;
      }
      navigate('/dashboard');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-sm border border-border p-8">
        <h1 className="text-2xl font-bold text-center text-foreground mb-6">Create your account</h1>

        <button
          onClick={handleGoogleSignIn}
          className="w-full border border-border flex items-center justify-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-secondary/50 mb-4"
        >
          Continue with Google
        </button>

        <div className="text-xs text-muted-foreground text-center my-4">or</div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-foreground mb-1">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              required
              maxLength={50}
              className="w-full border border-input px-3 py-2 text-sm text-foreground bg-background focus:outline-none focus:border-primary"
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-foreground mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={e => handleUsernameChange(e.target.value)}
              onBlur={checkUsername}
              required
              maxLength={20}
              className="w-full border border-input px-3 py-2 text-sm text-foreground bg-background focus:outline-none focus:border-primary"
            />
            {fieldErrors.username && <p className="text-xs text-destructive mt-1">{fieldErrors.username}</p>}
            {!fieldErrors.username && 'usernameOk' in fieldErrors && username.trim() && (
              <p className="text-xs text-green-600 mt-1">✓ Available</p>
            )}
          </div>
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
          <div className="mb-4">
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
          <div className="mb-4">
            <label className="block text-sm font-medium text-foreground mb-1">Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={e => { setConfirmPassword(e.target.value); setFieldErrors(prev => { const n = { ...prev }; delete n.confirmPassword; return n; }); }}
              required
              minLength={8}
              className="w-full border border-input px-3 py-2 text-sm text-foreground bg-background focus:outline-none focus:border-primary"
            />
            {fieldErrors.confirmPassword && <p className="text-xs text-destructive mt-1">{fieldErrors.confirmPassword}</p>}
          </div>
          {error && <p className="text-xs text-destructive mb-4">{error}</p>}
          <button
            type="submit"
            disabled={submitting || !!fieldErrors.username}
            className="w-full bg-primary text-primary-foreground py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">
          Already have an account? <Link to="/login" className="text-primary hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
