export default function TrafficOverview() {
  return (
    <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-8 backdrop-blur-md">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold">Traffic Overview</h2>
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
      </div>

      <div className="space-y-5">
        <div className="bg-black/40 border border-white/5 p-4 rounded-2xl">
          <p className="text-xs text-gray-400 mb-1">Active Visitors Right Now</p>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-extrabold font-mono text-white">48</span>
            <span className="text-xs text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              +18% vs avg
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-black/40 border border-white/5 p-4 rounded-2xl">
            <p className="text-xs text-gray-400 mb-1">Total Views (24h)</p>
            <p className="text-xl font-bold font-mono text-white">1,420</p>
          </div>
          <div className="bg-black/40 border border-white/5 p-4 rounded-2xl">
            <p className="text-xs text-gray-400 mb-1">Bounce Rate</p>
            <p className="text-xl font-bold font-mono text-cyan-400">32.4%</p>
          </div>
        </div>

        <div className="pt-2">
          <div className="h-12 w-full bg-black/40 border border-white/5 rounded-xl flex items-end px-3 pb-2 gap-1.5">
            {/* Simulated mini sparkline bars */}
            {[30, 45, 25, 60, 75, 50, 90, 65, 80, 95, 100, 85].map((height, i) => (
              <div
                key={i}
                style={{ height: `${height}%` }}
                className="flex-1 bg-cyan-500/40 hover:bg-cyan-400 rounded-t-sm transition-all"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}