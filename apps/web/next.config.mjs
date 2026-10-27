import fs from "node:fs";
import { URL } from "node:url";

// The installed version is the root package's version, which is bumped for each release. It is read at build
// time, since the runtime image has no git history to ask.
const root = JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Turns on next/navigation's forbidden()/unauthorized(), which the guild
  // pages use to return an actual 403/401 instead of faking it with notFound().
  experimental: {
    authInterrupts: true,
    // Next stops reading a request body at 10 MB. A reply with 8 MB of files is about 10.7 MB once encoded.
    proxyClientMaxBodySize: "12mb",
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: root.version ?? "0.0.0",
  },
  poweredByHeader: false,
  // Nothing here is meant to be shown inside another site's frame, and a
  // dashboard that can be framed can be clicked through. frame-ancestors is the
  // modern control and X-Frame-Options covers browsers that ignore it.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  // next dev otherwise writes a pair of editor tooling files into this
  // directory on every run. They are generated output, not project files.
  agentRules: false,
};

export default nextConfig;
