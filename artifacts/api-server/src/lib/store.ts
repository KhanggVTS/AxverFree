import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type StoredAccount = {
  id: string;
  username: string;
  password: string;
  note?: string;
  claimed: boolean;
  createdAt: string;
  claimedAt?: string;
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
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    return JSON.parse(raw) as StoredAccount[];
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
}): StoredAccount {
  const items = readAll();
  const acc: StoredAccount = {
    id: randomUUID(),
    username: input.username,
    password: input.password,
    note: input.note,
    claimed: false,
    createdAt: new Date().toISOString(),
  };
  items.push(acc);
  writeAll(items);
  return acc;
}

export function deleteAccount(id: string): boolean {
  const items = readAll();
  const next = items.filter((a) => a.id !== id);
  if (next.length === items.length) return false;
  writeAll(next);
  return true;
}

export function claimOne(): StoredAccount | null {
  const items = readAll();
  const idx = items.findIndex((a) => !a.claimed);
  if (idx === -1) return null;
  items[idx].claimed = true;
  items[idx].claimedAt = new Date().toISOString();
  writeAll(items);
  return items[idx];
}

export function stats(): { available: number; totalClaimed: number } {
  const items = readAll();
  return {
    available: items.filter((a) => !a.claimed).length,
    totalClaimed: items.filter((a) => a.claimed).length,
  };
}
