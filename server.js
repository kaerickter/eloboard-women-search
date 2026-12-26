const http = require("node:http");
const soloArchive = require("./solo/integration.cjs");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const zlib = require("node:zlib");
const { execFile } = require("node:child_process");
const { Server: SocketIOServer } = require("socket.io");
const { setupCollaboration } = require("./collaboration-server");
const { normalizeBjListPlayerText } = require("./eloboard-utils");
const { TierAdmin, normalizeBroadcastId, normalizeRace, normalizeTier, normalizeUniversities } = require("./tier-admin");
const { SpawnDiaryAdmin } = require("./spawn-diary-admin");
const { PlayerAnalysisStore, analyzePlayer } = require("./player-analysis");
const {
  AUTO_PLAYER_NAME,
  compactName: autoDiaryPlayerKey,
  initializeSpawnDiaryAutoSyncSchema,
  syncSpawnDiaryFromProfile
} = require("./spawn-diary-auto-sync");

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const BOARD_URL = "https://eloboard.com/women/bbs/board.php?bo_table=bj_board";
const BJ_LIST_URL = "https://eloboard.com/women/bbs/board.php?bo_table=bj_list";
const MEN_BJ_LIST_URL = "https://eloboard.com/men/bbs/board.php?bo_table=bj_list";
const WOMEN_RECORD_AJAX_URL = "https://eloboard.com/women/bbs/ajax_women_record.php";
const ELOBOARD_API_URL = "https://eloboard.com/api";
const SSUSTAR_Iakkang_GAMES_URL = "https://ssustar.iwinv.net/recent_games_embed.php?player=%EC%9D%B4%EC%95%84%EA%B9%BD_T_780";
const IAKKANG_SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/11PQGexmMtcaOJlcfyAKg6tLsDDjbijMK_6crKta2RFM/export?format=csv&gid=540473952";
const IAKKANG_WR_ID = "780";
const IAKKANG_API_ID = "627";
const MATCHUP_LIST_URL = "https://eloboard.com/women/bbs/board.php?bo_table=search_list";
const MATCHUP_SEARCH_URL = "https://eloboard.com/women/bbs/search_bj_list.php";
const MEN_LIST_URL = "https://eloboard.com/men/bbs/board.php?bo_table=search_list";
const MEN_SEARCH_URL = "https://eloboard.com/men/bbs/search_bj_list.php";
const UNIVERSITY_LIST_URL = "https://eloboard.com/univ/bbs/board.php?bo_table=all_bj_list";
const SOOP_STATION_API = "https://chapi.sooplive.co.kr/api";
const SOOP_LIVE_SEARCH_API = "https://sch.sooplive.co.kr/api.php";
const SOOP_VOTE_API = "https://chapi.sooplive.co.kr/api/ititit/title/202619457/comment";
const SOOP_CHANNEL_FILE = path.join(ROOT, "data", "soop-channels.json");
const SOOP_ALIAS_FILE = path.join(ROOT, "data", "soop-aliases.json");
const MEN_BROADCAST_MAP_FILE = path.join(ROOT, "data", "men-player-broadcast-map.json");
const TIER_ROSTER_FILE = path.join(ROOT, "data", "tier-roster.json");
const ELO_PLAYER_ID_INDEX_FILE = path.join(ROOT, "data", "eloboard-player-id-index.json");
const TIER_ROSTER_BACKUP_FILE = path.join(ROOT, "data", "tier-roster-before-refresh.json");
const MEN_TIER_FALLBACK_FILE = path.join(ROOT, "data", "men-tier-fallback.json");
const SCOREBOARD_STATE_FILE = path.join(ROOT, "data", "scoreboard-state.json");
const JUNGMAN_CUP_STATE_FILE = path.join(ROOT, "data", "jungman-cup-state.json");
const TOURNAMENT_BRACKET_STATE_FILE = path.join(ROOT, "data", "tournament-bracket-state.json");
const BUNDLED_YT_DLP = path.join(ROOT, "vendor", process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");
const MAX_SCOREBOARD_STATE_SIZE = 200000;
const PINNED_SOOP_ALIASES = {
  "핑핑": {
    broadcastId: "nreupne",
    searchName: "핑핑♥",
    stationNames: ["핑핑♥"]
  },
  "핑핑♥": {
    broadcastId: "nreupne",
    searchName: "핑핑♥",
    stationNames: ["핑핑♥"]
  },
  "슈슈": {
    broadcastId: "ldk8481",
    searchName: "슈슈♥",
    stationNames: ["슈슈♥"]
  },
  "슈슈♥": {
    broadcastId: "ldk8481",
    searchName: "슈슈♥",
    stationNames: ["슈슈♥"]
  },
  "려원님": {
    broadcastId: "fudnjs0235",
    searchName: "려원♡",
    stationNames: ["려원♡", "려원기획사"]
  },
  "려워님": {
    broadcastId: "fudnjs0235",
    searchName: "려원♡",
    stationNames: ["려원♡", "려원기획사"]
  },
  "려원": {
    broadcastId: "fudnjs0235",
    searchName: "려원♡",
    stationNames: ["려원♡", "려원기획사"]
  },
  "임조이": {
    broadcastId: "dlaguswl501",
    searchName: "임조이1111",
    stationNames: ["임조이1111", "Imzoe"]
  },
  "임조이님": {
    broadcastId: "dlaguswl501",
    searchName: "임조이1111",
    stationNames: ["임조이1111", "Imzoe"]
  },
  "유이": {
    broadcastId: "chchchshai",
    searchName: "유이",
    stationNames: ["유이"]
  },
  "유즈": {
    broadcastId: "yuzzzz",
    searchName: "유즈",
    stationNames: ["유즈"]
  }
};
const PINNED_TIER_DISPLAY_NAMES = {};
const PORT = Number(process.env.PORT || 5177);
const CCTV_LOCAL_MODE = process.env.CCTV_LOCAL_MODE === "1";
const DATABASE_RETRY_MS = 15000;
let databaseRetryMs = DATABASE_RETRY_MS;
const DEFAULT_PAGES = 10;
const MAX_PAGES = 40;
let cache = new Map();
let dataPromises = new Map();
let playerIndexCache = null;
let menPlayerIndexCache = null;
const menDirectSearchCache = new Map();
let playerIndexPromise = null;
let profileCache = new Map();
let profilePromises = new Map();
let matchupProfileCache = new Map();
let matchupProfilePromises = new Map();
const playerRivalResults = new Map();
const playerRivalRequests = new Map();
const publicRivalResults = new Map();
const publicRivalRequests = new Map();
let eloApiNextRequestAt = 0;
const profileSnapshotMemory = new Map();
let profileSnapshotSchemaPromise = null;
let iakkangRecordStoreReady = false;
let iakkangRecordStorePromise = null;
let iakkangRecordMemory = null;
let universityCache = null;
let universityRosterCache = new Map();
const universityPlayerStatsCache = new Map();
const universityPlayerStatsPromises = new Map();
const universityTargetRivalsCache = new Map();
const universityTargetRivalsPromises = new Map();
const playerCandidateResults = new Map();
const playerCandidateRequests = new Map();
const publicPlayerDirectoryCache = new Map();
const publicPlayerDirectoryRequests = new Map();
const matchupResults = new Map();
const matchupRequests = new Map();
const universityMatchupResults = new Map();
const universityMatchupRequests = new Map();
let universityApiCollegesCache = null;
let universityApiCollegesPromise = null;
const universityApiMembersCache = new Map();
const universityApiMembersPromises = new Map();
const universityApiPlayerIdsCache = new Map();
let tierRosterCache = null;
let tierRosterPromise = null;
let tierRosterRetryAt = 0;
let savedEloPlayerIds = [];
let channelCache = new Map();
let liveStatusCache = new Map();
let liveNameCache = new Map();
let liveStatusPromises = new Map();
let channelRegistry = {};
let channelAliases = {};
let menBroadcastMapRows = [];
let channelRegistrySaveTimer = null;
const CACHE_MS = 1000 * 60 * 3;
const PUBLIC_PROFILE_CACHE_MS = 1000 * 30;
const PUBLIC_ELO_REQUEST_INTERVAL_MS = 300;
let publicEloNextRequestAt = 0;
const PUBLIC_PROFILE_PROBE_MS = 1000 * 60;
const publicProfileProbeAt = new Map();
const publicProfileProbePromises = new Map();
const ELO_API_REQUEST_INTERVAL_MS = 180;
const ELO_API_429_RETRY_MS = 2500;
const PUBLIC_PLAYER_DIRECTORY_CACHE_MS = 30 * 60 * 1000;
const PROFILE_SNAPSHOT_LIMIT = 120;
const PROFILE_SNAPSHOT_MATCH_LIMIT = 250;
const LIVE_CACHE_MS = 1000 * 15;
const CHANNEL_CACHE_MS = 1000 * 60 * 60 * 24;
const UPSTREAM_TIMEOUT_MS = 1000 * 20;
const CCTV_STREAM_CACHE_MS = 5 * 60 * 1000;
const CCTV_STALE_CACHE_MS = 30 * 60 * 1000;
const CCTV_PROXY_TOKEN_MS = 30 * 60 * 1000;
const CCTV_REMOTE_TIMEOUT_MS = 18 * 1000;
const CCTV_PLAYLIST_CACHE_MS = 1500;
const CCTV_SEGMENT_CACHE_MS = 90 * 1000;
const CCTV_REMOTE_CACHE_MAX_BYTES = 64 * 1024 * 1024;
const CCTV_REMOTE_CACHE_MAX_ENTRIES = 800;
const CCTV_ACTIVE_STREAM_MS = 30 * 1000;
const CCTV_VIEWER_SESSION_MS = 40 * 1000;
const tierAdmin = new TierAdmin();
const spawnDiaryAdmin = new SpawnDiaryAdmin();
const starwave = CCTV_LOCAL_MODE ? null : require("./starwave/integration.cjs");
starwave?.boot(() => tierAdmin.pool);
const playerAnalysisStore = new PlayerAnalysisStore({ pool: tierAdmin.pool });
let playerAnalysisReady = false;
let playerAnalysisInitPromise = null;
let scoreboardStateTableReady = false;
let scoreboardStateTablePromise = null;

function sanitizeScoreboardText(value) {
  const normalized = String(value).normalize("NFC");
  const repaired = normalized.replace(/\uFFFD+/g, "");
  if (normalized.includes("\uFFFD") && repaired === "냥코기") return "냥냥코기";
  return repaired;
}

function sanitizeScoreboardState(value) {
  if (typeof value === "string") return sanitizeScoreboardText(value);
  if (Array.isArray(value)) return value.map(sanitizeScoreboardState);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, sanitizeScoreboardState(item)])
    );
  }
  return value;
}

