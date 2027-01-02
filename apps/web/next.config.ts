import type { NextConfig } from "next";

const config: NextConfig = {
  // 웹과 앱이 같은 결과물을 쓰도록 정적 파일로 내보냅니다.
  output: "export",
  trailingSlash: true,
};

export default config;
