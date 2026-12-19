export function BrandLogo({ size = 32, showText = true, dark = false }: { size?: number; showText?: boolean; dark?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="#15803D" />
        <path d="M11 14.5L20 9.5L29 14.5V25.5L20 30.5L11 25.5V14.5Z" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M11 14.5L20 19.5L29 14.5" stroke="#22C55E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M20 19.5V30.5" stroke="#22C55E" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="20" cy="14.5" r="2.2" fill="#FFFFFF" />
      </svg>
      {showText && (
        <div className="leading-tight">
          <span className={`text-base font-bold tracking-tight ${dark ? 'text-white' : 'text-[#0F172A]'}`}>
            Supply<span className="text-[#15803D]">Sarthi</span>
          </span>
          <span className={`block text-[10px] font-medium ${dark ? 'text-slate-400' : 'text-[#64748B]'}`}>
            by Suraj Automation
          </span>
        </div>
      )}
    </div>
  );
}
