import { after, NextRequest, NextResponse } from "next/server";
import { ApiError, errorResponse } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { createDemo, DEMO_DURATION_MS, removeExpiredDemos } from "@/lib/demo";
import { clientIp, isRateLimited } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    if (isRateLimited(`demo:${clientIp(req)}`, 10, 60 * 60 * 1000)) {
      throw new ApiError(429, "Muitas demonstrações abertas. Tente de novo mais tarde ou crie uma conta.");
    }
    const userId = await createDemo();
    // A limpeza acontece depois da resposta, sem fazer o visitante esperar.
    after(() => removeExpiredDemos().catch(console.error));
    return await startSession(NextResponse.json({ ok: true }, { status: 201 }), userId, DEMO_DURATION_MS);
  } catch (error) {
    return errorResponse(error);
  }
}
