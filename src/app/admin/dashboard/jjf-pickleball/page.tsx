import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  JjfRegistrationsManager,
  type JjfRegistration,
} from "@/components/admin/jjf-registrations-manager";

export const metadata: Metadata = {
  title: "JJF Pickleball Registrations",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminJjfPickleballPage() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("jjf_pickleball_registrations")
    .select("*")
    .order("created_at", { ascending: false });

  const registrations = (data ?? []) as JjfRegistration[];

  return (
    <div>
      <h1 className="font-display text-2xl font-black uppercase text-off-white sm:text-3xl">
        JJF Pickleball Registrations
      </h1>
      <p className="mt-1 text-sm text-off-white/50">
        {registrations.length} players registered for the Jaipur Jewels Foundation Pickleball
        Tournament
      </p>

      <div className="mt-6">
        {error ? (
          <div className="rounded-2xl border border-signal-orange/30 bg-signal-orange/5 px-8 py-16 text-center text-sm text-signal-orange">
            Could not load registrations: {error.message}
          </div>
        ) : (
          <JjfRegistrationsManager registrations={registrations} />
        )}
      </div>
    </div>
  );
}
