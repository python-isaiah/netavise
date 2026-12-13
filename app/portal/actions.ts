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
  const tags = (formData.get('tags') as string)?.trim() || '';
  const source = (formData.get('source') as string) || 'Manual';
  const birthday = (formData.get('birthday') as string)?.trim() || null;
  const initialSpend = Number(formData.get('total_spent') || 0);

  if (!fullName) return { error: 'Customer name is required.' };

  try {
    const inserted = await sql`
      INSERT INTO customers (
        tenant_id, full_name, phone, email, status, total_spent, notes, tags, source, birthday, loyalty_points
      )
      VALUES (
        ${tenant.id},
        ${fullName},
        ${phone},
        ${email},
        ${status},
        ${isNaN(initialSpend) ? 0 : initialSpend},
        ${notes},
        ${tags},
        ${source},
        ${birthday},
        10
      )
      RETURNING id
    `;

    if (inserted[0]?.id) {
      await sql`
        INSERT INTO crm_activities (tenant_id, customer_id, activity_type, summary)
        VALUES (${tenant.id}, ${inserted[0].id}, 'NOTE', 'Customer profile created in Netavise CRM')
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

export async function updateCustomerAccount(customerId: string, formData: FormData) {
  const { sql, tenant } = await getAuthenticatedTenant();

  const fullName = (formData.get('full_name') as string)?.trim();
  const phone = (formData.get('phone') as string)?.trim() || null;
  const email = (formData.get('email') as string)?.trim() || null;
  const status = (formData.get('status') as string) || 'Active';
  const visitCount = Math.max(0, Number(formData.get('visit_count') || 0));
  const totalSpent = Math.max(0, Number(formData.get('total_spent') || 0));
  const loyaltyPoints = Math.max(0, Number(formData.get('loyalty_points') || 0));
  const tags = (formData.get('tags') as string)?.trim() || '';
  const birthday = (formData.get('birthday') as string)?.trim() || null;
  const source = (formData.get('source') as string) || 'Manual';
  const smsOptIn = formData.get('sms_opt_in') === 'on';
  const notes = (formData.get('notes') as string)?.trim() || null;

  if (!fullName) return { error: 'Full name cannot be empty.' };

  try {
    await sql`
      UPDATE customers
      SET
        full_name = ${fullName},
        phone = ${phone},
        email = ${email},
        status = ${status},
        visit_count = ${isNaN(visitCount) ? 0 : visitCount},
        total_spent = ${isNaN(totalSpent) ? 0 : totalSpent},
        loyalty_points = ${isNaN(loyaltyPoints) ? 0 : loyaltyPoints},
        tags = ${tags},
        birthday = ${birthday},
        source = ${source},
        sms_opt_in = ${smsOptIn},
        notes = ${notes}
      WHERE id = ${customerId} AND tenant_id = ${tenant.id}
    `;

    await sql`
      INSERT INTO crm_activities (tenant_id, customer_id, activity_type, summary)
      VALUES (${tenant.id}, ${customerId}, 'NOTE', 'Customer account details updated')
    `;

    revalidatePath('/portal');
    return { ok: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('unique')) {
      return { error: 'Another customer already uses this phone number.' };
    }
    return { error: 'Failed to update customer account.' };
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

export async function bulkUpdateCustomerStatus(customerIds: string[], newStatus: string) {
  const { sql, tenant } = await getAuthenticatedTenant();
  if (customerIds.length === 0) return;

  await Promise.all(
    customerIds.map((id) =>
      sql`
        UPDATE customers
        SET status = ${newStatus}
        WHERE id = ${id} AND tenant_id = ${tenant.id}
      `
    )
  );

  revalidatePath('/portal');
}

export async function bulkDeleteCustomers(customerIds: string[]) {
  const { sql, tenant } = await getAuthenticatedTenant();
  if (customerIds.length === 0) return;

  await Promise.all(
    customerIds.map((id) =>
      sql`DELETE FROM customers WHERE id = ${id} AND tenant_id = ${tenant.id}`
    )
  );

  revalidatePath('/portal');
}

export async function importCustomersBulk(
  rows: Array<{
    full_name: string;
    phone?: string;
    email?: string;
    status?: string;
    total_spent?: number;
    tags?: string;
  }>
) {
  const { sql, tenant } = await getAuthenticatedTenant();
  let imported = 0;

  for (const row of rows.slice(0, 250)) {
    const name = row.full_name?.trim();
    if (!name) continue;
    const phone = row.phone?.trim() || null;
    const email = row.email?.trim() || null;
    const status = row.status?.trim() || 'Active';
    const spend = Number(row.total_spent || 0);
    const tags = row.tags?.trim() || 'Imported';

    await sql`
      INSERT INTO customers (tenant_id, full_name, phone, email, status, total_spent, tags, source)
      VALUES (${tenant.id}, ${name}, ${phone}, ${email}, ${status}, ${isNaN(spend) ? 0 : spend}, ${tags}, 'CSV Import')
      ON CONFLICT (tenant_id, phone) DO NOTHING
    `;
    imported += 1;
  }

  revalidatePath('/portal');
  return { imported };
}

export async function logCustomerVisit(customerId: string, amountSpent: number) {
  const { sql, tenant } = await getAuthenticatedTenant();
  const safeAmount = isNaN(amountSpent) || amountSpent < 0 ? 0 : amountSpent;
  const vipThreshold = Number(tenant.vip_threshold || 5);
  const pointsEarned = Math.max(10, Math.round(safeAmount));

  const updated = await sql`
    UPDATE customers
    SET
      visit_count = visit_count + 1,
      total_spent = total_spent + ${safeAmount},
      loyalty_points = COALESCE(loyalty_points, 0) + ${pointsEarned},
      last_visit_at = NOW(),
      status = CASE WHEN visit_count + 1 >= ${vipThreshold} THEN 'VIP' ELSE status END
    WHERE id = ${customerId} AND tenant_id = ${tenant.id}
    RETURNING visit_count
  `;

  const visits = updated[0]?.visit_count ?? 1;
  const summary =
    safeAmount > 0
      ? `Logged visit #${visits} ($${safeAmount.toFixed(2)} • +${pointsEarned} pts)`
      : `Logged check-in visit #${visits} (+${pointsEarned} pts)`;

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
  await sql`DELETE FROM customers WHERE id = ${customerId} AND tenant_id = ${tenant.id}`;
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
      ? await sql`SELECT id FROM customers WHERE tenant_id = ${tenant.id} AND phone IS NOT NULL AND COALESCE(sms_opt_in, TRUE) = TRUE`
      : await sql`SELECT id FROM customers WHERE tenant_id = ${tenant.id} AND status = ${targetSegment} AND phone IS NOT NULL AND COALESCE(sms_opt_in, TRUE) = TRUE`;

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
  await sql`DELETE FROM menu_items WHERE id = ${itemId} AND tenant_id = ${tenant.id}`;
  revalidatePath('/portal');
}

/* ==================== DEALS / CATERING PIPELINE ==================== */

export async function createDeal(formData: FormData) {
  const { sql, tenant } = await getAuthenticatedTenant();

  const title = (formData.get('title') as string)?.trim();
  const contactName = (formData.get('contact_name') as string)?.trim() || null;
  const customerId = (formData.get('customer_id') as string)?.trim() || null;
  const value = Math.max(0, Number(formData.get('value') || 0));
  const stage = (formData.get('stage') as string) || 'New Lead';
  const expectedClose = (formData.get('expected_close') as string)?.trim() || null;
  const notes = (formData.get('notes') as string)?.trim() || null;

  if (!title) return;

  await sql`
    INSERT INTO crm_deals (tenant_id, customer_id, title, contact_name, value, stage, expected_close, notes)
    VALUES (${tenant.id}, ${customerId}, ${title}, ${contactName}, ${isNaN(value) ? 0 : value}, ${stage}, ${expectedClose}, ${notes})
  `;

  revalidatePath('/portal');
}

export async function moveDealStage(dealId: string, newStage: string) {
  const { sql, tenant } = await getAuthenticatedTenant();
  await sql`
    UPDATE crm_deals
    SET stage = ${newStage}
    WHERE id = ${dealId} AND tenant_id = ${tenant.id}
  `;
  revalidatePath('/portal');
}

export async function deleteDeal(dealId: string) {
  const { sql, tenant } = await getAuthenticatedTenant();
  await sql`DELETE FROM crm_deals WHERE id = ${dealId} AND tenant_id = ${tenant.id}`;
  revalidatePath('/portal');
}

/* ==================== FOLLOW-UP TASKS ==================== */

export async function createTask(formData: FormData) {
  const { sql, tenant } = await getAuthenticatedTenant();

  const title = (formData.get('title') as string)?.trim();
  const customerId = (formData.get('customer_id') as string)?.trim() || null;
  const priority = (formData.get('priority') as string) || 'Medium';
  const dueDate = (formData.get('due_date') as string)?.trim() || null;

  if (!title) return;

  await sql`
    INSERT INTO crm_tasks (tenant_id, customer_id, title, priority, due_date)
    VALUES (${tenant.id}, ${customerId}, ${title}, ${priority}, ${dueDate})
  `;

  revalidatePath('/portal');
}

export async function toggleTask(taskId: string, completed: boolean) {
  const { sql, tenant } = await getAuthenticatedTenant();
  await sql`
    UPDATE crm_tasks
    SET completed = ${completed}
    WHERE id = ${taskId} AND tenant_id = ${tenant.id}
  `;
  revalidatePath('/portal');
}

export async function deleteTask(taskId: string) {
  const { sql, tenant } = await getAuthenticatedTenant();
  await sql`DELETE FROM crm_tasks WHERE id = ${taskId} AND tenant_id = ${tenant.id}`;
  revalidatePath('/portal');
}

/* ==================== PERSISTENT WORKSPACE SETTINGS ==================== */

export async function saveWorkspaceSettings(formData: FormData) {
  const { sql, tenant } = await getAuthenticatedTenant();

  const googleReviewUrl = (formData.get('google_review_url') as string)?.trim() || '';
  const vipThreshold = Math.max(1, Number(formData.get('vip_threshold') || 5));
  const winbackDays = Math.max(1, Number(formData.get('winback_days') || 14));
  const autoWinback = formData.get('auto_winback') === 'on';
  const autoVip = formData.get('auto_vip') === 'on';
  const autoSurge = formData.get('auto_surge') === 'on';

  await sql`
    UPDATE tenants
    SET
      google_review_url = ${googleReviewUrl},
      vip_threshold = ${vipThreshold},
      winback_days = ${winbackDays},
      auto_winback = ${autoWinback},
      auto_vip = ${autoVip},
      auto_surge = ${autoSurge}
    WHERE id = ${tenant.id}
  `;

  revalidatePath('/portal');
}

/* ==================== WAVE 2: 2-WAY SMS INBOX ==================== */

export async function sendInboxMessage(customerId: string, body: string, direction: 'outbound' | 'inbound' = 'outbound') {
  const { sql, tenant } = await getAuthenticatedTenant();
  const cleanBody = body.trim();
  if (!cleanBody) return;

  // Ready for Twilio: if (direction === 'outbound' && process.env.TWILIO_ACCOUNT_SID) { ... }
  await sql`
    INSERT INTO crm_messages (tenant_id, customer_id, direction, body)
    VALUES (${tenant.id}, ${customerId}, ${direction}, ${cleanBody})
  `;

  await sql`
    INSERT INTO crm_activities (tenant_id, customer_id, activity_type, summary)
    VALUES (
      ${tenant.id},
      ${customerId},
      ${direction === 'outbound' ? 'SMS_SENT' : 'SMS_RECEIVED'},
      ${cleanBody}
    )
  `;

  revalidatePath('/portal');
}

/* ==================== WAVE 2: AI VOICE & MISSED-CALL LEDGER ==================== */

export async function logVoiceCall(formData: FormData) {
  const { sql, tenant } = await getAuthenticatedTenant();

  const callerName = (formData.get('caller_name') as string)?.trim() || 'Unknown Caller';
  const callerPhone = (formData.get('caller_phone') as string)?.trim();
  const callType = (formData.get('call_type') as string) || 'After-Hours AI';
  const status = (formData.get('status') as string) || 'Recovered';
  const estimatedValue = Math.max(0, Number(formData.get('estimated_value') || 0));
  const transcript = (formData.get('transcript') as string)?.trim() || '';

  if (!callerPhone) return;

  await sql`
    INSERT INTO crm_call_logs (tenant_id, caller_name, caller_phone, call_type, status, estimated_value, transcript)
    VALUES (${tenant.id}, ${callerName}, ${callerPhone}, ${callType}, ${status}, ${isNaN(estimatedValue) ? 0 : estimatedValue}, ${transcript})
  `;

  revalidatePath('/portal');
}

export async function updateCallStatus(callId: string, newStatus: string) {
  const { sql, tenant } = await getAuthenticatedTenant();
  await sql`
    UPDATE crm_call_logs
    SET status = ${newStatus}
    WHERE id = ${callId} AND tenant_id = ${tenant.id}
  `;
  revalidatePath('/portal');
}

export async function deleteCallLog(callId: string) {
  const { sql, tenant } = await getAuthenticatedTenant();
  await sql`DELETE FROM crm_call_logs WHERE id = ${callId} AND tenant_id = ${tenant.id}`;
  revalidatePath('/portal');
}

/* ==================== WAVE 2: COMPETITOR RADAR ==================== */

export async function addCompetitorIntel(formData: FormData) {
  const { sql, tenant } = await getAuthenticatedTenant();

  const competitorName = (formData.get('competitor_name') as string)?.trim();
  const threatLevel = (formData.get('threat_level') as string) || 'Medium';
  const latestMove = (formData.get('latest_move') as string)?.trim();

  if (!competitorName || !latestMove) return;

  const aiCounter =
    threatLevel === 'High'
      ? `Counter-Play: Do not slash base prices. Fire a VIP-only bonus perk SMS to protect high-margin regulars against ${competitorName}.`
      : threatLevel === 'Medium'
      ? `Counter-Play: Highlight superior quality and faster direct ordering in your next off-peak surge text.`
      : `Opportunity: Monitor ${competitorName} and capture spillover foot traffic during their slow or closed hours.`;

  await sql`
    INSERT INTO crm_competitors (tenant_id, competitor_name, threat_level, latest_move, ai_counter)
    VALUES (${tenant.id}, ${competitorName}, ${threatLevel}, ${latestMove}, ${aiCounter})
  `;

  revalidatePath('/portal');
}

export async function deleteCompetitorIntel(compId: string) {
  const { sql, tenant } = await getAuthenticatedTenant();
  await sql`DELETE FROM crm_competitors WHERE id = ${compId} AND tenant_id = ${tenant.id}`;
  revalidatePath('/portal');
}