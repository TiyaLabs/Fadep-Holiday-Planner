import { NextResponse } from "next/server";
import { readTripsDocument, writeTripsDocument } from "@/lib/storage";
import type { CoupleProfile, TripsDocument } from "@/lib/types";

function getCoupleProfile(): CoupleProfile {
  return {
    partnerOne: process.env.PARTNER_ONE_NAME?.trim() || "Pasangan 1",
    partnerTwo: process.env.PARTNER_TWO_NAME?.trim() || "Pasangan 2",
  };
}

export async function GET() {
  try {
    const doc = await readTripsDocument();
    return NextResponse.json({
      ...doc,
      profile: getCoupleProfile(),
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal membaca data liburan dari server." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<TripsDocument>;
    if (!Array.isArray(body.trips)) {
      return NextResponse.json(
        { error: "Format data liburan tidak valid." },
        { status: 400 }
      );
    }

    const doc: TripsDocument = {
      trips: body.trips,
      activeTripId: typeof body.activeTripId === "string" ? body.activeTripId : null,
    };

    await writeTripsDocument(doc);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan data liburan ke server." },
      { status: 500 }
    );
  }
}
