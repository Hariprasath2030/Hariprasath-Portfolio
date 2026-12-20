import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "portfolio_admin_session";
const SESSION_MAX_AGE = 60 * 60 * 8;

function isConfigured() {
  return Boolean(
    process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD &&
      process.env.ADMIN_SESSION_SECRET &&
      process.env.ADMIN_SESSION_SECRET.length >= 32,
  );
}

function safeEqual(first, second) {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);

  return firstBuffer.length === secondBuffer.length && timingSafeEqual(firstBuffer, secondBuffer);
}

function sign(payload) {
  return createHmac("sha256", process.env.ADMIN_SESSION_SECRET)
    .update(payload)
    .digest("base64url");
}

export function isAdminConfigured() {
  return isConfigured();
}

export function isValidAdminCredentials(email, password) {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const configuredPassword = process.env.ADMIN_PASSWORD ?? "";
  const suppliedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const suppliedPassword = typeof password === "string" ? password : "";

  return (
    isConfigured() &&
    safeEqual(suppliedEmail, configuredEmail) &&
    safeEqual(suppliedPassword, configuredPassword)
  );
}

export async function createAdminSession() {
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const payload = Buffer.from(
    JSON.stringify({ email, expiresAt: Date.now() + SESSION_MAX_AGE * 1000 }),
  ).toString("base64url");
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getAdminSession() {
  if (!isConfigured()) {
    return { configured: false, user: null, isAdmin: false };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value ?? "";
  const separator = token.lastIndexOf(".");

  if (separator < 1) {
    return { configured: true, user: null, isAdmin: false };
  }

  const payload = token.slice(0, separator);
  const suppliedSignature = token.slice(separator + 1);
  if (!safeEqual(suppliedSignature, sign(payload))) {
    return { configured: true, user: null, isAdmin: false };
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const configuredEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();

    if (
      session.email !== configuredEmail ||
      typeof session.expiresAt !== "number" ||
      session.expiresAt <= Date.now()
    ) {
      return { configured: true, user: null, isAdmin: false };
    }

    return {
      configured: true,
      user: { email: configuredEmail },
      isAdmin: true,
    };
  } catch {
    return { configured: true, user: null, isAdmin: false };
  }
}
