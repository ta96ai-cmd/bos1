import { createClient } from '@/lib/supabase/server';
import { JobCardCreateForm } from '@/components/job-cards/JobCardCreateForm';

export default async function NewJobCardPage() {
  const supabase = createClient();

  const [
    { data: clients },
    { data: productTypes },
    { data: materials },
    { data: printMethods },
    { data: finishingProcesses },
    { data: fabricationStyles },
  ] = await Promise.all([
    supabase.from('clients').select('id, name, classification').eq('active', true).order('classification').order('name'),
    supabase.from('product_types').select('id, name').eq('active', true),
    supabase.from('materials').select('id, description, material_type, gsm, unit_of_measure').eq('active', true),
    supabase.from('print_methods').select('id, name, machine_options'),
    supabase.from('finishing_processes').select('id, name, process_type').eq('active', true),
    supabase.from('fabrication_styles').select('id, name').eq('active', true),
  ]);

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <h1 className="text-lg font-semibold">New Job Card</h1>
        <p className="text-xs text-[--text-muted] mt-0.5">
          Select client → product type → SKU → variant to begin
        </p>
      </div>
      <JobCardCreateForm
        clients={clients ?? []}
        productTypes={productTypes ?? []}
        materials={materials ?? []}
        printMethods={printMethods ?? []}
        finishingProcesses={finishingProcesses ?? []}
        fabricationStyles={fabricationStyles ?? []}
      />
    </div>
  );
}