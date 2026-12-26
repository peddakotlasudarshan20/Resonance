import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [...next, ...ts, { ignores: [".next/**", ".next-test/**", "src/lib/api/schema.d.ts", "next-env.d.ts"] }];
export default config;
