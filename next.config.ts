import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: true,
  output: 'export',
  trailingSlash: true, // 정적 사이트로 내보내기 설정
  // basePath: '',     // 기본 경로 (필요 시 수정)
};

export default nextConfig;
