import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { ingestCustomerEvent } from '@/lib/crm-ingest';

export async function POST(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const { workspaceId } = await context.params;
    const sql = neon(process.env.DATABASE_URL!);

    const tenantRows = await sql`
      SELECT id, workspace_id, business_name, vip_threshold
      FROM tenants
      WHERE workspace_id = ${workspaceId}
      LIMIT 1
    `;

    const tenant = tenantRows[0];
    if (!tenant) {
      return NextResponse.json({ error: 'Workspace not found.' }, { status: 404 });
    }

    const body = await request.json();
    const fullName = String(body.full_name || body.name || '').trim();
    const phone = body.phone ? String(body.phone).trim() : null;
    const email = body.email ? String(body.email).trim() : null;
    const source = String(body.source || 'Counter QR').trim();
    const tags = String(body.tags || source).trim();

    if (!fullName && !phone && !email) {
      return NextResponse.json(
        { error: 'Provide at least a name, phone number, or email.' },
        { status: 400 }
      );
    }

    const result = await ingestCustomerEvent({
      tenantId: String(tenant.id),
      fullName: fullName || 'QR Opt-In Guest',
      phone,
      email,
      orderAmount: 0,
      incrementVisit: false,
      source,
      tags,
      note: `Opted in via ${source}`,
      activityType: 'NOTE',
      vipThreshold: Number(tenant.vip_threshold || 5),
    });

    return NextResponse.json({
      ok: true,
      businessName: tenant.business_name,
      customerId: result.customerId,
    });
  } catch (err) {
    console.error('Capture route error:', err);
    return NextResponse.json(
      { error: 'Failed to capture customer lead.' },
      { status: 500 }
    );
  }
}