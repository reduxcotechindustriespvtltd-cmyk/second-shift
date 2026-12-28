import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  EMPLOYEE_ID_PATTERN,
  MAX_PLAYERS,
  MIN_PLAYERS,
  TEAM_DECLARATION_VALUES,
} from "@/data/kotak-cricket";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

function isValidPhone(phone: string) {
  return /^[6-9][0-9]{9}$/.test(phone);
}

type IncomingPlayer = { fullName: string; employeeId: string };

/** Pulls the squad out of the request body, rejecting anything that isn't a
 *  well-formed `{ fullName, employeeId }` pair. */
function parsePlayers(value: unknown): IncomingPlayer[] | { error: string } {
  if (!Array.isArray(value)) {
    return { error: "Please register your players." };
  }

  const players: IncomingPlayer[] = [];

  for (const [index, entry] of value.entries()) {
    const player = entry as Record<string, unknown> | null;
    const fullName = String(player?.fullName ?? "").trim();
    const employeeId = String(player?.employeeId ?? "")
      .trim()
      .toUpperCase();

    if (!fullName) {
      return { error: `Please enter a name for Player ${index + 1}.` };
    }

    if (!EMPLOYEE_ID_PATTERN.test(employeeId)) {
      return { error: `Please enter a valid Employee ID for Player ${index + 1}.` };
    }

    players.push({ fullName, employeeId });
  }

  return players;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const str = (key: string) => String(body[key] ?? "").trim();

  const teamName = str("teamName");
  const captainName = str("captainName");
  const captainPhone = str("captainPhone");

  if (!teamName || !captainName || !captainPhone) {
    return NextResponse.json(
      { error: "Please fill in all required team details." },
      { status: 400 },
    );
  }

  if (!isValidPhone(captainPhone)) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit mobile number for the captain." },
      { status: 400 },
    );
  }

  const parsed = parsePlayers(body.players);

  if (!Array.isArray(parsed)) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  if (parsed.length < MIN_PLAYERS || parsed.length > MAX_PLAYERS) {
    return NextResponse.json(
      { error: `Please register between ${MIN_PLAYERS} and ${MAX_PLAYERS} players.` },
      { status: 400 },
    );
  }

  // Caught here as well as in the database so the registrant gets the ID back
  // rather than a bare constraint failure.
  const seen = new Set<string>();

  for (const player of parsed) {
    if (seen.has(player.employeeId)) {
      return NextResponse.json(
        {
          error: `${player.employeeId} appears more than once. Employee IDs cannot be repeated.`,
          employeeId: player.employeeId,
        },
        { status: 400 },
      );
    }
    seen.add(player.employeeId);
  }

  const declarations = Array.isArray(body.declarations)
    ? body.declarations.map((d) => String(d))
    : [];

  if (!TEAM_DECLARATION_VALUES.every((value) => declarations.includes(value))) {
    return NextResponse.json(
      { error: "Please accept both team confirmations." },
      { status: 400 },
    );
  }

  // The team and its squad land in one transaction, so a duplicate employee ID
  // never leaves a half-registered team behind.
  const { error } = await supabase.rpc("register_kotak_cricket_team", {
    p_team_name: teamName,
    p_captain_name: captainName,
    p_captain_phone: captainPhone,
    p_players: parsed,
  });

  if (error) {
    const taken = error.message?.match(/EMPLOYEE_ID_TAKEN:(KMBL[0-9]+)/);

    if (taken) {
      return NextResponse.json(
        {
          error: `${taken[1]} is already registered with another team. Each Employee ID can only be entered once — please check with your captain or contact the organisers.`,
          employeeId: taken[1],
        },
        { status: 409 },
      );
    }

    console.error("[kotak-cricket-registrations] failed to save registration", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
