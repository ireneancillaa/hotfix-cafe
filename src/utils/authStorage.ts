import type { AuthUser, CareerStats, RunSaveState } from '../types/game';
import { createNewRunState, DEFAULT_STATS } from './storage';

const ACCOUNTS_KEY = 'hotfix_cafe_accounts_v1';
const SESSION_KEY = 'hotfix_cafe_session_v1';

interface StoredAccount {
  username: string;
  usernameLower: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
  run: RunSaveState | null;
  stats: CareerStats;
}

export type AuthErrorCode =
  | 'USERNAME_SHORT'
  | 'USERNAME_INVALID'
  | 'PASSWORD_SHORT'
  | 'PASSWORD_MISMATCH'
  | 'USERNAME_TAKEN'
  | 'INVALID_CREDENTIALS';

export interface AuthResult {
  ok: boolean;
  user?: AuthUser;
  error?: AuthErrorCode;
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

function loadAllAccounts(): StoredAccount[] {
  const raw = safeGet(ACCOUNTS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

function saveAllAccounts(accounts: StoredAccount[]): void {
  safeSet(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function generateSalt(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Lightweight deterministic fallback for non-secure contexts
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function getActiveSession(): AuthUser | null {
  const usernameLower = safeGet(SESSION_KEY);
  if (!usernameLower) return null;
  const account = loadAllAccounts().find((a) => a.usernameLower === usernameLower);
  if (!account) return null;
  return { username: account.username, createdAt: account.createdAt };
}

export function logoutSession(): void {
  safeRemove(SESSION_KEY);
}

export async function registerAccount(
  rawUsername: string,
  password: string,
  confirmPassword: string,
  initialRun?: RunSaveState | null,
  initialStats?: CareerStats,
): Promise<AuthResult> {
  const username = rawUsername.trim();
  if (username.length < 3 || username.length > 20) {
    return { ok: false, error: 'USERNAME_SHORT' };
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
    return { ok: false, error: 'USERNAME_INVALID' };
  }
  if (password.length < 4) {
    return { ok: false, error: 'PASSWORD_SHORT' };
  }
  if (password !== confirmPassword) {
    return { ok: false, error: 'PASSWORD_MISMATCH' };
  }

  const accounts = loadAllAccounts();
  const usernameLower = username.toLowerCase();
  if (accounts.some((a) => a.usernameLower === usernameLower)) {
    return { ok: false, error: 'USERNAME_TAKEN' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const createdAt = new Date().toISOString();

  const newAccount: StoredAccount = {
    username,
    usernameLower,
    salt,
    passwordHash,
    createdAt,
    run: initialRun ?? null,
    stats: initialStats ? { ...initialStats } : { ...DEFAULT_STATS },
  };

  accounts.push(newAccount);
  saveAllAccounts(accounts);
  safeSet(SESSION_KEY, usernameLower);

  return { ok: true, user: { username, createdAt } };
}

export async function loginAccount(rawUsername: string, password: string): Promise<AuthResult> {
  const usernameLower = rawUsername.trim().toLowerCase();
  if (!usernameLower || !password) {
    return { ok: false, error: 'INVALID_CREDENTIALS' };
  }

  const accounts = loadAllAccounts();
  const account = accounts.find((a) => a.usernameLower === usernameLower);
  if (!account) {
    return { ok: false, error: 'INVALID_CREDENTIALS' };
  }

  const candidateHash = await hashPassword(password, account.salt);
  if (candidateHash !== account.passwordHash) {
    return { ok: false, error: 'INVALID_CREDENTIALS' };
  }

  safeSet(SESSION_KEY, account.usernameLower);
  return { ok: true, user: { username: account.username, createdAt: account.createdAt } };
}

export function loadAccountRun(username: string): RunSaveState | null {
  const account = loadAllAccounts().find((a) => a.usernameLower === username.toLowerCase());
  if (!account || !account.run) return null;
  const base = createNewRunState();
  return {
    ...base,
    ...account.run,
    upgradeLevels: {
      ...base.upgradeLevels,
      ...account.run.upgradeLevels,
    },
  };
}

export function saveAccountRun(username: string, run: RunSaveState | null): void {
  const accounts = loadAllAccounts();
  const idx = accounts.findIndex((a) => a.usernameLower === username.toLowerCase());
  if (idx === -1) return;
  accounts[idx] = { ...accounts[idx], run };
  saveAllAccounts(accounts);
}

export function loadAccountStats(username: string): CareerStats {
  const account = loadAllAccounts().find((a) => a.usernameLower === username.toLowerCase());
  if (!account || !account.stats) return { ...DEFAULT_STATS };
  return { ...DEFAULT_STATS, ...account.stats };
}

export function saveAccountStats(username: string, stats: CareerStats): void {
  const accounts = loadAllAccounts();
  const idx = accounts.findIndex((a) => a.usernameLower === username.toLowerCase());
  if (idx === -1) return;
  accounts[idx] = { ...accounts[idx], stats };
  saveAllAccounts(accounts);
}

export function resetAccountProgress(username: string): void {
  const accounts = loadAllAccounts();
  const idx = accounts.findIndex((a) => a.usernameLower === username.toLowerCase());
  if (idx === -1) return;
  accounts[idx] = {
    ...accounts[idx],
    run: null,
    stats: { ...DEFAULT_STATS },
  };
  saveAllAccounts(accounts);
}
