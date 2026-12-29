// Lớp chặn đầu tiên (Next.js 16 đổi tên middleware thành proxy)
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verify } from "./lib/session";

export async function proxy(req: NextRequest) {
  if (await verify(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  // /api/* tự kiểm tra quyền riêng
  matcher: ["/((?!login|api/|_next/|favicon.ico|robots.txt).*)"],
};
