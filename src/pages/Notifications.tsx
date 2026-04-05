import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { Avatar } from '@/components/Avatar';
import { Task, DirectMessage, Profile } from '@/types';
import { formatDate } from '@/lib/utils';

export default function NotificationsPage() {
  const { profile } = useAuth();
  const [newTasks, setNewTasks] = useState<(Task & { community_name: string; community_slug: string })[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<(Task & { community_name: string; community_slug: string })[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<(Task & { community_name: string; community_slug: string })[]>([]);
  const [unreadDMs, setUnreadDMs] = useState<(DirectMessage & { sender_profile: Profile })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    const load = async () => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const now = new Date().toISOString();
      const oneDayFuture = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const [recentRes, overdueRes, upcomingRes, dmsRes] = await Promise.all([
        supabase
          .from('tasks')
          .select('*, communities(name, slug)')
          .eq('assigned_to', profile.id)
          .gte('created_at', sevenDaysAgo)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('tasks')
          .select('*, communities(name, slug)')
          .eq('assigned_to', profile.id)
          .neq('status', 'done')
          .lt('deadline', now)
          .order('deadline', { ascending: true }),
        supabase
          .from('tasks')
          .select('*, communities(name, slug)')
          .eq('assigned_to', profile.id)
          .neq('status', 'done')
          .gte('deadline', now)
          .lte('deadline', oneDayFuture)
          .order('deadline', { ascending: true }),
        supabase
          .from('direct_messages')
          .select('*, sender:profiles!direct_messages_sender_id_fkey(id, username, display_name, avatar_url)')
          .eq('recipient_id', profile.id)
          .eq('is_read', false)
          .order('sent_at', { ascending: false })
          .limit(20),
      ]);

      if (recentRes.data) setNewTasks(recentRes.data.map((t: any) => ({ ...t, community_name: t.communities?.name || '', community_slug: t.communities?.slug || '' })));
      if (overdueRes.data) setOverdueTasks(overdueRes.data.map((t: any) => ({ ...t, community_name: t.communities?.name || '', community_slug: t.communities?.slug || '' })));
      if (upcomingRes.data) setUpcomingTasks(upcomingRes.data.map((t: any) => ({ ...t, community_name: t.communities?.name || '', community_slug: t.communities?.slug || '' })));
      if (dmsRes.data) setUnreadDMs(dmsRes.data.map((d: any) => ({ ...d, sender_profile: d.sender as Profile })));

      setLoading(false);
    };
    load();
  }, [profile]);

  if (loading) return <WorkHiveLayout activeTab="notifications"><div className="flex h-screen items-center justify-center animate-pulse">Scanning Transmission Hub...</div></WorkHiveLayout>;

  const hasNothing = newTasks.length === 0 && overdueTasks.length === 0 && upcomingTasks.length === 0 && unreadDMs.length === 0;

  return (
    <WorkHiveLayout activeTab="notifications">
      <div className="max-w-xl mx-auto pb-24 pt-10 px-4 space-y-12 animate-in slide-in-from-bottom duration-700">
        
        <header className="px-2">
           <h2 className="text-xl font-bold tracking-tight">Intelligence Hub</h2>
           <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">Active Alerts & Transmissions</p>
        </header>

        <section className="space-y-10">
          {hasNothing && (
            <div className="py-24 bg-white rounded-3xl border border-dashed border-[#E5E5E5] flex flex-col items-center justify-center space-y-4 opacity-30">
               <span className="material-symbols-outlined text-6xl">circle_notifications</span>
               <p className="text-[10px] font-bold uppercase tracking-[0.4em]">Signal Clear</p>
            </div>
          )}

          {overdueTasks.length > 0 && (
            <NotificationCard title="Immediate Compliance Required" type="urgent">
              {overdueTasks.map(t => (
                <NotificationItem 
                  key={t.id} 
                  to={`/c/${t.community_slug}/tasks`}
                  title={t.title}
                  subtitle={`Failed deadline in ${t.community_name}`}
                  info={`Critical: ${formatDate(t.deadline!)}`}
                  icon="report_gmailerrorred"
                  iconColor="text-red-500"
                />
              ))}
            </NotificationCard>
          )}

          {unreadDMs.length > 0 && (
            <NotificationCard title="Incoming Direct Signals" type="signal">
              {unreadDMs.map(d => (
                <Link key={d.id} to={`/messages/${d.sender_profile.username}`} className="flex items-center gap-4 py-4 group animate-in fade-in duration-500 hover:bg-[#F7F7F7] px-2 rounded-2xl transition-all">
                    <div className="h-12 w-12 rounded-full border border-[#E5E5E5] p-0.5 bg-white overflow-hidden shrink-0">
                       <div className="h-full w-full rounded-full border border-black/5 overflow-hidden bg-[#F7F7F7]">
                          {d.sender_profile.avatar_url ? (
                             <img src={d.sender_profile.avatar_url} className="h-full w-full object-cover" />
                          ) : (
                             <div className="h-full w-full flex items-center justify-center text-sm font-bold uppercase">{d.sender_profile.display_name[0]}</div>
                          )}
                       </div>
                    </div>
                    <div className="flex-1 min-w-0 space-y-0.5">
                       <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold truncate group-hover:text-indigo-600 transition-colors">{d.sender_profile.display_name}</h4>
                          <span className="text-[9px] font-bold text-[#888] uppercase">{formatDate(d.sent_at)}</span>
                       </div>
                       <p className="text-[11px] text-[#555] line-clamp-1">{d.content}</p>
                    </div>
                </Link>
              ))}
            </NotificationCard>
          )}

          {upcomingTasks.length > 0 && (
            <NotificationCard title="Urgent Timeouts" type="standard">
              {upcomingTasks.map(t => (
                <NotificationItem 
                  key={t.id} 
                  to={`/c/${t.community_slug}/tasks`}
                  title={t.title}
                  subtitle={`Task nearing deadline in ${t.community_name}`}
                  info={`Due: ${formatDate(t.deadline!)}`}
                  icon="alarm"
                />
              ))}
            </NotificationCard>
          )}

          {newTasks.length > 0 && (
            <NotificationCard title="New Directives" type="standard">
              {newTasks.map(t => (
                <NotificationItem 
                  key={t.id} 
                  to={`/c/${t.community_slug}/tasks`}
                  title={t.title}
                  subtitle={`New assignment in ${t.community_name}`}
                  info={`Received: ${formatDate(t.created_at)}`}
                  icon="assignment_ind"
                />
              ))}
            </NotificationCard>
          )}
        </section>
      </div>
    </WorkHiveLayout>
  );
}

