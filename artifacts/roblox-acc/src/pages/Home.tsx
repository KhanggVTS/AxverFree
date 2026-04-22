import { useState } from "react";
import {
  useClaimAccount,
  useGetStats,
  useGetRecentClaims,
  getGetStatsQueryKey,
  getGetRecentClaimsQueryKey,
} from "@workspace/api-client-react";
import type { Account, Tier } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, Check, Gift, Sparkles, Loader2, Crown, Star, Zap, Clock } from "lucide-react";
import { fireConfetti } from "@/lib/confetti";

type TierInfo = {
  id: Tier;
  label: string;
  desc: string;
  icon: typeof Star;
  className: string;
  badgeClass: string;
};

const TIERS: TierInfo[] = [
  {
    id: "free",
    label: "Free",
    desc: "Acc cơ bản",
    icon: Star,
    className: "from-emerald-500/20 to-emerald-500/5 border-emerald-500/40 text-emerald-300",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  {
    id: "vip",
    label: "VIP",
    desc: "Có Robux",
    icon: Zap,
    className: "from-blue-500/20 to-blue-500/5 border-blue-500/40 text-blue-300",
    badgeClass: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  },
  {
    id: "premium",
    label: "Premium",
    desc: "Acc xịn nhất",
    icon: Crown,
    className: "from-yellow-500/20 to-yellow-500/5 border-yellow-500/40 text-yellow-300",
    badgeClass: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  },
];

const TIER_META: Record<Tier, TierInfo> = {
  free: TIERS[0],
  vip: TIERS[1],
  premium: TIERS[2],
};

function CopyableField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };
  return (
    <div className="flex items-center gap-2 bg-secondary rounded-lg p-3">
      <div className="flex-1 min-w-0">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="font-mono text-base sm:text-lg font-semibold truncate">{value}</div>
      </div>
      <Button size="sm" variant="outline" onClick={onCopy} className="shrink-0">
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      </Button>
    </div>
  );
}

