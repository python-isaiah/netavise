'use client';

import { useState, useTransition } from 'react';
import {
  Send,
  PhoneCall,
  PhoneMissed,
  Radar,
  Plus,
  Trash2,
  CheckCircle2,
  Zap,
  MessageSquare,
  Sparkles,
  Bot,
} from 'lucide-react';
import {
  sendInboxMessage,
  logVoiceCall,
  updateCallStatus,
  deleteCallLog,
  addCompetitorIntel,
  deleteCompetitorIntel,
} from '../actions';
import type { CRMCustomer } from './CustomerEditDrawer';

export type CRMMessage = {
  id: string;
  customer_id: string;
  direction: string;
  body: string;
  created_at: string;
};

export type CRMCallLog = {
  id: string;
  caller_name: string;
  caller_phone: string;
  call_type: string;
  status: string;
  estimated_value: number;
  transcript: string;
  created_at: string;
};

export type CRMCompetitor = {
  id: string;
  competitor_name: string;
  threat_level: string;
  latest_move: string;
  ai_counter: string;
  created_at: string;
};

/* ==================== 1. LIVE 2-WAY SMS INBOX ==================== */
export function SmsInboxView({
  customers,
  messages,
  businessName,
  onToast,
}: {
  customers: CRMCustomer[];
  messages: CRMMessage[];
  businessName: string;
  onToast: (msg: string, tone?: 'cyan' | 'red') => void;
}) {
  const [activeCustomerId, setActiveCustomerId] = useState<string>(customers[0]?.id || '');
  const [draft, setDraft] = useState('');
  const [isPending, startTransition] = useTransition();

  const activeCustomer = customers.find((c) => c.id === activeCustomerId) || null;
  const thread = messages.filter((m) => m.customer_id === activeCustomerId);

  const quickReplies = [
    `Hey! Your order at ${businessName} is ready for pickup.`,
    `Thanks for visiting ${businessName}! Show this text next time for 15% off.`,
    `We'd love to book your table—what time works best for your party?`,
  ];

  const handleSend = (direction: 'outbound' | 'inbound' = 'outbound') => {
    if (!activeCustomer || !draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    startTransition(async () => {
      await sendInboxMessage(activeCustomer.id, text, direction);
      onToast(direction === 'outbound' ? 'SMS sent & logged' : 'Simulated customer reply');
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]">
      {/* Left: Conversation List */}
      <div className="lg:col-span-4 bg-white/[0.02] border border-white/10 rounded-3xl p-4 flex flex-col">
        <div className="flex items-center justify-between px-2 pb-3 mb-3 border-b border-white/10">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <MessageSquare size={16} className="text-cyan-400" />
            <span>Conversations ({customers.length})</span>
          </h2>
          <span className="text-[10px] font-mono text-emerald-400">Twilio Ready</span>
        </div>

        <div className="space-y-1.5 overflow-y-auto max-h-[520px] pr-1">
          {customers.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-10">
              Add a customer in CRM first to start texting.
            </p>
          ) : (
            customers.map((c) => {
              const cMsgs = messages.filter((m) => m.customer_id === c.id);
              const lastMsg = cMsgs[cMsgs.length - 1];
              const isSelected = c.id === activeCustomerId;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveCustomerId(c.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-500/40'
                      : 'bg-black/40 border-white/5 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-white truncate">{c.full_name}</span>
                    <span className="text-[10px] text-gray-500 font-mono shrink-0">
                      {cMsgs.length} msg{cMsgs.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 truncate mt-1">
                    {lastMsg ? lastMsg.body : c.phone || 'No messages yet'}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Active Thread */}
      <div className="lg:col-span-8 bg-white/[0.02] border border-white/10 rounded-3xl flex flex-col overflow-hidden">
        {activeCustomer ? (
          <>
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">{activeCustomer.full_name}</h3>
                <p className="text-xs text-gray-400">
                  {activeCustomer.phone || 'No phone on file'} • {activeCustomer.status}
                </p>
              </div>
              <button
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await sendInboxMessage(
                      activeCustomer.id,
                      'Hey! Are you guys open for takeout right now?',
                      'inbound'
                    );
                    onToast('Simulated incoming customer SMS');
                  })
                }
                className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 cursor-pointer"
              >
                + Simulate Inbound Reply
              </button>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px] bg-black/30">
              {thread.length === 0 ? (
                <div className="text-center py-16 text-xs text-gray-500">
                  No messages with {activeCustomer.full_name} yet. Pick a quick reply below or type a message.
                </div>
              ) : (
                thread.map((msg) => {
                  const isOutbound = msg.direction === 'outbound';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isOutbound ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                          isOutbound
                            ? 'bg-cyan-500 text-black font-semibold rounded-br-sm'
                            : 'bg-white/10 text-gray-100 border border-white/10 rounded-bl-sm'
                        }`}
                      >
                        <p>{msg.body}</p>
                        <p
                          className={`text-[9px] mt-1.5 ${
                            isOutbound ? 'text-black/60' : 'text-gray-400'
                          }`}
                        >
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Templates + Composer */}
            <div className="p-4 border-t border-white/10 space-y-3 bg-[#08080a]">
              <div className="flex flex-wrap gap-2">
                {quickReplies.map((tpl, i) => (
                  <button
                    key={i}
                    onClick={() => setDraft(tpl)}
                    className="text-[11px] px-3 py-1.5 rounded-full bg-white/5 hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-500/30 text-gray-300 hover:text-cyan-200 transition-colors cursor-pointer"
                  >
                    Quick Reply #{i + 1}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend('outbound');
                    }
                  }}
                  placeholder={`Text ${activeCustomer.full_name}...`}
                  className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <button
                  disabled={isPending || !draft.trim()}
                  onClick={() => handleSend('outbound')}
                  className="inline-flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-black font-extrabold px-5 py-3 rounded-xl text-sm cursor-pointer"
                >
                  <Send size={15} />
                  <span>Send</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
            Select a customer conversation on the left.
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== 2. AI VOICE & MISSED-CALL LEDGER ==================== */
export function VoiceLedgerView({
  calls,
  onToast,
}: {
  calls: CRMCallLog[];
  onToast: (msg: string, tone?: 'cyan' | 'red') => void;
}) {
  const [isPending, startTransition] = useTransition();

  const savedRevenue = calls
    .filter((c) => c.status === 'Recovered' || c.status === 'Booked')
    .reduce((sum, c) => sum + c.estimated_value, 0);

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-5">
          <p className="text-[11px] uppercase tracking-wider text-gray-500">Total Calls Handled</p>
          <p className="text-3xl font-extrabold mt-1">{calls.length}</p>
        </div>
        <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-5">
          <p className="text-[11px] uppercase tracking-wider text-gray-500">Revenue Rescued</p>
          <p className="text-3xl font-extrabold text-emerald-400 mt-1">
            ${savedRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-5">
          <p className="text-[11px] uppercase tracking-wider text-gray-500">AI Receptionist Status</p>
          <p className="text-sm font-bold text-cyan-400 mt-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            24/7 Missed-Call Text-Back Armed
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Log / Simulate Call Form */}
        <div className="lg:col-span-4 bg-white/[0.02] border border-white/10 rounded-3xl p-6 h-fit">
          <div className="flex items-center gap-2 mb-1">
            <Bot size={18} className="text-cyan-400" />
            <h2 className="text-lg font-bold">Log AI / Missed Call</h2>
          </div>
          <p className="text-xs text-gray-400 mb-5">
            Record an after-hours booking or missed-call SMS recovery.
          </p>

          <form
            action={async (formData) => {
              await logVoiceCall(formData);
              onToast('Call logged to Voice Ledger');
            }}
            className="space-y-3"
          >
            <input
              name="caller_name"
              required
              placeholder="Caller Name (e.g. Marcus Reed)"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
            <input
              name="caller_phone"
              required
              placeholder="Caller Phone (e.g. +1 516-555-0144)"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                name="call_type"
                className="bg-black/50 border border-white/10 rounded-xl px-3 py-3 text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="After-Hours AI">After-Hours AI</option>
                <option value="Missed Call Text-Back">Missed Call Text-Back</option>
                <option value="Reservation Booked">Reservation Booked</option>
              </select>
              <input
                name="estimated_value"
                type="number"
                step="0.01"
                min="0"
                placeholder="Est. Value ($)"
                className="bg-black/50 border border-white/10 rounded-xl px-3 py-3 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <textarea
              name="transcript"
              rows={3}
              placeholder="AI summary / transcript (e.g. Requested table for 4 at 7:30 PM; AI booked & texted confirmation)..."
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold py-3 rounded-xl text-sm cursor-pointer"
            >
              Save Call Record
            </button>
          </form>
        </div>

        {/* Call Feed */}
        <div className="lg:col-span-8 bg-white/[0.02] border border-white/10 rounded-3xl p-6 space-y-3">
          <h2 className="text-lg font-bold mb-2">Recent Voice & Recovery Logs</h2>
          {calls.length === 0 ? (
            <div className="text-center py-12 bg-black/40 border border-white/5 rounded-2xl text-xs text-gray-500">
              No calls logged yet. Add a test after-hours call on the left.
            </div>
          ) : (
            calls.map((call) => (
              <div
                key={call.id}
                className="bg-black/40 border border-white/10 rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {call.call_type === 'Missed Call Text-Back' ? (
                      <PhoneMissed size={16} className="text-amber-400" />
                    ) : (
                      <PhoneCall size={16} className="text-cyan-400" />
                    )}
                    <span className="font-bold text-sm text-white">{call.caller_name}</span>
                    <span className="text-xs text-gray-500 font-mono">{call.caller_phone}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      ${call.estimated_value.toFixed(2)}
                    </span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      {call.status}
                    </span>
                    <button
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          await updateCallStatus(
                            call.id,
                            call.status === 'Booked' ? 'Recovered' : 'Booked'
                          );
                          onToast('Call status updated');
                        })
                      }
                      className="p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded-lg cursor-pointer"
                      title="Toggle Booked / Recovered"
                    >
                      <CheckCircle2 size={15} />
                    </button>
                    <button
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          await deleteCallLog(call.id);
                          onToast('Call log removed', 'red');
                        })
                      }
                      className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {call.transcript && (
                  <p className="text-xs text-gray-400 bg-white/[0.02] border border-white/5 rounded-xl p-3">
                    &quot;{call.transcript}&quot;
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 3. COMPETITOR RADAR & YIELD ENGINE ==================== */
export function MarketRadarView({
  competitors,
  businessName,
  onToast,
}: {
  competitors: CRMCompetitor[];
  businessName: string;
  onToast: (msg: string, tone?: 'cyan' | 'red') => void;
}) {
  const [trafficHour, setTrafficHour] = useState(15);
  const [isPending, startTransition] = useTransition();
  const isPeak = trafficHour >= 18 || trafficHour <= 13;

  return (
    <div className="space-y-6">
      {/* Contextual Dynamic Yield Optimizer Bar */}
      <div className="bg-gradient-to-r from-cyan-500/10 via-white/[0.02] to-amber-500/10 border border-white/10 rounded-3xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-1.5">
              <Zap size={12} />
              Contextual Dynamic Yield Engine
            </span>
            <h2 className="text-lg font-bold mt-0.5">Peak vs. Off-Peak Surge Control</h2>
          </div>
          <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-black/60 border border-white/10 text-cyan-300 w-fit">
            Simulated Hour: {trafficHour > 12 ? `${trafficHour - 12}:00 PM` : `${trafficHour}:00 AM`} (
            {isPeak ? 'Peak Rush' : 'Off-Peak Lull'})
          </span>
        </div>

        <input
          type="range"
          min="10"
          max="22"
          value={trafficHour}
          onChange={(e) => setTrafficHour(Number(e.target.value))}
          className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 mb-4"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-gray-300">
            {isPeak
              ? `Peak capacity detected at ${businessName}. AI switches to a VIP Priority Seating perk instead of discounting.`
              : `Slow afternoon lull detected. AI recommends a 20% Happy Hour Flash SMS to fill empty seats.`}
          </p>
          <button
            onClick={() =>
              onToast(
                isPeak
                  ? 'Peak VIP Priority Pass pulse queued!'
                  : 'Off-Peak Happy Hour Flash Discount queued!'
              )
            }
            className={`px-5 py-3 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer transition-all ${
              isPeak
                ? 'bg-amber-400 hover:bg-amber-300 text-black'
                : 'bg-cyan-500 hover:bg-cyan-400 text-black'
            }`}
          >
            {isPeak ? 'Trigger Peak VIP Pass' : 'Broadcast Off-Peak Flash Deal'}
          </button>
        </div>
      </div>

      {/* Competitor Intelligence Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white/[0.02] border border-white/10 rounded-3xl p-6 h-fit">
          <div className="flex items-center gap-2 mb-1">
            <Radar size={18} className="text-orange-400" />
            <h2 className="text-lg font-bold">Track Local Rival</h2>
          </div>
          <p className="text-xs text-gray-400 mb-5">
            Log a competitor price drop or promo to generate an AI counter-play.
          </p>

          <form
            action={async (formData) => {
              await addCompetitorIntel(formData);
              onToast('Competitor tracked & AI counter-play generated');
            }}
            className="space-y-3"
          >
            <input
              name="competitor_name"
              required
              placeholder="Competitor Name (e.g. Daily Grind Cafe)"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500"
            />
            <select
              name="threat_level"
              defaultValue="Medium"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-orange-500"
            >
              <option value="High">High Threat</option>
              <option value="Medium">Medium Threat</option>
              <option value="Low">Low Threat</option>
            </select>
            <textarea
              name="latest_move"
              required
              rows={3}
              placeholder="What changed? (e.g. Dropped cold brew price by $0.75 and launched IG ads)"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-400 text-black font-extrabold py-3 rounded-xl text-sm cursor-pointer"
            >
              <Plus size={15} />
              <span>Add to Radar</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 bg-white/[0.02] border border-white/10 rounded-3xl p-6 space-y-3">
          <h2 className="text-lg font-bold mb-2">Active Competitor Radar ({competitors.length})</h2>
          {competitors.length === 0 ? (
            <div className="text-center py-12 bg-black/40 border border-white/5 rounded-2xl text-xs text-gray-500">
              No local rivals tracked yet. Add one on the left to generate counter-strategies.
            </div>
          ) : (
            competitors.map((comp) => (
              <div
                key={comp.id}
                className="bg-black/40 border border-white/10 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-sm text-white">{comp.competitor_name}</span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        comp.threat_level === 'High'
                          ? 'bg-red-500/20 text-red-300'
                          : comp.threat_level === 'Medium'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {comp.threat_level} Threat
                    </span>
                  </div>
                  <button
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        await deleteCompetitorIntel(comp.id);
                        onToast('Removed from radar', 'red');
                      })
                    }
                    className="p-1.5 text-gray-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <p className="text-xs text-gray-300">{comp.latest_move}</p>

                {comp.ai_counter && (
                  <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/25 text-xs text-orange-200 flex items-start gap-2">
                    <Sparkles size={14} className="text-orange-400 shrink-0 mt-0.5" />
                    <span>{comp.ai_counter}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}