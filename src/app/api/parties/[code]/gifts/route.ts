import { NextRequest, NextResponse } from "next/server";
import {
  getSupabase,
  isJsonObject,
  partyApiError,
  type PartyRouteContext,
  verifyPartyGuest,
} from "../shared";

const giftTypes = [
  "golden-box",
  "rose-gold-box",
  "midnight-blue-box",
  "surprise-box",
] as const;

function isGiftType(value: string): value is (typeof giftTypes)[number] {
  return giftTypes.some((giftType) => giftType === value);
}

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
    const giftType =
      typeof body.giftType === "string" ? body.giftType : "";
    const giftMessage =
      typeof body.giftMessage === "string" ? body.giftMessage.trim() : "";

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

    if (!isGiftType(giftType)) {
      return NextResponse.json(
        { error: "Invalid gift type." },
        { status: 400 }
      );
    }

    if (
      body.giftMessage !== undefined &&
      body.giftMessage !== null &&
      typeof body.giftMessage !== "string"
    ) {
      return NextResponse.json(
        { error: "Gift message must be text." },
        { status: 400 }
      );
    }

    if (giftMessage.length > 300) {
      return NextResponse.json(
        { error: "Gift message must be 300 characters or fewer." },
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

    const { data: gift, error: giftError } = await supabase
      .from("gifts")
      .insert({
        party_id: verification.partyId,
        sender_id: verification.guestId,
        recipient_name: recipientName,
        gift_type: giftType,
        gift_message: giftMessage || null,
      })
      .select("id, recipient_name, gift_type")
      .single();

    if (giftError) {
      return partyApiError(giftError, "Unable to save gift.");
    }

    return NextResponse.json({ success: true, gift });
  } catch (error) {
    return partyApiError(error, "Unable to save gift.");
  }
}
