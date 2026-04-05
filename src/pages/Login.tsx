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

  if (loading) return <div className="p-8 font-black uppercase text-2xl">Loading...</div>;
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
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-6 md:p-12 lg:p-24 selection:bg-[#FF0000] selection:text-white">
      <div className="w-full max-w-[540px]">
        {/* Brand Header */}
        <div className="text-center mb-16 space-y-6">
            <div className="inline-block border-[4px] border-black bg-[#00FF00] px-4 py-1 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-['Space_Mono']">
               <span className="text-[14px] font-black text-black uppercase tracking-[0.4em]">AUTHENTICATION GATE</span>
            </div>
            <h1 className="text-7xl md:text-9xl font-black text-black tracking-tighter uppercase leading-none font-['Archivo_Black']">
              WORK<span className="underline decoration-[#0000FF] decoration-[12px] underline-offset-8">HIVE</span>
            </h1>
        </div>

        {/* Login Card */}
        <div className="border-[4px] border-black bg-white p-10 md:p-16 shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] transition-all hover:translate-x-[-4px] hover:translate-y-[-4px] hover:shadow-[20px_20px_0px_0px_rgba(0,0,0,1)]">
           <div className="space-y-12">
              <button
                onClick={handleGoogleSignIn}
                className="w-full h-20 border-[4px] border-black bg-white flex items-center justify-center gap-6 text-xs font-black text-black uppercase tracking-[0.4em] hover:bg-yellow-50 transition-all active:translate-y-1 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-['Archivo_Black']"
              >
                <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6 border-[2px] border-black" />
                <span>SIGN IN WITH GOOGLE</span>
              </button>

              <div className="flex items-center gap-8">
                 <div className="h-1 flex-1 bg-black"></div>
                 <span className="text-xs font-black uppercase tracking-[0.5em] font-['Space_Mono']">OR</span>
                 <div className="h-1 flex-1 bg-black"></div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-10">
                <div className="space-y-8">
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
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                       <label className="text-[12px] font-black text-black uppercase tracking-[0.4em] font-['Space_Mono']">PASSWORD</label>
                       <span className="text-[10px] font-black text-[#0000FF] uppercase tracking-[0.2em] hover:underline underline-offset-4 cursor-pointer">FORGOT?</span>
                    </div>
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
                </div>

                {error && (
                   <div className="border-[4px] border-black bg-[#FF0000] p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                      <p className="text-xs text-white font-black uppercase tracking-widest text-center">{error}</p>
                   </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || cooldown}
                  className="w-full h-20 bg-black text-white text-sm font-black uppercase tracking-[0.6em] hover:bg-[#0000FF] transition-all active:translate-y-1 shadow-[8px_8px_0px_0px_rgba(0,255,0,1)] disabled:opacity-50 font-['Archivo_Black']"
                >
                   {submitting ? 'PROCESSING...' : 'ESTABLISH LINK'}
                </button>
              </form>
           </div>
        </div>

        {/* Footer Link */}
        <div className="mt-16 text-center border-[4px] border-black bg-white p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            <p className="text-xs font-black text-black uppercase tracking-[0.4em] font-['Space_Mono']">
              NO ACCOUNT? <Link to="/register" className="text-[#0000FF] hover:underline underline-offset-8 decoration-[3px]">REGISTER HERE</Link>
            </p>
        </div>
      </div>
    </div>
  );
}


