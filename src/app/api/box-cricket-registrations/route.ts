import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

type RegistrationPayload = {
  teamName: string;
  captainName: string;
  captainPhone: string;
  email: string;
  alternateName?: string;
  alternatePhone?: string;
  squadSize: number;
  players: string[];
};

const VALID_SQUAD_SIZES = [7, 8, 9, 10];
const MIN_REQUIRED_PLAYERS = 7;

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string) {
  return /^[6-9][0-9]{9}$/.test(phone);
}

export async function POST(request: Request) {
  let body: Partial<RegistrationPayload>;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const {
    teamName,
    captainName,
    captainPhone,
    email,
    alternateName,
    alternatePhone,
    squadSize,
    players,
  } = body;

  if (!teamName || !captainName || !captainPhone || !email || !squadSize) {
    return NextResponse.json(
      { error: "Please fill in all required fields." },
      { status: 400 },
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (!isValidPhone(captainPhone)) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit captain's contact number." },
      { status: 400 },
    );
  }

  if (alternatePhone && !isValidPhone(alternatePhone)) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit alternative contact number." },
      { status: 400 },
    );
  }

  if (!VALID_SQUAD_SIZES.includes(squadSize)) {
    return NextResponse.json({ error: "Please select a valid squad size." }, { status: 400 });
  }

  const cleanPlayers = (Array.isArray(players) ? players : [])
    .map((name) => String(name).trim())
    .filter(Boolean)
    .slice(0, squadSize);

  if (cleanPlayers.length < MIN_REQUIRED_PLAYERS) {
    return NextResponse.json(
      { error: `Please enter at least ${MIN_REQUIRED_PLAYERS} player names.` },
      { status: 400 },
    );
  }

  const { error } = await supabase.from("box_cricket_registrations").insert({
    team_name: teamName,
    captain_name: captainName,
    captain_phone: captainPhone,
    email,
    alternate_name: alternateName || null,
    alternate_phone: alternatePhone || null,
    squad_size: squadSize,
    players: cleanPlayers,
  });

  if (error) {
    console.error("[box-cricket-registrations] failed to save registration", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
