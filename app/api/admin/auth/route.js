import { NextResponse } from "next/server";
import {
  clearAdminSession,
  createAdminSession,
  isAdminConfigured,
  isValidAdminCredentials,
} from "../../../../lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin authentication needs ADMIN_EMAIL, ADMIN_PASSWORD, and a 32-character ADMIN_SESSION_SECRET." },
      { status: 503 },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const action = body?.action;

  if (action === "logout") {
    await clearAdminSession();
    return NextResponse.json({ success: true });
  }

  if (action === "login") {
    if (!isValidAdminCredentials(body?.email, body?.password)) {
      return NextResponse.json(
        { error: "The email or password could not be verified." },
        { status: 401 },
      );
    }

    await createAdminSession();
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unsupported authentication action." }, { status: 400 });
}
