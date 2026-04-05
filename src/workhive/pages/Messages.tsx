import React, { useState } from 'react';
import { WorkHiveLayout } from '../components/WorkHiveLayout';

const ChatItem = ({ name, lastMessage, time, avatar, active, typing, online }: {
  name: string,
  lastMessage: string,
  time: string,
  avatar: string,
  active?: boolean,
  typing?: boolean,
  online?: boolean
}) => (
  <div className={`flex items-center gap-4 p-4 hover:bg-white/5 rounded-2xl transition-all cursor-pointer group mb-2 border-l-4 ${active ? 'bg-white/10 border-indigo-500 shadow-xl' : 'border-transparent'}`}>
    <div className="relative flex-shrink-0">
      <img src={avatar} alt={name} className="w-12 h-12 rounded-full border border-white/5" />
      {online && <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-workhive-background rounded-full"></span>}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex justify-between items-baseline mb-1">
        <span className={`font-bold truncate ${active ? 'text-white' : 'text-workhive-text-primary'}`}>{name}</span>
        <span className="text-[9px] text-workhive-text-secondary uppercase tracking-widest">{time}</span>
      </div>
      {typing ? (
        <span className="text-xs text-workhive-primary font-bold italic animate-pulse">Typing...</span>
      ) : (
        <p className={`text-xs truncate ${active ? 'text-gray-300' : 'text-workhive-text-secondary'}`}>{lastMessage}</p>
      )}
    </div>
  </div>
);

const MessageBubble = ({ text, time, sent, avatar, delivered }: {
  text: string,
  time: string,
  sent?: boolean,
  avatar?: string,
  delivered?: boolean
}) => (
  <div className={`flex gap-3 max-w-[85%] ${sent ? 'ml-auto flex-row-reverse' : ''}`}>
    {!sent && <img src={avatar} alt="Sender" className="w-8 h-8 rounded-full self-end border border-white/5" />}
    <div className={`flex flex-col gap-1.5 ${sent ? 'items-end' : ''}`}>
      <div className={`p-4 rounded-2xl shadow-lg border border-white/5 leading-relaxed text-sm ${sent ? 'bg-gradient-to-br from-indigo-500 to-indigo-600 text-white rounded-br-none shadow-indigo-500/10' : 'bg-workhive-surface-low text-workhive-text-primary rounded-bl-none'}`}>
        {text}
      </div>
      <div className="flex items-center gap-1.5 px-1 opacity-60">
        <span className="text-[10px] uppercase font-bold tracking-widest">{time}</span>
        {sent && (
          <span className={`material-symbols-outlined text-xs ${delivered ? 'text-emerald-400' : 'text-gray-400'}`} style={{ fontVariationSettings: "'FILL' 1" }}>
            {delivered ? 'check_circle' : 'circle'}
          </span>
        )}
      </div>
    </div>
  </div>
);

const Messages = () => {
    const [message, setMessage] = useState('');

    return (
        <WorkHiveLayout activeTab="messages">
            <div className="flex bg-workhive-surface-lowest border border-white/5 rounded-[2rem] overflow-hidden h-[calc(100vh-160px)] shadow-2xl">
                {/* Conversation List */}
                <section className="hidden md:flex flex-col w-96 border-r border-white/5 bg-workhive-background">
                    <div className="p-6 space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-black tracking-tight text-workhive-text-primary">Conversations</h2>
                            <button className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
                                <span className="material-symbols-outlined text-sm">edit_square</span>
                            </button>
                        </div>
                        <div className="relative group">
                            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-workhive-text-secondary group-focus-within:text-workhive-primary transition-colors text-sm">search</span>
                            <input 
                                type="text" 
                                placeholder="Search messages..." 
                                className="w-full bg-workhive-surface-low border border-white/5 rounded-xl py-3 pl-10 pr-4 text-sm text-workhive-text-primary placeholder:text-workhive-text-secondary focus:outline-none focus:ring-1 focus:ring-workhive-primary/30 transition-all font-medium"
                            />
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto px-4 pb-12 no-scrollbar">
                        <ChatItem 
                            name="Jordan Smith" 
                            lastMessage="That bento grid layout looks fire. We should definitely implement it across all dashboards." 
                            time="12:45 PM" 
                            avatar="https://lh3.googleusercontent.com/aida-public/AB6AXuBZQS45AblGkl8SWhZfy2vy4jN591Xr2FHiUdTEwuym7QI9qBD-pGkK_9e_Pc3OzPcpDbMVyIvDOIWULik6eF_izcZxuG3l1N9QAsFVWgEAQph3hqQo3N6-OkgaU0kNW_B9CQvYUWas15bOf87TxivFpYBIrH5_6jvxmc-xkA4qXPoMgxzvA870SbWn0zSdGkjSyb2q9q6J4R1KBN3KAowT7QOcHmBnOKVfovQeE92FkIiit0l0GTEWfuRXP57ta6F_TJWCyvodG7c" 
                            active 
                            online
                        />
                        <ChatItem 
                            name="Alex Rivera" 
                            lastMessage="Typing..." 
                            time="Yesterday" 
                            avatar="https://lh3.googleusercontent.com/aida-public/AB6AXuBalLBDFT8j03RFri2CKFhPsg0hxrjHbaATTJGk3ybpQ6bx_sX6zmpiwztYOquJcKXM-cDV6lpA91DIpWIv7eiJIFherikM3O9YtN6uEA0Bo407Af3amGkJ1B0oLKvqCU_Q_pTZt92du-o_1x8cx-cdZU-t1xKSSl6EHnVwBLCado3TyghuD5NKwIqYKkd5XW2gA1JSRpp0Ce6zuYof05OIfnUpDFA8q0vvLi_7S4cdVQh_hv6jRWeZ76rXYS507lubRClIiD8lLfE" 
                            typing
                        />
                         <ChatItem 
                            name="Creative Circle" 
                            lastMessage="Sarah sent a prototype." 
                            time="Mon" 
                            avatar="https://lh3.googleusercontent.com/aida-public/AB6AXuBSwRfCC1VI2UUhwPwEyWn5q3K_TLFgm3Hq3kHaujfZ1Prds9WkAgjBquIABfcF3XpnJcbYlK7Br2hEgsXwEUQ0co4xvE6o2xDZE_HzwTub21Q4O3ZSgmv0WZ41QKyJwpTbavTDHBmRR81Ytt6nlmK_hkwWLjL4AS7EZwRMv5qgYN3x5WufVsqmpYYGQggHRge3pDY-MGqzkh2duY1ECJZxQWIYXVBu_zMeXWTeLxHfeXMW453PhY8xYddLG6DXSpouhCpyzeH9mjM" 
                        />
                         <ChatItem 
                            name="Dave Cooper" 
                            lastMessage="Finalizing the API docs now." 
                            time="Fri" 
                            avatar="https://lh3.googleusercontent.com/aida-public/AB6AXuCFmSvy-kV-HAQZaxb11-G6SmDYN5AsPFekg0txBxV09aXQbf_S4IHKC9NbknAQ6PZOfpDAqfOV2q611EQCltacaobxadqQ1bfB6IMVFg6F3gXBwpj3sGOluPXgHxyciBcyoRYRuLFV3AVqAaY39L-_fidv8y9Pio-we7XEhWLXc0TukPFSyZjajHnB0Q4qcwLk5h_rTT-Iwbb-yM9hG-y9me9idd7NM6mQYUVSdVEuFB1-ucPIBis0wun_zTAQM5ELBQM5sv3WJDw" 
                        />
                    </div>
                </section>

                {/* Chat Window */}
                <section className="flex-1 flex flex-col bg-workhive-surface-lowest relative">
                    {/* Header */}
                    <div className="flex items-center justify-between px-8 py-4 bg-workhive-background border-b border-white/5 z-10">
                        <div className="flex items-center gap-4">
                             <div className="relative">
                                <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuBZQS45AblGkl8SWhZfy2vy4jN591Xr2FHiUdTEwuym7QI9qBD-pGkK_9e_Pc3OzPcpDbMVyIvDOIWULik6eF_izcZxuG3l1N9QAsFVWgEAQph3hqQo3N6-OkgaU0kNW_B9CQvYUWas15bOf87TxivFpYBIrH5_6jvxmc-xkA4qXPoMgxzvA870SbWn0zSdGkjSyb2q9q6J4R1KBN3KAowT7QOcHmBnOKVfovQeE92FkIiit0l0GTEWfuRXP57ta6F_TJWCyvodG7c" alt="Active Chat" className="w-10 h-10 rounded-full border border-white/5" />
                                <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-workhive-background rounded-full"></span>
                             </div>
                             <div>
                                <h3 className="font-bold text-lg text-white leading-none mb-1">Jordan Smith</h3>
                                <span className="text-[9px] uppercase tracking-widest text-emerald-400 font-bold">Online Now</span>
                             </div>
                        </div>
                        <div className="flex gap-2">
                             <button className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors group">
                                <span className="material-symbols-outlined text-sm group-hover:text-workhive-primary">videocam</span>
                             </button>
                             <button className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors group">
                                <span className="material-symbols-outlined text-sm group-hover:text-workhive-primary">info</span>
                             </button>
                        </div>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-8 space-y-8 no-scrollbar bg-gradient-to-b from-transparent to-black/20">
                         <div className="flex justify-center opacity-30">
                            <span className="text-[9px] py-1 px-4 bg-white/10 rounded-full font-black uppercase tracking-[0.3em]">Friday, October 24</span>
                         </div>
                         <MessageBubble 
                           avatar="https://lh3.googleusercontent.com/aida-public/AB6AXuBZQS45AblGkl8SWhZfy2vy4jN591Xr2FHiUdTEwuym7QI9qBD-pGkK_9e_Pc3OzPcpDbMVyIvDOIWULik6eF_izcZxuG3l1N9QAsFVWgEAQph3hqQo3N6-OkgaU0kNW_B9CQvYUWas15bOf87TxivFpYBIrH5_6jvxmc-xkA4qXPoMgxzvA870SbWn0zSdGkjSyb2q9q6J4R1KBN3KAowT7QOcHmBnOKVfovQeE92FkIiit0l0GTEWfuRXP57ta6F_TJWCyvodG7c" 
                           text="Hey Alex! Did you see the new design system updates for the Celestial theme? I really like the new glassmorphism blur levels." 
                           time="12:40 PM" 
                         />
                         <MessageBubble 
                           sent
                           text="Yeah, just checking it out now. The transitions feel a lot more organic. The 8px grid is really paying off in terms of consistency." 
                           time="12:42 PM" 
                           delivered
                         />
                         <MessageBubble 
                           avatar="https://lh3.googleusercontent.com/aida-public/AB6AXuBZQS45AblGkl8SWhZfy2vy4jN591Xr2FHiUdTEwuym7QI9qBD-pGkK_9e_Pc3OzPcpDbMVyIvDOIWULik6eF_izcZxuG3l1N9QAsFVWgEAQph3hqQo3N6-OkgaU0kNW_B9CQvYUWas15bOf87TxivFpYBIrH5_6jvxmc-xkA4qXPoMgxzvA870SbWn0zSdGkjSyb2q9q6J4R1KBN3KAowT7QOcHmBnOKVfovQeE92FkIiit0l0GTEWfuRXP57ta6F_TJWCyvodG7c" 
                           text="Exactly. I have some ideas for the mobile navigation too. Can we sync up tomorrow morning?" 
                           time="12:44 PM" 
                         />
                         <div className="flex gap-2 max-w-[85%]">
                            <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuBZQS45AblGkl8SWhZfy2vy4jN591Xr2FHiUdTEwuym7QI9qBD-pGkK_9e_Pc3OzPcpDbMVyIvDOIWULik6eF_izcZxuG3l1N9QAsFVWgEAQph3hqQo3N6-OkgaU0kNW_B9CQvYUWas15bOf87TxivFpYBIrH5_6jvxmc-xkA4qXPoMgxzvA870SbWn0zSdGkjSyb2q9q6J4R1KBN3KAowT7QOcHmBnOKVfovQeE92FkIiit0l0GTEWfuRXP57ta6F_TJWCyvodG7c" alt="Typing" className="w-8 h-8 rounded-full border border-white/5 opacity-50" />
                            <div className="bg-workhive-surface-low py-3 px-5 rounded-2xl rounded-bl-none flex items-center gap-1.5 shadow-sm">
                                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-duration:1s]"></span>
                                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:0.2s] [animation-duration:1s]"></span>
                                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:0.4s] [animation-duration:1s]"></span>
                            </div>
                         </div>
                    </div>

                    {/* Input Area */}
                    <div className="p-6 bg-workhive-background border-t border-white/5">
                        <div className="flex items-end gap-3 bg-white/5 p-3 rounded-2xl border border-white/5 shadow-inner">
                             <button className="h-10 w-10 flex-shrink-0 flex items-center justify-center text-workhive-text-secondary hover:text-white transition-colors">
                                <span className="material-symbols-outlined text-sm">add_circle</span>
                             </button>
                             <textarea 
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Type a message..." 
                                rows={1}
                                className="flex-1 bg-transparent border-none focus:ring-0 text-sm placeholder:text-workhive-text-secondary py-2 resize-none no-scrollbar font-medium"
                             />
                             <div className="flex items-center gap-1">
                                <button className="h-10 w-10 flex-shrink-0 flex items-center justify-center text-workhive-text-secondary hover:text-white transition-colors">
                                    <span className="material-symbols-outlined text-sm">mood</span>
                                </button>
                                <button className={`h-10 w-12 flex-shrink-0 rounded-xl flex items-center justify-center shadow-lg transition-all active:scale-90 ${message.trim() ? 'bg-workhive-primary text-white scale-100 shadow-indigo-500/20' : 'bg-white/5 text-workhive-text-secondary'}`}>
                                    <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
                                </button>
                             </div>
                        </div>
                    </div>
                </section>

                {/* Info Panel */}
                <aside className="hidden xl:flex flex-col w-80 bg-workhive-background p-8 border-l border-white/5 space-y-10">
                    <div className="text-center space-y-4">
                        <div className="relative inline-block group">
                            <div className="absolute -inset-1 blur-lg bg-indigo-500/10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuBZQS45AblGkl8SWhZfy2vy4jN591Xr2FHiUdTEwuym7QI9qBD-pGkK_9e_Pc3OzPcpDbMVyIvDOIWULik6eF_izcZxuG3l1N9QAsFVWgEAQph3hqQo3N6-OkgaU0kNW_B9CQvYUWas15bOf87TxivFpYBIrH5_6jvxmc-xkA4qXPoMgxzvA870SbWn0zSdGkjSyb2q9q6J4R1KBN3KAowT7QOcHmBnOKVfovQeE92FkIiit0l0GTEWfuRXP57ta6F_TJWCyvodG7c" alt="Info Avatar" className="relative w-28 h-28 rounded-full mx-auto border-4 border-white/5 shadow-2xl" />
                            <span className="absolute bottom-2 right-2 w-5 h-5 bg-emerald-500 border-4 border-workhive-background rounded-full"></span>
                        </div>
                        <div>
                            <h3 className="text-xl font-black tracking-tight text-white">Jordan Smith</h3>
                            <p className="text-xs text-workhive-text-secondary font-bold uppercase tracking-widest mt-1">Senior Product Designer</p>
                        </div>
                    </div>
                    
                    <div className="space-y-6">
                        <div className="space-y-2">
                             <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-workhive-text-secondary">Bio</h4>
                             <p className="text-xs text-workhive-text-primary leading-relaxed">Passionate about celestial-themed interfaces and high-end design systems. Based in San Francisco.</p>
                        </div>
                        <div className="space-y-4">
                             <div className="flex items-center justify-between">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-workhive-text-secondary">Mutual Hive</h4>
                                <span className="text-[9px] font-bold text-workhive-primary">8 Shared</span>
                             </div>
                             <div className="flex -space-x-2">
                                {[1,2,3,4,5].map(i => (
                                    <div key={i} className="h-8 w-8 rounded-lg bg-workhive-surface-highest border-2 border-workhive-background flex items-center justify-center">
                                         <span className="material-symbols-outlined text-xs">hive</span>
                                    </div>
                                ))}
                             </div>
                        </div>
                    </div>

                    <div className="mt-auto space-y-3">
                         <button className="w-full py-4 bg-white/5 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-3">
                            <span className="material-symbols-outlined text-sm">notifications_off</span>
                            Mute
                         </button>
                         <button className="w-full py-4 bg-red-500/5 rounded-2xl text-xs font-black uppercase tracking-widest text-red-500 hover:bg-red-500/10 transition-all flex items-center justify-center gap-3">
                            <span className="material-symbols-outlined text-sm">block</span>
                            Block
                         </button>
                    </div>
                </aside>
            </div>
        </WorkHiveLayout>
    );
};

export default Messages;
