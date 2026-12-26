const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { Pool } = require("pg");

const FEATURES = new Set(["bingo", "kill-bet", "scoreboard", "pubg-intense"]);
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_FILE = process.env.ROOM_DATA_FILE || path.join(__dirname, "data", "collaboration-rooms.json");
const DATABASE_RETRY_MS = 15000;

function defaultState(feature) {
  if (feature === "bingo") return {
    size: 4, title: "빙고", chickenCount: 0, boards: {}, modeTeamNames: {}, territoryBingoPoints: 3,
    cells: Array(25).fill(""), checked: Array(25).fill(false),
    mode: "classic", owners: Array(25).fill(0),
    teamColors: ["#ef5b78", "#3b82f6"], teamNames: ["1팀", "2팀"],
    timer: {
      remaining: 0, running: false, visible: false, mode: null, endAt: null,
      durationHours: 0, durationMinutes: 0, durationSeconds: 0,
      targetHour: 0, targetMinute: 0, revision: "", finishedAt: null, serverNow: null
    }
  };
  if (feature === "kill-bet") return {
    chickenKillValue: 1,
    panels: {},
    timer: normalizeBingoTimer()
  };
  if (feature === "pubg-intense") return {
    title: "배그 인텐스모드", teamSize: 4, teamCount: 4, games: 10,
    teamNames: Array.from({ length: 8 }, (_, index) => `${index + 1}팀`),
    memberNames: Array.from({ length: 8 }, () => Array(8).fill("")),
    scores: Array.from({ length: 8 }, () => Array(20).fill("")),
    comments: Array.from({ length: 8 }, () => Array(20).fill("")),
    kills: Array.from({ length: 8 }, () => Array(8).fill(0)),
    fails: Array.from({ length: 8 }, () => Array(8).fill(0))
  };
  return {
    title: "매치 카멜레온", players: 7, games: 9, names: Array(7).fill(""),
    scores: Array.from({ length: 7 }, () => Array(9).fill("")),
    comments: Array.from({ length: 7 }, () => Array(9).fill("")), assignedNumbers: null
  };
}

function text(value, limit) { return String(value ?? "").slice(0, limit); }
function number(value, min, max, fallback = min) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function normalizeBingoTimer(rawTimer = {}) {
  const timer = rawTimer && typeof rawTimer === "object" ? rawTimer : {};
  const timerMode = timer.mode === "target" ? "target" : timer.mode === "duration" ? "duration" : null;
  const endAtValue = Number(timer.endAt);
  return {
    remaining: number(timer.remaining, 0, 86400, 0),
    running: Boolean(timer.running),
    visible: Boolean(timer.visible),
    mode: timerMode,
    endAt: Number.isFinite(endAtValue) && endAtValue > 0 ? endAtValue : null,
    durationHours: number(timer.durationHours, 0, 23, 0),
    durationMinutes: number(timer.durationMinutes, 0, 59, 0),
    durationSeconds: number(timer.durationSeconds, 0, 59, 0),
    targetHour: number(timer.targetHour, 0, 23, 0),
    targetMinute: number(timer.targetMinute, 0, 59, 0),
    revision: text(timer.revision, 80),
    finishedAt: Number.isFinite(Number(timer.finishedAt)) && Number(timer.finishedAt) > 0
      ? Number(timer.finishedAt) : null,
    serverNow: Number.isFinite(Number(timer.serverNow)) && Number(timer.serverNow) > 0
      ? Number(timer.serverNow) : null
  };
}

function secondsUntilKoreaTarget(hour, minute, now = Date.now()) {
  const korea = new Date(now + 9 * 60 * 60 * 1000);
  const nowSeconds = korea.getUTCHours() * 3600 + korea.getUTCMinutes() * 60 + korea.getUTCSeconds();
  const targetSeconds = number(hour, 0, 23, 0) * 3600 + number(minute, 0, 59, 0) * 60;
  const daySeconds = 24 * 3600;
  return (targetSeconds - nowSeconds + daySeconds) % daySeconds || daySeconds;
}

function startBingoTimerFromServer(rawTimer, now = Date.now()) {
  const timer = normalizeBingoTimer(rawTimer);
  if (!timer.running) return { ...timer, serverNow: now };
  const remaining = timer.mode === "target"
    ? secondsUntilKoreaTarget(timer.targetHour, timer.targetMinute, now)
    : timer.remaining;
  return {
    ...timer,
    remaining,
    endAt: now + remaining * 1000,
    finishedAt: null,
    serverNow: now
  };
}

