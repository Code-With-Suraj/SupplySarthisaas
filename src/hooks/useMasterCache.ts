import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type {
  Category,
  CustomerPrice,
  CustomerSite,
  Product,
  SitePrice,
  SupplierCustomer,
} from '@/types/database';

/**
 * Cache key factories for Item Master, Customer Master, and Rate Master.
 * Keeping these centralized ensures consistent invalidation across mutations.
 */
export const masterCacheKeys = {
  items: (tenantId: string) => ['master', 'items', tenantId] as const,
  customers: (tenantId: string) => ['master', 'customers', tenantId] as const,
  rates: (tenantId: string) => ['master', 'rates', tenantId] as const,
};

const TEN_MIN_MS = 10 * 60 * 1000;
const FIVE_MIN_MS = 5 * 60 * 1000;
const THIRTY_MIN_MS = 30 * 60 * 1000;

/**
 * Cached Item Master (Products + Categories) — 10 min staleTime, 30 min gcTime.
 */
export function useCachedItemMaster(tenantId: string, enabled = true) {
  return useQuery({
    queryKey: masterCacheKeys.items(tenantId),
    enabled: Boolean(supabase && tenantId && enabled),
    staleTime: TEN_MIN_MS,
    gcTime: THIRTY_MIN_MS,
    queryFn: async () => {
      if (!supabase) return { products: [] as Product[], categories: [] as Category[] };
      const [prodsRes, catsRes] = await Promise.all([
        supabase
          .from('products')
          .select('*')
          .eq('tenant_id', tenantId)
          .order('name', { ascending: true }),
        supabase
          .from('categories')
          .select('*')
          .eq('tenant_id', tenantId)
          .order('sort_order', { ascending: true }),
      ]);
      const catMap = new Map<string, string>();
      const categories = (catsRes.data ?? []) as Category[];
      categories.forEach((c) => catMap.set(c.id, c.name));
      const products = ((prodsRes.data ?? []) as Product[]).map((p) => ({
        ...p,
        category_name: catMap.get(p.category_id) ?? p.category_name,
      }));
      return { products, categories };
    },
  });
}

/**
 * Cached Customer Master (Customers + Delivery Sites) — 10 min staleTime, 30 min gcTime.
 */
export function useCachedCustomerMaster(tenantId: string, enabled = true) {
  return useQuery({
    queryKey: masterCacheKeys.customers(tenantId),
    enabled: Boolean(supabase && tenantId && enabled),
    staleTime: TEN_MIN_MS,
    gcTime: THIRTY_MIN_MS,
    queryFn: async () => {
      if (!supabase) return { customers: [] as SupplierCustomer[], sites: [] as CustomerSite[] };
      const [custsRes, sitesRes] = await Promise.all([
        supabase
          .from('supplier_customers')
          .select('*')
          .eq('tenant_id', tenantId)
          .order('business_name', { ascending: true }),
        supabase
          .from('customer_sites')
          .select('*')
          .eq('tenant_id', tenantId),
      ]);
      return {
        customers: (custsRes.data ?? []) as SupplierCustomer[],
        sites: (sitesRes.data ?? []) as CustomerSite[],
      };
    },
  });
}

/**
 * Cached Rate Master (Customer Prices + Site Prices) — 5 min staleTime, 30 min gcTime.
 */
export function useCachedRateMaster(tenantId: string, enabled = true) {
  return useQuery({
    queryKey: masterCacheKeys.rates(tenantId),
    enabled: Boolean(supabase && tenantId && enabled),
    staleTime: FIVE_MIN_MS,
    gcTime: THIRTY_MIN_MS,
    queryFn: async () => {
      if (!supabase) return { customerPrices: [] as CustomerPrice[], sitePrices: [] as SitePrice[] };
      const [cpRes, spRes] = await Promise.all([
        supabase
          .from('customer_prices')
          .select('*')
          .eq('tenant_id', tenantId),
        supabase
          .from('site_prices')
          .select('*')
          .eq('tenant_id', tenantId),
      ]);
      return {
        customerPrices: (cpRes.data ?? []) as CustomerPrice[],
        sitePrices: (spRes.data ?? []) as SitePrice[],
      };
    },
  });
}

/**
 * Hook returning targeted cache invalidators after master data mutations.
 */
export function useInvalidateMasterCache() {
  const queryClient = useQueryClient();
  return {
    invalidateItems: (tenantId: string) =>
      queryClient.invalidateQueries({ queryKey: masterCacheKeys.items(tenantId) }),
    invalidateCustomers: (tenantId: string) =>
      queryClient.invalidateQueries({ queryKey: masterCacheKeys.customers(tenantId) }),
    invalidateRates: (tenantId: string) =>
      queryClient.invalidateQueries({ queryKey: masterCacheKeys.rates(tenantId) }),
    invalidateAll: (tenantId: string) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: masterCacheKeys.items(tenantId) }),
        queryClient.invalidateQueries({ queryKey: masterCacheKeys.customers(tenantId) }),
        queryClient.invalidateQueries({ queryKey: masterCacheKeys.rates(tenantId) }),
      ]),
  };
}

