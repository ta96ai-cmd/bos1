'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { CheckCircle, Clock, ExternalLink } from 'lucide-react';

interface Stage {
  stage_log_id: string;
  stage_name: string;
  planned_sequence: number;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  counter: number | null;
  sign_off: string | null;
  vendor_name: string | null;
  expected_return_date: string | null;
}

interface Props {
  jobCardId: string;
  stages: Stage[];
  jobStatus: string;
  canUpdate: boolean;
}

export function StageStatusUpdate({ jobCardId, stages, jobStatus, canUpdate }: Props) {
  const supabase = createClient();
  const [updating, setUpdating] = useState<string | null>(null);
  const [outsourceModal, setOutsourceModal] = useState<string | null>(null);
  const [vendorName, setVendorName] = useState('');
  const [expectedReturn, setExpectedReturn] = useState('');
  const [counter, setCounter] = useState('');
  const [signOff, setSignOff] = useState('');

  const sorted = [...stages].sort((a, b) => a.planned_sequence - b.planned_sequence);

  async function markInProgress(stageLogId: string) {
    setUpdating(stageLogId);
    const stage = stages.find(s => s.stage_log_id === stageLogId);
    await supabase
      .from('job_card_stages')
      .update({ status: 'in_progress', started_at: new Date().toISOString() })
      .eq('stage_log_id', stageLogId);
    if (stage) {
      await supabase
        .from('job_cards')
        .update({ current_stage: stage.stage_name, status: 'in_progress' })
        .eq('job_card_id', jobCardId);
    }
    setUpdating(null);
    window.location.reload();
  }

  async function markComplete(stageLogId: string) {
    setUpdating(stageLogId);
    const stage = stages.find(s => s.stage_log_id === stageLogId);
    await supabase
      .from('job_card_stages')
      .update({
        status: 'complete',
        completed_at: new Date().toISOString(),
        counter: counter ? parseInt(counter) : null,
        sign_off: signOff || null,
      })
      .eq('stage_log_id', stageLogId);

    if (stage) {
      const nextStage = sorted.find(s => s.planned_sequence === stage.planned_sequence + 1);
      if (nextStage) {
        const nextStatus =
          nextStage.stage_name === 'QC' ? 'qc' :
            nextStage.stage_name === 'Packing' ? 'packing' :
              'in_progress';
        await supabase
          .from('job_cards')
          .update({ current_stage: nextStage.stage_name, status: nextStatus })
          .eq('job_card_id', jobCardId);
        await supabase
          .from('job_card_stages')
          .update({ status: 'in_progress', started_at: new Date().toISOString() })
          .eq('stage_log_id', nextStage.stage_log_id);
      } else {
        await supabase
          .from('job_cards')
          .update({ current_stage: null, status: 'ready_for_dispatch' })
          .eq('job_card_id', jobCardId);
      }
    }
    setUpdating(null);
    setCounter('');
    setSignOff('');
    window.location.reload();
  }

  async function markOutsourced(stageLogId: string) {
    setUpdating(stageLogId);
    await supabase
      .from('job_card_stages')
      .update({
        status: 'out_for_process',
        vendor_name: vendorName,
        expected_return_date: expectedReturn || null,
      })
      .eq('stage_log_id', stageLogId);
    setUpdating(null);
    setOutsourceModal(null);
    setVendorName('');
    setExpectedReturn('');
    window.location.reload();
  }

  async function markSkipped(stageLogId: string) {
    setUpdating(stageLogId);
    await supabase
      .from('job_card_stages')
      .update({ status: 'skipped', completed_at: new Date().toISOString() })
      .eq('stage_log_id', stageLogId);
    setUpdating(null);
    window.location.reload();
  }

  return (
    <div className="space-y-2">
      {sorted.map((stage, idx) => {
        const isUpdating = updating === stage.stage_log_id;
        return (
          <div
            key={stage.stage_log_id}
            className={cn(
              'p-3 rounded-md border',
              stage.status === 'complete' ? 'border-emerald-500/20 bg-emerald-500/5' :
                stage.status === 'in_progress' ? 'border-blue-500/20 bg-blue-500/5' :
                  stage.status === 'out_for_process' ? 'border-violet-500/20 bg-violet-500/5' :
                    stage.status === 'skipped' ? 'border-gray-500/10 bg-gray-500/5 opacity-50' :
                      'border-[--border] bg-[--bg-elevated]'
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[--bg-surface] flex items-center justify-center text-[10px] text-[--text-muted] flex-shrink-0">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-sm">{stage.stage_name}</p>
                  {stage.status === 'out_for_process' && stage.vendor_name && (
                    <p className="text-xs text-violet-400">↗ {stage.vendor_name} · Return: {stage.expected_return_date ?? 'TBD'}</p>
                  )}
                  {stage.status === 'complete' && stage.sign_off && (
                    <p className="text-xs text-[--text-faint]">✓ {stage.sign_off}</p>
                  )}
                  {stage.counter != null && (
                    <p className="text-xs text-[--text-faint]">Count: {stage.counter}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={cn('text-xs px-2 py-0.5 rounded',
                  stage.status === 'complete' ? 'bg-emerald-500/10 text-emerald-400' :
                    stage.status === 'in_progress' ? 'bg-blue-500/10 text-blue-400' :
                      stage.status === 'out_for_process' ? 'bg-violet-500/10 text-violet-400' :
                        stage.status === 'skipped' ? 'bg-gray-500/10 text-gray-400' :
                          'bg-[--bg-surface] text-[--text-faint]'
                )}>
                  {stage.status}
                </span>

                {canUpdate && stage.status === 'pending' && (
                  <button
                    onClick={() => markInProgress(stage.stage_log_id)}
                    disabled={isUpdating}
                    className="px-2 py-1 rounded text-xs bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 transition-colors"
                  >
                    <Clock size={11} className="inline mr-1" />Start
                  </button>
                )}

                {canUpdate && stage.status === 'in_progress' && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      placeholder="Count"
                      value={counter}
                      onChange={e => setCounter(e.target.value)}
                      className="input w-20 py-1 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Sign off"
                      value={signOff}
                      onChange={e => setSignOff(e.target.value)}
                      className="input w-24 py-1 text-xs"
                    />
                    <button
                      onClick={() => markComplete(stage.stage_log_id)}
                      disabled={isUpdating}
                      className="px-2 py-1 rounded text-xs bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30"
                    >
                      <CheckCircle size={11} className="inline mr-1" />Complete
                    </button>
                    <button
                      onClick={() => setOutsourceModal(stage.stage_log_id)}
                      className="px-2 py-1 rounded text-xs bg-violet-600/20 text-violet-400 hover:bg-violet-600/30"
                    >
                      <ExternalLink size={11} className="inline mr-1" />Out
                    </button>
                    <button
                      onClick={() => markSkipped(stage.stage_log_id)}
                      disabled={isUpdating}
                      className="px-2 py-1 rounded text-xs bg-gray-600/20 text-gray-400 hover:bg-gray-600/30"
                    >
                      Skip
                    </button>
                  </div>
                )}

                {canUpdate && stage.status === 'out_for_process' && (
                  <button
                    onClick={() => markInProgress(stage.stage_log_id)}
                    disabled={isUpdating}
                    className="px-2 py-1 rounded text-xs bg-blue-600/20 text-blue-400 hover:bg-blue-600/30"
                  >
                    Returned
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {outsourceModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="card p-6 w-96 space-y-4">
            <h3 className="text-sm font-medium">Send to Outsource</h3>
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">Vendor / Process name</label>
              <input
                type="text"
                className="input w-full"
                value={vendorName}
                onChange={e => setVendorName(e.target.value)}
                placeholder="e.g. ABC Plate Makers"
              />
            </div>
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">Expected return date</label>
              <input
                type="date"
                className="input w-full"
                value={expectedReturn}
                onChange={e => setExpectedReturn(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setOutsourceModal(null)} className="btn-secondary">Cancel</button>
              <button
                onClick={() => markOutsourced(outsourceModal)}
                disabled={!vendorName}
                className="btn-primary"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}