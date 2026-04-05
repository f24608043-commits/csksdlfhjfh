import React from 'react';
import { WorkHiveLayout } from '../components/WorkHiveLayout';

const TaskItem = ({ title, progress, status, color }: {
  title: string,
  progress: number,
  status: string,
  color: string
}) => (
  <div className="flex items-center gap-4 p-4 hover:bg-white/5 rounded-2xl transition-all cursor-pointer group group-hover:shadow-md">
    <div className="relative w-14 h-14 flex items-center justify-center flex-shrink-0">
      <svg className="w-full h-full transform -rotate-90">
        <circle className="text-white/5" cx="28" cy="28" fill="transparent" r="24" stroke="currentColor" strokeWidth="4"></circle>
        <circle className={`text-${color}`} cx="28" cy="28" fill="transparent" r="24" stroke="currentColor" strokeDasharray="150" strokeDashoffset={150 - (150 * progress / 100)} strokeWidth="4" strokeLinecap="round"></circle>
      </svg>
      <span className="absolute text-[11px] font-black tracking-tight">{progress}%</span>
    </div>
    <div className="flex-1 space-y-1">
      <h4 className="text-sm font-bold text-workhive-text-primary group-hover:text-white transition-colors">{title}</h4>
      <div className="flex items-center gap-1.5">
         <span className={`w-2 h-2 rounded-full bg-${color} ${status === 'Ongoing' ? 'animate-pulse' : ''}`}></span>
         <span className="text-[10px] text-workhive-text-secondary font-black uppercase tracking-widest">{status}</span>
      </div>
    </div>
    <span className="material-symbols-outlined text-sm text-workhive-text-secondary opacity-0 group-hover:opacity-100 transition-opacity">chevron_right</span>
  </div>
);

const NoteCard = ({ title, tags, description, time, links }: {
  title: string,
  tags: string[],
  description: string,
  time: string,
  links?: number
}) => (
  <div className="workhive-card p-8 group relative overflow-hidden">
    <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
      <span className="material-symbols-outlined text-7xl font-light">edit_note</span>
    </div>
    <div className="flex flex-wrap items-center gap-2 mb-6 relative z-10">
      {tags.map(tag => (
        <span key={tag} className="px-3 py-1 rounded-lg bg-workhive-primary/10 text-workhive-primary text-[10px] font-black uppercase tracking-[0.2em]">{tag}</span>
      ))}
    </div>
    <h3 className="text-2xl font-black text-white mb-3 tracking-tighter leading-tight relative z-10">{title}</h3>
    <p className="text-workhive-text-secondary text-sm leading-relaxed mb-8 relative z-10 group-hover:text-gray-300 transition-colors">{description}</p>
    <div className="flex items-center gap-6 text-[10px] text-workhive-text-secondary font-black uppercase tracking-widest relative z-10">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-xs">link</span> {links} Linked Tasks
      </div>
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-xs">schedule</span> {time}
      </div>
    </div>
  </div>
);

