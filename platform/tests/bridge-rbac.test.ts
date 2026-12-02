import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { after, before, describe, it } from "node:test";
import { createSession } from "../src/core/session.ts";
import { makeUser, seedFromSite, startTestDb, type TestDb } from "./helpers/db.ts";

/**
 * Every bridge operation that returns customer data must check the role on the VPS: a valid session alone is not enough.
 * Calls go through the real dispatcher, with the service token and a real session, exactly as the frontend sends them.
 */
register("./helpers/next-stub-hooks.mjs", import.meta.url);
const NAME = "Синтетический Клиент";
const PHONE = "+77000000001";

describe("bridge operations that carry customer data are closed to roles without the permission", () => {
  let db: TestDb;
  let call: (token: string, op: string, input: Record<string, unknown>) => Promise<{ status: number; text: string }>;
  const tokens: Record<"editor" | "manager" | "owner", string> = { editor: "", manager: "", owner: "" };
  let lead: string;
  let contact: string;
  const date = "2099-05-05";

  before(async () => {
    db = await startTestDb();
    await seedFromSite(db.pool);
    process.env.CRM_SERVICE_TOKEN = randomBytes(24).toString("hex");
    process.env.DATABASE_URL = db.url;
    const { bridgeRpc } = await import("../src/server/legacy-bridge.ts");
    call = async (token, op, input) => {
      const body = JSON.stringify({ op, input });
      const response = await bridgeRpc(new Request("http://bridge.local/api/bridge/rpc", { method: "POST", headers: { "x-crm-service-token": process.env.CRM_SERVICE_TOKEN!, authorization: `Bearer ${token}`, "content-type": "application/json" }, body }) as never);
      return { status: response.status, text: await response.text() };
    };
    for (const role of ["editor", "manager", "owner"] as const) {
      const user = await makeUser(db.pool, role);
      tokens[role] = (await createSession(db.pool, user.id)).token;
    }
    const manager = (await db.pool.query("SELECT id FROM bb.users WHERE role = 'manager'")).rows[0].id;
    contact = (await db.pool.query("INSERT INTO bb.contacts (name, name_key, phone_e164, source) VALUES ($1, lower($1), $2, 'manual') RETURNING id", [NAME, PHONE])).rows[0].id;
    lead = (await db.pool.query("INSERT INTO bb.lead_requests (idempotency_key, contact_id, requested_date, status) VALUES ($1, $2, $3, 'confirmed') RETURNING id", [randomUUID(), contact, date])).rows[0].id;
    await db.pool.query(
      `INSERT INTO bb.slot_reservations (kind, slot_date, room_id, lead_request_id, contact_id, package_id, price_kzt, price_source, created_by, starts_at, ends_at)
       VALUES ('booking', $1::date, 'roblox-room', $2, $3, (SELECT id FROM bb.packages ORDER BY sort_order LIMIT 1), 1000, 'base', $4,
               ($1::date + time '13:00') AT TIME ZONE 'Asia/Almaty', ($1::date + time '17:00') AT TIME ZONE 'Asia/Almaty')`,
      [date, lead, contact, manager],
    );
  });
  after(async () => {
    await (globalThis as { __bbPool?: { end(): Promise<void> } }).__bbPool?.end();
    await db.stop();
  });

  const operations = () => [
    ["calendar.lead", { id: lead }], ["calendar.timeline", { date }], ["calendar.view", { date }], ["calendar.leads", {}],
    ["requests.list", {}], ["requests.index", {}], ["requests.search", {}], ["requests.get", { id: lead }], ["requests.card", { id: lead }],
    ["contacts.list", {}], ["contacts.get", { id: contact }],
  ] as Array<[string, Record<string, unknown>]>;

  it("an editor gets 403 and no customer data from every one of them", async () => {
    for (const [op, input] of operations()) {
      const r = await call(tokens.editor, op, input);
      assert.equal(r.status, 403, op);
      assert.ok(!r.text.includes(NAME) && !r.text.includes(PHONE), op);
    }
  });

  it("a manager and the owner still read the calendar's two operations", async () => {
    for (const who of ["manager", "owner"] as const) {
      for (const [op, input] of [["calendar.lead", { id: lead }], ["calendar.timeline", { date }]] as Array<[string, Record<string, unknown>]>) {
        const r = await call(tokens[who], op, input);
        assert.equal(r.status, 200, `${who} ${op}`);
        assert.ok(r.text.includes(NAME), `${who} ${op}`);
      }
    }
  });

  // Every operation the dispatcher knows is found in the source, so a NEW operation is closed to the editor by default: it
  // must either check a permission or be added, on purpose, to the short list of operations an editor may use.
  const EDITOR_MAY = new Set(["dashboard", "catalog", "calendar.catalog", "legal.published", "news.list", "news.images"]);
  const source = readFileSync(new URL("../src/server/legacy-bridge.ts", import.meta.url), "utf8");
  const dispatcher = source.slice(source.indexOf("switch (op)"));
  const allOperations = [...new Set([...dispatcher.matchAll(/case "([A-Za-z]+(?:\.[A-Za-z]+)+|catalog|dashboard)"/g)].map((m) => m[1]))];

  it("the audit really sees the dispatcher (it is not vacuous)", () => {
    assert.ok(allOperations.length >= 50, `found ${allOperations.length}`);
    for (const op of ["calendar.lead", "calendar.timeline", "contacts.get", "users.create", "audit.list", "booking.confirm", "dashboard"]) assert.ok(allOperations.includes(op), op);
  });

  it("an editor never gets a 200 from any operation outside its short list, and the listed ones carry no customer data", async () => {
    const withInput = new Map(operations());
    for (const op of allOperations) {
      const r = await call(tokens.editor, op, withInput.get(op) ?? {});
      if (EDITOR_MAY.has(op)) {
        assert.ok(!r.text.includes(NAME) && !r.text.includes(PHONE), op);
      } else {
        assert.notEqual(r.status, 200, `editor reached ${op}`);
      }
    }
    for (const op of EDITOR_MAY) {
      const r = await call(tokens.editor, op, {});
      assert.ok(!r.text.includes(NAME) && !r.text.includes(PHONE), op);
    }
  });
});