async function ensureScoreboardStateTable() {
  if (!tierAdmin.pool || scoreboardStateTableReady) return;
  if (!scoreboardStateTablePromise) {
    scoreboardStateTablePromise = tierAdmin.pool.query(`
      CREATE TABLE IF NOT EXISTS scoreboard_state (
        id TEXT PRIMARY KEY,
        state JSONB NOT NULL,
        version BIGINT NOT NULL DEFAULT 1,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).then(() => {
      scoreboardStateTableReady = true;
    }).finally(() => {
      scoreboardStateTablePromise = null;
    });
  }
  await scoreboardStateTablePromise;
}

async function loadScoreboardState() {
  if (tierAdmin.pool) {
    await ensureScoreboardStateTable();
    const result = await tierAdmin.pool.query(
      "SELECT state, version, updated_at FROM scoreboard_state WHERE id = $1",
      ["main"]
    );
    if (!result.rows[0]) return { state: null, version: 0, updatedAt: null };
    return {
      state: sanitizeScoreboardState(result.rows[0].state),
      version: Number(result.rows[0].version),
      updatedAt: result.rows[0].updated_at
    };
  }
  try {
    const saved = JSON.parse(await fs.promises.readFile(SCOREBOARD_STATE_FILE, "utf8"));
    return {
      ...saved,
      state: sanitizeScoreboardState(saved.state)
    };
  } catch (error) {
    if (error.code === "ENOENT") return { state: null, version: 0, updatedAt: null };
    throw error;
  }
}

async function saveScoreboardState(state) {
  const sanitizedState = sanitizeScoreboardState(state);
  const stateJson = JSON.stringify(sanitizedState);
  if (stateJson.length > MAX_SCOREBOARD_STATE_SIZE) throw new Error("스코어보드 정보가 너무 큽니다.");

  if (tierAdmin.pool) {
    await ensureScoreboardStateTable();
    const result = await tierAdmin.pool.query(`
      INSERT INTO scoreboard_state (id, state, version, updated_at)
      VALUES ($1, $2::jsonb, 1, NOW())
      ON CONFLICT (id) DO UPDATE SET
        state = EXCLUDED.state,
        version = scoreboard_state.version + 1,
        updated_at = NOW()
      RETURNING version, updated_at
    `, ["main", stateJson]);
    return {
      version: Number(result.rows[0]?.version || 1),
      updatedAt: result.rows[0]?.updated_at || new Date().toISOString()
    };
  }

  const current = await loadScoreboardState();
  const saved = {
    state: sanitizedState,
    version: Number(current.version || 0) + 1,
    updatedAt: new Date().toISOString()
  };
  await fs.promises.mkdir(path.dirname(SCOREBOARD_STATE_FILE), { recursive: true });
  const tempFile = SCOREBOARD_STATE_FILE + ".tmp";
  await fs.promises.writeFile(tempFile, JSON.stringify(saved, null, 2));
  await fs.promises.rename(tempFile, SCOREBOARD_STATE_FILE);
  return { version: saved.version, updatedAt: saved.updatedAt };
}

function cleanTournamentBracketState(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const text = (item, limit) => String(item ?? "").trim().slice(0, limit);
  const winners = source.winners && typeof source.winners === "object" ? source.winners : {};
  const choices = (key, length) => Array.from({ length }, (_, index) =>
    winners[key]?.[index] === 0 || winners[key]?.[index] === 1 ? winners[key][index] : null);
  const oldSixteen = Array.isArray(source.players) && source.players.length === 16;
  const players = oldSixteen
    ? Array.from({ length: 24 }, (_, index) => index % 3 === 2 ? "" : text(source.players?.[Math.floor(index / 3) * 2 + index % 3], 32))
    : Array.from({ length: 24 }, (_, index) => text(source.players?.[index], 32));
  const firstRoundWinners = oldSixteen
    ? Array.from({ length: 8 }, (_, match) => choices("r16", 8)[match] !== null && players[match * 3 + 1] ? 0 : null)
    : choices("r24", 8);
  return {
    title: text(source.title, 48),
    subtitle: text(source.subtitle, 80),
    players,
    winners: { r24: firstRoundWinners, r16: choices("r16", 8), qf: choices("qf", 4), sf: choices("sf", 2), final: choices("final", 1) }
  };
}

async function loadTournamentBracketState() {
  if (tierAdmin.pool) {
    await ensureScoreboardStateTable();
    const result = await tierAdmin.pool.query(
      "SELECT state, version, updated_at FROM scoreboard_state WHERE id=$1", ["tournament-bracket"]
    );
    const row = result.rows[0];
    return row ? { state: cleanTournamentBracketState(row.state), version: Number(row.version), updatedAt: row.updated_at }
      : { state: null, version: 0, updatedAt: null };
  }
  try {
    const saved = JSON.parse(await fs.promises.readFile(TOURNAMENT_BRACKET_STATE_FILE, "utf8"));
    return { ...saved, state: saved.state ? cleanTournamentBracketState(saved.state) : null };
  } catch (error) {
    if (error.code === "ENOENT") return { state: null, version: 0, updatedAt: null };
    throw error;
  }
}

async function saveTournamentBracketState(value, expectedVersion) {
  const state = cleanTournamentBracketState(value);
  const stateJson = JSON.stringify(state);
  if (stateJson.length > 10000) throw new Error("대진표 정보가 너무 큽니다.");
  if (tierAdmin.pool) {
    await ensureScoreboardStateTable();
    const result = expectedVersion === 0
      ? await tierAdmin.pool.query(`
          INSERT INTO scoreboard_state (id, state, version, updated_at)
          VALUES ($1, $2::jsonb, 1, NOW())
          ON CONFLICT (id) DO NOTHING
          RETURNING version, updated_at
        `, ["tournament-bracket", stateJson])
      : await tierAdmin.pool.query(`
          UPDATE scoreboard_state
          SET state=$2::jsonb, version=version+1, updated_at=NOW()
          WHERE id=$1 AND version=$3
          RETURNING version, updated_at
        `, ["tournament-bracket", stateJson, expectedVersion]);
    if (!result.rows[0]) return null;
    return { version: Number(result.rows[0].version), updatedAt: result.rows[0].updated_at };
  }
  const current = await loadTournamentBracketState();
  if (current.version !== expectedVersion) return null;
  const saved = { state, version: current.version + 1, updatedAt: new Date().toISOString() };
  await fs.promises.mkdir(path.dirname(TOURNAMENT_BRACKET_STATE_FILE), { recursive: true });
  const tempFile = TOURNAMENT_BRACKET_STATE_FILE + ".tmp";
  await fs.promises.writeFile(tempFile, JSON.stringify(saved, null, 2));
  await fs.promises.rename(tempFile, TOURNAMENT_BRACKET_STATE_FILE);
  return { version: saved.version, updatedAt: saved.updatedAt };
}

const JUNGMAN_CUP_RECOVERY_VERSION = 1;

function recoveredJungmanCupPlayoffs() {
  return {
    quarterfinals: [
      { date: "2026-09-03", home: "흑카데미", away: "JSA", homeSource: null, awaySource: null },
      { date: "2026-09-04", home: "캄몬스타즈", away: "케이대", homeSource: null, awaySource: null },
      { date: "2026-09-05", home: "뉴캣슬", away: "수술대", homeSource: null, awaySource: null },
      { date: "2026-09-06", home: "DM", away: "엠비대", homeSource: null, awaySource: null }
    ],
    semifinals: [
      { date: "2026-09-12", home: "JSA", away: "케이대", homeSource: null, awaySource: null },
      { date: "2026-09-13", home: "", away: "", homeSource: { stage: "quarterfinals", index: 2 }, awaySource: { stage: "quarterfinals", index: 3 } }
    ],
    final: [
      { date: "2026-09-19", home: "", away: "", homeSource: { stage: "semifinals", index: 0 }, awaySource: { stage: "semifinals", index: 1 } }
    ]
  };
}

function recoveredJungmanCupMatches() {
  const makeMatch = (group, home, away, fixtureIndex, fixtureDate, rows) => ({
    group, home, away, fixtureIndex, fixtureDate,
    games: Array.from({ length: 9 }, (_, index) => {
      const row = rows[index] || [];
      return { homePlayer: row[0] || "", awayPlayer: row[1] || "", mapName: row[2] || "", winner: row[3] || "" };
    })
  });
  return {
    "8강::흑카데미::JSA": makeMatch("8강", "흑카데미", "JSA", 0, "2026-09-03", [
      ["메옹", "려원님", "애티튜드", "away"], ["히엉", "하블리", "오디세이", "away"],
      ["경콩이", "백원이야", "오디세이", "away"], ["오세은", "미진이", "라데온", "away"],
      ["갱이다", "쟈닌", "녹아웃", "home"], ["나예리", "라미", "녹아웃", "away"],
      ["유승곤", "구성훈", "백룸", ""]
    ]),
    "8강::캄몬스타즈::케이대": makeMatch("8강", "캄몬스타즈", "케이대", 1, "2026-09-04", [
      ["햇살", "늑대채린", "오디세이", "home"], ["비타밍", "박하악", "다레온", "away"],
      ["아리송이", "냥수디", "녹아웃", "away"], ["치리", "내가먼지", "녹아웃", "away"],
      ["김민철", "장윤철", "오디세이", "away"], ["찌킹", "링고", "녹아웃", "away"],
      ["남덕선", "슬돌이", "애티튜드", ""], ["임조이", "정서린", "애티튜드", ""]
    ]),
    "8강::뉴캣슬::수술대": makeMatch("8강", "뉴캣슬", "수술대", 2, "2026-09-05", [
      ["", "", "", "home"], ["이아깽", "2라니", "라데온", "away"],
      ["진유성", "핑핑이", "오디세이", "home"], ["키링", "몽순", "라데온", "away"],
      ["막내현진", "면추가", "녹아웃", "away"], ["백갑숙", "깨림이", "애티튜드", "home"],
      ["박듀듀", "공다츠", "애티튜드", "home"], ["유즈", "헤요이", "녹아웃", "away"],
      ["키링", "몽순", "애티튜드", "home"]
    ]),
    "8강::DM::엠비대": makeMatch("8강", "DM", "엠비대", 3, "2026-09-06", [
      ["빵리나", "구보라", "녹아웃", "home"], ["임진묵", "이영한", "오디세이", "home"],
      ["수니양", "김채이", "애티튜드", "home"], ["은서", "정다닝", "오디세이", "home"],
      ["다나짱", "카히리", "라데온", "away"], ["은조", "요구리", "오디세이", "home"]
    ]),
    "4강::JSA::케이대": makeMatch("4강", "JSA", "케이대", 0, "2026-09-12", [
      ["조기석", "정영재", "애티튜드", "home"], ["려원님", "박하악", "애티튜드", "away"],
      ["나린", "링고", "라데온", "away"], ["백원이야", "냥수디", "애티튜드", "home"],
      ["미진이", "단비송", "녹아웃", "away"], ["홍구", "장윤철", "녹아웃", "home"],
      ["하블리", "슬돌이", "오디세이", "away"], ["홍구", "장윤철", "녹아웃", "away"]
    ])
  };
}

function sanitizeJungmanCupState(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const shortText = (input, limit = 100) => String(input || "").trim().slice(0, limit);
  const playoffStages = {
    quarterfinals: 4,
    semifinals: 2,
    final: 1
  };
  const sanitizeSource = (rawSource) => {
    if (!rawSource || typeof rawSource !== "object" || Array.isArray(rawSource)) return null;
    const stage = shortText(rawSource.stage, 20);
    const count = playoffStages[stage];
    if (!count) return null;
    return { stage, index: Math.max(0, Math.min(count - 1, Number(rawSource.index) || 0)) };
  };
  const sanitizeFixture = (rawFixture) => {
    const row = rawFixture && typeof rawFixture === "object" && !Array.isArray(rawFixture) ? rawFixture : {};
    const date = shortText(row.date, 10);
    return {
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
      home: shortText(row.home),
      away: shortText(row.away),
      homeSource: sanitizeSource(row.homeSource),
      awaySource: sanitizeSource(row.awaySource)
    };
  };
  const fixtures = {};
  for (const group of ["A", "B", "C", "D"]) {
    const rows = Array.isArray(source.fixtures?.[group]) ? source.fixtures[group] : [];
    fixtures[group] = Array.from({ length: 3 }, (_, index) => sanitizeFixture(rows[index]));
  }

  const playoffs = {};
  for (const [stage, count] of Object.entries(playoffStages)) {
    const rows = Array.isArray(source.playoffs?.[stage]) ? source.playoffs[stage] : [];
    playoffs[stage] = Array.from({ length: count }, (_, index) => sanitizeFixture(rows[index]));
  }

  const matches = {};
  const matchEntries = source.matches && typeof source.matches === "object" && !Array.isArray(source.matches)
    ? Object.entries(source.matches).slice(0, 100)
    : [];
  for (const [rawKey, rawMatch] of matchEntries) {
    if (!rawMatch || typeof rawMatch !== "object" || Array.isArray(rawMatch)) continue;
    const key = shortText(rawKey, 300);
    if (!key) continue;
    const games = (Array.isArray(rawMatch.games) ? rawMatch.games : []).slice(0, 20).map((rawGame) => {
      const game = rawGame && typeof rawGame === "object" ? rawGame : {};
      const winner = ["home", "away"].includes(game.winner) ? game.winner : "";
      return {
        homePlayer: shortText(game.homePlayer),
        awayPlayer: shortText(game.awayPlayer),
        mapName: shortText(game.mapName),
        winner
      };
    });
    while (games.length < 9) games.push({ homePlayer: "", awayPlayer: "", mapName: "", winner: "" });
    matches[key] = {
      group: ["A", "B", "C", "D", "8강", "4강", "결승"].includes(rawMatch.group) ? rawMatch.group : "",
      home: shortText(rawMatch.home),
      away: shortText(rawMatch.away),
      fixtureIndex: Math.max(0, Math.min(3, Number(rawMatch.fixtureIndex) || 0)),
      fixtureDate: /^\d{4}-\d{2}-\d{2}$/.test(shortText(rawMatch.fixtureDate, 10)) ? shortText(rawMatch.fixtureDate, 10) : "",
      games
    };
  }
  const recoveryVersion = Math.max(0, Number(source.recoveryVersion) || 0);
  if (recoveryVersion < JUNGMAN_CUP_RECOVERY_VERSION) {
    const recoveredPlayoffs = recoveredJungmanCupPlayoffs();
    for (const [stage, rows] of Object.entries(recoveredPlayoffs)) {
      rows.forEach((row, index) => {
        const current = playoffs[stage][index];
        const hasCurrentValue = current.date || current.home || current.away || current.homeSource || current.awaySource;
        if (!hasCurrentValue) playoffs[stage][index] = row;
      });
    }
    for (const [key, match] of Object.entries(recoveredJungmanCupMatches())) {
      if (!matches[key]) matches[key] = match;
    }
  }
  return {
    fixtures,
    playoffs,
    matches,
    playoffScheduleVersion: Math.max(1, Number(source.playoffScheduleVersion) || 0),
    recoveryVersion: Math.max(JUNGMAN_CUP_RECOVERY_VERSION, recoveryVersion)
  };
}

async function loadJungmanCupState() {
  if (tierAdmin.pool) {
    await ensureScoreboardStateTable();
    const result = await tierAdmin.pool.query(
      "SELECT state, version, updated_at FROM scoreboard_state WHERE id = $1",
      ["jungman-cup"]
    );
    if (!result.rows[0]) return { state: sanitizeJungmanCupState({}), version: 0, updatedAt: null };
    return {
      state: sanitizeJungmanCupState(result.rows[0].state),
      version: Number(result.rows[0].version),
      updatedAt: result.rows[0].updated_at
    };
  }
  try {
    const saved = JSON.parse(await fs.promises.readFile(JUNGMAN_CUP_STATE_FILE, "utf8"));
    return { ...saved, state: sanitizeJungmanCupState(saved.state) };
  } catch (error) {
    if (error.code === "ENOENT") return { state: sanitizeJungmanCupState({}), version: 0, updatedAt: null };
    throw error;
  }
}

async function saveJungmanCupState(state) {
  const sanitizedState = sanitizeJungmanCupState(state);
  const stateJson = JSON.stringify(sanitizedState);
  if (stateJson.length > MAX_SCOREBOARD_STATE_SIZE) throw new Error("중만컵 정보가 너무 큽니다.");
  if (tierAdmin.pool) {
    await ensureScoreboardStateTable();
    const result = await tierAdmin.pool.query(`
      INSERT INTO scoreboard_state (id, state, version, updated_at)
      VALUES ($1, $2::jsonb, 1, NOW())
      ON CONFLICT (id) DO UPDATE SET
        state = EXCLUDED.state,
        version = scoreboard_state.version + 1,
        updated_at = NOW()
      RETURNING version, updated_at
    `, ["jungman-cup", stateJson]);
    return { version: Number(result.rows[0]?.version || 1), updatedAt: result.rows[0]?.updated_at || new Date().toISOString() };
  }
  const current = await loadJungmanCupState();
  const saved = { state: sanitizedState, version: Number(current.version || 0) + 1, updatedAt: new Date().toISOString() };
  await fs.promises.mkdir(path.dirname(JUNGMAN_CUP_STATE_FILE), { recursive: true });
  const tempFile = JUNGMAN_CUP_STATE_FILE + ".tmp";
  await fs.promises.writeFile(tempFile, JSON.stringify(saved, null, 2));
  await fs.promises.rename(tempFile, JUNGMAN_CUP_STATE_FILE);
  return { version: saved.version, updatedAt: saved.updatedAt };
}

async function ensurePlayerAnalysisStore() {
  if (playerAnalysisReady) return;
  if (!playerAnalysisInitPromise) {
    playerAnalysisStore.pool = tierAdmin.pool;
    playerAnalysisInitPromise = playerAnalysisStore.init()
      .then(() => { playerAnalysisReady = true; })
      .finally(() => { playerAnalysisInitPromise = null; });
  }
  await playerAnalysisInitPromise;
}

function withMenTierFallback(players) {
  const roster = Array.isArray(players) ? players : [];
  if (roster.some((player) => player.division === "men")) return roster;
  try {
    const fallback = JSON.parse(fs.readFileSync(MEN_TIER_FALLBACK_FILE, "utf8"));
    return [...roster, ...(Array.isArray(fallback?.players) ? fallback.players : [])];
  } catch {
    return roster;
  }
}

try {
  channelRegistry = JSON.parse(fs.readFileSync(SOOP_CHANNEL_FILE, "utf8"));
} catch {
  channelRegistry = {};
}

try {
  channelAliases = JSON.parse(fs.readFileSync(SOOP_ALIAS_FILE, "utf8"));
} catch {
  channelAliases = {};
}
channelAliases = { ...channelAliases, ...PINNED_SOOP_ALIASES };

try {
  const savedMenBroadcastMap = JSON.parse(fs.readFileSync(MEN_BROADCAST_MAP_FILE, "utf8"));
  menBroadcastMapRows = Array.isArray(savedMenBroadcastMap?.players)
    ? savedMenBroadcastMap.players
    : [];
} catch {
  menBroadcastMapRows = [];
}

try {
  const savedTierRoster = JSON.parse(fs.readFileSync(TIER_ROSTER_FILE, "utf8"));
  if (Array.isArray(savedTierRoster?.players) && savedTierRoster.players.length) {
    tierRosterCache = {
      cacheTime: Number(new Date(savedTierRoster.updatedAt)) || 0,
      source: savedTierRoster.source || UNIVERSITY_LIST_URL,
      players: withMenTierFallback(savedTierRoster.players)
    };
  }
} catch {
  tierRosterCache = null;
}

try {
  const index = JSON.parse(fs.readFileSync(ELO_PLAYER_ID_INDEX_FILE, "utf8"));
  savedEloPlayerIds = Array.isArray(index.players) ? index.players : [];
} catch {
  savedEloPlayerIds = [];
}

function send(res, status, body, type = "text/plain; charset=utf-8", headers = {}) {
  if (status === 200 && type.startsWith("application/json") && typeof body === "string" && body.length >= 2048) {
    headers = { Vary: "Accept-Encoding", ...headers };
    if (acceptsGzip(res.req)) {
      return zlib.gzip(body, { level: 1 }, (err, data) => {
        if (!res.destroyed) send(res, status, err ? Buffer.from(body) : data, type,
          err ? headers : { ...headers, "Content-Encoding": "gzip" });
      });
    }
  }
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, X-CSRF-Token",
    ...headers
  });
  res.end(body);
}

function acceptsGzip(req) {
  return String(req?.headers?.["accept-encoding"] || "").split(",").some(item => {
    const [name, ...params] = item.trim().toLowerCase().split(/\s*;\s*/);
    return name === "gzip" && params.every(param => !param.startsWith("q=") || Number(param.slice(2)) > 0);
  });
}

function sendRecordJson(res, body) {
  return send(res, 200, body, "application/json; charset=utf-8");
}

async function reuseShortResult(cache, requests, key, ttlMs, work, maxEntries = 40) {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.savedAt < ttlMs) return cached.value;
  if (requests.has(key)) return requests.get(key);
  const task = Promise.resolve().then(work);
  requests.set(key, task);
  try {
    const value = await task;
    cache.set(key, { savedAt: Date.now(), value });
    if (cache.size > maxEntries) cache.delete(cache.keys().next().value);
    return value;
  } finally {
    requests.delete(key);
  }
}

let soopVoteCache = { expiresAt: 0, payload: null };

async function loadSoopVoteRankings(force = false) {
  if (!force && soopVoteCache.payload && Date.now() < soopVoteCache.expiresAt) {
    return soopVoteCache.payload;
  }

  async function loadPage(page) {
    const response = await fetchWithRetry(
      SOOP_VOTE_API + "?page=" + page + "&orderby=reg_date&_=" + Date.now(),
      { headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 ELO Kitten live vote" } }
    );
    if (!response.ok) throw new Error("SOOP 댓글 응답 오류: " + response.status);
    return response.json();
  }

  const first = await loadPage(1);
  const lastPage = Math.min(Number(first?.meta?.last_page || 1), 20);
  const rest = lastPage > 1
    ? await Promise.all(Array.from({ length: lastPage - 1 }, (_, index) => loadPage(index + 2)))
    : [];
  const unique = new Map();

  for (const item of [
    ...(Array.isArray(first?.data) ? first.data : []),
    ...rest.flatMap((page) => Array.isArray(page?.data) ? page.data : [])
  ]) {
    unique.set(Number(item.p_comment_no), item);
  }

  const rankings = [...unique.values()]
    .sort((a, b) => Number(b.like_cnt || 0) - Number(a.like_cnt || 0))
    .map((item) => ({
      commentId: Number(item.p_comment_no),
      nickname: String(item.user_nick || ""),
      userId: String(item.user_id || ""),
      profileImage: item.profile_image
        ? (String(item.profile_image).startsWith("//") ? "https:" + item.profile_image : String(item.profile_image))
        : "",
      comment: decodeEntities(item.comment || "").trim(),
      likes: Number(item.like_cnt || 0),
      replies: Number(item.c_comment_cnt || 0),
      registeredAt: String(item.reg_date || "")
    }));

  const payload = {
    rankings,
    totalComments: Number(first?.comment_count || rankings.length),
    fetchedAt: new Date().toISOString(),
    source: "https://www.sooplive.com/station/ititit/post/202619457"
  };
  soopVoteCache = { expiresAt: Date.now() + 3000, payload };
  return payload;
}

function requestIsSameOrigin(req) {
  const origin = String(req.headers.origin || "");
  if (!origin) return process.env.NODE_ENV !== "production";
  const protocol = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
  return origin === protocol + "://" + req.headers.host;
}
async function fetchWithRetry(url, options = {}, attempts = 2) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (response.ok || response.status < 500 || attempt === attempts - 1) return response;
      lastError = new Error("upstream response error: " + response.status);
    } catch (error) {
      lastError = error;
      if (attempt === attempts - 1) throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError || new Error("upstream request failed");
}
function decodeEntities(value) {
  return String(value || "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#039;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function cleanText(value) {
  return decodeEntities(value).replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
function profileImageFromHtml(html) {
  const tagged = html.match(/<img\b[^>]*itemprop=["']image["'][^>]*>/i)?.[0] || "";
  const candidate = tagged.match(/(?:content|src)=["']([^"']+)["']/i)?.[1]
    || html.match(/<img\b[^>]*src=["']([^"']*\/data\/file\/bj_list\/[^"']+)["']/i)?.[1]
    || "";
  return candidate ? absoluteUrl(candidate.replace(/&amp;/g, "&")) : "";
}
function soopChannelFromHtml(html) {
  const match = String(html || "").match(/https?:\/\/(?:bj\.afreecatv\.com|ch\.sooplive\.co\.kr|play\.sooplive\.co\.kr)\/([a-z0-9_-]+)/i);
  if (!match) return null;
  const broadcastId = match[1];
  return { broadcastId, broadcastUrl: "https://play.sooplive.co.kr/" + encodeURIComponent(broadcastId) };
}
function normalizeName(name) {
  return String(name || "").replace(/\s+/g, "").trim().toLowerCase();
}

function adminPlayerSnapshot(value, playerName) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      normalizeName(value.name) !== normalizeName(playerName)) return null;
  const tier = normalizeTier(value.tier);
  const race = normalizeRace(value.race);
  if (!tier || !race) return null;
  const universities = normalizeUniversities(value.universities);
  return {
    name: playerName,
    tier,
    race,
    universities,
    university: universities[0] || "연합팀",
    broadcastId: normalizeBroadcastId(value.broadcastId),
    promotionLight: Boolean(value.promotionLight),
    customPlayer: true
  };
}
function diaryTierLabel(value) {
  const rawTier = String(value || "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!rawTier) return "";
  if (rawTier.toUpperCase() === "FA") return "FA";
  const hasPromotion = /승급\s*불/u.test(rawTier);
  const base = rawTier.replace(/\s*승급\s*불\s*$/u, "").trim();
  const label = base.endsWith("티어") ? base : base + "티어";
  return label + (hasPromotion ? " 승급불" : "");
}
function diaryPlayerKey(name) {
  return normalizePlayerName(String(name || "").replace(/\s*\([tzp]\)\s*$/i, "")).replace(/[\u200b-\u200d\ufeff]/g, "");
}
function diaryRosterTierMap() {
  return new Map(tierAdmin.applyOverrides(tierRosterCache?.players || []).map((item) => [
    diaryPlayerKey(item.name), diaryTierLabel(item.tier)
  ]).filter(([name, tier]) => name && tier));
}
function diaryRosterTier(name, rosterTiers = diaryRosterTierMap()) {
  const key = diaryPlayerKey(name);
  if (!key) return "";
  return rosterTiers.get(key) || "";
}
function diaryRaceLabel(value) {
  const normalized = String(value || "").trim().toUpperCase();
  if (normalized === "T" || normalized.includes("테란")) return "테란";
  if (normalized === "P" || normalized.includes("프로토스")) return "프로토스";
  if (normalized === "Z" || normalized.includes("저그")) return "저그";
  return "";
}
async function maybeSyncSpawnDiary(query, profile, backfillDate = "") {
  if (autoDiaryPlayerKey(query) !== autoDiaryPlayerKey(AUTO_PLAYER_NAME) || !profile) return null;
  try {
    let roster = [];
    try {
      roster = tierAdmin.applyOverrides(await loadTierRoster(false));
    } catch (error) {
      console.warn("Spawn diary auto-sync could not load opponent tiers:", error.message);
    }
    return await syncSpawnDiaryFromProfile({
      pool: tierAdmin.pool,
      profile,
      roster,
      playerName: AUTO_PLAYER_NAME,
      backfillDate
    });
  } catch (error) {
    console.error("Spawn diary auto-sync failed:", error.message);
    return {
      enabled: false,
      error: "스폰일지 자동등록을 완료하지 못했습니다. 잠시 후 다시 검색해 주세요."
    };
  }
}
let spawnDiarySchemaPromise = null;
async function ensureSpawnDiaryStorage() {
  if (!tierAdmin.pool) return false;
  if (!spawnDiarySchemaPromise) {
    spawnDiarySchemaPromise = initializeSpawnDiaryAutoSyncSchema(tierAdmin.pool)
      .then(() => true)
      .catch((error) => {
        spawnDiarySchemaPromise = null;
        throw error;
      });
  }
  return spawnDiarySchemaPromise;
}
async function syncSpawnDiaryNow(query, profile, backfillDate = "") {
  if (autoDiaryPlayerKey(query) !== autoDiaryPlayerKey(AUTO_PLAYER_NAME) || !profile) return null;
  try {
    await ensureSpawnDiaryStorage();
    return await maybeSyncSpawnDiary(query, profile, backfillDate);
  } catch (error) {
    console.error("Spawn diary immediate auto-sync failed:", error.message);
    return {
      enabled: false,
      error: "스폰일지 자동등록을 완료하지 못했습니다. 잠시 후 다시 검색해 주세요."
    };
  }
}
function normalizePlayerName(name) {
  return normalizeName(name).replace(/[tzp]$/i, "");
}
function compactProfileSnapshot(profile) {
  if (!profile || !profile.name || !profile.wrId) return null;
  return {
    ...profile,
    matches: Array.isArray(profile.matches) ? profile.matches.slice(0, PROFILE_SNAPSHOT_MATCH_LIMIT) : [],
    cachedAt: new Date().toISOString()
  };
}
async function ensureProfileSnapshotStorage() {
  if (!tierAdmin.pool) return false;
  if (!profileSnapshotSchemaPromise) {
    profileSnapshotSchemaPromise = tierAdmin.pool.query(`
      CREATE TABLE IF NOT EXISTS player_profile_snapshots (
        cache_key TEXT PRIMARY KEY,
        player_key TEXT NOT NULL,
        player_name TEXT NOT NULL,
        division TEXT NOT NULL,
        payload JSONB NOT NULL,
        fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS player_profile_snapshots_player_key_idx
        ON player_profile_snapshots (player_key, fetched_at DESC);
    `).then(() => true).catch((error) => {
      profileSnapshotSchemaPromise = null;
      console.warn("Profile snapshot storage unavailable:", error.message);
      return false;
    });
  }
  return profileSnapshotSchemaPromise;
}
function isSnapshotTierEligible(profile) {
  const division = profile?.division === "men" ? "men" : "women";
  const key = normalizePlayerName(profile?.name);
  if (!key) return false;
  const menRecord = division === "men" ? menBroadcastRecord(profile.name) : null;
  const candidateKeys = new Set([
    key,
    normalizePlayerName(menRecord?.realName),
    normalizePlayerName(menRecord?.displayName),
    normalizePlayerName(menRecord?.broadcastName)
  ].filter(Boolean));
  const roster = tierAdmin.applyOverrides(tierRosterCache?.players || []);
  return roster.some((player) =>
    player.division === division &&
    ["5", "6", "7"].includes(String(player.tier || "")) &&
    candidateKeys.has(normalizePlayerName(player.name))
  );
}
async function rememberProfileSnapshot(profile) {
  const snapshot = compactProfileSnapshot(profile);
  if (!snapshot || !isSnapshotTierEligible(snapshot)) return;
  const playerKey = normalizePlayerName(snapshot.name);
  const division = snapshot.division === "men" ? "men" : "women";
  const cacheKey = division + ":" + snapshot.wrId;
  profileSnapshotMemory.set(playerKey, snapshot);
  if (!await ensureProfileSnapshotStorage()) return;
  try {
    await tierAdmin.pool.query(
      `INSERT INTO player_profile_snapshots (cache_key, player_key, player_name, division, payload, fetched_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, NOW())
       ON CONFLICT (cache_key) DO UPDATE SET
         player_key = EXCLUDED.player_key,
         player_name = EXCLUDED.player_name,
         division = EXCLUDED.division,
         payload = EXCLUDED.payload,
         fetched_at = NOW()`,
      [cacheKey, playerKey, snapshot.name, division, JSON.stringify(snapshot)]
    );
    await tierAdmin.pool.query(
      `DELETE FROM player_profile_snapshots
       WHERE cache_key IN (
         SELECT cache_key FROM player_profile_snapshots
         ORDER BY fetched_at DESC OFFSET $1
       )`,
      [PROFILE_SNAPSHOT_LIMIT]
    );
  } catch (error) {
    console.warn("Profile snapshot save skipped:", error.message);
  }
}
async function cachedProfileForName(name) {
  const key = normalizePlayerName(name);
  if (!key) return null;
  const memory = profileSnapshotMemory.get(key);
  if (memory) return { ...memory, stale: true, cached: true };
  if (!await ensureProfileSnapshotStorage()) return null;
  try {
    const result = await tierAdmin.pool.query(
      `SELECT payload, fetched_at FROM player_profile_snapshots
       WHERE player_key = $1
       ORDER BY fetched_at DESC LIMIT 1`,
      [key]
    );
    const row = result.rows[0];
    if (!row?.payload || typeof row.payload !== "object") return null;
    const profile = { ...row.payload, cachedAt: row.fetched_at, stale: true, cached: true };
    profileSnapshotMemory.set(key, profile);
    return profile;
  } catch (error) {
    console.warn("Profile snapshot read skipped:", error.message);
    return null;
  }
}
function normalizeSoopName(name) {
  return normalizePlayerName(name)
    .replace(/^(?:bj|af|soop)+/i, "")
    .replace(/[^0-9a-z가-힣]/gi, "");
}
function menBroadcastRecord(name) {
  const key = normalizeSoopName(name);
  if (!key) return null;
  return menBroadcastMapRows.find((row) => [row.realName, row.broadcastName, row.displayName]
    .some((value) => normalizeSoopName(value) === key)) || null;
}
function tierDisplayName(name) {
  const row = menBroadcastRecord(name);
  return String(row?.displayName || "").trim() || String(name || "");
}
function manualSoopAlias(name) {
  return channelAliases[normalizePlayerName(name)] || null;
}
function pinnedBroadcastIdFor(name) {
  const menRecord = menBroadcastRecord(name);
  return String(
    manualSoopAlias(name)?.broadcastId ||
    tierAdmin.getOverride(name)?.broadcastId ||
    menRecord?.broadcastId ||
    ""
  );
}
function allowedSoopNames(name) {
  const alias = manualSoopAlias(name);
  const menRecord = menBroadcastRecord(name);
  return [...new Set([
    name,
    alias?.searchName,
    ...(Array.isArray(alias?.stationNames) ? alias.stationNames : []),
    menRecord?.realName,
    menRecord?.broadcastName,
    menRecord?.displayName
  ].map(normalizeSoopName).filter(Boolean))];
}
function koreaDateKey(timestamp = Date.now()) {
  return new Date(Number(timestamp) + 1000 * 60 * 60 * 9).toISOString().slice(0, 10);
}
function absoluteUrl(href) {
  if (!href) return "";
  return href.startsWith("http") ? href : new URL(href, BOARD_URL).href;
}
function wrIdFromUrl(href) {
  const match = String(href || "").match(/[?&]wr_id=(\d+)/);
  return match ? match[1] : "";
}
function playerFromCell(cellHtml) {
  const link = cellHtml.match(/href=["']([^"']*bo_table=bj_list[^"']*)["'][\s\S]*?>([\s\S]*?)<\/a>/i);
  const name = cleanText(link ? link[2] : cellHtml);
  const href = link ? link[1].replace(/&amp;/g, "&") : "";
  const wrId = wrIdFromUrl(href);
  return { name, wrId, url: absoluteUrl(href) };
}
function parseRows(html) {
  const rows = [];
  const rowMatches = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
  for (const rowHtml of rowMatches) {
    const cells = [...rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((match) => match[1]);
    if (cells.length < 8) continue;
    const dateLink = cells[0].match(/href=["']([^"']+)["'][\s\S]*?>([\s\S]*?)<\/a>/i);
    const date = cleanText(dateLink ? dateLink[2] : cells[0]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const winnerPlayer = playerFromCell(cells[1]);
    const loserPlayer = playerFromCell(cells[2]);
    const winner = winnerPlayer.name;
    const loser = loserPlayer.name;
    const map = cleanText(cells[3]);
    const point = Number(cleanText(cells[4]).replace(/,/g, ""));
    const format = cleanText(cells[5]);
    const memo = cleanText(cells[6]);
    const inputBy = cleanText(cells[7]);
    if (!winner || !loser || !map || !Number.isFinite(point)) continue;
    rows.push({ category: "\uc5ec\uc131", date, winner, loser, winnerId: winnerPlayer.wrId, loserId: loserPlayer.wrId, winnerUrl: winnerPlayer.url, loserUrl: loserPlayer.url, playerA: winner, resultA: "\uc2b9", playerB: loser, resultB: "\ud328", map, point, format, memo, inputBy, url: absoluteUrl(dateLink ? dateLink[1].replace(/&amp;/g, "&") : "") });
  }
  return rows;
}
async function fetchBoardPage(page) {
  const url = page > 1 ? BOARD_URL + "&page=" + page : BOARD_URL;
  const response = await fetchWithRetry(url, { headers: { "User-Agent": "Mozilla/5.0 eloboard-women-search", "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" } });
  if (!response.ok) throw new Error("board page " + page + " response error: " + response.status);
  return response.text();
}
function parsePageCount(html) {
  let max = 1;
  for (const match of html.matchAll(/(?:[?&]|&amp;)page=(\d+)/g)) max = Math.max(max, Number(match[1]));
  return max;
}
async function loadData(pageLimit, force = false) {
  const pages = Math.min(Math.max(Number(pageLimit) || DEFAULT_PAGES, 1), MAX_PAGES);
  const cached = cache.get(pages);
  if (!force && cached && Date.now() - cached.cacheTime < CACHE_MS) return cached.data;
  const promiseKey = String(pages);
  if (dataPromises.has(promiseKey)) return dataPromises.get(promiseKey);
  const promise = (async () => {
    try {
      const firstHtml = await fetchBoardPage(1);
      const siteMax = parsePageCount(firstHtml);
      const totalPages = Math.min(pages, siteMax || pages);
      const remainingPages = Array.from({ length: Math.max(totalPages - 1, 0) }, (_, index) => index + 2);
      const htmlPages = [firstHtml, ...(await mapConcurrent(remainingPages, 6, fetchBoardPage))];
      const seen = new Set();
      const matches = htmlPages.flatMap(parseRows).filter((match) => {
        const key = match.url || [match.date, match.winner, match.loser, match.map, match.point, match.format, match.memo].join("|");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      const data = { source: BOARD_URL, fetchedAt: new Date().toISOString(), pagesLoaded: totalPages, requestedPages: pages, siteMaxPages: siteMax, matches };
      cache.set(pages, { cacheTime: Date.now(), data });
      return data;
    } catch (error) {
      if (cached?.data) return { ...cached.data, stale: true };
      throw error;
    }
  })();
  dataPromises.set(promiseKey, promise);
  try {
    return await promise;
  } finally {
    dataPromises.delete(promiseKey);
  }
}
function playerUrl(wrId) {
  return BJ_LIST_URL + "&wr_id=" + encodeURIComponent(wrId);
}
function menPlayerUrl(wrId) {
  return MEN_BJ_LIST_URL + "&wr_id=" + encodeURIComponent(wrId);
}
function addPlayer(map, name, wrId, url, source) {
  if (!name || !wrId) return;
  const key = wrId;
  if (!map.has(key)) {
    map.set(key, { name, wrId, url: url || playerUrl(wrId), source });
  }
}

function apiPlayerUrl(playerId) {
  return "https://eloboard.com/players/" + encodeURIComponent(playerId);
}

function apiRaceName(race) {
  return ({ T: "테란", Z: "저그", P: "프로토스" })[String(race || "").toUpperCase()] || "";
}

function apiRecord(wins, losses, games) {
  const safeWins = Number(wins || 0);
  const safeLosses = Number(losses || 0);
  const safeGames = Number(games || safeWins + safeLosses);
  return { label: "총전적", games: safeGames, wins: safeWins, losses: safeLosses, rate: safeGames ? Math.round((safeWins / safeGames) * 1000) / 10 : 0 };
}

const API_CATEGORY_LABELS = {
  pro_league: "프로리그",
  team_event: "팀리그",
  college_event: "대학리그",
  college_cup: "대학컵대회",
  college_war: "대학대전",
  college_mini: "미니대전",
  solo_event: "개인리그",
  sponsored: "스폰"
};

function apiDetailedRecord(name, wins, losses, url, extra = {}) {
  const record = apiRecord(wins, losses, Number(wins || 0) + Number(losses || 0));
  return { name, ...record, url, ...extra };
}

function apiStageRecords(matches, playerId) {
  const totals = new Map();
  for (const match of Array.isArray(matches) ? matches : []) {
    const category = String(match.category || "").trim();
    if (!API_CATEGORY_LABELS[category]) continue;
    const mine = (Array.isArray(match.participants) ? match.participants : [])
      .find((item) => String(item.player_id) === String(playerId));
    if (!mine || !["win", "loss"].includes(mine.result)) continue;
    const current = totals.get(category) || { wins: 0, losses: 0 };
    current[mine.result === "win" ? "wins" : "losses"] += 1;
    totals.set(category, current);
  }
  return Object.keys(API_CATEGORY_LABELS).filter((category) => totals.has(category)).map((category) => {
    const record = totals.get(category);
    return apiDetailedRecord(
      API_CATEGORY_LABELS[category], record.wins, record.losses,
      apiPlayerUrl(playerId) + "?tab=matches&category=" + encodeURIComponent(category),
      { category }
    );
  });
}

function apiCollegeRecords(matches, playerId) {
  const totals = new Map();
  for (const match of Array.isArray(matches) ? matches : []) {
    const mine = (Array.isArray(match.participants) ? match.participants : [])
      .find((item) => String(item.player_id) === String(playerId));
    const collegeId = String(mine?.team_college_id || "").trim();
    if (!collegeId || !["win", "loss"].includes(mine.result)) continue;
    const current = totals.get(collegeId) || { name: String(mine.team_name || "대학 " + collegeId), wins: 0, losses: 0 };
    current[mine.result === "win" ? "wins" : "losses"] += 1;
    totals.set(collegeId, current);
  }
  return [...totals.entries()].map(([collegeId, record]) => apiDetailedRecord(
    record.name, record.wins, record.losses,
    "https://eloboard.com/colleges/" + encodeURIComponent(collegeId),
    { collegeId }
  )).sort((a, b) => b.games - a.games || b.wins - a.wins || a.name.localeCompare(b.name, "ko"));
}

function apiImageUrl(value) {
  const path = String(value || "").trim();
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return new URL("static/" + path.replace(/^\/+/, ""), "https://eloboard.com/").href;
}

async function fetchEloApi(path, params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  }
  const url = ELOBOARD_API_URL + path + (query.size ? "?" + query : "");
  for (let attempt = 0; attempt < 2; attempt += 1) {
    // 모든 화면이 같은 ELOBoard API를 쓰므로 요청을 짧게 간격 두어 429를 예방합니다.
    const waitMs = Math.max(0, eloApiNextRequestAt - Date.now());
    eloApiNextRequestAt = Math.max(Date.now(), eloApiNextRequestAt) + ELO_API_REQUEST_INTERVAL_MS;
    if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
    const response = await fetchWithRetry(url, {
      headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0 elo-kitten" }
    }, 1);
    if (response.ok) return response.json();
    if (response.status !== 429 || attempt === 1) {
      throw new Error("ELOBoard API response error: " + response.status);
    }
    // 제한에 걸렸을 때는 바로 재요청하지 않고 한 번만 쉬었다가 다시 시도합니다.
    await new Promise((resolve) => setTimeout(resolve, ELO_API_429_RETRY_MS));
  }
  throw new Error("ELOBoard API response error: 429");
}

function apiMatchRows(matches, playerId) {
  return (Array.isArray(matches) ? matches : []).map((match) => {
    const participants = Array.isArray(match.participants) ? match.participants : [];
    const mine = participants.find((item) => String(item.player_id) === String(playerId));
    const opponent = participants.find((item) => String(item.player_id) !== String(playerId)) || {};
    const won = mine?.result === "win";
    const lost = mine?.result === "loss";
    // 새 API에서는 elo_delta가 없는 경기가 있습니다. Number(null)은 0이므로
    // 그대로 쓰면 실제 승·패가 스폰일지에서 "미정"으로 저장됩니다.
    const hasDelta = match.elo_delta !== null
      && match.elo_delta !== undefined
      && String(match.elo_delta).trim() !== "";
    const delta = hasDelta ? Number(match.elo_delta) : Number.NaN;
    const elo = Number.isFinite(delta) ? (won ? Math.abs(delta) : lost ? -Math.abs(delta) : 0) : (won ? 1 : lost ? -1 : 0);
    return {
      date: String(match.played_on || ""), opponent: String(opponent.name || "상대 미상"),
      opponentRace: String(opponent.race || "").toUpperCase(), opponentId: String(opponent.player_id || ""),
      opponentUrl: opponent.player_id ? apiPlayerUrl(opponent.player_id) : "", map: String(match.map_name || match.map_raw || ""),
      elo, result: won ? "승" : lost ? "패" : "무",
      eloText: won ? "+" + Math.abs(elo).toFixed(1) : lost ? "-" + Math.abs(elo).toFixed(1) : "0.0",
      format: String(match.format_raw || ""), memo: [match.event_name, match.round_label, match.memo].filter(Boolean).join(" · "),
      url: "https://eloboard.com/matches/" + encodeURIComponent(match.id || [match.played_on, opponent.player_id, match.map_name].join("-")), source: "eloboard-api"
    };
  }).filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date));
}

async function fetchAllApiMatches(playerId, opponentId = "") {
  const matches = [];
  const seen = new Set();
  const limit = 200;
  for (let offset = 0; ; offset += limit) {
    const page = await fetchEloApi("/matches", { player_id: playerId, ...(opponentId ? { opponent_id: opponentId } : {}), limit, offset });
    if (!Array.isArray(page)) throw new Error("ELOBoard 경기 목록 응답 형식이 올바르지 않습니다.");
    let added = 0;
    for (const match of page) {
      const key = String(match.id || JSON.stringify(match));
      if (seen.has(key)) continue;
      seen.add(key);
      matches.push(match);
      added += 1;
    }
    if (page.length < limit) return matches;
    if (!added) throw new Error("ELOBoard 이전 경기 페이지가 반복되어 전체 전적을 확인하지 못했습니다.");
  }
}

function tallyRivalMatches(rows) {
  const wins = rows.filter((row) => row.result === "승" || (!row.result && Number(row.elo) > 0)).length;
  const losses = rows.filter((row) => row.result === "패" || (!row.result && Number(row.elo) < 0)).length;
  const games = wins + losses;
  return { games, wins, losses, rate: games ? Math.round(wins / games * 1000) / 10 : 0 };
}

async function loadPublicPlayerRivalRecord(playerId, opponentQuery) {
  // 상대전적 한 건을 위해 선수의 한 달 경기 전체를 다시 수집하지 않습니다.
  const profile = sharedProfileEntry(playerId)?.profile
    || profileCache.get("public:" + playerId)?.profile
    || profileCache.get("api:" + playerId)?.profile;
  const queryKey = normalizeName(opponentQuery);
  const knownOpponent = (profile?.matches || []).find((row) =>
    row.opponentId && normalizeName(row.opponent) === queryKey
  );
  const candidates = knownOpponent ? [] : await searchPlayerCandidates(opponentQuery);
  const opponentId = String(knownOpponent?.opponentId || candidates.find((item) =>
    normalizeName(item.name) === queryKey
  )?.wrId || "");
  const empty = { playerName: profile?.name || "", opponentName: opponentQuery,
    opponentRace: "", overall: null, recent90: null, recentMatches: [] };
  if (!/^\d+$/.test(opponentId)) return empty;

  const official = await fetchPublicRivalById(playerId, opponentId);
  if (!official) return empty;
  const cutoff = koreaDateKey(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const allRows = Array.isArray(profile?.matches) ? profile.matches : [];
  const directRows = allRows.filter((row) => String(row.opponentId) === opponentId);
  const recentRows = directRows.filter((row) => row.date >= cutoff);
  const covers90Days = allRows.length >= Number(profile?.total?.games || Infinity);
  return {
    playerName: profile?.name || "", opponentName: opponentQuery, opponentRace: official.opponentRace,
    sourceOpponentName: official.opponentName,
    overall: official.overall,
    recent90: covers90Days ? tallyRivalMatches(recentRows) : official.recent90,
    recentMatches: recentRows.length ? recentRows.slice(0, 30) : official.recentMatches
  };
}
async function fetchPublicRivalByIdUncached(playerId, opponentId) {
  if (!/^\d+$/.test(String(playerId)) || !/^\d+$/.test(String(opponentId))) return null;
  const waitMs = Math.max(0, publicEloNextRequestAt - Date.now());
  publicEloNextRequestAt = Math.max(Date.now(), publicEloNextRequestAt) + PUBLIC_ELO_REQUEST_INTERVAL_MS;
  if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
  const url = apiPlayerUrl(playerId) + "?vs=" + encodeURIComponent(opponentId) + "&tab=rivals";
  let html;
  try {
    const response = await fetchWithRetry(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "ko-KR,ko;q=0.9", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" }
    }, 1);
    if (!response.ok) throw new Error("ELOBoard 공개 상대전적 페이지 response error: " + response.status);
    html = await response.text();
  } catch (error) {
    if (/ELOBoard 공개 상대전적 페이지 response error:/.test(String(error?.message || ""))) throw error;
    html = await new Promise((resolve, reject) => execFile("curl", ["--location", "--fail", "--silent",
      "--show-error", "--compressed", "--max-time", "10", "--url", url],
    { windowsHide: true, timeout: 12000, maxBuffer: 2 * 1024 * 1024, encoding: "utf8" },
    (curlError, stdout) => curlError ? reject(curlError) : resolve(stdout)));
  }
  if (!html.includes("__vsRight")) throw new Error("ELOBoard 공개 상대전적 페이지 형식이 올바르지 않습니다.");
  const selected = html.match(/class="[^"]*__vsp[^"]*__vsRight[^"]*"[^>]*>\s*<i class="race\s+([TZP])"[^>]*>[^<]*<\/i>\s*<b>([^<]+)<\/b>/);
  const scoreTag = html.match(/<b class="[^"]*__(?:heroScore|vsbig)[^"]*"[^>]*>([\s\S]*?)<\/b>/)?.[1] || "";
  const score = cleanText(scoreTag).match(/([\d,]+)\s*:\s*([\d,]+)/);
  const noMeetings = html.includes("맞붙은 기록이 없습니다.");
  if (!selected || (!score && !noMeetings)) throw new Error("ELOBoard 공개 상대전적 점수를 확인하지 못했습니다.");
  const wins = score ? Number(score[1].replace(/,/g, "")) : 0;
  const losses = score ? Number(score[2].replace(/,/g, "")) : 0;
  const cutoff = koreaDateKey(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const visibleRows = [...html.matchAll(/<div class="[^"]*__mrow[^\"]*">([\s\S]*?)<\/div>/g)]
    .map((match) => {
      const row = match[1];
      return { date: row.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] || "",
        result: cleanText(row.match(/class="[^"]*__res[^\"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1] || ""),
        map: cleanText(row.match(/class="[^"]*__map[^\"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1] || "") };
    }).filter((row) => row.date && ["승", "패"].includes(row.result));
  const oldest = visibleRows[visibleRows.length - 1]?.date || "";
  const completeRecent = visibleRows.length >= wins + losses || Boolean(oldest && oldest <= cutoff);
  return {
    opponentName: cleanText(selected[2]), opponentRace: selected[1],
    overall: apiRecord(wins, losses, wins + losses),
    recent90: completeRecent ? tallyRivalMatches(visibleRows.filter((row) => row.date >= cutoff)) : null,
    recentMatches: visibleRows.filter((row) => row.date >= cutoff)
  };
}
async function fetchPublicRivalById(playerId, opponentId) {
  const key = String(playerId) + ":" + String(opponentId);
  return reuseShortResult(publicRivalResults, publicRivalRequests, key, 60 * 1000,
    () => fetchPublicRivalByIdUncached(playerId, opponentId), 300);
}

async function loadPlayerRivalRecord(playerId, opponentQuery) {
  if (String(playerId) === IAKKANG_API_ID) {
    const profile = await loadStoredIakkangProfile();
    if (!profile) throw new Error("서버에 저장된 이아깽 전적을 찾지 못했습니다.");
    const key = normalizePlayerName(opponentQuery);
    const rows = (profile.matches || []).filter((row) => normalizePlayerName(row.opponent) === key);
    const cutoff = koreaDateKey(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const recentRows = rows.filter((row) => String(row.date || "") >= cutoff);
    return {
      playerName: profile.name,
      opponentName: rows[0]?.opponent || opponentQuery,
      opponentRace: rows[0]?.opponentRace || "",
      overall: tallyRivalMatches(rows),
      recent90: tallyRivalMatches(recentRows),
      recentMatches: recentRows.slice(0, 30).map((row) => ({ map: row.map || "-", result: row.result || (Number(row.elo) > 0 ? "승" : "패"), date: matchupDateText(row.date) }))
    };
  }
  const playerName = sharedProfileEntry(playerId)?.profile?.name || "";
  let rivals;
  try {
    rivals = await fetchEloApi("/players/" + encodeURIComponent(playerId) + "/stats/rivals", { q: opponentQuery });
  } catch (error) {
    return loadPublicPlayerRivalRecord(playerId, opponentQuery);
  }
  const queryKey = normalizeName(opponentQuery);
  const candidates = Array.isArray(rivals) ? rivals : [];
  const rival = candidates.find((item) => normalizeName(item.name) === queryKey)
    || candidates.find((item) => normalizeName(item.name).includes(queryKey));
  if (!rival?.player_id) {
    return loadPublicPlayerRivalRecord(playerId, opponentQuery);
  }

  // 전체와 최근 90일을 동일한 상대 ID의 경기 목록에서 계산합니다.
  let rawMatches;
  try {
    rawMatches = await fetchAllApiMatches(playerId, rival.player_id);
  } catch (error) {
    return loadPublicPlayerRivalRecord(playerId, opponentQuery);
  }
  const rows = mergeProfileRows(apiMatchRows(rawMatches, playerId))
    .filter((row) => String(row.opponentId) === String(rival.player_id));
  const official = await fetchPublicRivalById(playerId, rival.player_id).catch(() => null);
  const overall = official?.overall || apiRecord(rival.wins, rival.losses);
  const cutoff = koreaDateKey(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const recentRows = rows.filter((row) => row.date >= cutoff);
  return {
    playerName, opponentName: rival.name, opponentRace: rival.race || rows[0]?.opponentRace || "",
    overall, recent90: rows.length >= overall.games ? tallyRivalMatches(recentRows) : official?.recent90 || null,
    recentMatches: recentRows.length ? recentRows.slice(0, 30) : official?.recentMatches || []
  };
}

async function loadApiPlayer(playerId, playerName = "") {
  try {
    return await fetchEloApi("/players/" + encodeURIComponent(playerId));
  } catch (detailError) {
    // 일부 선수는 ELOBoard의 상세 API만 500을 반환하지만 검색 API에는
    // 동일한 프로필 정보가 정상 제공됩니다. 선수 번호를 다시 확인한 뒤 재사용합니다.
    const query = String(playerName || "").trim();
    if (!query) throw detailError;
    const candidates = await fetchEloApi("/players", { q: query });
    const matched = (Array.isArray(candidates) ? candidates : [])
      .find((item) => String(item.id) === String(playerId));
    if (!matched) throw detailError;
    return matched;
  }
}

async function loadApiProfile(playerId, force = false, playerName = "") {
  // 이아깽 전적은 로컬 최초 저장본과 서버 수기 등록만 사용합니다.
  // 캐시 확인이나 ELOBoard 네트워크 요청보다 먼저 처리합니다.
  if (String(playerId) === IAKKANG_API_ID) {
    const localProfile = await loadStoredIakkangProfile();
    if (!localProfile) throw new Error("서버에 저장된 이아깽 전적을 찾지 못했습니다.");
    return localProfile;
  }
  const cacheKey = "api:" + String(playerId);
  const cached = profileCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.cacheTime < CACHE_MS) return cached.profile;
  const [player, matches, rivals] = await Promise.all([
    loadApiPlayer(playerId, playerName),
    // 200경기씩 이전 페이지까지 가져와 모든 연도·월의 전적을 제공합니다.
    fetchAllApiMatches(playerId),
    fetchEloApi("/players/" + encodeURIComponent(playerId) + "/stats/rivals").catch(() => [])
  ]);
  if (!player?.id || !String(player.name || "").trim()) throw new Error("ELOBoard 선수 정보를 확인하지 못했습니다.");
  const total = apiRecord(player.wins, player.losses, player.games);
  const broadcastId = String(player.soop_id || "").trim();
  let profile = {
    wrId: String(player.id), name: String(player.display_name || player.name), race: apiRaceName(player.main_race),
    division: player.division === "men" ? "men" : "women", url: apiPlayerUrl(player.id), image: apiImageUrl(player.thumb_url) || soopProfileImageUrl(broadcastId),
    broadcastId, broadcastUrl: broadcastId ? "https://play.sooplive.co.kr/" + encodeURIComponent(broadcastId) : "",
    info: { elo: String(player.elo_raw || ""), source: "ELOBoard" }, total, women: player.division === "women" ? total : null, mixed: null,
    records: [], raceTotals: { women: {}, mixed: {}, combined: {} }, recent30: null,
    mostMatches: (Array.isArray(rivals) ? rivals : []).slice(0, 7).map((item) => ({ name: item.name, wins: Number(item.wins || 0), losses: Number(item.losses || 0), wrId: String(item.player_id || ""), url: item.player_id ? apiPlayerUrl(item.player_id) : "" })),
    rivals: Array.isArray(rivals) ? rivals : [],
    matches: mergeProfileRows(apiMatchRows(matches, player.id)),
    stageRecords: apiStageRecords(matches, player.id),
    collegeRecords: apiCollegeRecords(matches, player.id)
  };
  if (String(player.id) === IAKKANG_API_ID) {
    const savedRecords = await loadIakkangRecordState().catch((error) => {
      console.warn("Local Iakkang manual records unavailable; keeping ELOBoard results:", error.message);
      return null;
    });
    profile = mergeIakkangManualRecords(profile, savedRecords);
  }
  profile.recent30 = inferRecent30(profile.matches);
  profileCache.set(cacheKey, { cacheTime: Date.now(), profile });
  void rememberProfileSnapshot(profile);
  return profile;
}
function publicEloMatchKey(row) {
  return [row.date, normalizeName(row.opponent), String(row.map || "").trim(),
    row.result || (Number(row.elo) > 0 ? "승" : "패"), String(row.format || "").trim()].join("|");
}
function parsePublicRaceTotals(html) {
  const heading = String(html || "").match(/<h2[^>]*>\s*종족별 전적\s*<\/h2>/)?.[0] || "";
  const start = heading ? html.indexOf(heading) : -1;
  if (start < 0) return {};
  const end = html.indexOf("</section>", start);
  const visible = cleanText(html.slice(start, end > start ? end : start + 3500));
  const totals = {};
  for (const [race, label] of [["T", "테란"], ["Z", "저그"], ["P", "프로토스"]]) {
    const record = visible.match(new RegExp("vs\\s*" + label + "[\\s\\S]{0,90}?([\\d,]+)\\s*승\\s*([\\d,]+)\\s*패"));
    if (!record) continue;
    const wins = Number(record[1].replace(/,/g, ""));
    const losses = Number(record[2].replace(/,/g, ""));
    totals[race] = recordRate({ games: wins + losses, wins, losses });
  }
  return totals;
}
function parsePublicEloProfile(html, playerId, previous = null, expectedName = "", monthHtml = "", monthKey = "", monthSourceComplete = false) {
  const title = cleanText(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "");
  const name = title.split("·")[0].trim();
  if (!name || name === "EloBoard" ||
      (expectedName && normalizeName(name) !== normalizeName(expectedName))) {
    throw new Error("ELOBoard 공개 선수 페이지가 다른 선수를 반환했습니다.");
  }
  const description = cleanText(html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || "");
  const totals = description.match(/([\d,]+)전\s*([\d,]+)승\s*([\d,]+)패/);
  if (!totals) throw new Error("ELOBoard 공개 선수 페이지의 총전적을 확인하지 못했습니다.");
  const number = (value) => Number(value.replace(/,/g, ""));
  const total = apiRecord(number(totals[2]), number(totals[3]), number(totals[1]));
  if (total.games !== total.wins + total.losses) throw new Error("ELOBoard 공개 총전적이 일치하지 않습니다.");
  const division = html.includes("여성부") ? "women" : html.includes("남성부") ? "men" : previous?.division || "";
  // 이전 저장본의 부분 종족 기록은 공식 전체 기록으로 재사용하지 않습니다.
  const raceTotals = { women: {}, mixed: {}, combined: parsePublicRaceTotals(html) };
  const recentSection = monthHtml || html.match(/<h2>최근 경기<\/h2>[\s\S]*?<\/section>/)?.[0] || "";
  const publicRows = [];
  for (const match of recentSection.matchAll(/<div class="[^"]*mrow[^"]*">([\s\S]*?)<\/div>/g)) {
    const row = match[1];
    const opponentLink = row.match(/<a\s+href="\/players\/(\d+)"[^>]*>([\s\S]*?)<\/a>/);
    const date = row.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] || "";
    const result = cleanText(row.match(/class="[^"]*__res[^"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1] || "");
    if (!opponentLink || !date || !["승", "패"].includes(result) ||
        (monthHtml && !date.startsWith(monthKey))) continue;
    const deltaText = cleanText(row.match(/class="[^"]*__dlt[^"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1] || "");
    const delta = Number(deltaText);
    const eventName = cleanText(row.match(/<a[^>]*href="\/events\/\d+"[^>]*>([\s\S]*?)<\/a>/)?.[1] || "");
    publicRows.push({
      date, opponent: cleanText(opponentLink[2]), opponentId: opponentLink[1],
      opponentUrl: apiPlayerUrl(opponentLink[1]),
      opponentRace: row.match(/<i\s+class="race\s+([TZP])"/)?.[1] || "",
      map: cleanText(row.match(/class="[^"]*__map[^"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1] || ""),
      result, elo: Number.isFinite(delta) && delta !== 0 ? delta : (result === "승" ? 1 : -1),
      eloText: deltaText, format: cleanText(row.match(/class="[^"]*__sc[^"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1] || ""),
      memo: eventName, source: "eloboard-public"
    });
  }
  const duplicates = new Map();
  for (const row of publicRows) {
    const key = publicEloMatchKey(row);
    duplicates.set(key, (duplicates.get(key) || 0) + 1);
  }
  const sourceRowCount = monthHtml ? [...monthHtml.matchAll(/<div class="[^"]*mrow[^"]*">/g)].length : 0;
  const monthComplete = Boolean(monthHtml && monthSourceComplete && publicRows.length === sourceRowCount &&
    (publicRows.length || !(previous?.matches || []).some((row) => String(row.date || "").startsWith(monthKey))));
  const olderRows = (Array.isArray(previous?.matches) ? previous.matches : []).filter((row) => {
    if (monthComplete && String(row.date || "").startsWith(monthKey)) return false;
    const key = publicEloMatchKey(row);
    const count = duplicates.get(key) || 0;
    if (!count) return true;
    duplicates.set(key, count - 1);
    return false;
  });
  // 월별 원본에는 같은 날·상대·맵·점수인 별도 경기가 있을 수 있습니다.
  // 공식 월별 행끼리는 중복 제거하지 않고, 저장본의 같은 달만 교체합니다.
  const rows = monthComplete
    ? [...publicRows, ...mergeProfileRows(olderRows)].sort((a, b) => String(b.date).localeCompare(String(a.date)))
    : mergeProfileRows(publicRows, olderRows);
  const avatarTag = html.match(/<img[^>]*class="[^"]*avatar-img[^"]*"[^>]*>/i)?.[0] || "";
  const avatarSrc = avatarTag.match(/\bsrc="([^"]+)"/i)?.[1] || "";
  return {
    ...(previous || {}), wrId: String(playerId), name,
    race: description.match(/(?:^|—\s*)(테란|저그|프로토스)/)?.[1] || previous?.race || "",
    url: apiPlayerUrl(playerId),
    image: avatarSrc ? new URL(avatarSrc, "https://eloboard.com/").href : previous?.image || "",
    division, total, women: division === "women" ? total : null,
    raceTotals, matches: rows, periodPartial: rows.length < total.games,
    periodCompleteMonths: monthComplete ? [monthKey] : [],
    recent30: inferRecent30(rows),
    info: { ...(previous?.info || {}), source: "ELOBoard 공개 선수 페이지" },
    cached: false, stale: false
  };
}
async function fetchPublicEloProfileHtml(playerId, month = "", from = "", to = "", category = "", freshness = "", race = "") {
  if (!/^\d+$/.test(String(playerId))) throw new Error("올바른 ELOBoard 선수 번호가 필요합니다.");
  if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("올바른 조회 월이 필요합니다.");
  if ((from || to) && (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to))) {
    throw new Error("올바른 경기 날짜 범위가 필요합니다.");
  }
  if (race && !/^[TZP]$/.test(race)) throw new Error("올바른 상대 종족이 필요합니다.");
  const query = month ? "?tab=matches&month=" + month + "&by=month"
    : from ? "?tab=matches&from=" + from + "&to=" + to
      + (category ? "&category=" + category : "") + (race ? "&race=" + race : "") : "";
  const token = /^\d{1,16}$/.test(String(freshness)) ? String(freshness) : String(Math.floor(Date.now() / 60000));
  const url = apiPlayerUrl(playerId) + query + (query ? "&" : "?") + "_fresh=" + token;
  try {
    const headers = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept-Language": "ko-KR,ko;q=0.9", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
    };
    let response;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const waitMs = Math.max(0, publicEloNextRequestAt - Date.now());
      publicEloNextRequestAt = Math.max(Date.now(), publicEloNextRequestAt) + PUBLIC_ELO_REQUEST_INTERVAL_MS;
      if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
      response = await fetchWithRetry(url, { headers }, 1);
      if (response.status !== 429 || attempt === 1) break;
      await new Promise((resolve) => setTimeout(resolve, 2500));
    }
    if (!response.ok) throw new Error("ELOBoard 공개 선수 페이지 response error: " + response.status);
    return response.text();
  } catch (error) {
    // 명시적인 HTTP 거부는 다른 수단으로 재요청하지 않습니다. 연결 자체가 끊길 때만 재시도합니다.
    if (/ELOBoard 공개 선수 페이지 response error:/.test(String(error?.message || ""))) throw error;
    return new Promise((resolve, reject) => {
      execFile("curl", ["--location", "--fail", "--silent", "--show-error", "--compressed",
        "--max-time", "10", "--url", url],
      { windowsHide: true, timeout: 12000, maxBuffer: 2 * 1024 * 1024, encoding: "utf8" },
      (curlError, stdout) => curlError ? reject(curlError) : resolve(stdout));
    });
  }
}
async function fetchPublicEloMonthHtml(playerId, month, freshness = "") {
  const page = await fetchPublicEloProfileHtml(playerId, month, "", "", "", freshness);
  const rowCount = (html) => [...html.matchAll(/<div class="[^"]*mrow[^"]*">/g)].length;
  if (!/경기 기록<\/h2>/.test(page)) throw new Error("ELOBoard 월별 경기 화면을 확인하지 못했습니다.");
  if (rowCount(page) < 15) return { html: page, complete: true };

  const year = Number(month.slice(0, 4));
  const monthNumber = Number(month.slice(5, 7));
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const today = koreaDateKey();
  const endDay = today.startsWith(month) ? Math.min(lastDay, Number(today.slice(8, 10))) : lastDay;
  let requests = 1;
  const requestLimit = 80;
  const categories = ["pro_league", "team_event", "college_event", "college_cup", "college_war", "college_mini", "solo_event", "sponsored"];
  async function collect(first, last) {
    if (requests >= requestLimit) return { html: "", complete: false };
    requests += 1;
    const from = month + "-" + String(first).padStart(2, "0");
    const to = month + "-" + String(last).padStart(2, "0");
    const html = await fetchPublicEloProfileHtml(playerId, "", from, to, "", freshness);
    if (!/경기 기록<\/h2>/.test(html)) throw new Error("ELOBoard 날짜별 경기 화면을 확인하지 못했습니다.");
    if (rowCount(html) < 15) return { html, complete: true };
    if (first === last) {
      const parts = [];
      let total = 0;
      for (const category of categories) {
        if (requests >= requestLimit) return { html, complete: false };
        requests += 1;
        const categoryHtml = await fetchPublicEloProfileHtml(playerId, "", from, to, category, freshness);
        if (!/경기 기록<\/h2>/.test(categoryHtml)) return { html, complete: false };
        const count = rowCount(categoryHtml);
        if (count < 15) {
          total += count;
          parts.push(categoryHtml);
          continue;
        }
        // 같은 날 한 경기 종류가 15건을 넘으면 원본 화면의 상대 종족 필터로 나눕니다.
        // 각 분할도 15건 이상이면 완전 수집으로 표시하지 않습니다.
        for (const race of ["T", "Z", "P"]) {
          if (requests >= requestLimit) return { html, complete: false };
          requests += 1;
          const raceHtml = await fetchPublicEloProfileHtml(playerId, "", from, to, category, freshness, race);
          if (!/경기 기록<\/h2>/.test(raceHtml) || rowCount(raceHtml) >= 15) return { html, complete: false };
          total += rowCount(raceHtml);
          parts.push(raceHtml);
        }
      }
      return total >= 15 ? { html: parts.join(""), complete: true } : { html, complete: false };
    }
    const middle = Math.floor((first + last) / 2);
    const left = await collect(first, middle);
    const right = await collect(middle + 1, last);
    return { html: left.html + right.html, complete: left.complete && right.complete };
  }
  try { return await collect(1, endDay); }
  catch (error) {
    console.warn("ELOBoard dated records unavailable:", error.message);
    return { html: page, complete: false };
  }
}
async function loadPublicEloProfile(playerId, previous = null, expectedName = "", force = false, prefetchedHtml = "") {
  const cacheKey = "public:" + playerId;
  const cached = profileCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.cacheTime < PUBLIC_PROFILE_CACHE_MS) return cached.profile;
  if (profilePromises.has(cacheKey)) return profilePromises.get(cacheKey);
  const request = (async () => {
    const currentMonth = koreaDateKey().slice(0, 7);
    const freshness = force ? String(Date.now()) : String(Math.floor(Date.now() / 60000));
    const [html, monthRecords] = await Promise.all([
      prefetchedHtml || fetchPublicEloProfileHtml(playerId, "", "", "", "", freshness),
      fetchPublicEloMonthHtml(playerId, currentMonth, freshness).catch((error) => {
        console.warn("ELOBoard public monthly records unavailable:", error.message);
        return { html: "", complete: false };
      })
    ]);
    const profile = parsePublicEloProfile(html, playerId, previous, expectedName,
      monthRecords.html, currentMonth, monthRecords.complete);
    if (["T", "Z", "P"].some((race) => !profile.raceTotals.combined[race])) {
      try {
        const racesResponse = await fetchWithRetry(apiPlayerUrl(playerId) + "?tab=races", {
          headers: { "User-Agent": "Mozilla/5.0 elo-kitten", "Accept-Language": "ko-KR,ko;q=0.9" }
        }, 1);
        if (racesResponse.ok) {
          profile.raceTotals.combined = {
            ...profile.raceTotals.combined,
            ...parsePublicRaceTotals(await racesResponse.text())
          };
        }
      } catch (error) {
        console.warn("ELOBoard public race totals unavailable:", error.message);
      }
    }
    profileCache.set(cacheKey, { cacheTime: Date.now(), profile });
    void rememberProfileSnapshot(profile);
    return profile;
  })();
  profilePromises.set(cacheKey, request);
  try { return await request; }
  catch (error) {
    if (!cached) throw error;
    return { ...cached.profile, cached: true, stale: true,
      cachedAt: new Date(cached.cacheTime).toISOString() };
  }
  finally { profilePromises.delete(cacheKey); }
}
function sharedProfileEntry(playerId) {
  const id = String(playerId || "");
  const api = profileCache.get("api:" + id);
  const publicProfile = profileCache.get("public:" + id);
  if (!api) return publicProfile || null;
  if (!publicProfile) return api;
  return api.cacheTime >= publicProfile.cacheTime ? api : publicProfile;
}
function probePublicProfileIfDue(playerId) {
  const id = String(playerId || "");
  if (id === IAKKANG_API_ID) return;
  const entry = sharedProfileEntry(id);
  if (!entry?.profile?.total || publicProfileProbePromises.has(id) ||
      Date.now() - Math.max(entry.cacheTime, publicProfileProbeAt.get(id) || 0) < PUBLIC_PROFILE_PROBE_MS) return;
  publicProfileProbeAt.set(id, Date.now());
  const request = (async () => {
    const html = await fetchPublicEloProfileHtml(id, "", "", "", "", String(Date.now()));
    const latest = parsePublicEloProfile(html, id);
    const oldTotal = entry.profile.total;
    if (latest.total.games === Number(oldTotal.games) &&
        latest.total.wins === Number(oldTotal.wins) &&
        latest.total.losses === Number(oldTotal.losses)) return;
    await loadPublicEloProfile(id, entry.profile, latest.name, true, html);
  })().catch((error) => {
    console.warn("ELOBoard profile update check unavailable:", id, error.message);
  }).finally(() => publicProfileProbePromises.delete(id));
  publicProfileProbePromises.set(id, request);
}
function profileRevisionFor(profile) {
  const id = String(profile?.wrId || "");
  for (const key of ["api:" + id, "public:" + id]) {
    const entry = profileCache.get(key);
    if (entry?.profile === profile) return entry.cacheTime;
  }
  return 0;
}
function playersFromMatches(matches) {
  const map = new Map();
  for (const match of matches) {
    addPlayer(map, match.winner, match.winnerId, match.winnerUrl, "board");
    addPlayer(map, match.loser, match.loserId, match.loserUrl, "board");
  }
  return [...map.values()];
}
async function fetchBjListPage(page) {
  const url = page > 1 ? BJ_LIST_URL + "&page=" + page : BJ_LIST_URL;
  const response = await fetchWithRetry(url, { headers: { "User-Agent": "Mozilla/5.0 eloboard-women-search", "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" } });
  if (!response.ok) throw new Error("BJ list page " + page + " response error: " + response.status);
  return response.text();
}
function parseBjListPlayers(html) {
  const players = new Map();
  const links = html.match(/<a\b[^>]*href=["'][^"']*bo_table=bj_list[^"']*wr_id=\d+[^"']*["'][^>]*>[\s\S]*?<\/a>/gi) || [];
  for (const linkHtml of links) {
    const hrefMatch = linkHtml.match(/href=["']([^"']+)["']/i);
    const text = normalizeBjListPlayerText(cleanText(linkHtml));
    const href = hrefMatch ? hrefMatch[1].replace(/&amp;/g, "&") : "";
    const wrId = wrIdFromUrl(href);
    if (!wrId || !text || text.length > 30 || /\s/.test(text)) continue;
    addPlayer(players, text, wrId, absoluteUrl(href), "bj_list");
  }
  return [...players.values()];
}
function parseMenBjListPlayers(html) {
  const players = new Map();
  const links = html.match(/<a\b[^>]*href=["'][^"']*bo_table=bj_list[^"']*wr_id=\d+[^"']*["'][^>]*>[\s\S]*?<\/a>/gi) || [];
  for (const linkHtml of links) {
    const hrefMatch = linkHtml.match(/href=["']([^"']+)["']/i);
    const strongText = linkHtml.match(/<strong\b[^>]*>([\s\S]*?)<\/strong>/i)?.[1] || "";
    const rawText = cleanText(strongText || linkHtml).replace(/\s+[\d,.]+(?:\s*)$/, "");
    const name = normalizeBjListPlayerText(rawText).replace(/([TZP])$/i, "").trim();
    const href = hrefMatch ? hrefMatch[1].replace(/&amp;/g, "&") : "";
    const wrId = wrIdFromUrl(href);
    if (!wrId || !name || name.length > 40) continue;
    addPlayer(players, name, wrId, href, "men_bj_list");
  }
  return [...players.values()];
}
async function fetchMenBjListPage(page) {
  const url = page > 1 ? MEN_BJ_LIST_URL + "&page=" + page : MEN_BJ_LIST_URL;
  const response = await fetchWithRetry(url, { headers: { "User-Agent": "Mozilla/5.0 elo-kitten men-search", "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" } });
  if (!response.ok) throw new Error("men BJ list page " + page + " response error: " + response.status);
  return response.text();
}
async function loadMenPlayerIndex(force = false) {
  if (!force && menPlayerIndexCache && Date.now() - menPlayerIndexCache.cacheTime < CACHE_MS * 10) return menPlayerIndexCache.players;
  const firstHtml = await fetchMenBjListPage(1);
  const maxPages = Math.min(parsePageCount(firstHtml) || 1, 30);
  const remaining = Array.from({ length: Math.max(maxPages - 1, 0) }, (_, index) => index + 2);
  const htmlPages = [firstHtml, ...(await mapConcurrent(remaining, 6, fetchMenBjListPage))];
  const players = new Map();
  for (const html of htmlPages) for (const player of parseMenBjListPlayers(html)) addPlayer(players, player.name, player.wrId, player.url, player.source);
  const data = [...players.values()];
  if (!data.length) throw new Error("남자 선수 목록을 찾지 못했습니다.");
  menPlayerIndexCache = { cacheTime: Date.now(), players: data };
  return data;
}
async function searchMenPlayerCandidates(name, force = false) {
  return findPlayers(name, [], await loadMenPlayerIndex(force)).map((player) => ({ ...player, division: "men" }));
}

// 남성전적 메뉴와 같은 게시판 검색을 사용해 한 페이지에서만 선수를 찾습니다.
// 전체 남자 선수 목록(여러 페이지)을 매번 내려받지 않아 검색 지연을 줄입니다.
async function searchMenPlayerDirect(name) {
  const query = String(name || "").trim();
  if (!query) return [];
  const cacheKey = normalizeName(query);
  const cached = menDirectSearchCache.get(cacheKey);
  if (cached && Date.now() - cached.cacheTime < CACHE_MS * 10) return cached.players;
  const searchUrl = MEN_BJ_LIST_URL + "&sfl=wr_subject&stx=" + encodeURIComponent(query);
  const response = await fetchWithRetry(searchUrl, {
    headers: { "User-Agent": "Mozilla/5.0 elo-kitten men-search", "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" }
  }, 1);
  if (!response.ok) throw new Error("men player search response error: " + response.status);
  const html = await response.text();
  const players = new Map();
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']*bo_table=bj_list[^"']*wr_id=(\d+)[^"']*)["'][^>]*>[\s\S]*?<strong\b[^>]*>([\s\S]*?)<\/strong>[\s\S]*?<\/a>/gi)) {
    const href = match[1].replace(/&amp;/g, "&");
    const raw = cleanText(match[3]).replace(/\s+[\d,.]+\s*$/, "");
    const playerName = normalizeBjListPlayerText(raw).replace(/([TZP])$/i, "").trim();
    if (!playerName || !match[2]) continue;
    addPlayer(players, playerName, match[2], href, "men_bj_list");
  }
  const result = findPlayers(query, [], [...players.values()]).map((player) => ({ ...player, division: "men" }));
  if (result.length) menDirectSearchCache.set(cacheKey, { cacheTime: Date.now(), players: result });
  return result;
}

async function searchAllPlayerCandidates(name, force = false) {
  if (force) {
    playerCandidateResults.delete(normalizeName(name));
    return searchAllPlayerCandidatesUncached(name, force);
  }
  return reuseShortResult(
    playerCandidateResults, playerCandidateRequests, normalizeName(name), 60 * 1000,
    () => searchAllPlayerCandidatesUncached(name, false), 200
  );
}

async function searchAllPlayerCandidatesUncached(name, force = false) {
  let womenPlayers = [];
  try {
    womenPlayers = await searchPlayerCandidates(name);
  } catch (error) {
    if (!force) console.warn("Women player search failed; trying men search:", error.message);
  }
  if (womenPlayers.length) return womenPlayers;
  let direct = [];
  try {
    direct = await searchMenPlayerDirect(name);
  } catch (error) {
    const cached = menDirectSearchCache.get(normalizeName(name));
    if (cached?.players?.length) return cached.players;
    console.warn("Men player search unavailable:", error.message);
    return [];
  }
  if (direct.length) return direct;
  try {
    return await searchMenPlayerCandidates(name, force);
  } catch (error) {
    console.warn("Men player index unavailable:", error.message);
    return [];
  }
}

function publicPlayerInitial(name) {
  const first = String(name || "").trim()[0] || "";
  const syllable = first.charCodeAt(0) - 0xac00;
  if (syllable >= 0 && syllable < 11172) {
    const initial = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"[Math.floor(syllable / 588)];
    return { "ㄲ": "ㄱ", "ㄸ": "ㄷ", "ㅃ": "ㅂ", "ㅆ": "ㅅ", "ㅉ": "ㅈ" }[initial] || initial;
  }
  if (/^[a-z0-9]$/i.test(first)) return "A-Z";
  return first || "기타";
}

function parsePublicPlayerDirectory(html) {
  const players = [];
  const cards = String(html || "").matchAll(/<a\b[^>]*href=["']\/players\/(\d+)["'][^>]*>([\s\S]*?)<\/a>/gi);
  for (const card of cards) {
    const nameTag = card[2].match(/<b\b[^>]*class=["'][^"']*__nm["'][^>]*>([\s\S]*?)<\/b>/i);
    const name = cleanText(nameTag?.[1] || "");
    if (name) players.push({ name, wrId: card[1], url: apiPlayerUrl(card[1]),
      source: "eloboard-public" });
  }
  return players;
}

async function loadPublicPlayerDirectory(initial) {
  const cached = publicPlayerDirectoryCache.get(initial);
  if (cached && Date.now() - cached.cacheTime < PUBLIC_PLAYER_DIRECTORY_CACHE_MS) return cached.players;
  if (publicPlayerDirectoryRequests.has(initial)) return publicPlayerDirectoryRequests.get(initial);
  const request = (async () => {
    const players = new Map();
    let maxPages = 1;
    for (let page = 1; page <= maxPages; page += 1) {
      const url = "https://eloboard.com/players?initial=" + encodeURIComponent(initial)
        + (page > 1 ? "&page=" + page : "");
      const response = await fetchWithRetry(url, {
        headers: { "User-Agent": "Mozilla/5.0 elo-kitten", "Accept-Language": "ko-KR,ko;q=0.9" }
      }, 1);
      if (!response.ok) throw new Error("ELOBoard public player directory response error: " + response.status);
      const html = await response.text();
      for (const player of parsePublicPlayerDirectory(html)) players.set(player.wrId, player);
      if (page === 1) {
        const pages = [...html.matchAll(/href=["']\/players\?initial=[^"']*?page=(\d+)/gi)]
          .map((match) => Number(match[1]));
        maxPages = Math.min(6, Math.max(1, ...pages));
      }
    }
    const result = [...players.values()];
    publicPlayerDirectoryCache.set(initial, { cacheTime: Date.now(), players: result });
    return result;
  })();
  publicPlayerDirectoryRequests.set(initial, request);
  try { return await request; }
  finally { publicPlayerDirectoryRequests.delete(initial); }
}

async function searchPlayerCandidates(name) {
  // 새 ELOBoard는 선수 검색 API가 여성·남성을 함께 반환합니다.
  let apiError = null;
  try {
    const players = await fetchEloApi("/players", { q: name });
    const converted = (Array.isArray(players) ? players : []).map((player) => ({
      name: String(player.display_name || player.name || ""), wrId: String(player.id || ""),
      url: apiPlayerUrl(player.id), source: "eloboard-api", division: player.division === "men" ? "men" : "women"
    })).filter((player) => player.name && player.wrId);
    const matches = findPlayers(name, [], converted);
    if (matches.length) return matches;
  } catch (error) {
    apiError = error;
  }
  // 이름 검색이 빈 배열을 돌려주는 경우에도 저장된 선수 번호로 조회할 수 있어야 합니다.
  const saved = await cachedProfileForName(name);
  if (saved?.wrId && normalizeName(saved.name) === normalizeName(name)) {
    return [{ name: saved.name, wrId: String(saved.wrId), url: apiPlayerUrl(saved.wrId),
      source: "eloboard-public", division: saved.division === "men" ? "men" : "women" }];
  }
  const key = normalizeName(name);
  const rosterCandidates = (tierRosterCache?.players || []).flatMap((player) => {
    const id = String(player.profileUrl || "").match(/eloboard\.com\/players\/(\d+)/)?.[1];
    return id && normalizeName(player.name).includes(key)
      ? [{ name: player.name, wrId: id, url: apiPlayerUrl(id), source: "eloboard-public",
          division: player.division === "men" ? "men" : "women" }]
      : [];
  });
  if (rosterCandidates.length) return findPlayers(name, [], rosterCandidates);
  // 운영 티어표가 옛 대학 주소를 유지해도, 별도 보관한 새 선수 번호로 조회합니다.
  const indexedCandidates = savedEloPlayerIds.flatMap(([playerName, id, division]) =>
    id && normalizeName(playerName).includes(key)
      ? [{ name: playerName, wrId: String(id), url: apiPlayerUrl(id), source: "eloboard-public",
          division: division === "men" ? "men" : "women" }]
      : []);
  if (indexedCandidates.length) return findPlayers(name, [], indexedCandidates);
  // 전적이 적거나 새로 등록된 선수는 저장된 명단에 없을 수 있어 공개 선수 목록을 확인합니다.
  try {
    const publicCandidates = findPlayers(name, [], await loadPublicPlayerDirectory(publicPlayerInitial(name)));
    if (publicCandidates.length) return publicCandidates;
  } catch (error) {
    console.warn("ELOBoard public player directory unavailable:", error.message);
  }
  if (apiError) console.warn("ELOBoard API player search unavailable; trying legacy search:", apiError.message);
  const searchUrl = BJ_LIST_URL + "&sfl=wr_subject&stx=" + encodeURIComponent(name);
  const response = await fetchWithRetry(searchUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 eloboard-women-search",
      "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8"
    }
  });
  if (!response.ok) throw new Error("player search response error: " + response.status);
  const players = parseBjListPlayers(await response.text());
  return findPlayers(name, [], players);
}
async function loadPlayerIndex(force = false) {
  if (!force && playerIndexCache && Date.now() - playerIndexCache.cacheTime < CACHE_MS * 10) return playerIndexCache.players;
  if (playerIndexPromise) return playerIndexPromise;
  playerIndexPromise = (async () => {
    try {
      const firstHtml = await fetchBjListPage(1);
      const maxPages = Math.min(parsePageCount(firstHtml) || 1, 30);
      const remainingPages = Array.from({ length: Math.max(maxPages - 1, 0) }, (_, index) => index + 2);
      const htmlPages = [firstHtml, ...(await mapConcurrent(remainingPages, 6, fetchBjListPage))];
      const players = new Map();
      for (const html of htmlPages) {
        for (const player of parseBjListPlayers(html)) addPlayer(players, player.name, player.wrId, player.url, player.source);
      }
      const data = [...players.values()];
      if (!data.length) throw new Error("BJ list returned no players");
      playerIndexCache = { cacheTime: Date.now(), players: data };
      return data;
    } catch (error) {
      if (playerIndexCache?.players?.length) return playerIndexCache.players;
      throw error;
    }
  })();
  try {
    return await playerIndexPromise;
  } finally {
    playerIndexPromise = null;
  }
}
function findPlayers(query, matches, indexedPlayers) {
  const key = normalizeName(query);
  if (!key) return [];
  const candidates = new Map();
  for (const player of [...playersFromMatches(matches), ...(indexedPlayers || [])]) {
    if (normalizeName(player.name).includes(key)) candidates.set(player.wrId, player);
  }
  return [...candidates.values()].sort((a, b) => {
    const aName = normalizeName(a.name);
    const bName = normalizeName(b.name);
    return Number(bName === key) - Number(aName === key)
      || aName.length - bName.length
      || aName.localeCompare(bName, "ko");
  });
}
function textLines(html) {
  return decodeEntities(html)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(tr|td|div|p|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}
function parseRecordLine(line) {
  const match = line.match(/^(.+?)\s*:\s*([\d,]+)전\s*([\d,]+)승\s*([\d,]+)패\s*\(([\d.]+)%\)/);
  if (!match) return null;
  return { label: match[1], games: Number(match[2].replace(/,/g, "")), wins: Number(match[3].replace(/,/g, "")), losses: Number(match[4].replace(/,/g, "")), rate: Number(match[5]) };
}
function parseRecordFromText(text, label) {
  const pattern = new RegExp(label + "\\s*:?\\s*([\\d,]+)\\s*\\uc804\\s*([\\d,]+)\\s*\\uc2b9\\s*([\\d,]+)\\s*\\ud328(?:[\\s\\S]{0,20}?\\(([\\d.]+)%\\))?");
  const match = text.match(pattern);
  if (!match) return null;
  const wins = Number(match[2].replace(/,/g, ""));
  const games = Number(match[1].replace(/,/g, ""));
  const losses = Number(match[3].replace(/,/g, ""));
  return { label, games, wins, losses, rate: match[4] ? Number(match[4]) : Math.round((wins / Math.max(games, 1)) * 1000) / 10 };
}
function parseRaceTotals(plainText) {
  const raceKeys = { Terran: "T", Zerg: "Z", Protoss: "P" };
  const groups = { women: {}, mixed: {}, combined: {} };
  const womenStart = plainText.search(/여성\s*:/);
  const mixedStart = plainText.search(/혼성\s*:/);
  const sections = {
    women: womenStart >= 0 ? plainText.slice(womenStart, mixedStart > womenStart ? mixedStart : womenStart + 1500) : "",
    mixed: mixedStart >= 0 ? plainText.slice(mixedStart, mixedStart + 1500) : ""
  };

  for (const [group, section] of Object.entries(sections)) {
    for (const [label, race] of Object.entries(raceKeys)) {
      const record = parseRecordFromText(section, label);
      if (!record) continue;
      groups[group][race] = {
        games: record.games,
        wins: record.wins,
        losses: record.losses,
        rate: record.rate
      };
    }
  }

  for (const race of Object.values(raceKeys)) {
    const women = groups.women[race] || { games: 0, wins: 0, losses: 0 };
    const mixed = groups.mixed[race] || { games: 0, wins: 0, losses: 0 };
    const games = women.games + mixed.games;
    const wins = women.wins + mixed.wins;
    const losses = women.losses + mixed.losses;
    groups.combined[race] = {
      games,
      wins,
      losses,
      rate: games ? Math.round((wins / games) * 1000) / 10 : 0
    };
  }
  return groups;
}
function parseMenSummary(html) {
  const result = { total: null, raceTotals: { women: {}, mixed: {}, combined: {} } };
  for (const match of html.matchAll(/<th\b[^>]*>\s*(총전적|Terran|Zerg|Protoss)\s*<\/th>\s*<td\b[^>]*>\s*([\d,]+)전\s*([\d,]+)승\s*([\d,]+)패\s*\(([\d.]+)%\)/gi)) {
    const label = match[1].toLowerCase();
    const record = { games: Number(match[2].replace(/,/g, "")), wins: Number(match[3].replace(/,/g, "")), losses: Number(match[4].replace(/,/g, "")), rate: Number(match[5]) };
    if (label === "총전적".toLowerCase()) result.total = { label: "총전적", ...record };
    else result.raceTotals.combined[{ terran: "T", zerg: "Z", protoss: "P" }[label]] = record;
  }
  return result;
}
function parseProfileRows(html, baseUrl = BOARD_URL) {
  const rows = [];
  const rowMatches = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
  for (const rowHtml of rowMatches) {
    const cells = [...rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((match) => match[1]);
    if (cells.length < 6) continue;
    const dateLink = cells[0].match(/href=["']([^"']+)["'][\s\S]*?>([\s\S]*?)<\/a>/i);
    const date = cleanText(dateLink ? dateLink[2] : cells[0]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const opponentLink = cells[1].match(/href=["']([^"']+)["'][\s\S]*?>([\s\S]*?)<\/a>/i);
    const opponent = cleanText(opponentLink ? opponentLink[2] : cells[1]);
    const opponentCellText = cleanText(cells[1]);
    const opponentRace = opponentCellText.match(/\(([TPZ])\)\s*$/i)?.[1]?.toUpperCase()
      || opponentCellText.match(/\b([TPZ])\s*$/i)?.[1]?.toUpperCase()
      || "";
    rows.push({
      date,
      opponent,
      opponentRace,
      opponentId: opponentLink ? wrIdFromUrl(opponentLink[1]) : "",
      opponentUrl: opponentLink ? new URL(opponentLink[1].replace(/&amp;/g, "&"), baseUrl).href : "",
      map: cleanText(cells[2]),
      elo: Number(cleanText(cells[3]).replace(/[,]/g, "")),
      eloText: cleanText(cells[3]),
      format: cleanText(cells[4]),
      memo: cleanText(cells[5]),
      url: dateLink ? new URL(dateLink[1].replace(/&amp;/g, "&"), baseUrl).href : ""
    });
  }
  return rows;
}
function mergeProfileRows(...rowGroups) {
  const seen = new Set();
  return rowGroups.flat().filter((row) => {
    const key = row.url || [row.date, row.opponent, row.map, row.elo, row.format, row.memo].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => {
    const dateOrder = String(b.date || "").localeCompare(String(a.date || ""));
    if (dateOrder) return dateOrder;
    // 구글시트 행은 같은 날짜의 기존 최초 저장본보다 항상 최신으로 표시합니다.
    return Number(b.source === "sheet") - Number(a.source === "sheet");
  });
}

// 이아깽은 ELOBoard 차단 기간에도 수술대의 최초 저장본과 관리 시트의 새 행만 사용합니다.
// 저장은 한 줄(JSON)이라 경기 수가 늘어도 DB 연결/조회 횟수는 매우 작습니다.
function recordRate(record) {
  const games = Number(record?.games || 0);
  const wins = Number(record?.wins || 0);
  const losses = Number(record?.losses || 0);
  return { games, wins, losses, rate: games ? Math.round((wins / games) * 1000) / 10 : 0 };
}

function cloneRecord(record) {
  return { games: Number(record?.games || 0), wins: Number(record?.wins || 0), losses: Number(record?.losses || 0) };
}

function addRecord(record, elo) {
  record.games += 1;
  if (Number(elo) > 0) record.wins += 1;
  else if (Number(elo) < 0) record.losses += 1;
}

function iakkangMatchKey(row) {
  return [
    String(row?.date || "").slice(0, 10),
    normalizeName(row?.opponent),
    String(row?.opponentRace || "").toUpperCase(),
    String(row?.map || "").trim().toLowerCase(),
    Number(row?.elo) > 0 ? "W" : "L",
    String(row?.format || "").trim().toLowerCase(),
    String(row?.memo || "").trim().toLowerCase(),
    String(row?.eloText || "").trim()
  ].join("|");
}

function iakkangManualDuplicateKey(row) {
  const result = row?.result === "승" || row?.result === "패"
    ? row.result
    : Number(row?.elo) > 0 ? "승" : Number(row?.elo) < 0 ? "패" : "";
  const rawEvent = String(row?.eventType || "").trim();
  const eventType = ["스폰", "대학대전", "팀리그", "프로리그", "개인리그", "미니대전", "CK", "대회"]
    .find((category) => rawEvent.includes(category)) || rawEvent.toLowerCase();
  return [
    String(row?.date || "").slice(0, 10), normalizeName(row?.opponent),
    String(row?.map || "").trim().toLowerCase(), result,
    String(row?.format || "").trim().toLowerCase(), eventType,
    String(row?.eventDetail || "").trim().toLowerCase(),
    String(row?.teamMatch || "").trim().toLowerCase(),
    String(row?.memo || "").trim().replace(/\s+/g, " ").toLowerCase(),
    String(row?.format || "").trim() === "단판" ? "1" : String(row?.setNumber || "")
  ].join("|");
}

function iakkangRowsWithSharedSessionMemo(rows) {
  const input = Array.isArray(rows) ? rows : [];
  const sharedMemo = input.map((row) => String(row?.memo || "").trim()).find(Boolean) || "";
  if (!sharedMemo) return input;
  return input.map((row) => ({ ...row, memo: sharedMemo }));
}

function inferIakkangEventMetadata(row) {
  const memo = String(row?.memo || "").trim();
  if (!memo) return row;
  const categories = ["대학대전", "대학리그", "미니대전", "프로리그", "팀리그", "개인리그", "스폰", "CK", "대회"];
  const segments = memo.split(/[·|]/).map((part) => part.trim()).filter(Boolean);
  const eventType = row.eventType || categories.find((category) =>
    segments.some((part) => part.toLowerCase().includes(category.toLowerCase()))
  ) || "";
  let teamMatch = row.teamMatch || "";
  if (!teamMatch) {
    const matchup = segments.find((part) => /\bvs\b/i.test(part));
    if (matchup) teamMatch = matchup.replace(/\s*[-–—]?\s*\d{4}-\d{2}-\d{2}.*$/, "").trim();
  }
  if (eventType === row.eventType && teamMatch === row.teamMatch) return row;
  return { ...row, ...(eventType ? { eventType } : {}), ...(teamMatch ? { teamMatch } : {}) };
}

function mergeIakkangManualRecords(profile, state) {
  const manualRows = (state?.matches || []).filter((row) => row.source === "manual");
  if (!manualRows.length) return profile;
  const matchKey = (row) => [
    String(row?.date || "").slice(0, 10), normalizeName(row?.opponent),
    String(row?.map || "").trim().toLowerCase(),
    row?.result === "승" || Number(row?.elo) > 0 ? "승" : row?.result === "패" || Number(row?.elo) < 0 ? "패" : ""
  ].join("|");
  const apiOccurrences = new Map();
  for (const row of profile.matches || []) {
    const key = matchKey(row);
    apiOccurrences.set(key, (apiOccurrences.get(key) || 0) + 1);
  }
  const missing = [];
  for (const row of manualRows) {
    const key = matchKey(row);
    const count = apiOccurrences.get(key) || 0;
    if (count > 0) {
      apiOccurrences.set(key, count - 1);
      continue;
    }
    missing.push(row);
  }
  if (!missing.length) return profile;
  const total = cloneRecord(profile.total);
  const women = profile.women ? cloneRecord(profile.women) : null;
  const combinedRaces = { ...(profile.raceTotals?.combined || {}) };
  const womenRaces = { ...(profile.raceTotals?.women || {}) };
  for (const row of missing) {
    const result = row.result === "승" || Number(row.elo) > 0 ? 1 : row.result === "패" || Number(row.elo) < 0 ? -1 : 0;
    if (!result) continue;
    addRecord(total, result);
    if (women) addRecord(women, result);
    const race = String(row.opponentRace || "").toUpperCase();
    if (["T", "Z", "P"].includes(race)) {
      const combined = cloneRecord(combinedRaces[race]);
      addRecord(combined, result);
      combinedRaces[race] = recordRate(combined);
      if (women) {
        const raceRecord = cloneRecord(womenRaces[race]);
        addRecord(raceRecord, result);
        womenRaces[race] = recordRate(raceRecord);
      }
    }
  }
  return {
    ...profile,
    total: recordRate(total),
    women: women ? recordRate(women) : profile.women,
    raceTotals: {
      ...(profile.raceTotals || {}),
      combined: combinedRaces,
      ...(women ? { women: womenRaces } : {})
    },
    matches: mergeProfileRows(profile.matches || [], missing),
    info: { ...(profile.info || {}), source: "ELOBoard + 수기 등록 전적" }
  };
}

function parseSsuIakkangRows(html) {
  const rows = [];
  for (const rowHtml of String(html || "").match(/<tr\b[\s\S]*?<\/tr>/gi) || []) {
    const cells = [...rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((item) => cleanText(item[1]));
    if (cells.length < 6 || !/^\d{4}-\d{2}-\d{2}$/.test(cells[0])) continue;
    const opponentMatch = cells[1].match(/^(.*?)(?:\s*\(([TPZ])\))?$/i);
    const result = cells[3] === "승" ? 1 : cells[3] === "패" ? -1 : 0;
    if (!opponentMatch?.[1] || !result) continue;
    rows.push({
      date: cells[0],
      opponent: opponentMatch[1].trim(),
      opponentRace: String(opponentMatch[2] || "").toUpperCase(),
      opponentId: "",
      opponentUrl: "",
      map: cells[2],
      elo: result,
      eloText: cells[3],
      format: cells[4],
      memo: cells[5],
      url: "ssustar:" + cells.join("|"),
      source: "ssustar"
    });
  }
  return mergeProfileRows(rows);
}

function parseCsvRows(text) {
  const output = [];
  let row = [], value = "", quoted = false;
  for (let index = 0; index < String(text || "").length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && quoted && next === '"') { value += '"'; index += 1; continue; }
    if (char === '"') { quoted = !quoted; continue; }
    if (char === "," && !quoted) { row.push(value); value = ""; continue; }
    if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(value); value = "";
      if (row.some((cell) => String(cell).trim())) output.push(row);
      row = [];
      continue;
    }
    value += char;
  }
  row.push(value);
  if (row.some((cell) => String(cell).trim())) output.push(row);
  const headers = (output.shift() || []).map((item) => String(item).trim());
  return output.map((cells) => Object.fromEntries(headers.map((header, index) => [header, String(cells[index] || "").trim()])));
}

function csvPlayer(value) {
  const raw = String(value || "").replace(/\s+/g, " ").trim();
  const race = raw.match(/(?:\s|\()([TPZ])\)?$/i)?.[1]?.toUpperCase() || "";
  return { name: raw.replace(/\s*\(?[TPZ]\)?\s*$/i, "").trim(), race };
}

function parseIakkangSheetRows(csv) {
  const rows = [];
  for (const item of parseCsvRows(csv)) {
    const date = String(item["날짜"] || "").match(/^\d{4}-\d{2}-\d{2}/)?.[0] || "";
    // 현재 시트 형식: 날짜, 상대, 맵, ELO, 경기방식, 메모
    // ELO의 부호가 이아깽의 승패를 그대로 나타냅니다.
    const directOpponent = csvPlayer(item["상대"]);
    const directEloText = String(item["ELO"] || "").replace(/[^0-9.+-]/g, "");
    const directElo = Number(directEloText);
    if (date && directOpponent.name && Number.isFinite(directElo)) {
      rows.push({
        date,
        opponent: directOpponent.name,
        opponentRace: directOpponent.race,
        opponentId: "",
        opponentUrl: "",
        map: String(item["맵"] || "").trim(),
        elo: directElo,
        eloText: (directElo >= 0 ? "+" : "-") + Math.abs(directElo).toFixed(1),
        format: String(item["경기방식"] || "").trim(),
        memo: String(item["메모"] || "").trim(),
        url: "sheet:" + [date, directOpponent.name, item["맵"], item["경기방식"], item["메모"], directEloText].join("|"),
        source: "sheet"
      });
      continue;
    }
    // 이전 시트 형식(승자·패자)도 계속 지원합니다.
    const winner = csvPlayer(item["승자"]);
    const loser = csvPlayer(item["패자"]);
    const iakkangWon = normalizeName(winner.name) === normalizeName("이아깽");
    const iakkangLost = normalizeName(loser.name) === normalizeName("이아깽");
    if (!date || (!iakkangWon && !iakkangLost)) continue;
    const opponent = iakkangWon ? loser : winner;
    const eloValue = Math.abs(Number(String(item["ELO"] || "").replace(/[^0-9.]/g, ""))) || 1;
    const elo = iakkangWon ? eloValue : -eloValue;
    rows.push({
      date,
      opponent: opponent.name,
      opponentRace: opponent.race,
      opponentId: "",
      opponentUrl: "",
      map: String(item["맵"] || "").trim(),
      elo,
      eloText: (elo > 0 ? "+" : "-") + eloValue.toFixed(1),
      format: String(item["경기방식"] || "").trim(),
      memo: String(item["메모"] || "").trim(),
      url: "sheet:" + [date, winner.name, loser.name, item["맵"], item["경기방식"], item["메모"], item["ELO"]].join("|"),
      source: "sheet"
    });
  }
  return rows;
}

async function ensureIakkangRecordStore() {
  if (!tierAdmin.pool) throw new Error("전적 저장소가 연결되지 않았습니다.");
  if (!iakkangRecordStorePromise && !iakkangRecordStoreReady) {
    iakkangRecordStorePromise = tierAdmin.pool.query(`
      CREATE TABLE IF NOT EXISTS imported_player_records (
        player_key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).then(() => { iakkangRecordStoreReady = true; }).finally(() => { iakkangRecordStorePromise = null; });
  }
  await iakkangRecordStorePromise;
}

async function loadIakkangRecordState() {
  if (iakkangRecordMemory) return iakkangRecordMemory;
  if (!tierAdmin.pool) return null;
  await ensureIakkangRecordStore();
  const result = await tierAdmin.pool.query("SELECT payload FROM imported_player_records WHERE player_key=$1", ["iakkang"]);
  const payload = result.rows[0]?.payload;
  if (!payload || !Array.isArray(payload.matches)) return null;
  iakkangRecordMemory = payload;
  return payload;
}

async function saveIakkangRecordState(state, database = tierAdmin.pool) {
  await ensureIakkangRecordStore();
  if (!database) throw new Error("전적 저장소가 연결되지 않았습니다.");
  const payload = { ...state, matches: mergeProfileRows(state.matches || []), updatedAt: new Date().toISOString() };
  await database.query(`
    INSERT INTO imported_player_records (player_key, payload, updated_at) VALUES ($1, $2::jsonb, NOW())
    ON CONFLICT (player_key) DO UPDATE SET payload=EXCLUDED.payload, updated_at=NOW()
  `, ["iakkang", JSON.stringify(payload)]);
  iakkangRecordMemory = payload;
  profileCache.delete(IAKKANG_WR_ID);
  profileCache.delete(IAKKANG_API_ID);
  profileCache.delete("api:" + IAKKANG_API_ID);
  return payload;
}

function iakkangProfileFromState(state) {
  if (!state?.matches?.length) return null;
  const total = { games: 0, wins: 0, losses: 0 };
  const raceTotals = { combined: {}, unclassified: { games: 0, wins: 0, losses: 0 } };
  for (const race of ["T", "Z", "P"]) raceTotals.combined[race] = { games: 0, wins: 0, losses: 0 };
  // 기존 여성/혼성 기준 숫자는 보관 경기행과 범위가 달라 사용하지 않습니다.
  // 전체·종족별 통계는 중복 제거된 동일 경기행에서 함께 계산합니다.
  const knownOpponentRaces = new Map([["효짱", "P"], ["귀요민정", "Z"]]);
  const matches = mergeProfileRows(state.matches).map((row) => {
    const race = String(row.opponentRace || "").toUpperCase();
    const inferredRace = knownOpponentRaces.get(normalizeName(row.opponent));
    return inferIakkangEventMetadata({
      ...row,
      opponentRace: ["T", "Z", "P"].includes(race) ? race : (inferredRace || race)
    });
  });
  for (const row of matches) {
    const result = row.result === "승" ? 1 : row.result === "패" ? -1 : Number(row.elo) || 0;
    if (!result) continue;
    addRecord(total, result);
    const race = ["T", "Z", "P"].includes(String(row.opponentRace || "").toUpperCase()) ? String(row.opponentRace).toUpperCase() : "";
    addRecord(race ? raceTotals.combined[race] : raceTotals.unclassified, result);
  }
  return {
    wrId: IAKKANG_API_ID,
    name: "이아깽",
    race: "테란",
    url: apiPlayerUrl(IAKKANG_API_ID),
    image: "https://profile.img.sooplive.co.kr/LOGO/2a/2ahgo1203/2ahgo1203.jpg",
    broadcastId: "2ahgo1203",
    broadcastUrl: "https://play.sooplive.co.kr/2ahgo1203",
    info: { source: "서버 저장 전적 + 전적등록 수기 추가" },
    total: recordRate(total),
    raceTotals: {
      combined: Object.fromEntries(Object.entries(raceTotals.combined).map(([race, record]) => [race, recordRate(record)])),
      unclassified: recordRate(raceTotals.unclassified)
    },
    recent30: inferRecent30(matches),
    mostMatches: [],
    matches,
    importedRecordStatus: {
      ssuImportedAt: state.ssuImportedAt || "",
      sheetImportedAt: state.sheetImportedAt || "",
      sourceGames: state.matches.filter((item) => item.source === "ssustar").length,
      sheetGames: state.matches.filter((item) => item.source === "sheet").length,
      manualGames: state.matches.filter((item) => item.source === "manual").length
    },
    updatedAt: state.updatedAt || "",
    localOnly: true
  };
}

let calculatedIakkangState;
let calculatedIakkangProfile;
async function loadStoredIakkangProfile() {
  const state = await loadIakkangRecordState();
  if (!state?.matches?.length) return null;
  if (state === calculatedIakkangState) return calculatedIakkangProfile;
  const profile = iakkangProfileFromState(state);
  if (profile) {
    calculatedIakkangState = state;
    calculatedIakkangProfile = profile;
    const cacheTime = Date.parse(state.updatedAt || "") || Date.now();
    profileCache.set("api:" + IAKKANG_API_ID, { cacheTime, profile });
  }
  return profile;
}
function isIakkangLocalRecordRequest(query, requestedWrId) {
  return String(requestedWrId || "") === IAKKANG_API_ID ||
    (Boolean(String(query || "").trim()) && normalizeName(query) === normalizeName(AUTO_PLAYER_NAME));
}
async function loadIakkangFallbackProfile() {
  // 전적검색은 ELOBoard의 마지막 정상 수집본만 사용합니다.
  // 스폰일지 수동 기록이나 옛 수술대 자료를 섞어 총전적을 만들지 않습니다.
  const snapshot = await cachedProfileForName(AUTO_PLAYER_NAME);
  if (String(snapshot?.wrId || "") !== IAKKANG_API_ID ||
      autoDiaryPlayerKey(snapshot?.name) !== autoDiaryPlayerKey(AUTO_PLAYER_NAME) ||
      !Array.isArray(snapshot.matches) || !snapshot.matches.length || !snapshot.total) {
    return null;
  }
  return snapshot;
}
async function fetchWomenRecordRows(playerName, profileUrl) {
  const name = String(playerName || "").trim();
  if (!name) return [];
  try {
    const response = await fetchWithRetry(
      WOMEN_RECORD_AJAX_URL,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          "Referer": profileUrl,
          "User-Agent": "Mozilla/5.0 eloboard-women-search",
          "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8"
        },
        body: new URLSearchParams({ bj_name: name, target_year: "" })
      },
      2
    );
    if (!response.ok) return [];
    const html = await response.text();
    return parseProfileRows(html);
  } catch (error) {
    console.warn("Women record AJAX unavailable; keeping profile rows:", error.message);
    return [];
  }
}
function inferRecent30(rows) {
  if (!rows.length) return null;
  const latest = rows.map((row) => new Date(row.date + "T00:00:00")).filter((date) => !Number.isNaN(date.getTime())).sort((a, b) => b - a)[0];
  if (!latest) return null;
  const from = new Date(latest);
  from.setDate(from.getDate() - 29);
  let wins = 0;
  let losses = 0;
  for (const row of rows) {
    const date = new Date(row.date + "T00:00:00");
    if (Number.isNaN(date.getTime()) || date < from || date > latest) continue;
    if (row.elo > 0) wins += 1;
    if (row.elo < 0) losses += 1;
  }
  return { wins, losses, games: wins + losses };
}
function parseProfile(html, wrId, profileUrlOverride = "", baseUrl = BOARD_URL) {
  const lines = textLines(html);
  const plainText = lines.join("\n");
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const name = cleanText(titleMatch ? titleMatch[1] : "") || lines.find((line) => line.includes("Terran") || line.includes("Zerg") || line.includes("Protoss")) || "";
  const recordLines = lines.map(parseRecordLine).filter(Boolean);
  const total = parseRecordFromText(plainText, "\ucd1d\uc804\uc801") || recordLines.find((record) => record.label.includes("\ucd1d\uc804\uc801")) || null;
  const women = parseRecordFromText(plainText, "\uc5ec\uc131") || recordLines.find((record) => record.label === "\uc5ec\uc131") || null;
  const mixed = parseRecordFromText(plainText, "\ud63c\uc131") || recordLines.find((record) => record.label === "\ud63c\uc131") || null;
  const recentLine = lines.find((line) => line.includes("\ucd5c\uadfc 30\uc77c\uac04 \uc804\uc801")) || "";
  const recentMatch = (recentLine + "\n" + plainText).match(/\ucd5c\uadfc\s*30\uc77c\uac04\s*\uc804\uc801[\s\S]{0,40}?\((\d+)\uc2b9\/(\d+)\ud328\)/);
  const raceMatch = plainText.match(/\b(Terran|Zerg|Protoss)\b/i);
  const race = raceMatch
    ? ({ terran: "테란", zerg: "저그", protoss: "프로토스" })[raceMatch[1].toLowerCase()]
    : "";
  const profileRows = parseProfileRows(html, baseUrl);
  const mostMatches = [];
  for (const match of html.matchAll(/href=["']([^"']*bo_table=bj_list[^"']*wr_id=\d+[^"']*)["'][^>]*>([^<]*?\((\d+)승\s*(\d+)패\))<\/a>/g)) {
    mostMatches.push({ name: cleanText(match[2]).replace(/\(.*/, ""), wins: Number(match[3]), losses: Number(match[4]), wrId: wrIdFromUrl(match[1]), url: absoluteUrl(match[1].replace(/&amp;/g, "&")) });
  }
  const info = {};
  const joined = lines.join("\n");
  const eloMatch = joined.match(/여성ELO\s*\n?\s*([\d,.]+)/);
  const ladderMatch = joined.match(/Ladder\s*\n?\s*([^\n]+)/);
  const univMatch = joined.match(/대학현황\s*\n?\s*([^\n]+)/);
  if (eloMatch) info.womenElo = eloMatch[1];
  if (ladderMatch) info.ladder = ladderMatch[1];
  if (univMatch) info.university = univMatch[1];
  const soop = soopChannelFromHtml(html);
  return {
    wrId: String(wrId),
    name,
    race,
    url: profileUrlOverride || playerUrl(wrId),
    image: profileImageFromHtml(html),
    broadcastId: soop?.broadcastId || "",
    broadcastUrl: soop?.broadcastUrl || "",
    info,
    total,
    women,
    mixed,
    records: recordLines,
    raceTotals: parseRaceTotals(plainText),
    recent30: recentMatch ? { wins: Number(recentMatch[1]), losses: Number(recentMatch[2]), games: Number(recentMatch[1]) + Number(recentMatch[2]) } : inferRecent30(profileRows),
    mostMatches: mostMatches.slice(0, 7),
    matches: profileRows
  };
}
async function loadProfile(wrId, force = false) {
  if (!wrId) return null;
  if (String(wrId) === IAKKANG_WR_ID) {
    const imported = await loadStoredIakkangProfile();
    if (imported) return imported;
  }
  const cacheKey = String(wrId);
  const cached = profileCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.cacheTime < CACHE_MS) return cached.profile;
  if (profilePromises.has(cacheKey)) return profilePromises.get(cacheKey);
  const promise = (async () => {
    try {
      // ELOBoard가 새 API로 전환되어, 현재 선수 번호와 경기 목록은 API를 우선 사용합니다.
      try {
        return await loadApiProfile(wrId, force);
      } catch (apiError) {
        console.warn("ELOBoard API profile unavailable; trying legacy profile:", apiError.message);
      }
      const response = await fetchWithRetry(
        playerUrl(wrId),
        { headers: { "User-Agent": "Mozilla/5.0 eloboard-women-search", "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" } },
        1
      );
      if (!response.ok) throw new Error("profile " + wrId + " response error: " + response.status);
      const profile = parseProfile(await response.text(), wrId);
      if (!profile || String(profile.wrId) !== cacheKey || !String(profile.name || "").trim()) {
        throw new Error("profile " + wrId + " response validation failed");
      }
      const womenRows = await fetchWomenRecordRows(profile.name, profile.url);
      profile.matches = mergeProfileRows(womenRows, profile.matches);
      profile.recent30 = inferRecent30(profile.matches);
      profileCache.set(cacheKey, { cacheTime: Date.now(), profile });
      void rememberProfileSnapshot(profile);
      return profile;
    } catch (error) {
      if (cached?.profile) return { ...cached.profile, stale: true };
      throw error;
    }
  })();
  profilePromises.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    profilePromises.delete(cacheKey);
  }
}
async function loadMenProfile(wrId, force = false, playerName = "") {
  if (!wrId) return null;
  const cacheKey = "men:" + String(wrId);
  const cached = profileCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.cacheTime < CACHE_MS) return cached.profile;
  if (profilePromises.has(cacheKey)) return profilePromises.get(cacheKey);
  const promise = (async () => {
    try {
      try {
        const profile = await loadApiProfile(wrId, force);
        profile.division = "men";
        return profile;
      } catch (apiError) {
        console.warn("ELOBoard men API profile unavailable; trying legacy profile:", apiError.message);
      }
      const url = menPlayerUrl(wrId);
      const allRowsPromise = playerName ? fetchMenAllRows(playerName).catch((error) => {
        console.warn("Men all-period rows unavailable:", error.message);
        return [];
      }) : Promise.resolve([]);
      const response = await fetchWithRetry(url, {
        headers: { "User-Agent": "Mozilla/5.0 elo-kitten men-search", "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" }
      }, 1);
      if (!response.ok) throw new Error("men profile " + wrId + " response error: " + response.status);
      const html = await response.text();
      const profile = parseProfile(html, wrId, url, MEN_BJ_LIST_URL);
      if (!profile || String(profile.wrId) !== String(wrId) || !String(profile.name || "").trim()) {
        throw new Error("men profile " + wrId + " response validation failed");
      }
      profile.division = "men";
      profile.source = MEN_BJ_LIST_URL;
      const menSummary = parseMenSummary(html);
      if (menSummary.total) profile.total = menSummary.total;
      for (const race of ["T", "Z", "P"]) {
        const overall = menSummary.raceTotals.combined[race];
        if (overall) profile.raceTotals.combined[race] = overall;
      }
      profile.women = null;
      profile.mixed = null;
      // 남성 프로필 본문은 최근 경기만 포함하므로, 남성전적 검색 결과에서 전체 기간 행을 추가합니다.
      try {
        const allRows = await (playerName ? allRowsPromise : fetchMenAllRows(profile.name));
        profile.matches = mergeProfileRows(profile.matches, allRows);
      } catch (error) {
        console.warn("Men all-period rows unavailable; keeping profile rows:", error.message);
        profile.matches = mergeProfileRows(profile.matches);
      }
      profile.recent30 = inferRecent30(profile.matches);
      profileCache.set(cacheKey, { cacheTime: Date.now(), profile });
      void rememberProfileSnapshot(profile);
      return profile;
    } catch (error) {
      if (cached?.profile) return { ...cached.profile, stale: true };
      throw error;
    }
  })();
  profilePromises.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    profilePromises.delete(cacheKey);
  }
}

