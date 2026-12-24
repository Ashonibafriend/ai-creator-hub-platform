// Cloudflare dashboard runs `npm run build`; OpenNext internally also runs
// `npm run build` to build the Next app. Guard against infinite recursion:
// first call -> OpenNext, nested call -> plain next build.
import { execSync } from "node:child_process";
const cmd = process.env.OPENNEXT_BUILDING
  ? "npx next build"
  : "npx opennextjs-cloudflare build";
execSync(cmd, { stdio: "inherit", env: { ...process.env, OPENNEXT_BUILDING: "1" } });
