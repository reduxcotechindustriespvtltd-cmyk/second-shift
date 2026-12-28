import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  KotakRegistrationsManager,
  type KotakRegistration,
} from "@/components/admin/kotak-registrations-manager";

export const metadata: Metadata = {
  title: "One SME League Registrations",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminKotakCricketPage() {
  const supabase = await createClient();

  // The squad comes back nested so the drawer can list players without a
  // second round trip per team.
  const { data, error } = await supabase
    .from("kotak_cricket_registrations")
    .select(
      "*, players:kotak_cricket_players(player_no, full_name, employee_id, female_slot)",
    )
    .order("created_at", { ascending: false });

  const rows = ((data ?? []) as KotakRegistration[]).map((team) => ({
    ...team,
    players: [...(team.players ?? [])].sort((a, b) => a.player_no - b.player_no),
  }));

  const playerCount = rows.reduce((total, team) => total + team.players.length, 0);
  const confirmedCount = rows.filter((team) => team.status === "confirmed").length;

  return (
    <div>
      <h1 className="font-display text-2xl font-black uppercase text-off-white sm:text-3xl">
        One SME League Registrations
      </h1>
      <p className="mt-1 text-sm text-off-white/50">
        {rows.length} teams · {playerCount} players · {confirmedCount} confirmed
      </p>

      <div className="mt-6">
        {error ? (
          <div className="rounded-2xl border border-signal-orange/30 bg-signal-orange/5 px-8 py-16 text-center text-sm text-signal-orange">
            Could not load registrations: {error.message}
          </div>
        ) : (
          <KotakRegistrationsManager registrations={rows} />
        )}
      </div>
    </div>
  );
}
