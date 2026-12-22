import "server-only";

import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";

import {
  isCardId,
  parseCardData,
  type CardData,
} from "@/lib/card-data";

interface PublicCard {
  id: string;
  data: CardData;
  createdAt: string;
}

interface EditableCard extends PublicCard {
  reports: number;
  listed: boolean;
}

interface WallCard {
  id: string;
  data: CardData;
  createdAt: string;
}

type LookupResult =
  | { status: "ok"; card: PublicCard }
  | { status: "missing" }
  | { status: "hidden" };

type EditLookupResult =
  | { status: "ok"; card: EditableCard }
  | { status: "missing" }
  | { status: "hidden" }
  | { status: "forbidden" };

type ReportResult =
  | { status: "ok"; hidden: boolean }
  | { status: "missing" };

type WallResult =
  | { status: "ok"; listed: boolean }
  | { status: "missing" }
  | { status: "hidden" }
  | { status: "forbidden" };

const ID_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
const ID_LENGTH = 8;
const REPORTS_TO_HIDE = 3;

type DbGlobal = typeof globalThis & {
  __sunglowClient?: Client;
  __sunglowReady?: Promise<void>;
};

const dbGlobal = globalThis as DbGlobal;

function resolveLocalFile(url: string): string {
  const raw = url.slice("file:".length);
  if (path.isAbsolute(raw)) return raw;
  const dataDir = path.join(process.cwd(), "data");
  return path.join(dataDir, path.basename(raw) || "sunglow.db");
}

function makeClient(): Client {
  const envUrl =
    process.env.TURSO_DATABASE_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    "";
  const authToken =
    process.env.TURSO_AUTH_TOKEN?.trim() ||
    process.env.DATABASE_AUTH_TOKEN?.trim() ||
    undefined;

  if (envUrl.startsWith("libsql://") || envUrl.startsWith("https://") || envUrl.startsWith("http://")) {
    return createClient({ url: envUrl, authToken });
  }

  const localFile = resolveLocalFile(envUrl || "file:data/sunglow.db");
  fs.mkdirSync(path.dirname(localFile), { recursive: true });
  return createClient({ url: `file:${localFile}` });
}

function getState(): { client: Client; ready: Promise<void> } {
  if (!dbGlobal.__sunglowClient) {
    dbGlobal.__sunglowClient = makeClient();
  }
  if (!dbGlobal.__sunglowReady) {
    dbGlobal.__sunglowReady = ensureSchema(dbGlobal.__sunglowClient).catch((error) => {
      dbGlobal.__sunglowReady = undefined;
      throw error;
    });
  }
  return { client: dbGlobal.__sunglowClient, ready: dbGlobal.__sunglowReady };
}

