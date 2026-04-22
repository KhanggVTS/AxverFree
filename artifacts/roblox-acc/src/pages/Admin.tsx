import { useMemo, useState } from "react";
import {
  useAdminLogin,
  useListAccounts,
  useAddAccount,
  useDeleteAccount,
  useGetAdminStats,
  useBulkAddAccounts,
  getListAccountsQueryKey,
  getGetAdminStatsQueryKey,
} from "@workspace/api-client-react";
import type { Tier } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  getAdminToken,
  setAdminToken,
  clearAdminToken,
  adminHeaderInit,
} from "@/lib/admin-auth";
import {
  Lock,
  LogOut,
  Plus,
  Trash2,
  KeyRound,
  User as UserIcon,
  Loader2,
  Upload,
  Download,
  Search,
  Star,
  Crown,
  Zap,
} from "lucide-react";

const TIER_BADGE: Record<Tier, string> = {
  free: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  vip: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  premium: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
};

const TIER_LABEL: Record<Tier, string> = {
  free: "Free",
  vip: "VIP",
  premium: "Premium",
};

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

  const list = useListAccounts({
    request: adminHeaderInit(),
    query: { queryKey: getListAccountsQueryKey(), retry: false },
  });

  const stats = useGetAdminStats({
    request: adminHeaderInit(),
    query: {
      queryKey: getGetAdminStatsQueryKey(),
      retry: false,
      refetchInterval: 10000,
    },
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getListAccountsQueryKey() });
    qc.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
  };

  const add = useAddAccount({
    request: adminHeaderInit(),
    mutation: {
      onSuccess: () => {
        toast({ title: "Đã thêm tài khoản" });
        invalidate();
      },
      onError: () => toast({ title: "Thêm thất bại", variant: "destructive" }),
    },
  });

  const bulk = useBulkAddAccounts({
    request: adminHeaderInit(),
    mutation: {
      onSuccess: (res) => {
        toast({
          title: `Đã thêm ${res.added} tài khoản`,
          description: res.skipped > 0 ? `Bỏ qua ${res.skipped} dòng không hợp lệ` : undefined,
        });
        invalidate();
      },
      onError: () => toast({ title: "Import thất bại", variant: "destructive" }),
    },
  });

  const del = useDeleteAccount({
    request: adminHeaderInit(),
    mutation: {
      onSuccess: () => {
        toast({ title: "Đã xoá" });
        invalidate();
      },
      onError: () => toast({ title: "Xoá thất bại", variant: "destructive" }),
    },
  });

  if (list.error || stats.error) {
    clearAdminToken();
    onLogout();
    return null;
  }

  const items = list.data ?? [];
  const s = stats.data;

  const exportCsv = () => {
    const token = getAdminToken();
    if (!token) return;
    window.open(`/api/admin/export?token=${encodeURIComponent(token)}`, "_blank");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Admin Panel</h1>
          <p className="text-sm text-muted-foreground">
            Quản lý kho tài khoản Roblox.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCsv}>
            <Download className="w-4 h-4 mr-2" /> Xuất CSV
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              clearAdminToken();
              onLogout();
            }}
          >
            <LogOut className="w-4 h-4 mr-2" /> Đăng xuất
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Tổng acc" value={s?.total ?? 0} />
        <StatCard label="Còn lại" value={s?.available ?? 0} accent="emerald" />
        <StatCard label="Đã tặng" value={s?.claimed ?? 0} accent="amber" />
        <StatCard label="Tặng hôm nay" value={s?.claimedToday ?? 0} accent="red" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <TierStat tier="free" icon={Star} data={s?.byTier?.free} />
        <TierStat tier="vip" icon={Zap} data={s?.byTier?.vip} />
        <TierStat tier="premium" icon={Crown} data={s?.byTier?.premium} />
      </div>

      <Tabs defaultValue="single">
        <TabsList>
          <TabsTrigger value="single">Thêm 1 acc</TabsTrigger>
          <TabsTrigger value="bulk">Import hàng loạt</TabsTrigger>
        </TabsList>

        <TabsContent value="single" className="mt-4">
          <SingleAddForm
            onSubmit={(data) => add.mutate({ data })}
            pending={add.isPending}
          />
        </TabsContent>

        <TabsContent value="bulk" className="mt-4">
          <BulkAddForm
            onSubmit={(text, defaultTier) =>
              bulk.mutate({ data: { text, defaultTier } })
            }
            pending={bulk.isPending}
          />
        </TabsContent>
      </Tabs>

      <AccountList
        items={items}
        onDelete={(id) => del.mutate({ id })}
        deleting={del.isPending}
        loading={list.isLoading}
      />
    </div>
  );
}

