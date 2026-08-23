import { auth, currentUser } from "@clerk/nextjs/server";
import { neon } from "@neondatabase/serverless";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import MenuManager from "../components/MenuManager";
import ReviewFunnel from "../components/ReviewFunnel";
import TrafficOverview from "../components/TrafficOverview";
import MarketPricingWidget from "../components/MarketPricingWidget";

export default async function ClientPortal() {
  await auth.protect();
  const user = await currentUser();
  if (!user) redirect("/");

  const sql = neon(process.env.DATABASE_URL!);
  const userEmail = user.emailAddresses[0].emailAddress;

  const tenantData =
    await sql`SELECT * FROM tenants WHERE owner_email = ${userEmail}`;
  if (tenantData.length === 0) {
    return (
      <main className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6">
        <h1 className="text-3xl font-bold mb-2">Unregistered Business</h1>
        <p className="text-gray-400">
          Please contact support to provision your workspace.
        </p>
      </main>
    );
  }

  const client = tenantData[0];

  // Fetch all initial data concurrently
  const [menuItems, reviews] = await Promise.all([
    sql`SELECT * FROM menu_items WHERE tenant_id = ${client.id} ORDER BY item_name ASC`,
    sql`SELECT * FROM reviews WHERE tenant_id = ${client.id} ORDER BY id DESC LIMIT 5`,
  ]);

  // --- SERVER ACTIONS ---
  async function addMenuItem(formData: FormData) {
    "use server";
    const sql = neon(process.env.DATABASE_URL!);
    const name = formData.get("item_name") as string;
    const price = formData.get("price") as string;

    if (name && price) {
      await sql`INSERT INTO menu_items (tenant_id, item_name, price) VALUES (${client.id}, ${name}, ${price})`;
      revalidatePath("/portal");
    }
  }

  async function deleteMenuItem(formData: FormData) {
    "use server";
    const sql = neon(process.env.DATABASE_URL!);
    const itemId = formData.get("item_id") as string;

    if (itemId) {
      await sql`DELETE FROM menu_items WHERE id = ${itemId} AND tenant_id = ${client.id}`;
      revalidatePath("/portal");
    }
  }

  return (
    <main className="min-h-screen bg-[#050505] text-white p-6 md:p-12 pt-28">
      {/* Dashboard Header */}
      <div className="max-w-7xl mx-auto mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            Active Command Center
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">
            {client.business_name}
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Workspace ID:{" "}
            <span className="text-cyan-400 font-mono">
              {client.workspace_id}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition">
            Export Analytics
          </button>
          <button className="bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-lg shadow-cyan-500/20">
            Push All Changes Live
          </button>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Metrics & Market Data */}
        <div className="lg:col-span-1 space-y-8">
          <TrafficOverview />
          <MarketPricingWidget />
        </div>

        {/* Right Column: Operational Modules */}
        <div className="lg:col-span-2 space-y-8">
          <MenuManager
            menuItems={menuItems}
            addMenuItemAction={addMenuItem}
            deleteMenuItemAction={deleteMenuItem}
          />
          <ReviewFunnel reviews={reviews} />
        </div>
      </div>
    </main>
  );
}
