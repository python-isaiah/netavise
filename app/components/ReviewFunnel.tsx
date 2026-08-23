"use client";

export default function ReviewFunnel({ reviews }: { reviews: any[] }) {
  return (
    <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-8 backdrop-blur-md shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Review Funnel</h2>
          <p className="text-sm text-gray-400">Live intercepted feedback captured from your custom customer link.</p>
        </div>
        <span className="text-xs px-3 py-1 bg-red-500/10 text-red-400 rounded-full border border-red-500/20 font-mono">
          Live Interception Active
        </span>
      </div>

      <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
        {reviews.length === 0 ? (
          <div className="text-center p-8 bg-black/40 border border-white/5 rounded-2xl text-gray-500 text-sm">
            No intercepted reviews yet. Share your feedback link to start capturing responses.
          </div>
        ) : (
          reviews.map((review) => (
            <div
              key={review.id}
              className="bg-black/40 border border-white/5 hover:border-white/10 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span
                      key={i}
                      className={`text-sm ${
                        i < review.rating ? "text-yellow-400" : "text-gray-700"
                      }`}
                    >
                      ★
                    </span>
                  ))}
                  <span className="text-xs text-gray-400 ml-2 font-mono">({review.rating}/5)</span>
                </div>
                <p className="text-sm text-gray-200 italic">&quot;{review.feedback}&quot;</p>
              </div>

              <div className="flex items-center gap-3 self-end md:self-center">
                <span className="text-xs px-2.5 py-1 bg-red-500/10 text-red-400 rounded-lg border border-red-500/20 font-medium">
                  Intercepted
                </span>
                <button className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 text-white px-3 py-1.5 rounded-lg transition">
                  Resolve
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}