import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { ingestCustomerEvent } from '@/lib/crm-ingest';

export async function POST(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const { workspaceId } = await context.params;
    const url = new URL(request.url);
    const providedSecret =
      request.headers.get('x-webhook-secret') ||
      request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
      url.searchParams.get('secret') ||
      '';

    const sql = neon(process.env.DATABASE_URL!);
    const tenantRows = await sql`
      SELECT id, workspace_id, business_name, webhook_secret, vip_threshold
      FROM tenants
      WHERE workspace_id = ${workspaceId}
      LIMIT 1
    `;

    const tenant = tenantRows[0];
    if (!tenant) {
      return NextResponse.json({ error: 'Workspace not found.' }, { status: 404 });
    }

    if (!tenant.webhook_secret || providedSecret !== String(tenant.webhook_secret)) {
      return NextResponse.json({ error: 'Invalid webhook secret.' }, { status: 401 });
    }

    const payload = await request.json();

    // Flexible field mapping so Clover, Square, or custom order payloads all work
    const customerName =
      payload.customer_name ||
      payload.customerName ||
      payload.customer?.name ||
      payload.name ||
      'Walk-In Guest';

    const customerPhone =
      payload.customer_phone ||
      payload.customerPhone ||
      payload.customer?.phone ||
      payload.phone ||
      null;

    const customerEmail =
      payload.customer_email ||
      payload.customerEmail ||
      payload.customer?.email ||
      payload.email ||
      null;

    // Clover often sends amounts in cents (e.g., 1850 = $18.50) when rawCents is passed,
    // while standard JSON sends dollars (e.g., 18.50)
    const rawAmount =
      payload.total_amount ??
      payload.totalAmount ??
      payload.amount ??
      (typeof payload.total_cents === 'number' ? payload.total_cents / 100 : 0);

    const orderAmount = Number(rawAmount || 0);
    const provider = String(payload.provider || payload.source || 'POS Order');
    const orderId = payload.order_id || payload.orderId || payload.id || '';

    const result = await ingestCustomerEvent({
      tenantId: String(tenant.id),
      fullName: String(customerName),
      phone: customerPhone ? String(customerPhone) : null,
      email: customerEmail ? String(customerEmail) : null,
      orderAmount: Number.isNaN(orderAmount) ? 0 : orderAmount,
      incrementVisit: true,
      source: provider,
      tags: provider,
      note: orderId
        ? `${provider} Order #${orderId} — $${(Number.isNaN(orderAmount) ? 0 : orderAmount).toFixed(2)}`
        : `${provider} Order — $${(Number.isNaN(orderAmount) ? 0 : orderAmount).toFixed(2)}`,
      activityType: 'ORDER',
      vipThreshold: Number(tenant.vip_threshold || 5),
    });

    return NextResponse.json({
      ok: true,
      workspace: tenant.workspace_id,
      customerId: result.customerId,
      recordedAmount: result.amount,
      pointsAwarded: result.pointsEarned,
    });
  } catch (err) {
    console.error('POS webhook error:', err);
    return NextResponse.json(
      { error: 'Failed to process POS webhook payload.' },
      { status: 500 }
    );
  }
}