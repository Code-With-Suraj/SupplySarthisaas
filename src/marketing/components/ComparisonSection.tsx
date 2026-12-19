import { Check } from 'lucide-react';
import { WORKFLOW_COMPARISON_ROWS } from '../data/marketingContent';

export function ComparisonSection() {
  return (
    <section id="comparison" className="bg-[#F8FAFC] py-16 sm:py-24 border-b border-[#E2E8F0]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
            Workflow Comparison
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
            See What Changes with SupplySarthi
          </h2>
          <p className="mt-3 text-base text-[#475569]">
            A practical side-by-side view of daily supply operations versus manual spreadsheets and chats.
          </p>
        </div>

        <div className="overflow-x-auto rounded-[14px] border border-[#E2E8F0] bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs uppercase tracking-wider text-[#64748B]">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-semibold">Business Activity</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">Typical Manual Workflow</th>
                <th scope="col" className="px-5 py-3.5 font-semibold text-[#15803D]">With SupplySarthi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {WORKFLOW_COMPARISON_ROWS.map((row) => (
                <tr key={row.activity} className="hover:bg-[#F8FAFC]/80">
                  <th scope="row" className="px-5 py-3.5 font-semibold text-[#0F172A]">
                    {row.activity}
                  </th>
                  <td className="px-5 py-3.5 text-[#64748B]">{row.manual}</td>
                  <td className="px-5 py-3.5 font-medium text-[#14532D]">
                    <span className="inline-flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                      <span>{row.supplysarthi}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

