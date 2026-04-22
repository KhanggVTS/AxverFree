import { useState } from "react";
import {
  useAdminLogin,
  useListAccounts,
  useAddAccount,
  useDeleteAccount,
  getListAccountsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  getAdminToken,
  setAdminToken,
  clearAdminToken,
  adminHeaderInit,
} from "@/lib/admin-auth";
import { Lock, LogOut, Plus, Trash2, KeyRound, User as UserIcon, Loader2 } from "lucide-react";

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const { toast } = useToast();
  const login = useAdminLogin({
    mutation: {
      onSuccess: (data) => {
        setAdminToken(data.token);
        onSuccess();
      },
      onError: () => {
        toast({ title: "Sai mật khẩu", variant: "destructive" });
      },
    },
  });

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
      <Card>
        <CardHeader>
          <div className="w-12 h-12 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center mb-2">
            <Lock className="w-6 h-6" />
          </div>
          <CardTitle>Admin Panel</CardTitle>
          <p className="text-sm text-muted-foreground">
            Nhập mật khẩu để quản lý tài khoản.
          </p>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!password) return;
              login.mutate({ data: { password } });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="pw">Mật khẩu</Label>
              <Input
                id="pw"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full" disabled={login.isPending}>
              {login.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Đang đăng nhập...
                </>
              ) : (
                "Đăng nhập"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function AdminBoard({ onLogout }: { onLogout: () => void }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState("");

  const list = useListAccounts({
    request: adminHeaderInit(),
    query: {
      queryKey: getListAccountsQueryKey(),
      retry: false,
    },
  });

  const add = useAddAccount({
    request: adminHeaderInit(),
    mutation: {
      onSuccess: () => {
        setUsername("");
        setPassword("");
        setNote("");
        toast({ title: "Đã thêm tài khoản" });
        qc.invalidateQueries({ queryKey: getListAccountsQueryKey() });
      },
      onError: () => toast({ title: "Thêm thất bại", variant: "destructive" }),
    },
  });

  const del = useDeleteAccount({
    request: adminHeaderInit(),
    mutation: {
      onSuccess: () => {
        toast({ title: "Đã xoá" });
        qc.invalidateQueries({ queryKey: getListAccountsQueryKey() });
      },
      onError: () => toast({ title: "Xoá thất bại", variant: "destructive" }),
    },
  });

  if (list.error) {
    // token invalid
    clearAdminToken();
    onLogout();
    return null;
  }

  const items = list.data ?? [];
  const available = items.filter((a) => !a.claimed).length;
  const claimedCount = items.filter((a) => a.claimed).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Admin Panel</h1>
          <p className="text-sm text-muted-foreground">
            Quản lý kho tài khoản Roblox.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            clearAdminToken();
            onLogout();
          }}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Đăng xuất
        </Button>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <StatCard label="Tổng" value={items.length} />
        <StatCard label="Còn lại" value={available} accent="emerald" />
        <StatCard label="Đã tặng" value={claimedCount} accent="amber" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-red-400" /> Thêm tài khoản mới
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid sm:grid-cols-2 gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!username || !password) return;
              add.mutate({
                data: { username, password, note: note || undefined },
              });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="u">Tài khoản</Label>
              <Input
                id="u"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Roblox username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p">Mật khẩu</Label>
              <Input
                id="p"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="n">Ghi chú (tuỳ chọn)</Label>
              <Textarea
                id="n"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Có 500 Robux, đăng nhập bằng email..."
                rows={2}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={add.isPending} className="bg-red-600 hover:bg-red-500">
                {add.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Đang thêm...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" /> Thêm vào kho
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách tài khoản ({items.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {list.isLoading ? (
            <div className="text-center text-muted-foreground py-10">
              <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
              Đang tải...
            </div>
          ) : items.length === 0 ? (
            <div className="text-center text-muted-foreground py-10">
              Chưa có tài khoản nào. Thêm phía trên để bắt đầu.
            </div>
          ) : (
            items.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 p-3 rounded-lg border border-border bg-secondary/40 hover-elevate"
              >
                <div className="flex-1 min-w-0 grid sm:grid-cols-2 gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <UserIcon className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="font-mono text-sm truncate">{a.username}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <KeyRound className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="font-mono text-sm truncate">{a.password}</span>
                  </div>
                  {a.note && (
                    <div className="sm:col-span-2 text-xs text-muted-foreground truncate">
                      {a.note}
                    </div>
                  )}
                </div>
                {a.claimed ? (
                  <Badge variant="secondary" className="bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Đã tặng
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    Còn
                  </Badge>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  onClick={() => del.mutate({ id: a.id })}
                  disabled={del.isPending}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: "emerald" | "amber";
}) {
  const ringClass =
    accent === "emerald"
      ? "from-emerald-500/20 to-emerald-500/0 text-emerald-300"
      : accent === "amber"
        ? "from-amber-500/20 to-amber-500/0 text-amber-300"
        : "from-red-500/20 to-red-500/0 text-red-300";
  return (
    <div className={`rounded-xl border border-border p-4 bg-gradient-to-br ${ringClass}`}>
      <div className="text-xs uppercase tracking-wider opacity-80">{label}</div>
      <div className="text-2xl font-extrabold mt-1 text-foreground">{value}</div>
    </div>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState<boolean>(() => !!getAdminToken());
  if (!authed) return <LoginForm onSuccess={() => setAuthed(true)} />;
  return <AdminBoard onLogout={() => setAuthed(false)} />;
}