function SingleAddForm({
  onSubmit,
  pending,
}: {
  onSubmit: (data: { username: string; password: string; note?: string; tier: Tier }) => void;
  pending: boolean;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState("");
  const [tier, setTier] = useState<Tier>("free");

  return (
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
            onSubmit({ username, password, note: note || undefined, tier });
            setUsername("");
            setPassword("");
            setNote("");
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
          <div className="space-y-2">
            <Label>Loại acc</Label>
            <Select value={tier} onValueChange={(v) => setTier(v as Tier)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="vip">VIP</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="n">Ghi chú (tuỳ chọn)</Label>
            <Input
              id="n"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Có 500 Robux"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={pending} className="bg-red-600 hover:bg-red-500">
              {pending ? (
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
  );
}

function BulkAddForm({
  onSubmit,
  pending,
}: {
  onSubmit: (text: string, defaultTier: Tier) => void;
  pending: boolean;
}) {
  const [text, setText] = useState("");
  const [defaultTier, setDefaultTier] = useState<Tier>("free");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-red-400" /> Import hàng loạt
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Mỗi dòng 1 acc. Định dạng: <code className="font-mono">username:password</code> hoặc{" "}
          <code className="font-mono">username:password:tier</code> (tier = free/vip/premium).
          Cũng nhận dấu phân cách <code className="font-mono">|</code>, dấu phẩy, hoặc khoảng trắng.
        </p>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            onSubmit(text, defaultTier);
            setText("");
          }}
        >
          <div className="space-y-2">
            <Label>Loại mặc định (khi dòng không ghi tier)</Label>
            <Select value={defaultTier} onValueChange={(v) => setDefaultTier(v as Tier)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="vip">VIP</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            className="font-mono text-sm"
            placeholder={"player1:Pass123\nplayer2:Pass456:vip\nplayer3|SuperPass|premium"}
          />
          <Button type="submit" disabled={pending} className="bg-red-600 hover:bg-red-500">
            {pending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Đang import...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" /> Import vào kho
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function AccountList({
  items,
  onDelete,
  deleting,
  loading,
}: {
  items: Array<{
    id: string;
    username: string;
    password: string;
    note?: string;
    tier: Tier;
    claimed: boolean;
    createdAt: string;
    claimedAt?: string;
  }>;
  onDelete: (id: string) => void;
  deleting: boolean;
  loading: boolean;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "available" | "claimed">("all");
  const [tierFilter, setTierFilter] = useState<"all" | Tier>("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((a) => {
      if (filter === "available" && a.claimed) return false;
      if (filter === "claimed" && !a.claimed) return false;
      if (tierFilter !== "all" && a.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        a.username.toLowerCase().includes(q) ||
        a.password.toLowerCase().includes(q) ||
        (a.note ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, filter, tierFilter]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <CardTitle>Danh sách tài khoản ({filtered.length})</CardTitle>
          <div className="flex gap-2 flex-wrap items-center">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm username, ghi chú..."
                className="pl-8 w-56"
              />
            </div>
            <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="available">Còn lại</SelectItem>
                <SelectItem value="claimed">Đã tặng</SelectItem>
              </SelectContent>
            </Select>
            <Select value={tierFilter} onValueChange={(v) => setTierFilter(v as typeof tierFilter)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Mọi tier</SelectItem>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="vip">VIP</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {loading ? (
          <div className="text-center text-muted-foreground py-10">
            <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
            Đang tải...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center text-muted-foreground py-10">
            Không có acc nào khớp với bộ lọc.
          </div>
        ) : (
          filtered.map((a) => (
            <div
              key={a.id}
              className="flex items-center gap-3 p-3 rounded-lg border border-border bg-secondary/40 hover-elevate"
            >
              <Badge
                variant="secondary"
                className={`border ${TIER_BADGE[a.tier]} shrink-0`}
              >
                {TIER_LABEL[a.tier]}
              </Badge>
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
                <Badge
                  variant="secondary"
                  className="bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0"
                >
                  Đã tặng
                </Badge>
              ) : (
                <Badge
                  variant="secondary"
                  className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0"
                >
                  Còn
                </Badge>
              )}
              <Button
                size="icon"
                variant="ghost"
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 shrink-0"
                onClick={() => onDelete(a.id)}
                disabled={deleting}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: "emerald" | "amber" | "red";
}) {
  const ringClass =
    accent === "emerald"
      ? "from-emerald-500/20 to-emerald-500/0 text-emerald-300"
      : accent === "amber"
        ? "from-amber-500/20 to-amber-500/0 text-amber-300"
        : accent === "red"
          ? "from-red-500/20 to-red-500/0 text-red-300"
          : "from-zinc-500/15 to-zinc-500/0 text-zinc-300";
  return (
    <div className={`rounded-xl border border-border p-4 bg-gradient-to-br ${ringClass}`}>
      <div className="text-xs uppercase tracking-wider opacity-80">{label}</div>
      <div className="text-2xl font-extrabold mt-1 text-foreground">{value}</div>
    </div>
  );
}

function TierStat({
  tier,
  icon: Icon,
  data,
}: {
  tier: Tier;
  icon: typeof Star;
  data?: { available: number; claimed: number };
}) {
  return (
    <div className={`rounded-xl border p-4 ${TIER_BADGE[tier]}`}>
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4" />
        <span className="font-extrabold">{TIER_LABEL[tier]}</span>
      </div>
      <div className="flex items-baseline gap-3 mt-2 text-foreground">
        <span className="text-2xl font-black">{data?.available ?? 0}</span>
        <span className="text-xs opacity-70">còn / {data?.claimed ?? 0} đã tặng</span>
      </div>
    </div>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState<boolean>(() => !!getAdminToken());
  if (!authed) return <LoginForm onSuccess={() => setAuthed(true)} />;
  return <AdminBoard onLogout={() => setAuthed(false)} />;
}
