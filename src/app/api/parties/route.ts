
// import { NextRequest, NextResponse } from "next/server";
// import { createClient } from "@supabase/supabase-js";
// import { randomBytes, createHash } from "crypto";



// const supabase = createClient(
//   process.env.NEXT_PUBLIC_SUPABASE_URL!,
//   process.env.SUPABASE_SECRET_KEY!,
//   {
//     auth: {
//       autoRefreshToken: false,
//       persistSession: false,
//     },
//   }
// );

// function hashToken(token: string) {
//   return createHash("sha256").update(token).digest("hex");
// }

// export async function POST(request: NextRequest) {
//   try {
//     const body = await request.json();

//     const partyName = String(body.partyName || "").trim();
//     const hostName = String(body.hostName || "").trim();
//     const theme = String(body.theme || "golden-night");
//     const description = String(body.description || "").trim();

//     if (!partyName || !hostName) {
//       return NextResponse.json(
//         { error: "Party name and host name are required." },
//         { status: 400 }
//       );
//     }

//     if (partyName.length > 60 || hostName.length > 40 ||
//         description.length > 300) {
//       return NextResponse.json(
//         { error: "One or more fields are too long." },
//         { status: 400 }
//       );
//     }

//     const allowedThemes = [
//       "golden-night",
//       "midnight-blue",
//       "rose-gold",
//       "disco-night",
//     ];

//     if (!allowedThemes.includes(theme)) {
//       return NextResponse.json(
//         { error: "Invalid party theme." },
//         { status: 400 }
//       );
//     }

//     const partyCode = randomBytes(4).toString("hex").toUpperCase();
//     const hostToken = randomBytes(32).toString("hex");

//     const { data, error } = await supabase
//       .from("parties")
//       .insert({
//         party_code: partyCode,
//         party_name: partyName,
//         host_name: hostName,
//         theme,
//         description,
//         host_token_hash: hashToken(hostToken),
//         unlock_at: "2027-01-01T00:00:00+05:30",
//       })
//       .select("id, party_code, party_name")
//       .single();

//     if (error) {
//       console.error("Party creation error:", error.message);

//       return NextResponse.json(
//         { error: "Unable to create party. Please try again." },
//         { status: 500 }
//       );
//     }

//     const origin = request.nextUrl.origin;

//     return NextResponse.json({
//       success: true,
//       party: data,
//       hostAccessUrl:
//         `${origin}/party/${data.party_code}?host=${hostToken}`,
//       inviteUrl:
//         `${origin}/party/${data.party_code}`,
//     });

//   } catch {
//     return NextResponse.json(
//       { error: "Something went wrong." },
//       { status: 500 }
//     );
//   }
// }

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, createHash } from "crypto";

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("Supabase environment variables are missing. Check .env.local");
  }

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const partyName = String(body.partyName || "").trim();
    const hostName = String(body.hostName || "").trim();
    const theme = String(body.theme || "golden-night");
    const description = String(body.description || "").trim();

    if (!partyName || !hostName) {
      return NextResponse.json(
        { error: "Party name and host name are required." },
        { status: 400 }
      );
    }

    if (
      partyName.length > 60 ||
      hostName.length > 40 ||
      description.length > 300
    ) {
      return NextResponse.json(
        { error: "One or more fields are too long." },
        { status: 400 }
      );
    }

    const allowedThemes = [
      "golden-night",
      "midnight-blue",
      "rose-gold",
      "disco-night",
    ];

    if (!allowedThemes.includes(theme)) {
      return NextResponse.json(
        { error: "Invalid party theme." },
        { status: 400 }
      );
    }

    const supabase = getSupabase();

    const partyCode = randomBytes(4).toString("hex").toUpperCase();
    const hostToken = randomBytes(32).toString("hex");

    const { data, error } = await supabase
      .from("parties")
      .insert({
        party_code: partyCode,
        party_name: partyName,
        host_name: hostName,
        theme,
        description,
        host_token_hash: hashToken(hostToken),
        unlock_at: "2027-01-01T00:00:00+05:30",
      })
      .select("id, party_code, party_name")
      .single();

    if (error) {
      console.error("Supabase party creation error:", error);

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    const origin = request.nextUrl.origin;

    return NextResponse.json({
      success: true,
      party: data,
      hostAccessUrl: `${origin}/party/${data.party_code}?host=${hostToken}`,
      inviteUrl: `${origin}/party/${data.party_code}`,
    });

  } catch (error) {
    console.error("Party API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unknown server error",
      },
      { status: 500 }
    );
  }
}
