import { supabase } from '@/lib/supabase';

export interface Testimonial {
  id: string;
  tenant_id: string;
  author_user_id: string | null;
  author_name: string;
  author_role: string;
  business_name: string;
  city: string | null;
  industry: string | null;
  rating: number;
  headline: string | null;
  quote: string;
  status: 'pending' | 'published' | 'hidden';
  is_featured: boolean;
  created_at: string;
}

export async function fetchPublishedTestimonials(): Promise<Testimonial[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('testimonials')
    .select('*')
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(12);

  if (error || !data) return [];
  return data as Testimonial[];
}

export async function fetchTenantTestimonials(tenantId: string): Promise<Testimonial[]> {
  if (!supabase || !tenantId) return [];
  const { data, error } = await supabase
    .from('testimonials')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as Testimonial[];
}

export async function submitSupplierTestimonial(params: {
  tenantId: string;
  authorUserId?: string | null;
  authorName: string;
  authorRole: string;
  businessName: string;
  city?: string;
  industry?: string;
  rating: number;
  headline?: string;
  quote: string;
}): Promise<{ ok: boolean; testimonial?: Testimonial; error?: string }> {
  if (!supabase) return { ok: false, error: 'Database connection not available.' };
  const { data, error } = await supabase
    .from('testimonials')
    .insert({
      tenant_id: params.tenantId,
      author_user_id: params.authorUserId ?? null,
      author_name: params.authorName.trim(),
      author_role: params.authorRole.trim() || 'Owner',
      business_name: params.businessName.trim(),
      city: params.city?.trim() || null,
      industry: params.industry?.trim() || null,
      rating: params.rating,
      headline: params.headline?.trim() || null,
      quote: params.quote.trim(),
      status: 'published',
    })
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Could not save testimonial.' };
  }
  return { ok: true, testimonial: data as Testimonial };
}

export async function deleteSupplierTestimonial(id: string, tenantId: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Database connection not available.' };
  const { error } = await supabase.from('testimonials').delete().eq('id', id).eq('tenant_id', tenantId);
  return error ? { ok: false, error: error.message } : { ok: true };
}
