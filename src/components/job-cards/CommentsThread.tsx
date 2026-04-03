'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDateTime, cn } from '@/lib/utils';
import { AlertTriangle, Zap, MessageSquare, Send } from 'lucide-react';

interface Comment {
  comment_id: string;
  entry_type: 'note' | 'flag' | 'escalation';
  body: string;
  status: string | null;
  created_at: string;
  resolution_note: string | null;
  resolved_at: string | null;
  posted_by_user: { full_name: string; role: string } | null;
  resolved_by_user: { full_name: string } | null;
}

interface Props {
  jobCardId: string;
  initialComments: Comment[];
  canResolve: boolean;
}

export function CommentsThread({ jobCardId, initialComments, canResolve }: Props) {
  const supabase = createClient();
  const bottomRef = useRef<HTMLDivElement>(null);

  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [entryType, setEntryType] = useState<'note' | 'flag' | 'escalation'>('note');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [confirmEscalation, setConfirmEscalation] = useState(false);

  useEffect(() => {
    // Fetch existing comments on mount
    async function fetchComments() {
      const supabase = createClient();
      const { data } = await supabase
        .from('job_card_comments')
        .select('*')
        .eq('job_card_id', jobCardId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: true });
      if (data) setComments(data as Comment[]);
    }
    fetchComments();

    const channel = supabase
      .channel(`comments:${jobCardId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'job_card_comments',
        filter: `job_card_id=eq.${jobCardId}`,
      }, async (payload) => {
        const { data } = await supabase
          .from('job_card_comments')
          .select('*, posted_by_user:user_profiles!posted_by(full_name, role)')
          .eq('comment_id', payload.new.comment_id)
          .single();
        if (data) setComments(prev => [...prev, data as Comment]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [jobCardId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  async function handlePost() {
    if (!body.trim()) return;
    if (entryType === 'escalation' && !confirmEscalation) {
      setConfirmEscalation(true);
      return;
    }
    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSubmitting(false); return; }
    await supabase.from('job_card_comments').insert({
      job_card_id: jobCardId,
      posted_by: user.id,
      entry_type: entryType,
      body: body.trim(),
      status: entryType === 'note' ? null : 'open',
    });
    setBody('');
    setConfirmEscalation(false);
    setSubmitting(false);
    const { data } = await supabase
      .from('job_card_comments')
      .select('*')
      .eq('job_card_id', jobCardId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: true });
    if (data) setComments(data as Comment[]);
  }

  async function handleResolve(commentId: string) {
    if (!resolutionNote.trim()) return;
    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    await supabase
      .from('job_card_comments')
      .update({
        status: 'resolved',
        resolved_by: user?.id,
        resolution_note: resolutionNote.trim(),
        resolved_at: new Date().toISOString(),
      })
      .eq('comment_id', commentId);
    setComments(prev => prev.map(c =>
      c.comment_id === commentId
        ? { ...c, status: 'resolved', resolution_note: resolutionNote }
        : c
    ));
    setResolvingId(null);
    setResolutionNote('');
    setSubmitting(false);
  }

  const typeConfig = {
    note:       { icon: MessageSquare, color: 'text-[--text-faint]', border: 'border-l-[--border]',  bg: 'bg-[--bg-elevated]',  label: 'Note' },
    flag:       { icon: AlertTriangle, color: 'text-amber-400',      border: 'border-l-amber-500',   bg: 'bg-amber-500/5',      label: 'Flag' },
    escalation: { icon: Zap,           color: 'text-red-400',        border: 'border-l-red-500',     bg: 'bg-red-500/5',        label: 'Escalation' },
  };

  return (
    <div className="card flex flex-col h-[500px]">
      <div className="px-4 py-3 border-b border-[--border] flex items-center justify-between">
        <h3 className="text-xs font-medium text-[--text-muted] uppercase tracking-wider">Comments & Alerts</h3>
        <span className="badge bg-[--bg-elevated] text-[--text-faint]">
          {comments.filter(c => c.status === 'open').length} open
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {comments.length === 0 ? (
          <p className="text-xs text-[--text-faint] text-center py-8">No comments yet</p>
        ) : (
          comments.map(c => {
            const cfg = typeConfig[c.entry_type];
            const Icon = cfg.icon;
            return (
              <div key={c.comment_id} className={cn('p-3 rounded-md border-l-2', cfg.border, cfg.bg)}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <Icon size={11} className={cfg.color} />
                    <span className={cn('text-[10px] font-medium uppercase', cfg.color)}>{cfg.label}</span>
                    {c.status === 'open' && (
                      <span className="text-[9px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded">OPEN</span>
                    )}
                    {c.status === 'resolved' && (
                      <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded">RESOLVED</span>
                    )}
                  </div>
                  <span className="text-[10px] text-[--text-faint]">{formatDateTime(c.created_at)}</span>
                </div>
                <p className="text-xs text-[--text-primary] mb-1">{c.body}</p>
                <p className="text-[10px] text-[--text-faint]">{c.posted_by_user?.full_name}</p>
                {c.status === 'resolved' && c.resolution_note && (
                  <div className="mt-2 pt-2 border-t border-[--border]">
                    <p className="text-[10px] text-emerald-400">✓ {c.resolution_note}</p>
                    <p className="text-[10px] text-[--text-faint]">— {c.resolved_by_user?.full_name}</p>
                  </div>
                )}
                {canResolve && c.status === 'open' && c.entry_type !== 'note' && (
                  <div className="mt-2">
                    {resolvingId === c.comment_id ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Resolution note (required)"
                          value={resolutionNote}
                          onChange={e => setResolutionNote(e.target.value)}
                          className="input flex-1 py-1 text-xs"
                        />
                        <button
                          onClick={() => handleResolve(c.comment_id)}
                          disabled={!resolutionNote.trim() || submitting}
                          className="px-2 py-1 rounded text-xs bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30"
                        >
                          Resolve
                        </button>
                        <button onClick={() => setResolvingId(null)} className="px-2 py-1 rounded text-xs text-[--text-muted] hover:text-[--text-primary]">
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => setResolvingId(c.comment_id)} className="text-[10px] text-[--text-muted] hover:text-[--text-primary] underline">
                        Mark resolved
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-[--border] p-3 space-y-2">
        {confirmEscalation && (
          <div className="px-3 py-2 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-400 flex items-center justify-between">
            <span>This will notify Production Manager and Owner immediately. Confirm?</span>
            <div className="flex gap-2 ml-3 flex-shrink-0">
              <button onClick={handlePost} className="px-2 py-1 bg-red-600/20 rounded hover:bg-red-600/30">Yes, escalate</button>
              <button onClick={() => setConfirmEscalation(false)} className="px-2 py-1 bg-[--bg-elevated] rounded">Cancel</button>
            </div>
          </div>
        )}

        <div className="flex gap-1">
          {(['note', 'flag', 'escalation'] as const).map(t => {
            const cfg = typeConfig[t];
            const Icon = cfg.icon;
            return (
              <button
                key={t}
                onClick={() => setEntryType(t)}
                className={cn(
                  'flex items-center gap-1 px-2.5 py-1.5 rounded text-xs border transition-colors',
                  entryType === t
                    ? `${cfg.bg} ${cfg.color} border-current`
                    : 'border-[--border] text-[--text-muted] hover:text-[--text-primary]'
                )}
              >
                <Icon size={11} /> {cfg.label}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            placeholder={`Add a ${entryType}… (max 500 chars)`}
            value={body}
            onChange={e => setBody(e.target.value.slice(0, 500))}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handlePost()}
            className="input flex-1 text-xs"
            maxLength={500}
          />
          <button onClick={handlePost} disabled={!body.trim() || submitting} className="btn-primary px-3">
            <Send size={13} />
          </button>
        </div>
        {body.length > 400 && (
          <p className="text-[10px] text-[--text-faint] text-right">{500 - body.length} chars remaining</p>
        )}
      </div>
    </div>
  );
}