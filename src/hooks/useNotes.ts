import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { UserNote } from '@/types';

export function useNotes() {
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (filter?: 'active' | 'done' | 'archived') => {
    setLoading(true);
    let query = supabase
      .from('user_notes')
      .select('id, title, body, status, priority, progress, linked_task_id, created_at, updated_at, tasks(id, title, status, community_id, communities(name, slug))')
      .order('updated_at', { ascending: false })
      .limit(100);

    if (filter) query = query.eq('status', filter);
    const { data, error: err } = await query;
    setNotes((data as any as UserNote[]) ?? []);
    setError(err?.message ?? null);
    setLoading(false);
  }, []);

  const add = useCallback(async (title: string, body: string, priority: string, linkedTaskId?: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { data: null, error: 'Not authenticated' };

    const { data, error: err } = await supabase
      .from('user_notes')
      .insert({ user_id: user.id, title: title.trim(), body: body.trim(), priority, linked_task_id: linkedTaskId || null } as any)
      .select('id, title, body, status, priority, progress, linked_task_id, created_at, updated_at')
      .single();

    if (data) setNotes(prev => [data as any as UserNote, ...prev]);
    return { data, error: err?.message ?? null };
  }, []);

  const update = useCallback(async (id: string, fields: Partial<Pick<UserNote, 'title' | 'body' | 'status' | 'priority' | 'progress'>>) => {
    const { data, error: err } = await supabase
      .from('user_notes')
      .update(fields as any)
      .eq('id', id)
      .select('id, title, body, status, priority, progress, updated_at')
      .single();

    if (data) setNotes(prev => prev.map(n => n.id === id ? { ...n, ...data } as UserNote : n));
    return { data, error: err?.message ?? null };
  }, []);

  const remove = useCallback(async (id: string) => {
    const { error: err } = await supabase
      .from('user_notes')
      .delete()
      .eq('id', id);

    if (!err) setNotes(prev => prev.filter(n => n.id !== id));
    return { error: err?.message ?? null };
  }, []);

  return { notes, loading, error, load, add, update, remove };
}
