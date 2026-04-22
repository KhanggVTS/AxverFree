import { useState } from "react";
import { useClaimAccount, useGetStats, getGetStatsQueryKey } from "@workspace/api-client-react";
import type { Account } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, Check, Gift, Sparkles, Loader2 } from "lucide-react";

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

export default function Home() {
  const [account, setAccount] = useState<Account | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();
  const stats = useGetStats({
    query: { queryKey: getGetStatsQueryKey(), refetchInterval: 10000 },
  });

  const claim = useClaimAccount({
    mutation: {
      onSuccess: (data) => {
        setAccount(data);
        qc.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      },
      onError: (err: unknown) => {
        const msg =
          err && typeof err === "object" && "data" in err && err.data && typeof err.data === "object" && "error" in (err.data as Record<string, unknown>)
            ? String((err.data as Record<string, unknown>).error)
            : "Có lỗi xảy ra, vui lòng thử lại";
        toast({ title: "Không thể nhận", description: msg, variant: "destructive" });
      },
    },
  });

  const available = stats.data?.available ?? 0;
  const totalClaimed = stats.data?.totalClaimed ?? 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="text-center space-y-3 mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          Miễn phí 100%
        </div>
        <h1 className="text-4xl sm:text-5xl font-black tracking-tight">
          Nhận tài khoản <span className="bg-gradient-to-r from-red-500 to-yellow-400 bg-clip-text text-transparent">Roblox</span> miễn phí
        </h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Bấm nút bên dưới để nhận ngay tài khoản Roblox. Sau khi nhận, hãy đổi mật khẩu để bảo vệ tài khoản của bạn.
        </p>
      </div>

      <Card className="border-border/60 shadow-2xl shadow-red-900/20">
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-muted-foreground">
                Còn lại <span className="text-foreground font-bold">{available}</span> tài khoản
              </span>
            </div>
            <div className="text-muted-foreground">
              Đã tặng: <span className="text-foreground font-bold">{totalClaimed}</span>
            </div>
          </div>

          {!account ? (
            <div className="flex flex-col items-center text-center py-6">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center text-white shadow-lg mb-4">
                <Gift className="w-10 h-10" />
              </div>
              <Button
                size="lg"
                onClick={() => claim.mutate()}
                disabled={claim.isPending || available === 0}
                className="btn-glow text-lg font-bold px-10 py-6 bg-red-600 hover:bg-red-500 text-white"
              >
                {claim.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Đang xử lý...
                  </>
                ) : available === 0 ? (
                  "Hết tài khoản"
                ) : (
                  "NHẬN ACC"
                )}
              </Button>
              <p className="text-xs text-muted-foreground mt-4 max-w-sm">
                Mỗi tài khoản chỉ tặng được một lần. Hãy lưu lại thông tin sau khi nhận.
              </p>
            </div>
          ) : (
            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="text-center">
                <div className="inline-flex items-center gap-2 text-emerald-400 font-semibold">
                  <Check className="w-5 h-5" /> Nhận thành công!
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
          { t: "1", d: "Bấm nút Nhận Acc" },
          { t: "2", d: "Sao chép tài khoản & mật khẩu" },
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
    </div>
  );
}
