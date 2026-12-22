import { CheckCircle2, MessageSquare, ShieldCheck, Smartphone, Users } from 'lucide-react';

const STEPS = [
  {
    icon: MessageSquare,
    title: 'Keep taking orders the way you do today',
    desc: 'Receive orders on phone calls or WhatsApp and record them directly in SupplySarthi inside the Orders screen.',
  },
  {
    icon: Smartphone,
    title: 'No mandatory app install for customers',
    desc: 'SupplySarthi works in any mobile or desktop web browser. Customers only need to sign up when they want self-service access.',
  },
  {
    icon: Users,
    title: 'Invite customers gradually, when ready',
    desc: 'Start with your own billing and challan records first. Invite tech-comfortable buyers to the portal over time.',
  },
  {
    icon: ShieldCheck,
    title: 'Full transparency with buyer-controlled permissions',
    desc: 'Once a customer links their portal, they control whether you can place orders on their behalf — and supplier-entered orders are clearly tagged.',
  },
];

export function CustomerAdoptionSection() {
  return (
    <section
      id="customer-adoption"
      className="bg-[#F8FAFC] py-16 sm:py-20 border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
              Easy Adoption
            </p>
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
              What If My Customers Don&rsquo;t Want to Use Another App?
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              You do not have to force your customers to change on Day 1. SupplySarthi works around
              your existing ordering habits so your team can get organised first.
            </p>
            <ul className="space-y-2 text-sm text-[#334155] pt-1">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                <span>Offline customers can be managed right away without creating a buyer login.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                <span>Automatic WhatsApp order capture is not required or claimed — staff enter orders manually for non-portal buyers.</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 space-y-2.5"
                >
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#ECFDF5] border border-[#BBF7D0] text-[#047857]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm sm:text-[15px] font-bold text-[#0F172A]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{item.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

