import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import {
  AdminLoginBody,
  AdminLoginResponse,
  AddAccountBody,
  AddAccountResponse,
  ListAccountsResponse,
  DeleteAccountParams,
  DeleteAccountResponse,
  GetAdminStatsResponse,
  BulkAddAccountsBody,
  BulkAddAccountsResponse,
  ClearReportsParams,
  ClearReportsResponse,
} from "@workspace/api-zod";
import {
  addAccount,
  bulkAddAccounts,
  deleteAccount,
  clearReports,
  listAccounts,
  adminStats,
  claimedAccounts,
  type StoredAccount,
} from "../lib/store";

const ADMIN_PASSWORD = "concak123";
const ADMIN_TOKEN = "admin-token-concak";

const router: IRouter = Router();

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = req.header("x-admin-token");
  const auth = req.header("authorization");
  const bearer = auth?.toLowerCase().startsWith("bearer ") ? auth.slice(7) : undefined;
  const queryToken = typeof req.query.token === "string" ? req.query.token : undefined;
  if (token !== ADMIN_TOKEN && bearer !== ADMIN_TOKEN && queryToken !== ADMIN_TOKEN) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

function toAdminAccount(a: StoredAccount) {
  return {
    id: a.id,
    username: a.username,
    password: a.password,
    note: a.note,
    tier: a.tier,
    game: a.game,
    claimed: a.claimed,
    createdAt: a.createdAt,
    claimedAt: a.claimedAt,
    reportCount: a.reportCount ?? 0,
  };
}

router.post("/admin/login", (req, res) => {
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Yêu cầu không hợp lệ" });
    return;
  }
  if (parsed.data.password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Sai mật khẩu" });
    return;
  }
  const data = AdminLoginResponse.parse({ token: ADMIN_TOKEN });
  res.json(data);
});

router.get("/admin/stats", requireAdmin, (_req, res) => {
  const data = GetAdminStatsResponse.parse(adminStats());
  res.json(data);
});

router.get("/admin/accounts", requireAdmin, (_req, res) => {
  const items = listAccounts().map(toAdminAccount);
  const data = ListAccountsResponse.parse(items);
  res.json(data);
});

router.post("/admin/accounts", requireAdmin, (req, res) => {
  const parsed = AddAccountBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Yêu cầu không hợp lệ" });
    return;
  }
  const created = addAccount(parsed.data);
  const data = AddAccountResponse.parse(toAdminAccount(created));
  res.json(data);
});

router.post("/admin/accounts/bulk", requireAdmin, (req, res) => {
  const parsed = BulkAddAccountsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Yêu cầu không hợp lệ" });
    return;
  }
  const result = bulkAddAccounts(
    parsed.data.text,
    parsed.data.defaultTier ?? "free",
    parsed.data.defaultGame ?? "tsunami",
  );
  const data = BulkAddAccountsResponse.parse(result);
  res.json(data);
});

router.delete("/admin/accounts/:id", requireAdmin, (req, res) => {
  const parsed = DeleteAccountParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Yêu cầu không hợp lệ" });
    return;
  }
  const ok = deleteAccount(parsed.data.id);
  if (!ok) {
    res.status(404).json({ error: "Không tìm thấy tài khoản" });
    return;
  }
  const data = DeleteAccountResponse.parse({ ok: true });
  res.json(data);
});

router.post("/admin/accounts/:id/clear-reports", requireAdmin, (req, res) => {
  const parsed = ClearReportsParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Yêu cầu không hợp lệ" });
    return;
  }
  const ok = clearReports(parsed.data.id);
  if (!ok) {
    res.status(404).json({ error: "Không tìm thấy tài khoản" });
    return;
  }
  const data = ClearReportsResponse.parse({ ok: true });
  res.json(data);
});

router.get("/admin/export", requireAdmin, (_req, res) => {
  const items = claimedAccounts();
  const header = "username,password,tier,game,note,claimedAt\n";
  const escape = (v: string | undefined) => {
    const s = (v ?? "").replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const body = items
    .map((a) =>
      [a.username, a.password, a.tier, a.game, a.note ?? "", a.claimedAt ?? ""]
        .map(escape)
        .join(","),
    )
    .join("\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="claimed-accounts.csv"`);
  res.send(header + body);
});

export default router;
