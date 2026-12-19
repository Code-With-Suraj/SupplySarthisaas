import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, LayoutDashboard, LifeBuoy } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageSEO } from '@/components/public/PageSEO';
import { useAppStore } from '@/services/engine';

export function NotFoundPage() {
  const session = useAppStore((s) => s.session);
  const dashboardPath =
    session?.activePortal === 'platform'
      ? '/platform'
      : session?.activePortal === 'buyer'
      ? '/buyer'
      : '/app';

  return (
    <PublicPageLayout>
      <PageSEO
        title="Page Not Found"
        description="The page you requested could not be found on SupplySarthi."
        path="/404"
        noindex
      />
      <section className="mx-auto max-w-2xl px-4 py-20 sm:py-28 text-center space-y-6">
        <p className="inline-flex items-center rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#15803D]">
          404 &middot; Page Not Found
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">
          We Couldn&apos;t Find That Page
        </h1>
        <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
          The address may have been moved, renamed, or mistyped. Use the links below to continue
          exploring SupplySarthi.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Home
          </Link>
          {session && (
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Go to Dashboard
            </Link>
          )}
          <Link
            to="/support"
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
          >
            <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            Contact Support
          </Link>
          <Link
            to="/help-center"
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Browse Help Centre
          </Link>
        </div>
      </section>
    </PublicPageLayout>
  );
}

