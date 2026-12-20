import type { NextConfig } from "next";

// BUILD_TARGET=apk — статический экспорт для Android-приложения (см. scripts/build-apk.sh):
// весь интерфейс складывается в папку out/ и кладётся внутрь APK.
const apk = process.env.BUILD_TARGET === "apk";

const nextConfig: NextConfig = apk ? { output: "export", images: { unoptimized: true } } : {};

export default nextConfig;
