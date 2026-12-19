import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Ban,
  Truck,
  FileText,
} from 'lucide-react';
import { cn } from '@/utils/cn';

type Tone = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_MAP: Record<Tone, string> = {
  default: 'bg-emerald-50 text-[#15803D] border-emerald-200',
  success: 'bg-green-50 text-[#15803D] border-green-200',
  warning: 'bg-amber-50 text-[#B45309] border-amber-200',
  danger: 'bg-red-50 text-[#B91C1C] border-red-200',
  info: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  neutral: 'bg-slate-100 text-[#475569] border-slate-200',
};

function inferStatusMeta(status: string): { tone: Tone; icon: React.ReactNode } {
  const s = status.toLowerCase();
  if (['paid', 'delivered', 'completed', 'active', 'resolved', 'posted', 'accepted'].includes(s)) {
    return { tone: 'success', icon: <CheckCircle2 className="w-3 h-3" /> };
  }
  if (['pending', 'partial', 'partially_delivered', 'partially_paid', 'under_review', 'trial'].includes(s)) {
    return { tone: 'warning', icon: <Clock className="w-3 h-3" /> };
  }
  if (['dispatched', 'in_transit', 'processing'].includes(s)) {
    return { tone: 'info', icon: <Truck className="w-3 h-3" /> };
  }
  if (['cancelled', 'overdue', 'rejected', 'unpaid', 'expired', 'suspended', 'error'].includes(s)) {
    return { tone: 'danger', icon: <Ban className="w-3 h-3" /> };
  }
  if (['draft', 'open', 'information_required'].includes(s)) {
    return { tone: 'neutral', icon: <FileText className="w-3 h-3" /> };
  }
  return { tone: 'default', icon: <AlertCircle className="w-3 h-3" /> };
}

export function MobileStatusBadge({
  status,
  label,
  tone,
  showIcon = true,
  className,
}: {
  status: string;
  label?: string;
  tone?: Tone;
  showIcon?: boolean;
  className?: string;
}) {
  const meta = inferStatusMeta(status);
  const resolvedTone = tone ?? meta.tone;
  const text = label ?? status.replace(/_/g, ' ');

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold capitalize whitespace-nowrap',
        TONE_MAP[resolvedTone],
        className
      )}
    >
      {showIcon && meta.icon}
      <span>{text}</span>
    </span>
  );
}

