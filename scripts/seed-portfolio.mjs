import "dotenv/config";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { neon } from "@neondatabase/serverless";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const requiredEnv = [
  "DATABASE_URL",
  "NEON_STORAGE_ENDPOINT",
  "NEON_STORAGE_BUCKET",
  "NEON_STORAGE_REGION",
  "NEON_STORAGE_ACCESS_KEY_ID",
  "NEON_STORAGE_SECRET_ACCESS_KEY",
];
const missingEnv = requiredEnv.filter((key) => !process.env[key]);

if (missingEnv.length) {
  console.error(`Missing required environment variables: ${missingEnv.join(", ")}`);
  process.exit(1);
}

const source = JSON.parse(
  await readFile(path.join(projectRoot, "neon/seed-content.json"), "utf8"),
);
const assetFiles = source._assetFiles ?? {};
delete source._assetFiles;

const bucket = process.env.NEON_STORAGE_BUCKET;
const storage = new S3Client({
  endpoint: process.env.NEON_STORAGE_ENDPOINT,
  region: process.env.NEON_STORAGE_REGION,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.NEON_STORAGE_ACCESS_KEY_ID,
    secretAccessKey: process.env.NEON_STORAGE_SECRET_ACCESS_KEY,
  },
});
const sql = neon(process.env.DATABASE_URL);

function setAtPath(object, pathString, value) {
  const pathParts = pathString.split(".");
  let current = object;

  for (const part of pathParts.slice(0, -1)) {
    current = /^\d+$/.test(part) ? current[Number(part)] : current[part];
    if (!current) {
      throw new Error(`Seed asset path does not exist: ${pathString}`);
    }
  }

  const last = pathParts.at(-1);
  if (/^\d+$/.test(last)) current[Number(last)] = value;
  else current[last] = value;
}

function objectReference(key) {
  return `neon-object://${key}`;
}

for (const [contentPath, relativeFile] of Object.entries(assetFiles)) {
  const filePath = path.resolve(projectRoot, relativeFile);
  if (!filePath.startsWith(`${projectRoot}${path.sep}`)) {
    throw new Error(`Seed asset path must stay inside the project: ${relativeFile}`);
  }

  const bytes = await readFile(filePath);
  const extension = path.extname(filePath).toLowerCase();
  const contentType =
    extension === ".jpg" || extension === ".jpeg"
      ? "image/jpeg"
      : extension === ".png"
        ? "image/png"
        : extension === ".webp"
          ? "image/webp"
          : extension === ".gif"
            ? "image/gif"
            : extension === ".pdf"
              ? "application/pdf"
              : null;

  if (!contentType) {
    throw new Error(`Unsupported seed file format: ${relativeFile}`);
  }

  const key = `portfolio/initial/${path.basename(filePath)}`;
  await storage.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  setAtPath(source, contentPath, objectReference(key));
  console.log(`Uploaded ${path.basename(filePath)} to Neon object storage.`);
}

const [existing] = await sql`
  SELECT id
  FROM public.portfolio_content
  WHERE id = 'primary'
  LIMIT 1
`;

if (existing) {
  console.log("Portfolio content already exists; left it unchanged.");
  console.log("Seed files are uploaded. Update image and document references from the admin dashboard if needed.");
  process.exit(0);
}

await sql`
  INSERT INTO public.portfolio_content (id, content)
  VALUES ('primary', ${JSON.stringify(source)}::jsonb)
`;

console.log("Portfolio content seeded in Neon.");
