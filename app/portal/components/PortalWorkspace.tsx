'use client';

import { useState, useTransition, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Star,
  Utensils,
  LogOut,
  Search,
  Send,
  Plus,
  Sparkles,
  X,
  CheckCircle2,
  Clock,
  Trash2,
  ExternalLink,
  TrendingUp,
  ShieldCheck,
  Zap,
  DollarSign,
  Menu,
  ChevronRight,
  Copy,
  Check,
  Briefcase,
  CheckSquare,
  Settings,
  Download,
  Upload,
  Edit3,
  Award,
  PhoneCall,
  Radar,
  Sun,
  Moon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import NetaviseLogo from '../../components/NetaviseLogo';
import { usePortalTheme } from './PortalThemeProvider';
import CustomerEditDrawer, {
  calculateHealthScore,
  type CRMCustomer,
  type CRMActivity,
} from './CustomerEditDrawer';
import {
  PipelineView,
  TasksView,
  SettingsView,
  type CRMDeal,
  type CRMTask,
  type WorkspaceSettingsData,
} from './PipelineAndTasksView';
import {
  SmsInboxView,
  VoiceLedgerView,
  MarketRadarView,
  type CRMMessage,
  type CRMCallLog,
  type CRMCompetitor,
} from './Wave2Modules';
import {
  addCustomer,
  bulkUpdateCustomerStatus,
  bulkDeleteCustomers,
  importCustomersBulk,
  logQuickWinBackSms,
  launchSmsCampaign,
  toggleReviewResolved,
  addMenuItem,
  deleteMenuItem,
} from '../actions';

type Review = {
  id: string;
  rating: number;
  feedback: string;
  resolved: boolean;
  created_at: string;
};

type MenuItem = {
  id: string;
  item_name: string;
  price: number;
};

type Campaign = {
  id: string;
  campaign_name: string;
  target_segment: string;
  message_body: string;
  recipient_count: number;
  status: string;
  created_at: string;
};

interface WorkspaceProps {
  businessName: string;
  workspaceId: string;
  ownerEmail: string;
  customers: CRMCustomer[];
  activities: CRMActivity[];
  reviews: Review[];
  menuItems: MenuItem[];
  campaigns: Campaign[];
  deals: CRMDeal[];
  tasks: CRMTask[];
  messages: CRMMessage[];
  calls: CRMCallLog[];
  competitors: CRMCompetitor[];
  settings: WorkspaceSettingsData;
}

type TabId =
  | 'pulse'
  | 'crm'
  | 'pipeline'
  | 'tasks'
  | 'inbox'
  | 'voice'
  | 'radar'
  | 'reviews'
  | 'sms'
  | 'menu'
  | 'settings';

const CHART_SERIES = {
  '7D': {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    values: [420, 510, 480, 690, 840, 1120, 980],
    delta: '+18.4%',
    subtitle: 'Direct orders & win-backs (Last 7 Days)',
  },
  '30D': {
    labels: ['W1', 'W2', 'W3', 'W4'],
    values: [2450, 3180, 3890, 4620],
    delta: '+34.2%',
    subtitle: 'Direct orders & win-backs (Last 30 Days)',
  },
  '90D': {
    labels: ['Month 1', 'Month 2', 'Month 3'],
    values: [9200, 13400, 18950],
    delta: '+105.9%',
    subtitle: 'Cumulative recaptured volume (90 Days)',
  },
} as const;

export default function PortalWorkspace({
  businessName,
  workspaceId,
  ownerEmail,
  customers,
  activities,
  reviews,
  menuItems,
  campaigns,
  deals,
  tasks,
  messages,
  calls,
  competitors,
  settings,
}: WorkspaceProps) {
  const { isDark, toggleTheme, soundEnabled, toggleSound, playSound } = usePortalTheme();

  const [activeTab, setActiveTab] = useState<TabId>('pulse');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // CRM State
  const [searchQuery, setSearchQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<string>('All');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // Pulse Chart State
  const [timeframe, setTimeframe] = useState<keyof typeof CHART_SERIES>('30D');

  // SMS Preview & Automation Toggles
  const [smsPreviewText, setSmsPreviewText] = useState(
    `Hey! We miss you at ${businessName}. Show this text today for 15% off your order!`
  );
  const [automations, setAutomations] = useState({
    winback14d: settings.auto_winback,
    vipReward: settings.auto_vip,
    tuesdaySurge: settings.auto_surge,
  });

  // Review Copy Link State
  const [copiedLink, setCopiedLink] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'open' | 'resolved'>('all');

  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ text: string; tone?: 'cyan' | 'red' } | null>(null);

  const showToast = (text: string, tone: 'cyan' | 'red' = 'cyan') => {
    playSound(tone === 'red' ? 'alert' : 'success');
    setToast({ text, tone });
    setTimeout(() => setToast(null), 3200);
  };

  async function handleSignOut() {
    playSound('click');
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = '/';
    }
  }

  // Theme surface palette
  const surface = {
    page: isDark ? 'bg-[#050505] text-white' : 'bg-slate-100 text-slate-900',
    sidebar: isDark ? 'bg-[#08080a] border-white/10' : 'bg-white border-slate-200',
    header: isDark
      ? 'bg-[#050505]/85 backdrop-blur-xl border-white/10'
      : 'bg-white/85 backdrop-blur-xl border-slate-200',
    card: isDark
      ? 'bg-white/[0.02] border-white/10'
      : 'bg-white border-slate-200/90 shadow-sm',
    subtleCard: isDark
      ? 'bg-black/40 border-white/10'
      : 'bg-slate-50 border-slate-200',
    input: isDark
      ? 'bg-black/60 border-white/10 text-white placeholder-gray-500 focus:border-cyan-500'
      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-cyan-600',
    mutedText: isDark ? 'text-gray-400' : 'text-slate-600',
    faintText: isDark ? 'text-gray-500' : 'text-slate-500',
    hoverRow: isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50',
  };

  // Derived metrics
  const vipCount = customers.filter((c) => c.status === 'VIP').length;
  const atRiskCount = customers.filter((c) => c.status === 'At-Risk').length;
  const totalTrackedSpend = customers.reduce((sum, c) => sum + c.total_spent, 0);
  const openReviewsCount = reviews.filter((r) => !r.resolved).length;
  const openTasksCount = tasks.filter((t) => !t.completed).length;
  const pipelineTotal = deals.reduce((sum, d) => sum + d.value, 0);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || null;
  const selectedCustomerActivities = activities.filter(
    (a) => a.customer_id === selectedCustomerId
  );

  const filteredCustomers = customers.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      c.full_name.toLowerCase().includes(q) ||
      (c.phone ?? '').toLowerCase().includes(q) ||
      (c.email ?? '').toLowerCase().includes(q) ||
      c.tags.toLowerCase().includes(q);
    const matchesSeg = segmentFilter === 'All' || c.status === segmentFilter;
    return matchesQuery && matchesSeg;
  });

  const filteredReviews = reviews.filter((r) => {
    if (reviewFilter === 'open') return !r.resolved;
    if (reviewFilter === 'resolved') return r.resolved;
    return true;
  });

  const allFilteredSelected =
    filteredCustomers.length > 0 &&
    filteredCustomers.every((c) => selectedIds.includes(c.id));

  const toggleSelectAll = () => {
    playSound('click');
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCustomers.map((c) => c.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    playSound('click');
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportCsv = () => {
    if (customers.length === 0) {
      showToast('No customers to export yet.', 'red');
      return;
    }
    const headers = [
      'full_name',
      'phone',
      'email',
      'status',
      'visit_count',
      'total_spent',
      'loyalty_points',
      'tags',
      'source',
    ];
    const escapeCell = (val: string | number | null) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const csvRows = [
      headers.join(','),
      ...customers.map((c) =>
        [
          c.full_name,
          c.phone ?? '',
          c.email ?? '',
          c.status,
          c.visit_count,
          c.total_spent.toFixed(2),
          c.loyalty_points,
          c.tags,
          c.source,
        ]
          .map(escapeCell)
          .join(',')
      ),
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspaceId}-customers.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${customers.length} customers to CSV`);
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length < 2) {
        showToast('CSV must include a header row and at least 1 customer.', 'red');
        return;
      }

      const headers = lines[0]
        .split(',')
        .map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());

      const nameIdx = headers.findIndex((h) => h === 'full_name' || h === 'name');
      const phoneIdx = headers.findIndex((h) => h === 'phone' || h === 'mobile');
      const emailIdx = headers.findIndex((h) => h === 'email');
      const statusIdx = headers.findIndex((h) => h === 'status' || h === 'segment');
      const spendIdx = headers.findIndex((h) => h === 'total_spent' || h === 'spend');
      const tagsIdx = headers.findIndex((h) => h === 'tags');

      if (nameIdx === -1) {
        showToast('CSV header must include a "full_name" or "name" column.', 'red');
        return;
      }

      const parsedRows = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        return {
          full_name: cols[nameIdx] || '',
          phone: phoneIdx >= 0 ? cols[phoneIdx] : undefined,
          email: emailIdx >= 0 ? cols[emailIdx] : undefined,
          status: statusIdx >= 0 ? cols[statusIdx] : 'Active',
          total_spent: spendIdx >= 0 ? Number(cols[spendIdx] || 0) : 0,
          tags: tagsIdx >= 0 ? cols[tagsIdx] : 'CSV Import',
        };
      });

      startTransition(async () => {
        const result = await importCustomersBulk(parsedRows);
        showToast(`Imported ${result.imported} customers into Neon CRM`);
      });
    } catch {
      showToast('Failed to parse CSV file.', 'red');
    } finally {
      if (csvInputRef.current) csvInputRef.current.value = '';
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'VIP':
        return isDark
          ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
          : 'bg-violet-100 text-violet-800 border-violet-300';
      case 'At-Risk':
        return isDark
          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
          : 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Needs Follow-Up':
        return isDark
          ? 'bg-red-500/15 text-red-300 border-red-500/30'
          : 'bg-red-100 text-red-800 border-red-300';
      default:
        return isDark
          ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
          : 'bg-cyan-100 text-cyan-800 border-cyan-300';
    }
  };

  const navItems: {
    id: TabId;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    alert?: boolean;
  }[] = [
    { id: 'pulse', label: 'Command Pulse', icon: LayoutDashboard },
    { id: 'crm', label: 'Customers CRM', icon: Users, badge: customers.length },
    { id: 'pipeline', label: 'Deals Pipeline', icon: Briefcase, badge: deals.length || undefined },
    {
      id: 'tasks',
      label: 'Follow-Up Tasks',
      icon: CheckSquare,
      badge: openTasksCount > 0 ? openTasksCount : undefined,
    },
    { id: 'inbox', label: '2-Way SMS Inbox', icon: MessageSquare, badge: messages.length || undefined },
    { id: 'voice', label: 'Voice & Calls', icon: PhoneCall, badge: calls.length || undefined },
    { id: 'radar', label: 'Radar & Yield', icon: Radar, badge: competitors.length || undefined },
    {
      id: 'reviews',
      label: 'Reputation Defense',
      icon: Star,
      badge: openReviewsCount > 0 ? openReviewsCount : undefined,
      alert: openReviewsCount > 0,
    },
    {
      id: 'sms',
      label: 'Retention & SMS',
      icon: Sparkles,
      badge: campaigns.length || undefined,
    },
    {
      id: 'menu',
      label: 'Catalog & Menu',
      icon: Utensils,
      badge: menuItems.length || undefined,
    },
    { id: 'settings', label: 'Workspace Settings', icon: Settings },
  ];

  const activeSeries = CHART_SERIES[timeframe];
  const maxVal = Math.max(...activeSeries.values);
  const chartPoints = activeSeries.values.map((val, idx) => {
    const x = 40 + (idx / (activeSeries.values.length - 1)) * 520;
    const y = 170 - (val / maxVal) * 130;
    return { x, y, val, label: activeSeries.labels[idx] };
  });
  const linePath = chartPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');
  const areaPath = `${linePath} L ${chartPoints[chartPoints.length - 1].x} 190 L ${chartPoints[0].x} 190 Z`;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className={`p-6 border-b ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
        <Link href="/" onClick={() => playSound('click')} className="inline-block">
          <NetaviseLogo />
        </Link>
        <div className={`mt-5 p-3.5 rounded-2xl border ${surface.subtleCard}`}>
          <div className="flex items-center justify-between">
            <span
              className={`text-[10px] uppercase tracking-widest font-bold flex items-center gap-1.5 ${
                isDark ? 'text-cyan-400' : 'text-cyan-700'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Active Hub
            </span>
            <span className={`text-[10px] font-mono ${surface.faintText}`}>{workspaceId}</span>
          </div>
          <p className="font-bold text-sm mt-1 truncate">{businessName}</p>
          <p className={`text-[11px] truncate ${surface.faintText}`}>{ownerEmail}</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <p className={`px-3 pb-2 text-[10px] font-bold uppercase tracking-widest ${surface.faintText}`}>
          Operating Modules
        </p>
        {navItems.map(({ id, label, icon: Icon, badge, alert }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => {
                playSound('click');
                setActiveTab(id);
                setMobileNavOpen(false);
              }}
              className={`relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                isActive
                  ? isDark
                    ? 'text-cyan-300'
                    : 'text-cyan-900'
                  : `${surface.mutedText} ${isDark ? 'hover:text-white' : 'hover:text-slate-900'}`
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="activePortalTab"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className={`absolute inset-0 rounded-xl border -z-0 ${
                    isDark
                      ? 'bg-cyan-500/15 border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.12)]'
                      : 'bg-cyan-500/15 border-cyan-500/35'
                  }`}
                />
              )}
              <span className="relative z-10 flex items-center gap-3">
                <Icon
                  size={16}
                  className={isActive ? (isDark ? 'text-cyan-400' : 'text-cyan-700') : surface.faintText}
                />
                <span>{label}</span>
              </span>
              {badge !== undefined && (
                <span
                  className={`relative z-10 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    alert
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : isActive
                      ? isDark
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'bg-cyan-600/15 text-cyan-900'
                      : isDark
                      ? 'bg-white/10 text-gray-400'
                      : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Controls: Back to Site & Sign Out */}
      <div className={`p-4 border-t space-y-2 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
        <Link
          href="/"
          onClick={() => playSound('click')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
            surface.mutedText
          } ${isDark ? 'hover:text-white hover:bg-white/5' : 'hover:text-slate-900 hover:bg-slate-100'}`}
        >
          <span className="flex items-center gap-2.5">
            <ExternalLink size={15} />
            <span>Back to Website</span>
          </span>
          <ChevronRight size={14} />
        </Link>

        <button
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all cursor-pointer"
        >
          <LogOut size={15} />
          <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 flex ${surface.page}`}>
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className={`fixed bottom-6 right-6 z-[120] font-bold text-xs px-4 py-3 rounded-xl shadow-2xl border ${
              toast.tone === 'red'
                ? 'bg-red-500/20 border-red-500/40 text-red-200 backdrop-blur-xl'
                : 'bg-cyan-500 text-black border-cyan-300'
            }`}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 border-r z-30 transition-colors duration-300 ${surface.sidebar}`}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Navigation */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-[100] lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className={`relative w-72 max-w-[85vw] border-r h-full z-10 ${surface.sidebar}`}
            >
              <button
                onClick={() => setMobileNavOpen(false)}
                className={`absolute top-5 right-4 p-2 ${surface.mutedText}`}
              >
                <X size={20} />
              </button>
              {renderSidebarContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        {/* Sticky Top Command Bar */}
        <header
          className={`sticky top-0 z-20 border-b px-5 md:px-8 py-4 flex items-center justify-between gap-3 transition-colors duration-300 ${surface.header}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => {
                playSound('click');
                setMobileNavOpen(true);
              }}
              className={`lg:hidden p-2 rounded-xl border ${surface.subtleCard}`}
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg md:text-xl font-extrabold tracking-tight truncate">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className={`text-xs hidden sm:block truncate ${surface.faintText}`}>
                {businessName} • Multi-Tenant Operating Hub
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Theme Toggle */}
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${surface.subtleCard} ${
                isDark ? 'text-amber-300 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </motion.button>

            {/* Sound Effects Toggle */}
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={toggleSound}
              title={soundEnabled ? 'Mute UI Sounds' : 'Enable UI Sounds'}
              aria-label={soundEnabled ? 'Mute UI Sounds' : 'Enable UI Sounds'}
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${surface.subtleCard} ${
                soundEnabled
                  ? isDark
                    ? 'text-cyan-400 hover:bg-white/10'
                    : 'text-cyan-700 hover:bg-slate-200/70'
                  : `${surface.faintText} hover:opacity-80`
              }`}
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                playSound('click');
                setAddModalOpen(true);
              }}
              className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs px-3.5 sm:px-4 py-2.5 rounded-xl transition-colors shadow-[0_0_20px_rgba(6,182,212,0.25)] cursor-pointer"
            >
              <Plus size={15} />
              <span className="hidden sm:inline">Add Customer</span>
            </motion.button>

            <button
              onClick={handleSignOut}
              disabled={signingOut}
              title="Sign Out"
              className={`flex items-center gap-1.5 border text-xs font-semibold px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-red-500/15 border-white/10 hover:border-red-500/30 text-gray-300 hover:text-red-300'
                  : 'bg-white hover:bg-red-50 border-slate-200 hover:border-red-300 text-slate-700 hover:text-red-700'
              }`}
            >
              <LogOut size={14} />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-5 md:p-8 max-w-7xl w-full mx-auto">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
          >
            {/* ==================== TAB 1: COMMAND PULSE ==================== */}
            {activeTab === 'pulse' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className={`border rounded-3xl p-5 hover:border-cyan-500/35 transition-colors ${surface.card}`}>
                    <div className={`flex items-center justify-between text-xs mb-3 ${surface.mutedText}`}>
                      <span className="uppercase tracking-wider font-semibold">Owned Contacts</span>
                      <Users size={16} className="text-cyan-400" />
                    </div>
                    <p className="font-mono text-3xl font-extrabold">{customers.length}</p>
                    <p className={`text-xs mt-1.5 ${isDark ? 'text-cyan-400' : 'text-cyan-700'}`}>
                      {vipCount} VIP regulars unlocked
                    </p>
                  </div>

                  <div className={`border rounded-3xl p-5 hover:border-emerald-500/35 transition-colors ${surface.card}`}>
                    <div className={`flex items-center justify-between text-xs mb-3 ${surface.mutedText}`}>
                      <span className="uppercase tracking-wider font-semibold">Tracked LTV + Pipeline</span>
                      <DollarSign size={16} className="text-emerald-400" />
                    </div>
                    <p
                      className={`font-mono text-3xl font-extrabold ${
                        isDark ? 'text-emerald-400' : 'text-emerald-700'
                      }`}
                    >
                      $
                      {(totalTrackedSpend + pipelineTotal).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                    <p className={`text-xs mt-1.5 ${surface.faintText}`}>
                      ${pipelineTotal.toLocaleString()} in active deals
                    </p>
                  </div>

                  <div className={`border rounded-3xl p-5 hover:border-amber-500/35 transition-colors ${surface.card}`}>
                    <div className={`flex items-center justify-between text-xs mb-3 ${surface.mutedText}`}>
                      <span className="uppercase tracking-wider font-semibold">At-Risk Regulars</span>
                      <Zap size={16} className="text-amber-400" />
                    </div>
                    <p
                      className={`font-mono text-3xl font-extrabold ${
                        isDark ? 'text-amber-400' : 'text-amber-700'
                      }`}
                    >
                      {atRiskCount}
                    </p>
                    <button
                      onClick={() => {
                        playSound('click');
                        setSegmentFilter('At-Risk');
                        setActiveTab('crm');
                      }}
                      className={`text-xs mt-1.5 underline cursor-pointer ${
                        isDark ? 'text-amber-300/80 hover:text-amber-300' : 'text-amber-800 hover:text-amber-900'
                      }`}
                    >
                      Trigger win-backs →
                    </button>
                  </div>

                  <div className={`border rounded-3xl p-5 hover:border-violet-500/35 transition-colors ${surface.card}`}>
                    <div className={`flex items-center justify-between text-xs mb-3 ${surface.mutedText}`}>
                      <span className="uppercase tracking-wider font-semibold">Review Defense</span>
                      <ShieldCheck size={16} className="text-violet-400" />
                    </div>
                    <p className="font-mono text-3xl font-extrabold">{reviews.length}</p>
                    <p className={`text-xs mt-1.5 ${surface.mutedText}`}>
                      {openReviewsCount === 0 ? (
                        <span className={isDark ? 'text-emerald-400' : 'text-emerald-700'}>
                          All feedback resolved
                        </span>
                      ) : (
                        <span className="text-red-400">{openReviewsCount} awaiting follow-up</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                  <div className={`xl:col-span-8 border rounded-3xl p-6 ${surface.card}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div>
                        <div className="flex items-center gap-2">
                          <TrendingUp size={16} className="text-cyan-400" />
                          <h2 className="font-bold text-base">Revenue Recapture Trajectory</h2>
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            {activeSeries.delta}
                          </span>
                        </div>
                        <p className={`text-xs mt-1 ${surface.faintText}`}>{activeSeries.subtitle}</p>
                      </div>

                      <div className={`flex gap-1 border p-1 rounded-xl w-fit ${surface.subtleCard}`}>
                        {(['7D', '30D', '90D'] as const).map((tf) => (
                          <button
                            key={tf}
                            onClick={() => {
                              playSound('click');
                              setTimeframe(tf);
                            }}
                            className={`font-mono px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              timeframe === tf
                                ? 'bg-cyan-500 text-black'
                                : `${surface.mutedText} hover:opacity-80`
                            }`}
                          >
                            {tf}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="w-full overflow-hidden">
                      <svg viewBox="0 0 600 215" className="w-full h-56">
                        <defs>
                          <linearGradient id="pulseFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.32" />
                            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                          </linearGradient>
                        </defs>

                        {[40, 90, 140, 190].map((y) => (
                          <line
                            key={y}
                            x1="25"
                            y1={y}
                            x2="575"
                            y2={y}
                            stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)'}
                            strokeDasharray="4 4"
                          />
                        ))}

                        <motion.path
                          key={`area-${timeframe}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.45 }}
                          d={areaPath}
                          fill="url(#pulseFill)"
                        />

                        <motion.path
                          key={`line-${timeframe}`}
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.7, ease: 'easeOut' }}
                          d={linePath}
                          fill="none"
                          stroke="#06b6d4"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        {chartPoints.map((pt) => (
                          <g key={pt.label}>
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r="5"
                              fill={isDark ? '#050505' : '#ffffff'}
                              stroke="#06b6d4"
                              strokeWidth="2.5"
                            />
                            <text
                              x={pt.x}
                              y={pt.y - 12}
                              textAnchor="middle"
                              fill={isDark ? '#9ca3af' : '#475569'}
                              fontSize="10"
                              fontFamily="var(--font-mono), monospace"
                            >
                              ${pt.val.toLocaleString()}
                            </text>
                            <text
                              x={pt.x}
                              y="208"
                              textAnchor="middle"
                              fill={isDark ? '#6b7280' : '#64748b'}
                              fontSize="11"
                            >
                              {pt.label}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>

                    <div
                      className={`mt-4 pt-4 border-t flex flex-wrap gap-2.5 ${
                        isDark ? 'border-white/10' : 'border-slate-200'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Review Router Armed
                      </span>
                      <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-500 text-xs font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        {settings.winback_days}-Day SMS Loop {settings.auto_winback ? 'Active' : 'Paused'}
                      </span>
                      <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                        {openTasksCount} Open Follow-Up Tasks
                      </span>
                    </div>
                  </div>

                  <div className={`xl:col-span-4 border rounded-3xl p-6 flex flex-col ${surface.card}`}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-bold text-base">Live CRM Feed</h2>
                      <Clock size={15} className={surface.faintText} />
                    </div>

                    <div className="space-y-3 flex-1 overflow-y-auto max-h-[320px] pr-1">
                      {activities.length === 0 ? (
                        <div className={`text-center py-12 border rounded-2xl text-xs ${surface.subtleCard} ${surface.faintText}`}>
                          Add a customer or send a win-back SMS to populate live CRM activity.
                        </div>
                      ) : (
                        activities.slice(0, 12).map((act) => (
                          <div
                            key={act.id}
                            className={`p-3.5 rounded-2xl border transition-colors ${surface.subtleCard}`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-bold truncate">{act.customer_name}</span>
                              <span className={`text-[10px] font-mono shrink-0 ${surface.faintText}`}>
                                {formatDate(act.created_at)}
                              </span>
                            </div>
                            <p className={`text-xs leading-relaxed ${surface.mutedText}`}>
                              {act.summary}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 2: CUSTOMERS CRM ==================== */}
            {activeTab === 'crm' && (
              <div className="space-y-5">
                <div className={`flex flex-col xl:flex-row gap-3 justify-between border p-4 rounded-2xl ${surface.card}`}>
                  <div className="relative flex-1 max-w-md">
                    <Search
                      className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${surface.faintText}`}
                      size={16}
                    />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, phone, email, or tags..."
                      className={`w-full border rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none ${surface.input}`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {['All', 'Active', 'VIP', 'At-Risk', 'Needs Follow-Up'].map((seg) => (
                      <button
                        key={seg}
                        onClick={() => {
                          playSound('click');
                          setSegmentFilter(seg);
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          segmentFilter === seg
                            ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400'
                            : `${surface.subtleCard} ${surface.mutedText}`
                        }`}
                      >
                        {seg}
                      </button>
                    ))}

                    <div className={`h-5 w-px mx-1 hidden sm:block ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />

                    <input
                      ref={csvInputRef}
                      type="file"
                      accept=".csv"
                      onChange={handleImportCsv}
                      className="hidden"
                    />
                    <button
                      onClick={() => {
                        playSound('click');
                        csvInputRef.current?.click();
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${surface.subtleCard} ${surface.mutedText}`}
                    >
                      <Upload size={13} />
                      <span>Import CSV</span>
                    </button>
                    <button
                      onClick={handleExportCsv}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${surface.subtleCard} ${surface.mutedText}`}
                    >
                      <Download size={13} />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {selectedIds.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="bg-cyan-500/10 border border-cyan-500/30 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <span className="text-xs font-bold text-cyan-400">
                        {selectedIds.length} customer{selectedIds.length === 1 ? '' : 's'} selected
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await bulkUpdateCustomerStatus(selectedIds, 'VIP');
                              setSelectedIds([]);
                              showToast('Moved selected customers to VIP');
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-violet-300 text-xs font-bold cursor-pointer"
                        >
                          Mark VIP
                        </button>
                        <button
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await bulkUpdateCustomerStatus(selectedIds, 'At-Risk');
                              setSelectedIds([]);
                              showToast('Moved selected customers to At-Risk');
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer"
                        >
                          Mark At-Risk
                        </button>
                        <button
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await bulkDeleteCustomers(selectedIds);
                              setSelectedIds([]);
                              showToast('Deleted selected customers', 'red');
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 text-xs font-bold cursor-pointer"
                        >
                          Delete Selected
                        </button>
                        <button
                          onClick={() => setSelectedIds([])}
                          className={`px-2.5 py-1.5 text-xs cursor-pointer ${surface.mutedText}`}
                        >
                          Clear
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className={`border rounded-3xl overflow-hidden ${surface.card}`}>
                  {filteredCustomers.length === 0 ? (
                    <div className="text-center py-16 px-6">
                      <Users size={32} className={`mx-auto mb-3 ${surface.faintText}`} />
                      <p className="text-sm font-semibold">No matching customers</p>
                      <p className={`text-xs mt-1 mb-5 ${surface.faintText}`}>
                        Add your first walk-in, VIP, or import a CSV list to activate retention tracking.
                      </p>
                      <button
                        onClick={() => {
                          playSound('click');
                          setAddModalOpen(true);
                        }}
                        className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer"
                      >
                        + Add Customer
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr
                            className={`border-b text-[11px] uppercase tracking-wider ${surface.faintText} ${
                              isDark ? 'border-white/10 bg-black/30' : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <th className="py-3.5 pl-5 pr-2 w-10">
                              <input
                                type="checkbox"
                                checked={allFilteredSelected}
                                onChange={toggleSelectAll}
                                className="accent-cyan-500 w-4 h-4 cursor-pointer"
                              />
                            </th>
                            <th className="py-3.5 px-4">Customer</th>
                            <th className="py-3.5 px-4">Segment</th>
                            <th className="py-3.5 px-4">AI Health</th>
                            <th className="py-3.5 px-4">Visits / Pts</th>
                            <th className="py-3.5 px-4">Lifetime LTV</th>
                            <th className="py-3.5 px-5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y text-sm ${isDark ? 'divide-white/5' : 'divide-slate-100'}`}>
                          {filteredCustomers.map((c) => {
                            const health = calculateHealthScore(c);
                            const isChecked = selectedIds.includes(c.id);
                            return (
                              <tr
                                key={c.id}
                                onClick={() => {
                                  playSound('click');
                                  setSelectedCustomerId(c.id);
                                }}
                                className={`${surface.hoverRow} transition-colors cursor-pointer group ${
                                  isChecked ? 'bg-cyan-500/[0.06]' : ''
                                }`}
                              >
                                <td
                                  className="py-4 pl-5 pr-2"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleSelectOne(c.id)}
                                    className="accent-cyan-500 w-4 h-4 cursor-pointer"
                                  />
                                </td>
                                <td className="py-4 px-4">
                                  <p className="font-bold group-hover:text-cyan-400 transition-colors">
                                    {c.full_name}
                                  </p>
                                  <p className={`text-xs ${surface.faintText}`}>
                                    {c.phone || 'No phone'} • {c.email || 'No email'}
                                  </p>
                                </td>
                                <td className="py-4 px-4">
                                  <span
                                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${statusBadge(
                                      c.status
                                    )}`}
                                  >
                                    {c.status}
                                  </span>
                                </td>
                                <td className="py-4 px-4">
                                  <span
                                    className={`font-mono text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                      health.score >= 75
                                        ? 'bg-emerald-500/15 text-emerald-400'
                                        : health.score >= 45
                                        ? 'bg-amber-500/15 text-amber-400'
                                        : 'bg-red-500/15 text-red-400'
                                    }`}
                                  >
                                    {health.score}/100
                                  </span>
                                </td>
                                <td className={`py-4 px-4 font-mono text-xs ${surface.mutedText}`}>
                                  <span>{c.visit_count} visits</span>
                                  <span className="text-violet-400 flex items-center gap-1 mt-0.5">
                                    <Award size={11} />
                                    {c.loyalty_points} pts
                                  </span>
                                </td>
                                <td
                                  className={`py-4 px-4 font-mono font-semibold ${
                                    isDark ? 'text-emerald-400' : 'text-emerald-700'
                                  }`}
                                >
                                  ${c.total_spent.toFixed(2)}
                                </td>
                                <td
                                  className="py-4 px-5 text-right"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      disabled={isPending}
                                      onClick={() =>
                                        startTransition(async () => {
                                          await logQuickWinBackSms(
                                            c.id,
                                            `Hey ${c.full_name}! We miss you at ${businessName} — show this text for 15% off today.`
                                          );
                                          showToast(`Win-back SMS logged for ${c.full_name}`);
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 bg-cyan-500/15 hover:bg-cyan-500 text-cyan-400 hover:text-black border border-cyan-500/30 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                                    >
                                      <Send size={12} />
                                      <span>Win-Back</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        playSound('click');
                                        setSelectedCustomerId(c.id);
                                      }}
                                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${surface.subtleCard}`}
                                    >
                                      <Edit3 size={12} />
                                      <span>Edit</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 3: DEALS PIPELINE ==================== */}
            {activeTab === 'pipeline' && (
              <PipelineView deals={deals} customers={customers} onToast={showToast} />
            )}

            {/* ==================== TAB 4: FOLLOW-UP TASKS ==================== */}
            {activeTab === 'tasks' && (
              <TasksView tasks={tasks} customers={customers} onToast={showToast} />
            )}

            {/* ==================== WAVE 2 TABS: 2-WAY SMS, VOICE, RADAR ==================== */}
            {activeTab === 'inbox' && (
              <SmsInboxView
                customers={customers}
                messages={messages}
                businessName={businessName}
                onToast={showToast}
              />
            )}

            {activeTab === 'voice' && (
              <VoiceLedgerView calls={calls} onToast={showToast} />
            )}

            {activeTab === 'radar' && (
              <MarketRadarView
                competitors={competitors}
                businessName={businessName}
                onToast={showToast}
              />
            )}

            {/* ==================== TAB 8: REPUTATION DEFENSE ==================== */}
            {activeTab === 'reviews' && (
              <div className="space-y-6">
                <div className={`border rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 ${surface.card}`}>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                      Active Review Shield
                    </span>
                    <h2 className="text-lg font-bold mt-0.5">Private Feedback Interception Inbox</h2>
                    <p className={`text-xs mt-1 ${surface.mutedText}`}>
                      1–3 star responses are routed privately here so you resolve issues before they hit Google.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      const url = `${window.location.origin}/review`;
                      navigator.clipboard.writeText(url);
                      setCopiedLink(true);
                      showToast('Review funnel link copied!');
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className={`inline-flex items-center gap-2 border text-xs font-bold px-4 py-3 rounded-xl transition-colors cursor-pointer shrink-0 ${surface.subtleCard}`}
                  >
                    {copiedLink ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{copiedLink ? 'Copied Funnel Link' : 'Copy Review Link'}</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  {(['all', 'open', 'resolved'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => {
                        playSound('click');
                        setReviewFilter(f);
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-bold capitalize border transition-colors cursor-pointer ${
                        reviewFilter === f
                          ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400'
                          : `${surface.card} ${surface.mutedText}`
                      }`}
                    >
                      {f} (
                      {f === 'all'
                        ? reviews.length
                        : f === 'open'
                        ? openReviewsCount
                        : reviews.length - openReviewsCount}
                      )
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {filteredReviews.length === 0 ? (
                    <div className={`border rounded-3xl p-12 text-center text-sm ${surface.card} ${surface.faintText}`}>
                      No intercepted reviews in this view.
                    </div>
                  ) : (
                    filteredReviews.map((r) => (
                      <div
                        key={r.id}
                        className={`border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${surface.card} ${
                          r.resolved ? 'opacity-70' : 'border-red-500/30'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <div className="text-yellow-400 text-sm tracking-wide">
                              {'★'.repeat(r.rating)}
                              <span className={surface.faintText}>{'★'.repeat(5 - r.rating)}</span>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                                r.resolved
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                  : 'bg-red-500/15 text-red-400 border-red-500/30'
                              }`}
                            >
                              {r.resolved ? 'Resolved' : 'Needs Action'}
                            </span>
                          </div>
                          <p className="text-sm">&quot;{r.feedback}&quot;</p>
                        </div>

                        <button
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await toggleReviewResolved(r.id, !r.resolved);
                              showToast(
                                r.resolved ? 'Marked review as open' : 'Review marked resolved'
                              );
                            })
                          }
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                            r.resolved
                              ? `${surface.subtleCard} ${surface.mutedText}`
                              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-black'
                          }`}
                        >
                          <CheckCircle2 size={14} />
                          <span>{r.resolved ? 'Reopen' : 'Mark Resolved'}</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 9: RETENTION & SMS LOOPS ==================== */}
            {activeTab === 'sms' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      key: 'winback14d' as const,
                      title: `${settings.winback_days}-Day Inactive Win-Back`,
                      desc: `Automatically texts regulars who have not visited in ${settings.winback_days} days.`,
                    },
                    {
                      key: 'vipReward' as const,
                      title: `Visit #${settings.vip_threshold} VIP Black Card`,
                      desc: `Unlocks VIP tier & sends reward text on visit #${settings.vip_threshold}.`,
                    },
                    {
                      key: 'tuesdaySurge' as const,
                      title: 'Off-Peak Flash Surge',
                      desc: 'Fires slow-afternoon promo to nearby SMS subscribers.',
                    },
                  ].map((rule) => {
                    const enabled = automations[rule.key];
                    return (
                      <div
                        key={rule.key}
                        className={`border rounded-3xl p-5 flex flex-col justify-between gap-4 ${surface.card}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-bold text-sm">{rule.title}</h3>
                            <p className={`text-xs mt-1 ${surface.mutedText}`}>{rule.desc}</p>
                          </div>
                          <button
                            onClick={() => {
                              playSound('toggle');
                              setAutomations((prev) => ({ ...prev, [rule.key]: !prev[rule.key] }));
                              showToast(`${rule.title} ${!enabled ? 'activated' : 'paused'}`);
                            }}
                            className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                              enabled ? 'bg-cyan-500' : isDark ? 'bg-white/15' : 'bg-slate-300'
                            }`}
                          >
                            <div
                              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                                enabled ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            enabled ? 'text-cyan-400' : surface.faintText
                          }`}
                        >
                          {enabled ? '● Armed & Running' : '○ Paused'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className={`lg:col-span-7 border rounded-3xl p-6 ${surface.card}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles size={18} className="text-cyan-400" />
                      <h2 className="text-lg font-bold">Broadcast SMS Campaign</h2>
                    </div>
                    <p className={`text-xs mb-5 ${surface.mutedText}`}>
                      Target opted-in CRM segments and log delivery history instantly.
                    </p>

                    <form
                      action={async (formData) => {
                        await launchSmsCampaign(formData);
                        showToast('SMS Campaign queued & logged!');
                      }}
                      className="space-y-4"
                    >
                      <input
                        name="campaign_name"
                        required
                        placeholder="Campaign Name (e.g. Friday Afternoon Flash)"
                        className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                      />
                      <select
                        name="target_segment"
                        className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                      >
                        <option value="All">All Captured Contacts ({customers.length})</option>
                        <option value="VIP">VIP Regulars Only ({vipCount})</option>
                        <option value="At-Risk">At-Risk Customers ({atRiskCount})</option>
                      </select>
                      <textarea
                        name="message_body"
                        required
                        rows={4}
                        value={smsPreviewText}
                        onChange={(e) => setSmsPreviewText(e.target.value)}
                        className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                      />
                      <button
                        type="submit"
                        className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold py-3.5 rounded-xl text-sm transition-colors cursor-pointer"
                      >
                        Launch Segment Broadcast
                      </button>
                    </form>
                  </div>

                  <div className={`lg:col-span-5 border rounded-3xl p-6 flex flex-col items-center justify-center ${surface.card}`}>
                    <p className={`text-[11px] font-bold uppercase tracking-widest mb-4 ${surface.faintText}`}>
                      Live Customer Preview
                    </p>
                    <div className="w-full max-w-[280px] rounded-[2rem] bg-[#0d0d10] text-white border-2 border-white/15 p-4 shadow-2xl">
                      <div className="w-16 h-1.5 bg-white/15 rounded-full mx-auto mb-4" />
                      <div className="text-center border-b border-white/10 pb-3 mb-4">
                        <p className="text-xs font-bold">{businessName}</p>
                        <p className="text-[10px] text-gray-400">SMS • Just now</p>
                      </div>
                      <div className="bg-cyan-500/15 border border-cyan-500/25 text-gray-100 text-xs leading-relaxed p-3.5 rounded-2xl rounded-tl-sm">
                        {smsPreviewText || 'Type your promo message to preview...'}
                      </div>
                      <p className="text-[9px] text-gray-500 text-center mt-4">
                        Reply STOP to opt out • Powered by Netavise
                      </p>
                    </div>
                  </div>
                </div>

                <div className={`border rounded-3xl p-6 ${surface.card}`}>
                  <h2 className="text-base font-bold mb-4">Sent Campaign History</h2>
                  {campaigns.length === 0 ? (
                    <p className={`text-xs border p-6 rounded-2xl text-center ${surface.subtleCard} ${surface.faintText}`}>
                      No campaigns broadcast yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {campaigns.map((camp) => (
                        <div key={camp.id} className={`border rounded-2xl p-4 ${surface.subtleCard}`}>
                          <div className="flex justify-between items-center gap-2 mb-2">
                            <span className="font-bold text-sm">{camp.campaign_name}</span>
                            <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                              {camp.recipient_count} Sent • {camp.target_segment}
                            </span>
                          </div>
                          <p className={`text-xs ${surface.mutedText}`}>&quot;{camp.message_body}&quot;</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 10: CATALOG & MENU SYNC ==================== */}
            {activeTab === 'menu' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className={`lg:col-span-4 border rounded-3xl p-6 h-fit ${surface.card}`}>
                  <h2 className="text-lg font-bold mb-1">Add Catalog Item</h2>
                  <p className={`text-xs mb-5 ${surface.mutedText}`}>
                    Updates sync immediately to your live workspace catalog.
                  </p>
                  <form
                    action={async (formData) => {
                      await addMenuItem(formData);
                      showToast('Menu item synced to Neon');
                    }}
                    className="space-y-3"
                  >
                    <input
                      name="item_name"
                      required
                      placeholder="Item Name (e.g. Iced Matcha Latte)"
                      className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                    />
                    <input
                      name="price"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="Price (e.g. 6.50)"
                      className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                    />
                    <button
                      type="submit"
                      className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold py-3 rounded-xl text-sm transition-colors cursor-pointer"
                    >
                      Add & Sync Item
                    </button>
                  </form>
                </div>

                <div className={`lg:col-span-8 border rounded-3xl p-6 ${surface.card}`}>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold">Live Synced Menu ({menuItems.length})</h2>
                    <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Database Connected
                    </span>
                  </div>

                  {menuItems.length === 0 ? (
                    <div className={`text-center py-12 border rounded-2xl text-xs ${surface.subtleCard} ${surface.faintText}`}>
                      No menu items added yet. Use the form on the left to add your first item.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {menuItems.map((item) => (
                        <div
                          key={item.id}
                          className={`border p-4 rounded-2xl flex justify-between items-center transition-colors ${surface.subtleCard}`}
                        >
                          <div>
                            <p className="font-bold text-sm">{item.item_name}</p>
                            <p className="text-cyan-400 font-mono text-xs mt-0.5">
                              ${item.price.toFixed(2)}
                            </p>
                          </div>
                          <button
                            disabled={isPending}
                            onClick={() =>
                              startTransition(async () => {
                                await deleteMenuItem(item.id);
                                showToast(`Removed ${item.item_name}`, 'red');
                              })
                            }
                            className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 11: WORKSPACE SETTINGS ==================== */}
            {activeTab === 'settings' && (
              <SettingsView settings={settings} onToast={showToast} />
            )}
          </motion.div>
        </main>
      </div>

      {/* ==================== ADD CUSTOMER MODAL ==================== */}
      <AnimatePresence>
        {addModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAddModalOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className={`relative w-full max-w-md border rounded-3xl p-6 shadow-2xl z-10 max-h-[90vh] overflow-y-auto ${surface.card}`}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold">Add Customer to CRM</h2>
                <button
                  onClick={() => setAddModalOpen(false)}
                  className={`cursor-pointer ${surface.mutedText}`}
                >
                  <X size={20} />
                </button>
              </div>

              <form
                action={async (formData) => {
                  const res = await addCustomer(formData);
                  if (res?.error) {
                    showToast(res.error, 'red');
                  } else {
                    setAddModalOpen(false);
                    showToast('Customer added to CRM');
                  }
                }}
                className="space-y-3"
              >
                <input
                  name="full_name"
                  required
                  placeholder="Full Name *"
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                />
                <input
                  name="phone"
                  placeholder="Mobile Phone (e.g. +1 516-555-0199)"
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                />
                <input
                  name="email"
                  type="email"
                  placeholder="Email (optional)"
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    name="status"
                    defaultValue="Active"
                    className={`border rounded-xl px-3.5 py-3 text-sm focus:outline-none ${surface.input}`}
                  >
                    <option value="Active">Active</option>
                    <option value="VIP">VIP</option>
                    <option value="At-Risk">At-Risk</option>
                    <option value="Needs Follow-Up">Needs Follow-Up</option>
                  </select>
                  <input
                    name="total_spent"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Initial Spend ($)"
                    className={`border rounded-xl px-3.5 py-3 text-sm focus:outline-none ${surface.input}`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    name="tags"
                    placeholder="Tags (e.g. Catering, Oat Milk)"
                    className={`border rounded-xl px-3.5 py-3 text-sm focus:outline-none ${surface.input}`}
                  />
                  <select
                    name="source"
                    defaultValue="Manual"
                    className={`border rounded-xl px-3.5 py-3 text-sm focus:outline-none ${surface.input}`}
                  >
                    <option value="Manual">Manual Entry</option>
                    <option value="Walk-In QR">Walk-In QR</option>
                    <option value="Web Storefront">Web Storefront</option>
                    <option value="Clover POS">Clover / Square POS</option>
                  </select>
                </div>
                <input
                  name="birthday"
                  type="date"
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                />
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Preferences or notes..."
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none ${surface.input}`}
                />
                <button
                  type="submit"
                  className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold py-3.5 rounded-xl text-sm transition-colors cursor-pointer mt-2"
                >
                  Save Customer Profile
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== CUSTOMER 360° & ACCOUNT EDITOR DRAWER ==================== */}
      <AnimatePresence>
        {selectedCustomer && (
          <CustomerEditDrawer
            customer={selectedCustomer}
            activities={selectedCustomerActivities}
            businessName={businessName}
            vipThreshold={settings.vip_threshold}
            onClose={() => setSelectedCustomerId(null)}
            onToast={showToast}
          />
        )}
      </AnimatePresence>
    </div>
  );
}