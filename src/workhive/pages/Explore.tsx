import React from 'react';
import { WorkHiveLayout } from '../components/WorkHiveLayout';

const CommunityCard = ({ title, members, icon, description, category }: {
  title: string,
  members: string,
  icon: string,
  description: string,
  category: string
}) => (
  <div className="workhive-card p-6 group hover:shadow-indigo-500/10">
    <div className="flex justify-between items-start mb-4">
      <div className={`h-12 w-12 rounded-xl flex items-center justify-center border border-white/5 bg-workhive-surface-highest text-workhive-primary group-hover:bg-workhive-primary transition-all group-hover:text-white`}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <span className="text-xs font-medium text-workhive-text-secondary flex items-center gap-1">
        <span className="material-symbols-outlined text-xs">group</span> {members}
      </span>
    </div>
    <p className="text-[10px] text-workhive-primary font-bold uppercase tracking-widest mb-1">{category}</p>
    <h4 className="text-lg font-bold text-workhive-text-primary mb-2 transition-colors group-hover:text-workhive-primary">{title}</h4>
    <p className="text-sm text-workhive-text-secondary mb-6 line-clamp-2">{description}</p>
    <button className="w-full py-2.5 rounded-xl bg-white/5 text-workhive-primary font-bold text-sm hover:bg-workhive-primary hover:text-white transition-all active:scale-95">Join Community</button>
  </div>
);

const FeaturedCard = ({ title, tag, description, image, color }: {
  title: string,
  tag: string,
  description: string,
  image: string,
  color: string
}) => (
  <div className="min-w-[320px] md:min-w-[440px] h-[340px] rounded-3xl p-8 flex flex-col justify-end relative overflow-hidden group snap-start cursor-pointer border border-white/10">
    <div className="absolute inset-0 z-0 opacity-40 group-hover:scale-105 transition-transform duration-700">
      <img src={image} alt={title} className="w-full h-full object-cover" />
    </div>
    <div className="absolute inset-0 bg-gradient-to-t from-workhive-background via-workhive-background/40 to-transparent z-10"></div>
    <div className="relative z-20 space-y-3">
      <span className={`px-3 py-1 rounded-full bg-${color}/10 text-${color} text-[10px] font-bold uppercase tracking-widest border border-${color}/20`}>
        {tag}
      </span>
      <h3 className="text-3xl font-black text-white tracking-tighter">{title}</h3>
      <p className="text-sm text-workhive-text-secondary line-clamp-2">{description}</p>
    </div>
  </div>
);

