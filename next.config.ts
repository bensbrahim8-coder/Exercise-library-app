import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // If you run `npm run dev` and open the app from another device (e.g. testing on your
  // phone via your computer's LAN IP), Next.js blocks that cross-origin dev connection by
  // default and the page will render but nothing will be interactive. Add your machine's
  // LAN IP here to allow it — see README "Testing on your phone during development".
  // allowedDevOrigins: ["192.168.1.23"],
};

export default nextConfig;