function summarize(matches, query) {
  const key = normalizeName(query);
  const filtered = key ? matches.filter((m) => normalizeName(m.winner).includes(key) || normalizeName(m.loser).includes(key)) : matches;
  const summary = { games: filtered.length, wins: 0, losses: 0, winRate: 0, pointNet: 0, maps: {}, opponents: {}, dates: {} };
  for (const match of filtered) {
    const isWinner = key && normalizeName(match.winner).includes(key);
    const isLoser = key && normalizeName(match.loser).includes(key);
    const result = isWinner ? "\uc2b9" : isLoser ? "\ud328" : "";
    const opponent = isWinner ? match.loser : isLoser ? match.winner : "";
    const delta = result === "\uc2b9" ? match.point : result === "\ud328" ? -match.point : match.point;
    if (result === "\uc2b9") summary.wins += 1;
    if (result === "\ud328") summary.losses += 1;
    summary.pointNet += delta;
    summary.maps[match.map] = (summary.maps[match.map] || 0) + 1;
    summary.dates[match.date] = (summary.dates[match.date] || 0) + 1;
    if (opponent) {
      summary.opponents[opponent] ||= { games: 0, wins: 0, losses: 0, pointNet: 0 };
      summary.opponents[opponent].games += 1;
      summary.opponents[opponent].pointNet += delta;
      if (result === "\uc2b9") summary.opponents[opponent].wins += 1;
      if (result === "\ud328") summary.opponents[opponent].losses += 1;
    }
  }
  summary.winRate = summary.games && key ? Math.round((summary.wins / summary.games) * 1000) / 10 : 0;
  summary.pointNet = Math.round(summary.pointNet * 10) / 10;
  return { filtered, summary };
}
function stripRace(value) {
  return cleanText(value).replace(/\s*\([TZP]\)\s*$/i, "").replace(/[TZP]$/i, "").trim();
}
function parseMatchupRows(html, main, opponent) {
  const matches = [];
  for (const row of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
    const date = row[0].match(/<span class=["']td_datetime["']>(\d{8})<\/span>/i)?.[1];
    if (!date) continue;
    const cells = [...row[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((match) => cleanText(match[1]));
    if (cells.length < 4) continue;
    const winner = stripRace(cells[1]);
    const loser = stripRace(cells[2]);
    if (![winner, loser].includes(main) || ![winner, loser].includes(opponent)) continue;
    matches.push({ date, map: cells[3], result: winner === main ? "승" : "패" });
  }
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 90);
  const recentMatches = matches.filter((match) => {
    const date = new Date(match.date.slice(0, 4) + "-" + match.date.slice(4, 6) + "-" + match.date.slice(6, 8) + "T00:00:00+09:00");
    return date >= cutoff;
  });
  const tally = (items) => [items.filter((item) => item.result === "승").length, items.filter((item) => item.result === "패").length];
  return {
    main,
    opponent,
    total: tally(matches),
    recent: tally(recentMatches),
    lastPlayed: matches[0] ? matches[0].date.slice(0, 4) + "." + matches[0].date.slice(4, 6) + "." + matches[0].date.slice(6, 8) : "경기 없음",
    maps: matches.slice(0, 6).map((match) => ({ map: match.map, result: match.result, date: match.date.slice(4, 6) + "." + match.date.slice(6, 8) }))
  };
}
async function loadMatchupPlayers(query = "") {
  // 기존 search_list 주소는 새 ELOBoard에서 더 이상 선수 목록을 제공하지 않습니다.
  // 상대전적 탭도 전적검색과 같은 새 선수 API를 사용합니다.
  const keyword = String(query || "").trim();
  let apiPlayers = [];
  try {
    const players = await fetchEloApi("/players", keyword
      ? { q: keyword }
      : { division: "women", limit: 200, offset: 0 });
    apiPlayers = (Array.isArray(players) ? players : []).map((player) => ({
      name: String(player.display_name || player.name || "").trim(),
      race: String(player.main_race || "P").toUpperCase(),
      wrId: String(player.id || ""),
      url: apiPlayerUrl(player.id)
    })).filter((player) => player.name && player.wrId);
  } catch { /* 저장된 티어 명단으로 계속 검색합니다. */ }
  if (apiPlayers.length) return apiPlayers;
  const roster = applyMenTierDisplayNames(await loadTierRoster(false));
  return roster.filter((player) => !keyword || normalizeName(player.name).includes(normalizeName(keyword)))
    .map((player) => ({ name: player.name, race: player.race || "P",
      wrId: universityApiPlayerId(player), url: player.profileUrl || "" }))
    .filter((player) => player.name);
}
async function findMatchupProfile(name) {
  const key = normalizeName(name);
  const cached = matchupProfileCache.get(key);
  if (cached && Date.now() - cached.cacheTime < CACHE_MS) return cached.profile;
  if (matchupProfilePromises.has(key)) return matchupProfilePromises.get(key);
  const task = (async () => {
    const players = await searchAllPlayerCandidates(name);
    const selected = players.find((player) => normalizeName(player.name) === key) || players[0];
    if (!selected?.wrId) return null;
    const shared = sharedProfileEntry(selected.wrId)?.profile;
    const current = shared || parsePublicEloProfile(
      await fetchPublicEloProfileHtml(selected.wrId), selected.wrId,
      await cachedProfileForName(selected.name));
    if (!current?.name || normalizeName(current.name) === "eloboard" ||
        (normalizeName(current.name) !== key && normalizeName(selected.name) !== key)) {
      throw new Error("ELOBoard 선수 이름이 검색한 선수와 일치하지 않습니다.");
    }
    const profile = { ...current, name: selected.name };
    if (profile) matchupProfileCache.set(key, { cacheTime: Date.now(), profile });
    return profile;
  })();
  matchupProfilePromises.set(key, task);
  try {
    return await task;
  } finally {
    matchupProfilePromises.delete(key);
  }
}
async function loadMatchupPhotos(rawNames) {
  const names = [...new Set((rawNames || []).map((name) => String(name || "").trim()).filter(Boolean))].slice(0, 24);
  const photos = {};
  let cursor = 0;
  async function worker() {
    while (cursor < names.length) {
      const name = names[cursor++];
      try {
        const profile = await findMatchupProfile(name);
        photos[name] = profile?.image || "";
      } catch {
        photos[name] = "";
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, names.length) }, () => worker()));
  return photos;
}
function recentOpponentRecommendations(profile, days = 90) {
  const rows = profile?.matches || [];
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - days);
  const opponents = new Map();
  for (const row of rows) {
    const date = new Date(String(row.date || "") + "T00:00:00+09:00");
    const opponent = stripRace(row.opponent);
    if (!opponent || Number.isNaN(date.getTime()) || date < cutoff) continue;
    const item = opponents.get(opponent) || { name: opponent, games: 0, wins: 0, losses: 0, lastPlayed: "" };
    item.games += 1;
    if (Number(row.elo) > 0) item.wins += 1;
    if (Number(row.elo) < 0) item.losses += 1;
    if (String(row.date) > item.lastPlayed) item.lastPlayed = String(row.date);
    opponents.set(opponent, item);
  }
  return [...opponents.values()].sort((a, b) => b.games - a.games || b.lastPlayed.localeCompare(a.lastPlayed) || a.name.localeCompare(b.name, "ko"));
}
function matchupResult(row) {
  const result = String(row?.result || "").trim();
  if (result === "승" || result === "패") return result;
  return Number(row?.elo || 0) > 0 ? "승" : Number(row?.elo || 0) < 0 ? "패" : "";
}
function matchupDateText(value) {
  const date = String(value || "");
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(5).replace("-", ".") : date || "-";
}
function matchupTally(rows) {
  let wins = 0;
  let losses = 0;
  for (const row of rows) {
    if (matchupResult(row) === "승") wins += 1;
    if (matchupResult(row) === "패") losses += 1;
  }
  return [wins, losses];
}
async function fetchMatchup(main, opponent) {
  const [mainProfile, opponentProfile] = await Promise.all([
    findMatchupProfile(main), findMatchupProfile(opponent)
  ]);
  if (!mainProfile || !opponentProfile) throw new Error("선수 정보를 찾지 못했습니다.");
  // 프로필을 불러올 때 이미 받은 전체 상대전적을 재사용합니다.
  // 대학대결의 여러 조합마다 같은 API를 다시 호출하지 않아 429를 막습니다.
  const rivals = Array.isArray(mainProfile.rivals) ? mainProfile.rivals : [];
  const opponentKey = normalizeName(opponentProfile.name);
  const directRows = (mainProfile.matches || []).filter((row) =>
    String(row.opponentId || "") === String(opponentProfile.wrId)
    || normalizeName(row.opponent) === opponentKey
  );
  const rival = (Array.isArray(rivals) ? rivals : []).find((item) =>
    String(item.player_id || "") === String(opponentProfile.wrId)
    || normalizeName(item.name) === opponentKey
  );
  const official = await fetchPublicRivalById(mainProfile.wrId, opponentProfile.wrId)
    .catch((error) => { if (!rival && !directRows.length) throw error; return null; });
  const total = official ? [official.overall.wins, official.overall.losses]
    : rival ? [Number(rival.wins || 0), Number(rival.losses || 0)] : matchupTally(directRows);
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 90);
  const recentRows = directRows.filter((row) => {
    const date = new Date(String(row.date || "") + "T00:00:00+09:00");
    return !Number.isNaN(date.getTime()) && date >= cutoff;
  });
  const latest = [directRows[0]?.date, rival?.last_played_on, official?.recentMatches?.[0]?.date]
    .filter(Boolean).sort().at(-1) || "";
  return {
    main: mainProfile.name,
    opponent: opponentProfile.name,
    total,
    recent: official?.recent90 ? [official.recent90.wins, official.recent90.losses] : matchupTally(recentRows),
    recentPartial: Boolean(official && !official.recent90),
    lastPlayed: latest ? String(latest).replace(/-/g, ".") : "경기 없음",
    maps: directRows.slice(0, 6).map((row) => ({ map: row.map || "-", result: matchupResult(row), date: matchupDateText(row.date) }))
  };
}
function selectOptions(html, name) {
  const select = html.match(new RegExp("<select[^>]+(?:name|id)=[\"']" + name + "[\"'][\\s\\S]*?<\\/select>", "i"))?.[0] || "";
  return [...select.matchAll(/<option[^>]*value=["']([^"']*)["'][^>]*>([\s\S]*?)<\/option>/gi)]
    .map((match) => ({ value: cleanText(match[1]), label: cleanText(match[2]) })).filter((item) => item.value.trim());
}
async function loadMenOptions() {
  // 기존 men/bbs 검색 주소는 새 ELOBoard에서 더 이상 전적 검색을 제공하지 않습니다.
  // 자동완성은 가볍게 첫 목록만 사용하고, 실제 선수 확인은 아래 새 API 검색으로 합니다.
  const players = await fetchEloApi("/players", { division: "men", limit: 200, offset: 0 });
  return {
    players: [...new Set((Array.isArray(players) ? players : [])
      .filter((player) => player.division === "men")
      .map((player) => String(player.display_name || player.name || "").trim())
      .filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko")),
    maps: []
  };
}
function parseMenPairRecord(html, player1, player2) {
  let wins = 0;
  let losses = 0;
  let player1Race = "";
  let opponentRace = "";
  const matches = [];
  for (const rowMatch of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
    const rowHtml = rowMatch[0];
    if (!/bo_table=bat/i.test(rowHtml)) continue;
    const cells = [...rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((match) => cleanText(match[1]));
    if (cells.length < 7) continue;
    const winner = stripRace(cells[1]);
    const loser = stripRace(cells[2]);
    if (![winner, loser].includes(player1) || ![winner, loser].includes(player2)) continue;
    if (winner === player1) wins += 1;
    if (loser === player1) losses += 1;
    const player1Raw = winner === player1 ? cells[1] : cells[2];
    const opponentRaw = winner === player2 ? cells[1] : cells[2];
    player1Race ||= player1Raw.match(/([TZP])\s*$/i)?.[1]?.toUpperCase() || "";
    opponentRace ||= opponentRaw.match(/([TZP])\s*$/i)?.[1]?.toUpperCase() || "";
    matches.push({ date: cells[0], winner, loser, map: cells[3], elo: cells[4], format: cells[5], memo: cells[6] });
  }
  const games = wins + losses;
  if (!games) return { raceRecords: [], opponents: [] };
  const eloPoint = cleanText(html).match(/상대\s*ELO\s*POINT\s*:\s*([+-]?[\d,.]+)/i)?.[1] || "";
  const playerElos = [...html.matchAll(/font-size\s*:\s*1\.2em[^>]*font-weight\s*:\s*bold[^>]*>([\d,.]+)p/gi)].map((match) => match[1]);
  const profileImages = [...html.matchAll(/<img\b[^>]*src=["']?([^"'\s>]*\/data\/file\/bj_list\/[^"'\s>]+)/gi)]
    .map((match) => absoluteUrl(match[1]).replace(/^http:/i, "https:"));
  return {
    raceRecords: [],
    opponents: [{ name: player2, race: opponentRace, player1Race, wins, losses, rate: Math.round((wins / games) * 1000) / 10, eloPoint, player1Elo: playerElos[0] || "", opponentElo: playerElos[1] || "", player1Image: profileImages[0] || "", opponentImage: profileImages[1] || "", matches }]
  };
}
function parseMenRecord(html, filters = {}) {
  if (filters.player1 && filters.player2) return parseMenPairRecord(html, filters.player1, filters.player2);
  const raceRecords = [];
  for (const match of html.matchAll(/<th[^>]*>(Zerg|Protoss|Terran)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/gi)) {
    const record = cleanText(match[2]).match(/([\d,]+)전\s*([\d,]+)승\s*([\d,]+)패\s*\(([\d.]+)%\)/);
    if (record) raceRecords.push({ race: match[1], games: Number(record[1].replace(/,/g, "")), wins: Number(record[2].replace(/,/g, "")), losses: Number(record[3].replace(/,/g, "")), rate: Number(record[4]) });
  }
  const opponents = [];
  for (const rowMatch of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
    const rowHtml = rowMatch[0];
    if (!/bo_table=bj_list/i.test(rowHtml)) continue;
    const cells = [...rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((match) => cleanText(match[1]));
    if (cells.length < 5) continue;
    const rawName = cells[0];
    const record = cells[1].match(/([\d,]+)승\s*([\d,]+)패/);
    if (!record) continue;
    opponents.push({ name: rawName.replace(/\s*\([TZP]\)\s*$/i, ""), race: rawName.match(/\(([TZP])\)\s*$/i)?.[1]?.toUpperCase() || "", wins: Number(record[1].replace(/,/g, "")), losses: Number(record[2].replace(/,/g, "")), rate: Number(cells[2].replace("%", "")) || 0, eloPoint: cells[3], opponentElo: cells[4] });
  }
  return { raceRecords, opponents };
}
async function fetchMenRecords(filters) {
  const player1Name = String(filters.player1 || "").trim();
  const player2Name = String(filters.player2 || "").trim();
  if (!player1Name || !player2Name) throw new Error("플레이어 1과 플레이어 2의 이름을 모두 입력해 주세요.");

  // 새 사이트는 /api/players 검색 결과에 남녀 선수가 함께 있으므로, 남성만 정확히 고릅니다.
  const findMenProfile = async (name) => {
    const candidates = await fetchEloApi("/players", { q: name });
    const normalized = normalizeName(name);
    const men = (Array.isArray(candidates) ? candidates : []).filter((player) => player.division === "men");
    const selected = men.find((player) => normalizeName(player.display_name || player.name) === normalized) || men[0];
    if (!selected?.id) throw new Error("새 ELOBoard에서 남성 선수 '" + name + "'을 찾지 못했습니다.");
    const profile = await loadApiProfile(selected.id);
    profile.division = "men";
    return profile;
  };

  const [player1, player2] = await Promise.all([findMenProfile(player1Name), findMenProfile(player2Name)]);
  const opponentKey = normalizeName(player2.name);
  const directRows = player1.matches
    .filter((row) => String(row.opponentId) === String(player2.wrId) || normalizeName(row.opponent) === opponentKey)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const rivals = await fetchEloApi("/players/" + encodeURIComponent(player1.wrId) + "/stats/rivals", { q: player2.name }).catch(() => []);
  const rival = (Array.isArray(rivals) ? rivals : []).find((item) => String(item.player_id) === String(player2.wrId)
    || normalizeName(item.name) === opponentKey);
  const wins = rival ? Number(rival.wins || 0) : directRows.filter((row) => row.result === "승").length;
  const losses = rival ? Number(rival.losses || 0) : directRows.filter((row) => row.result === "패").length;
  const games = wins + losses;
  const matches = directRows.map((row) => ({
    date: row.date, winner: row.result === "승" ? player1.name : player2.name,
    loser: row.result === "패" ? player1.name : player2.name,
    map: row.map, elo: row.eloText || row.elo, format: row.format, memo: row.memo
  }));
  return {
    raceRecords: [],
    opponents: [{
      name: player2Name, race: player2.race, player1Race: player1.race,
      wins, losses, rate: games ? Math.round((wins / games) * 1000) / 10 : 0,
      eloPoint: "-", player1Elo: player1.info?.elo || "", opponentElo: player2.info?.elo || "",
      player1Image: player1.image || "", opponentImage: player2.image || "", matches
    }]
  };
}
async function fetchMenAllRows(playerName) {
  const body = new URLSearchParams({ wr_1: "", wr_2: "", wr_3: playerName || " ", wr_4: " ", wr_5: "", wr_6: "", wr_subject: " ", sear: "", b_id: "eloboard" });
  const response = await fetch(MEN_SEARCH_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "User-Agent": "Mozilla/5.0 elo-kitten men records" }, body });
  if (!response.ok) throw new Error("남성 전체전적 응답 오류: " + response.status);
  return parseProfileRows(await response.text(), MEN_BJ_LIST_URL);
}

function parseUniversities(html) {
  const universities = [];
  const seen = new Set();
  for (const match of html.matchAll(/<a\b[^>]*class=["'][^"']*portfolio_btn[^"']*["'][^>]*href=["']([^"']*univ_name=([^"'&]+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const label = cleanText(match[3]);
    if (!label || label.toUpperCase() === "FA") continue;
    let name = decodeEntities(match[2]);
    try { name = decodeURIComponent(name); } catch {}
    name = name.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    universities.push({ name, label });
  }
  return universities;
}

function parseUniversityRoster(html, university) {
  const players = [];
  const seen = new Set();
  const rows = html.match(/<tr\b[\s\S]*?<\/tr>/gi) || [];
  for (const row of rows) {
    const anchor = row.match(/<a\b[^>]*class=["'][^"']*p_name[^"']*["'][^>]*>[\s\S]*?<\/a>/i)?.[0] || "";
    if (!anchor) continue;
    const value = anchor.match(/\bvalue=["']([^"']+)["']/i)?.[1];
    const display = cleanText(anchor);
    const tierMatch = display.match(/\(([^()]+)\)\s*$/);
    const name = decodeEntities(value || display.replace(/\s*\([^()]+\)\s*$/, "")).trim();
    const tier = tierMatch?.[1]?.trim() || (university === "연합팀" ? "FA" : "");
    if (!name || !tier || seen.has(name)) continue;
    const image = anchor.match(/<img\b[^>]*src=["']([^"']+)["']/i)?.[1] || "";
    const href = anchor.match(/\bhref=["']([^"']+)["']/i)?.[1] || "";
    const division = /\/men\//i.test(image)
      ? "men"
      : /\/women\/data\/file\/bj_list\//i.test(image)
        ? "women"
        : /\/women\/data\/file\/bj_m_list\//i.test(image)
          ? "mixed"
          : "unknown";
    const raceName = row.match(/\b(Terran|Protoss|Zerg)\b/i)?.[1]?.toLowerCase() || "";
    const race = { terran: "T", protoss: "P", zerg: "Z" }[raceName] || "";
    seen.add(name);
    players.push({
      name,
      tier,
      division,
      race,
      university,
      image: absoluteUrl(image.replace(/&amp;/g, "&")),
      profileUrl: absoluteUrl(href.replace(/&amp;/g, "&"))
    });
  }
  return players;
}

async function fetchUniversityPage(name = "") {
  const url = name ? UNIVERSITY_LIST_URL + "&univ_name=" + encodeURIComponent(name) : UNIVERSITY_LIST_URL;
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 elo-kitten university", "Accept-Language": "ko-KR,ko;q=0.9" } });
  if (!response.ok) throw new Error("대학 명단 응답 오류: " + response.status);
  return response.text();
}

async function loadUniversities(force = false) {
  if (!force && universityCache && Date.now() - universityCache.cacheTime < CACHE_MS * 10) return universityCache.items;
  const items = parseUniversities(await fetchUniversityPage());
  if (!items.length) throw new Error("대학 목록을 찾지 못했습니다.");
  universityCache = { cacheTime: Date.now(), items };
  return items;
}

async function loadUniversityRoster(name, force = false) {
  const cached = universityRosterCache.get(name);
  if (!force && cached && Date.now() - cached.cacheTime < CACHE_MS * 10) return cached.players;
  const players = parseUniversityRoster(await fetchUniversityPage(name), name);
  if (!players.length) throw new Error(name + " 소속 선수를 찾지 못했습니다.");
  universityRosterCache.set(name, { cacheTime: Date.now(), players });
  return players;
}

async function refreshTierRoster() {
  const previous = tierRosterCache?.players || [];
  const players = new Map(previous.map((player) => [
    player.division + ":" + normalizeName(player.division === "men" ? tierDisplayName(player.name) : player.name),
    player
  ]));
  if (players.size !== previous.length) {
    throw new Error("저장된 명단에 동일한 표시 이름이 있어 자동 갱신을 중단합니다.");
  }
  const visiblePlayers = addTierCctvSources(applyTierOverrides(previous));
  const visibleNames = new Set(visiblePlayers.map((player) => player.division + ":" + normalizeName(player.name)));
  const visibleBroadcastIds = new Set(visiblePlayers.map((player) => String(player.broadcastId || "").toLowerCase()).filter(Boolean));
  let tieredApiPlayers = 0;
  let added = 0;
  for (const division of ["women", "men"]) {
    let completed = false;
    for (let offset = 0; offset < 2000; offset += 200) {
      const page = await fetchEloApi("/players", { division, limit: 200, offset });
      if (!Array.isArray(page)) throw new Error("ELOBoard 선수 명단 응답 형식이 올바르지 않습니다.");
      for (const item of page) {
        if (item.is_main_race === false) continue;
        const tier = String(item.tier_label || "").trim().replace(/티어$/, "");
        if (!(division === "women" && /^[0-9]$/.test(tier)) &&
            !(division === "men" && ["갓", "킹", "잭", "조커", "스페이드", "베이비"].includes(tier))) continue;
        tieredApiPlayers += 1;
        const name = String(item.display_name || item.name || "").trim();
        const displayName = division === "men" ? tierDisplayName(name) : name;
        const key = division + ":" + normalizeName(displayName);
        const broadcastId = String(item.soop_id || "").trim();
        if (!name || !item.id || players.has(key) || visibleNames.has(key) ||
            (broadcastId && visibleBroadcastIds.has(broadcastId.toLowerCase()))) continue;
        const university = String(item.college_name || "").trim() || "연합팀";
        players.set(key, {
          name, tier, division, race: String(item.main_race || "").toUpperCase(),
          university, universities: university === "연합팀" ? [] : [university],
          image: apiImageUrl(item.thumb_url), profileUrl: apiPlayerUrl(item.id), broadcastId
        });
        visibleNames.add(key);
        if (broadcastId) visibleBroadcastIds.add(broadcastId.toLowerCase());
        added += 1;
      }
      if (page.length < 200) {
        completed = true;
        break;
      }
    }
    if (!completed) throw new Error("ELOBoard 선수 명단이 끝까지 수집되지 않았습니다.");
  }
  if (tieredApiPlayers < 250 || (previous.length && added > previous.length * 0.5)) {
    throw new Error("ELOBoard 명단 수가 비정상적이어서 저장본을 유지합니다.");
  }
  const tierOrder = new Map([
    ["갓", 0],
    ["킹", 1],
    ["잭", 2],
    ["조커", 3],
    ["스페이드", 4],
    ["베이비", 5],
    ...Array.from({ length: 10 }, (_, index) => [String(index), index + 6]),
    ["FA", 16]
  ]);
  const tierRank = (tier) => tierOrder.get(tier) ?? Number.MAX_SAFE_INTEGER;
  const data = [...players.values()].sort((a, b) =>
    tierRank(a.tier) - tierRank(b.tier) ||
    a.division.localeCompare(b.division) ||
    a.name.localeCompare(b.name, "ko"));
  if (previous.length) {
    const countByTier = (roster) => {
      const counts = new Map();
      for (const player of roster) {
        const key = player.division + ":" + player.tier;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      return counts;
    };
    const incoming = countByTier(data);
    const lostTier = [...countByTier(previous)].some(([key, count]) =>
      count >= 5 && (incoming.get(key) || 0) === 0);
    if (data.length < previous.length * 0.7 || lostTier) {
      throw new Error("불완전한 외부 티어 명단이어서 저장본을 유지합니다.");
    }
  }
  tierRosterCache = { cacheTime: Date.now(), source: ELOBOARD_API_URL + "/players", players: data };
  try {
    fs.mkdirSync(path.dirname(TIER_ROSTER_FILE), { recursive: true });
    if (fs.existsSync(TIER_ROSTER_FILE) && !fs.existsSync(TIER_ROSTER_BACKUP_FILE)) {
      fs.copyFileSync(TIER_ROSTER_FILE, TIER_ROSTER_BACKUP_FILE);
    }
    const nextRosterFile = TIER_ROSTER_FILE + ".tmp";
    fs.writeFileSync(nextRosterFile, JSON.stringify({
      updatedAt: new Date(tierRosterCache.cacheTime).toISOString(),
      source: tierRosterCache.source,
      players: data
    }, null, 2) + "\n");
    fs.renameSync(nextRosterFile, TIER_ROSTER_FILE);
  } catch {
    // 읽기 전용 배포 환경에서도 메모리 캐시는 계속 사용합니다.
  }
  return data;
}

async function loadTierRoster(force = false) {
  if (!force && tierRosterCache?.players?.length) {
    if (koreaDateKey(tierRosterCache.cacheTime) !== koreaDateKey() &&
        Date.now() >= tierRosterRetryAt && !tierRosterPromise) {
      // 외부 명단 응답 오류 중에는 저장본을 유지하며 재시도를 30분 간격으로 제한합니다.
      tierRosterRetryAt = Date.now() + 30 * 60 * 1000;
      tierRosterPromise = refreshTierRoster().catch(() => tierRosterCache.players).finally(() => {
        tierRosterPromise = null;
      });
    }
    return tierRosterCache.players;
  }
  if (!tierRosterPromise) {
    tierRosterPromise = refreshTierRoster().finally(() => {
      tierRosterPromise = null;
    });
  }
  return tierRosterPromise;
}

// 대학대결은 별도 대학 명단이 아니라, 화면에 표시되는 티어표와 같은 명단·소속·티어를 사용합니다.
// 따라서 선수관리에서 소속이나 티어를 바꾸면 대학대결에도 바로 같은 기준으로 반영됩니다.
async function loadTierBasedUniversityPlayers() {
  const players = addTierCctvSources(applyTierOverrides(await loadTierRoster(false)));
  return players.filter((player) => {
    const universities = Array.isArray(player.universities) ? player.universities : [player.university];
    return String(player.tier || "").trim() && universities.some((name) => String(name || "").trim() && String(name).trim() !== "연합팀");
  });
}

function tierBasedUniversities(players) {
  const seen = new Set();
  return players.flatMap((player) => Array.isArray(player.universities) ? player.universities : [player.university])
    .map((name) => String(name || "").trim())
    .filter((name) => name && name !== "연합팀" && !seen.has(name) && Boolean(seen.add(name)))
    .sort((a, b) => a.localeCompare(b, "ko"))
    .map((name) => ({ name, label: name }));
}

function tierBasedUniversityRoster(players, university) {
  const target = normalizeName(university);
  return players.filter((player) => {
    const universities = Array.isArray(player.universities) ? player.universities : [player.university];
    return universities.some((name) => normalizeName(name) === target);
  });
}

function universitySharedTiers(rosterA, rosterB) {
  const tierValue = (value) => String(value || "").trim().replace(/\s*티어$/i, "");
  const tiersA = new Set(rosterA.map((player) => tierValue(player.tier)).filter(Boolean));
  const tiersB = new Set(rosterB.map((player) => tierValue(player.tier)).filter(Boolean));
  const order = new Map([
    ["갓", 0], ["킹", 1], ["잭", 2], ["조커", 3], ["스페이드", 4],
    ...Array.from({ length: 10 }, (_, index) => [String(index), index + 5]), ["FA", 20]
  ]);
  return [...tiersA].filter((tier) => tiersB.has(tier))
    .sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));
}

function universityTierMatchups(rosterA, rosterB) {
  const tierValue = (value) => String(value || "").trim().replace(/\s*티어$/i, "");
  return universitySharedTiers(rosterA, rosterB).map((tier) => ({
    tier,
    homePlayers: rosterA.filter((player) => tierValue(player.tier) === tier)
      .map((player) => String(player.name || "").trim()).filter(Boolean),
    awayPlayers: rosterB.filter((player) => tierValue(player.tier) === tier)
      .map((player) => String(player.name || "").trim()).filter(Boolean)
  }));
}

function scheduleChannelRegistrySave() {
  if (channelRegistrySaveTimer) return;
  channelRegistrySaveTimer = setTimeout(() => {
    channelRegistrySaveTimer = null;
    fs.mkdir(path.dirname(SOOP_CHANNEL_FILE), { recursive: true }, (mkdirError) => {
      if (mkdirError) return;
      fs.writeFile(SOOP_CHANNEL_FILE, JSON.stringify(channelRegistry, null, 2) + "\n", () => {});
    });
  }, 300);
}

function soopProfileImageUrl(broadcastId) {
  const id = String(broadcastId || "").trim();
  if (!/^[a-z0-9_-]{2,}$/i.test(id)) return "";
  const folder = id.slice(0, 2).toLowerCase();
  return "https://profile.img.sooplive.co.kr/LOGO/" + encodeURIComponent(folder) + "/" + encodeURIComponent(id) + "/" + encodeURIComponent(id) + ".jpg";
}

function tierProfileAssets(player) {
  if (player?.customPlayer) return {};
  const menRecord = player?.division === "men" ? menBroadcastRecord(player.name) : null;
  if (menRecord?.broadcastId) {
    const profileImage = soopProfileImageUrl(menRecord.broadcastId);
    if (profileImage) return { tierStaticImage: profileImage, tierAnimatedImage: "" };
  }
  const key = normalizePlayerName(player?.name);
  const pinnedId = pinnedBroadcastIdFor(player?.name).trim();
  const registeredId = String(channelRegistry[key] || "").trim();
  const broadcastId = pinnedId || registeredId;
  if (!/^[a-z0-9_-]+$/i.test(broadcastId)) return {};
  const encodedId = encodeURIComponent(broadcastId);
  const staticPath = path.join(PUBLIC, "tier-profiles", encodedId + "-static.webp");
  // 고정 이미지가 없는 선수는 ELOBoard 원본 대신 SOOP 프로필을 직접 표시합니다.
  // 브라우저가 이미지를 직접 받아 서버 저장공간과 전송량은 늘지 않습니다.
  if (!fs.existsSync(staticPath)) {
    const profileImage = soopProfileImageUrl(broadcastId);
    return profileImage ? { tierStaticImage: profileImage, tierAnimatedImage: "" } : {};
  }
  return {
    tierStaticImage: "/tier-profiles/" + encodedId + "-static.webp",
    tierAnimatedImage: "/tier-profiles/" + encodedId + "-animated.webp"
  };
}

function addTierProfileAssets(players) {
  return (players || []).map((player) => ({ ...player, ...tierProfileAssets(player) }));
}

function applyMenTierDisplayNames(players) {
  return (players || []).map((player) => {
    if (player.division !== "men") return player;
    const displayName = tierDisplayName(player.name);
    if (!displayName || displayName === player.name) return player;
    return { ...player, realName: player.name, name: displayName };
  });
}

function applyTierOverrides(players) {
  return tierAdmin.applyOverrides(applyMenTierDisplayNames(players));
}

function matchesTierPlayerName(player, name) {
  const key = normalizeName(name);
  return normalizeName(player.name) === key ||
    (player.division === "men" && normalizeName(player.realName) === key);
}

function addTierCctvSources(players) {
  return addTierProfileAssets(applyMenTierDisplayNames(players)).map((player) => {
    const directChannel = soopChannelFromHtml([
      player.broadcastId,
      player.broadcastUrl,
      player.stationUrl,
      player.station_url,
      player.soopUrl,
      player.soop_url,
      player.afreecaUrl,
      player.afreeca_url,
      player.profileUrl
    ].filter(Boolean).join(" "));
    const broadcastId = String(
      directChannel?.broadcastId ||
      pinnedBroadcastIdFor(player.name) ||
      channelRegistry[normalizePlayerName(player.name)] ||
      player.broadcastId ||
      ""
    ).trim();
    if (!/^[a-z0-9_-]+$/i.test(broadcastId)) return player;
    return {
      ...player,
      broadcastId,
      broadcastUrl: "https://play.sooplive.co.kr/" + encodeURIComponent(broadcastId),
      cctvSource: directChannel?.broadcastId ? "tier-url" : "soop-alias"
    };
  });
}

async function discoverSoopChannel(name) {
  const key = normalizePlayerName(name);
  const aliasId = pinnedBroadcastIdFor(name);
  if (/^[a-z0-9_-]+$/i.test(aliasId)) {
    return {
      broadcastId: aliasId,
      broadcastUrl: "https://play.sooplive.co.kr/" + encodeURIComponent(aliasId)
    };
  }
  const hasRegisteredChannel = Object.prototype.hasOwnProperty.call(channelRegistry, key);
  const registeredId = String(channelRegistry[key] || "");
  if (/^[a-z0-9_-]+$/i.test(registeredId)) {
    return {
      broadcastId: registeredId,
      broadcastUrl: "https://play.sooplive.co.kr/" + encodeURIComponent(registeredId)
    };
  }
  if (hasRegisteredChannel && channelRegistry[key] === null) return null;
  const cached = channelCache.get(key);
  if (cached && Date.now() - cached.cacheTime < CHANNEL_CACHE_MS) return cached.channel;
  try {
    const players = await loadPlayerIndex();
    const player = players.find((item) => normalizePlayerName(item.name) === key);
    const profile = player ? await loadProfile(player.wrId) : null;
    const channel = profile?.broadcastId
      ? { broadcastId: profile.broadcastId, broadcastUrl: profile.broadcastUrl }
      : null;
    channelRegistry[key] = channel?.broadcastId || null;
    scheduleChannelRegistrySave();
    channelCache.set(key, { cacheTime: Date.now(), channel });
    return channel;
  } catch {
    return null;
  }
}

async function searchSoopLiveStatus(name) {
  try {
    const alias = manualSoopAlias(name);
    const searchName = String(alias?.searchName || name);
    const url = new URL(SOOP_LIVE_SEARCH_API);
    url.searchParams.set("m", "liveSearch");
    url.searchParams.set("v", "1.0");
    url.searchParams.set("szKeyword", searchName);
    url.searchParams.set("nPageNo", "1");
    url.searchParams.set("nListCnt", "10");
    url.searchParams.set("szOrder", "score");
    url.searchParams.set("c", "UTF-8");
    const response = await fetchWithRetry(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 elo-kitten live-search",
        "Accept": "application/json",
        "Referer": "https://www.sooplive.co.kr/"
      }
    });
    if (!response.ok) throw new Error("SOOP live search " + response.status);
    const data = await response.json();
    const broadcasts = [
      ...(Array.isArray(data?.REAL_BROAD) ? data.REAL_BROAD : []),
      ...(Array.isArray(data?.SCRAP_BROAD) ? data.SCRAP_BROAD : []),
      ...(Array.isArray(data?.EXTRA_BROAD) ? data.EXTRA_BROAD : [])
    ];
    const acceptedNames = allowedSoopNames(name);
    const pinnedBroadcastId = pinnedBroadcastIdFor(name);
    const broad = broadcasts.find((item) => {
      const candidateId = String(item?.user_id || "");
      if (pinnedBroadcastId) return candidateId === pinnedBroadcastId;
      const candidateNames = [
        item?.station_name,
        item?.user_nick
      ].map(normalizeSoopName).filter(Boolean);
      return candidateNames.some((candidate) => acceptedNames.includes(candidate));
    });
    const broadcastId = String(broad?.user_id || "");
    const broadNo = String(broad?.broad_no || "");
    if (!broadcastId || !broadNo) return null;
    const broadcastUrl = "https://play.sooplive.co.kr/" + encodeURIComponent(broadcastId) + "/" + encodeURIComponent(broadNo);
    const status = {
      available: true,
      isLive: true,
      broadcastId,
      broadcastUrl,
      title: String(broad?.broad_title || broad?.b_broad_title || ""),
      viewerCount: Number(
        broad?.total_view_cnt ||
        (Number(broad?.current_view_cnt || 0) + Number(broad?.mobile_view_cnt || broad?.m_current_view_cnt || 0))
      ),
      thumbnail: String(broad?.broad_img || broad?.sn_url || ("https://liveimg.sooplive.co.kr/m/" + encodeURIComponent(broadNo))),
      profileImage: ""
    };
    const key = normalizePlayerName(name);
    channelRegistry[key] = broadcastId;
    channelCache.set(key, {
      cacheTime: Date.now(),
      channel: { broadcastId, broadcastUrl: "https://play.sooplive.co.kr/" + encodeURIComponent(broadcastId) }
    });
    liveStatusCache.set(broadcastId, { cacheTime: Date.now(), status });
    scheduleChannelRegistrySave();
    return { name, ...status };
  } catch {
    return null;
  }
}

async function querySoopLiveStatus(name, force = false) {
  const channel = await discoverSoopChannel(name);
  if (!channel) {
    const searchedStatus = await searchSoopLiveStatus(name);
    return searchedStatus || { name, available: false, isLive: false };
  }
  const cached = liveStatusCache.get(channel.broadcastId);
  if (!force && cached && Date.now() - cached.cacheTime < LIVE_CACHE_MS) return { name, ...cached.status };
  try {
    const response = await fetchWithRetry(SOOP_STATION_API + "/" + encodeURIComponent(channel.broadcastId) + "/station", {
      headers: {
        "User-Agent": "Mozilla/5.0 elo-kitten live-status",
        "Accept": "application/json",
        "Referer": "https://ch.sooplive.co.kr/"
      }
    });
    if (!response.ok) throw new Error("SOOP status " + response.status);
    const data = await response.json();
    const broad = data?.broad || null;
    const broadNo = String(broad?.broad_no || broad?.bno || "");
    const acceptedNames = allowedSoopNames(name);
    const stationNames = [
      data?.station?.station_name,
      data?.station?.user_nick
    ].map(normalizeSoopName).filter(Boolean);
    const pinnedBroadcastId = pinnedBroadcastIdFor(name);
    const usesPinnedChannel = Boolean(pinnedBroadcastId) && pinnedBroadcastId === channel.broadcastId;
    if (!usesPinnedChannel && stationNames.length && !stationNames.some((stationName) => acceptedNames.includes(stationName))) {
      const key = normalizePlayerName(name);
      channelRegistry[key] = null;
      channelCache.delete(key);
      liveStatusCache.delete(channel.broadcastId);
      scheduleChannelRegistrySave();
      // 이미 연결된 방송국이 다른 사람으로 확인된 경우, 이름이 비슷한 방송을
      // 다시 검색해 LIVE로 표시하지 않습니다.
      return { name, available: false, isLive: false };
    }
    const status = {
      available: true,
      isLive: Boolean(broadNo),
      broadcastId: channel.broadcastId,
      broadcastUrl: broadNo
        ? "https://play.sooplive.co.kr/" + encodeURIComponent(channel.broadcastId) + "/" + encodeURIComponent(broadNo)
        : channel.broadcastUrl,
      title: String(broad?.broad_title || broad?.title || ""),
      viewerCount: Number(broad?.current_sum_viewer || broad?.current_viewer || broad?.viewer_count || 0),
      thumbnail: broadNo ? "https://liveimg.sooplive.co.kr/m/" + encodeURIComponent(broadNo) : "",
      profileImage: String(data?.profile_image || "")
    };
    liveStatusCache.set(channel.broadcastId, { cacheTime: Date.now(), status });
    return { name, ...status };
  } catch {
    // 등록된 방송국 상태를 확인하지 못했을 때도 이름 유사 검색 결과를 사용하지 않습니다.
    return {
      name,
      available: false,
      isLive: false,
      broadcastId: channel.broadcastId,
      broadcastUrl: channel.broadcastUrl
    };
  }
}

async function fetchSoopLiveStatus(name, force = false) {
  const key = normalizePlayerName(name);
  const cached = liveNameCache.get(key);
  if (!force && cached && Date.now() - cached.cacheTime < LIVE_CACHE_MS) {
    return { ...cached.status, name };
  }
  if (liveStatusPromises.has(key)) return liveStatusPromises.get(key);
  const promise = querySoopLiveStatus(name, force)
    .then((status) => {
      liveNameCache.set(key, { cacheTime: Date.now(), status });
      return status;
    })
    .catch((error) => {
      if (cached?.status) return { ...cached.status, name, stale: true };
      throw error;
    });
  liveStatusPromises.set(key, promise);
  try {
    return await promise;
  } finally {
    liveStatusPromises.delete(key);
  }
}

function sharedLiveStatuses(names) {
  return [...new Set((names || []).map((name) => String(name || "").trim()).filter(Boolean))]
    .slice(0, 200)
    .map((name) => {
      const cached = liveNameCache.get(normalizePlayerName(name));
      if (!cached) return null;
      return { ...cached.status, name, sharedAt: new Date(cached.cacheTime).toISOString() };
    })
    .filter(Boolean);
}

function setupLiveStatusSharing(socketServer) {
  socketServer.on("connection", (socket) => {
    socket.on("live:subscribe", (payload = {}) => {
      const statuses = sharedLiveStatuses(Array.isArray(payload.names) ? payload.names : []);
      if (!statuses.length) return;
      socket.emit("live:statuses", {
        statuses,
        cacheSeconds: Math.round(LIVE_CACHE_MS / 1000),
        updatedAt: new Date().toISOString()
      });
    });
  });
}

function compactDate(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 8 ? digits.slice(0, 8) : "";
}

function matchupFromMenResult(result, main, opponent) {
  const row = result.opponents?.[0];
  const matches = row?.matches || [];
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 90);
  const recent = matches.filter((match) => {
    const date = compactDate(match.date);
    if (!date) return false;
    return new Date(date.slice(0, 4) + "-" + date.slice(4, 6) + "-" + date.slice(6, 8) + "T00:00:00+09:00") >= cutoff;
  });
  const recentWins = recent.filter((match) => match.winner === main).length;
  const recentLosses = recent.filter((match) => match.loser === main).length;
  const latest = compactDate(matches[0]?.date);
  return {
    main,
    opponent,
    total: [row?.wins || 0, row?.losses || 0],
    recent: [recentWins, recentLosses],
    lastPlayed: latest ? latest.slice(0, 4) + "." + latest.slice(4, 6) + "." + latest.slice(6, 8) : "경기 없음",
    maps: matches.slice(0, 6).map((match) => ({ map: match.map, result: match.winner === main ? "승" : "패", date: String(match.date || "").slice(5) }))
  };
}

function universityApiPlayerId(player) {
  return String(player?.profileUrl || "").match(/\/players\/(\d+)(?:[/?#]|$)/i)?.[1] || "";
}

async function loadUniversityApiCollegeMembers(university) {
  const key = normalizeName(university);
  const cached = universityApiMembersCache.get(key);
  if (cached && Date.now() - cached.cacheTime < CACHE_MS * 10) return cached.members;
  if (universityApiMembersPromises.has(key)) return universityApiMembersPromises.get(key);
  const task = (async () => {
    let colleges = universityApiCollegesCache;
    if (!colleges || Date.now() - colleges.cacheTime >= CACHE_MS * 10) {
      if (!universityApiCollegesPromise) {
        universityApiCollegesPromise = fetchEloApi("/colleges").then((items) => {
          if (!Array.isArray(items)) throw new Error("ELOBoard 대학 목록 형식이 올바르지 않습니다.");
          universityApiCollegesCache = { cacheTime: Date.now(), items };
          return universityApiCollegesCache;
        }).finally(() => { universityApiCollegesPromise = null; });
      }
      colleges = await universityApiCollegesPromise;
    }
    const college = colleges.items.find((item) => normalizeName(item.name) === key);
    if (!college?.id) return [];
    const detail = await fetchEloApi("/colleges/" + encodeURIComponent(college.id));
    const members = Array.isArray(detail?.members) ? detail.members : [];
    universityApiMembersCache.set(key, { cacheTime: Date.now(), members });
    return members;
  })();
  universityApiMembersPromises.set(key, task);
  try { return await task; }
  finally { universityApiMembersPromises.delete(key); }
}

function universityExactApiPlayer(candidates, player, names) {
  for (const name of names) {
    const exact = candidates.filter((item) => normalizeName(item.name) === normalizeName(name));
    if (exact.length === 1) return exact[0];
    const division = exact.filter((item) => item.division === player.division);
    if (division.length === 1) return division[0];
  }
  return null;
}

async function resolveUniversityApiPlayers(players, university) {
  if (players.every((player) => universityApiPlayerId(player))) return players;
  let members = [];
  try { members = await loadUniversityApiCollegeMembers(university); }
  catch (error) { console.warn("ELOBoard college member lookup unavailable:", error.message); }
  return mapConcurrent(players, 4, async (player) => {
    if (universityApiPlayerId(player)) return player;
    const menRecord = player.division === "men" ? menBroadcastRecord(player.name) : null;
    const names = [...new Set([player.realName, menRecord?.realName, player.name]
      .map((value) => String(value || "").trim()).filter(Boolean))];
    const cacheKey = player.division + ":" + normalizeName(names[0]);
    const cached = universityApiPlayerIdsCache.get(cacheKey);
    let id = cached && Date.now() - cached.cacheTime < CACHE_MS * 10 ? cached.id : "";
    let apiName = id ? cached.apiName : "";
    if (!id) {
      const member = universityExactApiPlayer(members, player, names);
      id = String(member?.player_id || "");
      apiName = String(member?.name || "");
      for (const name of !id ? names : []) {
        try {
          const found = await fetchEloApi("/players", { q: name });
          const match = universityExactApiPlayer(Array.isArray(found) ? found : [], player, [name]);
          id = String(match?.id || "");
          apiName = String(match?.name || "");
          if (id) break;
        } catch (error) {
          console.warn("ELOBoard player ID lookup unavailable:", error.message);
          break;
        }
      }
      if (id) universityApiPlayerIdsCache.set(cacheKey, { id, apiName, cacheTime: Date.now() });
    }
    return id ? { ...player, profileUrl: apiPlayerUrl(id), apiName } : player;
  });
}

async function fetchUniversityRecentMatches(playerId) {
  const matches = [];
  const seen = new Set();
  const cutoffKey = koreaDateKey(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const limit = 200;
  for (let offset = 0; ; offset += limit) {
    const page = await fetchEloApi("/matches", { player_id: playerId, limit, offset });
    if (!Array.isArray(page)) throw new Error("ELOBoard 경기 목록 응답 형식이 올바르지 않습니다.");
    let added = 0;
    for (const match of page) {
      const key = String(match.id || JSON.stringify(match));
      if (seen.has(key)) continue;
      seen.add(key);
      added += 1;
      if (String(match.played_on || "") >= cutoffKey) matches.push(match);
    }
    if (page.length < limit) return matches;
    if (!added) throw new Error("ELOBoard 경기 페이지가 반복됩니다.");
    // API 경기 목록은 최신순입니다. 90일보다 오래된 페이지 뒤는 읽지 않습니다.
    if (page.every((match) => String(match.played_on || "") < cutoffKey)) return matches;
  }
}

async function loadUniversityPlayerStats(playerId) {
  const cached = universityPlayerStatsCache.get(playerId);
  if (cached && Date.now() - cached.cacheTime < CACHE_MS) return cached.data;
  if (universityPlayerStatsPromises.has(playerId)) return universityPlayerStatsPromises.get(playerId);
  const task = fetchUniversityRecentMatches(playerId).then((matches) => {
    const data = { matches: apiMatchRows(matches, playerId) };
    universityPlayerStatsCache.set(playerId, { cacheTime: Date.now(), data });
    if (universityPlayerStatsCache.size > 120) universityPlayerStatsCache.delete(universityPlayerStatsCache.keys().next().value);
    return data;
  });
  universityPlayerStatsPromises.set(playerId, task);
  try { return await task; }
  finally { universityPlayerStatsPromises.delete(playerId); }
}

async function loadUniversityTargetRival(playerId, opponent) {
  const key = playerId + ":" + (universityApiPlayerId(opponent) || normalizeName(opponent.name));
  const cached = universityTargetRivalsCache.get(key);
  if (cached && Date.now() - cached.cacheTime < CACHE_MS) return cached.rival;
  if (universityTargetRivalsPromises.has(key)) return universityTargetRivalsPromises.get(key);
  const queryName = opponent.apiName || opponent.realName ||
    (opponent.division === "men" ? menBroadcastRecord(opponent.name)?.realName : "") || opponent.name;
  const task = fetchEloApi("/players/" + encodeURIComponent(playerId) + "/stats/rivals", { q: queryName })
    .then((items) => {
      if (!Array.isArray(items)) throw new Error("ELOBoard 상대전적 응답 형식이 올바르지 않습니다.");
      const opponentId = universityApiPlayerId(opponent);
      const matches = items.filter((item) =>
        (opponentId && String(item.player_id || "") === opponentId) ||
        (!opponentId && normalizeName(item.name) === normalizeName(queryName)));
      const rival = matches.length ? {
        player_id: opponentId || matches[0].player_id,
        name: opponent.name,
        wins: matches.reduce((sum, item) => sum + Number(item.wins || 0), 0),
        losses: matches.reduce((sum, item) => sum + Number(item.losses || 0), 0),
        last_played_on: matches.reduce((latest, item) => String(item.last_played_on || "") > latest ? String(item.last_played_on) : latest, "")
      } : null;
      universityTargetRivalsCache.set(key, { cacheTime: Date.now(), rival });
      if (universityTargetRivalsCache.size > 300) universityTargetRivalsCache.delete(universityTargetRivalsCache.keys().next().value);
      return rival;
    });
  universityTargetRivalsPromises.set(key, task);
  try { return await task; }
  finally { universityTargetRivalsPromises.delete(key); }
}

function universityPairRecord(stats, playerA, playerB) {
  const opponentId = universityApiPlayerId(playerB);
  const opponentKey = normalizeName(playerB.name);
  const rival = stats.rivals.find((item) =>
    (opponentId && String(item.player_id || "") === opponentId) || normalizeName(item.name) === opponentKey);
  const directRows = stats.matches.filter((row) =>
    (opponentId && String(row.opponentId || "") === opponentId) || normalizeName(row.opponent) === opponentKey)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  if (!rival && directRows.length) throw new Error("상대 전체 전적 확인 필요");
  const latest = directRows[0]?.date || rival?.last_played_on || "";
  return {
    main: playerA.name,
    opponent: playerB.name,
    total: rival ? [Number(rival.wins || 0), Number(rival.losses || 0)] : matchupTally(directRows),
    recent: matchupTally(directRows),
    lastPlayed: latest ? String(latest).replace(/-/g, ".") : "경기 없음",
    maps: directRows.slice(0, 6).map((row) => ({ map: row.map || "-", result: matchupResult(row), date: matchupDateText(row.date) }))
  };
}

async function fetchUniversityPair(pair, summaryOnly = false) {
  try {
    const playerId = universityApiPlayerId(pair.playerA);
    if (summaryOnly && !playerId) return {
      tier: pair.tier, playerA: pair.playerA, playerB: pair.playerB,
      total: [0, 0], recent: [0, 0], lastPlayed: "조회 중", maps: [], pending: true
    };
    let record;
    if (playerId) {
      try {
        const [rival, recent] = await Promise.all([
          loadUniversityTargetRival(playerId, pair.playerB),
          summaryOnly ? Promise.resolve({ matches: [] }) : loadUniversityPlayerStats(playerId)
        ]);
        const stats = { rivals: rival ? [rival] : [], matches: recent.matches };
        record = universityPairRecord(stats, pair.playerA, pair.playerB);
      } catch {
        const opponentId = universityApiPlayerId(pair.playerB);
        if (opponentId) {
          const official = await fetchPublicRivalById(playerId, opponentId);
          if (!official) throw new Error("ELOBoard 상대 선수 확인에 실패했습니다.");
          record = {
            main: pair.playerA.name, opponent: pair.playerB.name,
            sourceOpponentName: official.opponentName,
            total: [official.overall.wins, official.overall.losses],
            recent: official.recent90 ? [official.recent90.wins, official.recent90.losses] : [0, 0],
            recentPartial: !official.recent90,
            lastPlayed: official.recentMatches[0]?.date?.replace(/-/g, ".") || "경기 없음",
            maps: official.recentMatches.slice(0, 6).map((row) => ({
              map: row.map || "-", result: row.result, date: matchupDateText(row.date)
            }))
          };
        } else if (summaryOnly) throw new Error("전체 전적 확인 중");
        else record = await fetchMatchup(pair.playerA.name, pair.playerB.name);
      }
    } else {
      record = await fetchMatchup(pair.playerA.name, pair.playerB.name);
    }
    return { tier: pair.tier, playerA: pair.playerA, playerB: pair.playerB, ...record };
  } catch (error) {
    if (summaryOnly) return {
      tier: pair.tier, playerA: pair.playerA, playerB: pair.playerB,
      total: [0, 0], recent: [0, 0], lastPlayed: "조회 중", maps: [], pending: true
    };
    // 새 ELOBoard로 아직 이전되지 않은 선수가 있어도 전체 대학대결을 실패시키지 않습니다.
    return {
      tier: pair.tier, playerA: pair.playerA, playerB: pair.playerB,
      main: pair.playerA.name, opponent: pair.playerB.name,
      total: [0, 0], recent: [0, 0], lastPlayed: "전적 미확인", maps: [], unavailable: true
    };
  }
}

async function mapConcurrent(items, limit, mapper) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await mapper(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

function tallyRows(rows, key) {
  const wins = rows.reduce((sum, row) => sum + row[key][0], 0);
  const losses = rows.reduce((sum, row) => sum + row[key][1], 0);
  const games = wins + losses;
  return { wins, losses, games, rate: games ? Math.round(wins / games * 1000) / 10 : 0 };
}

function buildUniversityPairs(rosterA, rosterB) {
  return rosterA.flatMap((playerA) => rosterB
    .filter((playerB) => playerB.tier === playerA.tier && playerB.name !== playerA.name)
    .map((playerB) => ({ tier: playerA.tier, playerA, playerB })));
}
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 100000) reject(new Error("요청이 너무 큽니다."));
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body || "{}")); }
      catch { reject(new Error("잘못된 요청입니다.")); }
    });
    req.on("error", reject);
  });
}

