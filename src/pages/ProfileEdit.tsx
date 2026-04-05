import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { WorkHiveLayout } from '@/workhive/components/WorkHiveLayout';
import { supabase } from '@/integrations/supabase/client';
import { useNotes } from '@/hooks/useNotes';
import { UserNote, Task } from '@/types';
import { sanitizeText } from '@/lib/utils';

const FormField = ({ label, children }: { label: string, children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <label className="text-[10px] text-[#888] font-bold uppercase tracking-widest pl-1">{label}</label>
    <div className="relative group">
       {children}
    </div>
  </div>
);

export default function ProfileEditPage() {
  const { profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState<'success' | 'error'>('success');
  const [uploading, setUploading] = useState(false);
  const [communities, setCommunities] = useState<any[]>([]);

  const { notes, loading: notesLoading, load: loadNotes, add, update, remove } = useNotes();
  const [filter, setFilter] = useState<'active' | 'done' | 'archived' | undefined>(undefined);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [notePriority, setNotePriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [noteProgress, setNoteProgress] = useState(0);
  const [noteLinkedTask, setNoteLinkedTask] = useState('');
  const [noteError, setNoteError] = useState('');

  const [myTasks, setMyTasks] = useState<Task[]>([]);

  useEffect(() => {
    if (!profile) return;
    loadNotes(filter);
    supabase
      .from('community_members')
      .select('role, communities(id, name, slug, avatar_url)')
      .eq('user_id', profile.id)
      .then(({ data }) => {
        if (data) setCommunities(data.map((d: any) => ({ ...d.communities, role: d.role })));
      });
    supabase
      .from('tasks')
      .select('id, title, status, community_id')
      .eq('assigned_to', profile.id)
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => { if (data) setMyTasks(data as Task[]); });
  }, [profile, filter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: sanitizeText(displayName.trim()), bio: sanitizeText(bio.trim()) })
      .eq('id', profile!.id);
    if (error) { setMsg(error.message); setMsgType('error'); }
    else { setMsg('Identity metrics synchronized.'); setMsgType('success'); await refreshProfile(); }
    setSaving(false);
    setTimeout(() => setMsg(''), 3000);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${profile.id}/avatar.${ext}`;
    const { error: uploadErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (uploadErr) { setMsg(uploadErr.message); setMsgType('error'); setUploading(false); return; }
    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
    await supabase.from('profiles').update({ avatar_url: urlData.publicUrl }).eq('id', profile.id);
    await refreshProfile();
    setUploading(false);
    setMsg('Visual identification updated.'); setMsgType('success');
    setTimeout(() => setMsg(''), 3000);
  };

  const handleCreateNote = async () => {
    if (!noteTitle.trim()) { setNoteError('Title required.'); return; }
    const { error } = await add(sanitizeText(noteTitle), sanitizeText(noteBody), notePriority, noteLinkedTask || undefined);
    if (error) { setNoteError(error); return; }
    resetForm(); setShowCreate(false);
  };

  const handleUpdateNote = async (id: string) => {
    if (!noteTitle.trim()) { setNoteError('Title required.'); return; }
    const { error } = await update(id, { title: sanitizeText(noteTitle), body: sanitizeText(noteBody), priority: notePriority, progress: noteProgress });
    if (error) { setNoteError(error); return; }
    resetForm(); setEditingId(null);
    setShowCreate(false);
  };

  const resetForm = () => {
    setNoteTitle(''); setNoteBody(''); setNotePriority('medium'); setNoteProgress(0); setNoteLinkedTask(''); setNoteError('');
  };

  if (!profile) return <WorkHiveLayout activeTab="profile"><div className="flex h-screen items-center justify-center animate-pulse">Syncing Hive Profile...</div></WorkHiveLayout>;

  return (
    <WorkHiveLayout activeTab="profile">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-6xl mx-auto pb-24 pt-10 px-4">
        
        {/* Profile Settings Section */}
        <div className="lg:col-span-5 space-y-8 animate-in slide-in-from-left duration-700">
            <div className="bg-white rounded-3xl border border-[#E5E5E5] p-8 space-y-8">
                <div className="flex flex-col items-center gap-6">
                    <div className="relative group/avatar">
                        <div className="h-32 w-32 rounded-full border border-[#E5E5E5] p-1 bg-white overflow-hidden shadow-sm">
                            <div className="h-full w-full rounded-full border border-black/5 overflow-hidden bg-[#F7F7F7]">
                               {profile.avatar_url ? (
                                  <img src={profile.avatar_url} className="h-full w-full object-cover" />
                               ) : (
                                  <div className="h-full w-full flex items-center justify-center text-3xl font-bold text-[#111] uppercase">{profile.display_name[0]}</div>
                               )}
                               {uploading && <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex items-center justify-center"><div className="w-6 h-6 border-2 border-[#111] border-t-transparent animate-spin rounded-full"></div></div>}
                            </div>
                        </div>
                        <label className="absolute -bottom-2 -right-2 h-10 w-10 bg-white border border-[#E5E5E5] rounded-full flex items-center justify-center text-[#111] shadow-md cursor-pointer hover:bg-[#F7F7F7] active:scale-95 transition-all">
                            <span className="material-symbols-outlined text-xl">photo_camera</span>
                            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                        </label>
                    </div>
                    <div className="text-center">
                       <h3 className="text-lg font-bold">@{profile.username}</h3>
                       <p className="text-[10px] text-[#888] font-bold uppercase tracking-[0.2em] mt-0.5">Verified Identity</p>
                    </div>
                </div>

                <form onSubmit={handleSave} className="space-y-6">
                   {msg && (
                     <div className={`px-4 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-widest text-center animate-in fade-in slide-in-from-top duration-300 ${msgType === 'error' ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>
                        {msg}
                     </div>
                   )}
                   
                   <FormField label="Full Name">
                      <input 
                        value={displayName} 
                        onChange={e => setDisplayName(e.target.value)} 
                        className="w-full bg-[#F7F7F7] border-none rounded-2xl py-4 px-6 text-sm font-bold focus:ring-2 ring-[#00FF00]/20 transition-all outline-none"
                        placeholder="Public identifier..."
                      />
                   </FormField>

                   <FormField label="Biography">
                      <textarea 
                        value={bio} 
                        onChange={e => setBio(e.target.value)} 
                        rows={3}
                        className="w-full bg-[#F7F7F7] border-none rounded-2xl py-4 px-6 text-sm font-bold focus:ring-2 ring-[#00FF00]/20 transition-all outline-none resize-none"
                        placeholder="About your specialized role..."
                      />
                   </FormField>

                   <button 
                     type="submit" 
                     disabled={saving}
                     className="insta-button-primary w-full !rounded-2xl"
                   >
                     {saving ? 'Syncing...' : 'Update Records'}
                   </button>
                </form>
            </div>

            {/* Communities Shortcut */}
            <div className="bg-white rounded-3xl border border-[#E5E5E5] p-8 space-y-6">
                <div className="flex items-center justify-between border-b border-[#F7F7F7] pb-4">
                   <h3 className="text-[10px] font-bold text-[#888] uppercase tracking-[0.2em]">Active Sectors</h3>
                   <span className="bg-[#F7F7F7] px-3 py-1 rounded-full text-[10px] font-bold">{communities.length}</span>
                </div>
                <div className="flex flex-wrap gap-3">
                   {communities.map((c: any) => (
                     <Link key={c.id} to={`/c/${c.slug}`} className="flex items-center gap-2 pr-3 pl-1.5 py-1.5 bg-[#F7F7F7] rounded-full hover:bg-[#F2F2F2] active:scale-95 transition-all group">
                        <div className="h-6 w-6 rounded-full border border-black/5 overflow-hidden p-0.5 bg-white">
                           {c.avatar_url ? <img src={c.avatar_url} className="h-full w-full object-cover rounded-full" /> : <div className="h-full w-full flex items-center justify-center text-[10px] font-bold">{c.name[0]}</div>}
                        </div>
                        <span className="text-[10px] font-bold leading-none">{c.name}</span>
                     </Link>
                   ))}
                </div>
            </div>
        </div>

        {/* Personal Notes Section */}
        <div className="lg:col-span-7 space-y-8 animate-in slide-in-from-right duration-700">
            <div className="flex items-center justify-between px-2 pt-2">
               <div>
                  <h2 className="text-xl font-bold tracking-tight">Personal Directives</h2>
                  <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest">Confidential Hive Log</p>
               </div>
               <button 
                 onClick={() => { setShowCreate(!showCreate); setEditingId(null); resetForm(); }}
                 className="p-3 bg-[#111] text-white rounded-2xl hover:bg-black active:scale-95 transition-all shadow-md group"
               >
                  <span className="material-symbols-outlined text-2xl group-hover:rotate-90 transition-transform duration-300">{showCreate ? 'close' : 'add'}</span>
               </button>
            </div>

            {/* Notes Filter */}
            <div className="flex gap-2 px-2 overflow-x-auto pb-2 no-scrollbar">
               {['all', 'active', 'done', 'archived'].map((tab) => (
                 <button
                   key={tab}
                   onClick={() => setFilter(tab === 'all' ? undefined : tab as any)}
                   className={`whitespace-nowrap px-5 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${((!filter && tab === 'all') || filter === tab) ? 'bg-[#00FF00] text-[#111]' : 'bg-white border border-[#E5E5E5] text-[#888] hover:bg-[#F7F7F7]'}`}
                 >
                   {tab}
                 </button>
               ))}
            </div>

            {showCreate && (
              <div className="bg-white rounded-3xl border border-[#00FF00]/30 p-8 space-y-6 animate-in slide-in-from-top duration-500 shadow-xl shadow-[#00FF00]/5">
                  <div className="flex items-center justify-between border-b border-[#F7F7F7] pb-4">
                     <h3 className="text-sm font-bold uppercase tracking-tight">{editingId ? 'Modify Directive' : 'New Directive'}</h3>
                     {noteError && <span className="text-[10px] text-red-500 font-bold">{noteError}</span>}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <FormField label="Subject">
                        <input value={noteTitle} onChange={e => setNoteTitle(e.target.value)} className="w-full bg-[#F7F7F7] border-none rounded-2xl py-4 px-6 text-sm font-bold focus:ring-2 ring-[#00FF00]/20 transition-all outline-none" placeholder="Target title..." />
                     </FormField>
                     <FormField label="Priority Level">
                        <select value={notePriority} onChange={e => setNotePriority(e.target.value as any)} className="w-full bg-[#F7F7F7] border-none rounded-2xl py-4 px-6 text-sm font-bold focus:ring-2 ring-[#00FF00]/20 transition-all outline-none appearance-none cursor-pointer">
                           <option value="low">Low Impact</option>
                           <option value="medium">Standard</option>
                           <option value="high">Critical</option>
                        </select>
                     </FormField>
                  </div>
                  <FormField label="Objective Details">
                    <textarea value={noteBody} onChange={e => setNoteBody(e.target.value)} rows={4} className="w-full bg-[#F7F7F7] border-none rounded-2xl py-4 px-6 text-sm font-bold focus:ring-2 ring-[#00FF00]/20 transition-all outline-none resize-none" placeholder="Provide full context..." />
                  </FormField>
                  
                  <div className="flex justify-end gap-3 pt-2">
                     <button onClick={() => setShowCreate(false)} className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-[#888] hover:bg-[#F7F7F7] rounded-xl transition-all">Abort</button>
                     <button 
                        onClick={editingId ? () => handleUpdateNote(editingId) : handleCreateNote} 
                        className="px-8 py-3 bg-[#111] text-white text-[10px] font-bold uppercase tracking-widest rounded-xl hover:bg-black active:scale-95 transition-all shadow-md"
                     >
                        {editingId ? 'Modify Record' : 'Deploy Note'}
                     </button>
                  </div>
              </div>
            )}

            {/* Notes List */}
            <div className="space-y-4">
                {notesLoading ? (
                  <div className="py-20 flex justify-center"><div className="w-8 h-8 border-2 border-[#111] border-t-transparent animate-spin rounded-full"></div></div>
                ) : notes.length === 0 ? (
                  <div className="py-32 bg-white rounded-3xl border border-dashed border-[#E5E5E5] flex flex-col items-center justify-center space-y-4 opacity-30">
                      <span className="material-symbols-outlined text-6xl">inventory_2</span>
                      <p className="text-[10px] font-bold uppercase tracking-[0.4em]">Registry Clear</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {notes.map(note => (
                       <div key={note.id} className={`group bg-white rounded-3xl border border-[#E5E5E5] p-6 hover:border-[#00FF00]/30 transition-all group ${note.status === 'done' ? 'opacity-50 grayscale bg-[#FAFAFA]' : 'hover:shadow-lg hover:shadow-[#00FF00]/5 hover:-translate-y-0.5'}`}>
                          <div className="flex items-start justify-between gap-4">
                              <div className="space-y-4 flex-1">
                                 <div className="flex items-center gap-3">
                                    <div className={`h-2.5 w-2.5 rounded-full ${note.priority === 'high' ? 'bg-red-500' : note.priority === 'medium' ? 'bg-indigo-500' : 'bg-emerald-500'}`}></div>
                                    <h4 className="text-sm font-bold tracking-tight">{note.title}</h4>
                                    {note.status === 'done' && <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full">Completed</span>}
                                 </div>
                                 <p className="text-xs text-[#555] leading-relaxed line-clamp-3">{note.body}</p>
                                 
                                 <div className="flex flex-wrap items-center gap-6 pt-2">
                                     <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                                        <div className="h-1.5 flex-1 bg-[#F7F7F7] rounded-full overflow-hidden">
                                           <div className={`h-full transition-all duration-1000 ${note.priority === 'high' ? 'bg-red-500' : 'bg-indigo-500'}`} style={{ width: `${note.progress}%` }}></div>
                                        </div>
                                        <span className="text-[10px] font-bold text-[#888]">{note.progress}%</span>
                                     </div>
                                     <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                        <button onClick={() => {
                                           setEditingId(note.id);
                                           setShowCreate(true);
                                           setNoteTitle(note.title);
                                           setNoteBody(note.body);
                                           setNotePriority(note.priority);
                                           setNoteProgress(note.progress);
                                           setNoteLinkedTask(note.linked_task_id || '');
                                        }} className="p-2 hover:bg-[#F7F7F7] rounded-full text-[#111] transition-all"><span className="material-symbols-outlined text-lg">edit_note</span></button>
                                        <button onClick={() => setDeleteConfirmId(note.id)} className="p-2 hover:bg-red-50 rounded-full text-red-500 transition-all"><span className="material-symbols-outlined text-lg">delete</span></button>
                                     </div>
                                 </div>
                              </div>
                          </div>
                          
                          {deleteConfirmId === note.id && (
                             <div className="mt-4 p-4 bg-red-50 rounded-2xl flex items-center justify-between border border-red-100 animate-in slide-in-from-bottom duration-300">
                                <div className="space-y-0.5">
                                   <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest">Confirm Deletion</p>
                                   <p className="text-[9px] text-red-500/80">Permanent sector wipe.</p>
                                </div>
                                <div className="flex gap-2">
                                   <button onClick={() => setDeleteConfirmId(null)} className="px-3 py-1.5 text-[9px] font-bold bg-white border border-red-100 rounded-full text-red-500 hover:bg-white/50 transition-all">Keep</button>
                                   <button onClick={async () => { await remove(note.id); setDeleteConfirmId(null); }} className="px-4 py-1.5 text-[9px] font-bold bg-red-500 text-white rounded-full hover:bg-red-600 transition-all">Wipe Record</button>
                                </div>
                             </div>
                          )}
                       </div>
                    ))}
                  </div>
                )}
            </div>
        </div>
      </div>
    </WorkHiveLayout>
  );
}


