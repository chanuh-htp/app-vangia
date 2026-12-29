import { currentUser } from "@/lib/auth";
import { dataVersion } from "@/lib/listings";

export async function GET() {
  if (!(await currentUser())) return Response.json({}, { status: 401 });
  return Response.json({ version: (await dataVersion())?.id ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}
