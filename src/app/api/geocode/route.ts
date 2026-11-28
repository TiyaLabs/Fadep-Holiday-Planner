import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

interface NominatimRow {
  display_name: string;
  lat: string;
  lon: string;
  type?: string;
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "6");
    url.searchParams.set("q", q);

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "FaDepPlanner/1.0 (private couple holiday planner)",
        "Accept-Language": "id,en",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Layanan pencarian peta sedang sibuk. Coba lagi sebentar." },
        { status: 502 }
      );
    }

    const rows = (await res.json()) as NominatimRow[];
    const results = rows.map((row) => ({
      displayName: row.display_name,
      lat: Number(row.lat),
      lng: Number(row.lon),
      type: row.type || "place",
    }));

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke OpenStreetMap. Kamu tetap bisa klik peta langsung." },
      { status: 502 }
    );
  }
}
