'use client';

import { useState, useTransition } from 'react';
import {
  Briefcase,
  Plus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  Circle,
  Settings,
  Save,
  Calendar,
} from 'lucide-react';
import {
  createDeal,
  moveDealStage,
  deleteDeal,
  createTask,
  toggleTask,
  deleteTask,
  saveWorkspaceSettings,
} from '../actions';
import type { CRMCustomer } from './CustomerEditDrawer';

export type CRMDeal = {
  id: string;
  customer_id: string | null;
  title: string;
  contact_name: string | null;
  value: number;
  stage: string;
  expected_close: string | null;
  notes: string | null;
};

export type CRMTask = {
  id: string;
  customer_id: string | null;
  customer_name: string | null;
  title: string;
  priority: string;
  due_date: string | null;
  completed: boolean;
};

export type WorkspaceSettingsData = {
  google_review_url: string;
  vip_threshold: number;
  winback_days: number;
  auto_winback: boolean;
  auto_vip: boolean;
  auto_surge: boolean;
};

const DEAL_STAGES = ['New Lead', 'Proposal Sent', 'Deposit Pending', 'Closed Won'] as const;

export function PipelineView({
  deals,
  customers,
  onToast,
}: {
  deals: CRMDeal[];
  customers: CRMCustomer[];
  onToast: (msg: string, tone?: 'cyan' | 'red') => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [isPending, startTransition] = useTransition();

  const totalPipeline = deals.reduce((sum, d) => sum + d.value, 0);
  const closedWon = deals
    .filter((d) => d.stage === 'Closed Won')
    .reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="space-y-6">
      {/* Top Revenue Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/[0.02] border border-white/10 rounded-3xl p-6">
        <div className="flex flex-wrap gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-gray-500">Total Pipeline</p>
            <p className="text-2xl font-extrabold text-white mt-0.5">
              ${totalPipeline.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-gray-500">Closed Won</p>
            <p className="text-2xl font-extrabold text-emerald-400 mt-0.5">
              ${closedWon.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-gray-500">Active Deals</p>
            <p className="text-2xl font-extrabold text-cyan-400 mt-0.5">{deals.length}</p>
          </div>
        </div>

        <button
          onClick={() => setShowAdd((prev) => !prev)}
          className="inline-flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs px-4 py-3 rounded-xl cursor-pointer shrink-0"
        >
          <Plus size={15} />
          <span>{showAdd ? 'Close Form' : 'New Deal / Catering Order'}</span>
        </button>
      </div>

      {/* Inline Add Deal Form */}
      {showAdd && (
        <form
          action={async (formData) => {
            await createDeal(formData);
            setShowAdd(false);
            onToast('Deal added to pipeline');
          }}
          className="bg-white/[0.03] border border-cyan-500/30 rounded-3xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <input
            name="title"
            required
            placeholder="Deal Title (e.g. Office Catering - 80 Guests)"
            className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
          <input
            name="contact_name"
            placeholder="Contact / Company Name"
            className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
          <input
            name="value"
            type="number"
            step="0.01"
            min="0"
            required
            placeholder="Deal Value ($)"
            className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
          <select
            name="customer_id"
            className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="">Link to CRM Customer (Optional)</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name}
              </option>
            ))}
          </select>
          <select
            name="stage"
            defaultValue="New Lead"
            className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500"
          >
            {DEAL_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold rounded-xl py-3 text-sm cursor-pointer"
          >
            Create Deal
          </button>
        </form>
      )}

      {/* 4-Column Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {DEAL_STAGES.map((stage, stageIdx) => {
          const stageDeals = deals.filter((d) => d.stage === stage);
          const stageTotal = stageDeals.reduce((sum, d) => sum + d.value, 0);
          const nextStage = DEAL_STAGES[stageIdx + 1];

          return (
            <div
              key={stage}
              className="bg-white/[0.02] border border-white/10 rounded-3xl p-4 flex flex-col min-h-[340px]"
            >
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">{stage}</h3>
                  <p className="text-[11px] font-mono text-cyan-400 mt-0.5">
                    ${stageTotal.toLocaleString()}
                  </p>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                  {stageDeals.length}
                </span>
              </div>

              <div className="space-y-3 flex-1">
                {stageDeals.length === 0 ? (
                  <div className="text-center py-10 text-[11px] text-gray-600 border border-dashed border-white/10 rounded-2xl">
                    No deals in {stage}
                  </div>
                ) : (
                  stageDeals.map((deal) => (
                    <div
                      key={deal.id}
                      className="bg-black/50 border border-white/10 hover:border-cyan-500/30 rounded-2xl p-4 space-y-2.5 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-sm text-white leading-snug">{deal.title}</p>
                        <button
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await deleteDeal(deal.id);
                              onToast('Deal removed', 'red');
                            })
                          }
                          className="text-gray-600 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      {deal.contact_name && (
                        <p className="text-xs text-gray-400 flex items-center gap-1.5">
                          <Briefcase size={11} className="text-gray-500" />
                          {deal.contact_name}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-white/5">
                        <span className="text-sm font-mono font-bold text-emerald-400">
                          ${deal.value.toLocaleString()}
                        </span>

                        {nextStage && (
                          <button
                            disabled={isPending}
                            onClick={() =>
                              startTransition(async () => {
                                await moveDealStage(deal.id, nextStage);
                                onToast(`Moved to ${nextStage}`);
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-300 hover:text-black bg-cyan-500/15 hover:bg-cyan-500 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
                          >
                            <span>Advance</span>
                            <ArrowRight size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TasksView({
  tasks,
  customers,
  onToast,
}: {
  tasks: CRMTask[];
  customers: CRMCustomer[];
  onToast: (msg: string, tone?: 'cyan' | 'red') => void;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Add Task Panel */}
      <div className="lg:col-span-4 bg-white/[0.02] border border-white/10 rounded-3xl p-6 h-fit">
        <h2 className="text-lg font-bold mb-1">Assign Follow-Up Task</h2>
        <p className="text-xs text-gray-400 mb-5">
          Keep callbacks, catering quotes, and VIP outreach on track.
        </p>

        <form
          action={async (formData) => {
            await createTask(formData);
            onToast('Task created');
          }}
          className="space-y-3"
        >
          <input
            name="title"
            required
            placeholder="Task (e.g. Call Sarah about Friday catering)"
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
          <select
            name="customer_id"
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="">Link Customer (Optional)</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <select
              name="priority"
              defaultValue="Medium"
              className="bg-black/50 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-gray-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="High">High Priority</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <input
              name="due_date"
              type="date"
              className="bg-black/50 border border-white/10 rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold py-3 rounded-xl text-sm cursor-pointer"
          >
            Add Task
          </button>
        </form>
      </div>

      {/* Task Checklist */}
      <div className="lg:col-span-8 bg-white/[0.02] border border-white/10 rounded-3xl p-6 space-y-3">
        <h2 className="text-lg font-bold mb-2">
          Active Queue ({tasks.filter((t) => !t.completed).length} Open)
        </h2>

        {tasks.length === 0 ? (
          <p className="text-xs text-gray-500 bg-black/40 border border-white/5 p-8 rounded-2xl text-center">
            No tasks scheduled yet.
          </p>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className={`bg-black/40 border rounded-2xl p-4 flex items-center justify-between gap-4 transition-all ${
                task.completed ? 'border-white/5 opacity-55' : 'border-white/10'
              }`}
            >
              <button
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await toggleTask(task.id, !task.completed);
                    onToast(task.completed ? 'Task reopened' : 'Task completed!');
                  })
                }
                className="flex items-start gap-3 text-left flex-1 cursor-pointer"
              >
                {task.completed ? (
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle size={18} className="text-gray-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <p
                    className={`text-sm font-semibold ${
                      task.completed ? 'line-through text-gray-500' : 'text-white'
                    }`}
                  >
                    {task.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-gray-400">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        task.priority === 'High'
                          ? 'bg-red-500/15 text-red-300'
                          : task.priority === 'Medium'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-white/10 text-gray-400'
                      }`}
                    >
                      {task.priority}
                    </span>
                    {task.customer_name && <span className="text-cyan-400">{task.customer_name}</span>}
                    {task.due_date && (
                      <span className="flex items-center gap-1">
                        <Calendar size={11} />
                        {task.due_date.slice(0, 10)}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <button
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await deleteTask(task.id);
                    onToast('Task deleted', 'red');
                  })
                }
                className="p-2 text-gray-600 hover:text-red-400 cursor-pointer"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function SettingsView({
  settings,
  onToast,
}: {
  settings: WorkspaceSettingsData;
  onToast: (msg: string, tone?: 'cyan' | 'red') => void;
}) {
  return (
    <div className="max-w-2xl bg-white/[0.02] border border-white/10 rounded-3xl p-6 md:p-8">
      <div className="flex items-center gap-2.5 mb-1">
        <Settings size={20} className="text-cyan-400" />
        <h2 className="text-xl font-bold">Workspace & Automation Engine</h2>
      </div>
      <p className="text-xs text-gray-400 mb-6">
        Saved permanently to Neon Postgres for this tenant workspace.
      </p>

      <form
        action={async (formData) => {
          await saveWorkspaceSettings(formData);
          onToast('Workspace settings saved to Neon!');
        }}
        className="space-y-5"
      >
        <div>
          <label className="block text-xs font-bold text-gray-300 mb-1.5">
            Google Business Review Redirect URL (4–5 Star Funnel Target)
          </label>
          <input
            name="google_review_url"
            defaultValue={settings.google_review_url}
            placeholder="https://g.page/r/your-business-id/review"
            className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1.5">
              Auto-VIP Visit Threshold
            </label>
            <input
              name="vip_threshold"
              type="number"
              min="1"
              defaultValue={settings.vip_threshold}
              className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1.5">
              Win-Back Inactivity Trigger (Days)
            </label>
            <input
              name="winback_days"
              type="number"
              min="1"
              defaultValue={settings.winback_days}
              className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <p className="text-xs font-bold text-gray-300">Autonomous Triggers</p>
          {[
            { name: 'auto_winback', label: '14-Day Inactive Win-Back SMS Loop', checked: settings.auto_winback },
            { name: 'auto_vip', label: 'Automatic VIP Black Card Promotion', checked: settings.auto_vip },
            { name: 'auto_surge', label: 'Off-Peak Tuesday Flash Surge', checked: settings.auto_surge },
          ].map((item) => (
            <label
              key={item.name}
              className="flex items-center gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/10 cursor-pointer"
            >
              <input
                type="checkbox"
                name={item.name}
                defaultChecked={item.checked}
                className="accent-cyan-500 w-4 h-4"
              />
              <span className="text-xs font-semibold text-gray-200">{item.label}</span>
            </label>
          ))}
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold py-3.5 rounded-xl text-sm cursor-pointer"
        >
          <Save size={16} />
          <span>Save Workspace Configuration</span>
        </button>
      </form>
    </div>
  );
}