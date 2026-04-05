import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { Community, CommunityMember } from '@/types';

export default function CommunitySettingsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [community, setCommunity] = useState<Community | null>(null);
  const [membership, setMembership] = useState<CommunityMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState<'success' | 'error'>('success');
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: c } = await supabase.from('communities').select('*').eq('slug', slug!).single();
      if (!c) { setLoading(false); return; }
      setCommunity(c as Community);
      setName(c.name);
      setDescription(c.description || '');
      setIsPrivate(c.is_private || false);
      if (profile) {
        const { data: mem } = await supabase.from('community_members').select('*').eq('community_id', c.id).eq('user_id', profile.id).maybeSingle();
        if (mem) setMembership(mem as CommunityMember);
      }
      setLoading(false);
    };
    load();
  }, [slug, profile]);

  const isSuperAdmin = profile?.is_superadmin;
  const isAdminOrOwner = membership?.role === 'owner' || membership?.role === 'admin' || isSuperAdmin;

  useEffect(() => {
    if (!loading && !isAdminOrOwner) navigate(`/c/${slug}`);
  }, [loading, isAdminOrOwner, navigate, slug]);

  const showMsg = (text: string, type: 'success' | 'error') => {
    setMsg(text); setMsgType(type);
    setTimeout(() => setMsg(''), 5000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!community) return;
    setSaving(true);
    setMsg('');
    const { error } = await supabase.from('communities').update({ name: name.trim(), description: description.trim(), is_private: isPrivate }).eq('id', community.id);
    if (error) showMsg(error.message, 'error');
    else showMsg('Sector parameters synchronized.', 'success');
    setSaving(false);
  };

  const handleRegenerate = async () => {
    if (!community) return;
    const newCode = Math.random().toString(36).substring(2, 12).toUpperCase();
    const { error } = await supabase.from('communities').update({ invite_code: newCode }).eq('id', community.id);
    if (!error) {
      setCommunity({ ...community, invite_code: newCode });
      showMsg('Access key regenerated.', 'success');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !community) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `communities/${community.id}/avatar.${ext}`;
    await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
    await supabase.from('communities').update({ avatar_url: urlData.publicUrl }).eq('id', community.id);
    setCommunity({ ...community, avatar_url: urlData.publicUrl });
    setUploading(false);
    showMsg('Sector icon updated.', 'success');
  };

  const handleDelete = async () => {
    if (!community || deleteConfirm !== community.name) return;
    setDeleting(true);
    await supabase.from('communities').delete().eq('id', community.id);
    navigate('/dashboard');
  };

  if (loading) return <WorkHiveLayout activeTab="dashboard"><div className="flex h-screen items-center justify-center animate-pulse">Syncing Sector Settings...</div></WorkHiveLayout>;
  if (!community || !isAdminOrOwner) return <WorkHiveLayout activeTab="dashboard"><div className="p-10 text-center font-bold">Access Restricted</div></WorkHiveLayout>;

  return (
    <WorkHiveLayout activeTab="dashboard">
      <div className="max-w-4xl mx-auto pb-24 pt-10 px-4 space-y-8 animate-in slide-in-from-bottom duration-700">
        
        {/* Header - IG Style */}
        <div className="px-2 flex items-center justify-between">
           <div className="flex items-center gap-4">
              <Link to={`/c/${slug}`} className="hover:bg-[#F7F7F7] p-2 rounded-full transition-all">
                 <span className="material-symbols-outlined text-xl">arrow_back</span>
              </Link>
              <div>
                 <h1 className="text-xl font-bold tracking-tight">Sector Configuration</h1>
                 <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">{community.name}</p>
              </div>
           </div>
        </div>

        {msg && (
           <div className={`px-6 py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest text-center animate-in fade-in slide-in-from-top duration-300 ${msgType === 'error' ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>
              {msg}
           </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
           {/* Sidebar: Icon & Visibility */}
           <div className="md:col-span-4 space-y-8">
              <div className="bg-white rounded-3xl border border-[#E5E5E5] p-8 flex flex-col items-center gap-6">
                 <div className="relative group/avatar">
                    <div className="h-32 w-32 rounded-3xl border border-[#E5E5E5] p-1 bg-white overflow-hidden shadow-sm">
                       <div className="h-full w-full rounded-2xl border border-black/5 overflow-hidden bg-[#F7F7F7]">
                          {community.avatar_url ? (
                             <img src={community.avatar_url} className="h-full w-full object-cover transition-all" alt="Sector Icon" />
                          ) : (
                             <div className="h-full w-full flex items-center justify-center text-3xl font-bold text-[#111] uppercase">{community.name[0]}</div>
                          )}
                          {uploading && <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex items-center justify-center"><div className="w-6 h-6 border-2 border-[#111] border-t-transparent animate-spin rounded-full"></div></div>}
                       </div>
                    </div>
                    <label className="absolute -bottom-2 -right-2 h-10 w-10 bg-white border border-[#E5E5E5] rounded-full flex items-center justify-center text-[#111] shadow-md cursor-pointer hover:bg-[#F7F7F7] active:scale-95 transition-all">
                       <span className="material-symbols-outlined text-xl">auto_fix_high</span>
                       <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                    </label>
                 </div>
                 <div className="text-center space-y-1">
                    <h3 className="text-sm font-bold uppercase tracking-tight">Sector Icon</h3>
                    <p className="text-[9px] text-[#888] font-bold uppercase tracking-widest leading-relaxed">Network Identification</p>
                 </div>
              </div>

              <div className="bg-white rounded-3xl border border-[#E5E5E5] p-8 space-y-6">
                 <div className="flex items-center justify-between border-b border-[#F7F7F7] pb-4">
                    <h3 className="text-[10px] font-bold text-[#888] uppercase tracking-[0.2em]">Visibility</h3>
                    <div className={`h-2 w-2 rounded-full ${isPrivate ? 'bg-red-500' : 'bg-emerald-500'} animate-pulse`}></div>
                 </div>
                 <p className="text-[10px] text-[#555] font-bold leading-relaxed uppercase tracking-tight">
                    {isPrivate 
                       ? 'Private Archive: Entrance requires valid access code. Invisible to exploration probes.' 
                       : 'Public Domain: Global accessibility engaged. Visible to all network probes.'}
                 </p>
                 <button 
                  onClick={() => setIsPrivate(!isPrivate)}
                  className={`w-full py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${isPrivate ? 'bg-emerald-50 text-emerald-600 border border-emerald-100 hover:bg-emerald-100' : 'bg-red-50 text-red-600 border border-red-100 hover:bg-red-100'}`}>
                    {isPrivate ? 'Engage Public Status' : 'Transition to Private'}
                 </button>
              </div>
           </div>

           {/* Core Parameters */}
           <div className="md:col-span-8 space-y-8">
              <form onSubmit={handleSave} className="bg-white rounded-3xl border border-[#E5E5E5] p-8 space-y-8">
                 <div className="space-y-6">
                    <div className="space-y-1.5">
                       <label className="text-[10px] font-bold text-[#888] uppercase tracking-widest px-1">Sector Name</label>
                       <input 
                         value={name} 
                         onChange={e => setName(e.target.value)} 
                         required 
                         className="w-full bg-[#F7F7F7] border-none rounded-2xl py-4 px-6 text-sm font-bold focus:ring-2 ring-[#00FF00]/20 transition-all outline-none" 
                       />
                    </div>

                    <div className="space-y-1.5">
                       <label className="text-[10px] font-bold text-[#888] uppercase tracking-widest px-1">Intelligence Summary (Description)</label>
                       <textarea 
                         value={description} 
                         onChange={e => setDescription(e.target.value)} 
                         rows={4} 
                         className="w-full bg-[#F7F7F7] border-none rounded-2xl py-4 px-6 text-sm font-bold focus:ring-2 ring-[#00FF00]/20 transition-all outline-none resize-none" 
                       />
                    </div>
                 </div>

                 <div className="pt-4 border-t border-[#F7F7F7]">
                    <button type="submit" disabled={saving} className="insta-button-primary !rounded-2xl px-10">
                       {saving ? 'Syncing...' : 'Update Parameters'}
                    </button>
                 </div>
              </form>

              {/* Advanced Access */}
              <div className="bg-white rounded-3xl border border-[#E5E5E5] p-8 space-y-6">
                 <div className="flex flex-col gap-1 border-b border-[#F7F7F7] pb-4">
                    <h2 className="text-sm font-bold tracking-tight">Entrance Manifest</h2>
                    <p className="text-[9px] text-[#888] font-bold uppercase tracking-widest">Active Access Key</p>
                 </div>
                 <div className="flex items-center gap-4">
                    <div className="flex-1 bg-[#F7F7F7] rounded-2xl py-4 px-6 border border-dashed border-[#E5E5E5]">
                       <code className="text-lg font-bold tracking-[0.3em] font-mono text-[#111]">{community.invite_code}</code>
                    </div>
                    <button onClick={handleRegenerate} className="p-4 bg-[#F7F7F7] hover:bg-[#F2F2F2] rounded-2xl transition-all active:scale-95 text-[#111]" title="Rotate Code">
                       <span className="material-symbols-outlined text-xl">refresh</span>
                    </button>
                 </div>
              </div>

              {/* Danger Zone */}
              {(membership?.role === 'owner' || isSuperAdmin) && (
                 <div className="bg-red-50/30 rounded-3xl border border-red-100 p-8 space-y-6">
                    <div className="space-y-1">
                       <h2 className="text-sm font-bold text-red-600">Irreversible Actions</h2>
                       <p className="text-[10px] text-red-500/70 font-bold uppercase tracking-tight">Sector Decommissioning Procotol</p>
                    </div>

                    <div className="space-y-4">
                       <p className="text-[10px] text-red-500 opacity-60 font-medium">Type "<span className="font-bold select-all italic">{community.name}</span>" to authorize total sector wipe.</p>
                       <div className="flex flex-col sm:flex-row gap-3">
                          <input
                            value={deleteConfirm}
                            onChange={e => setDeleteConfirm(e.target.value)}
                            className="flex-1 bg-white border border-red-100 rounded-xl py-3 px-4 text-xs font-bold outline-none focus:ring-2 ring-red-500/20"
                            placeholder="Awaiting authorization..."
                          />
                          <button
                            onClick={handleDelete}
                            disabled={deleting || deleteConfirm !== community.name}
                            className="px-6 py-3 bg-red-500 text-white font-bold text-xs rounded-xl hover:bg-red-600 transition-all disabled:opacity-20 shadow-sm"
                          >
                            {deleting ? 'Wiping...' : 'Destroy Sector'}
                          </button>
                       </div>
                    </div>
                 </div>
              )}
           </div>
        </div>
      </div>
    </WorkHiveLayout>
  );
}

