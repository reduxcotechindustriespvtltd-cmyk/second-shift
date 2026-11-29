import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  AGE_CATEGORY_VALUES,
  PAYMENT_METHOD_VALUES,
  PLAYING_CATEGORY_VALUES,
  isDoublesCategory,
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
  const teamName = str("teamName");
  const ageCategory = str("ageCategory");
  const playingCategory = str("playingCategory");
  const partnerName = str("partnerName");
  const partnerPhone = str("partnerPhone");
  const partnerEmail = str("partnerEmail");
  const paymentMethod = str("paymentMethod");
  const mahjongPaymentMethod = str("mahjongPaymentMethod");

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

  // --- Section 6: tournament fee ---

  if (!PAYMENT_METHOD_VALUES.includes(paymentMethod)) {
    return NextResponse.json(
      { error: "Please choose how you will pay the registration fee." },
      { status: 400 },
    );
  }

  const paymentScreenshotPath = cleanScreenshotPath(body.paymentScreenshotPath, "tournament");

  if (paymentMethod === "upi" && !paymentScreenshotPath) {
    return NextResponse.json(
      { error: "Please upload a screenshot of your UPI payment." },
      { status: 400 },
    );
  }

  // --- Section 7: Mahjong session ---

  const mahjongInterested = body.mahjongInterested === true;
  const mahjongScreenshotPath = cleanScreenshotPath(body.mahjongScreenshotPath, "mahjong");

  if (body.mahjongInterested !== true && body.mahjongInterested !== false) {
    return NextResponse.json(
      { error: "Please tell us whether you are interested in the Mahjong session." },
      { status: 400 },
    );
  }

  if (mahjongInterested) {
    if (!PAYMENT_METHOD_VALUES.includes(mahjongPaymentMethod)) {
      return NextResponse.json(
        { error: "Please choose how you will pay the Mahjong session fee." },
        { status: 400 },
      );
    }

    if (mahjongPaymentMethod === "upi" && !mahjongScreenshotPath) {
      return NextResponse.json(
        { error: "Please upload a screenshot of your Mahjong UPI payment." },
        { status: 400 },
      );
    }

    if (mahjongPaymentMethod === "cash" && body.mahjongCashConfirmed !== true) {
      return NextResponse.json(
        { error: "Please confirm that you will pay the Mahjong fee in cash." },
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

  // Partner details only belong to doubles entries — drop anything a player
  // typed before switching back to a singles category.
  const doubles = isDoublesCategory(playingCategory);
  const upi = paymentMethod === "upi";
  const mahjongUpi = mahjongInterested && mahjongPaymentMethod === "upi";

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
    payment_method: paymentMethod,
    payment_screenshot_path: upi ? paymentScreenshotPath : null,
    mahjong_interested: mahjongInterested,
    mahjong_payment_method: mahjongInterested ? mahjongPaymentMethod : null,
    mahjong_payment_screenshot_path: mahjongUpi ? mahjongScreenshotPath : null,
    mahjong_cash_confirmed:
      mahjongInterested && mahjongPaymentMethod === "cash" && body.mahjongCashConfirmed === true,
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
