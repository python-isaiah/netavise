'use server';

import { neon } from '@neondatabase/serverless';
import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';

async function getAuthenticatedTenant() {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');

  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`SELECT * FROM tenants WHERE id = ${session.tenantId} LIMIT 1`;

  if (rows.length === 0) throw new Error('Tenant not found');
  return { sql, tenant: rows[0] };
}

export async function addCustomer(formData: FormData) {
  const { sql, tenant } = await getAuthenticatedTenant();

  const fullName = (formData.get('full_name') as string)?.trim();
  const phone = (formData.get('phone') as string)?.trim() || null;
  const email = (formData.get('email') as string)?.trim() || null;
  const status = (formData.get('status') as string) || 'Active';
  const notes = (formData.get('notes') as string)?.trim() || null;
  const initialSpend = Number(formData.get('total_spent') || 0);

  if (!fullName) return { error: 'Customer name is required.' };

  try {
    const inserted = await sql`
      INSERT INTO customers (tenant_id, full_name, phone, email, status, total_spent, notes)
      VALUES (${tenant.id}, ${fullName}, ${phone}, ${email}, ${status}, ${isNaN(initialSpend) ? 0 : initialSpend}, ${notes})
      RETURNING id
    `;

    if (inserted[0]?.id) {
      await sql`
        INSERT INTO crm_activities (tenant_id, customer_id, activity_type, summary)
        VALUES (${tenant.id}, ${inserted[0].id}, 'NOTE', 'Profile created in Netavise CRM')
      `;
    }

    revalidatePath('/portal');
    return { ok: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('unique')) {
      return { error: 'A customer with this phone number already exists.' };
    }
    return { error: 'Could not save customer.' };
  }
}

export async function updateCustomerStatus(customerId: string, newStatus: string) {
  const { sql, tenant } = await getAuthenticatedTenant();

  await sql`
    UPDATE customers
    SET status = ${newStatus}
    WHERE id = ${customerId} AND tenant_id = ${tenant.id}
  `;

  await sql`
    INSERT INTO crm_activities (tenant_id, customer_id, activity_type, summary)
    VALUES (${tenant.id}, ${customerId}, 'NOTE', ${`Segment changed to ${newStatus}`})
  `;

  revalidatePath('/portal');
}

export async function logCustomerVisit(customerId: string, amountSpent: number) {
  const { sql, tenant } = await getAuthenticatedTenant();
  const safeAmount = isNaN(amountSpent) || amountSpent < 0 ? 0 : amountSpent;

  const updated = await sql`
    UPDATE customers
    SET
      visit_count = visit_count + 1,
      total_spent = total_spent + ${safeAmount},
      last_visit_at = NOW(),
      status = CASE WHEN visit_count + 1 >= 5 THEN 'VIP' ELSE status END
    WHERE id = ${customerId} AND tenant_id = ${tenant.id}
    RETURNING visit_count, status
  `;

  const visits = updated[0]?.visit_count ?? 1;
  const summary =
    safeAmount > 0
      ? `Logged visit #${visits} ($${safeAmount.toFixed(2)} order)`
      : `Logged check-in visit #${visits}`;

  await sql`
    INSERT INTO crm_activities (tenant_id, customer_id, activity_type, summary)
    VALUES (${tenant.id}, ${customerId}, 'ORDER', ${summary})
  `;

  revalidatePath('/portal');
}

export async function addCustomerNote(customerId: string, note: string) {
  const { sql, tenant } = await getAuthenticatedTenant();
  const cleanNote = note.trim();
  if (!cleanNote) return;

  await sql`
    UPDATE customers
    SET notes = ${cleanNote}
    WHERE id = ${customerId} AND tenant_id = ${tenant.id}
  `;

  await sql`
    INSERT INTO crm_activities (tenant_id, customer_id, activity_type, summary)
    VALUES (${tenant.id}, ${customerId}, 'NOTE', ${cleanNote})
  `;

  revalidatePath('/portal');
}

export async function deleteCustomer(customerId: string) {
  const { sql, tenant } = await getAuthenticatedTenant();

  await sql`
    DELETE FROM customers
    WHERE id = ${customerId} AND tenant_id = ${tenant.id}
  `;

  revalidatePath('/portal');
}

export async function logQuickWinBackSms(customerId: string, message: string) {
  const { sql, tenant } = await getAuthenticatedTenant();

  await sql`
    INSERT INTO crm_activities (tenant_id, customer_id, activity_type, summary)
    VALUES (${tenant.id}, ${customerId}, 'SMS_SENT', ${message})
  `;

  revalidatePath('/portal');
}

export async function launchSmsCampaign(formData: FormData) {
  const { sql, tenant } = await getAuthenticatedTenant();

  const campaignName = (formData.get('campaign_name') as string)?.trim();
  const targetSegment = (formData.get('target_segment') as string) || 'All';
  const messageBody = (formData.get('message_body') as string)?.trim();

  if (!campaignName || !messageBody) return;

  const recipients =
    targetSegment === 'All'
      ? await sql`SELECT id FROM customers WHERE tenant_id = ${tenant.id} AND phone IS NOT NULL`
      : await sql`SELECT id FROM customers WHERE tenant_id = ${tenant.id} AND status = ${targetSegment} AND phone IS NOT NULL`;

  await sql`
    INSERT INTO sms_campaigns (tenant_id, campaign_name, target_segment, message_body, recipient_count, status)
    VALUES (${tenant.id}, ${campaignName}, ${targetSegment}, ${messageBody}, ${recipients.length}, 'Sent')
  `;

  revalidatePath('/portal');
}

export async function toggleReviewResolved(reviewId: string, resolved: boolean) {
  const { sql, tenant } = await getAuthenticatedTenant();

  await sql`
    UPDATE reviews
    SET resolved = ${resolved}
    WHERE id = ${reviewId} AND tenant_id = ${tenant.id}
  `;

  revalidatePath('/portal');
}

export async function addMenuItem(formData: FormData) {
  const { sql, tenant } = await getAuthenticatedTenant();

  const itemName = (formData.get('item_name') as string)?.trim();
  const price = Number(formData.get('price') || 0);

  if (!itemName || isNaN(price) || price <= 0) return;

  await sql`
    INSERT INTO menu_items (tenant_id, item_name, price)
    VALUES (${tenant.id}, ${itemName}, ${price.toFixed(2)})
  `;

  revalidatePath('/portal');
}

export async function deleteMenuItem(itemId: string) {
  const { sql, tenant } = await getAuthenticatedTenant();

  await sql`
    DELETE FROM menu_items
    WHERE id = ${itemId} AND tenant_id = ${tenant.id}
  `;

  revalidatePath('/portal');
}