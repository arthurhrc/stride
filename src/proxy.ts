import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PAGES = ["/", "/login", "/register", "/demo"];

/**
 * Primeira barreira: só olha se o cookie existe. A validade da sessão é checada no servidor,
 * e por isso quem tem cookie não é mandado de /login para /app aqui: com uma sessão
 * inválida, as duas páginas se redirecionariam para sempre.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // As rotas da API respondem 401 em JSON por conta própria.
  if (pathname.startsWith("/api/") || PUBLIC_PAGES.includes(pathname)) return NextResponse.next();
  if (!req.cookies.has("stride_session")) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
