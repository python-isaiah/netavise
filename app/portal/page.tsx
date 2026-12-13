import { neon } from '@neondatabase/serverless';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import PortalWorkspace from './components/PortalWorkspace';

export default async function ClientPortal() {
  const session = await getSession();
  if (!session) redirect('/login');

  const sql = neon(process.env.DATABASE_URL!);
  const tenantData = await sql`SELECT * FROM tenants WHERE id = ${session.tenantId} LIMIT 1`;

  if (tenantData.length === 0) redirect('/login');
  const client = tenantData[0];

  const [customersRaw, activitiesRaw, reviewsRaw, menuItemsRaw, campaignsRaw] =
    await Promise.all([
      sql`SELECT * FROM customers WHERE tenant_id = ${client.id} ORDER BY created_at DESC`,
      sql`
        SELECT a.id, a.customer_id, a.activity_type, a.summary, a.created_at, c.full_name AS customer_name
        FROM crm_activities a
        JOIN customers c ON c.id = a.customer_id
        WHERE a.tenant_id = ${client.id}
        ORDER BY a.created_at DESC
        LIMIT 50
      `,
      sql`SELECT * FROM reviews WHERE tenant_id = ${client.id} ORDER BY id DESC LIMIT 25`,
      sql`SELECT * FROM menu_items WHERE tenant_id = ${client.id} ORDER BY item_name ASC`,
      sql`SELECT * FROM sms_campaigns WHERE tenant_id = ${client.id} ORDER BY created_at DESC LIMIT 20`,
    ]);

  const customers = customersRaw.map((c) => ({
    id: String(c.id),
    full_name: String(c.full_name),
    phone: c.phone ? String(c.phone) : null,
    email: c.email ? String(c.email) : null,
    status: String(c.status || 'Active'),
    visit_count: Number(c.visit_count || 1),
    total_spent: Number(c.total_spent || 0),
    last_visit_at: c.last_visit_at ? new Date(c.last_visit_at).toISOString() : new Date().toISOString(),
    notes: c.notes ? String(c.notes) : null,
  }));

  const activities = activitiesRaw.map((a) => ({
    id: String(a.id),
    customer_id: String(a.customer_id),
    customer_name: String(a.customer_name),
    activity_type: String(a.activity_type),
    summary: String(a.summary),
    created_at: a.created_at ? new Date(a.created_at).toISOString() : new Date().toISOString(),
  }));

  const reviews = reviewsRaw.map((r) => ({
    id: String(r.id),
    rating: Number(r.rating),
    feedback: String(r.feedback || ''),
    resolved: Boolean(r.resolved),
    created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
  }));

  const menuItems = menuItemsRaw.map((m) => ({
    id: String(m.id),
    item_name: String(m.item_name),
    price: Number(m.price || 0),
  }));

  const campaigns = campaignsRaw.map((c) => ({
    id: String(c.id),
    campaign_name: String(c.campaign_name),
    target_segment: String(c.target_segment),
    message_body: String(c.message_body),
    recipient_count: Number(c.recipient_count || 0),
    status: String(c.status || 'Sent'),
    created_at: c.created_at ? new Date(c.created_at).toISOString() : new Date().toISOString(),
  }));

  return (
    <PortalWorkspace
      businessName={String(client.business_name)}
      workspaceId={String(client.workspace_id)}
      ownerEmail={String(client.owner_email)}
      customers={customers}
      activities={activities}
      reviews={reviews}
      menuItems={menuItems}
      campaigns={campaigns}
    />
  );
}