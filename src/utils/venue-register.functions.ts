import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { subscriptionRevenue, type PaidTransaction } from '@/lib/venue-register';

export const getVenueRevenues = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
 const { data: allowed, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
 if (roleError || !allowed) throw new Error('Forbidden');
 const { data: subs, error } = await context.supabase.from('account_subscriptions').select('user_id,environment,paddle_customer_id,paddle_subscription_id,stripe_subscription_id').eq('environment', 'live');
 if (error) throw new Error(error.message);
 const users = [...new Set((subs ?? []).map(s => s.user_id))];
 const { gatewayFetch } = await import('@/lib/paddle.server');
 const totals: Record<string, number | null> = {};
 for (const user of users) {
  const owned = (subs ?? []).filter(s => s.user_id === user);
  if (owned.some(s => s.stripe_subscription_id)) { totals[user] = null; continue; }
  const customers = [...new Set(owned.map(s => s.paddle_customer_id).filter((s): s is string => !!s))];
  if (!customers.length) { totals[user] = owned.some(s => s.paddle_subscription_id) ? null : 0; continue; }
  const ids = new Set(owned.map(s => s.paddle_subscription_id).filter((s): s is string => !!s));
  try {
   const transactions: PaidTransaction[] = [];
   for (const customer of customers) {
    let path: string | null = `/transactions?customer_id=${encodeURIComponent(customer)}&status=completed&per_page=200`;
    const visited = new Set<string>();
    while (path) {
     if (visited.has(path)) throw new Error('Invalid payment pagination');
     visited.add(path);
     const response = await gatewayFetch('live', path);
     if (!response.ok) throw new Error('Payment history unavailable');
     const page = await response.json() as { data: PaidTransaction[]; meta?: { pagination?: { has_more?: boolean; next?: string } } };
     if (!Array.isArray(page.data)) throw new Error('Invalid payment history');
     transactions.push(...page.data);
     const pagination = page.meta?.pagination;
     if (pagination?.has_more && !pagination.next) throw new Error('Incomplete payment history');
     if (pagination?.has_more && pagination.next) {
      const next = new URL(pagination.next, 'https://api.paddle.com');
      if (next.pathname !== '/transactions') throw new Error('Invalid pagination path');
      path = next.pathname + next.search;
     } else path = null;
    }
   }
   totals[user] = subscriptionRevenue(transactions, ids);
  } catch { totals[user] = null; }
 }
 return totals;
});
