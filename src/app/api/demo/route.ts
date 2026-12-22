import { after, NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { createDemo, DEMO_DURATION_MS, removeExpiredDemos } from "@/lib/demo";
import { clientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const userId = await createDemo(clientIp(req));
    // Além da limpeza diária, sem fazer o visitante esperar.
    after(() => removeExpiredDemos().catch(console.error));
    return await startSession(NextResponse.json({ ok: true }, { status: 201 }), userId, DEMO_DURATION_MS);
  } catch (error) {
    return errorResponse(error);
  }
}
