import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  AGE_CATEGORY_VALUES,
  PLAYING_CATEGORY_VALUES,
  isDoublesCategory,
} from "@/data/jjf-pickleball";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

type RegistrationPayload = {
  fullName: string;
  phone: string;
  email?: string;
  teamName: string;
  ageCategory: string;
  playingCategory: string;
  partnerName?: string;
  partnerPhone?: string;
  partnerEmail?: string;
  declaration: boolean;
};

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

  const fullName = String(body.fullName ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const email = String(body.email ?? "").trim();
  const teamName = String(body.teamName ?? "").trim();
  const ageCategory = String(body.ageCategory ?? "").trim();
  const playingCategory = String(body.playingCategory ?? "").trim();
  const partnerName = String(body.partnerName ?? "").trim();
  const partnerPhone = String(body.partnerPhone ?? "").trim();
  const partnerEmail = String(body.partnerEmail ?? "").trim();

  if (!fullName || !phone || !teamName) {
    return NextResponse.json(
      { error: "Please fill in all required fields." },
      { status: 400 },
    );
  }

  if (!isValidPhone(phone)) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit mobile number." },
      { status: 400 },
    );
  }

  if (email && !isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (!AGE_CATEGORY_VALUES.includes(ageCategory)) {
    return NextResponse.json({ error: "Please select your age category." }, { status: 400 });
  }

  if (!PLAYING_CATEGORY_VALUES.includes(playingCategory)) {
    return NextResponse.json(
      { error: "Please select your playing category." },
      { status: 400 },
    );
  }

  if (partnerPhone && !isValidPhone(partnerPhone)) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit partner contact number." },
      { status: 400 },
    );
  }

  if (partnerEmail && !isValidEmail(partnerEmail)) {
    return NextResponse.json(
      { error: "Please enter a valid partner email address." },
      { status: 400 },
    );
  }

  if (body.declaration !== true) {
    return NextResponse.json(
      { error: "Please confirm the registration declaration." },
      { status: 400 },
    );
  }

  // Partner details only belong to doubles entries — drop anything a player
  // typed before switching back to a singles category.
  const doubles = isDoublesCategory(playingCategory);

  const { error } = await supabase.from("jjf_pickleball_registrations").insert({
    full_name: fullName,
    phone,
    email: email || null,
    team_name: teamName,
    age_category: ageCategory,
    playing_category: playingCategory,
    partner_name: doubles ? partnerName || null : null,
    partner_phone: doubles ? partnerPhone || null : null,
    partner_email: doubles ? partnerEmail || null : null,
    declaration: true,
  });

  if (error) {
    console.error("[jjf-pickleball-registrations] failed to save registration", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
