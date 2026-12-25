'use server';

import prisma from '@/lib/db';
import { createClient } from '@/lib/supabase/server';

export async function sendReviewRequest(businessId: string) {
  if (!businessId.trim()) throw new Error('Negocio no válido');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const userId = user?.id ?? '';
  if (!userId) throw new Error('No autenticado');

  const business = await prisma.business.findFirst({
    where: { id: businessId, userId },
  });
  if (!business) throw new Error('Negocio no encontrado');

  return { ok: true, googleLink: business.googleLink };
}