function timeAgo(iso: string): string {
  const diff = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${Math.floor(diff)} giây trước`;
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
}

export default function Home() {
  const [account, setAccount] = useState<Account | null>(null);
  const [selectedTier, setSelectedTier] = useState<Tier>("free");
  const [cooldown, setCooldown] = useState<number>(0);
  const { toast } = useToast();
  const qc = useQueryClient();
  const stats = useGetStats({
    query: { queryKey: getGetStatsQueryKey(), refetchInterval: 8000 },
  });
  const recent = useGetRecentClaims({
    query: { queryKey: getGetRecentClaimsQueryKey(), refetchInterval: 12000 },
  });

  const claim = useClaimAccount({
    mutation: {
      onSuccess: (data) => {
        setAccount(data);
        fireConfetti();
        qc.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetRecentClaimsQueryKey() });
      },
      onError: (err: unknown) => {
        const data =
          err && typeof err === "object" && "data" in err
            ? ((err as { data: unknown }).data as Record<string, unknown>)
            : undefined;
        const msg = data && typeof data.error === "string" ? data.error : "Có lỗi xảy ra, vui lòng thử lại";
        const retry = data && typeof data.retryAfterSeconds === "number" ? data.retryAfterSeconds : 0;
        if (retry > 0) setCooldown(retry);
        toast({ title: "Không thể nhận", description: msg, variant: "destructive" });
      },
    },
  });

  const totalClaimed = stats.data?.totalClaimed ?? 0;
  const byTier = stats.data?.byTier ?? { free: 0, vip: 0, premium: 0 };
  const tierAvailable = byTier[selectedTier] ?? 0;
  const totalAvailable = stats.data?.available ?? 0;
  const recentItems = recent.data ?? [];

  const formatCooldown = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${sec}s`;
    return `${sec}s`;
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="text-center space-y-3 mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          Miễn phí 100% · Cập nhật mỗi ngày
        </div>
        <h1 className="text-4xl sm:text-5xl font-black tracking-tight">
          Nhận tài khoản{" "}
          <span className="bg-gradient-to-r from-red-500 to-yellow-400 bg-clip-text text-transparent">
            Roblox
          </span>{" "}
          miễn phí
        </h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Chọn loại tài khoản bạn muốn rồi bấm <b>NHẬN ACC</b>. Đừng quên đổi mật khẩu sau khi đăng nhập.
        </p>
      </div>

      {recentItems.length > 0 && (
        <div className="mb-6 overflow-hidden rounded-full border border-border bg-card/40 py-2">
          <div className="ticker-track text-xs text-muted-foreground">
            {[...recentItems, ...recentItems].map((c, i) => {
              const meta = TIER_META[c.tier];
              return (
                <span key={i} className="inline-flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <b className="text-foreground font-mono">{c.maskedUsername}</b>
                  <span>vừa nhận</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                  <span className="opacity-70">· {timeAgo(c.claimedAt)}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
        {TIERS.map((t) => {
          const Icon = t.icon;
          const count = byTier[t.id] ?? 0;
          const active = selectedTier === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSelectedTier(t.id)}
              className={`text-left rounded-xl border p-3 sm:p-4 bg-gradient-to-br transition-all hover-elevate ${t.className} ${
                active ? "ring-2 ring-offset-2 ring-offset-background ring-current scale-[1.02]" : "opacity-80"
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4" />
                <span className="font-extrabold">{t.label}</span>
              </div>
              <div className="text-[11px] opacity-80 mt-0.5">{t.desc}</div>
              <div className="text-xl sm:text-2xl font-black mt-2 text-foreground">{count}</div>
              <div className="text-[10px] uppercase tracking-wider opacity-70">còn lại</div>
            </button>
          );
        })}
      </div>

      <Card className="border-border/60 shadow-2xl shadow-red-900/20">
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-muted-foreground">
                Tổng còn lại <span className="text-foreground font-bold">{totalAvailable}</span>
              </span>
            </div>
            <div className="text-muted-foreground">
              Đã tặng: <span className="text-foreground font-bold">{totalClaimed}</span>
            </div>
          </div>

          {!account ? (
            <div className="flex flex-col items-center text-center py-4">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center text-white shadow-lg mb-4">
                <Gift className="w-10 h-10" />
              </div>
              <Button
                size="lg"
                onClick={() => claim.mutate({ params: { tier: selectedTier } })}
                disabled={claim.isPending || tierAvailable === 0 || cooldown > 0}
                className="btn-glow text-lg font-bold px-10 py-6 bg-red-600 hover:bg-red-500 text-white"
              >
                {claim.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Đang xử lý...
                  </>
                ) : cooldown > 0 ? (
                  <>
                    <Clock className="w-5 h-5 mr-2" /> Chờ {formatCooldown(cooldown)}
                  </>
                ) : tierAvailable === 0 ? (
                  `Hết acc ${TIER_META[selectedTier].label}`
                ) : (
                  `NHẬN ACC ${TIER_META[selectedTier].label.toUpperCase()}`
                )}
              </Button>
              <p className="text-xs text-muted-foreground mt-4 max-w-sm">
                Mỗi IP chỉ nhận 1 tài khoản trong 24 giờ. Hãy lưu lại thông tin sau khi nhận.
              </p>
            </div>
          ) : (
            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="text-center">
                <div className="inline-flex items-center gap-2 text-emerald-400 font-semibold">
                  <Check className="w-5 h-5" /> Nhận thành công!
                </div>
                <div className="mt-1">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${TIER_META[account.tier].badgeClass}`}
                  >
                    {TIER_META[account.tier].label}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Hãy lưu lại thông tin và đổi mật khẩu khi đăng nhập.
                </p>
              </div>
              <CopyableField label="Tài khoản" value={account.username} />
              <CopyableField label="Mật khẩu" value={account.password} />
              {account.note && (
                <div className="text-xs text-muted-foreground bg-secondary/50 rounded-lg p-3 border border-border">
                  <span className="font-semibold text-foreground">Ghi chú: </span>
                  {account.note}
                </div>
              )}
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setAccount(null)}
              >
                Ẩn thông tin
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-8 grid sm:grid-cols-3 gap-3 text-center">
        {[
          { t: "1", d: "Chọn loại tài khoản" },
          { t: "2", d: "Bấm Nhận Acc & sao chép" },
          { t: "3", d: "Đăng nhập & đổi mật khẩu" },
        ].map((s) => (
          <div key={s.t} className="rounded-lg border border-border bg-card/50 p-4">
            <div className="w-8 h-8 rounded-full bg-red-500/10 text-red-400 font-bold flex items-center justify-center mx-auto mb-2">
              {s.t}
            </div>
            <div className="text-sm text-muted-foreground">{s.d}</div>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-xl border border-border bg-card/30 p-5">
        <h3 className="font-bold mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-yellow-400" /> Câu hỏi thường gặp
        </h3>
        <div className="space-y-3 text-sm">
          <div>
            <div className="font-semibold">Acc có an toàn không?</div>
            <div className="text-muted-foreground">
              Hãy đổi mật khẩu ngay sau khi đăng nhập để bảo vệ tài khoản.
            </div>
          </div>
          <div>
            <div className="font-semibold">Tại sao mỗi 24 giờ chỉ nhận 1 acc?</div>
            <div className="text-muted-foreground">
              Để mọi người đều có cơ hội nhận. Đừng spam nhé!
            </div>
          </div>
          <div>
            <div className="font-semibold">Acc đăng nhập không được thì sao?</div>
            <div className="text-muted-foreground">
              Có thể acc đã bị người khác đổi mật khẩu trước. Quay lại sau 24 giờ và thử acc khác.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
