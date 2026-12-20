import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminSession } from "../../../../lib/admin-auth";
import { createObjectReference, uploadObject } from "../../../../lib/object-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const imageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);
const fileTypes = new Map([["application/pdf", "pdf"]]);

export async function POST(request) {
  const session = await getAdminSession();
  if (!session.configured) {
    return NextResponse.json({ error: "Admin is not configured." }, { status: 503 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  if (
    !process.env.NEON_STORAGE_ENDPOINT ||
    !process.env.NEON_STORAGE_BUCKET ||
    !process.env.NEON_STORAGE_REGION ||
    !process.env.NEON_STORAGE_ACCESS_KEY_ID ||
    !process.env.NEON_STORAGE_SECRET_ACCESS_KEY
  ) {
    return NextResponse.json({ error: "Neon object storage is not configured." }, { status: 503 });
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Upload form is invalid." }, { status: 400 });
  }

  const file = form.get("file");
  if (!file || typeof file.arrayBuffer !== "function") {
    return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
  }
  const extension = imageTypes.get(file.type) ?? fileTypes.get(file.type);
  if (!extension) {
    return NextResponse.json(
      { error: "Use a JPG, PNG, WebP, GIF image, or PDF document." },
      { status: 415 },
    );
  }
  const isImage = imageTypes.has(file.type);
  const maxBytes = isImage ? MAX_IMAGE_BYTES : MAX_DOCUMENT_BYTES;
  if (file.size < 1 || file.size > maxBytes) {
    return NextResponse.json(
      { error: isImage ? "Images must be 4 MB or smaller." : "PDF documents must be 10 MB or smaller." },
      { status: 413 },
    );
  }

  const key = `portfolio/${randomUUID()}.${extension}`;

  try {
    await uploadObject({
      key,
      body: Buffer.from(await file.arrayBuffer()),
      contentType: file.type,
      cacheControl: "public, max-age=31536000, immutable",
    });
  } catch (error) {
    console.error("Neon object storage upload failed:", error);
    return NextResponse.json({ error: "The file could not be uploaded to Neon object storage." }, { status: 502 });
  }

  return NextResponse.json({ url: createObjectReference(key) });
}
