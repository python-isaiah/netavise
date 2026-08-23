"use client";

import { useState } from "react";

export default function MenuManager({
  menuItems,
  addMenuItemAction,
  deleteMenuItemAction,
}: {
  menuItems: any[];
  addMenuItemAction: (formData: FormData) => Promise<void>;
  deleteMenuItemAction: (formData: FormData) => Promise<void>;
}) {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const addMenuItem = async (formData: FormData) => {
    await addMenuItemAction(formData);
  };

  const deleteMenuItem = async (formData: FormData) => {
    await deleteMenuItemAction(formData);
  };

  return (
    <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-8 backdrop-blur-md shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Live Menu Sync</h2>
          <p className="text-sm text-gray-400">
            Update items and prices instantly across all client displays.
          </p>
        </div>
        <span className="text-xs px-3 py-1 bg-cyan-500/10 text-cyan-400 rounded-full border border-cyan-500/20 font-mono">
          {menuItems.length} items active
        </span>
      </div>

      {/* Create Item Form */}
      <form action={addMenuItem} className="flex gap-3 mb-8">
        <input
          name="item_name"
          type="text"
          placeholder="Product or Menu Item Name"
          required
          className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500 transition"
        />
        <input
          name="price"
          type="number"
          step="0.01"
          placeholder="0.00"
          required
          className="w-32 bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500 transition"
        />
        <button
          type="submit"
          className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold px-6 py-3 rounded-xl transition text-sm cursor-pointer shadow-lg shadow-cyan-500/10"
        >
          Add Item
        </button>
      </form>

      {/* Item List */}
      <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
        {menuItems.length === 0 ? (
          <div className="text-center p-8 bg-black/40 border border-white/5 rounded-2xl text-gray-500 text-sm">
            No active menu items found. Add your first item above.
          </div>
        ) : (
          menuItems.map((item) => (
            <div
              key={item.id}
              className="bg-black/40 border border-white/5 hover:border-white/10 p-4 rounded-2xl flex justify-between items-center transition"
            >
              <div>
                <p className="font-semibold text-white text-sm">
                  {item.item_name}
                </p>
                <p className="text-cyan-400 font-mono text-xs mt-0.5">
                  ${Number(item.price).toFixed(2)}
                </p>
              </div>
              <form action={deleteMenuItem}>
                <input type="hidden" name="item_id" value={item.id} />
                <button
                  type="submit"
                  className="text-xs text-gray-500 hover:text-red-400 bg-white/5 hover:bg-red-500/10 px-3 py-1.5 rounded-lg border border-transparent hover:border-red-500/20 transition cursor-pointer"
                >
                  Remove
                </button>
              </form>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
