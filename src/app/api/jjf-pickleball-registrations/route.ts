import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  AGE_CATEGORY_VALUES,
  RESIDENCE_AREA_VALUES,
  SKILL_LEVEL_VALUES,
} from "@/data/jjf-pickleball";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string) {
  return /^[6-9][0-9]{9}$/.test(phone);
}

/** Screenshot paths come from the browser upload, so only accept the shapes we
 *  generate — never store an arbitrary caller-supplied string. */
function cleanScreenshotPath(value: unknown, folder: "tournament" | "mahjong") {
  const path = String(value ?? "").trim();
  if (!path) return null;
  return new RegExp(`^${folder}/[A-Za-z0-9-]+\\.[A-Za-z0-9]+$`).test(path) ? path : null;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const str = (key: string) => String(body[key] ?? "").trim();

  const fullName = str("fullName");
  const phone = str("phone");
  const email = str("email");
  const ageCategory = str("ageCategory");
  const skillLevel = str("skillLevel");
  const residenceArea = str("residenceArea");

  if (!fullName || !phone) {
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

  if (!RESIDENCE_AREA_VALUES.includes(residenceArea)) {
    return NextResponse.json(
      { error: "Please select your area of residence." },
      { status: 400 },
    );
  }

  // --- Pickleball tournament ---
  // Mahjong-only registrants skip the tournament entirely, so none of the
  // entry details below are collected for them.

  const pickleballInterested = body.pickleballInterested === true;
  const mahjongInterested = body.mahjongInterested === true;

  if (body.pickleballInterested !== true && body.pickleballInterested !== false) {
    return NextResponse.json(
      { error: "Please tell us whether you want to play in the pickleball tournament." },
      { status: 400 },
    );
  }

  if (body.mahjongInterested !== true && body.mahjongInterested !== false) {
    return NextResponse.json(
      { error: "Please tell us whether you are interested in the Mahjong session." },
      { status: 400 },
    );
  }

  if (!pickleballInterested && !mahjongInterested) {
    return NextResponse.json(
      {
        error:
          "Please pick at least one activity — the pickleball tournament, the Mahjong session, or both.",
      },
      { status: 400 },
    );
  }

  // UPI is the only accepted method, so proof of payment is always required
  // from anyone entering the tournament.
  const paymentScreenshotPath = cleanScreenshotPath(body.paymentScreenshotPath, "tournament");

  if (pickleballInterested) {
    if (!AGE_CATEGORY_VALUES.includes(ageCategory)) {
      return NextResponse.json({ error: "Please select your age category." }, { status: 400 });
    }

    if (!SKILL_LEVEL_VALUES.includes(skillLevel)) {
      return NextResponse.json(
        { error: "Please select your level of playing pickleball." },
        { status: 400 },
      );
    }

    if (body.declaration !== true) {
      return NextResponse.json(
        { error: "Please confirm the registration declaration." },
        { status: 400 },
      );
    }

    if (!paymentScreenshotPath) {
      return NextResponse.json(
        { error: "Please upload a screenshot of your UPI payment." },
        { status: 400 },
      );
    }
  }

  // --- Mahjong session ---

  const mahjongScreenshotPath = cleanScreenshotPath(body.mahjongScreenshotPath, "mahjong");

  if (mahjongInterested) {
    if (!mahjongScreenshotPath) {
      return NextResponse.json(
        { error: "Please upload a screenshot of your Mahjong UPI payment." },
        { status: 400 },
      );
    }

    if (body.mahjongDeclaration !== true) {
      return NextResponse.json(
        { error: "Please accept the Mahjong session declaration." },
        { status: 400 },
      );
    }
  }


  const { error } = await supabase.from("jjf_pickleball_registrations").insert({
    full_name: fullName,
    phone,
    email: email || null,
    residence_area: residenceArea,
    pickleball_interested: pickleballInterested,
    age_category: pickleballInterested ? ageCategory : null,
    skill_level: pickleballInterested ? skillLevel : null,
    declaration: pickleballInterested,
    payment_method: pickleballInterested ? "upi" : null,
    payment_screenshot_path: pickleballInterested ? paymentScreenshotPath : null,
    mahjong_interested: mahjongInterested,
    mahjong_payment_method: mahjongInterested ? "upi" : null,
    mahjong_payment_screenshot_path: mahjongInterested ? mahjongScreenshotPath : null,
    mahjong_cash_confirmed: false,
    mahjong_declaration: mahjongInterested,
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
