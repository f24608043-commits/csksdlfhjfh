import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { Community, CommunityMember, Profile } from '@/types';
import { formatDate } from '@/lib/utils';

export default function CommunityMembersPage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile, refreshMemberships } = useAuth();
  const navigate = useNavigate();
  const [community, setCommunity] = useState<Community | null>(null);
  const [membership, setMembership] = useState<CommunityMember | null>(null);
  const [members, setMembers] = useState<(CommunityMember & { profile: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadMembers = async (communityId: string) => {
    const { data } = await supabase
      .from('community_members')
      .select('*, profile:profiles!community_members_user_id_fkey(id, username, display_name, avatar_url)')
      .eq('community_id', communityId)
      .order('joined_at', { ascending: true });
    if (data) setMembers(data as any);
  };

  useEffect(() => {
    const load = async () => {
      const { data: c } = await supabase.from('communities').select('*').eq('slug', slug!).single();
      if (!c) { setLoading(false); return; }
      setCommunity(c as Community);
      if (profile) {
        const { data: mem } = await supabase.from('community_members').select('*').eq('community_id', c.id).eq('user_id', profile.id).maybeSingle();
        if (mem) setMembership(mem as CommunityMember);
      }
      await loadMembers(c.id);
      setLoading(false);
    };
    load();
  }, [slug, profile]);

  const handleAction = async (action: () => Promise<void>, successMsg: string) => {
    setError('');
    setSuccess('');
    try {
      await action();
      setSuccess(successMsg);
      if (community) await loadMembers(community.id);
    } catch (e: any) {
      setError(e.message || 'An error occurred.');
    }
  };

  const handlePromote = (userId: string) => handleAction(async () => {
    if (membership?.role !== 'owner' && !profile?.is_superadmin) throw new Error('Only the owner can promote members.');
    await supabase.from('community_members').update({ role: 'admin' }).eq('community_id', community!.id).eq('user_id', userId);
  }, 'Member promoted to admin.');

  const handleDemote = (userId: string) => handleAction(async () => {
    if (membership?.role !== 'owner' && !profile?.is_superadmin) throw new Error('Only the owner can demote admins.');
    await supabase.from('community_members').update({ role: 'member' }).eq('community_id', community!.id).eq('user_id', userId);
  }, 'Admin demoted to member.');

  const handleRemove = (userId: string) => handleAction(async () => {
    await supabase.from('community_members').delete().eq('community_id', community!.id).eq('user_id', userId);
  }, 'Member removed.');

  const handleLeave = async () => {
    if (!community || !profile) return;
    setError(''); setSuccess('');
    if (membership?.role === 'owner') {
      setError('Transfer ownership or delete the community first.');
      return;
    }
    await supabase.from('community_members').delete().eq('community_id', community.id).eq('user_id', profile.id);
    await refreshMemberships();
    navigate('/dashboard');
  };

  if (loading) return <AppShell><div className="p-8 text-foreground">Loading...</div></AppShell>;
  if (!community || !membership) return <AppShell><div className="p-8 text-foreground">Not a member.</div></AppShell>;

  const isOwner = membership.role === 'owner' || profile?.is_superadmin;
  const isAdminOrOwner = membership.role === 'owner' || membership.role === 'admin' || profile?.is_superadmin;

  return (
    <AppShell>
      <div className="p-6 max-w-4xl">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-base font-bold text-foreground">{community.name} — Members</h1>
          {membership.role !== 'owner' && (
            <button onClick={handleLeave} className="text-destructive text-sm hover:underline">Leave Community</button>
          )}
        </div>
        {error && <p className="text-xs text-destructive mb-4">{error}</p>}
        {success && <p className="text-xs text-green-600 mb-4">{success}</p>}
        <div className="border border-border divide-y divide-border">
          {members.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">No members found.</p>
          ) : members.map(m => (
            <div key={m.id} className="px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar url={m.profile.avatar_url} name={m.profile.display_name} size="sm" />
                <div>
                  <span className="text-sm font-medium text-foreground">{m.profile.display_name}</span>
                  <span className="text-xs text-muted-foreground ml-2">@{m.profile.username}</span>
                  <span className={`text-xs px-2 py-0.5 ml-2 ${m.role === 'owner' ? 'bg-primary/10 text-primary' : m.role === 'admin' ? 'bg-orange-100 text-orange-700' : 'bg-secondary text-muted-foreground'}`}>{m.role}</span>
                </div>
              </div>
              <div className="flex gap-2 text-xs items-center">
                <span className="text-muted-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDate(m.joined_at)}</span>
                {m.user_id !== profile?.id && isOwner && m.role === 'member' && (
                  <button onClick={() => handlePromote(m.user_id)} className="text-primary hover:underline">Promote</button>
                )}
                {m.user_id !== profile?.id && isOwner && m.role === 'admin' && (
                  <button onClick={() => handleDemote(m.user_id)} className="text-primary hover:underline">Demote</button>
                )}
                {m.user_id !== profile?.id && isAdminOrOwner && m.role !== 'owner' && !(membership.role === 'admin' && m.role === 'admin') && (
                  <button onClick={() => handleRemove(m.user_id)} className="text-destructive hover:underline">Remove</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
