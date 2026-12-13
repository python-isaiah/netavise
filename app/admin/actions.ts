'use server';

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { neon } from '@neondatabase/serverless';
import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';

async function requireAgencyOwner() {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');

  const expectedOwnerEmail = process.env.EMAIL_USER?.trim().toLowerCase();
  if (expectedOwnerEmail && session.email.toLowerCase() !== expectedOwnerEmail) {
    throw new Error('Forbidden: Agency owner access required.');
  }

  const sql = neon(process.env.DATABASE_URL!);
  return { sql, session };
}

export async function provisionClientTenant(formData: FormData) {
  const { sql } = await requireAgencyOwner();

  const businessName = (formData.get('business_name') as string)?.trim();
  const ownerEmail = (formData.get('owner_email') as string)?.trim().toLowerCase();
  const rawWorkspaceId = (formData.get('workspace_id') as string)?.trim().toLowerCase();
  const rawPassword = (formData.get('password') as string)?.trim() || 'Netavise123!';
  const posProvider = (formData.get('pos_provider') as string)?.trim() || 'None';
  const posMerchantId = (formData.get('pos_merchant_id') as string)?.trim() || '';

  if (!businessName || !ownerEmail) {
    return { error: 'Business name and owner email are required.' };
  }

  const slugBase =
    rawWorkspaceId ||
    businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24) ||
    'client';

  const workspaceId = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;
  const webhookSecret = `nv_live_${crypto.randomBytes(12).toString('hex')}`;
  const passwordHash = await bcrypt.hash(rawPassword, 10);

  try {
    await sql`
      INSERT INTO tenants (
        workspace_id,
        business_name,
        owner_email,
        password_hash,
        webhook_secret,
        pos_provider,
        pos_merchant_id
      )
      VALUES (
        ${workspaceId},
        ${businessName},
        ${ownerEmail},
        ${passwordHash},
        ${webhookSecret},
        ${posProvider},
        ${posMerchantId}
      )
    `;

    revalidatePath('/admin');
    return {
      ok: true,
      credentials: {
        businessName,
        workspaceId,
        ownerEmail,
        tempPassword: rawPassword,
        webhookSecret,
      },
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('unique')) {
      return { error: 'A tenant with that email or workspace ID already exists.' };
    }
    return { error: 'Could not provision client workspace.' };
  }
}

export async function rotateTenantSecret(tenantId: string) {
  const { sql } = await requireAgencyOwner();
  const nextSecret = `nv_live_${crypto.randomBytes(12).toString('hex')}`;

  await sql`
    UPDATE tenants
    SET webhook_secret = ${nextSecret}
    WHERE id = ${tenantId}
  `;

  revalidatePath('/admin');
}

export async function createAgencyLead(formData: FormData) {
  const { sql } = await requireAgencyOwner();

  const businessName = (formData.get('business_name') as string)?.trim();
  const contactName = (formData.get('contact_name') as string)?.trim() || null;
  const email = (formData.get('email') as string)?.trim() || null;
  const phone = (formData.get('phone') as string)?.trim() || null;
  const niche = (formData.get('niche') as string)?.trim() || 'Local Business';
  const stage = (formData.get('stage') as string)?.trim() || 'New Outreach';
  const estimatedRetainer = Math.max(0, Number(formData.get('estimated_retainer') || 1200));
  const notes = (formData.get('notes') as string)?.trim() || null;

  if (!businessName) return;

  await sql`
    INSERT INTO agency_leads (
      business_name, contact_name, email, phone, niche, stage, estimated_retainer, notes
    )
    VALUES (
      ${businessName},
      ${contactName},
      ${email},
      ${phone},
      ${niche},
      ${stage},
      ${Number.isNaN(estimatedRetainer) ? 1200 : estimatedRetainer},
      ${notes}
    )
  `;

  revalidatePath('/admin');
}

export async function updateAgencyLeadStage(leadId: string, newStage: string) {
  const { sql } = await requireAgencyOwner();
  await sql`
    UPDATE agency_leads
    SET stage = ${newStage}
    WHERE id = ${leadId}
  `;
  revalidatePath('/admin');
}

export async function deleteAgencyLead(leadId: string) {
  const { sql } = await requireAgencyOwner();
  await sql`DELETE FROM agency_leads WHERE id = ${leadId}`;
  revalidatePath('/admin');
}