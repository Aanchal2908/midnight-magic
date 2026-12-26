import { createHash } from "crypto";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ code: string }>;
};

type Row = Record<string, unknown>;

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("Supabase environment variables are missing.");
  }

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function getSafeMetadata(rows: Row[], allowedFields: string[]) {
  return rows.map((row) =>
    Object.fromEntries(
      allowedFields
        .filter((field) => field in row)
        .map((field) => [field, row[field]])
    )
  );
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Unknown server error";
}

function partyApiError(error: unknown) {
  console.error("Party API error:", error);

  return NextResponse.json(
    {
      error:
        process.env.NODE_ENV === "development"
          ? getErrorMessage(error)
          : "Unable to load party.",
    },
    { status: 500 }
  );
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { code } = await context.params;
    const host = request.nextUrl.searchParams.get("host");
    const supabase = getSupabase();

    const { data: party, error: partyError } = await supabase
      .from("parties")
      .select(
        "id, party_code, party_name, host_name, theme, description, host_token_hash, unlock_at"
      )
      .eq("party_code", code.toUpperCase())
      .maybeSingle();

    if (partyError) {
      return partyApiError(partyError);
    }

    if (!party) {
      return NextResponse.json({ error: "Party not found." }, { status: 404 });
    }

    const { host_token_hash: hostTokenHash, ...publicParty } = party;

    if (host === null || host === "") {
      return NextResponse.json({ isHost: false, party: publicParty });
    }

    const isHost =
      createHash("sha256").update(host).digest("hex") === hostTokenHash;

    if (!isHost) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 403 });
    }

    const isUnlocked = new Date() >= new Date(party.unlock_at);
    const [guestResult, giftResult, letterResult] = await Promise.all([
      supabase
        .from("guests")
        .select("*", { count: "exact" })
        .eq("party_id", party.id),
      supabase
        .from("gifts")
        .select("*", { count: "exact" })
        .eq("party_id", party.id),
      supabase
        .from("letters")
        .select("*", { count: "exact" })
        .eq("party_id", party.id),
    ]);

    if (guestResult.error) {
      console.error("Party API error:", guestResult.error);
    }
    if (giftResult.error) {
      console.error("Party API error:", giftResult.error);
    }
    if (letterResult.error) {
      console.error("Party API error:", letterResult.error);
    }

    const guests = guestResult.error ? [] : guestResult.data ?? [];
    const gifts = giftResult.error ? [] : giftResult.data ?? [];
    const letters = letterResult.error ? [] : letterResult.data ?? [];

    return NextResponse.json({
      party: publicParty,
      isHost: true,
      guests: isUnlocked
        ? guests
        : getSafeMetadata(guests, ["id", "guest_name", "name"]),
      gifts: isUnlocked
        ? gifts
        : getSafeMetadata(gifts, [
            "id",
            "sender_id",
            "sender_name",
            "recipient_id",
            "recipient_name",
          ]),
      letters: isUnlocked
        ? letters
        : getSafeMetadata(letters, [
            "id",
            "sender_id",
            "sender_name",
            "recipient_id",
            "recipient_name",
          ]),
      guestCount: guestResult.error ? 0 : guestResult.count ?? guests.length,
      giftCount: giftResult.error ? 0 : giftResult.count ?? gifts.length,
      letterCount: letterResult.error ? 0 : letterResult.count ?? letters.length,
      isUnlocked,
    });
  } catch (error) {
    return partyApiError(error);
  }
}