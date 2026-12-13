'use client';

import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Phone,
  Mail,
  Edit3,
  Save,
  Send,
  Trash2,
  Award,
  Tag,
  Calendar,
  Sparkles,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import {
  updateCustomerAccount,
  logCustomerVisit,
  logQuickWinBackSms,
  deleteCustomer,
  createTask,
} from '../actions';

export type CRMCustomer = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  status: string;
  visit_count: number;
  total_spent: number;
  loyalty_points: number;
  tags: string;
  birthday: string | null;
  sms_opt_in: boolean;
  source: string;
  last_visit_at: string;
  notes: string | null;
};

export type CRMActivity = {
  id: string;
  customer_id: string;
  customer_name: string;
  activity_type: string;
  summary: string;
  created_at: string;
};

export function calculateHealthScore(c: CRMCustomer) {
  const daysSinceVisit = Math.floor(
    (Date.now() - new Date(c.last_visit_at).getTime()) / (1000 * 60 * 60 * 24)
  );
  let score = 60;
  score += Math.min(25, c.visit_count * 4);
  score += Math.min(15, Math.floor(c.total_spent / 25));
  if (daysSinceVisit > 30) score -= 45;
  else if (daysSinceVisit > 14) score -= 25;
  else if (daysSinceVisit > 7) score -= 10;
  if (c.status === 'At-Risk' || c.status === 'Needs Follow-Up') score -= 15;

  const clamped = Math.max(5, Math.min(100, score));
  const risk = clamped >= 75 ? 'Healthy' : clamped >= 45 ? 'Watch' : 'High Churn Risk';
  const recommendation =
    clamped < 45
      ? 'Fire 15% Win-Back SMS immediately before customer lapses.'
      : clamped < 75
      ? 'Log a check-in or offer a loyalty bonus to lock in VIP status.'
      : 'Prime candidate for Google 5-Star Review link or VIP referral perk.';

  return { score: clamped, risk, daysSinceVisit, recommendation };
}

interface DrawerProps {
  customer: CRMCustomer;
  activities: CRMActivity[];
  businessName: string;
  vipThreshold: number;
  onClose: () => void;
  onToast: (msg: string, tone?: 'cyan' | 'red') => void;
}

