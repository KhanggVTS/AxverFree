import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type Tier = "free" | "vip" | "premium";

export type StoredAccount = {
  id: string;
  username: string;
  password: string;
  note?: string;
  tier: Tier;
  claimed: boolean;
  createdAt: string;
  claimedAt?: string;
};

type ClaimLog = {
  ip: string;
  at: string;
};

const DATA_DIR = path.resolve(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "accounts.json");
const CLAIMS_FILE = path.join(DATA_DIR, "claims.json");

export const COOLDOWN_MS = 24 * 60 * 60 * 1000;

function ensureFiles(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]", "utf8");
  if (!fs.existsSync(CLAIMS_FILE)) fs.writeFileSync(CLAIMS_FILE, "[]", "utf8");
}

function readAll(): StoredAccount[] {
  ensureFiles();
  try {
    const items = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as StoredAccount[];
    return items.map((a) => ({ ...a, tier: (a.tier ?? "free") as Tier }));
  } catch {
    return [];
  }
}

function writeAll(items: StoredAccount[]): void {
  ensureFiles();
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
}

function readClaims(): ClaimLog[] {
  ensureFiles();
  try {
    return JSON.parse(fs.readFileSync(CLAIMS_FILE, "utf8")) as ClaimLog[];
  } catch {
    return [];
  }
}

function writeClaims(items: ClaimLog[]): void {
  ensureFiles();
  fs.writeFileSync(CLAIMS_FILE, JSON.stringify(items, null, 2), "utf8");
}

export function listAccounts(): StoredAccount[] {
  return readAll().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addAccount(input: {
  username: string;
  password: string;
  note?: string;
  tier?: Tier;
}): StoredAccount {
  const items = readAll();
  const acc: StoredAccount = {
    id: randomUUID(),
    username: input.username,
    password: input.password,
    note: input.note,
    tier: input.tier ?? "free",
    claimed: false,
    createdAt: new Date().toISOString(),
  };
  items.push(acc);
  writeAll(items);
  return acc;
}

export function bulkAddAccounts(text: string, defaultTier: Tier = "free"): {
  added: number;
  skipped: number;
} {
  const items = readAll();
  let added = 0;
  let skipped = 0;
  const lines = text.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/[:|,\s\t]+/).filter(Boolean);
    if (parts.length < 2) {
      skipped++;
      continue;
    }
    const [username, password, tierRaw, ...noteParts] = parts;
    const tier: Tier = ["free", "vip", "premium"].includes((tierRaw ?? "").toLowerCase())
      ? ((tierRaw as string).toLowerCase() as Tier)
      : defaultTier;
    const note = noteParts.length ? noteParts.join(" ") : undefined;
    items.push({
      id: randomUUID(),
      username,
      password,
      note,
      tier,
      claimed: false,
      createdAt: new Date().toISOString(),
    });
    added++;
  }
  writeAll(items);
  return { added, skipped };
}

export function deleteAccount(id: string): boolean {
  const items = readAll();
  const next = items.filter((a) => a.id !== id);
  if (next.length === items.length) return false;
  writeAll(next);
  return true;
}

export function checkCooldown(ip: string): number {
  const now = Date.now();
  const claims = readClaims().filter((c) => now - new Date(c.at).getTime() < COOLDOWN_MS);
  const last = claims.find((c) => c.ip === ip);
  if (!last) return 0;
  const elapsed = now - new Date(last.at).getTime();
  return Math.max(0, Math.ceil((COOLDOWN_MS - elapsed) / 1000));
}

function recordClaim(ip: string): void {
  const now = Date.now();
  const claims = readClaims().filter((c) => now - new Date(c.at).getTime() < COOLDOWN_MS);
  claims.push({ ip, at: new Date(now).toISOString() });
  writeClaims(claims);
}

export function claimOne(opts: { ip: string; tier?: Tier }): StoredAccount | null {
  const items = readAll();
  const idx = items.findIndex((a) => !a.claimed && (!opts.tier || a.tier === opts.tier));
  if (idx === -1) return null;
  items[idx].claimed = true;
  items[idx].claimedAt = new Date().toISOString();
  writeAll(items);
  recordClaim(opts.ip);
  return items[idx];
}

export function publicStats() {
  const items = readAll();
  const available = items.filter((a) => !a.claimed);
  const byTier = {
    free: available.filter((a) => a.tier === "free").length,
    vip: available.filter((a) => a.tier === "vip").length,
    premium: available.filter((a) => a.tier === "premium").length,
  };
  return {
    available: available.length,
    totalClaimed: items.length - available.length,
    byTier,
  };
}

export function adminStats() {
  const items = readAll();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tierData = (t: Tier) => {
    const tItems = items.filter((a) => a.tier === t);
    return {
      available: tItems.filter((a) => !a.claimed).length,
      claimed: tItems.filter((a) => a.claimed).length,
    };
  };
  return {
    total: items.length,
    available: items.filter((a) => !a.claimed).length,
    claimed: items.filter((a) => a.claimed).length,
    claimedToday: items.filter(
      (a) => a.claimed && a.claimedAt && new Date(a.claimedAt).getTime() >= today.getTime(),
    ).length,
    byTier: {
      free: tierData("free"),
      vip: tierData("vip"),
      premium: tierData("premium"),
    },
  };
}

export function recentClaims(limit = 12) {
  const items = readAll()
    .filter((a) => a.claimed && a.claimedAt)
    .sort((a, b) => (b.claimedAt ?? "").localeCompare(a.claimedAt ?? ""))
    .slice(0, limit);
  return items.map((a) => {
    const u = a.username;
    const masked =
      u.length <= 3
        ? u[0] + "***"
        : u.slice(0, 2) + "***" + u.slice(-1);
    return {
      maskedUsername: masked,
      tier: a.tier,
      claimedAt: a.claimedAt as string,
    };
  });
}

export function claimedAccounts(): StoredAccount[] {
  return readAll()
    .filter((a) => a.claimed)
    .sort((a, b) => (b.claimedAt ?? "").localeCompare(a.claimedAt ?? ""));
}
