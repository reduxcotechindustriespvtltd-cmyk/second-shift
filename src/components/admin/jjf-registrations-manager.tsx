"use client";

import { useMemo, useState } from "react";
import { Download, Image as ImageIcon, Search, Trash2, X } from "lucide-react";
import {
  AGE_CATEGORIES,
  RESIDENCE_AREAS,
  SKILL_LEVELS,
  ageCategoryLabel,
  paymentMethodLabel,
  playingCategoryLabel,
  residenceAreaLabel,
  skillLevelLabel,
} from "@/data/jjf-pickleball";

export type JjfRegistration = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  pickleball_interested: boolean;
  age_category: string | null;
  playing_category: string | null;
  skill_level: string | null;
  residence_area: string | null;
  partner_name: string | null;
  partner_phone: string | null;
  partner_email: string | null;
  declaration: boolean;
  payment_method: string | null;
  payment_screenshot_path: string | null;
  mahjong_interested: boolean;
  mahjong_payment_method: string | null;
  mahjong_payment_screenshot_path: string | null;
  mahjong_cash_confirmed: boolean;
  mahjong_declaration: boolean;
  status: "new" | "contacted" | "confirmed" | "cancelled";
  created_at: string;
};

const STATUSES: JjfRegistration["status"][] = ["new", "contacted", "confirmed", "cancelled"];