function syncBingoTimerToServer(rawTimer, now = Date.now()) {
  const timer = normalizeBingoTimer(rawTimer);
  if (!timer.running || !timer.endAt) return { ...timer, serverNow: now };
  const remaining = Math.max(0, (timer.endAt - now) / 1000);
  if (remaining > 0) return { ...timer, remaining, serverNow: now };
  return {
    ...timer,
    remaining: 0,
    running: false,
    finishedAt: timer.finishedAt || timer.endAt,
    serverNow: now
  };
}

function normalizeState(feature, raw = {}) {
  if (feature === "bingo") {
    const size = Number(raw.size) === 5 ? 5 : 4;
    const mode = ["territory", "score-territory"].includes(raw.mode) ? raw.mode : "classic";
    const active = mode + "-" + size;
    const boards = {};
    for (const type of ["classic","territory","score-territory"]) {
      for (const width of [4,5]) {
        const key = type + "-" + width;
        const board = raw.boards?.[key] || (key === active ? raw : {});
        boards[key] = {
          cells: Array.from({length:25}, (_,i)=>text(board.cells?.[i],34)),
          checked: Array.from({length:25}, (_,i)=>Boolean(board.checked?.[i])),
          owners: Array.from({length:25}, (_,i)=>[1,2].includes(Number(board.owners?.[i])) ? Number(board.owners[i]) : 0)
        };
      }
    }
    const modeTeamNames = {};
    for (const type of ["territory","score-territory"]) {
      modeTeamNames[type] = Array.from({length:2}, (_,i)=>text(raw.modeTeamNames?.[type]?.[i] || raw.teamNames?.[i] || (i+1)+"팀",16));
    }
    return {
      size, title: text(raw.title || "빙고", 28),
      chickenCount: number(raw.chickenCount, 0, 999, 0),
      ...boards[active], boards, mode, modeTeamNames,
      territoryBingoPoints: number(raw.territoryBingoPoints,1,100,3),
      teamColors: Array.from({ length: 2 }, (_, index) => /^#[0-9a-f]{6}$/i.test(raw.teamColors?.[index] || "")
        ? raw.teamColors[index] : ["#ef5b78", "#3b82f6"][index]),
      teamNames: Array.from({ length: 2 }, (_, index) => text(raw.teamNames?.[index] || `${index + 1}팀`, 16)),
      timer: normalizeBingoTimer(raw.timer)
    };
  }
  if (feature === "kill-bet") {
    const allowedPanels = new Set(["4명-0", "4:4-0", "4:4-1", "4:4:4-0", "4:4:4-1", "4:4:4-2", "4:4:4:4-0", "4:4:4:4-1", "4:4:4:4-2", "4:4:4:4-3"]);
    const panels = {};
    for (const [panelId, panel] of Object.entries(raw.panels || {})) {
      if (!allowedPanels.has(panelId)) continue;
      panels[panelId] = {
        team: text(panel?.team, 24), chicken: number(panel?.chicken, 0, 999, 0),
        rows: Array.from({ length: 4 }, (_, index) => ({
          name: text(panel?.rows?.[index]?.name, 24),
          score: number(panel?.rows?.[index]?.score, -9999, 9999, 0),
          fail: number(panel?.rows?.[index]?.fail, -9999, 0, 0)
        }))
      };
    }
    return {
      chickenKillValue: number(raw.chickenKillValue, 0, 999, 1),
      panels,
      timer: normalizeBingoTimer(raw.timer)
    };
  }
  if (feature === "pubg-intense") {
    return {
      title: text(raw.title ?? "배그 인텐스모드", 40),
      teamSize: number(raw.teamSize, 1, 8, 4),
      teamCount: number(raw.teamCount, 2, 8, 4),
      games: number(raw.games, 1, 20, 10),
      teamNames: Array.from({ length: 8 }, (_, team) => text(raw.teamNames?.[team] ?? `${team + 1}팀`, 24)),
      memberNames: Array.from({ length: 8 }, (_, team) =>
        Array.from({ length: 8 }, (_, member) => text(raw.memberNames?.[team]?.[member], 24))),
      scores: Array.from({ length: 8 }, (_, team) =>
        Array.from({ length: 20 }, (_, game) => text(raw.scores?.[team]?.[game], 12))),
      comments: Array.from({ length: 8 }, (_, team) =>
        Array.from({ length: 20 }, (_, game) => text(raw.comments?.[team]?.[game], 80))),
      kills: Array.from({ length: 8 }, (_, team) =>
        Array.from({ length: 8 }, (_, member) => number(raw.kills?.[team]?.[member], -9999, 9999, 0))),
      fails: Array.from({ length: 8 }, (_, team) =>
        Array.from({ length: 8 }, (_, member) => number(raw.fails?.[team]?.[member], -9999, 0, 0)))
    };
  }
  const players = number(raw.players, 1, 30, 7);
  const games = number(raw.games, 1, 20, 9);
  const assigned = Array.isArray(raw.assignedNumbers) && raw.assignedNumbers.length === players
    ? raw.assignedNumbers.map((value) => number(value, 1, players, 1)) : null;
  return {
    title: text(raw.title || "매치 카멜레온", 40), players, games,
    names: Array.from({ length: players }, (_, row) => text(raw.names?.[row], 40)),
    scores: Array.from({ length: players }, (_, row) => Array.from({ length: games }, (_, col) => text(raw.scores?.[row]?.[col], 12))),
    comments: Array.from({ length: players }, (_, row) => Array.from({ length: games }, (_, col) => text(raw.comments?.[row]?.[col], 80))),
    assignedNumbers: assigned
  };
}

