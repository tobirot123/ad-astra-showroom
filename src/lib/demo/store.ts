import fs from "fs";
import os from "os";
import path from "path";
import { DEMO_PASSWORD, DEMO_USERS, buildSeed } from "@/lib/demo/seed";
import { hashDemoPassword } from "@/lib/demo/passwords";
import { assignWayraTypologies } from "@/lib/catalog/seed-showrooms";
import { GEWIN_EMAIL, GEWIN_MEMBERSHIP_ID, GEWIN_PASSWORD_HASH, GEWIN_USER_ID } from "@/lib/gewin/auth";
import { seedId } from "@/lib/domain/ids";
import type { Database } from "@/lib/domain/types";

export interface DemoFile {
  db: Database;
  passwords: Record<string, string>;
}

let chain: Promise<unknown> = Promise.resolve();
let memory: DemoFile | null = null;

export function usingSupabase(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Vercel’s app directory is read-only. Without Postgres the file store lives in /tmp and dies with the instance. */
export function ephemeralStore(): boolean {
  return Boolean(process.env.VERCEL) && !usingSupabase();
}

function storeFile(): string {
  if (ephemeralStore()) return path.join(os.tmpdir(), "adastra-showroom", "db.json");
  return path.join(process.cwd(), ".data", "db.json");
}

function fresh(): DemoFile {
  const passwords: Record<string, string> = {};
  const hash = hashDemoPassword(DEMO_PASSWORD);
  for (const user of DEMO_USERS) passwords[user.id] = hash;
  return ensureGewin({ db: buildSeed(new Date()), passwords });
}

/** The Gewin client only belongs to Wayra. Other demo users stay untouched. */
function ensureGewin(file: DemoFile): DemoFile {
  const db = file.db;
  if (!db.profiles.some((profile) => profile.id === GEWIN_USER_ID)) {
    db.profiles.push({
      id: GEWIN_USER_ID,
      nombre: "Gewin",
      email: GEWIN_EMAIL,
      telefono: null,
      ultimo_acceso: null,
    });
  }
  if (!db.memberships.some((membership) => membership.user_id === GEWIN_USER_ID)) {
    db.memberships.push({
      id: GEWIN_MEMBERSHIP_ID,
      user_id: GEWIN_USER_ID,
      organization_id: seedId(10),
      role: "org_admin",
      permisos: { can_edit_prices: false, sees_all_leads: false, sees_metrics: false },
      estado: "active",
    });
  }
  const wayra = db.projects.find((project) => project.slug === "wayra");
  if (wayra && !db.project_members.some((link) => link.membership_id === GEWIN_MEMBERSHIP_ID && link.project_id === wayra.id)) {
    db.project_members.push({ membership_id: GEWIN_MEMBERSHIP_ID, project_id: wayra.id });
  }
  file.passwords[GEWIN_USER_ID] = GEWIN_PASSWORD_HASH;
  assignWayraTypologies(db);
  if (wayra) {
    for (const unit of db.units) {
      if (unit.project_id !== wayra.id) continue;
      if (unit.version === 1 && unit.updated_by == null && unit.mostrar_precio === false) unit.mostrar_precio = true;
    }
  }
  return file;
}

const LATER_TABLES = [
  "galleries",
  "tours",
  "points_of_interest",
  "translations",
  "brokers",
  "broker_projects",
  "quotations",
  "viewpoints",
  "construction_updates",
  "custom_sections",
  "improvement_requests",
] as const;

function normalize(file: DemoFile): DemoFile {
  for (const table of LATER_TABLES) {
    if (!Array.isArray(file.db[table])) file.db[table] = [];
  }
  return file;
}

/** Read the file if it is already there. Never create a file, and never touch the app directory on Vercel. */
function read(): DemoFile {
  if (memory) return memory;
  try {
    const raw = fs.readFileSync(storeFile(), "utf8");
    memory = ensureGewin(normalize(JSON.parse(raw) as DemoFile));
    return memory;
  } catch {
    memory = fresh();
    return memory;
  }
}

function write(data: DemoFile) {
  memory = data;
  try {
    const file = storeFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
  } catch {
    // The in-memory seed still serves this process. Public pages must not crash.
  }
}

/** Lee el archivo, aplica la función y guarda solo si no lanza. */
export function withDemo<T>(fn: (file: DemoFile) => T): Promise<T> {
  const run = chain.then(() => {
    const current = read();
    const draft = structuredClone(current) as DemoFile;
    const result = fn(draft);
    write(draft);
    return result;
  });
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}
