import { useMemo, useState } from "react";
import {
  useAdminLogin,
  useListAccounts,
  useAddAccount,
  useDeleteAccount,
  useGetAdminStats,
  useBulkAddAccounts,
  useClearReports,
  getListAccountsQueryKey,
  getGetAdminStatsQueryKey,
} from "@workspace/api-client-react";
import type { Tier, Game } from "@workspace/api-client-react";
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
  Waves,
  Swords,
  Flag,
  ShieldCheck,
  AlertTriangle,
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
const GAME_LABEL: Record<Game, string> = {
  tsunami: "Escape Tsunami",
  bloxfruits: "Blox Fruits",
};
const GAME_ICON: Record<Game, typeof Waves> = {
  tsunami: Waves,
  bloxfruits: Swords,
};
const GAME_BADGE: Record<Game, string> = {
  tsunami: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  bloxfruits: "bg-orange-500/15 text-orange-300 border-orange-500/30",
};

const LOW_THRESHOLD = 3;

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const { toast } = useToast();
  const login = useAdminLogin({
    mutation: {
      onSuccess: (data) => {
        setAdminToken(data.token);
        onSuccess();
      },
      onError: () => toast({ title: "Sai mật khẩu", variant: "destructive" }),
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

  const clearRep = useClearReports({
    request: adminHeaderInit(),
    mutation: {
      onSuccess: () => {
        toast({ title: "Đã xoá báo cáo lỗi" });
        invalidate();
      },
      onError: () => toast({ title: "Thao tác thất bại", variant: "destructive" }),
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

  // Low-stock alerts
  const lowStock: Array<{ game: Game; tier: Tier; count: number }> = [];
  if (s) {
    (["tsunami", "bloxfruits"] as Game[]).forEach((g) => {
      (["free", "vip", "premium"] as Tier[]).forEach((t) => {
        const count = s.byGame[g][t].available;
        if (count <= LOW_THRESHOLD) lowStock.push({ game: g, tier: t, count });
      });
    });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Admin Panel</h1>
          <p className="text-sm text-muted-foreground">
            Quản lý kho tài khoản Roblox cho 2 game.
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

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard label="Tổng acc" value={s?.total ?? 0} />
        <StatCard label="Còn lại" value={s?.available ?? 0} accent="emerald" />
        <StatCard label="Đã tặng" value={s?.claimed ?? 0} accent="amber" />
        <StatCard label="Hôm nay" value={s?.claimedToday ?? 0} accent="red" />
        <StatCard label="Bị báo lỗi" value={s?.reportedCount ?? 0} accent="rose" />
      </div>

      {/* Per-game stats */}
      <div className="grid md:grid-cols-2 gap-3">
        {(["tsunami", "bloxfruits"] as Game[]).map((g) => {
          const Icon = GAME_ICON[g];
          const gs = s?.byGame[g];
          return (
            <Card key={g} className={`border ${g === "tsunami" ? "border-cyan-500/20" : "border-orange-500/20"}`}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <Icon className="w-5 h-5" />
                  {GAME_LABEL[g]}
                  <Badge variant="secondary" className={`ml-auto border ${GAME_BADGE[g]}`}>
                    {gs?.available ?? 0} còn
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-2">
                  {(["free", "vip", "premium"] as Tier[]).map((t) => {
                    const tc = gs?.[t];
                    return (
                      <div key={t} className={`rounded-lg border p-3 ${TIER_BADGE[t]}`}>
                        <div className="text-xs font-bold">{TIER_LABEL[t]}</div>
                        <div className="text-xl font-black mt-1 text-foreground">
                          {tc?.available ?? 0}
                        </div>
                        <div className="text-[10px] opacity-80">
                          / {tc?.claimed ?? 0} đã tặng
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {lowStock.length > 0 && (
        <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-bold text-yellow-300 mb-1">Sắp hết kho!</div>
            <div className="text-muted-foreground">
              {lowStock.map((l, i) => (
                <span key={`${l.game}-${l.tier}`}>
                  {i > 0 ? " · " : ""}
                  <b className="text-foreground">
                    {GAME_LABEL[l.game]} / {TIER_LABEL[l.tier]}
                  </b>{" "}
                  còn {l.count}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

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
            onSubmit={(text, defaultTier, defaultGame) =>
              bulk.mutate({ data: { text, defaultTier, defaultGame } })
            }
            pending={bulk.isPending}
          />
        </TabsContent>
      </Tabs>

      <AccountList
        items={items}
        onDelete={(id) => del.mutate({ id })}
        onClearReports={(id) => clearRep.mutate({ id })}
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
  onSubmit: (data: {
    username: string;
    password: string;
    note?: string;
    tier: Tier;
    game: Game;
  }) => void;
  pending: boolean;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState("");
  const [tier, setTier] = useState<Tier>("free");
  const [game, setGame] = useState<Game>("tsunami");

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
            onSubmit({ username, password, note: note || undefined, tier, game });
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
            <Label>Tựa game</Label>
            <Select value={game} onValueChange={(v) => setGame(v as Game)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tsunami">Escape Tsunami For Brainrot</SelectItem>
                <SelectItem value="bloxfruits">Blox Fruits</SelectItem>
              </SelectContent>
            </Select>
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
          <div className="space-y-2 sm:col-span-2">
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
  onSubmit: (text: string, defaultTier: Tier, defaultGame: Game) => void;
  pending: boolean;
}) {
  const [text, setText] = useState("");
  const [defaultTier, setDefaultTier] = useState<Tier>("free");
  const [defaultGame, setDefaultGame] = useState<Game>("tsunami");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-red-400" /> Import hàng loạt
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Mỗi dòng 1 acc. Định dạng: <code className="font-mono">username:password</code>, có thể thêm
          tier (<code>free/vip/premium</code>) và game (<code>tsunami/bloxfruits</code>) ở các vị trí
          tiếp theo. Hỗ trợ phân cách <code>:</code>, <code>|</code>, dấu phẩy hoặc khoảng trắng.
        </p>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            onSubmit(text, defaultTier, defaultGame);
            setText("");
          }}
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Game mặc định</Label>
              <Select value={defaultGame} onValueChange={(v) => setDefaultGame(v as Game)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tsunami">Escape Tsunami For Brainrot</SelectItem>
                  <SelectItem value="bloxfruits">Blox Fruits</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tier mặc định</Label>
              <Select value={defaultTier} onValueChange={(v) => setDefaultTier(v as Tier)}>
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
          </div>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            className="font-mono text-sm"
            placeholder={
              "player1:Pass123\nplayer2:Pass456:vip:bloxfruits\nplayer3|SuperPass|premium|tsunami"
            }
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

type AccItem = {
  id: string;
  username: string;
  password: string;
  note?: string;
  tier: Tier;
  game: Game;
  claimed: boolean;
  createdAt: string;
  claimedAt?: string;
  reportCount: number;
};

function AccountList({
  items,
  onDelete,
  onClearReports,
  deleting,
  loading,
}: {
  items: AccItem[];
  onDelete: (id: string) => void;
  onClearReports: (id: string) => void;
  deleting: boolean;
  loading: boolean;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "available" | "claimed" | "reported">("all");
  const [tierFilter, setTierFilter] = useState<"all" | Tier>("all");
  const [gameFilter, setGameFilter] = useState<"all" | Game>("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((a) => {
      if (filter === "available" && a.claimed) return false;
      if (filter === "claimed" && !a.claimed) return false;
      if (filter === "reported" && (a.reportCount ?? 0) === 0) return false;
      if (tierFilter !== "all" && a.tier !== tierFilter) return false;
      if (gameFilter !== "all" && a.game !== gameFilter) return false;
      if (!q) return true;
      return (
        a.username.toLowerCase().includes(q) ||
        a.password.toLowerCase().includes(q) ||
        (a.note ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, filter, tierFilter, gameFilter]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <CardTitle>Danh sách ({filtered.length})</CardTitle>
          <div className="flex gap-2 flex-wrap items-center">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm username..."
                className="pl-8 w-48"
              />
            </div>
            <Select value={gameFilter} onValueChange={(v) => setGameFilter(v as typeof gameFilter)}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Mọi game</SelectItem>
                <SelectItem value="tsunami">Escape Tsunami</SelectItem>
                <SelectItem value="bloxfruits">Blox Fruits</SelectItem>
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
            <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="available">Còn lại</SelectItem>
                <SelectItem value="claimed">Đã tặng</SelectItem>
                <SelectItem value="reported">Bị báo lỗi</SelectItem>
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
          filtered.map((a) => {
            const reported = (a.reportCount ?? 0) > 0;
            return (
              <div
                key={a.id}
                className={`flex items-center gap-3 p-3 rounded-lg border bg-secondary/40 hover-elevate ${
                  reported ? "border-rose-500/40 bg-rose-500/5" : "border-border"
                }`}
              >
                <div className="flex flex-col gap-1 shrink-0">
                  <Badge variant="secondary" className={`border ${TIER_BADGE[a.tier]}`}>
                    {TIER_LABEL[a.tier]}
                  </Badge>
                  <Badge variant="secondary" className={`border ${GAME_BADGE[a.game]} text-[10px]`}>
                    {GAME_LABEL[a.game]}
                  </Badge>
                </div>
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
                <div className="flex items-center gap-2 shrink-0">
                  {reported && (
                    <Badge
                      variant="secondary"
                      className="bg-rose-500/15 text-rose-300 border border-rose-500/30 gap-1"
                    >
                      <Flag className="w-3 h-3" />
                      {a.reportCount}
                    </Badge>
                  )}
                  {a.claimed ? (
                    <Badge
                      variant="secondary"
                      className="bg-amber-500/15 text-amber-300 border border-amber-500/30"
                    >
                      Đã tặng
                    </Badge>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    >
                      Còn
                    </Badge>
                  )}
                  {reported && (
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Xoá báo cáo"
                      className="text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10"
                      onClick={() => onClearReports(a.id)}
                    >
                      <ShieldCheck className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    onClick={() => onDelete(a.id)}
                    disabled={deleting}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })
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
  accent?: "emerald" | "amber" | "red" | "rose";
}) {
  const ringClass =
    accent === "emerald"
      ? "from-emerald-500/20 to-emerald-500/0 text-emerald-300"
      : accent === "amber"
        ? "from-amber-500/20 to-amber-500/0 text-amber-300"
        : accent === "red"
          ? "from-red-500/20 to-red-500/0 text-red-300"
          : accent === "rose"
            ? "from-rose-500/20 to-rose-500/0 text-rose-300"
            : "from-zinc-500/15 to-zinc-500/0 text-zinc-300";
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
