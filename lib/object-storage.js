import "server-only";

import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const OBJECT_REFERENCE_PREFIX = "neon-object://";
let storageConfig;

function getStorageConfig() {
  if (storageConfig) return storageConfig;

  const endpoint = process.env.NEON_STORAGE_ENDPOINT;
  const bucket = process.env.NEON_STORAGE_BUCKET;
  const region = process.env.NEON_STORAGE_REGION;
  const accessKeyId = process.env.NEON_STORAGE_ACCESS_KEY_ID;
  const secretAccessKey = process.env.NEON_STORAGE_SECRET_ACCESS_KEY;

  if (!endpoint || !bucket || !region || !accessKeyId || !secretAccessKey) {
    throw new Error("Neon object storage is not configured.");
  }

  storageConfig = {
    bucket,
    client: new S3Client({
      endpoint,
      region,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    }),
  };
  return storageConfig;
}

function objectKeyFromReference(reference) {
  const key = reference.slice(OBJECT_REFERENCE_PREFIX.length);

  if (
    !key.startsWith("portfolio/") ||
    key.includes("\\") ||
    key.split("/").some((part) => part === ".." || part === ".")
  ) {
    throw new Error("Invalid Neon object storage reference.");
  }

  return key;
}

export function createObjectReference(key) {
  return `${OBJECT_REFERENCE_PREFIX}${key}`;
}

export async function uploadObject({ key, body, contentType, cacheControl }) {
  const { bucket, client } = getStorageConfig();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: cacheControl,
    }),
  );
}

async function signedObjectUrl(reference) {
  const { bucket, client } = getStorageConfig();

  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: objectKeyFromReference(reference),
    }),
    { expiresIn: 3600 },
  );
}

export async function resolveObjectReferences(value) {
  if (typeof value === "string" && value.startsWith(OBJECT_REFERENCE_PREFIX)) {
    return signedObjectUrl(value);
  }

  if (Array.isArray(value)) {
    return Promise.all(value.map(resolveObjectReferences));
  }

  if (value && typeof value === "object") {
    const entries = await Promise.all(
      Object.entries(value).map(async ([key, item]) => [
        key,
        await resolveObjectReferences(item),
      ]),
    );
    return Object.fromEntries(entries);
  }

  return value;
}
