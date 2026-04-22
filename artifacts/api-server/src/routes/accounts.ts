import { Router, type IRouter } from "express";
import {
  ClaimAccountResponse,
  GetStatsResponse,
} from "@workspace/api-zod";
import { claimOne, stats } from "../lib/store";

const router: IRouter = Router();

router.post("/accounts/claim", (_req, res) => {
  const acc = claimOne();
  if (!acc) {
    res.status(404).json({ error: "Hết tài khoản, vui lòng quay lại sau" });
    return;
  }
  const data = ClaimAccountResponse.parse({
    id: acc.id,
    username: acc.username,
    password: acc.password,
    note: acc.note,
  });
  res.json(data);
});

router.get("/accounts/stats", (_req, res) => {
  const data = GetStatsResponse.parse(stats());
  res.json(data);
});

export default router;
