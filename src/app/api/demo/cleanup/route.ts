import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { removeExpiredDemos } from "@/lib/demo";

export const dynamic = "force-dynamic";

/**
 * Chamada uma vez por dia pelo agendador da Vercel (vercel.json).
 * Não exige segredo: só apaga o que já venceu, então chamar de novo não tem efeito.
 */
export async function GET() {
  try {
    return NextResponse.json({ removed: await removeExpiredDemos() });
  } catch (error) {
    return errorResponse(error);
  }
}