const STATUS_STYLES: Record<JjfRegistration["status"], string> = {
  new: "bg-off-white/10 text-off-white",
  contacted: "bg-amber-400/10 text-amber-300",
  confirmed: "bg-emerald-400/10 text-emerald-300",
  cancelled: "bg-signal-orange/10 text-signal-orange",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toCsvValue(value: string | number | null) {
  const safe = String(value ?? "").replace(/"/g, '""');
  return `"${safe}"`;
}

function downloadCsv(registrations: JjfRegistration[]) {
  const headers = [
    "Date",
    "Full Name",
    "Contact Number",
    "Email",
    "Playing Tournament",
    "Age Category",
    "Skill Level",
    "Area of Residence",
    "Partner Name",
    "Partner Phone",
    "Partner Email",
    "Payment Method",
    "Payment Screenshot",
    "Mahjong Interested",
    "Mahjong Payment",
    "Mahjong Screenshot",
    "Status",
  ];
  const rows = registrations.map((r) =>
    [
      formatDate(r.created_at),
      r.full_name,
      r.phone,
      r.email,
      r.pickleball_interested ? "Yes" : "No",
      ageCategoryLabel(r.age_category),
      skillLevelLabel(r.skill_level),
      residenceAreaLabel(r.residence_area),
      r.partner_name,
      r.partner_phone,
      r.partner_email,
      paymentMethodLabel(r.payment_method),
      r.payment_screenshot_path ? "Yes" : "No",
      r.mahjong_interested ? "Yes" : "No",
      r.mahjong_interested ? paymentMethodLabel(r.mahjong_payment_method) : "—",
      r.mahjong_payment_screenshot_path ? "Yes" : "No",
      r.status,
    ]
      .map(toCsvValue)
      .join(","),
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `jjf-pickleball-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Signed URLs expire; if one is missing the row is still shown, just without
 *  a working link, rather than rendering a dead anchor. */
function ScreenshotLink({ url, label }: { url: string | undefined; label: string }) {
  if (!url) {
    return (
      <p className="mt-1 text-xs text-off-white/40">
        Screenshot uploaded — reload the page to refresh the link.
      </p>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 inline-flex items-center gap-1.5 text-volt hover:underline"
    >
      <ImageIcon className="h-4 w-4" />
      {label}
    </a>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-off-white/40">{label}</p>
      <div className="mt-1 text-off-white/80">{children}</div>
    </div>
  );
}

export function JjfRegistrationsManager({
  registrations: initialRegistrations,
  screenshotUrls,
}: {
  registrations: JjfRegistration[];
  /** Signed, time-limited URLs keyed by storage path — minted server-side
   *  because the payment screenshots live in a private bucket. */
  screenshotUrls: Record<string, string>;
}) {
  const [registrations, setRegistrations] = useState(initialRegistrations);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | JjfRegistration["status"]>("all");
  const [ageFilter, setAgeFilter] = useState("all");
  const [skillFilter, setSkillFilter] = useState("all");
  const [areaFilter, setAreaFilter] = useState("all");
  const [entryFilter, setEntryFilter] = useState("all");
  const [mahjongFilter, setMahjongFilter] = useState("all");
  const [selected, setSelected] = useState<JjfRegistration | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registrations.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (ageFilter !== "all" && r.age_category !== ageFilter) return false;
      if (skillFilter !== "all" && r.skill_level !== skillFilter) return false;
      if (areaFilter !== "all" && r.residence_area !== areaFilter) return false;
      if (entryFilter === "tournament" && !r.pickleball_interested) return false;
      if (entryFilter === "mahjong_only" && r.pickleball_interested) return false;
      if (mahjongFilter === "yes" && !r.mahjong_interested) return false;
      if (mahjongFilter === "no" && r.mahjong_interested) return false;
      if (!q) return true;
      return (
        r.full_name.toLowerCase().includes(q) ||
        (r.email ?? "").toLowerCase().includes(q) ||
        (r.partner_name ?? "").toLowerCase().includes(q) ||
        r.phone.includes(q)
      );
    });
  }, [
    registrations,
    query,
    statusFilter,
    ageFilter,
    skillFilter,
    areaFilter,
    entryFilter,
    mahjongFilter,
  ]);

  const updateStatus = async (id: string, status: JjfRegistration["status"]) => {
    setPendingId(id);
    const previous = registrations;
    setRegistrations((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    setSelected((prev) => (prev && prev.id === id ? { ...prev, status } : prev));

    const res = await fetch(`/api/admin/jjf-pickleball-registrations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (!res.ok) setRegistrations(previous);
    setPendingId(null);
  };

  const deleteRegistration = async (id: string) => {
    if (!confirm("Delete this registration? This can't be undone.")) return;
    setPendingId(id);
    const previous = registrations;
    setRegistrations((prev) => prev.filter((r) => r.id !== id));
    setSelected((prev) => (prev && prev.id === id ? null : prev));

    const res = await fetch(`/api/admin/jjf-pickleball-registrations/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) setRegistrations(previous);
    setPendingId(null);
  };

  const selectClass =
    "rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2.5 text-sm text-off-white outline-none transition-colors focus:border-volt";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-off-white/30" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player, partner, email or phone..."
            className="w-full rounded-xl border border-white/15 bg-white/[0.03] py-2.5 pl-9 pr-4 text-sm text-off-white placeholder:text-off-white/30 outline-none transition-colors focus:border-volt"
          />
        </div>

        <select
          value={ageFilter}
          onChange={(e) => setAgeFilter(e.target.value)}
          className={selectClass}
        >
          <option value="all" className="bg-jet">
            All ages
          </option>
          {AGE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value} className="bg-jet">
              {c.label}
            </option>
          ))}
        </select>

        <select
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          className={selectClass}
        >
          <option value="all" className="bg-jet">
            All levels
          </option>
          {SKILL_LEVELS.map((c) => (
            <option key={c.value} value={c.value} className="bg-jet">
              {c.label}
            </option>
          ))}
        </select>

        <select
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className={selectClass}
        >
          <option value="all" className="bg-jet">
            All areas
          </option>
          {RESIDENCE_AREAS.map((c) => (
            <option key={c.value} value={c.value} className="bg-jet">
              {c.label}
            </option>
          ))}
        </select>

        <select
          value={entryFilter}
          onChange={(e) => setEntryFilter(e.target.value)}
          className={selectClass}
        >
          <option value="all" className="bg-jet">
            All entries
          </option>
          <option value="tournament" className="bg-jet">
            Playing the tournament
          </option>
          <option value="mahjong_only" className="bg-jet">
            Mahjong only
          </option>
        </select>

        <select
          value={mahjongFilter}
          onChange={(e) => setMahjongFilter(e.target.value)}
          className={selectClass}
        >
          <option value="all" className="bg-jet">
            Mahjong: all
          </option>
          <option value="yes" className="bg-jet">
            Mahjong: interested
          </option>
          <option value="no" className="bg-jet">
            Mahjong: not interested
          </option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className={selectClass}
        >
          <option value="all" className="bg-jet">
            All statuses
          </option>
          {STATUSES.map((s) => (
            <option key={s} value={s} className="bg-jet capitalize">
              {s}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => downloadCsv(filtered)}
          className="flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-off-white/70 transition-colors hover:border-volt hover:text-volt"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <p className="mt-3 text-xs text-off-white/40">
        Showing {filtered.length} of {registrations.length} registrations
      </p>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        {filtered.length === 0 ? (
          <div className="px-8 py-16 text-center text-sm text-off-white/50">
            No registrations match your filters.
          </div>
        ) : (
          <table className="w-full min-w-[1240px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.03] text-xs font-semibold uppercase tracking-wide text-off-white/50">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Age</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Mahjong</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className="cursor-pointer border-b border-white/5 text-off-white/80 transition-colors hover:bg-white/[0.03]"
                >
                  <td className="whitespace-nowrap px-4 py-3 text-off-white/50">
                    {formatDate(r.created_at)}
                  </td>
                  <td className="px-4 py-3 font-medium text-off-white">
                    {r.full_name}
                    {!r.pickleball_interested && (
                      <span className="ml-2 rounded-full bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                        Mahjong only
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{r.phone}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {ageCategoryLabel(r.age_category)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {skillLevelLabel(r.skill_level)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {residenceAreaLabel(r.residence_area)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {paymentMethodLabel(r.payment_method)}
                    {r.payment_screenshot_path && (
                      <span className="ml-1.5 text-xs text-volt">●</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {r.mahjong_interested ? (
                      <span className="rounded-full bg-volt/10 px-2 py-0.5 text-xs font-semibold text-volt">
                        {paymentMethodLabel(r.mahjong_payment_method)}
                      </span>
                    ) : (
                      <span className="text-off-white/30">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        updateStatus(r.id, e.target.value as JjfRegistration["status"])
                      }
                      disabled={pendingId === r.id}
                      className={`rounded-full border-0 px-2.5 py-1 text-xs font-semibold capitalize outline-none ${STATUS_STYLES[r.status]}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-jet text-off-white">
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteRegistration(r.id);
                      }}
                      disabled={pendingId === r.id}
                      aria-label="Delete registration"
                      className="rounded-lg p-2 text-off-white/40 transition-colors hover:bg-signal-orange/10 hover:text-signal-orange"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setSelected(null)}
            className="absolute inset-0 bg-pure-black/70 backdrop-blur-sm"
          />
          <div className="relative flex h-full w-full max-w-md flex-col border-l border-white/10 bg-jet p-6 sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-xl font-black uppercase text-off-white">
                  {selected.full_name}
                </h2>
                <p className="mt-1 text-sm text-off-white/50">{formatDate(selected.created_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-off-white/50 hover:bg-white/5 hover:text-off-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-4 overflow-y-auto text-sm">
              <DetailRow label="Status">
                <select
                  value={selected.status}
                  onChange={(e) =>
                    updateStatus(selected.id, e.target.value as JjfRegistration["status"])
                  }
                  className={`mt-1 w-fit rounded-full border-0 px-3 py-1.5 text-xs font-semibold capitalize outline-none ${STATUS_STYLES[selected.status]}`}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s} className="bg-jet text-off-white">
                      {s}
                    </option>
                  ))}
                </select>
              </DetailRow>

              <DetailRow label="Contact Number">
                <a href={`tel:${selected.phone}`} className="text-volt hover:underline">
                  {selected.phone}
                </a>
              </DetailRow>

              <DetailRow label="Email">
                {selected.email ? (
                  <a
                    href={`mailto:${selected.email}`}
                    className="block break-all text-volt hover:underline"
                  >
                    {selected.email}
                  </a>
                ) : (
                  "—"
                )}
              </DetailRow>

              <DetailRow label="Area of Residence">
                {residenceAreaLabel(selected.residence_area)}
              </DetailRow>

              <DetailRow label="Pickleball Tournament">
                {selected.pickleball_interested ? "Playing" : "Not playing — Mahjong only"}
              </DetailRow>

              {selected.pickleball_interested && (
                <>
                  <DetailRow label="Age Category">
                    {ageCategoryLabel(selected.age_category)}
                  </DetailRow>

                  <DetailRow label="Level of Playing">
                    {skillLevelLabel(selected.skill_level)}
                  </DetailRow>
                </>
              )}

              {(selected.playing_category || selected.partner_name) && (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-off-white/40">
                    Legacy entry details
                  </p>
                  {selected.playing_category && (
                    <p className="mt-2 text-off-white/80">
                      {playingCategoryLabel(selected.playing_category)}
                    </p>
                  )}
                  {selected.partner_name && (
                    <p className="mt-1 text-off-white/60">Partner: {selected.partner_name}</p>
                  )}
                  {selected.partner_phone && (
                    <a
                      href={`tel:${selected.partner_phone}`}
                      className="mt-1 block text-volt hover:underline"
                    >
                      {selected.partner_phone}
                    </a>
                  )}
                </div>
              )}

              {selected.pickleball_interested && (
                <>
                  <DetailRow label="Declaration">
                    {selected.declaration ? "Accepted" : "Not accepted"}
                  </DetailRow>

                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-off-white/40">
                      Registration Fee Payment
                    </p>
                    <p className="mt-2 text-off-white/80">
                      {paymentMethodLabel(selected.payment_method)}
                    </p>
                    {selected.payment_screenshot_path ? (
                      <ScreenshotLink
                        url={screenshotUrls[selected.payment_screenshot_path]}
                        label="View payment screenshot"
                      />
                    ) : selected.payment_method === "cash" ? (
                      <p className="mt-1 text-xs text-off-white/40">
                        To be collected in cash.
                      </p>
                    ) : null}
                  </div>
                </>
              )}

              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-off-white/40">
                  Mahjong Session
                </p>
                {selected.mahjong_interested ? (
                  <>
                    <p className="mt-2 text-off-white/80">
                      Interested · {paymentMethodLabel(selected.mahjong_payment_method)}
                    </p>
                    {selected.mahjong_payment_screenshot_path ? (
                      <ScreenshotLink
                        url={screenshotUrls[selected.mahjong_payment_screenshot_path]}
                        label="View Mahjong payment screenshot"
                      />
                    ) : selected.mahjong_cash_confirmed ? (
                      <p className="mt-1 text-xs text-off-white/40">
                        Confirmed they will pay in cash.
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="mt-2 text-off-white/50">Not interested</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => deleteRegistration(selected.id)}
              className="mt-6 flex items-center justify-center gap-2 rounded-full border border-signal-orange/30 px-6 py-3 text-xs font-semibold uppercase tracking-wide text-signal-orange transition-colors hover:bg-signal-orange/10"
            >
              <Trash2 className="h-4 w-4" />
              Delete Registration
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