function validFeature(feature) { return FEATURES.has(feature); }
function validCode(code) { return /^[A-HJ-NP-Z2-9]{4,8}$/.test(String(code || "").toUpperCase()); }
function roomKey(feature, code) { return `${feature}:${code}`; }

class RoomStore {
  constructor() {
    this.pool = process.env.DATABASE_URL ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : undefined,
      max: 3,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      allowExitOnIdle: true
    }) : null;
    this.databaseReady = false;
    this.retryTimer = null;
    this.fileData = {};
    this.fileWrite = Promise.resolve();
  }
  async init() {
    if (this.pool) {
      try {
        await this.pool.query(`CREATE TABLE IF NOT EXISTS collaboration_rooms (
          feature TEXT NOT NULL, code TEXT NOT NULL, state JSONB NOT NULL, version BIGINT NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY (feature, code)
        )`);
        this.databaseReady = true;
        this.retryMs = DATABASE_RETRY_MS;
        clearTimeout(this.retryTimer);
        this.retryTimer = null;
        console.log("Collaborative rooms: PostgreSQL persistence enabled");
      } catch (error) {
        this.databaseReady = false;
        console.error("Collaborative rooms database unavailable; retrying:", error.message);
        clearTimeout(this.retryTimer);
        this.retryTimer = setTimeout(() => {
          this.init().catch((retryError) => {
            console.error("Collaborative rooms retry failed:", retryError.message);
          });
        }, this.retryMs || DATABASE_RETRY_MS);
        this.retryMs = Math.min(600000, (this.retryMs || DATABASE_RETRY_MS) * 2);
        this.retryTimer.unref?.();
      }
      return;
    }
    try { this.fileData = JSON.parse(await fs.promises.readFile(ROOM_FILE, "utf8")); }
    catch (error) { if (error.code !== "ENOENT") console.warn("Could not read room file:", error.message); }
    console.log("Collaborative rooms: local JSON persistence at " + ROOM_FILE);
  }
  async load(feature, code) {
    if (this.pool) {
      if (!this.databaseReady) throw new Error("저장 서버 연결을 복구하고 있습니다. 잠시 후 다시 시도해 주세요.");
      const result = await this.pool.query("SELECT state, version, updated_at FROM collaboration_rooms WHERE feature=$1 AND code=$2", [feature, code]);
      if (!result.rows[0]) return null;
      return { state: normalizeState(feature, result.rows[0].state), version: Number(result.rows[0].version), updatedAt: result.rows[0].updated_at };
    }
    const saved = this.fileData[roomKey(feature, code)];
    return saved ? { ...saved, state: normalizeState(feature, saved.state) } : null;
  }
  async save(feature, code, room) {
    const updatedAt = new Date().toISOString();
    room.updatedAt = updatedAt;
    if (this.pool) {
      if (!this.databaseReady) throw new Error("저장 서버 연결을 복구하고 있습니다. 잠시 후 다시 시도해 주세요.");
      await this.pool.query(`INSERT INTO collaboration_rooms(feature, code, state, version, updated_at) VALUES($1,$2,$3,$4,$5)
        ON CONFLICT(feature, code) DO UPDATE SET state=EXCLUDED.state, version=EXCLUDED.version, updated_at=EXCLUDED.updated_at`,
      [feature, code, room.state, room.version, updatedAt]);
      return;
    }
    this.fileData[roomKey(feature, code)] = { state: room.state, version: room.version, updatedAt };
    this.fileWrite = this.fileWrite.then(async () => {
      await fs.promises.mkdir(path.dirname(ROOM_FILE), { recursive: true });
      const temp = ROOM_FILE + ".tmp";
      await fs.promises.writeFile(temp, JSON.stringify(this.fileData, null, 2));
      await fs.promises.rename(temp, ROOM_FILE);
    }).catch((error) => console.error("Room persistence failed:", error));
    await this.fileWrite;
  }
}

