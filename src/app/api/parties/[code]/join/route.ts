import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getSupabase,
  hashToken,
  isJsonObject,
  partyApiError,
  type PartyRouteContext,
} from "../shared";

export async function POST(
  request: NextRequest,
  context: PartyRouteContext
) {
  try {
    const { code } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 }
      );
    }

    if (!isJsonObject(body)) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    const guestName =
      typeof body.guestName === "string" ? body.guestName.trim() : "";

    if (!guestName) {
      return NextResponse.json(
        { error: "Guest name is required." },
        { status: 400 }
      );
    }

    if (guestName.length > 40) {
      return NextResponse.json(
        { error: "Guest name must be 40 characters or fewer." },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    const { data: party, error: partyError } = await supabase
      .from("parties")
      .select("id")
      .eq("party_code", code.toUpperCase())
      .maybeSingle();

    if (partyError) {
      return partyApiError(partyError, "Unable to join party.");
    }

    if (!party) {
      return NextResponse.json({ error: "Party not found." }, { status: 404 });
    }

    const guestToken = randomBytes(24).toString("hex");
    const { data: guest, error: guestError } = await supabase
      .from("guests")
      .insert({
        party_id: party.id,
        guest_name: guestName,
        guest_token_hash: hashToken(guestToken),
      })
      .select("id, guest_name")
      .single();

    if (guestError) {
      return partyApiError(guestError, "Unable to join party.");
    }

    return NextResponse.json({
      success: true,
      guest,
      guestToken,
    });
  } catch (error) {
    return partyApiError(error, "Unable to join party.");
  }
}
