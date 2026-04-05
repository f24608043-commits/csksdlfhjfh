import React from 'react';
import { WorkHiveLayout } from '../components/WorkHiveLayout';

const StatCard = ({ label, value, trend, icon, color }: { 
  label: string, 
  value: string, 
  trend: string, 
  icon: string,
  color: string 
}) => (
  <div className="workhive-card p-6 group">
    <div className="flex justify-between items-start mb-4">
      <div className={`h-12 w-12 rounded-xl flex items-center justify-center border border-white/5 bg-${color}/10 text-${color}`}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <span className={`text-[10px] font-bold uppercase tracking-widest text-${color}`}>{trend}</span>
    </div>
    <p className="text-sm text-workhive-text-secondary font-medium uppercase tracking-widest mb-1">{label}</p>
    <p className="text-3xl font-black text-workhive-text-primary tracking-tighter">{value}</p>
  </div>
);

const ActivityItem = ({ title, time, icon, description, status }: {
  title: string,
  time: string,
  icon: string,
  description: string,
  status?: string
}) => (
  <div className="flex gap-4 p-4 hover:bg-white/5 rounded-xl transition-all cursor-pointer group">
    <div className="h-10 w-10 rounded-lg bg-workhive-surface-highest flex items-center justify-center text-workhive-text-secondary group-hover:text-workhive-primary border border-white/5 transition-colors">
      <span className="material-symbols-outlined text-sm">{icon}</span>
    </div>
    <div className="flex-1 space-y-1">
      <div className="flex justify-between items-center">
        <h4 className="text-sm font-bold">{title}</h4>
        <span className="text-[10px] text-workhive-text-secondary uppercase tracking-widest">{time}</span>
      </div>
      <p className="text-xs text-workhive-text-secondary leading-relaxed">{description}</p>
      {status && (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-workhive-secondary/10 text-workhive-secondary text-[10px] font-bold uppercase tracking-widest mt-2">
          {status}
        </span>
      )}
    </div>
  </div>
);

const Dashboard = () => {
  return (
    <WorkHiveLayout activeTab="dashboard">
      <div className="space-y-10">
        {/* Welcome Section */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-workhive-text-primary">Welcome, Alex</h2>
            <p className="text-workhive-text-secondary font-medium">You have 4 active tasks and 2 unread messages today.</p>
          </div>
          <button className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-br from-workhive-primary to-indigo-600 text-white font-black transition-all hover:shadow-[0_0_30px_rgba(99,102,241,0.4)] active:scale-95">
            <span className="material-symbols-outlined">add_circle</span>
            New Project
          </button>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatCard 
            label="Productivity" 
            value="92%" 
            trend="+5%" 
            icon="trending_up" 
            color="indigo-400" 
          />
          <StatCard 
            label="Active Tasks" 
            value="14" 
            trend="Stable" 
            icon="task_alt" 
            color="emerald-400" 
          />
          <StatCard 
            label="Deep Work" 
            value="4h 20m" 
            trend="-12%" 
            icon="timer" 
            color="amber-400" 
          />
        </section>

        {/* Bento Grid Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Feed */}
          <section className="lg:col-span-8 space-y-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold tracking-tight">Recent Activity</h3>
              <button className="text-xs text-workhive-primary font-bold hover:underline">View All</button>
            </div>
            <div className="workhive-card overflow-hidden">
              <div className="divide-y divide-white/5">
                <ActivityItem 
                  title="Mobile App Prototype" 
                  time="2m ago" 
                  icon="palette" 
                  description="Alex Rivera updated the design system tokens for the celestial theme." 
                  status="In Progress"
                />
                <ActivityItem 
                  title="Q4 Strategy Review" 
                  time="45m ago" 
                  icon="description" 
                  description="Jordan Smith mentioned you in a comment on the growth plan."
                />
                <ActivityItem 
                  title="Database Migration" 
                  time="2h ago" 
                  icon="terminal" 
                  description="Backend systems successfully migrated to Supabase production." 
                  status="Completed"
                />
                <ActivityItem 
                  title="Community Meetup" 
                  time="Yesterday" 
                  icon="group" 
                  description="Scheduled for 4:00 PM in the 'AI Innovators' hive."
                />
              </div>
              <div className="p-4 bg-white/5 flex justify-center">
                <button className="text-[10px] text-workhive-text-secondary uppercase tracking-[0.2em] font-black hover:text-workhive-text-primary transition-colors">Show Older Activity</button>
              </div>
            </div>
          </section>

          {/* Quick Actions / Shortcuts */}
          <section className="lg:col-span-4 space-y-6">
             <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold tracking-tight">Quick Notes</h3>
              <span className="material-symbols-outlined text-workhive-text-secondary cursor-pointer">edit</span>
            </div>
            <div className="workhive-card p-6 space-y-6">
               <div className="space-y-4">
                  <div className="bg-workhive-surface-highest/30 p-4 rounded-xl border border-white/5 space-y-2 group hover:border-workhive-primary/30 transition-all cursor-pointer">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-workhive-primary font-bold uppercase tracking-widest">Ideas</span>
                      <span className="text-[8px] text-workhive-text-secondary uppercase">12:30 PM</span>
                    </div>
                    <p className="text-xs font-bold leading-tight">Implement the new bento grid layout for stats.</p>
                    <p className="text-[10px] text-workhive-text-secondary leading-relaxed">Need to check the glassmorphism opacity levels for accessibility.</p>
                  </div>
                  <div className="bg-workhive-surface-highest/30 p-4 rounded-xl border border-white/5 space-y-2 group hover:border-workhive-primary/30 transition-all cursor-pointer">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Meeting</span>
                      <span className="text-[8px] text-workhive-text-secondary uppercase">Yesterday</span>
                    </div>
                    <p className="text-xs font-bold leading-tight">Sync with hardware team on latency.</p>
                  </div>
               </div>
               <button className="w-full py-3 bg-workhive-surface-highest rounded-xl text-xs font-bold hover:bg-white/10 transition-colors">View All Notes</button>
            </div>

            <div className="workhive-card p-6 bg-gradient-to-br from-indigo-500/10 to-purple-500/5 border-none relative overflow-hidden group">
               <div className="relative z-10 space-y-4">
                 <h4 className="text-lg font-black tracking-tight">Upgrade to Celestial</h4>
                 <p className="text-xs text-workhive-text-secondary leading-relaxed">Get unlimited workspaces, nodes, and priority AI assistant support.</p>
                 <button className="px-5 py-2 bg-white text-black font-black text-[10px] uppercase rounded-full tracking-widest active:scale-95 transition-transform">Learn More</button>
               </div>
               <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:opacity-20 transition-all duration-700 pointer-events-none group-hover:scale-110">
                  <span className="material-symbols-outlined text-[120px]">auto_awesome</span>
               </div>
            </div>
          </section>
        </div>
      </div>
    </WorkHiveLayout>
  );
};

export default Dashboard;
