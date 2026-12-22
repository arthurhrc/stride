import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "./auth";

/** Erro esperado: a mensagem é exibida para quem fez a requisição. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

export const notFound = () => new ApiError(404, "Não encontrado");

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSession>>>["user"];

export async function readBody<S extends z.ZodType>(req: NextRequest, schema: S): Promise<z.output<S>> {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new ApiError(400, "Dados inválidos");
  return parsed.data;
}

export function errorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  // Registro removido por outra pessoa entre a checagem e a escrita.
  if (error instanceof Error && "code" in error && error.code === "P2025") {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  }
  console.error(error);
  return NextResponse.json({ error: "Erro interno" }, { status: 500 });
}

interface Options<S extends z.ZodType> {
  body?: S;
  status?: number;
}

interface HandlerInput<S extends z.ZodType> {
  req: NextRequest;
  user: SessionUser;
  params: Record<string, string>;
  body: z.output<S>;
}

/** Rota autenticada: resolve sessão, corpo e erros, e serializa o retorno como JSON. */
export function route<S extends z.ZodType>(
  { body: schema, status = 200 }: Options<S>,
  handler: (input: HandlerInput<S>) => Promise<unknown>
) {
  return async (req: NextRequest, context?: { params: Promise<Record<string, string>> }) => {
    try {
      const session = await getSession();
      if (!session) throw new ApiError(401, "Não autenticado");
      const params = (await context?.params) ?? {};
      const body = (schema ? await readBody(req, schema) : undefined) as z.output<S>;
      const result = await handler({ req, user: session.user, params, body });
      if (result instanceof Response) return result;
      return NextResponse.json(result, { status });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
