'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { Plus, Minus, AlertCircle, CheckCircle, ChevronRight } from 'lucide-react';

const ALL_STAGES = [
  'Cutting', 'Offset Printing', 'Screen Printing', 'Digital Printing',
  'Lamination', 'Window Punching', 'Window Lamination', 'Die Punching',
  'Foiling', 'Digital Embellishment / Spot UV', 'Corona Treatment',
  'Half Cutting / Shape Cutting', 'Corrugation — 2ply Lining', 'Sheet Pasting',
  'Slotting & Scoring', 'Pinning', 'Board Pasting', 'Rigid Box Assembly',
  'qc', 'packing',
] as const;

interface Props {
  clients: any[];
  productTypes: any[];
  materials: any[];
  printMethods: any[];
  finishingProcesses: any[];
  fabricationStyles: any[];
}

type Step = 'client' | 'sku' | 'variant' | 'route' | 'details' | 'confirm';

export function JobCardCreateForm({
  clients, productTypes, materials, printMethods, finishingProcesses, fabricationStyles
}: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState<Step>('client');
  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [selectedProductType, setSelectedProductType] = useState<any>(null);
  const [selectedSku, setSelectedSku] = useState<any>(null);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [skus, setSkus] = useState<any[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [lastJobCard, setLastJobCard] = useState<any>(null);
  const [route, setRoute] = useState<string[]>(['Cutting', 'qc', 'packing']);
  const [orderedQty, setOrderedQty] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [materialStatus, setMaterialStatus] = useState('Pending');
  const [artworkStatus, setArtworkStatus] = useState('Pending');
  const [floorNotes, setFloorNotes] = useState('');
  const [isParent, setIsParent] = useState(false);
  const [multiElementType, setMultiElementType] = useState<'A' | 'B'>('A');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedClient || !selectedProductType) return;
    setLoading(true);
    supabase
      .from('base_skus')
      .select('*')
      .eq('client_id', selectedClient.id)
      .eq('product_type_id', selectedProductType.id)
      .eq('active', true)
      .then(({ data }) => { setSkus(data ?? []); setLoading(false); });
  }, [selectedClient, selectedProductType]);

  useEffect(() => {
    if (!selectedSku) return;
    setLoading(true);
    supabase
      .from('variants')
      .select('*')
      .eq('sku_id', selectedSku.id)
      .eq('active', true)
      .then(({ data }) => { setVariants(data ?? []); setLoading(false); });
  }, [selectedSku]);

  useEffect(() => {
    if (!selectedVariant || !selectedClient) return;
    supabase
      .from('job_cards')
      .select('job_card_id, job_number, ordered_quantity, route, floor_notes')
      .eq('variant_id', selectedVariant.id)
      .eq('client_id', selectedClient.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
      .then(({ data }) => setLastJobCard(data));
  }, [selectedVariant]);

  function applyVariantRoute(variant: any) {
    const r: string[] = ['Cutting'];
    const pm = printMethods.find(p => p.id === variant.print_method_id);
    if (pm?.name === 'Offset') r.push('Offset Printing');
    if (pm?.name === 'Screen') r.push('Screen Printing');
    if (pm?.name === 'Digital') r.push('Digital Printing');
    (variant.finishing_process_ids ?? []).forEach((fid: string) => {
      const fp = finishingProcesses.find(f => f.id === fid);
      if (fp?.process_type === 'Lamination') r.push('Lamination');
      if (fp?.name?.includes('Window')) r.push('Window Punching', 'Window Lamination');
      if (fp?.process_type === 'Foiling') r.push('Foiling');
      if (fp?.process_type === 'UV') r.push('Digital Embellishment / Spot UV');
      if (fp?.process_type === 'Treatment') r.push('Corona Treatment');
    });
    r.push('Die Punching');
    r.push('qc');
    r.push('packing');
    setRoute([...new Set(r)]);
  }

  function applyRepeatOrder() {
    if (!lastJobCard) return;
    setRoute(lastJobCard.route ?? route);
    setFloorNotes(lastJobCard.floor_notes ?? '');
    setOrderedQty(String(lastJobCard.ordered_quantity ?? ''));
    setStep('details');
  }

  function addStage(stage: string) {
    if (route.includes(stage)) return;
    const qcIdx = route.indexOf('qc');
    if (qcIdx > -1) {
      const newRoute = [...route];
      newRoute.splice(qcIdx, 0, stage);
      setRoute(newRoute);
    } else {
      setRoute([...route, stage]);
    }
  }

  function removeStage(stage: string) {
    if (stage === 'qc' || stage === 'packing') return;
    setRoute(route.filter(s => s !== stage));
  }

  function moveStage(idx: number, dir: 'up' | 'down') {
    const newRoute = [...route];
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= newRoute.length) return;
    [newRoute[idx], newRoute[swapIdx]] = [newRoute[swapIdx], newRoute[idx]];
    setRoute(newRoute);
  }

  async function handleSubmit() {
    if (!selectedClient || !selectedSku || !selectedVariant) return;
    if (!orderedQty || parseInt(orderedQty) <= 0) {
      setError('Ordered quantity is required');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { data: order, error: orderErr } = await supabase
        .from('orders')
        .insert({
          client_id: selectedClient.id,
          date_received: new Date().toISOString().split('T')[0],
          delivery_expectation: deliveryDate || null,
          brother_confirmed: false,
        })
        .select()
        .single();
      if (orderErr) throw orderErr;

      const jobNumber = `RW-${order.order_id.slice(-6).toUpperCase()}-01`;

      const { data: jobCard, error: jcErr } = await supabase
        .from('job_cards')
        .insert({
          job_number: jobNumber,
          order_id: order.order_id,
          client_id: selectedClient.id,
          product_type_id: selectedProductType.id,
          base_sku_id: selectedSku.id,
          variant_id: selectedVariant.id,
          route: route,
          current_stage: route[0] ?? null,
          status: 'created',
          delivery_date: materialStatus === 'Confirmed' ? (deliveryDate || null) : null,
          material_status: materialStatus,
          ordered_quantity: parseInt(orderedQty),
          client_class_at_job: selectedClient.classification as 'A' | 'B' | 'C',
          priority_override: false,
          floor_notes: floorNotes || null,
          is_parent: isParent,
          multi_element_type: isParent ? multiElementType : null,
          created_by: (await supabase.auth.getUser()).data.user?.id,
        })
        .select()
        .single();
      if (jcErr) throw jcErr;

      const stageInserts = route.map((stage, idx) => ({
  job_card_id: jobCard.job_card_id,
  stage_name: stage,
  planned_sequence: idx + 1,
  status: idx === 0 ? 'in_progress' : 'pending',
}));

      const { error: stageErr } = await supabase
        .from('job_card_stages')
        .insert(stageInserts);
      if (stageErr) throw stageErr;

      router.push(`/dashboard/job-cards/${jobCard.job_card_id}`);
    } catch (err: any) {
      setError(err.message ?? 'Failed to create job card');
      setSubmitting(false);
    }
  }

  const steps: { key: Step; label: string }[] = [
    { key: 'client', label: 'Client & SKU' },
    { key: 'variant', label: 'Variant' },
    { key: 'route', label: 'Route' },
    { key: 'details', label: 'Details' },
    { key: 'confirm', label: 'Confirm' },
  ];
  const stepOrder: Step[] = ['client', 'sku', 'variant', 'route', 'details', 'confirm'];
  const currentStepIdx = stepOrder.indexOf(step);

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {steps.map((s, idx) => (
          <div key={s.key} className="flex items-center gap-2">
            <div className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium',
              stepOrder.indexOf(s.key) <= currentStepIdx
                ? 'bg-brand-600/20 text-brand-400'
                : 'bg-[--bg-elevated] text-[--text-faint]'
            )}>
              <span>{idx + 1}</span>
              <span>{s.label}</span>
            </div>
            {idx < steps.length - 1 && <ChevronRight size={12} className="text-[--text-faint]" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-md text-xs text-red-400">
          <AlertCircle size={13} /> {error}
        </div>
      )}

      {/* Step 1 — Client & SKU */}
      {step === 'client' && (
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-medium">Select Client & Product Type</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">Client</label>
              <select
                className="input w-full"
                value={selectedClient?.id ?? ''}
                onChange={e => {
                  const c = clients.find(c => c.id === e.target.value);
                  setSelectedClient(c ?? null);
                  setSelectedSku(null);
                  setSelectedVariant(null);
                  setSkus([]);
                  setVariants([]);
                }}
              >
                <option value="">— Select client —</option>
                {['A', 'B', 'C'].map(cls => (
                  <optgroup key={cls} label={`Class ${cls}`}>
                    {clients.filter(c => c.classification === cls).map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">Product Type</label>
              <select
                className="input w-full"
                value={selectedProductType?.id ?? ''}
                onChange={e => {
                  const pt = productTypes.find(p => p.id === e.target.value);
                  setSelectedProductType(pt ?? null);
                  setSelectedSku(null);
                  setSkus([]);
                }}
                disabled={!selectedClient}
              >
                <option value="">— Select product type —</option>
                {productTypes.map(pt => (
                  <option key={pt.id} value={pt.id}>{pt.name}</option>
                ))}
              </select>
            </div>
          </div>

          {selectedClient && selectedProductType && (
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">Base SKU</label>
              {loading ? (
                <p className="text-xs text-[--text-faint]">Loading SKUs…</p>
              ) : skus.length === 0 ? (
                <p className="text-xs text-amber-400">No SKUs found for this combination</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {skus.map(sku => (
                    <button
                      key={sku.id}
                      onClick={() => { setSelectedSku(sku); setSelectedVariant(null); setVariants([]); }}
                      className={cn(
                        'p-3 rounded-md border text-left text-sm transition-colors',
                        selectedSku?.id === sku.id
                          ? 'border-brand-600 bg-brand-600/10 text-brand-400'
                          : 'border-[--border] bg-[--bg-elevated] hover:border-brand-600/50'
                      )}
                    >
                      {sku.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <button onClick={() => setStep('variant')} disabled={!selectedSku} className="btn-primary">
              Next → Variant
            </button>
          </div>
        </div>
      )}

      {/* Step 2 — Variant */}
      {step === 'variant' && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Select Variant</h2>
            <button onClick={() => setStep('client')} className="text-xs text-[--text-muted] hover:text-[--text-primary]">← Back</button>
          </div>

          {lastJobCard && (
            <div className="flex items-center justify-between px-3 py-2 bg-brand-600/10 border border-brand-600/20 rounded-md">
              <div>
                <p className="text-xs font-medium text-brand-400">Repeat order available</p>
                <p className="text-xs text-[--text-muted]">Last: {lastJobCard.job_number} · Qty {lastJobCard.ordered_quantity}</p>
              </div>
              <button onClick={applyRepeatOrder} className="btn-primary text-xs px-3 py-1.5">Use as template</button>
            </div>
          )}

          {loading ? (
            <p className="text-xs text-[--text-faint]">Loading variants…</p>
          ) : variants.length === 0 ? (
            <p className="text-xs text-amber-400">No variants found for this SKU</p>
          ) : (
            <div className="space-y-2">
              {variants.map(v => {
                const mat = materials.find(m => m.id === v.material_id);
                const pm = printMethods.find(p => p.id === v.print_method_id);
                return (
                  <button
                    key={v.id}
                    onClick={() => { setSelectedVariant(v); applyVariantRoute(v); }}
                    className={cn(
                      'w-full p-4 rounded-md border text-left transition-colors',
                      selectedVariant?.id === v.id
                        ? 'border-brand-600 bg-brand-600/10'
                        : 'border-[--border] bg-[--bg-elevated] hover:border-brand-600/50'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium font-mono">{v.variant_code}</span>
                      {v.quantity_bracket && <span className="badge bg-[--bg-surface] text-[--text-muted]">{v.quantity_bracket}</span>}
                    </div>
                    <div className="flex gap-4 text-xs text-[--text-muted]">
                      {v.size && <span>Size: {v.size}</span>}
                      {mat && <span>Material: {mat.description} {mat.gsm ? `${mat.gsm}gsm` : ''}</span>}
                      {pm && <span>Print: {pm.name}</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex justify-end">
            <button onClick={() => setStep('route')} disabled={!selectedVariant} className="btn-primary">
              Next → Route
            </button>
          </div>
        </div>
      )}

      {/* Step 3 — Route Builder */}
      {step === 'route' && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Production Route</h2>
            <button onClick={() => setStep('variant')} className="text-xs text-[--text-muted] hover:text-[--text-primary]">← Back</button>
          </div>
          <p className="text-xs text-[--text-muted]">Auto-populated from variant. Add, remove, or reorder stages.</p>

          <div className="space-y-1">
            {route.map((stage, idx) => (
              <div key={stage} className="flex items-center gap-2 p-2.5 rounded-md bg-[--bg-elevated] border border-[--border]">
                <span className="w-5 h-5 rounded-full bg-[--bg-surface] flex items-center justify-center text-[10px] text-[--text-muted] flex-shrink-0">
                  {idx + 1}
                </span>
                <span className="flex-1 text-sm">{stage}</span>
                <div className="flex items-center gap-1">
                  <button onClick={() => moveStage(idx, 'up')} disabled={idx === 0} className="p-1 text-[--text-faint] hover:text-[--text-primary] disabled:opacity-20">↑</button>
                  <button onClick={() => moveStage(idx, 'down')} disabled={idx === route.length - 1} className="p-1 text-[--text-faint] hover:text-[--text-primary] disabled:opacity-20">↓</button>
                  {stage !== 'qc' && stage !== 'packing' && (
                    <button onClick={() => removeStage(stage)} className="p-1 text-red-400/50 hover:text-red-400">
                      <Minus size={12} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div>
            <p className="text-xs text-[--text-muted] mb-2">Add stage:</p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_STAGES.filter(s => !route.includes(s)).map(stage => (
                <button
                  key={stage}
                  onClick={() => addStage(stage)}
                  className="flex items-center gap-1 px-2 py-1 rounded text-xs border border-[--border] text-[--text-muted] hover:text-[--text-primary] hover:border-brand-600/50 transition-colors"
                >
                  <Plus size={10} /> {stage}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={() => setStep('details')} className="btn-primary">Next → Details</button>
          </div>
        </div>
      )}

      {/* Step 4 — Details */}
      {step === 'details' && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Job Details</h2>
            <button onClick={() => setStep('route')} className="text-xs text-[--text-muted] hover:text-[--text-primary]">← Back</button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">Ordered Quantity *</label>
              <input type="number" className="input w-full" value={orderedQty} onChange={e => setOrderedQty(e.target.value)} placeholder="e.g. 1000" min="1" />
            </div>
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">
                Delivery Date
                {materialStatus !== 'Confirmed' && <span className="ml-1 text-amber-400">(locked until material_confirmed)</span>}
              </label>
              <input
                type="date"
                className={cn('input w-full', materialStatus !== 'Confirmed' && 'opacity-50 cursor-not-allowed')}
                value={deliveryDate}
                onChange={e => setDeliveryDate(e.target.value)}
                disabled={materialStatus !== 'Confirmed'}
              />
            </div>
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">Material Status</label>
              <select className="input w-full" value={materialStatus} onChange={e => setMaterialStatus(e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">Artwork Status</label>
              <select className="input w-full" value={artworkStatus} onChange={e => setArtworkStatus(e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="On Hold">On Hold</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input type="checkbox" id="isParent" checked={isParent} onChange={e => setIsParent(e.target.checked)} className="rounded" />
            <label htmlFor="isParent" className="text-sm">Multi-element order (has child jobs)</label>
          </div>

          {isParent && (
            <div>
              <label className="block text-xs text-[--text-muted] mb-1.5">Multi-element type</label>
              <select className="input" value={multiElementType} onChange={e => setMultiElementType(e.target.value as 'A' | 'B')}>
                <option value="A">Type A — Separate elements (each child has own qc + packing)</option>
                <option value="B">Type B — Assembled product (all children feed into assembly)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs text-[--text-muted] mb-1.5">Floor Notes</label>
            <textarea className="input w-full h-20 resize-none" value={floorNotes} onChange={e => setFloorNotes(e.target.value)} placeholder="Any special instructions…" />
          </div>

          <div className="flex justify-end">
            <button onClick={() => setStep('confirm')} disabled={!orderedQty} className="btn-primary">Next → Confirm</button>
          </div>
        </div>
      )}

      {/* Step 5 — Confirm */}
      {step === 'confirm' && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Confirm Job Card</h2>
            <button onClick={() => setStep('details')} className="text-xs text-[--text-muted] hover:text-[--text-primary]">← Back</button>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
            <div><p className="text-xs text-[--text-muted]">Client</p><p>{selectedClient?.name} <span className={cn('text-xs ml-1', selectedClient?.classification === 'A' ? 'text-red-400' : selectedClient?.classification === 'B' ? 'text-amber-400' : 'text-gray-400')}>{selectedClient?.classification}-class</span></p></div>
            <div><p className="text-xs text-[--text-muted]">Product Type</p><p>{selectedProductType?.name}</p></div>
            <div><p className="text-xs text-[--text-muted]">Base SKU</p><p>{selectedSku?.name}</p></div>
            <div><p className="text-xs text-[--text-muted]">Variant</p><p className="font-mono">{selectedVariant?.variant_code}</p></div>
            <div><p className="text-xs text-[--text-muted]">Quantity</p><p className="font-mono">{parseInt(orderedQty).toLocaleString()}</p></div>
            <div><p className="text-xs text-[--text-muted]">Delivery Date</p><p>{deliveryDate || '—'}</p></div>
            <div><p className="text-xs text-[--text-muted]">Material Status</p><p className={materialStatus === 'Confirmed' ? 'text-emerald-400' : 'text-amber-400'}>{materialStatus}</p></div>
            <div><p className="text-xs text-[--text-muted]">Artwork Status</p><p className={artworkStatus === 'Approved' ? 'text-emerald-400' : artworkStatus === 'On Hold' ? 'text-red-400' : 'text-amber-400'}>{artworkStatus}</p></div>
          </div>

          <div>
            <p className="text-xs text-[--text-muted] mb-2">Production Route ({route.length} stages)</p>
            <div className="flex flex-wrap gap-1.5">
              {route.map((s, i) => (
                <span key={s} className="flex items-center gap-1 text-xs bg-[--bg-elevated] border border-[--border] px-2 py-1 rounded">
                  <span className="text-[--text-faint]">{i + 1}.</span> {s}
                </span>
              ))}
            </div>
          </div>

          {artworkStatus !== 'Approved' && (
            <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-400">
              <AlertCircle size={13} /> Artwork not approved — job card cannot be released until approved.
            </div>
          )}

          {materialStatus !== 'Confirmed' && (
            <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-400">
              <AlertCircle size={13} /> Material not confirmed — delivery date not set.
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-400">
              <AlertCircle size={13} /> {error}
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button onClick={() => router.push('/job-cards')} className="btn-secondary">Cancel</button>
            <button onClick={handleSubmit} disabled={submitting} className="btn-primary flex items-center gap-2">
              {submitting ? 'Creating…' : <><CheckCircle size={14} /> Create Job Card</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}