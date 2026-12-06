import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import prisma from '@/lib/db';
import { getPlan } from '@/lib/subscription';
import CheckoutSuccessBanner from '@/components/checkout-success-banner';
import DashboardOverview from '@/components/dashboard-overview';

const planLabels = { basico: 'Básico', avanzado: 'Avanzado', pro: 'Pro' };

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();
  if (!authUser) redirect('/sign-in');

  const userId = authUser.id;
  const [user, planData, businesses] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true } }),
    getPlan(userId),
    prisma.business.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: 4,
      select: { id: true, name: true },
    }),
  ]);

  const name = user?.name || authUser.user_metadata?.full_name || authUser.user_metadata?.name || '';
  const trialDays = planData.trialDaysLeft;
  const planLabel = trialDays > 0 && planData.originalPlan === 'basico'
    ? `Prueba Pro · ${trialDays} ${trialDays === 1 ? 'día' : 'días'}`
    : `Plan ${planLabels[planData.plan]}`;

  return (
    <div className="space-y-5">
      <Suspense fallback={null}>
        <CheckoutSuccessBanner currentPlan={planData.plan} />
      </Suspense>
      <DashboardOverview businesses={businesses} name={name} planLabel={planLabel} />
    </div>
  );
}