const cctvStreamCache = new Map();
const cctvInflight = new Map();
const cctvProxyTokens = new Map();
const cctvProxyUrlTokens = new Map();
const cctvRemoteCache = new Map();
const cctvRemoteInflight = new Map();
const cctvActiveStreams = new Map();
const cctvViewerSessions = new Map();
let cctvRemoteCacheBytes = 0;
let cctvMaintenanceRefreshRunning = false;

function safeCctvBj(value) {
  const bj = String(value || "").trim();
  return /^[a-zA-Z0-9_-]+$/.test(bj) ? bj : "";
}

function cctvPageUrl(bj) {
  return "https://play.sooplive.com/" + encodeURIComponent(bj);
}

function execYtdlpCommand(command, args) {
  return new Promise((resolve, reject) => {
    execFile(command.file, [...command.args, ...args], { windowsHide: true, maxBuffer: 32 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) return reject(new Error(String(stderr || error.message || "").trim()));
      resolve(String(stdout || "").trim());
    });
  });
}

async function runYtdlp(args) {
  const commands = [
    fs.existsSync(BUNDLED_YT_DLP) ? { file: BUNDLED_YT_DLP, args: [] } : null,
    process.env.YT_DLP_PATH ? { file: process.env.YT_DLP_PATH, args: [] } : null,
    { file: "yt-dlp", args: [] },
    { file: "python3", args: ["-m", "yt_dlp"] },
    { file: "python", args: ["-m", "yt_dlp"] },
    { file: "py", args: ["-m", "yt_dlp"] }
  ].filter(Boolean);

  const errors = [];
  for (const command of commands) {
    try {
      return await execYtdlpCommand(command, args);
    } catch (error) {
      const message = String(error.message || error || "");
      errors.push(`${command.file}: ${message}`);
      if (/not currently live|This channel is not currently live|offline|private|members-only|login required|No video formats/i.test(message)) {
        throw new Error(message);
      }
    }
  }
  throw new Error("yt-dlp 실행 파일을 찾지 못했습니다. npm start가 vendor/yt-dlp 설치를 먼저 완료해야 합니다. " + errors.join(" | "));
}

