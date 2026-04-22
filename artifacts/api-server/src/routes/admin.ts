import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import {
  AdminLoginBody,
  AdminLoginResponse,
  AddAccountBody,
  AddAccountResponse,
  ListAccountsResponse,
  DeleteAccountParams,
  DeleteAccountResponse,
} from "@workspace/api-zod";
import {
  addAccount,
  deleteAccount,
  listAccounts,
  type StoredAccount,
} from "../lib/store";

const ADMIN_PASSWORD = "concak123";
const ADMIN_TOKEN = "admin-token-concak";

const router: IRouter = Router();

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = req.header("x-admin-token");
  const auth = req.header("authorization");
  const bearer = auth?.toLowerCase().startsWith("bearer ")
    ? auth.slice(7)
    : undefined;
  if (token !== ADMIN_TOKEN && bearer !== ADMIN_TOKEN) {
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
    claimed: a.claimed,
    createdAt: a.createdAt,
    claimedAt: a.claimedAt,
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

export default router;
