import { jwtVerify, SignJWT } from "jose";

export const COOKIE = "session";
export const MAX_AGE = 60 * 60 * 24 * 7;

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET phải dài ít nhất 32 ký tự");
  return new TextEncoder().encode(s);
}

export type Session = { uid: number; v: number };

export const sign = (s: Session) =>
  new SignJWT(s).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(key());

export async function verify(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return { uid: Number(payload.uid), v: Number(payload.v) };
  } catch {
    return null;
  }
}
