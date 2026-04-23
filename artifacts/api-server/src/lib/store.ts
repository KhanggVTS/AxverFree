import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type Tier = "free" | "vip" | "premium";
export type Game = "tsunami" | "bloxfruits";

export const GAMES: Game[] = ["tsunami", "bloxfruits"];
export const TIERS: Tier[] = ["free", "vip", "premium"];

export type StoredAccount = {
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

const DATA_DIR = path.resolve(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "accounts.json");

function ensureFile(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]", "utf8");
}

function readAll(): StoredAccount[] {
  ensureFile();
  try {
    const items = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as StoredAccount[];
    return items.map((a) => ({
      ...a,
      tier: (a.tier ?? "free") as Tier,
      game: (a.game ?? "tsunami") as Game,
      reportCount: a.reportCount ?? 0,
    }));
  } catch {
    return [];
  }
}

function writeAll(items: StoredAccount[]): void {
  ensureFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
}

export function listAccounts(): StoredAccount[] {
  return readAll().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addAccount(input: {
  username: string;
  password: string;
  note?: string;
  tier?: Tier;
  game?: Game;
}): StoredAccount {
  const items = readAll();
  const acc: StoredAccount = {
    id: randomUUID(),
    username: input.username,
    password: input.password,
    note: input.note,
    tier: input.tier ?? "free",
    game: input.game ?? "tsunami",
    claimed: false,
    createdAt: new Date().toISOString(),
    reportCount: 0,
  };
  items.push(acc);
  writeAll(items);
  return acc;
}

function parseTier(s: string | undefined): Tier | undefined {
  const v = (s ?? "").toLowerCase();
  return TIERS.includes(v as Tier) ? (v as Tier) : undefined;
}
function parseGame(s: string | undefined): Game | undefined {
  const v = (s ?? "").toLowerCase();
  if (v === "tsunami" || v === "brainrot" || v === "escape") return "tsunami";
  if (v === "bloxfruits" || v === "bloxfruit" || v === "blox") return "bloxfruits";
  return undefined;
}

export function bulkAddAccounts(
  text: string,
  defaultTier: Tier = "free",
  defaultGame: Game = "tsunami",
): { added: number; skipped: number } {
  const items = readAll();
  let added = 0;
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/[:|,\s\t]+/).filter(Boolean);
    if (parts.length < 2) {
      skipped++;
      continue;
    }
    const [username, password, ...rest] = parts;
    let tier: Tier = defaultTier;
    let game: Game = defaultGame;
    const noteParts: string[] = [];
    for (const r of rest) {
      const t = parseTier(r);
      const g = parseGame(r);
      if (t) tier = t;
      else if (g) game = g;
      else noteParts.push(r);
    }
    items.push({
      id: randomUUID(),
      username,
      password,
      note: noteParts.length ? noteParts.join(" ") : undefined,
      tier,
      game,
      claimed: false,
      createdAt: new Date().toISOString(),
      reportCount: 0,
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

export function clearReports(id: string): boolean {
  const items = readAll();
  const idx = items.findIndex((a) => a.id === id);
  if (idx === -1) return false;
  items[idx].reportCount = 0;
  writeAll(items);
  return true;
}

export function reportAccount(id: string): boolean {
  const items = readAll();
  const idx = items.findIndex((a) => a.id === id);
  if (idx === -1) return false;
  items[idx].reportCount = (items[idx].reportCount ?? 0) + 1;
  writeAll(items);
  return true;
}

export function claimOne(opts: { tier?: Tier; game?: Game }): StoredAccount | null {
  const items = readAll();
  const idx = items.findIndex(
    (a) =>
      !a.claimed &&
      (!opts.tier || a.tier === opts.tier) &&
      (!opts.game || a.game === opts.game),
  );
  if (idx === -1) return null;
  items[idx].claimed = true;
  items[idx].claimedAt = new Date().toISOString();
  writeAll(items);
  return items[idx];
}

function tierCounts(items: StoredAccount[], game: Game) {
  const inGame = items.filter((a) => a.game === game && !a.claimed);
  return {
    free: inGame.filter((a) => a.tier === "free").length,
    vip: inGame.filter((a) => a.tier === "vip").length,
    premium: inGame.filter((a) => a.tier === "premium").length,
    total: inGame.length,
  };
}

export function publicStats() {
  const items = readAll();
  const available = items.filter((a) => !a.claimed);
  return {
    available: available.length,
    totalClaimed: items.length - available.length,
    byGame: {
      tsunami: tierCounts(items, "tsunami"),
      bloxfruits: tierCounts(items, "bloxfruits"),
    },
  };
}

function gameStats(items: StoredAccount[], game: Game) {
  const tItems = items.filter((a) => a.game === game);
  const tierData = (t: Tier) => {
    const sub = tItems.filter((a) => a.tier === t);
    return {
      available: sub.filter((a) => !a.claimed).length,
      claimed: sub.filter((a) => a.claimed).length,
    };
  };
  return {
    available: tItems.filter((a) => !a.claimed).length,
    claimed: tItems.filter((a) => a.claimed).length,
    free: tierData("free"),
    vip: tierData("vip"),
    premium: tierData("premium"),
  };
}

export function adminStats() {
  const items = readAll();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return {
    total: items.length,
    available: items.filter((a) => !a.claimed).length,
    claimed: items.filter((a) => a.claimed).length,
    claimedToday: items.filter(
      (a) => a.claimed && a.claimedAt && new Date(a.claimedAt).getTime() >= today.getTime(),
    ).length,
    reportedCount: items.filter((a) => (a.reportCount ?? 0) > 0).length,
    byGame: {
      tsunami: gameStats(items, "tsunami"),
      bloxfruits: gameStats(items, "bloxfruits"),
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
    const masked = u.length <= 3 ? u[0] + "***" : u.slice(0, 2) + "***" + u.slice(-1);
    return {
      maskedUsername: masked,
      tier: a.tier,
      game: a.game,
      claimedAt: a.claimedAt as string,
    };
  });
}

export function claimedAccounts(): StoredAccount[] {
  return readAll()
    .filter((a) => a.claimed)
    .sort((a, b) => (b.claimedAt ?? "").localeCompare(a.claimedAt ?? ""));
}
