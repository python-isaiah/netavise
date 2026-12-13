import { neon } from '@neondatabase/serverless';

export interface IngestCustomerInput {
  tenantId: string;
  fullName: string;
  phone?: string | null;
  email?: string | null;
  orderAmount?: number;
  incrementVisit?: boolean;
  source?: string;
  tags?: string;
  note?: string;
  activityType?: 'ORDER' | 'SMS_SENT' | 'SMS_RECEIVED' | 'REVIEW_INTERCEPTED' | 'NOTE';
  vipThreshold?: number;
}

export function normalizePhone(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/[^\d+]/g, '');
  return digits.length >= 7 ? digits : trimmed;
}

export async function ingestCustomerEvent(input: IngestCustomerInput) {
  const sql = neon(process.env.DATABASE_URL!);

  const cleanName = input.fullName.trim() || 'Walk-In Guest';
  const cleanPhone = normalizePhone(input.phone);
  const cleanEmail = input.email?.trim().toLowerCase() || null;
  const amount = Number.isFinite(input.orderAmount) && (input.orderAmount ?? 0) > 0
    ? Number(input.orderAmount)
    : 0;
  const shouldIncrementVisit = input.incrementVisit ?? (amount > 0);
  const visitDelta = shouldIncrementVisit ? 1 : 0;
  const pointsEarned = shouldIncrementVisit ? Math.max(10, Math.round(amount)) : 0;
  const vipThreshold = Math.max(1, Number(input.vipThreshold || 5));
  const source = input.source?.trim() || 'Webhook';
  const tagsToAdd = input.tags?.trim() || '';

  let existingRows: Array<Record<string, unknown>> = [];

  if (cleanPhone) {
    existingRows = await sql`
      SELECT * FROM customers
      WHERE tenant_id = ${input.tenantId} AND phone = ${cleanPhone}
      LIMIT 1
    `;
  }

  if (existingRows.length === 0 && cleanEmail) {
    existingRows = await sql`
      SELECT * FROM customers
      WHERE tenant_id = ${input.tenantId} AND LOWER(email) = ${cleanEmail}
      LIMIT 1
    `;
  }

  let customerId: string;

  if (existingRows.length > 0) {
    const existing = existingRows[0];
    customerId = String(existing.id);

    const nextVisits = Number(existing.visit_count || 0) + visitDelta;
    const nextSpend = Number(existing.total_spent || 0) + amount;
    const nextPoints = Number(existing.loyalty_points || 0) + pointsEarned;

    const currentStatus = String(existing.status || 'Active');
    const nextStatus =
      nextVisits >= vipThreshold && currentStatus !== 'At-Risk' && currentStatus !== 'Needs Follow-Up'
        ? 'VIP'
        : currentStatus;

    const existingTags = String(existing.tags || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (tagsToAdd) {
      for (const t of tagsToAdd.split(',').map((x) => x.trim()).filter(Boolean)) {
        if (!existingTags.some((et) => et.toLowerCase() === t.toLowerCase())) {
          existingTags.push(t);
        }
      }
    }

    await sql`
      UPDATE customers
      SET
        full_name = CASE
          WHEN full_name = 'Walk-In Guest' AND ${cleanName} != 'Walk-In Guest' THEN ${cleanName}
          ELSE full_name
        END,
        email = COALESCE(email, ${cleanEmail}),
        visit_count = ${nextVisits},
        total_spent = ${nextSpend},
        loyalty_points = ${nextPoints},
        status = ${nextStatus},
        tags = ${existingTags.join(', ')},
        last_visit_at = CASE WHEN ${shouldIncrementVisit} THEN NOW() ELSE last_visit_at END
      WHERE id = ${customerId} AND tenant_id = ${input.tenantId}
    `;
  } else {
    const initialStatus = visitDelta >= vipThreshold ? 'VIP' : 'Active';
    const inserted = await sql`
      INSERT INTO customers (
        tenant_id,
        full_name,
        phone,
        email,
        status,
        visit_count,
        total_spent,
        loyalty_points,
        tags,
        source,
        sms_opt_in
      )
      VALUES (
        ${input.tenantId},
        ${cleanName},
        ${cleanPhone},
        ${cleanEmail},
        ${initialStatus},
        ${Math.max(1, visitDelta)},
        ${amount},
        ${Math.max(10, pointsEarned)},
        ${tagsToAdd},
        ${source},
        TRUE
      )
      RETURNING id
    `;
    customerId = String(inserted[0].id);
  }

  const defaultSummary =
    amount > 0
      ? `${source}: Order of $${amount.toFixed(2)} (+${pointsEarned} pts)`
      : `${source}: Customer captured into CRM`;

  await sql`
    INSERT INTO crm_activities (tenant_id, customer_id, activity_type, summary)
    VALUES (
      ${input.tenantId},
      ${customerId},
      ${input.activityType || (amount > 0 ? 'ORDER' : 'NOTE')},
      ${input.note?.trim() || defaultSummary}
    )
  `;

  return { customerId, pointsEarned, amount };
}