function setAtPath(target, pathValue, value, kind) {
  const parts = String(pathValue || "").split(".").filter(Boolean);
  if (!parts.length || parts.length > 5 || parts.some((part) => ["__proto__", "prototype", "constructor"].includes(part))) throw new Error("잘못된 변경 경로입니다.");
  let cursor = target;
  for (let index = 0; index < parts.length - 1; index += 1) {
    const key = /^\d+$/.test(parts[index]) ? Number(parts[index]) : parts[index];
    if (cursor[key] == null || typeof cursor[key] !== "object") cursor[key] = /^\d+$/.test(parts[index + 1]) ? [] : {};
    cursor = cursor[key];
  }
  const finalKey = /^\d+$/.test(parts.at(-1)) ? Number(parts.at(-1)) : parts.at(-1);
  cursor[finalKey] = kind === "increment" ? Number(cursor[finalKey] || 0) + Number(value || 0) : value;
}

function setupCollaboration(io) {
  const store = new RoomStore();
  const rooms = new Map();
  const pendingSaves = new Map();

  async function getRoom(feature, code) {
    const key = roomKey(feature, code);
    if (rooms.has(key)) return rooms.get(key);
    const loaded = await store.load(feature, code);
    if (loaded) rooms.set(key, loaded);
    return loaded;
  }
  function scheduleSave(feature, code, room) {
    const key = roomKey(feature, code);
    clearTimeout(pendingSaves.get(key));
    pendingSaves.set(key, setTimeout(() => {
      pendingSaves.delete(key);
      store.save(feature, code, room).catch((error) => console.error("Room save failed:", error));
    }, 120));
  }
  function generateCode() {
    let code = "";
    do { code = Array.from({ length: 6 }, () => ROOM_ALPHABET[crypto.randomInt(ROOM_ALPHABET.length)]).join(""); }
    while ([...rooms.keys()].some((key) => key.endsWith(":" + code)));
    return code;
  }
  function presence(feature, code) {
    const sockets = io.sockets.adapter.rooms.get(roomKey(feature, code));
    io.to(roomKey(feature, code)).emit("room:presence", { code, count: sockets?.size || 0 });
  }

  io.on("connection", (socket) => {
    async function enter(feature, code) {
      const previous = socket.data.room;
      if (previous) {
        await socket.leave(roomKey(previous.feature, previous.code));
        presence(previous.feature,previous.code);
      }
      await socket.join(roomKey(feature,code));
      socket.data.room = {feature,code};
    }
    socket.on("room:create", async (payload = {}, reply = () => {}) => {
      try {
        const feature = String(payload.feature || "");
        if (!validFeature(feature)) throw new Error("지원하지 않는 기능입니다.");
        let code;
        do { code = generateCode(); } while (await getRoom(feature, code));
        const room = { state: normalizeState(feature, payload.state || defaultState(feature)), version: 1, updatedAt: new Date().toISOString() };
        if (feature === "bingo" || feature === "kill-bet") room.state.timer = startBingoTimerFromServer(room.state.timer);
        rooms.set(roomKey(feature, code), room);
        await store.save(feature, code, room);
        await enter(feature, code);
        reply({ ok: true, code, state: room.state, version: room.version });
        presence(feature, code);
      } catch (error) { reply({ ok: false, error: error.message || "방을 만들지 못했습니다." }); }
    });

    socket.on("room:join", async (payload = {}, reply = () => {}) => {
      try {
        const feature = String(payload.feature || "");
        const code = String(payload.code || "").toUpperCase();
        if (!validFeature(feature) || !validCode(code)) throw new Error("방 코드를 확인해 주세요.");
        const room = await getRoom(feature, code);
        if (!room) throw new Error("존재하지 않는 방입니다.");
        if (feature === "bingo" || feature === "kill-bet") room.state.timer = syncBingoTimerToServer(room.state.timer);
        await enter(feature, code);
        reply({ ok: true, code, state: room.state, version: room.version });
        presence(feature, code);
      } catch (error) { reply({ ok: false, error: error.message || "방에 참여하지 못했습니다." }); }
    });

    socket.on("room:patch", async (payload = {}, reply = () => {}) => {
      try {
        const feature = String(payload.feature || "");
        const code = String(payload.code || "").toUpperCase();
        if (socket.data.room?.feature !== feature || socket.data.room?.code !== code) throw new Error("먼저 방에 참여해 주세요.");
        const room = await getRoom(feature, code);
        const draft = structuredClone(room.state);
        setAtPath(draft, payload.path, payload.kind === "increment" ? payload.delta : payload.value, payload.kind);
        if (feature === "bingo" && /^(cells|owners|checked)(\.|$)/.test(payload.path) && draft.boards) {
          draft.boards[draft.mode+"-"+draft.size] = {cells:draft.cells,owners:draft.owners,checked:draft.checked};
        }
        room.state = normalizeState(feature, draft);
        if ((feature === "bingo" || feature === "kill-bet") && payload.path === "timer") {
          room.state.timer = startBingoTimerFromServer(room.state.timer);
        }
        room.version += 1;
        room.updatedAt = new Date().toISOString();
        const event = { opId: text(payload.opId, 80), path: text(payload.path, 120), kind: payload.kind === "increment" ? "increment" : "set", value: payload.value, delta: payload.delta, state: room.state, version: room.version, clientId: text(payload.clientId, 80) };
        socket.to(roomKey(feature, code)).emit("room:patch", { ...event, code });
        if (feature === "bingo" && payload.path === "timer") {
          io.to(roomKey(feature, code)).emit("bingo:timer", { code, timer: room.state.timer });
        }
        reply({ ok: true, version: room.version, state: room.state });
        scheduleSave(feature, code, room);
      } catch (error) { reply({ ok: false, error: error.message || "변경 사항을 저장하지 못했습니다." }); }
    });

    socket.on("bingo:timer", async (payload = {}) => {
      const roomInfo = socket.data.room;
      if (roomInfo?.feature !== "bingo" || (payload.code && payload.code !== roomInfo.code)) return;
      const room = await getRoom("bingo", roomInfo.code);
      if (!room) return;
      const timer = normalizeBingoTimer(payload.timer);
      if (room.state.timer?.revision && timer.revision !== room.state.timer.revision) return;
      room.state.timer = syncBingoTimerToServer(room.state.timer);
      io.to(roomKey("bingo", roomInfo.code)).emit("bingo:timer", { code:roomInfo.code, timer: room.state.timer });
    });

    socket.on("room:reset", async (payload = {}, reply = () => {}) => {
      try {
        const feature = String(payload.feature || "");
        const code = String(payload.code || "").toUpperCase();
        if (socket.data.room?.feature !== feature || socket.data.room?.code !== code) throw new Error("먼저 방에 참여해 주세요.");
        const room = await getRoom(feature, code);
        room.state = defaultState(feature);
        room.version += 1;
        await store.save(feature, code, room);
        io.to(roomKey(feature, code)).emit("room:snapshot", { code, state: room.state, version: room.version, reset: true });
        reply({ ok: true });
      } catch (error) { reply({ ok: false, error: error.message || "방을 초기화하지 못했습니다." }); }
    });

    socket.on("disconnect", () => {
      const room = socket.data.room;
      if (room) setTimeout(() => presence(room.feature, room.code), 0);
    });
  });
  return store.init();
}

module.exports = { setupCollaboration, defaultState, normalizeState };
