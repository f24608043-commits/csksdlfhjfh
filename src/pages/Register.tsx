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

  if (loading) return <div className="p-8 font-black uppercase text-2xl">Loading...</div>;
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
    else setFieldErrors(prev => { const n = { ...prev }; delete n.username; return { ...n, usernameOk: '✓ Valid' }; });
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
    <div className="min-h-screen bg-white flex items-center justify-center p-6 md:p-12 lg:p-24 selection:bg-[#FF0000] selection:text-white pb-32">
      <div className="w-full max-w-[640px]">
        {/* Brand Header */}
        <div className="text-center mb-16 space-y-6">
            <div className="inline-block border-[4px] border-black bg-[#00FF00] px-4 py-1 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-['Space_Mono']">
               <span className="text-[14px] font-black text-black uppercase tracking-[0.4em]">REGISTRATION TERMINAL</span>
            </div>
            <h1 className="text-6xl md:text-8xl font-black text-black tracking-tighter uppercase leading-none font-['Archivo_Black']">
              JOIN THE <span className="text-[#0000FF] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] px-3">HIVE</span>
            </h1>
        </div>

        {/* Register Card */}
        <div className="border-[4px] border-black bg-white p-10 md:p-16 shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] transition-all hover:translate-x-[-4px] hover:translate-y-[-4px] hover:shadow-[20px_20px_0px_0px_rgba(0,0,0,1)]">
           <div className="space-y-12">
              <button
                onClick={handleGoogleSignIn}
                className="w-full h-20 border-[4px] border-black bg-white flex items-center justify-center gap-6 text-xs font-black text-black uppercase tracking-[0.4em] hover:bg-yellow-50 transition-all active:translate-y-1 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-['Archivo_Black']"
              >
                <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6 border-[2px] border-black" />
                <span>REGISTER WITH GOOGLE</span>
              </button>

              <div className="flex items-center gap-8">
                 <div className="h-1 flex-1 bg-black"></div>
                 <span className="text-xs font-black uppercase tracking-[0.5em] font-['Space_Mono']">OR</span>
                 <div className="h-1 flex-1 bg-black"></div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-3">
                    <label className="text-[12px] font-black text-black uppercase tracking-[0.4em] font-['Space_Mono']">DISPLAY NAME</label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={e => setDisplayName(e.target.value)}
                      required
                      maxLength={50}
                      placeholder="YOUR NAME"
                      className="w-full h-18 border-[4px] border-black bg-white p-4 text-sm font-black uppercase focus:outline-none focus:bg-yellow-50 transition-all placeholder:text-black/30 font-['Space_Mono']"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[12px] font-black text-black uppercase tracking-[0.4em] font-['Space_Mono']">UNIQUE USERNAME</label>
                    <div className="relative">
                       <input
                        type="text"
                        value={username}
                        onChange={e => handleUsernameChange(e.target.value)}
                        onBlur={checkUsername}
                        required
                        maxLength={20}
                        placeholder="USERNAME"
                        className={`w-full h-18 border-[4px] bg-white p-4 text-sm font-black uppercase focus:outline-none focus:bg-yellow-50 transition-all placeholder:text-black/30 font-['Space_Mono'] ${fieldErrors.username ? 'border-[#FF0000]' : 'border-black'}`}
                      />
                       {fieldErrors.username && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-white bg-[#FF0000] px-2 py-1 border-[2px] border-black uppercase tracking-widest">{fieldErrors.username}</span>}
                       {fieldErrors.usernameOk && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-black bg-[#00FF00] px-2 py-1 border-[2px] border-black uppercase tracking-widest">{fieldErrors.usernameOk}</span>}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[12px] font-black text-black uppercase tracking-[0.4em] font-['Space_Mono']">EMAIL ADDRESS</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    placeholder="YOU@EMAIL.COM"
                    className="w-full h-18 border-[4px] border-black bg-white p-4 text-base font-black uppercase focus:outline-none focus:bg-yellow-50 transition-all placeholder:text-black/30 font-['Space_Mono']"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-3">
                    <label className="text-[12px] font-black text-black uppercase tracking-[0.4em] font-['Space_Mono']">CHOOSE PASSWORD</label>
                    <input
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      minLength={8}
                      placeholder="••••••••"
                      className="w-full h-18 border-[4px] border-black bg-white p-4 text-base font-black uppercase focus:outline-none focus:bg-yellow-50 transition-all placeholder:text-black/30 font-['Space_Mono']"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[12px] font-black text-black uppercase tracking-[0.4em] font-['Space_Mono']">CONFIRM PASSWORD</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={e => { setConfirmPassword(e.target.value); setFieldErrors(prev => { const n = { ...prev }; delete n.confirmPassword; return n; }); }}
                      required
                      minLength={8}
                      placeholder="••••••••"
                      className={`w-full h-18 border-[4px] bg-white p-4 text-base font-black uppercase focus:outline-none focus:bg-yellow-50 transition-all placeholder:text-black/30 font-['Space_Mono'] ${fieldErrors.confirmPassword ? 'border-[#FF0000]' : 'border-black'}`}
                    />
                  </div>
                </div>

                {error && (
                   <div className="border-[4px] border-black bg-[#FF0000] p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                      <p className="text-xs text-white font-black uppercase tracking-widest text-center">{error}</p>
                   </div>
                )}
                {fieldErrors.confirmPassword && (
                   <div className="border-[8px] border-black bg-white p-4 shadow-[4px_4px_0px_0px_rgba(255,0,0,1)]">
                      <p className="text-xs text-[#FF0000] font-black uppercase tracking-widest text-center">{fieldErrors.confirmPassword}</p>
                   </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !!fieldErrors.username}
                  className="w-full h-20 bg-black text-white text-sm font-black uppercase tracking-[0.6em] hover:bg-[#0000FF] transition-all active:translate-y-1 shadow-[8px_8px_0px_0px_rgba(0,255,0,1)] disabled:opacity-50 font-['Archivo_Black']"
                >
                   {submitting ? 'PROCESSING...' : 'INITIALIZE REGISTRATION'}
                </button>
              </form>
           </div>
        </div>

        {/* Footer Link */}
        <div className="mt-16 text-center border-[4px] border-black bg-white p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            <p className="text-xs font-black text-black uppercase tracking-[0.4em] font-['Space_Mono']">
              ALREADY REGISTERED? <Link to="/login" className="text-[#0000FF] hover:underline underline-offset-8 decoration-[3px]">LOGIN HERE</Link>
            </p>
        </div>
      </div>
    </div>
  );
}