export default function CustomerEditDrawer({
  customer,
  activities,
  businessName,
  vipThreshold,
  onClose,
  onToast,
}: DrawerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [visitAmount, setVisitAmount] = useState('24.50');
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [isPending, startTransition] = useTransition();

  const health = calculateHealthScore(customer);
  const tagList = customer.tags
    ? customer.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="fixed inset-0 z-[110] flex justify-end">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
      />
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 280 }}
        className="relative w-full max-w-lg bg-[#0a0a0d] border-l border-white/15 h-full z-10 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-bold truncate">{customer.full_name}</h2>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                {customer.status}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-400">
              <span className="flex items-center gap-1.5">
                <Phone size={12} className="text-gray-500" />
                {customer.phone || 'No phone'}
              </span>
              <span className="flex items-center gap-1.5">
                <Mail size={12} className="text-gray-500" />
                {customer.email || 'No email'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsEditing((prev) => !prev)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                isEditing
                  ? 'bg-white/15 border-white/30 text-white'
                  : 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500 hover:text-black'
              }`}
            >
              <Edit3 size={13} />
              <span>{isEditing ? 'Cancel Edit' : 'Edit Account'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-white cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isEditing ? (
            /* ==================== FULL ACCOUNT EDITOR FORM ==================== */
            <form
              action={async (formData) => {
                const res = await updateCustomerAccount(customer.id, formData);
                if (res?.error) {
                  onToast(res.error, 'red');
                } else {
                  setIsEditing(false);
                  onToast(`Saved changes for ${customer.full_name}`);
                }
              }}
              className="space-y-4"
            >
              <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-200">
                Editing live Postgres record. Changes sync instantly across all CRM segments and SMS lists.
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 mb-1">Full Name *</label>
                <input
                  name="full_name"
                  required
                  defaultValue={customer.full_name}
                  className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Phone</label>
                  <input
                    name="phone"
                    defaultValue={customer.phone || ''}
                    placeholder="+1 516-555-0199"
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Email</label>
                  <input
                    name="email"
                    type="email"
                    defaultValue={customer.email || ''}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Segment Status</label>
                  <select
                    name="status"
                    defaultValue={customer.status}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-gray-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Active">Active</option>
                    <option value="VIP">VIP</option>
                    <option value="At-Risk">At-Risk</option>
                    <option value="Needs Follow-Up">Needs Follow-Up</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Lead Source</label>
                  <select
                    name="source"
                    defaultValue={customer.source || 'Manual'}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-gray-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Manual">Manual Entry</option>
                    <option value="Walk-In QR">Walk-In QR</option>
                    <option value="Web Storefront">Web Storefront</option>
                    <option value="Clover POS">Clover / Square POS</option>
                    <option value="Review Funnel">Review Funnel</option>
                    <option value="CSV Import">CSV Import</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Visits</label>
                  <input
                    name="visit_count"
                    type="number"
                    min="0"
                    defaultValue={customer.visit_count}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Spend ($)</label>
                  <input
                    name="total_spent"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={customer.total_spent}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Loyalty Pts</label>
                  <input
                    name="loyalty_points"
                    type="number"
                    min="0"
                    defaultValue={customer.loyalty_points}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    name="tags"
                    defaultValue={customer.tags}
                    placeholder="Oat Milk, Catering, Regular"
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">Birthday</label>
                  <input
                    name="birthday"
                    type="date"
                    defaultValue={customer.birthday ? customer.birthday.slice(0, 10) : ''}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.03] border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  name="sms_opt_in"
                  defaultChecked={customer.sms_opt_in}
                  className="accent-cyan-500 w-4 h-4"
                />
                <span className="text-xs text-gray-300">
                  Opted in to automated SMS promos & win-back loops
                </span>
              </label>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 mb-1">Account Notes</label>
                <textarea
                  name="notes"
                  rows={3}
                  defaultValue={customer.notes || ''}
                  placeholder="Dietary preferences, usual order, VIP details..."
                  className="w-full bg-black/60 border border-white/15 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold py-3.5 rounded-xl text-sm transition-colors cursor-pointer"
              >
                <Save size={16} />
                <span>Save Customer Account</span>
              </button>
            </form>
          ) : (
            /* ==================== 360° INTELLIGENCE OVERVIEW ==================== */
            <>
              {/* AI Retention Health Score */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-white/[0.04] to-cyan-500/[0.04] border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold flex items-center gap-1.5 text-cyan-300">
                    <Sparkles size={14} />
                    AI Retention Health Score
                  </span>
                  <span
                    className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                      health.score >= 75
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : health.score >= 45
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {health.score}/100 • {health.risk}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-black/60 overflow-hidden mb-2.5">
                  <div
                    className={`h-full rounded-full ${
                      health.score >= 75
                        ? 'bg-emerald-400'
                        : health.score >= 45
                        ? 'bg-amber-400'
                        : 'bg-red-400'
                    }`}
                    style={{ width: `${health.score}%` }}
                  />
                </div>
                <p className="text-xs text-gray-300 leading-relaxed">{health.recommendation}</p>
              </div>

              {/* 3-Column Metrics */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-3.5">
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Visits</p>
                  <p className="text-xl font-extrabold mt-1">{customer.visit_count}</p>
                  <p className="text-[10px] text-cyan-400 mt-0.5">
                    {customer.visit_count >= vipThreshold
                      ? 'VIP Tier'
                      : `${vipThreshold - customer.visit_count} to VIP`}
                  </p>
                </div>
                <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-3.5">
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Lifetime LTV</p>
                  <p className="text-xl font-extrabold text-emerald-400 mt-1">
                    ${customer.total_spent.toFixed(2)}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-0.5">{customer.source}</p>
                </div>
                <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-3.5">
                  <p className="text-[10px] uppercase tracking-wider text-gray-500">Loyalty Pts</p>
                  <p className="text-xl font-extrabold text-violet-400 mt-1 flex items-center gap-1">
                    <Award size={16} />
                    {customer.loyalty_points}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {customer.sms_opt_in ? 'SMS Active' : 'SMS Off'}
                  </p>
                </div>
              </div>

              {/* Tags & Birthday */}
              <div className="flex flex-wrap items-center gap-2">
                {tagList.length > 0 ? (
                  tagList.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-gray-300"
                    >
                      <Tag size={10} className="text-cyan-400" />
                      {tag}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-gray-500">No tags assigned (click Edit Account to add)</span>
                )}
                {customer.birthday && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300">
                    <Calendar size={10} />
                    DOB: {formatDate(customer.birthday)}
                  </span>
                )}
              </div>

              {customer.notes && (
                <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 text-xs text-gray-300 italic">
                  &quot;{customer.notes}&quot;
                </div>
              )}

              {/* Log Visit + Instant Win-Back */}
              <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-gray-300">Quick Order Check-In & SMS</p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={visitAmount}
                    onChange={(e) => setVisitAmount(e.target.value)}
                    placeholder="Order $"
                    className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        await logCustomerVisit(customer.id, Number(visitAmount || 0));
                        onToast(`Visit & points logged for ${customer.full_name}`);
                      })
                    }
                    className="bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs px-4 py-2 rounded-xl cursor-pointer"
                  >
                    + Log Visit
                  </button>
                </div>

                <button
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      await logQuickWinBackSms(
                        customer.id,
                        `Hey ${customer.full_name}! We miss you at ${businessName} — show this text for 15% off today.`
                      );
                      onToast(`Win-back SMS logged for ${customer.full_name}`);
                    })
                  }
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-black border border-cyan-500/30 text-xs font-bold transition-all cursor-pointer"
                >
                  <Send size={13} />
                  <span>Fire 1-Click Win-Back SMS</span>
                </button>
              </div>

              {/* Add Follow-Up Task for This Customer */}
              <form
                action={async (formData) => {
                  formData.set('customer_id', customer.id);
                  await createTask(formData);
                  setQuickTaskTitle('');
                  onToast('Follow-up task added');
                }}
                className="flex gap-2"
              >
                <input
                  name="title"
                  required
                  value={quickTaskTitle}
                  onChange={(e) => setQuickTaskTitle(e.target.value)}
                  placeholder={`Schedule follow-up for ${customer.full_name}...`}
                  className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
                <input type="hidden" name="priority" value="High" />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Task</span>
                </button>
              </form>

              {/* Activity History */}
              <div>
                <p className="text-xs font-bold text-gray-300 mb-3">Interaction Timeline</p>
                <div className="space-y-2.5">
                  {activities.length === 0 ? (
                    <p className="text-xs text-gray-500">No logged events yet.</p>
                  ) : (
                    activities.map((act) => (
                      <div key={act.id} className="p-3 rounded-xl bg-black/50 border border-white/5">
                        <div className="flex justify-between items-center text-[10px] text-gray-500 mb-1">
                          <span className="font-bold text-cyan-400">{act.activity_type}</span>
                          <span>{formatDate(act.created_at)}</span>
                        </div>
                        <p className="text-xs text-gray-300">{act.summary}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 flex items-center justify-between gap-3">
          <span className="text-[11px] text-gray-500 flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-emerald-400" />
            Synced to Neon
          </span>
          <button
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                await deleteCustomer(customer.id);
                onClose();
                onToast('Customer permanently removed', 'red');
              })
            }
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-bold transition-colors cursor-pointer"
          >
            <Trash2 size={13} />
            <span>Delete Account</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}