const Explore = () => {
  return (
    <WorkHiveLayout activeTab="explore">
      <div className="space-y-12">
        {/* Hero Search Section */}
        <section className="space-y-8 py-10">
          <div className="space-y-3 max-w-2xl">
            <h2 className="text-4xl md:text-6xl font-black tracking-tighter text-workhive-text-primary">Discover the <span className="text-workhive-primary">Hive</span></h2>
            <p className="text-workhive-text-secondary text-lg">Join elite circles of builders, designers and architects from across the globe.</p>
          </div>
          <div className="relative group max-w-4xl">
            <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
              <span className="material-symbols-outlined text-workhive-text-secondary group-focus-within:text-workhive-primary transition-colors text-2xl">search</span>
            </div>
            <input 
              type="text" 
              placeholder="Search communities, topics, or creators..." 
              className="w-full bg-workhive-surface-low border border-white/10 rounded-2xl py-6 pl-16 pr-8 text-lg text-workhive-text-primary placeholder:text-workhive-text-secondary focus:outline-none focus:ring-2 focus:ring-workhive-primary/20 focus:border-workhive-primary/40 transition-all shadow-2xl"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
              <button className="px-5 py-2 rounded-full bg-workhive-primary text-white font-black text-sm">All</button>
              {['Tech', 'Creative', 'Business', 'Design', 'AI', 'Web3'].map(tag => (
                <button key={tag} className="px-5 py-2 rounded-full bg-white/5 text-workhive-text-secondary hover:bg-white/10 hover:text-workhive-text-primary transition-colors text-sm border border-white/10 border-dashed">{tag}</button>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Communities */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black tracking-tighter">Featured Communities</h2>
            <div className="flex gap-2">
              <button className="h-10 w-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-colors"><span className="material-symbols-outlined text-sm">chevron_left</span></button>
              <button className="h-10 w-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-colors"><span className="material-symbols-outlined text-sm">chevron_right</span></button>
            </div>
          </div>
          <div className="flex gap-6 overflow-x-auto pb-4 no-scrollbar snap-x">
             <FeaturedCard 
               tag="Editor's Choice" 
               title="Fullstack Architecture" 
               description="Master the art of scalable systems with 15k+ senior architects. Learn about distributed systems, microservices, and more."
               image="https://lh3.googleusercontent.com/aida-public/AB6AXuAyOMucPmupVa4WazPkZipiyf8iyBvX5uLcSDAPmHTkOypInaf3AwG4DiesQrrOLz2KpEhhkQdKTmqwJAiwYoeGHccFwaYv38YdN6CVECO1qNBzO60Mx0HYP2ELy_TIGVp-upTd0Xev6EL7SPahhpc-ox-NnGsuYtz-CPhjyQRtwba7W8PCxoWvDn0Jo-e2B2rlHz35NZQ-SVDI9vE7St-3fGGUYLkfFyXJTwHNXaWAMw23V4tC-DUjzKn7tNe3PPZZsu9g4fRwcd4"
               color="indigo-400"
             />
             <FeaturedCard 
               tag="Trending" 
               title="UI/UX Alchemy" 
               description="Exploring the boundaries of spatial design and glassmorphism. Share your prototypes and get expert feedback in real-time."
               image="https://lh3.googleusercontent.com/aida-public/AB6AXuDZrfEKL66G213Ck-QNyc6t7DocV-1VQ_293UPaKQwoeSo-5V3_Bv1NHIScgLhcsomOZbUrNG9XIQoM69WNE6UxaJJ-OTLn9k6NFeFrwSgQpUHeJwlTAmxWIrBLb6k4WbPyxfvcSgP8u0Qpe0Zutyue27W5E7gQ00-evCGryzBEI6k3BJMzHdcOWNXYImku6aQRdcVmZZs2-OzIU9BkKIs11PTLHpl2JPQzHqZME45Dp78sHEBWTxJXca1pnVIG8XYRHZfVkLulUy4"
               color="purple-400"
             />
          </div>
        </section>

        {/* Global Trending Grid */}
        <section className="space-y-6">
          <h2 className="text-2xl font-black tracking-tighter">Trending Near You</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <CommunityCard 
              category="Technical"
              title="The TypeScript Hive" 
              members="12.4k" 
              icon="code" 
              description="Daily challenges, code reviews, and deep dives into the TypeScript ecosystem from advanced patterns to performance." 
            />
            <CommunityCard 
              category="Design"
              title="Motion Designers" 
              members="8.2k" 
              icon="palette" 
              description="Unlocking the secrets of After Effects, Lottie, and Framer Motion. Join weekly workshops and sharing sessions." 
            />
            <CommunityCard 
              category="Innovation"
              title="AI Innovators" 
              members="5.1k" 
              icon="auto_awesome" 
              description="Building the future with LLMs, diffusion models, and neural networks. Weekly paper reviews and prototype demo days." 
            />
             <CommunityCard 
              category="Business"
              title="SaaS Builders" 
              members="3.9k" 
              icon="business_center" 
              description="Strategies for scaling startups from 0 to 1. PMF, growth loops, and hiring the right talent for your vision." 
            />
            <CommunityCard 
              category="Creative"
              title="Minimalist Curators" 
              members="2.1k" 
              icon="interests" 
              description="A space for those who find beauty in simplicity. Daily inspiration and constructive critiques for minimalist design." 
            />
            <CommunityCard 
              category="Web3"
              title="Decentralized Nodes" 
              members="7.4k" 
              icon="hub" 
              description="Exploring the future of decentralized finance and governance. Deep technical dives into Layer 1 and Layer 2 protocols." 
            />
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center py-16">
          <div className="space-y-6">
            <div className="space-y-3">
               <h3 className="text-4xl md:text-5xl font-black tracking-tighter leading-none">Can't find your <span className="text-workhive-primary">tribe?</span></h3>
               <p className="text-workhive-text-secondary max-w-sm">Create a space for your vision and invite the world to collaborate with you. Your legacy starts here.</p>
            </div>
            <button className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white font-black transition-all hover:shadow-[0_0_40px_rgba(99,102,241,0.5)] active:scale-95">
              <span className="material-symbols-outlined">add_circle</span>
              Create Community
            </button>
          </div>
          <div className="p-10 workhive-card rounded-[3rem] space-y-8 relative overflow-hidden">
            <div className="flex items-center gap-4 relative z-10">
              <div className="h-14 w-14 rounded-2xl bg-workhive-primary/10 flex items-center justify-center border border-workhive-primary/20">
                <span className="material-symbols-outlined text-workhive-primary text-3xl">key</span>
              </div>
              <div>
                <h4 className="text-xl font-bold">Have an invite code?</h4>
                <p className="text-xs text-workhive-text-secondary">Join an exclusive hive with your token.</p>
              </div>
            </div>
            <div className="flex gap-3 relative z-10">
              <input type="text" placeholder="HIVE-XXXX-XXXX" className="flex-1 bg-workhive-surface-lowest border border-white/5 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:ring-1 focus:ring-workhive-primary/50 transition-all font-mono" />
              <button className="px-8 py-4 rounded-2xl bg-white text-black font-black text-sm hover:bg-gray-100 transition-colors shadow-lg active:scale-95">Join</button>
            </div>
            <div className="absolute -right-16 -top-16 p-24 bg-workhive-primary/5 rounded-full blur-[80px]"></div>
          </div>
        </section>

        {/* Footer Concept */}
        <div className="text-center py-20 opacity-30 space-y-4">
          <div className="h-0.5 w-16 bg-gradient-to-r from-transparent via-workhive-primary to-transparent mx-auto"></div>
          <p className="text-[10px] uppercase tracking-[0.4em] font-black">Hive Global Network • v2.4.0</p>
        </div>
      </div>
    </WorkHiveLayout>
  );
};

export default Explore;
