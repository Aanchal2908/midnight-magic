import { createHash } from "crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export type PartyRouteContext = {
  params: Promise<{ code: string }>;
};

export function getSupabase() {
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

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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

export function partyApiError(error: unknown, fallback: string) {
  console.error("Party API error:", error);

  return NextResponse.json(
    {
      error:
        process.env.NODE_ENV === "development"
          ? getErrorMessage(error)
          : fallback,
    },
    { status: 500 }
  );
}

type GuestVerification =
  | { kind: "verified"; partyId: string; guestId: string }
  | { kind: "party-not-found" }
  | { kind: "invalid-token" }
  | { kind: "error"; error: unknown };

export async function verifyPartyGuest(
  supabase: ReturnType<typeof getSupabase>,
  code: string,
  guestToken: string
): Promise<GuestVerification> {
  const { data: party, error: partyError } = await supabase
    .from("parties")
    .select("id")
    .eq("party_code", code.toUpperCase())
    .maybeSingle();

  if (partyError) {
    return { kind: "error", error: partyError };
  }

  if (!party) {
    return { kind: "party-not-found" };
  }

  if (!guestToken) {
    return { kind: "invalid-token" };
  }

  const { data: guest, error: guestError } = await supabase
    .from("guests")
    .select("id")
    .eq("party_id", party.id)
    .eq("guest_token_hash", hashToken(guestToken))
    .maybeSingle();

  if (guestError) {
    return { kind: "error", error: guestError };
  }

  if (!guest) {
    return { kind: "invalid-token" };
  }

  return {
    kind: "verified",
    partyId: party.id,
    guestId: guest.id,
  };
}
