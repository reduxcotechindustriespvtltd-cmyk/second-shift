import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  RegistrationsManager,
  type Registration,
} from "@/components/admin/registrations-manager";

export const metadata: Metadata = {
  title: "Box Cricket Registrations",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminRegistrationsPage() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("box_cricket_registrations")
    .select("*")
    .order("created_at", { ascending: false });

  // `players` is stored as jsonb — normalise it to a string[] for the client.
  const registrations: Registration[] = (data ?? []).map((row) => ({
    ...row,
    players: Array.isArray(row.players) ? row.players.map(String) : [],
  }));

  return (
    <div>
      <h1 className="font-display text-2xl font-black uppercase text-off-white sm:text-3xl">
        Box Cricket Registrations
      </h1>
      <p className="mt-1 text-sm text-off-white/50">
        {registrations.length} teams registered for Box Cricket Open 2026
      </p>

      <div className="mt-6">
        {error ? (
          <div className="rounded-2xl border border-signal-orange/30 bg-signal-orange/5 px-8 py-16 text-center text-sm text-signal-orange">
            Could not load registrations: {error.message}
          </div>
        ) : (
          <RegistrationsManager registrations={registrations} />
        )}
      </div>
    </div>
  );
}
