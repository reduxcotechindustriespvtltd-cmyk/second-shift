"use client";

import { useMemo, useState } from "react";
import { Download, Search, Trash2, X } from "lucide-react";
import { MAX_PLAYERS, MIN_PLAYERS } from "@/data/kotak-cricket";

export type KotakPlayer = {
  player_no: number;
  full_name: string;
  employee_id: string;
  female_slot: boolean;
};

export type KotakRegistration = {
  id: string;
  team_name: string;
  captain_name: string;
  captain_phone: string;
  squad_size: number;
  status: "new" | "contacted" | "confirmed" | "cancelled";
  created_at: string;
  players: KotakPlayer[];
};

const STATUSES: KotakRegistration["status"][] = ["new", "contacted", "confirmed", "cancelled"];

const STATUS_STYLES: Record<KotakRegistration["status"], string> = {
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

/** One row per player rather than per team: that is the shape the organisers
 *  need to sweep for repeated employee IDs and to build the match-day list. */
function downloadCsv(registrations: KotakRegistration[]) {
  const headers = [
    "Date",
    "Team Name",
    "Captain Name",
    "Captain Mobile",
    "Squad Size",
    "Status",
    "Player No",
    "Player Name",
    "Employee ID",
    "Female Slot",
  ];

  const rows = registrations.flatMap((team) =>
    team.players.map((player) =>
      [
        formatDate(team.created_at),
        team.team_name,
        team.captain_name,
        team.captain_phone,
        team.squad_size,
        team.status,
        player.player_no,
        player.full_name,
        player.employee_id,
        player.female_slot ? "Yes" : "No",
      ]
        .map(toCsvValue)
        .join(","),
    ),
  );

  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `one-sme-league-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-off-white/40">{label}</p>
      <div className="mt-1 text-off-white/80">{children}</div>
    </div>
  );
}

export function KotakRegistrationsManager({
  registrations: initialRegistrations,
}: {
  registrations: KotakRegistration[];
}) {
  const [registrations, setRegistrations] = useState(initialRegistrations);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | KotakRegistration["status"]>("all");
  const [sizeFilter, setSizeFilter] = useState("all");
  const [selected, setSelected] = useState<KotakRegistration | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registrations.filter((team) => {
      if (statusFilter !== "all" && team.status !== statusFilter) return false;
      if (sizeFilter === "full" && team.squad_size < MAX_PLAYERS) return false;
      if (sizeFilter === "minimum" && team.squad_size !== MIN_PLAYERS) return false;
      if (!q) return true;
      return (
        team.team_name.toLowerCase().includes(q) ||
        team.captain_name.toLowerCase().includes(q) ||
        team.captain_phone.includes(q) ||
        team.players.some(
          (p) =>
            p.full_name.toLowerCase().includes(q) || p.employee_id.toLowerCase().includes(q),
        )
      );
    });
  }, [registrations, query, statusFilter, sizeFilter]);

  const updateStatus = async (id: string, status: KotakRegistration["status"]) => {
    setPendingId(id);
    const previous = registrations;
    setRegistrations((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    setSelected((prev) => (prev && prev.id === id ? { ...prev, status } : prev));

    const res = await fetch(`/api/admin/kotak-cricket-registrations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (!res.ok) setRegistrations(previous);
    setPendingId(null);
  };

  const deleteRegistration = async (id: string) => {
    if (!confirm("Delete this team and its squad? This can't be undone.")) return;
    setPendingId(id);
    const previous = registrations;
    setRegistrations((prev) => prev.filter((r) => r.id !== id));
    setSelected((prev) => (prev && prev.id === id ? null : prev));

    const res = await fetch(`/api/admin/kotak-cricket-registrations/${id}`, {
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
            placeholder="Search team, captain, player or employee ID..."
            className="w-full rounded-xl border border-white/15 bg-white/[0.03] py-2.5 pl-9 pr-4 text-sm text-off-white placeholder:text-off-white/30 outline-none transition-colors focus:border-volt"
          />
        </div>

        <select
          value={sizeFilter}
          onChange={(e) => setSizeFilter(e.target.value)}
          className={selectClass}
        >
          <option value="all" className="bg-jet">
            All squad sizes
          </option>
          <option value="full" className="bg-jet">
            Full squad ({MAX_PLAYERS})
          </option>
          <option value="minimum" className="bg-jet">
            Minimum squad ({MIN_PLAYERS})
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
        Showing {filtered.length} of {registrations.length} teams · one CSV row per player
      </p>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        {filtered.length === 0 ? (
          <div className="px-8 py-16 text-center text-sm text-off-white/50">
            No teams match your filters.
          </div>
        ) : (
          <table className="w-full min-w-[980px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.03] text-xs font-semibold uppercase tracking-wide text-off-white/50">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Captain</th>
                <th className="px-4 py-3">Mobile</th>
                <th className="px-4 py-3">Squad</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((team) => (
                <tr
                  key={team.id}
                  onClick={() => setSelected(team)}
                  className="cursor-pointer border-b border-white/5 text-off-white/80 transition-colors hover:bg-white/[0.03]"
                >
                  <td className="whitespace-nowrap px-4 py-3 text-off-white/50">
                    {formatDate(team.created_at)}
                  </td>
                  <td className="px-4 py-3 font-medium text-off-white">{team.team_name}</td>
                  <td className="px-4 py-3">{team.captain_name}</td>
                  <td className="whitespace-nowrap px-4 py-3">{team.captain_phone}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {team.squad_size} players
                    {team.squad_size === MAX_PLAYERS && (
                      <span className="ml-2 rounded-full bg-volt/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-volt">
                        Full
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={team.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        updateStatus(team.id, e.target.value as KotakRegistration["status"])
                      }
                      disabled={pendingId === team.id}
                      className={`rounded-full border-0 px-2.5 py-1 text-xs font-semibold capitalize outline-none ${STATUS_STYLES[team.status]}`}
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
                        deleteRegistration(team.id);
                      }}
                      disabled={pendingId === team.id}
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
                  {selected.team_name}
                </h2>
                <p className="mt-1 text-sm text-off-white/50">
                  {formatDate(selected.created_at)}
                </p>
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
                    updateStatus(selected.id, e.target.value as KotakRegistration["status"])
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

              <DetailRow label="Captain">{selected.captain_name}</DetailRow>

              <DetailRow label="Captain Mobile">
                <a href={`tel:${selected.captain_phone}`} className="text-volt hover:underline">
                  {selected.captain_phone}
                </a>
              </DetailRow>

              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-off-white/40">
                  Squad · {selected.players.length} players
                </p>
                <ol className="mt-3 flex flex-col gap-2">
                  {selected.players.map((player) => (
                    <li
                      key={player.player_no}
                      className="flex items-start gap-3 border-b border-white/5 pb-2 last:border-0 last:pb-0"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/5 text-[11px] font-bold text-off-white/60">
                        {player.player_no}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-off-white">
                          {player.full_name}
                          {player.female_slot && (
                            <span className="ml-2 rounded-full bg-signal-orange/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-signal-orange">
                              Female
                            </span>
                          )}
                        </span>
                        <span className="block text-xs text-off-white/50">
                          {player.employee_id}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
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