function cctvFormats(info) {
  return (info.formats || [])
    .map((format) => ({
      id: String(format.format_id || ""),
      height: Number(format.height || 0),
      width: Number(format.width || 0),
      tbr: Number(format.tbr || 0),
      fps: Number(format.fps || 0),
      vcodec: String(format.vcodec || ""),
      resolution: String(format.resolution || ""),
      upstreamUrl: String(format.url || "")
    }))
    .filter((format) => format.height > 0 && format.vcodec !== "none")
    .sort((a, b) => (a.height - b.height) || (a.tbr - b.tbr));
}

function cctvPublicMeta(format) {
  if (!format) return null;
  const { upstreamUrl, ...meta } = format;
  return meta;
}

function cctvLow(formats) {
  const low = formats.filter((format) => format.height <= 360);
  return low.length ? low[low.length - 1] : formats[0] || null;
}

function cctvHigh(formats) {
  return formats[formats.length - 1] || null;
}

async function cctvDirectUrl(bj, formatId, fallback) {
  const output = await runYtdlp(["-g", "--no-playlist", "-f", formatId || fallback, cctvPageUrl(bj)]);
  const urls = output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!urls.length) throw new Error("스트림 URL을 찾지 못했습니다.");
  return urls[0];
}

function cctvFresh(entry) {
  return entry && Date.now() - entry.refreshedAt < CCTV_STREAM_CACHE_MS;
}

