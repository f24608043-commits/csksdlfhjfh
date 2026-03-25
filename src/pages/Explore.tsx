import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/Avatar';
import { Community } from '@/types';
import { generateSlug } from '@/lib/utils';

export default function ExplorePage() {
  const { profile, refreshMemberships } = useAuth();
  const navigate = useNavigate();
  const [communities, setCommunities] = useState<(Community & { member_count: number })[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Join by invite code
  const [inviteInput, setInviteInput] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [joinSuccess, setJoinSuccess] = useState('');

  // Create community
  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createPrivate, setCreatePrivate] = useState(false);
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const loadCommunities = async () => {
    const { data } = await supabase
      .from('communities')
      .select('id, name, slug, description, avatar_url, is_private, created_at, created_by, invite_code, community_members(count)')
      .eq('is_private', false);
    if (data) {
      const mapped = data.map((c: any) => ({
        ...c,
        member_count: c.community_members?.[0]?.count || 0,
      }));
      mapped.sort((a: any, b: any) => b.member_count - a.member_count);
      setCommunities(mapped);
    }
    setLoading(false);
  };

  useEffect(() => { loadCommunities(); }, []);

  const handleJoinByCode = async () => {
    if (!profile || !inviteInput.trim()) return;
    setJoinError('');
    setJoinSuccess('');
    setJoinLoading(true);

    // Find community by invite code
    const { data: community, error: findErr } = await supabase
      .from('communities')
      .select('id, name, slug, invite_code')
      .eq('invite_code', inviteInput.trim())
      .maybeSingle();

    if (!community) {
      setJoinError('Invalid invite code. No community found.');
      setJoinLoading(false);
      return;
    }

    // Check if already a member
    const { data: existing } = await supabase
      .from('community_members')
      .select('id')
      .eq('community_id', community.id)
      .eq('user_id', profile.id)
      .maybeSingle();

    if (existing) {
      setJoinError('You are already a member of this community.');
      setJoinLoading(false);
      return;
    }

    // Check 2-community limit (superadmin bypass)
    if (!profile.is_superadmin) {
      const { count } = await supabase
        .from('community_members')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id);
      if ((count ?? 0) >= 2) {
        setJoinError('You can only be a member of 2 communities.');
        setJoinLoading(false);
        return;
      }
    }

    // Insert member
    const { error: joinErr } = await supabase
      .from('community_members')
      .insert({ community_id: community.id, user_id: profile.id, role: 'member' });

    if (joinErr) {
      setJoinError(joinErr.message);
    } else {
      setJoinSuccess(`Joined "${community.name}" successfully!`);
      setInviteInput('');
      await refreshMemberships();
      setTimeout(() => navigate(`/c/${community.slug}`), 1000);
    }
    setJoinLoading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setCreateError('');
    setCreating(true);

    // Rule 1: one community per user (superadmin bypass)
    if (!profile.is_superadmin) {
      const { count } = await supabase
        .from('communities')
        .select('id', { count: 'exact', head: true })
        .eq('created_by', profile.id);
      if ((count ?? 0) >= 1) {
        setCreateError('You can only create one community.');
        setCreating(false);
        return;
      }
    }

    let slug = generateSlug(createName);
    const { data: existing } = await supabase
      .from('communities')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();
    if (existing) {
      slug += '-' + Math.floor(1000 + Math.random() * 9000);
    }

    const { data: newComm, error: err } = await supabase
      .from('communities')
      .insert({
        created_by: profile.id,
        name: createName.trim(),
        slug,
        description: createDesc.trim(),
        is_private: createPrivate,
      })
      .select()
      .single();

    if (err) {
      setCreateError(err.message);
      setCreating(false);
      return;
    }

    await supabase.from('community_members').insert({
      community_id: newComm.id,
      user_id: profile.id,
      role: 'owner',
    });

    await refreshMemberships();
    setCreating(false);
    navigate(`/c/${newComm.slug}`);
  };

  const handleDeleteCommunity = async (communityId: string) => {
    await supabase.from('communities').delete().eq('id', communityId);
    loadCommunities();
  };

  const filtered = communities.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <AppShell><div className="main-content text-foreground">Loading...</div></AppShell>;

  return (
    <AppShell>
      <div className="section">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h1 className="text-xl font-bold text-foreground">Explore Communities</h1>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 w-full sm:w-auto"
          >
            {showCreate ? 'Cancel' : 'Create Community'}
          </button>
        </div>

        {/* Join by Invite Code */}
        <div className="card mb-6">
          <h2 className="text-sm font-semibold text-foreground mb-2">Join a Community</h2>
          <p className="text-xs text-muted-foreground mb-3">Enter an invite code to join any community (public or private).</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Enter invite code..."
              value={inviteInput}
              onChange={e => setInviteInput(e.target.value)}
              className="flex-1 border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground"
            />
            <button
              onClick={handleJoinByCode}
              disabled={joinLoading || !inviteInput.trim()}
              className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
            >
              {joinLoading ? 'Joining...' : 'Join'}
            </button>
          </div>
          {joinError && <p className="text-destructive text-xs mt-2">{joinError}</p>}
          {joinSuccess && <p className="text-green-600 text-xs mt-2">{joinSuccess}</p>}
        </div>

        {error && <p className="text-sm text-destructive mb-4">{error}</p>}

        {showCreate && (
          <div className="card mb-6">
            <h2 className="text-base font-semibold text-foreground mb-3">Create Community</h2>
            <form onSubmit={handleCreate}>
              <div className="mb-3">
                <label className="block text-sm font-medium text-foreground mb-1">Name</label>
                <input value={createName} onChange={e => setCreateName(e.target.value)} required className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <textarea value={createDesc} onChange={e => setCreateDesc(e.target.value)} className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground" rows={3} />
              </div>
              <div className="mb-3">
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <input type="checkbox" checked={createPrivate} onChange={e => setCreatePrivate(e.target.checked)} />
                  Private community
                </label>
              </div>
              {createError && <p className="text-xs text-destructive mb-3">{createError}</p>}
              <button type="submit" disabled={creating} className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 w-full sm:w-auto">
                {creating ? 'Creating...' : 'Create'}
              </button>
            </form>
          </div>
        )}

        <div className="card mb-6">
          <input
            type="text"
            placeholder="Search communities..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-input px-3 py-2 text-sm focus:outline-none focus:border-primary bg-background text-foreground"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground">No communities found.</p>
          </div>
        ) : (
          <div className="grid-layout">
            {filtered.map(c => (
              <div key={c.id} className="card">
                <div className="flex items-start gap-3 mb-3">
                  <Avatar url={c.avatar_url} name={c.name} size="md" />
                  <div className="flex-1 min-w-0">
                    <Link to={`/c/${c.slug}`} className="text-sm font-medium text-foreground hover:underline block truncate">{c.name}</Link>
                    <p className="text-xs text-muted-foreground mt-1 text-container">{c.description}</p>
                    <p className="text-xs text-muted-foreground mt-2">{c.member_count} member{c.member_count !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <Link to={`/c/${c.slug}`} className="text-xs text-primary hover:underline">View Community</Link>
                  {profile?.is_superadmin && (
                    <div className="flex gap-2">
                      <Link to={`/c/${c.slug}/settings`} className="border border-input text-foreground px-3 py-1 text-xs hover:bg-secondary">Edit</Link>
                      <button onClick={() => handleDeleteCommunity(c.id)} className="bg-destructive text-destructive-foreground px-3 py-1 text-xs hover:opacity-90">Delete</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
