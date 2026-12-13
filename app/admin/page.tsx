import { neon } from '@neondatabase/serverless';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminConsole from './components/AdminConsole';

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  const expectedOwnerEmail = process.env.EMAIL_USER?.trim().toLowerCase();
  if (expectedOwnerEmail && session.email.toLowerCase() !== expectedOwnerEmail) {
    redirect('/portal');
  }

  const sql = neon(process.env.DATABASE_URL!);

  const [tenantsRaw, leadsRaw] = await Promise.all([
    sql`
      SELECT
        t.id,
        t.workspace_id,
        t.business_name,
        t.owner_email,
        t.webhook_secret,
        t.pos_provider,
        COUNT(c.id)::int AS customer_count,
        COALESCE(SUM(c.total_spent), 0)::float AS total_ltv
      FROM tenants t
      LEFT JOIN customers c ON c.tenant_id = t.id
      GROUP BY t.id
      ORDER BY t.created_at DESC NULLS LAST, t.business_name ASC
    `,
    sql`SELECT * FROM agency_leads ORDER BY created_at DESC`,
  ]);

  const tenants = tenantsRaw.map((t) => ({
    id: String(t.id),
    workspace_id: String(t.workspace_id),
    business_name: String(t.business_name),
    owner_email: String(t.owner_email),
    webhook_secret: String(t.webhook_secret || ''),
    pos_provider: String(t.pos_provider || 'None'),
    customer_count: Number(t.customer_count || 0),
    total_ltv: Number(t.total_ltv || 0),
  }));

  const leads = leadsRaw.map((l) => ({
    id: String(l.id),
    business_name: String(l.business_name),
    contact_name: l.contact_name ? String(l.contact_name) : null,
    email: l.email ? String(l.email) : null,
    phone: l.phone ? String(l.phone) : null,
    niche: String(l.niche || 'Local Business'),
    stage: String(l.stage || 'New Outreach'),
    estimated_retainer: Number(l.estimated_retainer || 0),
    notes: l.notes ? String(l.notes) : null,
  }));

  return <AdminConsole tenants={tenants} leads={leads} />;
}