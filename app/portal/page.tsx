import { neon } from '@neondatabase/serverless';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { PortalThemeProvider } from './components/PortalThemeProvider';
import PortalWorkspace from './components/PortalWorkspace';

export default async function ClientPortal() {
  const session = await getSession();
  if (!session) redirect('/login');

  const sql = neon(process.env.DATABASE_URL!);
  const tenantData = await sql`SELECT * FROM tenants WHERE id = ${session.tenantId} LIMIT 1`;

  if (tenantData.length === 0) redirect('/login');
  const client = tenantData[0];

  const [
    customersRaw,
    activitiesRaw,
    reviewsRaw,
    menuItemsRaw,
    campaignsRaw,
    dealsRaw,
    tasksRaw,
    messagesRaw,
    callsRaw,
    competitorsRaw,
  ] = await Promise.all([
    sql`SELECT * FROM customers WHERE tenant_id = ${client.id} ORDER BY created_at DESC`,
    sql`
      SELECT a.id, a.customer_id, a.activity_type, a.summary, a.created_at, c.full_name AS customer_name
      FROM crm_activities a
      JOIN customers c ON c.id = a.customer_id
      WHERE a.tenant_id = ${client.id}
      ORDER BY a.created_at DESC
      LIMIT 60
    `,
    sql`SELECT * FROM reviews WHERE tenant_id = ${client.id} ORDER BY id DESC LIMIT 25`,
    sql`SELECT * FROM menu_items WHERE tenant_id = ${client.id} ORDER BY item_name ASC`,
    sql`SELECT * FROM sms_campaigns WHERE tenant_id = ${client.id} ORDER BY created_at DESC LIMIT 20`,
    sql`SELECT * FROM crm_deals WHERE tenant_id = ${client.id} ORDER BY created_at DESC`,
    sql`
      SELECT t.*, c.full_name AS customer_name
      FROM crm_tasks t
      LEFT JOIN customers c ON c.id = t.customer_id
      WHERE t.tenant_id = ${client.id}
      ORDER BY t.completed ASC, t.created_at DESC
    `,
    sql`SELECT * FROM crm_messages WHERE tenant_id = ${client.id} ORDER BY created_at ASC LIMIT 200`,
    sql`SELECT * FROM crm_call_logs WHERE tenant_id = ${client.id} ORDER BY created_at DESC LIMIT 50`,
    sql`SELECT * FROM crm_competitors WHERE tenant_id = ${client.id} ORDER BY created_at DESC LIMIT 30`,
  ]);

  const customers = customersRaw.map((c) => ({
    id: String(c.id),
    full_name: String(c.full_name),
    phone: c.phone ? String(c.phone) : null,
    email: c.email ? String(c.email) : null,
    status: String(c.status || 'Active'),
    visit_count: Number(c.visit_count || 1),
    total_spent: Number(c.total_spent || 0),
    loyalty_points: Number(c.loyalty_points || 0),
    tags: String(c.tags || ''),
    birthday: c.birthday ? new Date(c.birthday).toISOString() : null,
    sms_opt_in: c.sms_opt_in !== false,
    source: String(c.source || 'Manual'),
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

  const deals = dealsRaw.map((d) => ({
    id: String(d.id),
    customer_id: d.customer_id ? String(d.customer_id) : null,
    title: String(d.title),
    contact_name: d.contact_name ? String(d.contact_name) : null,
    value: Number(d.value || 0),
    stage: String(d.stage || 'New Lead'),
    expected_close: d.expected_close ? new Date(d.expected_close).toISOString() : null,
    notes: d.notes ? String(d.notes) : null,
  }));

  const tasks = tasksRaw.map((t) => ({
    id: String(t.id),
    customer_id: t.customer_id ? String(t.customer_id) : null,
    customer_name: t.customer_name ? String(t.customer_name) : null,
    title: String(t.title),
    priority: String(t.priority || 'Medium'),
    due_date: t.due_date ? new Date(t.due_date).toISOString() : null,
    completed: Boolean(t.completed),
  }));

  const messages = messagesRaw.map((m) => ({
    id: String(m.id),
    customer_id: String(m.customer_id),
    direction: String(m.direction || 'outbound'),
    body: String(m.body || ''),
    created_at: m.created_at ? new Date(m.created_at).toISOString() : new Date().toISOString(),
  }));

  const calls = callsRaw.map((c) => ({
    id: String(c.id),
    caller_name: String(c.caller_name || 'Unknown'),
    caller_phone: String(c.caller_phone || ''),
    call_type: String(c.call_type || 'After-Hours AI'),
    status: String(c.status || 'Recovered'),
    estimated_value: Number(c.estimated_value || 0),
    transcript: String(c.transcript || ''),
    created_at: c.created_at ? new Date(c.created_at).toISOString() : new Date().toISOString(),
  }));

  const competitors = competitorsRaw.map((comp) => ({
    id: String(comp.id),
    competitor_name: String(comp.competitor_name || ''),
    threat_level: String(comp.threat_level || 'Medium'),
    latest_move: String(comp.latest_move || ''),
    ai_counter: String(comp.ai_counter || ''),
    created_at: comp.created_at ? new Date(comp.created_at).toISOString() : new Date().toISOString(),
  }));

  const settings = {
    google_review_url: String(client.google_review_url || ''),
    vip_threshold: Number(client.vip_threshold || 5),
    winback_days: Number(client.winback_days || 14),
    auto_winback: client.auto_winback !== false,
    auto_vip: client.auto_vip !== false,
    auto_surge: Boolean(client.auto_surge),
  };

  return (
    <PortalThemeProvider>
      <PortalWorkspace
        businessName={String(client.business_name)}
        workspaceId={String(client.workspace_id)}
        ownerEmail={String(client.owner_email)}
        customers={customers}
        activities={activities}
        reviews={reviews}
        menuItems={menuItems}
        campaigns={campaigns}
        deals={deals}
        tasks={tasks}
        messages={messages}
        calls={calls}
        competitors={competitors}
        settings={settings}
      />
    </PortalThemeProvider>
  );
}