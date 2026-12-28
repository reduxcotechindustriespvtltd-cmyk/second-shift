import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PAYMENT_BUCKET } from "@/data/jjf-pickleball";
import {
  JjfRegistrationsManager,
  type JjfRegistration,
} from "@/components/admin/jjf-registrations-manager";

export const metadata: Metadata = {
  title: "JJF Pickleball Registrations",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const SIGNED_URL_TTL = 60 * 60; // 1 hour — long enough to work through the list

export default async function AdminJjfPickleballPage() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("jjf_pickleball_registrations")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as JjfRegistration[];

  // Payment screenshots live in a private bucket, so mint short-lived signed
  // URLs here rather than exposing the objects publicly.
  const paths = [
    ...new Set(
      rows
        .flatMap((r) => [r.payment_screenshot_path, r.mahjong_payment_screenshot_path])
        .filter((p): p is string => Boolean(p)),
    ),
  ];

  const screenshotUrls: Record<string, string> = {};

  if (paths.length > 0) {
    const { data: signed } = await supabase.storage
      .from(PAYMENT_BUCKET)
      .createSignedUrls(paths, SIGNED_URL_TTL);

    for (const entry of signed ?? []) {
      if (entry.path && entry.signedUrl) screenshotUrls[entry.path] = entry.signedUrl;
    }
  }

  const playerCount = rows.filter((r) => r.pickleball_interested).length;
  const mahjongCount = rows.filter((r) => r.mahjong_interested).length;

  return (
    <div>
      <h1 className="font-display text-2xl font-black uppercase text-off-white sm:text-3xl">
        JJF Pickleball Registrations
      </h1>
      <p className="mt-1 text-sm text-off-white/50">
        {rows.length} registrations · {playerCount} playing the tournament · {mahjongCount}{" "}
        interested in the Mahjong session
      </p>

      <div className="mt-6">
        {error ? (
          <div className="rounded-2xl border border-signal-orange/30 bg-signal-orange/5 px-8 py-16 text-center text-sm text-signal-orange">
            Could not load registrations: {error.message}
          </div>
        ) : (
          <JjfRegistrationsManager registrations={rows} screenshotUrls={screenshotUrls} />
        )}
      </div>
    </div>
  );
}
