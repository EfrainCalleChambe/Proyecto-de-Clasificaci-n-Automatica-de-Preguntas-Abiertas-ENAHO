import type { NextConfig } from "next";

const demo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
const demoBasePath = "/Proyecto-de-Clasificaci-n-Automatica-de-Preguntas-Abiertas-ENAHO";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  ...(demo ? {
    output: "export" as const,
    distDir: ".next-demo",
    basePath: demoBasePath,
    trailingSlash: true,
    images: { unoptimized: true },
  } : {}),
};

export default nextConfig;
