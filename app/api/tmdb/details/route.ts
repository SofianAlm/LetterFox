import { NextResponse } from "next/server";
import { getTitleDetails } from "@/lib/tmdb";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const type = params.get("type") === "tv" ? "tv" : "movie";
  const id = Number(params.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Identifiant invalide." }, { status: 400 });
  }

  try {
    return NextResponse.json(await getTitleDetails(type, id));
  } catch {
    return NextResponse.json({ error: "Détails indisponibles." }, { status: 502 });
  }
}
