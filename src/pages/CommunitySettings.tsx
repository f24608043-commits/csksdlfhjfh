import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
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
  const isOwner = membership?.role === 'owner' || isSuperAdmin;
  const isAdminOrOwner = membership?.role === 'owner' || membership?.role === 'admin' || isSuperAdmin;

  useEffect(() => {
    if (!loading && !isAdminOrOwner) navigate(`/c/${slug}`);
  }, [loading, isAdminOrOwner, navigate, slug]);

  const showMsg = (text: string, type: 'success' | 'error') => {
    setMsg(text); setMsgType(type);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!community) return;
    setSaving(true);
    setMsg('');
    const { error } = await supabase.from('communities').update({ name: name.trim(), description: description.trim(), is_private: isPrivate }).eq('id', community.id);
    if (error) showMsg(error.message, 'error');
    else showMsg('Settings updated.', 'success');
    setSaving(false);
  };

  const handleRegenerate = async () => {
    if (!community) return;
    const newCode = Math.random().toString(36).substring(2, 12);
    const { error } = await supabase.from('communities').update({ invite_code: newCode }).eq('id', community.id);
    if (!error) {
      setCommunity({ ...community, invite_code: newCode });
      showMsg('Invite code regenerated.', 'success');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !community) return;
    const ext = file.name.split('.').pop();
    const path = `communities/${community.id}/avatar.${ext}`;
    await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
    await supabase.from('communities').update({ avatar_url: urlData.publicUrl }).eq('id', community.id);
    showMsg('Avatar updated.', 'success');
  };

  const handleDelete = async () => {
    if (!community || deleteConfirm !== community.name) return;
    setDeleting(true);
    await supabase.from('communities').delete().eq('id', community.id);
    navigate('/dashboard');
  };

  if (loading) return <AppShell><div className="p-8 text-foreground">Loading...</div></AppShell>;
  if (!community || !isAdminOrOwner) return <AppShell><div className="p-8 text-foreground">Access denied.</div></AppShell>;

  return (
    <AppShell>
      <div className="p-6 max-w-lg">
        <h1 className="text-base font-bold text-foreground mb-6">{community.name} — Settings</h1>
        {msg && <p className={`text-xs mb-4 ${msgType === 'error' ? 'text-destructive' : 'text-green-600'}`}>{msg}</p>}
        <form onSubmit={handleSave}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-foreground mb-1">Name</label>
            <input value={name} onChange={e => setName(e.target.value)} required className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-foreground mb-1">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" rows={3} />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-foreground mb-1">Community Avatar</label>
            <label className="text-sm text-primary hover:underline cursor-pointer">
              Upload avatar
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
          <div className="mb-4">
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />
              Private community
            </label>
          </div>
          <button type="submit" disabled={saving} className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>

        {isOwner && (
          <div className="mt-8 border-t border-border pt-6">
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-foreground mb-2">Invite Code</h2>
              <p className="text-sm font-mono text-foreground mb-2">{community.invite_code}</p>
              <button onClick={handleRegenerate} className="text-sm text-primary hover:underline">Regenerate</button>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-destructive mb-2">Delete Community</h2>
              <p className="text-sm text-muted-foreground mb-2">Type the community name to confirm: <strong className="text-foreground">{community.name}</strong></p>
              <input
                value={deleteConfirm}
                onChange={e => setDeleteConfirm(e.target.value)}
                className="w-full border border-input px-3 py-2 text-sm mb-2 focus:outline-none focus:border-destructive bg-background text-foreground"
                placeholder="Type community name..."
              />
              <button
                onClick={handleDelete}
                disabled={deleting || deleteConfirm !== community.name}
                className="bg-destructive text-destructive-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Community'}
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
