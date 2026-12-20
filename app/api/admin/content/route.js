import { NextResponse } from "next/server";
import { getAdminSession } from "../../../../lib/admin-auth";
import { getSql } from "../../../../lib/neon";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorize() {
  const session = await getAdminSession();
  if (!session.configured) {
    return { response: NextResponse.json({ error: "Admin is not configured." }, { status: 503 }) };
  }
  if (!session.isAdmin) {
    return { response: NextResponse.json({ error: "Not authorized." }, { status: 401 }) };
  }
  return { response: null };
}

function contentDatabaseError(operation, error) {
  console.error(`Could not ${operation} portfolio content.`, {
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });

  if (error.code === "42P01") {
    return NextResponse.json(
      { error: "The portfolio_content table is missing. Apply neon/schema.sql to the Neon database." },
      { status: 503 },
    );
  }

  return NextResponse.json(
    { error: `Could not ${operation} portfolio content.` },
    { status: 500 },
  );
}

export async function GET() {
  const { response } = await authorize();
  if (response) return response;

  let rows;
  try {
    const sql = getSql();
    rows = await sql`
      SELECT content, updated_at
      FROM public.portfolio_content
      WHERE id = 'primary'
      LIMIT 1
    `;
  } catch (error) {
    return contentDatabaseError("read", error);
  }
  if (!rows[0]) {
    return NextResponse.json(
      { error: "Portfolio content has not been initialized. Follow the setup guide and run npm run seed:portfolio." },
      { status: 404 },
    );
  }

  return NextResponse.json(rows[0], { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request) {
  const { response } = await authorize();
  if (response) return response;

  const raw = await request.text();
  if (raw.length > 1_000_000) {
    return NextResponse.json({ error: "The content document is too large." }, { status: 413 });
  }

  let content;
  try {
    content = JSON.parse(raw)?.content;
  } catch {
    return NextResponse.json({ error: "The content document is invalid." }, { status: 400 });
  }

  if (
    !content ||
    typeof content !== "object" ||
    Array.isArray(content) ||
    !content.settings ||
    !content.hero ||
    !content.projects ||
    !content.navigation
  ) {
    return NextResponse.json({ error: "Required portfolio sections are missing." }, { status: 400 });
  }

  try {
    const sql = getSql();
    await sql`
      INSERT INTO public.portfolio_content (id, content, updated_at)
      VALUES ('primary', ${JSON.stringify(content)}::jsonb, now())
      ON CONFLICT (id)
      DO UPDATE SET content = EXCLUDED.content, updated_at = now()
    `;
  } catch (error) {
    return contentDatabaseError("save", error);
  }

  return NextResponse.json({ success: true, savedAt: new Date().toISOString() });
}
