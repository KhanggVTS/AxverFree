import { Router, type IRouter, type Request } from "express";
import {
  ClaimAccountResponse,
  GetStatsResponse,
  GetRecentClaimsResponse,
} from "@workspace/api-zod";
import { claimOne, publicStats, recentClaims, checkCooldown, type Tier } from "../lib/store";

const router: IRouter = Router();

function getIp(req: Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length) return fwd.split(",")[0].trim();
  if (Array.isArray(fwd) && fwd.length) return fwd[0];
  return req.ip ?? req.socket.remoteAddress ?? "unknown";
}

router.post("/accounts/claim", (req, res) => {
  const ip = getIp(req);
  const wait = checkCooldown(ip);
  if (wait > 0) {
    res.status(429).json({
      error: "Bạn vừa nhận acc rồi, vui lòng quay lại sau.",
      retryAfterSeconds: wait,
    });
    return;
  }
  const tierParam = req.query.tier;
  const tier =
    typeof tierParam === "string" && ["free", "vip", "premium"].includes(tierParam)
      ? (tierParam as Tier)
      : undefined;
  const acc = claimOne({ ip, tier });
  if (!acc) {
    res.status(404).json({ error: "Hết tài khoản, vui lòng quay lại sau" });
    return;
  }
  const data = ClaimAccountResponse.parse({
    id: acc.id,
    username: acc.username,
    password: acc.password,
    note: acc.note,
    tier: acc.tier,
  });
  res.json(data);
});

router.get("/accounts/stats", (_req, res) => {
  const data = GetStatsResponse.parse(publicStats());
  res.json(data);
});

router.get("/accounts/recent", (_req, res) => {
  const data = GetRecentClaimsResponse.parse(recentClaims());
  res.json(data);
});

export default router;