async function ensureSchema(client: Client): Promise<void> {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY,
      editKey TEXT NOT NULL,
      data TEXT NOT NULL,
      hidden INTEGER NOT NULL DEFAULT 0,
      reports INTEGER NOT NULL DEFAULT 0,
      listed INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    )
  `);
  // Add the wall column to older databases. Ignore "duplicate column".
  try {
    await client.execute(
      "ALTER TABLE cards ADD COLUMN listed INTEGER NOT NULL DEFAULT 0",
    );
  } catch (error) {
    if (!/duplicate column/i.test(String(error))) throw error;
  }
}

function makeId(): string {
  let id = "";
  for (let i = 0; i < ID_LENGTH; i += 1) {
    id += ID_ALPHABET[randomInt(ID_ALPHABET.length)];
  }
  return id;
}

function makeEditKey(): string {
  return randomBytes(32).toString("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

function readText(value: unknown): string {
  return value === null || value === undefined ? "" : String(value);
}

function parseStoredData(value: unknown): CardData | null {
  const text = readText(value);
  if (!text) return null;
  try {
    const parsed = parseCardData(JSON.parse(text));
    return parsed.ok ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function createCard(
  data: CardData,
): Promise<{ id: string; editKey: string; createdAt: string }> {
  const { client, ready } = getState();
  await ready;

  const editKey = makeEditKey();
  const createdAt = new Date().toISOString();
  const payload = JSON.stringify(data);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const id = makeId();
    try {
      await client.execute({
        sql: "INSERT INTO cards (id, editKey, data, hidden, reports, listed, createdAt) VALUES (?, ?, ?, 0, 0, 0, ?)",
        args: [id, editKey, payload, createdAt],
      });
      return { id, editKey, createdAt };
    } catch (error) {
      const message = String(error);
      if (!/unique|constraint|primary/i.test(message) || attempt === 5) {
        throw error;
      }
    }
  }

  throw new Error("Could not create a card id.");
}

export async function getPublicCard(id: string): Promise<LookupResult> {
  if (!isCardId(id)) return { status: "missing" };
  const { client, ready } = getState();
  await ready;

  const result = await client.execute({
    sql: "SELECT id, data, hidden, createdAt FROM cards WHERE id = ? LIMIT 1",
    args: [id],
  });
  const row = result.rows[0];
  if (!row) return { status: "missing" };
  if (Number(row.hidden) === 1) return { status: "hidden" };

  const data = parseStoredData(row.data);
  if (!data) return { status: "missing" };

  return {
    status: "ok",
    card: {
      id: readText(row.id),
      data,
      createdAt: readText(row.createdAt),
    },
  };
}

export async function getCardForEdit(
  id: string,
  editKey: string,
): Promise<EditLookupResult> {
  if (!isCardId(id) || !editKey) return { status: "forbidden" };
  const { client, ready } = getState();
  await ready;

  const result = await client.execute({
    sql: "SELECT id, editKey, data, hidden, reports, listed, createdAt FROM cards WHERE id = ? LIMIT 1",
    args: [id],
  });
  const row = result.rows[0];
  if (!row) return { status: "missing" };
  if (Number(row.hidden) === 1) return { status: "hidden" };
  if (!safeEqual(readText(row.editKey), editKey)) return { status: "forbidden" };

  const data = parseStoredData(row.data);
  if (!data) return { status: "missing" };

  return {
    status: "ok",
    card: {
      id: readText(row.id),
      data,
      createdAt: readText(row.createdAt),
      reports: Number(row.reports) || 0,
      listed: Number(row.listed) === 1,
    },
  };
}

export async function updateCard(
  id: string,
  editKey: string,
  data: CardData,
): Promise<EditLookupResult> {
  const found = await getCardForEdit(id, editKey);
  if (found.status !== "ok") return found;

  const { client, ready } = getState();
  await ready;
  const result = await client.execute({
    sql: "UPDATE cards SET data = ? WHERE id = ? AND editKey = ? AND hidden = 0",
    args: [JSON.stringify(data), id, editKey],
  });

  if (result.rowsAffected === 0) {
    return getCardForEdit(id, editKey);
  }

  return {
    status: "ok",
    card: { ...found.card, data },
  };
}

export async function setCardListed(
  id: string,
  editKey: string,
  listed: boolean,
): Promise<WallResult> {
  const found = await getCardForEdit(id, editKey);
  if (found.status !== "ok") return found;

  const { client, ready } = getState();
  await ready;
  const result = await client.execute({
    sql: "UPDATE cards SET listed = ? WHERE id = ? AND editKey = ? AND hidden = 0",
    args: [listed ? 1 : 0, id, editKey],
  });

  if (result.rowsAffected === 0) {
    const again = await getCardForEdit(id, editKey);
    if (again.status !== "ok") return again;
    return { status: "ok", listed: again.card.listed };
  }

  return { status: "ok", listed };
}

export async function getWallCards(): Promise<WallCard[]> {
  const { client, ready } = getState();
  await ready;

  const result = await client.execute({
    sql: `SELECT id, data, createdAt FROM cards
          WHERE listed = 1 AND hidden = 0
          ORDER BY createdAt DESC, id DESC
          LIMIT 13`,
    args: [],
  });

  const cards: WallCard[] = [];
  for (const row of result.rows) {
    const id = readText(row.id);
    const data = parseStoredData(row.data);
    if (!isCardId(id) || !data) continue;
    cards.push({ id, data, createdAt: readText(row.createdAt) });
  }
  return cards;
}

export async function reportCard(id: string): Promise<ReportResult> {
  if (!isCardId(id)) return { status: "missing" };
  const { client, ready } = getState();
  await ready;

  const result = await client.execute({
    sql: `UPDATE cards
          SET reports = reports + 1,
              hidden = CASE WHEN reports + 1 >= ? THEN 1 ELSE 0 END
          WHERE id = ? AND hidden = 0
          RETURNING reports, hidden`,
    args: [REPORTS_TO_HIDE, id],
  });

  const row = result.rows[0];
  if (row) {
    return { status: "ok", hidden: Number(row.hidden) === 1 };
  }

  const check = await client.execute({
    sql: "SELECT hidden FROM cards WHERE id = ? LIMIT 1",
    args: [id],
  });
  if (check.rows.length === 0) return { status: "missing" };
  return { status: "ok", hidden: true };
}