function cctvUsableStale(entry) {
  return entry && Date.now() - entry.refreshedAt < CCTV_STALE_CACHE_MS;
}

async function refreshCctvStream(bj) {
  const running = cctvInflight.get(bj);
  if (running) return running;
  const task = (async () => {
    const raw = await runYtdlp(["-J", "--no-playlist", cctvPageUrl(bj)]);
    const info = JSON.parse(raw);
    const formats = cctvFormats(info);
    const lowMeta = cctvLow(formats);
    const highMeta = cctvHigh(formats);
    if (!lowMeta && !highMeta) throw new Error("재생 가능한 화질을 찾지 못했습니다.");
    const selectedLow = lowMeta || highMeta;
    const selectedHigh = highMeta || lowMeta;
    const [lowUpstream, highUpstream] = await Promise.all([
      selectedLow.upstreamUrl || cctvDirectUrl(bj, selectedLow.id, "worst"),
      selectedHigh.upstreamUrl || cctvDirectUrl(bj, selectedHigh.id, "best")
    ]);
    const entry = {
      bj,
      title: info.title || bj,
      thumbnail: info.thumbnail || "",
      lowMeta: cctvPublicMeta(selectedLow),
      highMeta: cctvPublicMeta(selectedHigh),
      lowUpstream,
      highUpstream,
      refreshedAt: Date.now()
    };
    cctvStreamCache.set(bj, entry);
    return entry;
  })();
  cctvInflight.set(bj, task);
  try {
    return await task;
  } finally {
    cctvInflight.delete(bj);
  }
}

async function getCctvStream(bj, allowStale = false) {
  const entry = cctvStreamCache.get(bj);
  if (cctvFresh(entry)) return entry;
  if (allowStale && cctvUsableStale(entry)) return entry;
  return refreshCctvStream(bj);
}

function cctvPayload(entry) {
  return {
    ok: true,
    bj: entry.bj,
    title: entry.title,
    thumbnail: entry.thumbnail,
    lowMeta: entry.lowMeta,
    highMeta: entry.highMeta,
    lowUrl: "/cctv/stream/" + encodeURIComponent(entry.bj) + "/low/master.m3u8",
    highUrl: "/cctv/stream/" + encodeURIComponent(entry.bj) + "/high/master.m3u8",
    refreshedAt: entry.refreshedAt
  };
}

function cctvToken(remoteUrl, context = null) {
  const url = new URL(remoteUrl);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("bad protocol");
  const existingToken = cctvProxyUrlTokens.get(url.href);
  const existing = existingToken ? cctvProxyTokens.get(existingToken) : null;
  if (existing && existing.expiresAt > Date.now() + 60 * 1000) {
    existing.expiresAt = Date.now() + CCTV_PROXY_TOKEN_MS;
    if (context?.bj) existing.bj = context.bj;
    if (context?.mode) existing.mode = context.mode;
    return "/cctv/proxy/" + existingToken;
  }
  const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
  cctvProxyTokens.set(token, {
    url: url.href,
    expiresAt: Date.now() + CCTV_PROXY_TOKEN_MS,
    bj: context?.bj || "",
    mode: context?.mode || ""
  });
  cctvProxyUrlTokens.set(url.href, token);
  return "/cctv/proxy/" + token;
}

function cleanupCctvTokens() {
  const now = Date.now();
  for (const [token, item] of cctvProxyTokens) {
    if (!item || item.expiresAt < now) {
      cctvProxyTokens.delete(token);
      if (item?.url && cctvProxyUrlTokens.get(item.url) === token) cctvProxyUrlTokens.delete(item.url);
    }
  }
}

function rewriteCctvM3u8(text, baseUrl, context = null) {
  cleanupCctvTokens();
  return String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).map((rawLine) => {
    const line = String(rawLine || "").trim();
    if (!line) return "";
    const rewritten = line.replace(/URI="([^"]+)"/g, (_, uri) => {
      try {
        return 'URI="' + cctvToken(new URL(uri, baseUrl).href, context) + '"';
      } catch {
        return 'URI="' + uri + '"';
      }
    });
    if (rewritten.startsWith("#")) return rewritten;
    try {
      return cctvToken(new URL(rewritten, baseUrl).href, context);
    } catch {
      return rewritten;
    }
  }).join("\n");
}

function markCctvActive(bj, mode) {
  if (!bj) return;
  cctvActiveStreams.set(bj, { bj, mode: mode || "low", lastAccess: Date.now() });
}

function safeCctvSessionId(value) {
  const sessionId = String(value || "").trim();
  return /^[a-zA-Z0-9_-]{8,100}$/.test(sessionId) ? sessionId : "";
}

function cleanCctvSessionBroadcastIds(values) {
  return [...new Set((Array.isArray(values) ? values : [])
    .map(safeCctvBj)
    .filter(Boolean))]
    .slice(0, 32);
}

function cleanupCctvViewerSessions() {
  const now = Date.now();
  for (const [sessionId, session] of cctvViewerSessions) {
    if (!session || now - session.lastSeen > CCTV_VIEWER_SESSION_MS) cctvViewerSessions.delete(sessionId);
  }
}

function cctvSessionUsesBj(bj) {
  cleanupCctvViewerSessions();
  for (const session of cctvViewerSessions.values()) {
    if (session.broadcastIds.has(bj)) return true;
  }
  return false;
}

function updateCctvViewerSession(sessionId, broadcastIds) {
  const cleanedSessionId = safeCctvSessionId(sessionId);
  if (!cleanedSessionId) return null;
  const ids = cleanCctvSessionBroadcastIds(broadcastIds);
  const session = {
    sessionId: cleanedSessionId,
    broadcastIds: new Set(ids),
    lastSeen: Date.now()
  };
  cctvViewerSessions.set(cleanedSessionId, session);
  ids.forEach((bj) => markCctvActive(bj, "low"));
  return session;
}

function closeCctvViewerSession(sessionId) {
  const cleanedSessionId = safeCctvSessionId(sessionId);
  if (!cleanedSessionId) return false;
  const session = cctvViewerSessions.get(cleanedSessionId);
  cctvViewerSessions.delete(cleanedSessionId);
  if (session) {
    for (const bj of session.broadcastIds) {
      if (!cctvSessionUsesBj(bj)) cctvActiveStreams.delete(bj);
    }
  }
  return Boolean(session);
}

function cctvLooksPlaylist(remoteUrl, contentType = "") {
  let pathname = "";
  try { pathname = new URL(remoteUrl).pathname.toLowerCase(); } catch {}
  return String(contentType).toLowerCase().includes("mpegurl") || pathname.includes(".m3u8");
}

function cctvRemoteKey(remoteUrl, req) {
  return String(remoteUrl) + "\nrange:" + String(req.headers.range || "");
}

function removeCctvRemoteCache(key) {
  const existing = cctvRemoteCache.get(key);
  if (!existing) return;
  cctvRemoteCache.delete(key);
  cctvRemoteCacheBytes = Math.max(0, cctvRemoteCacheBytes - Number(existing.size || 0));
}

function cleanupCctvRemoteCache() {
  const now = Date.now();
  for (const [key, item] of cctvRemoteCache) {
    if (!item || item.expiresAt <= now) removeCctvRemoteCache(key);
  }
  while (cctvRemoteCache.size > CCTV_REMOTE_CACHE_MAX_ENTRIES || cctvRemoteCacheBytes > CCTV_REMOTE_CACHE_MAX_BYTES) {
    const oldestKey = cctvRemoteCache.keys().next().value;
    if (!oldestKey) break;
    removeCctvRemoteCache(oldestKey);
  }
}

function getCctvRemoteCache(key) {
  const item = cctvRemoteCache.get(key);
  if (!item) return null;
  if (item.expiresAt <= Date.now()) {
    removeCctvRemoteCache(key);
    return null;
  }
  cctvRemoteCache.delete(key);
  cctvRemoteCache.set(key, item);
  return item;
}

function setCctvRemoteCache(key, item) {
  if (!item?.body || item.body.length > 16 * 1024 * 1024) return;
  removeCctvRemoteCache(key);
  const stored = { ...item, size: item.body.length };
  cctvRemoteCache.set(key, stored);
  cctvRemoteCacheBytes += stored.size;
  cleanupCctvRemoteCache();
}

async function fetchCctvRemote(remoteUrl, req, force = false) {
  const key = cctvRemoteKey(remoteUrl, req);
  if (!force) {
    const cached = getCctvRemoteCache(key);
    if (cached) return cached;
    const running = cctvRemoteInflight.get(key);
    if (running) return running;
  }

  const task = (async () => {
    let lastError;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CCTV_REMOTE_TIMEOUT_MS);
      try {
        const headers = {
          "User-Agent": req.headers["user-agent"] || "Mozilla/5.0",
          "Referer": "https://play.sooplive.com/",
          "Origin": "https://play.sooplive.com",
          "Accept": "*/*"
        };
        if (req.headers.range) headers.Range = req.headers.range;
        const response = await fetch(remoteUrl, { redirect: "follow", headers, signal: controller.signal });
        const contentType = response.headers.get("content-type") || "";
        const body = Buffer.from(await response.arrayBuffer());
        const playlist = cctvLooksPlaylist(response.url || remoteUrl, contentType);
        const result = {
          ok: response.ok,
          status: response.status,
          body,
          contentType,
          finalUrl: response.url || remoteUrl,
          playlist,
          contentRange: response.headers.get("content-range") || "",
          acceptRanges: response.headers.get("accept-ranges") || ""
        };
        if (response.ok) {
          const ttl = playlist ? CCTV_PLAYLIST_CACHE_MS : CCTV_SEGMENT_CACHE_MS;
          setCctvRemoteCache(key, { ...result, expiresAt: Date.now() + ttl });
          return result;
        }
        if (attempt === 1 || (response.status < 500 && response.status !== 429)) return result;
        lastError = new Error("upstream " + response.status);
      } catch (error) {
        lastError = error;
        if (attempt === 1) throw error;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastError || new Error("cctv upstream failed");
  })();

  cctvRemoteInflight.set(key, task);
  try {
    return await task;
  } finally {
    if (cctvRemoteInflight.get(key) === task) cctvRemoteInflight.delete(key);
  }
}

async function handleCctvStream(req, res, bj, mode) {
  try {
    markCctvActive(bj, mode);
    let entry = await getCctvStream(bj, true);
    let upstreamUrl = mode === "low" ? entry.lowUpstream : entry.highUpstream;
    let upstream = await fetchCctvRemote(upstreamUrl, req);
    if (!upstream.ok) {
      entry = await refreshCctvStream(bj);
      upstreamUrl = mode === "low" ? entry.lowUpstream : entry.highUpstream;
      upstream = await fetchCctvRemote(upstreamUrl, req, true);
    }
    if (!upstream.ok) return send(res, upstream.status, "upstream " + upstream.status);
    const text = upstream.body.toString("utf8");
    return send(
      res,
      200,
      rewriteCctvM3u8(text, upstream.finalUrl || upstreamUrl, { bj, mode }),
      "application/vnd.apple.mpegurl; charset=utf-8",
      { "Cache-Control": "private, max-age=1" }
    );
  } catch (error) {
    refreshCctvStream(bj).catch((refreshError) => console.error("cctv recovery failed:", bj, refreshError.message));
    return send(res, 503, error.message || "cctv stream failed");
  }
}

async function handleCctvProxy(req, res, token) {
  cleanupCctvTokens();
  const item = cctvProxyTokens.get(String(token || ""));
  if (!item) return send(res, 404, "expired token");
  item.expiresAt = Date.now() + CCTV_PROXY_TOKEN_MS;
  markCctvActive(item.bj, item.mode);
  try {
    const upstream = await fetchCctvRemote(item.url, req);
    if (!upstream.ok) {
      if (item.bj) refreshCctvStream(item.bj).catch((error) => console.error("cctv proxy refresh failed:", item.bj, error.message));
      return send(res, upstream.status, "upstream " + upstream.status);
    }
    if (upstream.playlist) {
      const text = upstream.body.toString("utf8");
      return send(
        res,
        200,
        rewriteCctvM3u8(text, upstream.finalUrl || item.url, { bj: item.bj, mode: item.mode }),
        "application/vnd.apple.mpegurl; charset=utf-8",
        { "Cache-Control": "private, max-age=1" }
      );
    }
    const headers = {
      "Content-Type": upstream.contentType || "application/octet-stream",
      "Content-Length": upstream.body.length,
      "Cache-Control": "public, max-age=300, immutable",
      "Access-Control-Allow-Origin": "*"
    };
    if (upstream.contentRange) headers["Content-Range"] = upstream.contentRange;
    if (upstream.acceptRanges) headers["Accept-Ranges"] = upstream.acceptRanges;
    res.writeHead(upstream.status || 200, headers);
    return res.end(upstream.body);
  } catch (error) {
    if (item.bj) refreshCctvStream(item.bj).catch((refreshError) => console.error("cctv proxy recovery failed:", item.bj, refreshError.message));
    return send(res, 503, error.message || "proxy failed");
  }
}

const cctvSharedMaintenanceTimer = setInterval(() => {
  cleanupCctvTokens();
  cleanupCctvRemoteCache();
  cleanupCctvViewerSessions();
  if (cctvMaintenanceRefreshRunning) return;
  const now = Date.now();
  for (const [bj, active] of cctvActiveStreams) {
    if (!active || (now - active.lastAccess > CCTV_ACTIVE_STREAM_MS && !cctvSessionUsesBj(bj))) {
      cctvActiveStreams.delete(bj);
      continue;
    }
    const entry = cctvStreamCache.get(bj);
    if (!entry || now - entry.refreshedAt >= CCTV_STREAM_CACHE_MS) {
      cctvMaintenanceRefreshRunning = true;
      refreshCctvStream(bj)
        .catch((error) => console.error("cctv active refresh failed:", bj, error.message))
        .finally(() => { cctvMaintenanceRefreshRunning = false; });
      break;
    }
  }
}, 5 * 1000);
cctvSharedMaintenanceTimer.unref?.();

function serveStatic(req, res) {
  const url = new URL(req.url, "http://localhost");
  const pathname = url.pathname === "/" ? "/tiers.html" : url.pathname;
  const file = path.normalize(path.join(PUBLIC, pathname));
  if (!file.startsWith(PUBLIC)) return send(res, 403, "Forbidden");
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, "Not found");
    const type = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "application/javascript; charset=utf-8",
      ".webp": "image/webp",
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".gif": "image/gif"
    }[path.extname(file)] || "application/octet-stream";
    const isTierProfile = file.startsWith(path.join(PUBLIC, "tier-profiles") + path.sep);
    const etag = 'W/"' + require("node:crypto").createHash("sha256").update(data).digest("base64url") + '"';
    const headers = {
      "Content-Type": type,
      "Cache-Control": isTierProfile ? "public, max-age=31536000, immutable" : "public, no-cache",
      "Access-Control-Allow-Origin": "*",
      ETag: etag,
      Vary: "Accept-Encoding"
    };
    if (["GET", "HEAD"].includes(req.method) &&
        String(req.headers["if-none-match"] || "").split(",").some(tag => tag.trim() === etag || tag.trim() === "*")) {
      res.writeHead(304, headers);
      return res.end();
    }
    if (data.length >= 1024 && /^(text\/|application\/javascript)/.test(type) && acceptsGzip(req)) {
      return zlib.gzip(data, { level: 4 }, (error, compressed) => {
        if (res.destroyed) return;
        if (!error) headers["Content-Encoding"] = "gzip";
        res.writeHead(200, headers);
        res.end(error ? data : compressed);
      });
    }
    res.writeHead(200, headers);
    res.end(data);
  });
}
function lanUrls(port) {
  const urls = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries || []) {
      if (entry.family === "IPv4" && !entry.internal) urls.push("http://" + entry.address + ":" + port);
    }
  }
  return urls;
}
const sharedStateCache = require("./shared-state-cache");
const scoreboardReads = sharedStateCache();
const cupReads = sharedStateCache();
const bracketReads = sharedStateCache();

