import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // O endereço antigo leva ao novo. A API fica de fora: tarefas agendadas não seguem redirecionamento.
  redirects: async () => [
    {
      source: "/:path((?!api/).*)",
      has: [{ type: "host", value: "stride-orpin-ten.vercel.app" }],
      destination: "https://stride.arthurcarvalho.dev/:path",
      permanent: true,
    },
  ],
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
};

export default nextConfig;
