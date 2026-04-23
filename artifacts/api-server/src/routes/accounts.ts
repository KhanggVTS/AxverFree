import { Router, type IRouter } from "express";
import {
  ClaimAccountResponse,
  GetStatsResponse,
  GetRecentClaimsResponse,
  ReportAccountParams,
  ReportAccountResponse,
} from "@workspace/api-zod";
import {
  claimOne,
  publicStats,
  recentClaims,
  reportAccount,
  type Tier,
  type Game,
} from "../lib/store";

const router: IRouter = Router();

router.post("/accounts/claim", (req, res) => {
  const tierParam = req.query.tier;
  const gameParam = req.query.game;
  const tier =
    typeof tierParam === "string" && ["free", "vip", "premium"].includes(tierParam)
      ? (tierParam as Tier)
      : undefined;
  const game =
    typeof gameParam === "string" && ["tsunami", "bloxfruits"].includes(gameParam)
      ? (gameParam as Game)
      : undefined;
  const acc = claimOne({ tier, game });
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
    game: acc.game,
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

router.post("/accounts/:id/report", (req, res) => {
  const parsed = ReportAccountParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Yêu cầu không hợp lệ" });
    return;
  }
  const ok = reportAccount(parsed.data.id);
  if (!ok) {
    res.status(404).json({ error: "Không tìm thấy tài khoản" });
    return;
  }
  const data = ReportAccountResponse.parse({ ok: true });
  res.json(data);
});

export default router;
