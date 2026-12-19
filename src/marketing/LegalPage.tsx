import { Navigate, useParams } from 'react-router-dom';

const LEGACY_LEGAL_MAP: Record<string, string> = {
  privacy: '/privacy-policy',
  terms: '/terms-and-conditions',
  refund: '/refund-policy',
};

/**
 * Preserves legacy /legal/:doc URLs by redirecting to their single canonical route.
 */
export function LegalPage() {
  const { doc } = useParams<{ doc: string }>();
  const target = (doc && LEGACY_LEGAL_MAP[doc]) || '/privacy-policy';
  return <Navigate to={target} replace />;
}