const Profile = () => {
    return (
        <WorkHiveLayout activeTab="profile">
            <div className="space-y-12">
                {/* Header Profile Section */}
                <section className="relative">
                    <div className="flex flex-col md:flex-row items-center md:items-end gap-10">
                        <div className="relative group">
                            <div className="absolute -inset-2 bg-gradient-to-tr from-indigo-500 via-purple-500 to-emerald-500 rounded-full blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
                            <img 
                                src="https://lh3.googleusercontent.com/aida-public/AB6AXuA1vSx4mvULOAHzURMFH5ZnRiZFi_cUsMjIoMssCbAajJIKF1QW7L5uXREroxGdYDeG9j6PWDSvL2EWlPHkzDC2WmI0z9z_Af_igMXDlKXoaJAp0x0ynTQuZ-M7JiOKkH70bxOzuYBb3Z3R0XEqD2FO8MT4kW6TAPUEcoNPNXSot5uQ4YQ1PKuOT0UUZbq5_PsQS6Ctdi-o-r8MTva8Cj_SMh4Np-PsfQL2CbrQ88nDtoZoIF8vivjza_4lDMHjdhN9owv74n5X02c" 
                                alt="Profile Avatar" 
                                className="relative w-40 h-40 md:w-52 md:h-52 rounded-full object-cover border-[6px] border-workhive-background shadow-2xl" 
                            />
                            <button className="absolute bottom-2 right-6 bg-workhive-primary text-white p-3 rounded-2xl shadow-2xl scale-100 active:scale-95 transition-transform border-4 border-workhive-background">
                                <span className="material-symbols-outlined text-sm">edit</span>
                            </button>
                        </div>
                        <div className="flex-1 text-center md:text-left space-y-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                <div className="space-y-2">
                                    <h2 className="text-4xl md:text-6xl font-black tracking-tight text-white leading-none">Abu Bakar</h2>
                                    <p className="text-workhive-text-secondary font-medium text-lg md:text-xl">Senior Design Lead • Building the <span className="text-workhive-primary">future</span> of AI ecosystems</p>
                                </div>
                                <div className="flex gap-3">
                                    <button className="px-8 py-3.5 bg-white/5 border border-white/5 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-white/10 transition-all active:scale-95">Edit Profile</button>
                                    <button className="px-4 py-3.5 bg-workhive-primary rounded-2xl text-white shadow-lg shadow-indigo-500/20 active:scale-95 transition-transform"><span className="material-symbols-outlined text-sm">share</span></button>
                                </div>
                            </div>
                            {/* Tags/Skills Area */}
                            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                                {['Architecture', 'Systems Design', 'UX/UI', 'SaaS', 'AI Eng'].map(tag => (
                                    <span key={tag} className="px-4 py-1.5 rounded-full border border-white/5 bg-white/5 text-[9px] font-black uppercase tracking-widest text-workhive-text-secondary">{tag}</span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Quick Stats Bento */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 bg-white/5 p-4 rounded-[2.5rem] border border-white/5 backdrop-blur-md">
                        {[
                          { label: 'Communities', value: '08', icon: 'hub', color: 'indigo-400' },
                          { label: 'Tasks Completed', value: '24', icon: 'task_alt', color: 'emerald-400' },
                          { label: 'Messages Sent', value: '142', icon: 'send_and_archive', color: 'purple-400' }
                        ].map((stat, i) => (
                           <div key={i} className="flex items-center justify-between p-6 hover:bg-white/5 rounded-3xl transition-all group">
                              <div>
                                <p className="text-[9px] uppercase tracking-[0.2em] text-workhive-text-secondary font-black mb-1">{stat.label}</p>
                                <p className="text-4xl font-black text-white tracking-tighter leading-none">{stat.value}</p>
                              </div>
                              <div className={`h-14 w-14 rounded-2xl bg-white/5 flex items-center justify-center text-gray-500 group-hover:text-${stat.color} transition-colors`}>
                                 <span className="material-symbols-outlined text-3xl">{stat.icon}</span>
                              </div>
                           </div>
                        ))}
                    </div>
                </section>

                {/* Content Tabs Navigation */}
                <div className="flex items-center gap-12 border-b border-white/5 overflow-x-auto no-scrollbar pt-6">
                    {['Notes', 'Tasks', 'Communities', 'Archives'].map((tab, i) => (
                        <button key={tab} className={`pb-6 text-xs font-black uppercase tracking-[0.3em] transition-all whitespace-nowrap border-b-2 relative ${i === 0 ? 'text-workhive-primary border-workhive-primary' : 'text-workhive-text-secondary border-transparent hover:text-white'}`}>
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Content Grids */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Notes (8 Cols) */}
                    <div className="lg:col-span-12 xl:col-span-8 space-y-8">
                         <NoteCard 
                           title="Neural Interface Design Systems" 
                           tags={['AI', 'Haptics', 'Design']}
                           description="Deep exploration of haptic feedback loops in low-latency environments. Need to sync with hardware team on benchmarks and latency spikes during neural state transitions."
                           time="2h ago"
                           links={3}
                         />
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="workhive-card p-8 group">
                                <h4 className="text-lg font-black text-white mb-3 tracking-tight">Workspace V2.4 Specs</h4>
                                <p className="text-xs text-workhive-text-secondary leading-relaxed mb-6">Initial benchmarks for the bento layout engine. Performance looks solid at 60fps on mobile with glassmorphism enabled.</p>
                                <div className="flex justify-between items-center">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-lg">Performance</span>
                                    <span className="material-symbols-outlined text-sm text-gray-500 cursor-pointer hover:text-white transition-colors">more_horiz</span>
                                </div>
                            </div>
                            <div className="workhive-card p-8 group">
                                <h4 className="text-lg font-black text-white mb-3 tracking-tight">Community Growth Strategy</h4>
                                <p className="text-xs text-workhive-text-secondary leading-relaxed mb-6">Planning for Q4 celestial invites. Focus on high-signal content to maintain network quality during the expansion phase.</p>
                                <div className="flex justify-between items-center">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-lg">Growth</span>
                                    <span className="material-symbols-outlined text-sm text-gray-500 cursor-pointer hover:text-white transition-colors">more_horiz</span>
                                </div>
                            </div>
                         </div>
                    </div>

                    {/* Tasks & Circles Side View (4 Cols) */}
                    <div className="lg:col-span-12 xl:col-span-4 space-y-8">
                        <div className="workhive-card p-1 shadow-2xl relative overflow-hidden">
                           <div className="p-8 space-y-8 relative z-10 bg-workhive-background/50 backdrop-blur-xl rounded-[1.5rem]">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xl font-black text-white tracking-tight">Active Tasks</h3>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-workhive-primary cursor-pointer hover:underline">Full Backlog</span>
                                </div>
                                <div className="space-y-2">
                                     <TaskItem title="Core UI Audit" progress={75} status="Ongoing" color="indigo-500" />
                                     <TaskItem title="API Integration" progress={20} status="In Review" color="red-500" />
                                     <TaskItem title="SEO Strategy" progress={95} status="Almost Done" color="emerald-500" />
                                     <TaskItem title="Stakeholder Sync" progress={40} status="Scheduled" color="amber-500" />
                                </div>
                           </div>
                           <div className="absolute top-0 right-0 p-32 bg-indigo-500/10 rounded-full blur-[80px] -z-10 translate-x-12 -translate-y-12"></div>
                        </div>

                        <div className="workhive-card p-8 space-y-8">
                             <h3 className="text-xl font-black text-white tracking-tight">Top Hives</h3>
                             <div className="space-y-6">
                                {[
                                  { name: 'AI Design Hub', members: '2.4k', icon: 'auto_awesome', color: 'indigo-500' },
                                  { name: 'Web3 Architects', members: '12k', icon: 'language', color: 'emerald-500' },
                                  { name: 'Creative Tech', members: '820', icon: 'brush', color: 'amber-500' }
                                ].map((hive, i) => (
                                    <div key={i} className="flex items-center gap-4 group cursor-pointer">
                                        <div className={`h-12 w-12 rounded-2xl bg-${hive.color}/10 flex items-center justify-center text-${hive.color} border border-${hive.color}/10 group-hover:bg-${hive.color} group-hover:text-white transition-all`}>
                                            <span className="material-symbols-outlined text-2xl">{hive.icon}</span>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="text-sm font-bold group-hover:text-white transition-colors">{hive.name}</h4>
                                            <p className="text-[10px] text-workhive-text-secondary font-black uppercase tracking-widest">{hive.members} Members</p>
                                        </div>
                                        <button className="opacity-0 group-hover:opacity-100 h-8 w-8 rounded-full border border-white/5 flex items-center justify-center hover:bg-white/10 transition-all">
                                            <span className="material-symbols-outlined text-xs">arrow_forward</span>
                                        </button>
                                    </div>
                                ))}
                             </div>
                             <button className="w-full py-3 bg-white/5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-workhive-text-secondary hover:text-white hover:bg-white/10 transition-all">Explore More Circles</button>
                        </div>
                    </div>
                </div>
            </div>
        </WorkHiveLayout>
    );
};

export default Profile;
