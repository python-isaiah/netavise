'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Building2,
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  UserPlus,
  Briefcase,
  Trash2,
  ExternalLink,
  Shield,
} from 'lucide-react';
import NetaviseLogo from '../../components/NetaviseLogo';
import {
  provisionClientTenant,
  rotateTenantSecret,
  createAgencyLead,
  updateAgencyLeadStage,
  deleteAgencyLead,
} from '../actions';

export type ProvisionedTenant = {
  id: string;
  workspace_id: string;
  business_name: string;
  owner_email: string;
  webhook_secret: string;
  pos_provider: string;
  customer_count: number;
  total_ltv: number;
};

export type AgencyLead = {
  id: string;
  business_name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  niche: string;
  stage: string;
  estimated_retainer: number;
  notes: string | null;
};

interface AdminConsoleProps {
  tenants: ProvisionedTenant[];
  leads: AgencyLead[];
}

const LEAD_STAGES = ['New Outreach', 'Audit Sent', 'Proposal', 'Closed Won'] as const;

export default function AdminConsole({ tenants, leads }: AdminConsoleProps) {
  const [activeSection, setActiveSection] = useState<'clients' | 'leads'>('clients');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [lastProvisioned, setLastProvisioned] = useState<{
    businessName: string;
    workspaceId: string;
    ownerEmail: string;
    tempPassword: string;
    webhookSecret: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const totalMrr = leads
    .filter((l) => l.stage === 'Closed Won')
    .reduce((sum, l) => sum + l.estimated_retainer, 0);

  const pipelineValue = leads
    .filter((l) => l.stage !== 'Closed Won')
    .reduce((sum, l) => sum + l.estimated_retainer, 0);

  return (
    <main className="min-h-screen bg-[#050505] text-white p-6 md:p-10">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <NetaviseLogo />
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30">
                <Shield size={12} />
                Agency Provisioner
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Netavise Operator & Client Provisioning
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-gray-200"
            >
              <span>Open Client Portal</span>
              <ExternalLink size={14} />
            </Link>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-400 hover:text-white"
            >
              Storefront
            </Link>
          </div>
        </header>

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-5">
            <p className="text-[11px] uppercase tracking-wider text-gray-500">Active Client Workspaces</p>
            <p className="text-3xl font-extrabold mt-1">{tenants.length}</p>
          </div>
          <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-5">
            <p className="text-[11px] uppercase tracking-wider text-gray-500">Won Retainer Pipeline</p>
            <p className="text-3xl font-extrabold text-emerald-400 mt-1">
              ${totalMrr.toLocaleString()}/mo
            </p>
          </div>
          <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-5">
            <p className="text-[11px] uppercase tracking-wider text-gray-500">Open Sales Pipeline</p>
            <p className="text-3xl font-extrabold text-cyan-400 mt-1">
              ${pipelineValue.toLocaleString()}/mo
            </p>
          </div>
        </div>

        {/* Section Switcher */}
        <div className="flex gap-2">
          <button
            onClick={() => setActiveSection('clients')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
              activeSection === 'clients'
                ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                : 'bg-white/[0.02] border-white/10 text-gray-400 hover:text-white'
            }`}
          >
            <Building2 size={15} />
            <span>Provision & Manage Clients ({tenants.length})</span>
          </button>
          <button
            onClick={() => setActiveSection('leads')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
              activeSection === 'leads'
                ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                : 'bg-white/[0.02] border-white/10 text-gray-400 hover:text-white'
            }`}
          >
            <Briefcase size={15} />
            <span>Agency Sales Leads ({leads.length})</span>
          </button>
        </div>

        {statusMsg && (
          <div
            className={`p-4 rounded-2xl border text-xs font-bold ${
              statusMsg.error
                ? 'bg-red-500/15 border-red-500/30 text-red-200'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* ==================== CLIENTS PROVISIONER ==================== */}
        {activeSection === 'clients' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Create Client Form */}
            <div className="lg:col-span-5 bg-white/[0.02] border border-white/10 rounded-3xl p-6 h-fit space-y-4">
              <div className="flex items-center gap-2">
                <UserPlus size={18} className="text-cyan-400" />
                <h2 className="text-lg font-bold">Onboard New Business</h2>
              </div>
              <p className="text-xs text-gray-400">
                Creates an isolated tenant in Neon, hashes their password, and generates a live webhook secret.
              </p>

              <form
                action={async (formData) => {
                  const res = await provisionClientTenant(formData);
                  if (res?.error) {
                    setStatusMsg({ text: res.error, error: true });
                    setLastProvisioned(null);
                  } else if (res?.credentials) {
                    setStatusMsg({
                      text: `Provisioned ${res.credentials.businessName} (${res.credentials.workspaceId})`,
                    });
                    setLastProvisioned(res.credentials);
                  }
                }}
                className="space-y-3"
              >
                <input
                  name="business_name"
                  required
                  placeholder="Business Name (e.g. Harbor Roasters)"
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <input
                  name="owner_email"
                  type="email"
                  required
                  placeholder="Owner Login Email"
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    name="workspace_id"
                    placeholder="Slug prefix (optional)"
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                  <input
                    name="password"
                    type="text"
                    defaultValue="Netavise123!"
                    placeholder="Initial Password"
                    className="w-full bg-black/60 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    name="pos_provider"
                    defaultValue="Clover"
                    className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Clover">Clover POS</option>
                    <option value="Square">Square POS</option>
                    <option value="Toast">Toast POS</option>
                    <option value="None">QR / Web Capture Only</option>
                  </select>
                  <input
                    name="pos_merchant_id"
                    placeholder="POS Merchant ID (opt.)"
                    className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold py-3.5 rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Create Client Workspace
                </button>
              </form>

              {/* Handoff Credential Card */}
              {lastProvisioned && (
                <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 space-y-2 text-xs">
                  <p className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <KeyRound size={14} />
                    Client Handoff Credentials
                  </p>
                  <p className="text-gray-200">
                    Workspace: <span className="font-mono">{lastProvisioned.workspaceId}</span>
                  </p>
                  <p className="text-gray-200">
                    Email: <span className="font-mono">{lastProvisioned.ownerEmail}</span>
                  </p>
                  <p className="text-gray-200">
                    Password: <span className="font-mono">{lastProvisioned.tempPassword}</span>
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="font-mono text-[11px] text-emerald-300 truncate">
                      {lastProvisioned.webhookSecret}
                    </span>
                    <button
                      onClick={() => copyText('handoff-secret', lastProvisioned.webhookSecret)}
                      className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-bold cursor-pointer shrink-0"
                    >
                      {copiedKey === 'handoff-secret' ? 'Copied' : 'Copy Secret'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Existing Tenants & Live Ingestion Endpoints */}
            <div className="lg:col-span-7 bg-white/[0.02] border border-white/10 rounded-3xl p-6 space-y-4">
              <h2 className="text-lg font-bold">Provisioned Workspaces & Ingestion Keys</h2>

              <div className="space-y-3">
                {tenants.map((t) => {
                  const posEndpoint = `/api/webhooks/pos/${t.workspace_id}`;
                  const captureEndpoint = `/api/capture/${t.workspace_id}`;
                  return (
                    <div
                      key={t.id}
                      className="bg-black/40 border border-white/10 rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-sm text-white">{t.business_name}</p>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                              {t.workspace_id}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300">
                              {t.pos_provider}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5">{t.owner_email}</p>
                        </div>

                        <div className="text-right font-mono text-xs">
                          <p className="text-emerald-400 font-bold">
                            ${t.total_ltv.toFixed(2)} LTV
                          </p>
                          <p className="text-gray-500 text-[11px]">{t.customer_count} contacts</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                        <button
                          onClick={() => copyText(`pos-${t.id}`, posEndpoint)}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 text-left text-gray-300 cursor-pointer"
                        >
                          <span className="truncate">POS: {posEndpoint}</span>
                          {copiedKey === `pos-${t.id}` ? (
                            <Check size={13} className="text-emerald-400 shrink-0" />
                          ) : (
                            <Copy size={13} className="text-gray-500 shrink-0" />
                          )}
                        </button>

                        <button
                          onClick={() => copyText(`qr-${t.id}`, captureEndpoint)}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 text-left text-gray-300 cursor-pointer"
                        >
                          <span className="truncate">QR: {captureEndpoint}</span>
                          {copiedKey === `qr-${t.id}` ? (
                            <Check size={13} className="text-emerald-400 shrink-0" />
                          ) : (
                            <Copy size={13} className="text-gray-500 shrink-0" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5 text-[11px]">
                        <span className="font-mono text-gray-400 truncate">
                          Secret: {t.webhook_secret || 'Not set'}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {t.webhook_secret && (
                            <button
                              onClick={() => copyText(`sec-${t.id}`, t.webhook_secret)}
                              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-200 font-semibold cursor-pointer"
                            >
                              {copiedKey === `sec-${t.id}` ? 'Copied' : 'Copy Secret'}
                            </button>
                          )}
                          <button
                            disabled={isPending}
                            onClick={() =>
                              startTransition(async () => {
                                await rotateTenantSecret(t.id);
                                setStatusMsg({ text: `Rotated webhook secret for ${t.business_name}` });
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-semibold cursor-pointer"
                          >
                            <RefreshCw size={11} />
                            <span>Rotate</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== INTERNAL AGENCY SALES LEADS ==================== */}
        {activeSection === 'leads' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white/[0.02] border border-white/10 rounded-3xl p-6 h-fit">
              <h2 className="text-lg font-bold mb-1">Add Prospect Lead</h2>
              <p className="text-xs text-gray-400 mb-4">
                Track local shops you audit or pitch before onboarding them into `/portal`.
              </p>

              <form
                action={async (formData) => {
                  await createAgencyLead(formData);
                  setStatusMsg({ text: 'Prospect lead added to agency pipeline' });
                }}
                className="space-y-3"
              >
                <input
                  name="business_name"
                  required
                  placeholder="Prospect Business Name *"
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <input
                  name="contact_name"
                  placeholder="Owner / Decision Maker"
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    name="email"
                    placeholder="Email"
                    className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                  <input
                    name="phone"
                    placeholder="Phone"
                    className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    name="niche"
                    defaultValue="Cafe / Bakery"
                    placeholder="Niche"
                    className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                  <input
                    name="estimated_retainer"
                    type="number"
                    defaultValue="1200"
                    placeholder="Monthly Retainer ($)"
                    className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <select
                  name="stage"
                  defaultValue="New Outreach"
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500"
                >
                  {LEAD_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Audit findings, POS used, follow-up notes..."
                  className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold py-3.5 rounded-xl text-sm cursor-pointer"
                >
                  Save Prospect Lead
                </button>
              </form>
            </div>

            <div className="lg:col-span-8 bg-white/[0.02] border border-white/10 rounded-3xl p-6 space-y-3">
              <h2 className="text-lg font-bold mb-2">Agency Outreach Pipeline</h2>
              {leads.length === 0 ? (
                <p className="text-xs text-gray-500 bg-black/40 border border-white/5 p-8 rounded-2xl text-center">
                  No agency leads logged yet. Add your first prospect on the left.
                </p>
              ) : (
                leads.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-black/40 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <p className="font-bold text-sm text-white">{lead.business_name}</p>
                        <span className="text-[11px] font-mono text-emerald-400 font-bold">
                          ${lead.estimated_retainer.toLocaleString()}/mo
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                          {lead.niche}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        {lead.contact_name || 'No contact'} • {lead.email || lead.phone || 'No info'}
                      </p>
                      {lead.notes && <p className="text-xs text-gray-500 mt-1">{lead.notes}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        disabled={isPending}
                        value={lead.stage}
                        onChange={(e) => {
                          const stage = e.target.value;
                          startTransition(async () => {
                            await updateAgencyLeadStage(lead.id, stage);
                            setStatusMsg({ text: `Moved ${lead.business_name} to ${stage}` });
                          });
                        }}
                        className="bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
                      >
                        {LEAD_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            await deleteAgencyLead(lead.id);
                            setStatusMsg({ text: 'Removed prospect lead', error: true });
                          })
                        }
                        className="p-2 text-gray-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}