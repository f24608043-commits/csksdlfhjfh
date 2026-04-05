import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { supabase } from '@/integrations/supabase/client';

interface WorkHiveLayoutProps {
  children: React.ReactNode;
  activeTab?: string;
}

export const WorkHiveLayout: React.FC<WorkHiveLayoutProps> = ({ children, activeTab = 'dashboard' }) => {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const navItems = [
    { id: 'dashboard', icon: 'home', label: 'Home', to: '/dashboard' },
    { id: 'explore', icon: 'explore', label: 'Explore', to: '/explore' },
    { id: 'messages', icon: 'chat_bubble', label: 'Messages', to: '/messages' },
    { id: 'profile', icon: 'person', label: 'Profile', to: '/profile' }
  ];

  return (
    <div className="min-h-screen bg-[#F7F7F7] text-[#111] font-['Inter'] selection:bg-[#00FF00] selection:text-[#111]">
      {/* Top Header - Instagram Inspired */}
      <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white/80 backdrop-blur-md border-b border-[#E5E5E5] flex items-center px-4 md:px-8">
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2 group">
             <div className="h-8 w-8 bg-[#111] rounded-xl flex items-center justify-center transition-all group-hover:rotate-12 shadow-sm">
                <span className="material-symbols-outlined text-white text-xl">hive</span>
             </div>
             <span className="font-bold text-lg tracking-tight hidden sm:block">WorkHive</span>
          </Link>

          <div className="flex-1 max-w-sm mx-12 hidden md:block">
             <div className="relative group">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#999] text-xl">search</span>
                <input 
                  type="text" 
                  placeholder="Intelligence Search..." 
                  className="w-full bg-[#F2F2F2] border-none rounded-xl py-2 pl-10 pr-4 text-xs font-medium focus:ring-1 focus:ring-[#111]/10 outline-none transition-all"
                />
             </div>
          </div>

          <div className="flex items-center gap-4 md:gap-5">
             <button onClick={() => navigate('/notifications')} className="relative p-2 hover:bg-[#F2F2F2] rounded-full transition-all text-[#111]">
                <span className={`material-symbols-outlined text-2xl ${activeTab === 'notifications' ? 'fill-1 font-bold' : ''}`}>notifications</span>
                <div className="absolute top-2 right-2 h-2 w-2 bg-[#FF4444] rounded-full border-2 border-white"></div>
             </button>
             <button onClick={() => navigate('/messages')} className="p-2 hover:bg-[#F2F2F2] rounded-full transition-all text-[#111] block md:hidden">
                <span className="material-symbols-outlined text-2xl">chat_bubble</span>
             </button>
             <div 
               onClick={() => navigate('/profile')}
               className="h-8 w-8 rounded-full border border-[#E5E5E5] overflow-hidden cursor-pointer hover:opacity-80 transition-all shadow-sm"
             >
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-[#111] text-white flex items-center justify-center text-[10px] font-bold uppercase">{profile?.display_name?.[0] || 'U'}</div>
                )}
             </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="pt-20 pb-28 md:pb-16 max-w-5xl mx-auto px-4">
        {children}
      </main>

      {/* Bottom Navigation Bar - Instagram Style */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white/90 backdrop-blur-md border-t border-[#E5E5E5] z-[60] flex items-center justify-around px-4">
         <div className="max-w-md mx-auto w-full flex justify-around items-center">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <Link 
                  key={item.id}
                  to={item.to}
                  className="flex flex-col items-center justify-center transition-all group py-1 px-3"
                >
                  <span className={`material-symbols-outlined text-2xl ${active ? 'text-[#111] scale-110' : 'text-[#888] group-hover:text-[#111]'}`} style={active ? { fontVariationSettings: "'FILL' 1" } : {}}>
                    {item.icon}
                  </span>
                </Link>
              );
            })}
            <button 
              onClick={handleSignOut}
              className="flex flex-col items-center justify-center text-[#888] hover:text-[#FF4444] transition-all p-1"
            >
              <span className="material-symbols-outlined text-2xl">logout</span>
            </button>
         </div>
      </nav>
    </div>
  );
};


