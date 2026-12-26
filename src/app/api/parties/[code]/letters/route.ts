import { NextRequest, NextResponse } from "next/server";
import {
  getSupabase,
  isJsonObject,
  partyApiError,
  type PartyRouteContext,
  verifyPartyGuest,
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

    const guestToken =
      typeof body.guestToken === "string" ? body.guestToken : "";
    const recipientName =
      typeof body.recipientName === "string" ? body.recipientName.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!recipientName) {
      return NextResponse.json(
        { error: "Recipient name is required." },
        { status: 400 }
      );
    }

    if (recipientName.length > 40) {
      return NextResponse.json(
        { error: "Recipient name must be 40 characters or fewer." },
        { status: 400 }
      );
    }

    if (!message) {
      return NextResponse.json(
        { error: "Letter message is required." },
        { status: 400 }
      );
    }

    if (message.length > 1000) {
      return NextResponse.json(
        { error: "Letter message must be 1,000 characters or fewer." },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    const verification = await verifyPartyGuest(
      supabase,
      code,
      guestToken
    );

    if (verification.kind === "error") {
      return partyApiError(verification.error, "Unable to verify guest.");
    }

    if (verification.kind === "party-not-found") {
      return NextResponse.json({ error: "Party not found." }, { status: 404 });
    }

    if (verification.kind === "invalid-token") {
      return NextResponse.json({ error: "Invalid guest token." }, { status: 401 });
    }

    const { data: letter, error: letterError } = await supabase
      .from("letters")
      .insert({
        party_id: verification.partyId,
        sender_id: verification.guestId,
        recipient_name: recipientName,
        message,
      })
      .select("id, recipient_name")
      .single();

    if (letterError) {
      return partyApiError(letterError, "Unable to save letter.");
    }

    return NextResponse.json({ success: true, letter });
  } catch (error) {
    return partyApiError(error, "Unable to save letter.");
  }
}
