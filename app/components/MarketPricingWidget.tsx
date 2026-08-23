export default function MarketPricingWidget() {
  return (
    <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-8 backdrop-blur-md">
      <h2 className="text-xl font-bold mb-1">Market Pricing</h2>
      <p className="text-xs text-gray-400 mb-6">Local area vs. global benchmark comparison.</p>

      <div className="space-y-4">
        <div className="bg-black/40 border border-white/5 p-4 rounded-2xl">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-gray-400">Local Area Average</span>
            <span className="text-xs text-emerald-400 font-mono">+4.2% vs you</span>
          </div>
          <p className="text-2xl font-bold font-mono text-white">$14.50</p>
        </div>

        <div className="bg-black/40 border border-white/5 p-4 rounded-2xl">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-gray-400">Global Benchmark (Abroad)</span>
            <span className="text-xs text-cyan-400 font-mono">Index Baseline</span>
          </div>
          <p className="text-2xl font-bold font-mono text-white">$16.80</p>
        </div>

        <button className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold py-2.5 rounded-xl text-xs transition">
          Recalibrate Pricing Rules
        </button>
      </div>
    </div>
  );
}