const NotificationCard = ({ children, title, type }: { children: React.ReactNode, title: string, type: 'urgent' | 'standard' | 'signal' }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-3 px-2">
      <div className={`h-1.5 w-1.5 rounded-full ${type === 'urgent' ? 'bg-red-500' : type === 'signal' ? 'bg-indigo-500' : 'bg-amber-500'} animate-pulse`}></div>
      <h3 className="text-[10px] font-bold text-[#888] uppercase tracking-[0.2em]">{title}</h3>
    </div>
    <div className="bg-white rounded-3xl border border-[#E5E5E5] p-2 space-y-1">
       {children}
    </div>
  </div>
);

const NotificationItem = ({ to, title, subtitle, info, icon, iconColor = "text-[#111]" }: { to: string, title: string, subtitle: string, info: string, icon?: string, iconColor?: string }) => (
  <Link to={to} className="flex items-center gap-4 py-4 group animate-in fade-in duration-500 hover:bg-[#F7F7F7] px-4 rounded-2xl transition-all">
    {icon && (
      <div className="h-10 w-10 bg-[#F7F7F7] rounded-xl flex items-center justify-center shadow-sm shrink-0">
         <span className={`material-symbols-outlined text-lg ${iconColor}`}>{icon}</span>
      </div>
    )}
    <div className="flex-1 min-w-0 space-y-0.5">
       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h4 className="text-sm font-bold truncate group-hover:text-[#00FF00] transition-colors">{title}</h4>
          <span className="text-[9px] font-bold text-[#AAA] uppercase">{info}</span>
       </div>
       <p className="text-[11px] text-[#888] line-clamp-1">{subtitle}</p>
    </div>
  </Link>
);