async function sendSharedState(res, url, cache, load) {
  const result = await cache.read(tierAdmin.pool, load);
  if (url.searchParams.get("since") === String(result.version)) return send(res, 204, "");
  return send(res, 200, JSON.stringify(result), "application/json; charset=utf-8");
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/solo" || url.pathname.startsWith("/solo/")) return soloArchive.handle(req, res);
  if (starwave && (url.pathname === "/starwave" || url.pathname.startsWith("/starwave/"))) return starwave.handle(req,res);
  const isCctvOnlyPath = /^\/cctv(?:\.(?:html|css|js)|\/)/.test(url.pathname) ||
    url.pathname === "/api/cctv" ||
    url.pathname.startsWith("/api/cctv/");
  if (!CCTV_LOCAL_MODE && isCctvOnlyPath) {
    return send(res, 404, "Not found");
  }
  if (url.pathname === "/healthz" && req.method === "GET") {
    return send(res, 200, JSON.stringify({
      ok: true,
      uptimeSeconds: Math.floor(process.uptime()),
      storage: tierAdmin.storageStatus
    }), "application/json; charset=utf-8");
  }
  if (req.method === "OPTIONS") return send(res, 204, "");
  if (url.pathname === "/api/cctv/session" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const session = updateCctvViewerSession(body.sessionId, body.broadcastIds);
      if (!session) return send(res, 400, JSON.stringify({ ok: false, error: "잘못된 CCTV 접속 정보입니다." }), "application/json; charset=utf-8");
      const sharedBroadcastIds = [...session.broadcastIds].filter((bj) => cctvUsableStale(cctvStreamCache.get(bj)));
      return send(res, 200, JSON.stringify({
        ok: true,
        sessionId: session.sessionId,
        sharedBroadcastIds,
        activeViewers: cctvViewerSessions.size
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 400, JSON.stringify({ ok: false, error: error.message || "CCTV 접속 정보를 저장하지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/cctv/session/close" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      closeCctvViewerSession(body.sessionId);
      return send(res, 200, JSON.stringify({ ok: true }), "application/json; charset=utf-8");
    } catch {
      return send(res, 200, JSON.stringify({ ok: true }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname.startsWith("/api/cctv/bootstrap/") && req.method === "GET") {
    const bj = safeCctvBj(decodeURIComponent(url.pathname.split("/").pop() || ""));
    if (!bj) return send(res, 400, JSON.stringify({ ok: false, error: "잘못된 방송 ID입니다." }), "application/json; charset=utf-8");
    try {
      const entry = await getCctvStream(bj);
      return send(res, 200, JSON.stringify(cctvPayload(entry)), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 500, JSON.stringify({ ok: false, error: error.message || "방송 정보를 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname.startsWith("/api/cctv/high/") && req.method === "GET") {
    const bj = safeCctvBj(decodeURIComponent(url.pathname.split("/").pop() || ""));
    if (!bj) return send(res, 400, JSON.stringify({ ok: false, error: "잘못된 방송 ID입니다." }), "application/json; charset=utf-8");
    try {
      const entry = await getCctvStream(bj, true);
      return send(res, 200, JSON.stringify(cctvPayload(entry)), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 500, JSON.stringify({ ok: false, error: error.message || "방송 정보를 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  {
    const streamMatch = url.pathname.match(/^\/cctv\/stream\/([a-zA-Z0-9_-]+)\/(low|high)\/master\.m3u8$/);
    if (streamMatch && req.method === "GET") {
      return handleCctvStream(req, res, streamMatch[1], streamMatch[2]);
    }
  }
  {
    const proxyMatch = url.pathname.match(/^\/cctv\/proxy\/([a-zA-Z0-9]+)$/);
    if (proxyMatch && req.method === "GET") {
      return handleCctvProxy(req, res, proxyMatch[1]);
    }
  }
  if (url.pathname === "/api/scoreboard-state" && req.method === "GET") {
    try {
      return send(
        res,
        200,
        JSON.stringify(await scoreboardReads.read(tierAdmin.pool, loadScoreboardState)),
        "application/json; charset=utf-8",
        { "Cache-Control": "no-store" }
      );
    } catch (error) {
      return send(res, 500, JSON.stringify({ error: error.message || "공용 스코어보드를 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/scoreboard-state" && req.method === "PUT") {
    try {
      const body = await readJsonBody(req);
      if (!body.state || typeof body.state !== "object" || Array.isArray(body.state)) {
        return send(res, 400, JSON.stringify({ error: "저장할 스코어보드 정보가 올바르지 않습니다." }), "application/json; charset=utf-8");
      }
      return send(
        res,
        200,
        JSON.stringify(await scoreboardReads.write(() => saveScoreboardState(body.state))),
        "application/json; charset=utf-8",
        { "Cache-Control": "no-store" }
      );
    } catch (error) {
      return send(res, 500, JSON.stringify({ error: error.message || "공용 스코어보드를 저장하지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/new-dream-cup") {
    return require("./new-dream-cup-store")(req, res, url, tierAdmin, requestIsSameOrigin, ensureScoreboardStateTable, send);
  }
  if (url.pathname === "/api/jungman-cup-state" && req.method === "GET") {
    try {
      return await sendSharedState(res, url, cupReads, loadJungmanCupState);
    } catch (error) {
      return send(res, 500, JSON.stringify({ error: error.message || "공용 중만컵 정보를 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/tournament-bracket-state" && req.method === "GET") {
    try {
      return await sendSharedState(res, url, bracketReads, loadTournamentBracketState);
    } catch (error) {
      return send(res, 500, JSON.stringify({ error: error.message || "대진표를 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/tournament-bracket-state" && req.method === "PUT") {
    try {
      const body = await readJsonBody(req);
      if (!body.state || typeof body.state !== "object" || Array.isArray(body.state) ||
          !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 0) {
        return send(res, 400, JSON.stringify({ error: "저장할 대진표 정보가 올바르지 않습니다." }), "application/json; charset=utf-8");
      }
      const saved = await bracketReads.write(() => saveTournamentBracketState(body.state, body.expectedVersion));
      if (!saved) return send(res, 409, JSON.stringify({ error: "다른 화면에서 대진표를 먼저 수정했습니다." }), "application/json; charset=utf-8");
      return send(res, 200, JSON.stringify(saved), "application/json; charset=utf-8", { "Cache-Control": "no-store" });
    } catch (error) {
      return send(res, 500, JSON.stringify({ error: error.message || "대진표를 저장하지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/jungman-cup-state" && req.method === "PUT") {
    try {
      const body = await readJsonBody(req);
      if (!body.state || typeof body.state !== "object" || Array.isArray(body.state)) {
        return send(res, 400, JSON.stringify({ error: "저장할 중만컵 정보가 올바르지 않습니다." }), "application/json; charset=utf-8");
      }
      return send(res, 200, JSON.stringify(await cupReads.write(() => saveJungmanCupState(body.state))), "application/json; charset=utf-8", { "Cache-Control": "no-store" });
    } catch (error) {
      return send(res, 500, JSON.stringify({ error: error.message || "공용 중만컵 정보를 저장하지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/soop-vote-rankings" && req.method === "GET") {
    try {
      const payload = await loadSoopVoteRankings(url.searchParams.get("refresh") === "1");
      return send(res, 200, JSON.stringify(payload), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({
        error: error.message || "실시간 투표 데이터를 불러오지 못했습니다."
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/spawn-diary" && req.method === "GET") {
    if (!tierAdmin.pool) {
      return send(res, 503, JSON.stringify({
        error: "스폰일지 저장소가 연결되지 않았습니다."
      }), "application/json; charset=utf-8");
    }
    try {
      await ensureSpawnDiaryStorage();
      // 저장된 이아깽 12월 2일 전적 중 스폰일지 누락분만 1회 보충합니다.
      // 완료 표식으로 재실행·중복 등록을 막고 ELOBoard를 다시 요청하지 않습니다.
      const storedIakkangProfile = await loadStoredIakkangProfile();
      if (storedIakkangProfile) {
        await syncSpawnDiaryNow(AUTO_PLAYER_NAME, storedIakkangProfile, "2026-12-02");
      }
      const result = await tierAdmin.pool.query(`
        SELECT id, match_date, game_format, opponent, tier, opponent_race,
          map_name, result, opponent_build, my_build, feedback, reflection,
          keywords, replay_number, source_position, source_sheet_id, source_row
        FROM spawn_diary_entries
        ORDER BY
          match_date DESC NULLS LAST,
          CASE WHEN source_sheet_id = 'record-search-manual' THEN 0
            WHEN source_sheet_id = 'eloboard-auto' THEN 1 ELSE 2 END ASC,
          CASE WHEN source_sheet_id = 'record-search-manual' THEN
            source_row - (COALESCE(NULLIF(substring(keywords FROM '([0-9]+)세트'), '')::int, 1) - 1)
          END DESC NULLS LAST,
          CASE WHEN source_sheet_id = 'record-search-manual' THEN
            COALESCE(NULLIF(substring(keywords FROM '([0-9]+)세트'), '')::int, 1)
          END DESC NULLS LAST,
          CASE WHEN source_sheet_id = 'eloboard-auto' THEN source_position END ASC NULLS LAST,
          CASE WHEN source_sheet_id IS DISTINCT FROM 'eloboard-auto'
            AND source_sheet_id IS DISTINCT FROM 'record-search-manual' THEN source_row END DESC NULLS LAST,
          id DESC
      `);
      const rosterTiers = diaryRosterTierMap();
      return sendRecordJson(res, JSON.stringify({
        entries: result.rows.map((entry) => ({
          ...entry,
          tier: diaryTierLabel(entry.tier) || diaryRosterTier(entry.opponent, rosterTiers) || "미정",
          opponent_race: diaryRaceLabel(entry.opponent_race)
        })),
        total: result.rowCount,
        updatedAt: new Date().toISOString()
      }));
    } catch (error) {
      console.error("Spawn diary load failed:", error.code || "UNKNOWN", error.message);
      return send(res, 503, JSON.stringify({
        error: "스폰일지를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/spawn-diary-admin/status" && req.method === "GET") {
    const session = spawnDiaryAdmin.session(req);
    return send(res, 200, JSON.stringify({
      configured: spawnDiaryAdmin.configured,
      authenticated: Boolean(session),
      csrf: session?.csrf || ""
    }), "application/json; charset=utf-8");
  }
  if (url.pathname === "/api/spawn-diary-admin/login" && req.method === "POST") {
    if (!requestIsSameOrigin(req)) {
      return send(res, 403, JSON.stringify({ error: "허용되지 않은 요청입니다." }), "application/json; charset=utf-8");
    }
    try {
      const body = await readJsonBody(req);
      const result = spawnDiaryAdmin.login(req, body.password);
      if (result.error) {
        return send(res, result.status, JSON.stringify({ error: result.error }), "application/json; charset=utf-8");
      }
      return send(res, 200, JSON.stringify({
        authenticated: true,
        csrf: result.session.csrf
      }), "application/json; charset=utf-8", { "Set-Cookie": result.cookie });
    } catch (error) {
      return send(res, 400, JSON.stringify({
        error: error.message || "로그인 요청을 처리하지 못했습니다."
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/spawn-diary-admin/lock" && req.method === "POST") {
    if (!requestIsSameOrigin(req)) {
      return send(res, 403, JSON.stringify({ error: "허용되지 않은 요청입니다." }), "application/json; charset=utf-8");
    }
    const session = spawnDiaryAdmin.authorize(req);
    if (!session) {
      return send(res, 401, JSON.stringify({ error: "스폰일지 관리자 로그인이 필요합니다." }), "application/json; charset=utf-8");
    }
    try {
      const body = await readJsonBody(req);
      const result = body.action === "release"
        ? spawnDiaryAdmin.releaseLock(session)
        : (body.action === "heartbeat"
          ? spawnDiaryAdmin.heartbeatLock(session)
          : spawnDiaryAdmin.acquireLock(session));
      return send(res, result.ok ? 200 : 423, JSON.stringify(result.ok ? result : {
        ...result,
        error: "다른 관리자가 기록을 작성 중입니다. 작성이 끝난 뒤 다시 시도해 주세요."
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 400, JSON.stringify({
        error: error.message || "작성 권한을 확인하지 못했습니다."
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/admin/spawn-diary" && req.method === "POST") {
    const spawnSession = requestIsSameOrigin(req) ? spawnDiaryAdmin.authorize(req) : null;
    if (!spawnSession) {
      return send(res, 403, JSON.stringify({
        error: "스폰일지 관리자 인증이 필요합니다."
      }), "application/json; charset=utf-8");
    }
    if (!spawnDiaryAdmin.holdsLock(spawnSession)) {
      return send(res, 423, JSON.stringify({
        error: "작성 권한 시간이 만료되었습니다. 작성창을 다시 열어 주세요."
      }), "application/json; charset=utf-8");
    }
    if (!tierAdmin.pool) {
      return send(res, 503, JSON.stringify({
        error: "스폰일지 저장소가 연결되지 않았습니다."
      }), "application/json; charset=utf-8");
    }
    let client;
    try {
      const body = await readJsonBody(req);
      const clean = (value, limit) => String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, limit);
      const matchDate = clean(body.matchDate, 10);
      const gameFormat = clean(body.gameFormat, 40) || "스폰";
      const opponent = clean(body.opponent, 80);
      const resultValue = clean(body.result, 10);
      if (matchDate && !/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) {
        return send(res, 400, JSON.stringify({ error: "날짜 형식이 올바르지 않습니다." }), "application/json; charset=utf-8");
      }
      if (!opponent) {
        return send(res, 400, JSON.stringify({ error: "상대 이름을 입력해 주세요." }), "application/json; charset=utf-8");
      }
      if (!["스폰", "CK", "대학대전"].includes(gameFormat)) {
        return send(res, 400, JSON.stringify({
          error: "경기방식은 스폰, CK, 대학대전 중에서 선택해 주세요."
        }), "application/json; charset=utf-8");
      }
      if (!["", "승", "패", "미정"].includes(resultValue)) {
        return send(res, 400, JSON.stringify({ error: "전적은 승, 패, 미정 중에서 선택해 주세요." }), "application/json; charset=utf-8");
      }

      client = await tierAdmin.pool.connect();
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1)", [7310927]);
      const sourceRowResult = await client.query(
        "SELECT COALESCE(MAX(source_row), 0) + 1 AS next_row FROM spawn_diary_entries WHERE source_sheet_id = $1",
        ["site-manual"]
      );
      const insertResult = await client.query(`
        INSERT INTO spawn_diary_entries (
          match_date, game_format, opponent, tier, opponent_race, map_name,
          result, opponent_build, my_build, feedback, reflection, keywords,
          replay_number, source_sheet_id, source_row, source_url
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11, $12,
          $13, $14, $15, NULL
        )
        RETURNING id, match_date, game_format, opponent, tier, opponent_race,
          map_name, result, opponent_build, my_build, feedback, reflection,
          keywords, replay_number
      `, [
        matchDate || null,
        gameFormat,
        opponent,
        diaryTierLabel(body.tier) || null,
        diaryRaceLabel(body.opponentRace) || null,
        clean(body.mapName, 80) || null,
        resultValue || "미정",
        clean(body.opponentBuild, 300) || null,
        clean(body.myBuild, 300) || null,
        clean(body.feedback, 4000) || null,
        clean(body.reflection, 4000) || null,
        clean(body.keywords, 500) || null,
        clean(body.replayNumber, 100) || null,
        "site-manual",
        Number(sourceRowResult.rows[0].next_row)
      ]);
      await client.query("COMMIT");
      spawnDiaryAdmin.heartbeatLock(spawnSession);
      return send(res, 201, JSON.stringify({
        ok: true,
        entry: insertResult.rows[0]
      }), "application/json; charset=utf-8");
    } catch (error) {
      if (client) await client.query("ROLLBACK").catch(() => {});
      return send(res, error.statusCode || 500, JSON.stringify({
        error: error.message || "경기 기록을 저장하지 못했습니다."
      }), "application/json; charset=utf-8");
    } finally {
      client?.release();
    }
  }
  const spawnDiaryEntryMatch = url.pathname.match(/^\/api\/admin\/spawn-diary\/(\d+)$/);
  if (spawnDiaryEntryMatch && (req.method === "PUT" || req.method === "DELETE")) {
    const spawnSession = requestIsSameOrigin(req) ? spawnDiaryAdmin.authorize(req) : null;
    if (!spawnSession) {
      return send(res, 403, JSON.stringify({
        error: "스폰일지 관리자 인증이 필요합니다."
      }), "application/json; charset=utf-8");
    }
    if (!spawnDiaryAdmin.holdsLock(spawnSession)) {
      return send(res, 423, JSON.stringify({
        error: "작성 권한 시간이 만료되었습니다. 수정창을 다시 열어 주세요."
      }), "application/json; charset=utf-8");
    }
    if (!tierAdmin.pool) {
      return send(res, 503, JSON.stringify({
        error: "스폰일지 저장소가 연결되지 않았습니다."
      }), "application/json; charset=utf-8");
    }
    const entryId = Number(spawnDiaryEntryMatch[1]);
    try {
      if (req.method === "DELETE") {
        const deleteResult = await tierAdmin.pool.query(`
          WITH deleted AS (
            DELETE FROM spawn_diary_entries
            WHERE id = $1
            RETURNING id
          ), cleared_seen AS (
            DELETE FROM spawn_diary_auto_seen AS seen
            USING deleted
            WHERE seen.imported_entry_id = deleted.id
            RETURNING seen.source_key
          )
          SELECT id FROM deleted
        `, [entryId]);
        if (!deleteResult.rowCount) {
          return send(res, 404, JSON.stringify({ error: "삭제할 기록을 찾지 못했습니다." }), "application/json; charset=utf-8");
        }
        spawnDiaryAdmin.heartbeatLock(spawnSession);
        return send(res, 200, JSON.stringify({ ok: true, deletedId: entryId }), "application/json; charset=utf-8");
      }

      const body = await readJsonBody(req);
      const clean = (value, limit) => String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, limit);
      const matchDate = clean(body.matchDate, 10);
      const gameFormat = clean(body.gameFormat, 40) || "스폰";
      const opponent = clean(body.opponent, 80);
      const resultValue = clean(body.result, 10);
      if (matchDate && !/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) {
        return send(res, 400, JSON.stringify({ error: "날짜 형식이 올바르지 않습니다." }), "application/json; charset=utf-8");
      }
      if (!opponent) {
        return send(res, 400, JSON.stringify({ error: "상대 이름을 입력해 주세요." }), "application/json; charset=utf-8");
      }
      if (!["스폰", "CK", "대학대전"].includes(gameFormat)) {
        return send(res, 400, JSON.stringify({
          error: "경기방식은 스폰, CK, 대학대전 중에서 선택해 주세요."
        }), "application/json; charset=utf-8");
      }
      if (!["", "승", "패", "미정"].includes(resultValue)) {
        return send(res, 400, JSON.stringify({
          error: "전적은 승, 패, 미정 중에서 선택해 주세요."
        }), "application/json; charset=utf-8");
      }
      const updateResult = await tierAdmin.pool.query(`
        UPDATE spawn_diary_entries
        SET match_date = $1, game_format = $2, opponent = $3, tier = $4,
          opponent_race = $5, map_name = $6, result = $7, opponent_build = $8,
          my_build = $9, feedback = $10, reflection = $11, keywords = $12,
          replay_number = $13, updated_at = NOW()
        WHERE id = $14
        RETURNING id, match_date, game_format, opponent, tier, opponent_race,
          map_name, result, opponent_build, my_build, feedback, reflection,
          keywords, replay_number
      `, [
        matchDate || null,
        gameFormat,
        opponent,
        diaryTierLabel(body.tier) || null,
        diaryRaceLabel(body.opponentRace) || null,
        clean(body.mapName, 80) || null,
        resultValue || "미정",
        clean(body.opponentBuild, 300) || null,
        clean(body.myBuild, 300) || null,
        clean(body.feedback, 4000) || null,
        clean(body.reflection, 4000) || null,
        clean(body.keywords, 500) || null,
        clean(body.replayNumber, 100) || null,
        entryId
      ]);
      if (!updateResult.rowCount) {
        return send(res, 404, JSON.stringify({ error: "수정할 기록을 찾지 못했습니다." }), "application/json; charset=utf-8");
      }
      spawnDiaryAdmin.heartbeatLock(spawnSession);
      return send(res, 200, JSON.stringify({
        ok: true,
        entry: updateResult.rows[0]
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 500, JSON.stringify({
        error: error.message || "경기 기록을 변경하지 못했습니다."
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/admin/status" && req.method === "GET") {
    const session = tierAdmin.session(req);
    return send(res, 200, JSON.stringify({
      configured: tierAdmin.configured,
      authenticated: Boolean(session),
      csrf: session?.csrf || "",
      storage: tierAdmin.storageStatus
    }), "application/json; charset=utf-8");
  }
  if (url.pathname === "/api/admin/login" && req.method === "POST") {
    if (!requestIsSameOrigin(req)) {
      return send(res, 403, JSON.stringify({ error: "허용되지 않은 요청입니다." }), "application/json; charset=utf-8");
    }
    try {
      const body = await readJsonBody(req);
      const result = tierAdmin.login(req, body.password);
      if (result.error) {
        return send(res, result.status, JSON.stringify({ error: result.error }), "application/json; charset=utf-8");
      }
      return send(res, 200, JSON.stringify({
        authenticated: true,
        csrf: result.session.csrf,
        storage: tierAdmin.storageStatus
      }), "application/json; charset=utf-8", { "Set-Cookie": result.cookie });
    } catch (error) {
      return send(res, 400, JSON.stringify({ error: error.message || "로그인 요청을 처리하지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/admin/logout" && req.method === "POST") {
    if (!requestIsSameOrigin(req) || !tierAdmin.authorize(req)) {
      return send(res, 403, JSON.stringify({ error: "관리자 인증이 필요합니다." }), "application/json; charset=utf-8");
    }
    return send(res, 200, JSON.stringify({ authenticated: false }), "application/json; charset=utf-8", {
      "Set-Cookie": tierAdmin.logout(req)
    });
  }
  if (url.pathname === "/api/admin/tier-memberships" && req.method === "GET") {
    const session = tierAdmin.session(req);
    if (!session) {
      return send(res, 401, JSON.stringify({ error: "관리자 로그인이 필요합니다." }), "application/json; charset=utf-8");
    }
    return send(res, 200, JSON.stringify({
      overrides: tierAdmin.listOverrides(),
      csrf: session.csrf,
      storage: tierAdmin.storageStatus
    }), "application/json; charset=utf-8");
  }
  if (url.pathname === "/api/admin/tier-universities" && req.method === "GET") {
    if (!tierAdmin.session(req)) {
      return send(res, 401, JSON.stringify({ error: "관리자 로그인이 필요합니다." }), "application/json; charset=utf-8");
    }
    try {
      const name = String(url.searchParams.get("name") || "").trim();
      const members = tierAdmin.universityMembers(applyMenTierDisplayNames(await loadTierRoster(false)), name);
      return send(res, 200, JSON.stringify({
        name, count: members.length, players: members.map((player) => player.name)
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 502, JSON.stringify({ error: error.message || "대학 소속을 확인하지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/admin/tier-universities" && (req.method === "PUT" || req.method === "DELETE")) {
    if (!requestIsSameOrigin(req) || !tierAdmin.authorize(req)) {
      return send(res, 403, JSON.stringify({ error: "관리자 인증이 필요합니다." }), "application/json; charset=utf-8");
    }
    try {
      const body = await readJsonBody(req);
      if (!Array.isArray(body.expectedPlayers)) {
        return send(res, 400, JSON.stringify({ error: "변경 대상 선수를 다시 확인해 주세요." }), "application/json; charset=utf-8");
      }
      const sourcePlayers = await loadTierRoster(false);
      const changed = await tierAdmin.changeUniversityName(
        applyMenTierDisplayNames(sourcePlayers), body.oldName, req.method === "DELETE" ? null : body.newName,
        body.expectedCount, body.expectedPlayers
      );
      return send(res, 200, JSON.stringify({ ok: true, ...changed, storage: tierAdmin.storageStatus }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 400, JSON.stringify({
        error: error.message || "대학 이름을 변경하지 못했습니다."
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/admin/tier-players" && req.method === "POST") {
    if (!requestIsSameOrigin(req) || !tierAdmin.authorize(req)) {
      return send(res, 403, JSON.stringify({ error: "관리자 인증이 필요합니다." }), "application/json; charset=utf-8");
    }
    try {
      const body = await readJsonBody(req);
      const playerName = String(body.playerName || "").replace(/\s+/g, " ").trim().slice(0, 40);
      const sourcePlayers = await loadTierRoster(false);
      const exists = applyTierOverrides(sourcePlayers).some((player) =>
        matchesTierPlayerName(player, playerName));
      if (!playerName) {
        return send(res, 400, JSON.stringify({ error: "새 선수 이름을 입력해 주세요." }), "application/json; charset=utf-8");
      }
      if (exists) {
        return send(res, 409, JSON.stringify({ error: "이미 등록된 선수 이름입니다." }), "application/json; charset=utf-8");
      }
      const channelFromUrl = soopChannelFromHtml(String(body.broadcastId || ""));
      const override = await tierAdmin.setOverride(playerName, {
        universities: Array.isArray(body.universities) ? body.universities : [body.university],
        tier: body.tier,
        promotionLight: body.promotionLight === true,
        isCustom: true,
        isHidden: false,
        race: body.race,
        broadcastId: channelFromUrl?.broadcastId || body.broadcastId
      });
      const player = applyTierOverrides(sourcePlayers).find((item) =>
        matchesTierPlayerName(item, playerName));
      return send(res, 201, JSON.stringify({
        ok: true,
        override,
        player,
        storage: tierAdmin.storageStatus
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 400, JSON.stringify({
        error: error.message || "새 선수를 등록하지 못했습니다.",
        code: error.code || ""
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/admin/tier-players" && req.method === "DELETE") {
    if (!requestIsSameOrigin(req) || !tierAdmin.authorize(req)) {
      return send(res, 403, JSON.stringify({ error: "관리자 인증이 필요합니다." }), "application/json; charset=utf-8");
    }
    try {
      const body = await readJsonBody(req);
      const playerName = String(body.playerName || "").replace(/\s+/g, " ").trim().slice(0, 40);
      const sourcePlayers = await loadTierRoster(false);
      const currentPlayer = applyTierOverrides(sourcePlayers).find((player) =>
        matchesTierPlayerName(player, playerName)) ||
        adminPlayerSnapshot(body.playerSnapshot, playerName);
      if (!currentPlayer) {
        return send(res, 404, JSON.stringify({ error: "현재 티어 명단에서 선수를 찾지 못했습니다." }), "application/json; charset=utf-8");
      }
      if (currentPlayer.customPlayer) {
        await tierAdmin.deleteOverride(playerName);
      } else {
        await tierAdmin.setOverride(playerName, {
          universities: currentPlayer.universities,
          tier: currentPlayer.tier,
          promotionLight: Boolean(currentPlayer.promotionLight),
          isCustom: false,
          isHidden: true,
          race: currentPlayer.race,
          broadcastId: currentPlayer.broadcastId
        });
      }
      return send(res, 200, JSON.stringify({
        ok: true,
        deleted: true,
        storage: tierAdmin.storageStatus
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 400, JSON.stringify({
        error: error.message || "선수를 삭제하지 못했습니다.",
        code: error.code || ""
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/admin/tier-memberships" && (req.method === "PUT" || req.method === "DELETE")) {
    if (!requestIsSameOrigin(req) || !tierAdmin.authorize(req)) {
      return send(res, 403, JSON.stringify({ error: "관리자 인증이 필요합니다." }), "application/json; charset=utf-8");
    }
    try {
      const body = await readJsonBody(req);
      const playerName = String(body.playerName || "").trim();
      const sourcePlayers = await loadTierRoster(false);
      const currentPlayer = applyTierOverrides(sourcePlayers).find((player) =>
        matchesTierPlayerName(player, playerName)) ||
        adminPlayerSnapshot(body.playerSnapshot, playerName);
      if (!currentPlayer) {
        return send(res, 404, JSON.stringify({ error: "현재 티어 명단에서 선수를 찾지 못했습니다." }), "application/json; charset=utf-8");
      }
      if (req.method === "DELETE") {
        if (!tierAdmin.getOverride(playerName)) {
          return send(res, 409, JSON.stringify({ error: "원본 명단에서 빠진 선수입니다. 수정해 등록하거나 새로고침 후 확인해 주세요." }), "application/json; charset=utf-8");
        }
        await tierAdmin.deleteOverride(playerName);
        return send(res, 200, JSON.stringify({
          ok: true,
          reverted: true,
          storage: tierAdmin.storageStatus
        }), "application/json; charset=utf-8");
      }
      const override = await tierAdmin.setOverride(playerName, {
        universities: Array.isArray(body.universities) ? body.universities : currentPlayer.universities,
        tier: body.tier == null ? currentPlayer.tier : body.tier,
        promotionLight: body.promotionLight == null
          ? Boolean(currentPlayer.promotionLight)
          : body.promotionLight === true,
        isCustom: Boolean(currentPlayer.customPlayer),
        race: body.race == null ? currentPlayer.race : body.race,
        broadcastId: currentPlayer.broadcastId
      });
      const player = applyTierOverrides(sourcePlayers).find((item) =>
        matchesTierPlayerName(item, playerName));
      return send(res, 200, JSON.stringify({
        ok: true,
        override,
        player,
        storage: tierAdmin.storageStatus
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 400, JSON.stringify({
        error: error.message || "선수 정보를 변경하지 못했습니다.",
        code: error.code || ""
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/tiers" && req.method === "GET") {
    try {
      const force = url.searchParams.get("refresh") === "1";
      let players = await loadTierRoster(force);
      if (!force && url.searchParams.get("wait") === "1" && tierRosterPromise) {
        players = await tierRosterPromise;
      }
      const visiblePlayers = addTierCctvSources(applyTierOverrides(players));
      return send(res, 200, JSON.stringify({
        players: visiblePlayers,
        liveStatuses: sharedLiveStatuses(visiblePlayers.map((player) => player.name)),
        source: tierRosterCache?.source || UNIVERSITY_LIST_URL,
        updatedAt: new Date(tierRosterCache?.cacheTime || Date.now()).toISOString(),
        refreshing: Boolean(tierRosterPromise)
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "티어 명단을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/live-status" && (req.method === "GET" || req.method === "POST")) {
    try {
      const body = req.method === "POST" ? await readJsonBody(req) : {};
      const force = url.searchParams.get("refresh") === "1" || body.refresh === true;
      const requestedNames = Array.isArray(body.names)
        ? body.names
        : String(url.searchParams.get("names") || "").split(",");
      const names = [...new Set(requestedNames
        .map((name) => String(name || ""))
        .map((name) => name.trim())
        .filter(Boolean))];
      // 현재 티어표 전체 명단이 200명을 넘습니다. 전체 명단 조회가 400으로 막혀
      // LIVE 배지가 전부 사라지는 일을 막기 위해 티어표 규모까지 허용합니다.
      if (!names.length || names.length > 350) {
        return send(res, 400, JSON.stringify({ error: "방송 상태는 선수 1~350명까지 조회할 수 있습니다." }), "application/json; charset=utf-8");
      }
      const prioritizedNames = [...names].sort((nameA, nameB) => {
        return Number(Boolean(manualSoopAlias(nameB))) - Number(Boolean(manualSoopAlias(nameA)));
      });
      const prioritizedStatuses = await mapConcurrent(prioritizedNames, 10, (name) => fetchSoopLiveStatus(name, force));
      const statusByName = new Map(prioritizedStatuses.map((status) => [normalizePlayerName(status.name), status]));
      const statuses = names.map((name) => statusByName.get(normalizePlayerName(name)) || {
        name,
        available: false,
        isLive: false
      });
      io.emit("live:statuses", {
        statuses,
        cacheSeconds: Math.round(LIVE_CACHE_MS / 1000),
        updatedAt: new Date().toISOString()
      });
      return send(res, 200, JSON.stringify({
        statuses,
        cacheSeconds: Math.round(LIVE_CACHE_MS / 1000),
        updatedAt: new Date().toISOString()
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "방송 상태를 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/universities" && req.method === "GET") {
    try {
      const players = await loadTierBasedUniversityPlayers();
      const universities = tierBasedUniversities(players);
      return send(res, 200, JSON.stringify({ universities, source: "현재 티어표", updatedAt: new Date().toISOString() }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "대학 목록을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/universities/roster" && req.method === "GET") {
    try {
      const name = String(url.searchParams.get("name") || "").trim();
      const tierPlayers = await loadTierBasedUniversityPlayers();
      const universities = tierBasedUniversities(tierPlayers);
      if (!universities.some((item) => item.name === name)) return send(res, 400, JSON.stringify({ error: "지원하는 대학을 선택해 주세요." }), "application/json; charset=utf-8");
      const players = tierBasedUniversityRoster(tierPlayers, name);
      return send(res, 200, JSON.stringify({ university: name, players, source: "현재 티어표", updatedAt: new Date().toISOString() }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "대학 선수 명단을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/universities/tier-matchup" && req.method === "GET") {
    try {
      const universityA = String(url.searchParams.get("universityA") || "").trim();
      const universityB = String(url.searchParams.get("universityB") || "").trim();
      if (!universityA || !universityB || universityA === universityB) {
        return send(res, 400, JSON.stringify({ error: "서로 다른 두 대학을 선택해 주세요." }), "application/json; charset=utf-8");
      }
      const tierPlayers = await loadTierBasedUniversityPlayers();
      const universities = new Set(tierBasedUniversities(tierPlayers).map((item) => item.name));
      if (!universities.has(universityA) || !universities.has(universityB)) {
        return send(res, 400, JSON.stringify({ error: "현재 티어표에 없는 대학입니다." }), "application/json; charset=utf-8");
      }
      const rosterA = tierBasedUniversityRoster(tierPlayers, universityA);
      const rosterB = tierBasedUniversityRoster(tierPlayers, universityB);
      const matchups = universityTierMatchups(rosterA, rosterB);
      return send(res, 200, JSON.stringify({
        universityA, universityB, tiers: matchups.map((matchup) => matchup.tier), matchups, source: "현재 티어표"
      }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "티어 대진을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/universities/matchup" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const universityA = String(body.universityA || "").trim();
      const universityB = String(body.universityB || "").trim();
      const summaryOnly = body.summaryOnly === true;
      if (!universityA || !universityB || universityA === universityB) return send(res, 400, JSON.stringify({ error: "서로 다른 두 대학을 선택해 주세요." }), "application/json; charset=utf-8");
      const tierPlayers = await loadTierBasedUniversityPlayers();
      const universities = tierBasedUniversities(tierPlayers);
      const allowed = new Set(universities.map((item) => item.name));
      if (!allowed.has(universityA) || !allowed.has(universityB)) return send(res, 400, JSON.stringify({ error: "지원하는 대학을 선택해 주세요." }), "application/json; charset=utf-8");
      const listedA = tierBasedUniversityRoster(tierPlayers, universityA);
      const listedB = tierBasedUniversityRoster(tierPlayers, universityB);
      const rosterVersion = JSON.stringify([listedA, listedB].map((roster) => roster.map((player) =>
        [player.name, player.tier, player.race, player.profileUrl, player.realName])));
      const keyRoot = universityA + "\u0000" + universityB + "\u0000" + rosterVersion;
      const fullKey = keyRoot + "\u0000full";
      const fullCached = universityMatchupResults.get(fullKey);
      const cacheKey = summaryOnly && fullCached && Date.now() - fullCached.savedAt < 30 * 1000
        ? fullKey : keyRoot + (summaryOnly ? "\u0000summary" : "\u0000full");
      const result = await reuseShortResult(universityMatchupResults, universityMatchupRequests, cacheKey, 30 * 1000, async () => {
        const [rosterA, rosterB] = await Promise.all([
          resolveUniversityApiPlayers(listedA, universityA),
          resolveUniversityApiPlayers(listedB, universityB)
        ]);
        const pairs = buildUniversityPairs(rosterA, rosterB);
        if (pairs.length > 200) {
          const error = new Error("동일 티어 대결 조합이 200개를 초과합니다.");
          error.status = 400;
          throw error;
        }
        const partial = cacheKey.endsWith("summary");
        const rows = await mapConcurrent(pairs, 4, (pair) => fetchUniversityPair(pair, partial));
        const tierOrder = [...new Set(pairs.map((pair) => pair.tier))];
        const tiers = tierOrder.map((tier) => {
          const tierRows = rows.filter((row) => row.tier === tier);
          return { tier, pairCount: tierRows.length, total: tallyRows(tierRows, "total"), recent: tallyRows(tierRows, "recent") };
        });
        return {
          universityA, universityB, rosters: { a: rosterA, b: rosterB },
          pairCount: rows.length, partial,
          pendingPairs: rows.filter((row) => row.pending || row.unavailable).length,
          recentPartialPairs: rows.filter((row) => row.recentPartial).length,
          total: tallyRows(rows, "total"), recent: tallyRows(rows, "recent"),
          tiers, rows, source: "현재 티어표", updatedAt: new Date().toISOString()
        };
      }, 12);
      return sendRecordJson(res, JSON.stringify(result));
    } catch (error) {
      return send(res, error.status || 502, JSON.stringify({ error: error.message || "대학대결 전적을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/men/options" && req.method === "GET") {
    try {
      const options = await loadMenOptions();
      return send(res, 200, JSON.stringify({ ...options, source: ELOBOARD_API_URL, updatedAt: new Date().toISOString() }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "남성 선수 목록을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/men/records" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const filters = { startDate: String(body.startDate || "").trim(), endDate: String(body.endDate || "").trim(), player1: String(body.player1 || "").trim(), player2: String(body.player2 || "").trim(), map: String(body.map || "").trim(), memo: String(body.memo || "").trim(), inputBy: String(body.inputBy || "").trim(), proLeague: body.proLeague === true };
      if (!filters.player1 && !filters.player2 && !filters.map && !filters.memo && !filters.inputBy && !filters.startDate && !filters.endDate && !filters.proLeague) return send(res, 400, JSON.stringify({ error: "선수 또는 검색 조건을 하나 이상 선택해 주세요." }), "application/json; charset=utf-8");
      const result = await fetchMenRecords(filters);
      return send(res, 200, JSON.stringify({ ...result, filters, source: ELOBOARD_API_URL, updatedAt: new Date().toISOString() }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "남성전적을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/matchup/players" && req.method === "GET") {
    try {
      const players = await loadMatchupPlayers(url.searchParams.get("q") || "");
      return send(res, 200, JSON.stringify({ players, updatedAt: new Date().toISOString() }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "선수 목록을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/matchup/recommendations" && req.method === "GET") {
    try {
      const main = String(url.searchParams.get("main") || "").trim();
      if (!main) return send(res, 400, JSON.stringify({ error: "기준 선수 이름을 입력해 주세요." }), "application/json; charset=utf-8");
      const profile = await findMatchupProfile(main);
      if (!profile) return send(res, 404, JSON.stringify({ error: "선수 프로필을 찾지 못했습니다." }), "application/json; charset=utf-8");
      const recommendations = recentOpponentRecommendations(profile);
      return send(res, 200, JSON.stringify({ main: profile.name || main, recommendations, updatedAt: new Date().toISOString() }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "최근 상대 목록을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/matchup/photos" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const names = Array.isArray(body.names) ? body.names : [];
      if (!names.length || names.length > 24) {
        return send(res, 400, JSON.stringify({ error: "사진을 조회할 선수는 최대 24명까지 선택할 수 있습니다." }), "application/json; charset=utf-8");
      }
      const photos = await loadMatchupPhotos(names);
      return send(res, 200, JSON.stringify({ photos, updatedAt: new Date().toISOString() }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "선수 사진을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/matchup/records" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      let pairs;
      if (Array.isArray(body.pairs)) {
        pairs = body.pairs.map((pair) => ({
          main: String(pair?.main || "").trim(),
          opponent: String(pair?.opponent || "").trim()
        })).filter((pair) => pair.main && pair.opponent && pair.main !== pair.opponent);
        if (!pairs.length || pairs.length > 12) {
          return send(res, 400, JSON.stringify({ error: "A팀과 B팀 선수 짝을 1개 이상, 최대 12개까지 입력해 주세요." }), "application/json; charset=utf-8");
        }
      } else {
        const mains = (Array.isArray(body.mains) && body.mains.length ? body.mains : [body.main]).filter(Boolean).map((value) => String(value).trim()).filter(Boolean);
        const opponents = (Array.isArray(body.opponents) ? body.opponents : []).map((value) => String(value).trim()).filter(Boolean);
        if (!mains.length || !opponents.length || mains.length > 6 || opponents.length > 12 || mains.length * opponents.length > 36) {
          return send(res, 400, JSON.stringify({ error: "기준 선수는 최대 6명, 전체 대결 조합은 최대 36개까지 가능합니다." }), "application/json; charset=utf-8");
        }
        pairs = mains.flatMap((main) => opponents.filter((opponent) => opponent !== main).map((opponent) => ({ main, opponent })));
      }
      const key = JSON.stringify(pairs);
      const result = await reuseShortResult(matchupResults, matchupRequests, key, 30 * 1000, async () => ({
        rows: await Promise.all(pairs.map(({ main, opponent }) => fetchMatchup(main, opponent))),
        source: "eloboard.com", updatedAt: new Date().toISOString()
      }));
      return sendRecordJson(res, JSON.stringify(result));
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "eloboard 전적을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/player-analysis" && req.method === "GET") {
    try {
      const wrId = String(url.searchParams.get("wr_id") || "").trim();
      if (!/^\d+$/.test(wrId)) {
        return send(res, 400, JSON.stringify({ error: "올바른 선수 wr_id가 필요합니다." }), "application/json; charset=utf-8");
      }
      await ensurePlayerAnalysisStore();
      const profile = await loadProfile(wrId, url.searchParams.get("refresh") === "1");
      if (!profile) {
        return send(res, 404, JSON.stringify({ error: "선수 전적 데이터를 찾지 못했습니다." }), "application/json; charset=utf-8");
      }
      const saved = playerAnalysisStore.get(wrId);
      const analysis = analyzePlayer(profile, saved?.communitySummary || "");
      await playerAnalysisStore.saveAnalysis(wrId, profile.name, analysis);
      return send(res, 200, JSON.stringify(analysis), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "선수 경기력 분석에 실패했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/player-analysis/community" && req.method === "PUT") {
    if (!requestIsSameOrigin(req) || !tierAdmin.authorize(req)) {
      return send(res, 403, JSON.stringify({ error: "관리자 인증이 필요합니다." }), "application/json; charset=utf-8");
    }
    try {
      tierAdmin.assertWritableStorage();
      await ensurePlayerAnalysisStore();
      const body = await readJsonBody(req);
      const wrId = String(body.wrId || "").trim();
      if (!/^\d+$/.test(wrId)) {
        return send(res, 400, JSON.stringify({ error: "올바른 선수 wr_id가 필요합니다." }), "application/json; charset=utf-8");
      }
      const profile = await loadProfile(wrId, false);
      if (!profile) {
        return send(res, 404, JSON.stringify({ error: "선수 전적 데이터를 찾지 못했습니다." }), "application/json; charset=utf-8");
      }
      const communitySummary = String(body.communitySummary || "").replace(/\s+/g, " ").trim().slice(0, 1000);
      await playerAnalysisStore.saveCommunity(wrId, profile.name, communitySummary);
      const analysis = analyzePlayer(profile, communitySummary);
      await playerAnalysisStore.saveAnalysis(wrId, profile.name, analysis);
      return send(res, 200, JSON.stringify({ ok: true, analysis }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 500, JSON.stringify({
        error: error.message || "커뮤니티 평가를 저장하지 못했습니다."
      }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/iakkang-records/manual" && req.method === "POST") {
    if (!requestIsSameOrigin(req)) return send(res, 403, JSON.stringify({ error: "같은 사이트 화면에서만 전적을 등록할 수 있습니다." }), "application/json; charset=utf-8");
    try {
      tierAdmin.assertWritableStorage();
      const body = await readJsonBody(req);
      const clean = (value, limit) => String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, limit);
      const date = String(body.date || "").trim();
      const opponent = clean(body.opponent, 80);
      const opponentRace = String(body.opponentRace || "").toUpperCase();
      const eventType = clean(body.eventType, 60);
      const eventDetail = clean(body.eventDetail, 120);
      const teamMatch = clean(body.teamMatch, 120);
      const format = clean(body.matchFormat, 30);
      const allowedFormats = new Set(["단판", "3판 2선승", "5판 3선승", "7판 4선승", "9판 5선승"]);
      const allowedEvents = new Set(["스폰", "개인리그", "팀리그", "대학대전", "CK", "미니대전", "대회", "기타", "프로리그"]);
      const parsedDate = new Date(date + "T00:00:00Z");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
        return send(res, 400, JSON.stringify({ error: "경기 날짜를 확인해 주세요." }), "application/json; charset=utf-8");
      }
      if (!opponent || normalizeName(opponent) === normalizeName("이아깽")) {
        return send(res, 400, JSON.stringify({ error: "상대 선수 이름을 올바르게 입력해 주세요." }), "application/json; charset=utf-8");
      }
      if (opponentRace && !["T", "Z", "P"].includes(opponentRace)) {
        return send(res, 400, JSON.stringify({ error: "상대 종족을 확인해 주세요." }), "application/json; charset=utf-8");
      }
      if (!allowedEvents.has(eventType) || !allowedFormats.has(format)) {
        return send(res, 400, JSON.stringify({ error: "경기 종류와 방식을 선택해 주세요." }), "application/json; charset=utf-8");
      }
      if (!Array.isArray(body.sets) || body.sets.length < 1 || body.sets.length > 9) {
        return send(res, 400, JSON.stringify({ error: "기록할 경기 세트를 1~9개 입력해 주세요." }), "application/json; charset=utf-8");
      }
      const inputs = body.sets.map((input, index) => {
        const result = input?.result === "승" || input?.result === "패" ? input.result : "";
        const map = clean(input?.map, 80);
        const setNumber = String(Number(input?.setNumber) || index + 1);
        if (!result || !map) throw Object.assign(new Error((index + 1) + "세트의 승자와 맵을 입력해 주세요."), { statusCode: 400 });
        return {
          date, opponent, opponentRace, map, elo: result === "승" ? 1 : -1, eloText: "수기",
          result, format, eventType, eventId: "", teamMatch, eventDetail, setNumber,
          memo: clean(input?.memo, 200), source: "manual", url: ""
        };
      });
      const rowsWithSharedMemo = iakkangRowsWithSharedSessionMemo(inputs);
      inputs.splice(0, inputs.length, ...rowsWithSharedMemo);
      await ensureSpawnDiaryStorage();
      await ensureIakkangRecordStore();
      const current = await loadIakkangRecordState();
      const client = await tierAdmin.pool.connect();
      let added = [];
      let nextState;
      try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock($1)", [7310930]);
        const stored = await client.query("SELECT payload FROM imported_player_records WHERE player_key=$1 FOR UPDATE", ["iakkang"]);
        const base = stored.rows[0]?.payload && Array.isArray(stored.rows[0].payload.matches) ? stored.rows[0].payload : current;
        if (!base?.matches?.length) throw new Error("로컬 이아깽 전적 보관본을 불러오지 못했습니다.");
        const known = new Set(base.matches.map(iakkangManualDuplicateKey));
        added = inputs.filter((row) => {
          const key = iakkangManualDuplicateKey(row);
          if (known.has(key)) return false;
          known.add(key);
          return true;
        });
        if (!added.length) {
          await client.query("ROLLBACK");
          return send(res, 409, JSON.stringify({ error: "같은 경기 기록이 이미 저장되어 있습니다.", added: 0, total: base.matches.length }), "application/json; charset=utf-8");
        }
        const sourceRows = await client.query(
          "SELECT COALESCE(MAX(source_row), 0) + 1 AS next_row FROM spawn_diary_entries WHERE source_sheet_id = $1",
          ["record-search-manual"]
        );
        let nextSourceRow = Number(sourceRows.rows[0]?.next_row || 1);
        const registrationId = "manual:iakkang:" + Date.now() + ":" + nextSourceRow;
        const registeredAt = new Date().toISOString();
        const normalizedOpponent = diaryPlayerKey(opponent);
        let opponentTier = diaryRosterTier(opponent);
        if (!opponentTier) {
          const priorTier = await client.query(`
            SELECT tier FROM spawn_diary_entries
            WHERE regexp_replace(lower(opponent), '\\s+', '', 'g') = $1
              AND tier IS NOT NULL AND tier <> ''
            ORDER BY match_date DESC NULLS LAST, id DESC
            LIMIT 1
          `, [normalizedOpponent]);
          opponentTier = diaryTierLabel(priorTier.rows[0]?.tier);
        }
        for (const row of added) {
          row.registrationId = registrationId;
          row.registeredAt = registeredAt;
          row.url = "manual:iakkang:" + encodeURIComponent(iakkangManualDuplicateKey(row));
          await client.query(`
            INSERT INTO spawn_diary_entries (
              match_date, game_format, opponent, tier, opponent_race, map_name,
              result, opponent_build, my_build, feedback, reflection, keywords,
              replay_number, source_sheet_id, source_row, source_url
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,NULL,NULL,NULL,$8,$9,NULL,$10,$11,$12)
            ON CONFLICT DO NOTHING
          `, [
            row.date, row.eventType, row.opponent, opponentTier || null, row.opponentRace || null, row.map,
            row.result, row.memo || null,
            [row.eventDetail, row.teamMatch, row.format === "단판" ? "단판" : row.format + (row.setNumber ? " " + row.setNumber + "세트" : ""), "전적검색 수기 등록"].filter(Boolean).join(" · "),
            "record-search-manual", nextSourceRow++, row.url
          ]);
        }
        nextState = await saveIakkangRecordState({ ...base, matches: [...base.matches, ...added] }, client);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        iakkangRecordMemory = current;
        throw error;
      } finally {
        client.release();
      }
      return send(res, 200, JSON.stringify({ ok: true, added: added.length, records: added, total: nextState.matches.length, diaryAdded: added.length, message: added.length + "경기를 전적검색과 스폰일지에 함께 저장했습니다." }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 500, JSON.stringify({ error: error.message || "전적을 저장하지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/iakkang-records/manual" && req.method === "DELETE") {
    if (!requestIsSameOrigin(req)) return send(res, 403, JSON.stringify({ error: "같은 사이트 화면에서만 수기 전적을 삭제할 수 있습니다." }), "application/json; charset=utf-8");
    try {
      tierAdmin.assertWritableStorage();
      const body = await readJsonBody(req);
      const recordUrl = String(body.url || "").trim().slice(0, 1000);
      if (!recordUrl.startsWith("manual:iakkang:")) {
        return send(res, 400, JSON.stringify({ error: "삭제할 수 있는 수기 전적이 아닙니다." }), "application/json; charset=utf-8");
      }
      await ensureSpawnDiaryStorage();
      await ensureIakkangRecordStore();
      const current = await loadIakkangRecordState();
      const client = await tierAdmin.pool.connect();
      let nextState;
      let diaryDeleted = 0;
      let deletedRecord = null;
      try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock($1)", [7310930]);
        const stored = await client.query("SELECT payload FROM imported_player_records WHERE player_key=$1 FOR UPDATE", ["iakkang"]);
        const base = stored.rows[0]?.payload && Array.isArray(stored.rows[0].payload.matches) ? stored.rows[0].payload : current;
        if (!base?.matches?.length) throw new Error("이아깽 전적 저장본을 불러오지 못했습니다.");
        deletedRecord = base.matches.find((row) => row.source === "manual" && row.url === recordUrl) || null;
        if (!deletedRecord) throw Object.assign(new Error("해당 수기 전적을 찾지 못했습니다. 새로고침 후 다시 확인해 주세요."), { statusCode: 404 });
        const nextMatches = base.matches.filter((row) => !(row.source === "manual" && row.url === recordUrl));
        const diaryResult = await client.query(
          "DELETE FROM spawn_diary_entries WHERE source_sheet_id=$1 AND source_url=$2",
          ["record-search-manual", recordUrl]
        );
        diaryDeleted = Number(diaryResult.rowCount || 0);
        nextState = await saveIakkangRecordState({ ...base, matches: nextMatches }, client);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        iakkangRecordMemory = current;
        throw error;
      } finally {
        client.release();
      }
      return send(res, 200, JSON.stringify({ ok: true, deleted: 1, record: deletedRecord, diaryDeleted, total: nextState.matches.length, message: "수기 전적 1건을 전적검색과 스폰일지에서 삭제했습니다." }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 500, JSON.stringify({ error: error.message || "수기 전적을 삭제하지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/iakkang-records/import-ssustar" && req.method === "POST") {
    if (!requestIsSameOrigin(req)) return send(res, 403, JSON.stringify({ error: "같은 사이트 화면에서만 전적을 저장할 수 있습니다." }), "application/json; charset=utf-8");
    try {
      tierAdmin.assertWritableStorage();
      const current = await loadIakkangRecordState();
      const existingSourceGames = current?.matches?.filter((item) => item.source === "ssustar").length || 0;
      if (existingSourceGames) return send(res, 200, JSON.stringify({ ok: true, skipped: true, imported: 0, total: existingSourceGames, message: "수술대 최초 저장본이 이미 있습니다." }), "application/json; charset=utf-8");
      const response = await fetchWithRetry(SSUSTAR_Iakkang_GAMES_URL, { headers: { "User-Agent": "Mozilla/5.0 eloboard-women-search", "Accept-Language": "ko-KR,ko;q=0.9" } }, 1);
      if (!response.ok) throw new Error("수술대 전적 요청 오류: " + response.status);
      const sourceRows = parseSsuIakkangRows(await response.text());
      if (sourceRows.length < 100) throw new Error("수술대 전적을 충분히 읽지 못했습니다. 저장하지 않았습니다.");
      const saved = await saveIakkangRecordState({ matches: mergeProfileRows(sourceRows, current?.matches || []), ssuImportedAt: new Date().toISOString(), sheetImportedAt: current?.sheetImportedAt || "" });
      return send(res, 200, JSON.stringify({ ok: true, imported: sourceRows.length, total: saved.matches.length, message: "수술대 이아깽 전체 전적을 최초 저장했습니다." }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 502, JSON.stringify({ error: error.message || "수술대 전적을 저장하지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/iakkang-records/import-sheet" && req.method === "POST") {
    if (!requestIsSameOrigin(req)) return send(res, 403, JSON.stringify({ error: "같은 사이트 화면에서만 전적을 가져올 수 있습니다." }), "application/json; charset=utf-8");
    try {
      tierAdmin.assertWritableStorage();
      // 최초 저장본을 불러오지 못한 상태여도 새 시트 전적은 바로 추가할 수 있어야 합니다.
      // 서버 재시작·저장소 복구 뒤에도 버튼이 막히지 않도록 빈 상태로 시작합니다.
      const current = await loadIakkangRecordState() || { matches: [], ssuImportedAt: "", sheetImportedAt: "" };
      const response = await fetchWithRetry(IAKKANG_SHEET_CSV_URL, { headers: { "Accept": "text/csv" } }, 1);
      if (!response.ok) throw new Error("구글시트 전적 요청 오류: " + response.status);
      const candidates = parseIakkangSheetRows(await response.text());
      if (!candidates.length) {
        throw new Error("구글시트에서 이아깽 전적 행을 찾지 못했습니다. 시트 공개 상태와 날짜·승자·패자 열 제목을 확인해 주세요.");
      }
      const known = new Set(current.matches.map(iakkangMatchKey));
      const added = candidates.filter((row) => {
        const key = iakkangMatchKey(row);
        if (known.has(key)) return false;
        known.add(key);
        return true;
      });
      // 같은 날짜의 전적은 방금 시트에서 가져온 행이 가장 최신이므로 앞에 둡니다.
      const saved = await saveIakkangRecordState({ ...current, matches: [...added, ...current.matches], sheetImportedAt: new Date().toISOString() });
      return send(res, 200, JSON.stringify({ ok: true, imported: added.length, checked: candidates.length, total: saved.matches.length, message: added.length ? added.length + "건의 새 전적을 추가했습니다." : "새로 추가할 이아깽 전적이 없습니다." }), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, error.statusCode || 502, JSON.stringify({ error: error.message || "구글시트 전적을 가져오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/player-rival" && req.method === "GET") {
    try {
      const playerId = String(url.searchParams.get("player_id") || "").trim();
      const opponentQuery = String(url.searchParams.get("opponent") || "").trim();
      if (!/^\d+$/.test(playerId) || !opponentQuery || opponentQuery.length > 40) {
        return send(res, 400, JSON.stringify({ error: "선수와 상대 이름을 확인해 주세요." }), "application/json; charset=utf-8");
      }
      const key = playerId + "\u0000" + normalizeName(opponentQuery);
      const result = await reuseShortResult(playerRivalResults, playerRivalRequests, key, 15 * 1000,
        () => loadPlayerRivalRecord(playerId, opponentQuery), 100);
      return send(res, 200, JSON.stringify(result), "application/json; charset=utf-8");
    } catch (error) {
      return send(res, 502, JSON.stringify({ error: error.message || "상대전적을 불러오지 못했습니다." }), "application/json; charset=utf-8");
    }
  }
  if (url.pathname === "/api/profile-shared") {
    const playerId = String(url.searchParams.get("wr_id") || "");
    if (!/^\d{1,8}$/.test(playerId)) {
      return send(res, 400, JSON.stringify({ error: "올바른 선수 번호가 필요합니다." }), "application/json; charset=utf-8");
    }
    if (playerId !== IAKKANG_API_ID) probePublicProfileIfDue(playerId);
    const entry = sharedProfileEntry(playerId);
    const since = Number(url.searchParams.get("since") || 0);
    if (!entry || entry.cacheTime <= since) return send(res, 204, "");
    return sendRecordJson(res, JSON.stringify({ profileRevision: entry.cacheTime, profile: entry.profile }));
  }
  if (url.pathname === "/api/data") {
    try {
      const force = url.searchParams.get("refresh") === "1";
      const query = String(url.searchParams.get("name") || "").trim();
      if (query.length > 40) {
        return send(res, 400, JSON.stringify({ error: "선수 이름은 40자 이내로 입력해 주세요." }), "application/json; charset=utf-8");
      }
      const requestedWrId = url.searchParams.get("wr_id");
      if (isIakkangLocalRecordRequest(query, requestedWrId)) {
        const profile = await loadStoredIakkangProfile();
        if (!profile) {
          return send(res, 503, JSON.stringify({ error: "서버에 저장된 이아깽 전적을 찾지 못했습니다." }), "application/json; charset=utf-8");
        }
        // 이름 검색·초기 진입·새로고침은 로컬 저장본만 사용합니다.
        const savedAt = profile.updatedAt || new Date().toISOString();
        return sendRecordJson(res, JSON.stringify({
          source: "server-record-database",
          fetchedAt: savedAt,
          pagesLoaded: 0,
          requestedPages: 0,
          siteMaxPages: 0,
          matches: [],
          ...summarize([], query || AUTO_PLAYER_NAME),
          players: [{ name: profile.name, wrId: profile.wrId, url: profile.url, source: "saved-profile" }],
          profile,
          profileRevision: Date.parse(savedAt) || 0,
          profileOnly: true,
          localOnly: true,
          autoDiarySync: null,
          resultState: "found"
        }));
      }
      if (url.searchParams.get("profileOnly") === "1" && requestedWrId) {
        if (url.searchParams.get("preview") === "1" &&
            requestedWrId === IAKKANG_API_ID &&
            autoDiaryPlayerKey(query) === autoDiaryPlayerKey(AUTO_PLAYER_NAME)) {
          // 첫 화면에서는 서버에 이미 있는 전적만 즉시 반환합니다. 외부 수집과 자동등록은 뒤이은 정상 조회가 맡습니다.
          let previewProfile = profileCache.get("api:" + requestedWrId)?.profile || null;
          if (!previewProfile) {
            try { previewProfile = await loadIakkangFallbackProfile(); } catch (error) {
              console.warn("Initial player preview unavailable:", error.message);
            }
          }
          if (!previewProfile) return send(res, 204, "");
          return sendRecordJson(res, JSON.stringify({
            source: BOARD_URL,
            fetchedAt: new Date().toISOString(),
            pagesLoaded: 0,
            requestedPages: 0,
            siteMaxPages: 0,
            matches: [],
            ...summarize([], query),
            players: [{ name: previewProfile.name, wrId: previewProfile.wrId, url: previewProfile.url, source: "saved-profile" }],
            profile: previewProfile,
            profileRevision: 0,
            profileOnly: true,
            preview: true,
            resultState: "found"
          }));
        }
        // /players/{id}는 옛 게시판의 wr_id와 다른 번호입니다.
        // API가 막혔을 때 옛 주소의 정상 HTTP 응답(빈 EloBoard 페이지)을 선수로 오인하지 않습니다.
        let profile;
        try {
          profile = await loadApiProfile(requestedWrId, force, query);
        } catch (apiError) {
          const saved = String(requestedWrId) === IAKKANG_API_ID
            ? await loadIakkangFallbackProfile()
            : await cachedProfileForName(query);
          const matchingSaved = String(saved?.wrId || "") === String(requestedWrId) ? saved : null;
          try {
            profile = await loadPublicEloProfile(requestedWrId, matchingSaved, query, force);
          } catch (publicError) {
            if (!matchingSaved) throw apiError;
            profile = { ...matchingSaved, stale: true, cached: true };
          }
        }
        // 정상 ELOBoard 전적만 기존 중복 확인 절차로 스폰일지에 반영합니다.
        const autoDiarySync = profile.cached ? null : await syncSpawnDiaryNow(query, profile);
        const players = profile ? [{ name: profile.name, wrId: profile.wrId, url: profile.url, source: "profile" }] : [];
        const data = { source: BOARD_URL, fetchedAt: new Date().toISOString(), pagesLoaded: 0, requestedPages: 0, siteMaxPages: 0, matches: [], profileOnly: true };
        const result = summarize([], query);
        return sendRecordJson(res, JSON.stringify({
          ...data,
          ...result,
          players,
          profile,
          profileRevision: profileRevisionFor(profile),
          autoDiarySync,
          cached: Boolean(profile?.cached),
          cacheNotice: profile?.cached
            ? "ELOBoard 마지막 정상 전적을 표시합니다. 최신 전적 확인은 현재 제한되어 있습니다."
            : "",
          resultState: profile ? "found" : "empty"
        }));
      }
      // 남성전적은 별도 게시판을 사용하므로 여성 게시판을 읽지 못해도 검색을 계속합니다.
      // 선수 이름 검색은 새 API의 선수·경기 정보를 사용하므로, 폐기된 게시판 전체를 함께 읽지 않습니다.
      const dataPromise = (query
        ? Promise.resolve({ source: ELOBOARD_API_URL, fetchedAt: new Date().toISOString(), pagesLoaded: 0, requestedPages: 0, siteMaxPages: 0, matches: [] })
        : loadData(url.searchParams.get("pages"), force)
      ).catch((error) => {
        if (query) {
          console.warn("Women board unavailable; continuing with player search:", error.message);
          return { source: BOARD_URL, fetchedAt: new Date().toISOString(), pagesLoaded: 0, requestedPages: 0, siteMaxPages: 0, matches: [] };
        }
        throw error;
      });
      const indexPromise = query
        ? searchAllPlayerCandidates(query, force)
        : Promise.resolve([]);
      const [data, indexedPlayers] = await Promise.all([dataPromise, indexPromise]);
      const result = summarize(data.matches, query);
      let players = [];
      let profile = null;
      if (query) {
        players = findPlayers(query, data.matches, indexedPlayers);
        if (!players.length && !force) {
          players = await searchAllPlayerCandidates(query, true);
        }
        const selected = requestedWrId ? players.find((player) => player.wrId === requestedWrId) || { wrId: requestedWrId } : players[0];
        if (selected?.wrId) {
          profile = selected.source === "eloboard-public"
            ? await loadPublicEloProfile(selected.wrId, await cachedProfileForName(selected.name), selected.name, force)
            : selected.source === "eloboard-api" || /\/players\//i.test(String(selected.url || ""))
            ? await loadApiProfile(selected.wrId, force, selected.name || query)
            : selected.division === "men" || /\/men\//i.test(String(selected.url || ""))
              ? await loadMenProfile(selected.wrId, force, selected.name)
              : await loadProfile(selected.wrId, force);
        }
        if (!profile) {
          const cachedProfile = await cachedProfileForName(query);
          if (cachedProfile) {
            profile = await loadPublicEloProfile(cachedProfile.wrId, cachedProfile, query, force)
              .catch(() => cachedProfile);
            players = [{ name: profile.name, wrId: profile.wrId, url: profile.url, source: "saved-profile" }];
          }
        }
      }
      const autoDiarySync = await syncSpawnDiaryNow(query, profile);
      return sendRecordJson(res, JSON.stringify({
        ...data,
        ...result,
          players,
          profile,
          profileRevision: profileRevisionFor(profile),
          autoDiarySync,
          cached: Boolean(profile?.cached),
          cacheNotice: profile?.cached
            ? "ELOBoard 연결이 제한되어 마지막 정상 전적을 표시합니다. 자동 재시도는 하지 않습니다."
            : "",
          resultState: query ? (profile ? "found" : "empty") : "found"
      }));
    } catch (error) {
      const query = String(url.searchParams.get("name") || "").trim();
      const cachedProfile = await cachedProfileForName(query);
      if (cachedProfile) {
        const profile = await loadPublicEloProfile(cachedProfile.wrId, cachedProfile, query, url.searchParams.get("refresh") === "1")
          .catch(() => cachedProfile);
        return sendRecordJson(res, JSON.stringify({
          source: BOARD_URL,
          fetchedAt: new Date().toISOString(),
          pagesLoaded: 0,
          requestedPages: 0,
          siteMaxPages: 0,
          matches: [],
          players: [{ name: profile.name, wrId: profile.wrId, url: profile.url, source: "saved-profile" }],
          profile,
          cached: Boolean(profile.cached),
          cacheNotice: profile.cached ? "ELOBoard 연결이 제한되어 마지막 정상 전적을 표시합니다." : "",
          resultState: "found"
        }));
      }
      const message = /response error:\s*403/i.test(String(error?.message || ""))
        ? "ELOBoard가 현재 서버 전적 요청을 차단하고 있습니다. 저장된 정상 전적도 없어 표시할 수 없습니다."
        : (error.message || "전적을 불러오지 못했습니다.");
      return send(res, 502, JSON.stringify({ error: message }, null, 2), "application/json; charset=utf-8");
    }
  }
  serveStatic(req, res);
});

const io = new SocketIOServer(server, {
  cors: { origin: true, methods: ["GET", "POST"] },
  maxHttpBufferSize: 200000,
  transports: ["polling", "websocket"]
});
setupLiveStatusSharing(io);

let tierAdminRetryTimer = null;

async function initializeTierAdminStorage() {
  try {
    await tierAdmin.init();
    playerAnalysisReady = false;
    await ensurePlayerAnalysisStore();
    clearTimeout(tierAdminRetryTimer);
    tierAdminRetryTimer = null;
    databaseRetryMs = DATABASE_RETRY_MS;
  } catch (error) {
    console.error("Tier admin database unavailable; web server remains online:", error.message);
    clearTimeout(tierAdminRetryTimer);
    tierAdminRetryTimer = setTimeout(initializeTierAdminStorage, databaseRetryMs);
    databaseRetryMs = Math.min(600000, databaseRetryMs * 2);
    tierAdminRetryTimer.unref?.();
  }
}

if (!CCTV_LOCAL_MODE) {
  setupCollaboration(io).catch((error) => {
    console.error("Collaboration storage initialization failed; web server remains online:", error.message);
  });
  initializeTierAdminStorage();
}

if (CCTV_LOCAL_MODE) {
  server.listen(PORT, "127.0.0.1", () => {
    console.log("ELO CCTV local app: http://127.0.0.1:" + PORT + "/cctv.html");
  });
} else {
  server.listen(PORT, "0.0.0.0", () => {
    console.log("ELOBoard board search app: http://localhost:" + PORT);
    for (const url of lanUrls(PORT)) console.log("LAN: " + url);
  });
}

module.exports = { server, io, tierAdmin, spawnDiaryAdmin };

