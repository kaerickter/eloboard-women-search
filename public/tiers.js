const board = document.getElementById("tierBoard");
const statusLine = document.getElementById("boardStatus");
const refreshButton = document.getElementById("refreshButton");
const countdown = document.getElementById("refreshCountdown");
const liveOnlyToggle = document.getElementById("liveOnlyToggle");
const divisionFilters = document.getElementById("divisionFilters");
const tierLiveControls = document.querySelector(".tier-live-controls");
if (divisionFilters && tierLiveControls) {
  const tierFilterToolbar = document.createElement("div");
  tierFilterToolbar.className = "tier-filter-toolbar";
  divisionFilters.before(tierFilterToolbar);
  tierFilterToolbar.append(divisionFilters, tierLiveControls);
}
const universityFilters = document.getElementById("universityFilters");
const universityFilterSummary = document.getElementById("universityFilterSummary");
const tierAdminOpen = document.getElementById("tierAdminOpen");
const tierAdminDialog = document.getElementById("tierAdminDialog");
const tierAdminClose = document.getElementById("tierAdminClose");
const tierAdminLogin = document.getElementById("tierAdminLogin");
const tierAdminPassword = document.getElementById("tierAdminPassword");
const tierAdminManager = document.getElementById("tierAdminManager");
const tierAdminHeader = tierAdminDialog.querySelector(".tier-admin-header");
const tierAdminPlayerSearch = document.getElementById("tierAdminPlayerSearch");
const tierAdminPlayerSuggestions = document.getElementById("tierAdminPlayerSuggestions");
const tierAdminCreatePlayer = document.getElementById("tierAdminCreatePlayer");
const tierAdminNewName = document.getElementById("tierAdminNewName");
const tierAdminNewTier = document.getElementById("tierAdminNewTier");
const tierAdminNewRace = document.getElementById("tierAdminNewRace");
const tierAdminNewUniversity = document.getElementById("tierAdminNewUniversity");
const tierAdminNewBroadcastId = document.getElementById("tierAdminNewBroadcastId");
const tierAdminCreateConfirm = document.getElementById("tierAdminCreateConfirm");
const tierAdminCreateCancel = document.getElementById("tierAdminCreateCancel");
const tierAdminTier = document.getElementById("tierAdminTier");
const tierAdminRace = document.getElementById("tierAdminRace");
const tierAdminCurrentUniversity = document.getElementById("tierAdminCurrentUniversity");
const tierAdminUniversityChange = document.getElementById("tierAdminUniversityChange");
const tierAdminPromotion = document.getElementById("tierAdminPromotion");
const tierAdminMemberships = document.getElementById("tierAdminMemberships");
const tierAdminUniversity = document.getElementById("tierAdminUniversity");
const tierAdminUniversityOptions = document.getElementById("tierAdminUniversityOptions");
const tierAdminAdd = document.getElementById("tierAdminAdd");
const tierAdminMakeFa = document.getElementById("tierAdminMakeFa");
const tierAdminRevert = document.getElementById("tierAdminRevert");
const tierAdminDelete = document.getElementById("tierAdminDelete");
const tierAdminLogout = document.getElementById("tierAdminLogout");
const tierAdminGlobalUniversity = document.getElementById("tierAdminGlobalUniversity");
const tierAdminGlobalNewName = document.getElementById("tierAdminGlobalNewName");
const tierAdminGlobalRename = document.getElementById("tierAdminGlobalRename");
const tierAdminGlobalDelete = document.getElementById("tierAdminGlobalDelete");
const tierAdminStatus = document.getElementById("tierAdminStatus");
const LIVE_POLL_MS = 15000;
const LIVE_SHARED_SYNC_MS = 1000;
const LIVE_STATUS_MAX_AGE_MS = 30000;
const LIVE_DISPLAY_MAX_AGE_MS = 3 * 60 * 1000;
const LIVE_HOVER_REFRESH_MS = 30000;
const LIVE_THUMBNAIL_REFRESH_MS = 15000;
const LIVE_STATUS_CACHE_KEY = "tier-board-live-statuses-v1";
const LIVE_FULL_CHECK_KEY = "tier-board-live-full-check-v2";
const TIER_ROSTER_CACHE_KEY = "tier-board-roster-v1";
const TIER_VIEW_STATE_KEY = "tier-board-view-state-v1";
const TIER_SCROLL_KEY = "tier-board-scroll-y-v1";
const ALL_UNIVERSITIES = "__all__";
const FREE_AGENTS = "__fa__";
const ALL_DIVISIONS = "__all__";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
let livePollTimer = null;
let liveSharedSyncTimer = null;
let rosterReturnTimer = null;
let rosterReturnPending = false;
let tierScrollSaveTimer = null;
const liveHoverCheckedAt = new Map();
let liveSocket = null;
let pendingLiveReload = false;
let pendingLiveForce = false;
let profileObserver = null;
let tierAdminCsrf = "";
let tierAdminSaving = false;
let tierAdminSelectedName = "";
let tierAdminSuggestionIndex = -1;
let tierAdminDrag = null;
let tierAdminStorage = { mode: "unknown", durable: false, message: "" };
let initialTierScrollPending = true;
let holdLiveSnapshotUntilRefresh = false;
let fullLiveChecked = false;

const state = {
  players: [],
  liveByName: new Map(),
  loadingLive: false,
  refreshingTiers: new Set(),
  openCard: null,
  selectedDivision: "women",
  selectedUniversity: ALL_UNIVERSITIES,
  liveOnly: false
};

function saveTierViewState() {
  try {
    sessionStorage.setItem(TIER_VIEW_STATE_KEY, JSON.stringify({
      selectedDivision: state.selectedDivision,
      selectedUniversity: state.selectedUniversity,
      liveOnly: state.liveOnly
    }));
  } catch {
    // 저장 공간을 사용할 수 없는 환경에서는 기본 상태로 계속 동작합니다.
  }
}

function restoreTierViewState() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TIER_VIEW_STATE_KEY) || "null");
    if (!saved || typeof saved !== "object") return;
    if ([ALL_DIVISIONS, "women", "men"].includes(saved.selectedDivision)) {
      state.selectedDivision = saved.selectedDivision;
    }
    state.selectedUniversity = String(saved.selectedUniversity || ALL_UNIVERSITIES);
    state.liveOnly = Boolean(saved.liveOnly);
  } catch {
    // 손상된 저장값은 무시합니다.
  }
}

function saveTierRoster() {
  try {
    sessionStorage.setItem(TIER_ROSTER_CACHE_KEY, JSON.stringify(state.players));
  } catch {
    // 선수 목록은 다음 방문 시 서버에서 다시 불러옵니다.
  }
}

function restoreTierRoster() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TIER_ROSTER_CACHE_KEY) || "[]");
    if (!Array.isArray(saved) || !saved.length) return false;
    state.players = saved;
    keepRosterLiveStatuses();
    render();
    return true;
  } catch {
    return false;
  }
}

function savedTierScrollY() {
  try {
    const saved = sessionStorage.getItem(TIER_SCROLL_KEY);
    if (saved === null) return null;
    const position = Number(saved);
    return Number.isFinite(position) && position >= 0 ? position : null;
  } catch {
    return null;
  }
}

function saveTierScrollY() {
  try {
    if (state.players.length) sessionStorage.setItem(TIER_SCROLL_KEY, String(Math.max(0, window.scrollY)));
  } catch {
    // 저장이 불가능하면 기본 화면 위치를 사용합니다.
  }
}

function keyOf(value) {
  return String(value || "").replace(/\s+/g, "").toLowerCase();
}

function tierAdminCode(value) {
  return String(value || "FA").trim().replace(/^([0-9])티어$/, "$1");
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function safeExternalUrl(value) {
  try {
    const url = new URL(String(value || ""), window.location.href);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function formatViewers(value) {
  return new Intl.NumberFormat("ko-KR").format(Number(value || 0)) + "명 시청";
}

function soopProfileUrl(player) {
  const directId = String(player?.broadcastId || "").trim();
  const urlId = String(player?.broadcastUrl || "").match(/play\.sooplive\.co\.kr\/([a-z0-9_-]+)/i)?.[1] || "";
  const broadcastId = /^[a-z0-9_-]{2,40}$/i.test(directId) ? directId : urlId;
  if (!/^[a-z0-9_-]{2,40}$/i.test(broadcastId)) return "";
  const folder = broadcastId.slice(0, 2).toLowerCase();
  return "https://profile.img.sooplive.co.kr/LOGO/" +
    encodeURIComponent(folder) + "/" + encodeURIComponent(broadcastId) + "/" + encodeURIComponent(broadcastId) + ".jpg";
}

// 이미지가 브라우저 캐시에서 즉시 실패해도 대체 사진을 시도할 수 있도록
// img 태그의 onerror와 렌더 후 이벤트에서 공통으로 사용합니다.
function retryPlayerPhoto(image) {
  if (!image || image.dataset.photoRetrying === "done") return;
  const failedSource = image.currentSrc || image.src;
  const animatedSource = image.dataset.animatedSrc || "";
  const soopSource = image.dataset.soopSrc || "";
  const fallbackSource = image.dataset.fallbackSrc || "";
  if (animatedSource && failedSource === animatedSource) {
    image.dataset.animatedSrc = "";
    image.src = image.dataset.staticSrc || soopSource || fallbackSource;
    return;
  }
  if (soopSource && failedSource !== soopSource) {
    image.dataset.staticSrc = soopSource;
    image.src = soopSource;
    return;
  }
  if (fallbackSource && failedSource !== fallbackSource) {
    image.dataset.staticSrc = fallbackSource;
    image.src = fallbackSource;
    return;
  }
  image.dataset.photoRetrying = "done";
  image.hidden = true;
}

function avatar(player) {
  const initial = Array.from(player.name || "?")[0] || "?";
  const fallbackUrl = photoUrl(player.image);
  const directSoopProfile = soopProfileUrl(player);
  const isIakkang = keyOf(player.name) === "이아깽";
  const broadcastProfileUrl = "https://profile.img.sooplive.co.kr/LOGO/2a/2ahgo1203/2ahgo1203.jpg";
  const staticUrl = isIakkang
    ? broadcastProfileUrl
    : (photoUrl(player.tierStaticImage) || directSoopProfile || fallbackUrl);
  const animatedUrl = isIakkang ? "" : photoUrl(player.tierAnimatedImage);
  const image = staticUrl
    ? '<img class="player-photo" src="' + escapeHtml(staticUrl) + '" alt="" loading="lazy" decoding="async" fetchpriority="low" onerror="retryPlayerPhoto(this)"' +
      ' data-static-src="' + escapeHtml(staticUrl) + '"' +
      ' data-animated-src="' + escapeHtml(animatedUrl) + '"' +
      ' data-soop-src="' + escapeHtml(directSoopProfile) + '"' +
      ' data-fallback-src="' + escapeHtml(fallbackUrl) + '">' 
    : "";
  return '<span class="player-avatar">' + escapeHtml(initial) + image + "</span>";
}

function liveThumbnailUrl(live, refresh = false) {
  const broadcastUrl = safeExternalUrl(live?.broadcastUrl);
  const fallback = safeExternalUrl(live?.thumbnail);
  let broadNo = "";
  try {
    const broadcast = new URL(broadcastUrl);
    if (broadcast.hostname === "play.sooplive.co.kr") {
      broadNo = broadcast.pathname.match(/^\/[a-z0-9_-]+\/(\d+)(?:\/|$)/i)?.[1] || "";
    }
  } catch {
    // 방송 번호가 없어도 서버가 제공한 썸네일 주소를 사용할 수 있습니다.
  }
  try {
    const thumbnail = broadNo
      ? new URL("https://liveimg.sooplive.co.kr/m/" + broadNo)
      : new URL(fallback);
    if (refresh && thumbnail.hostname === "liveimg.sooplive.co.kr") {
      thumbnail.searchParams.set("t", String(Math.floor(Date.now() / LIVE_THUMBNAIL_REFRESH_MS)));
    }
    return thumbnail.href;
  } catch {
    return fallback;
  }
}

function popover(live) {
  if (!live?.isLive) return "";
  const thumbnailUrl = liveThumbnailUrl(live);
  const broadcastUrl = safeExternalUrl(live.broadcastUrl);
  const image = thumbnailUrl
    ? '<img src="' + escapeHtml(thumbnailUrl) + '" alt="현재 방송 썸네일" loading="lazy">'
    : "";
  return [
    '<aside class="live-popover" aria-label="현재 방송 정보">',
    '<div class="popover-thumb" data-viewers="' + escapeHtml(formatViewers(live.viewerCount)) + '">' + image + "</div>",
    '<div class="popover-copy">',
    '<p class="popover-title">' + escapeHtml(live.title || "현재 방송 중입니다.") + "</p>",
    broadcastUrl ? '<a class="watch-link" href="' + escapeHtml(broadcastUrl) + '" target="_blank" rel="noreferrer">방송 보러가기</a>' : "",
    "</div></aside>"
  ].join("");
}

const RACE_GROUPS = [
  { code: "T", label: "테란", className: "terran" },
  { code: "P", label: "프로토스", className: "protoss" },
  { code: "Z", label: "저그", className: "zerg" }
];

function playerCard(player) {
  const live = state.liveByName.get(keyOf(player.name));
  const href = safeExternalUrl(live?.broadcastUrl || player.profileUrl) || "#";
  const raceClass = RACE_GROUPS.find((item) => item.code === player.race)?.className || "unknown";
  return [
    '<article class="player-card race-' + raceClass +
      (live?.isLive ? " is-live" : "") +
      (player.promotionLight ? " is-promotion" : "") + '"',
    ' tabindex="0" role="link"',
    ' data-href="' + escapeHtml(href) + '"',
    ' data-player="' + escapeHtml(keyOf(player.name)) + '"',
    ' aria-label="' + escapeHtml(player.name + (live?.isLive ? " LIVE, 방송 정보 보기" : " 프로필 열기")) + '">',
    '<span class="live-badge">LIVE</span>',
    player.promotionLight ? '<span class="promotion-badge">승급불</span>' : "",
    avatar(player),
    '<span class="player-name">' + escapeHtml(player.name) + "</span>",
    popover(live),
    "</article>"
  ].join("");
}

function raceSection(players, race) {
  const racePlayers = players.filter((player) => player.race === race.code);
  if (!racePlayers.length) return "";
  return [
    '<section class="race-group race-' + race.className + '" aria-label="' + race.label + '">',
    '<div class="tier-cards">' + racePlayers.map(playerCard).join("") + "</div>",
    "</section>"
  ].join("");
}

function playerUniversities(player) {
  const values = Array.isArray(player?.universities) && player.universities.length
    ? player.universities
    : [player?.university];
  return [...new Set(values
    .map((value) => String(value || "").trim())
    .filter((value) => value && value !== "FA" && value !== "연합팀"))];
}

function matchesDivision(player) {
  return state.selectedDivision === ALL_DIVISIONS || player.division === state.selectedDivision;
}

function isFreeAgent(player) {
  return playerUniversities(player).length === 0;
}

function universityOptions() {
  const divisionPlayers = state.players.filter(matchesDivision);
  const names = [...new Set(divisionPlayers.flatMap(playerUniversities))]
    .sort((nameA, nameB) => nameA.localeCompare(nameB, "ko"));
  return names.map((name) => ({
    value: name,
    label: name,
    count: divisionPlayers.filter((player) => playerUniversities(player).includes(name)).length
  }));
}

function matchesUniversity(player) {
  if (state.selectedUniversity === ALL_UNIVERSITIES) return true;
  if (state.selectedUniversity === FREE_AGENTS) return isFreeAgent(player);
  return playerUniversities(player).includes(state.selectedUniversity);
}

function isPlayerLive(player) {
  return Boolean(state.liveByName.get(keyOf(player.name))?.isLive);
}

function matchesActiveFilters(player) {
  return matchesDivision(player) && matchesUniversity(player) && (!state.liveOnly || isPlayerLive(player));
}

function renderDivisionFilters() {
  divisionFilters.querySelectorAll("[data-division-filter]").forEach((button) => {
    const active = button.dataset.divisionFilter === state.selectedDivision;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function renderLiveOnlyToggle() {
  liveOnlyToggle.classList.toggle("is-active", state.liveOnly);
  liveOnlyToggle.setAttribute("aria-pressed", String(state.liveOnly));
  liveOnlyToggle.querySelector("strong").textContent = state.liveOnly ? "ON" : "OFF";
}

function renderUniversityFilters() {
  const divisionPlayers = state.players.filter(matchesDivision);
  const universities = universityOptions();
  const freeAgentCount = divisionPlayers.filter(isFreeAgent).length;
  const validFilters = new Set([
    ALL_UNIVERSITIES,
    FREE_AGENTS,
    ...universities.map((item) => item.value)
  ]);
  if (!validFilters.has(state.selectedUniversity)) state.selectedUniversity = ALL_UNIVERSITIES;

  const options = [
    { value: ALL_UNIVERSITIES, label: "전체", count: divisionPlayers.length },
    ...universities,
    { value: FREE_AGENTS, label: "FA", count: freeAgentCount }
  ];
  universityFilters.innerHTML = options.map((option) => {
    const active = option.value === state.selectedUniversity;
    return [
      '<button class="university-filter-button' + (active ? " is-active" : "") + '" type="button"',
      ' data-university-filter="' + escapeHtml(option.value) + '"',
      ' aria-pressed="' + String(active) + '">',
      '<span>' + escapeHtml(option.label) + "</span>",
      '<span class="university-filter-count">' + option.count + "</span>",
      "</button>"
    ].join("");
  }).join("");

  if (state.selectedUniversity === ALL_UNIVERSITIES) {
    universityFilterSummary.textContent = "전체 " + divisionPlayers.length + "명";
  } else if (state.selectedUniversity === FREE_AGENTS) {
    universityFilterSummary.textContent = "FA " + freeAgentCount + "명";
  } else {
    const selected = universities.find((item) => item.value === state.selectedUniversity);
    universityFilterSummary.textContent = state.selectedUniversity + " " + Number(selected?.count || 0) + "명";
  }
}

function adminSelectedPlayer() {
  const selectedKey = keyOf(tierAdminSelectedName || tierAdminPlayerSearch.value);
  return state.players.find((player) => keyOf(player.name) === selectedKey) || null;
}

function playerSearchKey(value) {
  return keyOf(value).replace(/[^0-9a-z가-힣]/gi, "");
}

function playerNameDistance(valueA, valueB) {
  const charsA = Array.from(valueA);
  const charsB = Array.from(valueB);
  const row = Array.from({ length: charsB.length + 1 }, (_, index) => index);
  for (let indexA = 1; indexA <= charsA.length; indexA += 1) {
    let diagonal = row[0];
    row[0] = indexA;
    for (let indexB = 1; indexB <= charsB.length; indexB += 1) {
      const previous = row[indexB];
      row[indexB] = Math.min(
        row[indexB] + 1,
        row[indexB - 1] + 1,
        diagonal + Number(charsA[indexA - 1] !== charsB[indexB - 1])
      );
      diagonal = previous;
    }
  }
  return row[charsB.length];
}

function playerSearchScore(name, query) {
  const nameKey = playerSearchKey(name);
  const queryKey = playerSearchKey(query);
  if (!queryKey) return 10;
  if (nameKey === queryKey) return 0;
  if (nameKey.startsWith(queryKey)) return 1;
  if (nameKey.includes(queryKey)) return 2;
  let cursor = 0;
  for (const character of nameKey) {
    if (character === Array.from(queryKey)[cursor]) cursor += 1;
    if (cursor === Array.from(queryKey).length) return 3;
  }
  const distance = playerNameDistance(nameKey, queryKey);
  return distance <= Math.max(1, Math.floor(queryKey.length * .34)) ? 4 + distance : Number.POSITIVE_INFINITY;
}

function matchingAdminPlayers(query) {
  return state.players
    .map((player) => ({ player, score: playerSearchScore(player.name, query) }))
    .filter((item) => Number.isFinite(item.score))
    .sort((itemA, itemB) =>
      itemA.score - itemB.score || itemA.player.name.localeCompare(itemB.player.name, "ko"))
    .slice(0, 10)
    .map((item) => item.player);
}

function hideTierAdminSuggestions() {
  tierAdminPlayerSuggestions.hidden = true;
  tierAdminPlayerSuggestions.innerHTML = "";
  tierAdminPlayerSearch.setAttribute("aria-expanded", "false");
  tierAdminPlayerSearch.removeAttribute("aria-activedescendant");
  tierAdminSuggestionIndex = -1;
}

function renderTierAdminSuggestions() {
  const query = String(tierAdminPlayerSearch.value || "").replace(/\s+/g, " ").trim();
  const players = matchingAdminPlayers(tierAdminPlayerSearch.value);
  const hasExact = state.players.some((player) => keyOf(player.name) === keyOf(query));
  tierAdminSuggestionIndex = players.length ? 0 : -1;
  const playerButtons = players.map((player, index) => [
        '<button id="tierAdminSuggestion-' + index + '" class="tier-admin-player-suggestion',
        index === 0 ? " is-active" : "",
        '" type="button" role="option" aria-selected="' + String(index === 0) + '"',
        ' data-player-name="' + escapeHtml(player.name) + '">',
        '<strong>' + escapeHtml(player.name) + "</strong>",
        '<span>' + escapeHtml(player.tier === "FA" ? "FA" : player.tier + "티어") + "</span>",
        "</button>"
      ].join("")).join("");
  const createButton = query && !hasExact
    ? '<button class="tier-admin-create-suggestion" type="button" data-create-player="' +
      escapeHtml(query) + '"><strong>＋ ' + escapeHtml(query) +
      '</strong><span>새 선수로 등록</span></button>'
    : "";
  tierAdminPlayerSuggestions.innerHTML = playerButtons + createButton ||
    '<p class="tier-admin-no-results">등록된 선수가 없습니다.</p>';
  tierAdminPlayerSuggestions.hidden = false;
  tierAdminPlayerSearch.setAttribute("aria-expanded", "true");
  if (players.length) tierAdminPlayerSearch.setAttribute("aria-activedescendant", "tierAdminSuggestion-0");
}

function openTierAdminCreatePlayer(name) {
  tierAdminSelectedName = "";
  tierAdminNewName.value = String(name || tierAdminPlayerSearch.value || "").replace(/\s+/g, " ").trim();
  tierAdminNewTier.value = "6";
  tierAdminNewRace.value = "T";
  tierAdminNewUniversity.value = "";
  tierAdminNewBroadcastId.value = "";
  tierAdminCreatePlayer.hidden = false;
  hideTierAdminSuggestions();
  renderTierAdminMemberships();
  tierAdminNewName.focus();
}

function closeTierAdminCreatePlayer() {
  tierAdminCreatePlayer.hidden = true;
}

function moveTierAdminSuggestion(direction) {
  const buttons = [...tierAdminPlayerSuggestions.querySelectorAll("[data-player-name]")];
  if (!buttons.length) return;
  tierAdminSuggestionIndex = (tierAdminSuggestionIndex + direction + buttons.length) % buttons.length;
  buttons.forEach((button, index) => {
    const active = index === tierAdminSuggestionIndex;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });
  const active = buttons[tierAdminSuggestionIndex];
  tierAdminPlayerSearch.setAttribute("aria-activedescendant", active.id);
  active.scrollIntoView({ block: "nearest" });
}

function selectTierAdminPlayer(name) {
  const player = state.players.find((item) => keyOf(item.name) === keyOf(name));
  if (!player) return;
  tierAdminSelectedName = player.name;
  tierAdminPlayerSearch.value = player.name;
  closeTierAdminCreatePlayer();
  hideTierAdminSuggestions();
  renderTierAdminMemberships();
}

function setTierAdminView(authenticated) {
  tierAdminLogin.hidden = authenticated;
  tierAdminManager.hidden = !authenticated;
  if (authenticated) renderTierAdminEditor();
}

function renderTierAdminEditor(preferredName = "") {
  const players = [...state.players].sort((playerA, playerB) =>
    playerA.name.localeCompare(playerB.name, "ko"));
  const currentName = preferredName || tierAdminSelectedName;
  const selected = players.find((player) => keyOf(player.name) === keyOf(currentName)) || players[0];
  tierAdminSelectedName = selected?.name || "";
  tierAdminPlayerSearch.value = tierAdminSelectedName;
  closeTierAdminCreatePlayer();
  hideTierAdminSuggestions();

  tierAdminUniversityOptions.innerHTML = universityOptions().map((item) =>
    '<option value="' + escapeHtml(item.value) + '"></option>'
  ).join("");
  renderTierAdminMemberships();
  renderTierAdminGlobalUniversities();
}

function globalUniversityOptions() {
  const names = [...new Set(state.players.flatMap(playerUniversities))]
    .sort((nameA, nameB) => nameA.localeCompare(nameB, "ko"));
  return names.map((name) => ({
    name,
    count: state.players.filter((player) => playerUniversities(player).includes(name)).length
  }));
}

function renderTierAdminGlobalUniversities(preferredName = "") {
  const previous = preferredName || tierAdminGlobalUniversity.value;
  const options = globalUniversityOptions();
  tierAdminGlobalUniversity.innerHTML = options.map(({ name, count }) =>
    '<option value="' + escapeHtml(name) + '">' + escapeHtml(name) + ' · ' + count + '명</option>'
  ).join("");
  if (options.some((item) => item.name === previous)) tierAdminGlobalUniversity.value = previous;
  tierAdminGlobalRename.disabled = !options.length;
  tierAdminGlobalDelete.disabled = !options.length;
}

function renderTierAdminMemberships() {
  const player = adminSelectedPlayer();
  if (!player) {
    tierAdminTier.disabled = true;
    tierAdminRace.disabled = true;
    tierAdminCurrentUniversity.disabled = true;
    tierAdminUniversityChange.disabled = true;
    tierAdminPromotion.disabled = true;
    tierAdminMemberships.innerHTML = '<span class="tier-admin-fa-label">선수를 선택해 주세요.</span>';
    return;
  }
  tierAdminTier.disabled = false;
  tierAdminRace.disabled = false;
  tierAdminCurrentUniversity.disabled = false;
  tierAdminUniversityChange.disabled = false;
  const tierOptions = player.division === "men"
    ? [["갓", "갓티어"], ["킹", "킹티어"], ["잭", "잭티어"], ["조커", "조커티어"], ["스페이드", "스페이드티어"], ["베이비", "베이비티어"], ["FA", "FA"]]
    : [...Array.from({ length: 10 }, (_, tier) => [String(tier), tier + "티어"]), ["FA", "FA"]];
  tierAdminTier.innerHTML = tierOptions.map(([value, label]) =>
    '<option value="' + escapeHtml(value) + '">' + escapeHtml(label) + "</option>"
  ).join("");
  tierAdminTier.value = tierAdminCode(player.tier);
  tierAdminRace.value = ["T", "P", "Z"].includes(String(player.race || "").toUpperCase())
    ? String(player.race).toUpperCase()
    : "T";
  tierAdminPromotion.checked = Boolean(player.promotionLight);
  tierAdminPromotion.disabled = tierAdminTier.value === "FA";
  tierAdminRevert.textContent = player.customPlayer ? "등록 선수 삭제" : "모든 변경 원본으로 되돌리기";
  const universities = playerUniversities(player);
  tierAdminCurrentUniversity.value = universities[0] || "";
  tierAdminMemberships.innerHTML = universities.length
    ? universities.map((university) => [
        '<span class="tier-admin-membership">',
        escapeHtml(university),
        '<button type="button" data-remove-university="' + escapeHtml(university) + '"',
        ' aria-label="' + escapeHtml(university + " 소속 삭제") + '">×</button>',
        "</span>"
      ].join("")).join("")
    : '<span class="tier-admin-fa-label">FA · 소속 대학 없음</span>';
}

function setTierAdminControlsDisabled(disabled) {
  [
    tierAdminPlayerSearch,
    tierAdminNewName,
    tierAdminNewTier,
    tierAdminNewRace,
    tierAdminNewUniversity,
    tierAdminNewBroadcastId,
    tierAdminCreateConfirm,
    tierAdminCreateCancel,
    tierAdminTier,
    tierAdminRace,
    tierAdminCurrentUniversity,
    tierAdminUniversityChange,
    tierAdminPromotion,
    tierAdminUniversity,
    tierAdminAdd,
    tierAdminMakeFa,
    tierAdminRevert,
    tierAdminDelete,
    tierAdminGlobalUniversity,
    tierAdminGlobalNewName,
    tierAdminGlobalRename,
    tierAdminGlobalDelete
  ].forEach((control) => { control.disabled = disabled; });
  tierAdminPlayerSuggestions.querySelectorAll("button").forEach((button) => {
    button.disabled = disabled;
  });
  tierAdminMemberships.querySelectorAll("button").forEach((button) => {
    button.disabled = disabled;
  });
  if (!disabled) {
    renderTierAdminMemberships();
    renderTierAdminGlobalUniversities();
  }
}

async function readAdminResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "관리자 요청을 처리하지 못했습니다.");
  return data;
}

function updateTierAdminStorage(storage) {
  if (!storage || typeof storage !== "object") return;
  tierAdminStorage = {
    mode: String(storage.mode || "unknown"),
    durable: storage.durable === true,
    message: String(storage.message || "")
  };
  tierAdminDialog.classList.toggle("has-storage-warning", !tierAdminStorage.durable);
}

function savedAdminMessage(message) {
  return tierAdminStorage.durable
    ? message + " PostgreSQL에 영구 저장했습니다."
    : message;
}

function adminPlayerSnapshot(player) {
  return {
    name: player.customPlayer ? player.name : (player.realName || player.name),
    tier: player.tier,
    race: player.race,
    universities: playerUniversities(player),
    broadcastId: player.broadcastId || "",
    promotionLight: Boolean(player.promotionLight)
  };
}

async function checkTierAdminSession() {
  tierAdminStatus.textContent = "관리자 상태를 확인하고 있습니다.";
  try {
    const response = await fetch("/api/admin/status", { headers: { "Accept": "application/json" } });
    const data = await readAdminResponse(response);
    updateTierAdminStorage(data.storage);
    if (!data.configured) {
      tierAdminStatus.textContent = "Render 환경변수 TIER_ADMIN_PASSWORD를 먼저 설정해 주세요.";
      tierAdminPassword.disabled = true;
      setTierAdminView(false);
      return;
    }
    tierAdminPassword.disabled = false;
    tierAdminCsrf = data.csrf || "";
    setTierAdminView(Boolean(data.authenticated));
    tierAdminStatus.textContent = !tierAdminStorage.durable
      ? tierAdminStorage.message
      : (data.authenticated
        ? "로그인되었습니다. 변경 내용은 PostgreSQL에 영구 저장됩니다."
        : "관리자 비밀번호로 로그인해 주세요. 변경 내용은 PostgreSQL에 영구 저장됩니다.");
  } catch (error) {
    setTierAdminView(false);
    tierAdminStatus.textContent = error.message;
  }
}

async function saveTierAdminPlayer(changes, successMessage) {
  const player = adminSelectedPlayer();
  if (!player || tierAdminSaving) return;
  const playerName = player.customPlayer ? player.name : (player.realName || player.name);
  const tier = changes.tier ?? tierAdminCode(player.tier);
  const promotionLight = tier === "FA"
    ? false
    : (changes.promotionLight ?? Boolean(player.promotionLight));
  const universities = changes.universities ?? playerUniversities(player);
  tierAdminSaving = true;
  setTierAdminControlsDisabled(true);
  tierAdminStatus.textContent = "변경 내용을 저장하고 있습니다.";
  try {
    const response = await fetch("/api/admin/tier-memberships", {
      method: "PUT",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-CSRF-Token": tierAdminCsrf
      },
      body: JSON.stringify({
        playerName,
        playerSnapshot: adminPlayerSnapshot(player),
        universities,
        tier,
        promotionLight,
        race: changes.race ?? player.race
      })
    });
    const data = await readAdminResponse(response);
    updateTierAdminStorage(data.storage);
    if (!data.player || JSON.stringify(playerUniversities(data.player).sort()) !==
      JSON.stringify([...universities].sort())) {
      throw new Error("저장 후 서버 명단에서 변경 결과를 확인하지 못했습니다. 다시 확인해 주세요.");
    }
    state.players = state.players.filter((item) => keyOf(item.name) !== keyOf(player.name));
    state.players.push(player.realName
      ? { ...data.player, name: player.name, realName: player.realName }
      : data.player);
    saveTierRoster();
    render();
    renderTierAdminEditor(player.name);
    await loadRoster(false);
    renderTierAdminEditor(player.name);
    tierAdminStatus.textContent = savedAdminMessage(successMessage);
  } catch (error) {
    tierAdminStatus.textContent = error.message;
    if (/인증|로그인/.test(error.message)) {
      tierAdminCsrf = "";
      setTierAdminView(false);
    }
  } finally {
    tierAdminSaving = false;
    if (!tierAdminManager.hidden) setTierAdminControlsDisabled(false);
  }
}

function saveTierAdminMemberships(universities, successMessage) {
  return saveTierAdminPlayer({ universities }, successMessage);
}

async function changeTierAdminUniversity(remove) {
  if (tierAdminSaving) return;
  const oldName = tierAdminGlobalUniversity.value;
  const selected = globalUniversityOptions().find((item) => item.name === oldName);
  const newName = String(tierAdminGlobalNewName.value || "").replace(/\s+/g, " ").trim();
  if (!selected) {
    tierAdminStatus.textContent = "변경할 대학을 선택해 주세요.";
    return;
  }
  if (!remove && (!newName || newName === oldName || newName === "FA" || newName === "연합팀")) {
    tierAdminStatus.textContent = "새 대학 이름을 정확히 입력해 주세요.";
    return;
  }
  tierAdminSaving = true;
  setTierAdminControlsDisabled(true);
  tierAdminStatus.textContent = "서버에 저장된 대학 소속을 확인하고 있습니다.";
  try {
    const previewResponse = await fetch("/api/admin/tier-universities?name=" + encodeURIComponent(oldName), {
      headers: { "Accept": "application/json" }, cache: "no-store"
    });
    const preview = await readAdminResponse(previewResponse);
    if (!preview.count) throw new Error("서버 명단에서 해당 대학 소속 선수를 찾지 못했습니다. 티어표를 새로고침해 주세요.");
    const names = preview.players.join(", ");
    const action = remove
      ? `${oldName} 소속 ${preview.count}명(${names})을 전부 FA로 바꿀까요? 기존 선수 기록은 삭제되지 않습니다.`
      : `${oldName} 소속 ${preview.count}명(${names})의 대학 이름을 ${newName}(으)로 바꿀까요?`;
    if (!window.confirm(action)) {
      tierAdminStatus.textContent = "대학 변경을 취소했습니다.";
      return;
    }
    const wasSelected = state.selectedUniversity === oldName;
    tierAdminStatus.textContent = "대학 소속을 전체 변경하고 있습니다.";
    const response = await fetch("/api/admin/tier-universities", {
      method: remove ? "DELETE" : "PUT",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-CSRF-Token": tierAdminCsrf
      },
      body: JSON.stringify({ oldName, newName, expectedCount: preview.count, expectedPlayers: preview.players })
    });
    const data = await readAdminResponse(response);
    updateTierAdminStorage(data.storage);
    const refreshed = await loadRoster(false);
    if (wasSelected) {
      state.selectedUniversity = remove ? FREE_AGENTS : newName;
      saveTierViewState();
      render();
    }
    renderTierAdminEditor(tierAdminSelectedName);
    renderTierAdminGlobalUniversities(remove ? "" : newName);
    tierAdminGlobalNewName.value = "";
    tierAdminStatus.textContent = savedAdminMessage(
      remove ? `${oldName} 대학을 삭제하고 ${data.affected}명을 FA로 표시했습니다.`
        : `${oldName} 대학 이름을 ${newName}(으)로 바꾸고 ${data.affected}명에게 적용했습니다.`
    ) + (refreshed ? "" : " 화면을 새로고침해 표시를 확인해 주세요.");
  } catch (error) {
    tierAdminStatus.textContent = error.message;
  } finally {
    tierAdminSaving = false;
    if (!tierAdminManager.hidden) setTierAdminControlsDisabled(false);
  }
}

async function createTierAdminPlayer() {
  if (tierAdminSaving) return;
  const playerName = String(tierAdminNewName.value || "").replace(/\s+/g, " ").trim();
  const university = String(tierAdminNewUniversity.value || "").replace(/\s+/g, " ").trim();
  if (!playerName) {
    tierAdminStatus.textContent = "새 선수 이름을 입력해 주세요.";
    tierAdminNewName.focus();
    return;
  }
  tierAdminSaving = true;
  setTierAdminControlsDisabled(true);
  tierAdminStatus.textContent = playerName + " 선수를 등록하고 있습니다.";
  try {
    const response = await fetch("/api/admin/tier-players", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-CSRF-Token": tierAdminCsrf
      },
      body: JSON.stringify({
        playerName,
        tier: tierAdminNewTier.value,
        race: tierAdminNewRace.value,
        university,
        universities: university ? [university] : [],
        broadcastId: tierAdminNewBroadcastId.value
      })
    });
    const data = await readAdminResponse(response);
    updateTierAdminStorage(data.storage);
    await loadRoster(false);
    tierAdminSelectedName = playerName;
    renderTierAdminEditor(playerName);
    tierAdminStatus.textContent = savedAdminMessage(playerName + " 선수를 새 명단에 등록했습니다.");
  } catch (error) {
    tierAdminStatus.textContent = error.message;
  } finally {
    tierAdminSaving = false;
    if (!tierAdminManager.hidden) setTierAdminControlsDisabled(false);
  }
}

async function revertTierAdminMembership() {
  const player = adminSelectedPlayer();
  if (!player || tierAdminSaving) return;
  const playerName = player.customPlayer ? player.name : (player.realName || player.name);
  const customPlayer = Boolean(player.customPlayer);
  tierAdminSaving = true;
  setTierAdminControlsDisabled(true);
  tierAdminStatus.textContent = customPlayer
    ? "등록한 선수를 명단에서 삭제하고 있습니다."
    : "가져온 원본 명단으로 되돌리고 있습니다.";
  try {
    const response = await fetch("/api/admin/tier-memberships", {
      method: "DELETE",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-CSRF-Token": tierAdminCsrf
      },
      body: JSON.stringify({ playerName, playerSnapshot: adminPlayerSnapshot(player) })
    });
    const data = await readAdminResponse(response);
    updateTierAdminStorage(data.storage);
    await loadRoster(false);
    tierAdminSelectedName = "";
    renderTierAdminEditor();
    tierAdminStatus.textContent = savedAdminMessage(customPlayer
      ? playerName + " 등록 선수를 명단에서 삭제했습니다."
      : playerName + " 선수의 티어·승급불·소속을 가져온 원본으로 되돌렸습니다.");
  } catch (error) {
    tierAdminStatus.textContent = error.message;
  } finally {
    tierAdminSaving = false;
    if (!tierAdminManager.hidden) setTierAdminControlsDisabled(false);
  }
}

function render() {
  renderDivisionFilters();
  renderLiveOnlyToggle();
  renderUniversityFilters();
  if (!state.players.length) {
    board.innerHTML = '<div class="empty-card">표시할 티어 선수가 없습니다.</div>';
    return;
  }

  const visiblePlayers = state.players.filter(matchesActiveFilters);
  if (!visiblePlayers.length) {
    board.innerHTML = '<div class="empty-card">' +
      (state.liveOnly ? "현재 방송중인 선수가 없습니다." : "선택한 대학에 표시할 선수가 없습니다.") +
      "</div>";
    return;
  }

  const groups = new Map();
  for (const player of visiblePlayers) {
    if (!groups.has(player.tier)) groups.set(player.tier, []);
    groups.get(player.tier).push(player);
  }

  board.innerHTML = [...groups.entries()].map(([tier, players]) => {
    const tierLabel = tier === "FA" ? "FA" : tier + "티어";
    const raceSections = RACE_GROUPS.map((race) => raceSection(players, race)).join("");
    const unknownPlayers = players.filter((player) => !RACE_GROUPS.some((race) => race.code === player.race));
    const unknownSection = unknownPlayers.length
      ? '<section class="race-group race-unknown" aria-label="종족 미확인">' +
        '<div class="tier-cards">' + unknownPlayers.map(playerCard).join("") + "</div></section>"
      : "";
    const refreshing = state.refreshingTiers.has(String(tier));

    return [
      '<section class="tier-row" aria-labelledby="tier-' + escapeHtml(tier) + '">',
      '<header class="tier-header">',
      '<div class="tier-label"><strong id="tier-' + escapeHtml(tier) + '">' + escapeHtml(tierLabel) + "</strong>",
      '<span>' + players.length + "명</span></div>",
      '<button class="tier-refresh" type="button" data-tier="' + escapeHtml(tier) + '"' +
        (refreshing ? " disabled" : "") +
        ' aria-label="' + escapeHtml(tierLabel + " LIVE 새로고침") + '">' +
        (refreshing ? "확인 중…" : "↻ 새로고침") + "</button>",
      "</header>",
      '<div class="tier-races">' + raceSections + unknownSection + "</div>",
      "</section>"
    ].join("");
  }).join("");

  bindCards();
  scrollToInitialTier();
}

function scrollToInitialTier() {
  if (!initialTierScrollPending) return;
  if (scrollToTierFive()) initialTierScrollPending = false;
}

function scrollToTierFive() {
  const tierHeading = document.getElementById("tier-5티어") || document.getElementById("tier-5");
  const tierRow = tierHeading?.closest(".tier-row");
  if (!tierRow) return false;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const navHeight = document.querySelector(".site-nav")?.getBoundingClientRect().height || 0;
      const toolbarHeight = document.querySelector(".tier-filter-toolbar")?.getBoundingClientRect().height || 0;
      const top = window.scrollY + tierRow.getBoundingClientRect().top - navHeight - toolbarHeight - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    });
  });
  return true;
}

function bindCards() {
  board.querySelectorAll(".tier-refresh").forEach((button) => {
    button.addEventListener("click", () => refreshTierLive(button.dataset.tier));
  });

  board.querySelectorAll(".player-photo").forEach((image) => {
    image.addEventListener("error", () => retryPlayerPhoto(image));
  });

  board.querySelectorAll(".player-card").forEach((card) => {
    const openDestination = () => {
      const href = card.dataset.href;
      if (href && href !== "#") window.open(href, "_blank", "noopener,noreferrer");
    };
    card.addEventListener("click", (event) => {
      if (event.target.closest(".watch-link")) return;
      const hasAnimation = Boolean(card.querySelector(".player-photo")?.dataset.animatedSrc);
      const touchPreview = window.matchMedia("(hover: none)").matches && hasAnimation;
      const canPreview = card.classList.contains("is-live") || touchPreview;
      if (canPreview && !card.classList.contains("is-open")) {
        event.preventDefault();
        closeOpenCard();
        card.classList.add("is-open");
        state.openCard = card;
        syncProfileAnimations();
        if (card.classList.contains("is-live")) void refreshHoveredLiveCard(card);
        return;
      }
      openDestination();
    });
    card.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      const canPreview = card.classList.contains("is-live") ||
        Boolean(card.querySelector(".player-photo")?.dataset.animatedSrc);
      if (canPreview && !card.classList.contains("is-open")) {
        closeOpenCard();
        card.classList.add("is-open");
        state.openCard = card;
        syncProfileAnimations();
        if (card.classList.contains("is-live")) void refreshHoveredLiveCard(card);
        return;
      }
      openDestination();
    });
    card.addEventListener("mouseenter", () => {
      card.classList.add("is-hovered");
      syncProfileAnimations();
      if (card.classList.contains("is-live")) {
        refreshLiveThumbnail(card);
        setTimeout(() => {
          if (card.isConnected && card.matches(":hover")) void refreshHoveredLiveCard(card);
        }, 500);
      }
    });
    card.addEventListener("mouseleave", () => {
      card.classList.remove("is-hovered");
      syncProfileAnimations();
    });
    card.addEventListener("focusin", syncProfileAnimations);
    card.addEventListener("focusout", () => requestAnimationFrame(syncProfileAnimations));
  });

  observeProfilePhotos();
}

function refreshLiveThumbnail(card) {
  const image = card.querySelector(".popover-thumb img");
  const thumbnail = liveThumbnailUrl(state.liveByName.get(card.dataset.player), true);
  if (image && thumbnail && image.src !== thumbnail) image.src = thumbnail;
}

async function refreshHoveredLiveCard(card) {
  const key = card.dataset.player;
  const player = state.players.find((item) => keyOf(item.name) === key);
  if (!player || Date.now() - (liveHoverCheckedAt.get(key) || 0) < LIVE_HOVER_REFRESH_MS) return;
  liveHoverCheckedAt.set(key, Date.now());
  try {
    const statuses = await fetchLiveStatuses([player.name], true);
    const changed = mergeLiveStatuses(statuses);
    if (changed) render();
    else if (card.isConnected) refreshLiveThumbnail(card);
  } catch {
    liveHoverCheckedAt.delete(key);
  }
}

function closeOpenCard() {
  if (state.openCard) state.openCard.classList.remove("is-open");
  state.openCard = null;
  syncProfileAnimations();
}

function observeProfilePhotos() {
  profileObserver?.disconnect();
  if (!("IntersectionObserver" in window)) {
    board.querySelectorAll(".player-photo").forEach((image) => { image.dataset.inView = "1"; });
    syncProfileAnimations();
    return;
  }
  profileObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) entry.target.dataset.inView = entry.isIntersecting ? "1" : "0";
    syncProfileAnimations();
  }, { rootMargin: "80px 0px", threshold: 0.01 });
  board.querySelectorAll(".player-photo").forEach((image) => profileObserver.observe(image));
}

function syncProfileAnimations() {
  const photos = [...board.querySelectorAll(".player-photo")];
  const canAnimate = document.visibilityState === "visible" && !reducedMotion.matches;
  const candidates = canAnimate
    ? photos.filter((image) => {
        if (!image.dataset.animatedSrc || image.dataset.inView !== "1") return false;
        const card = image.closest(".player-card");
        if (card?.classList.contains("is-live")) return true;
        return card?.classList.contains("is-open") ||
          card?.classList.contains("is-hovered") ||
          card?.matches(":focus-within");
      }).sort((imageA, imageB) => {
        const cardA = imageA.closest(".player-card");
        const cardB = imageB.closest(".player-card");
        const selectedA = Number(cardA?.classList.contains("is-open") || cardA?.classList.contains("is-hovered") || cardA?.matches(":focus-within"));
        const selectedB = Number(cardB?.classList.contains("is-open") || cardB?.classList.contains("is-hovered") || cardB?.matches(":focus-within"));
        return selectedB - selectedA;
      })
    : [];
  const animated = new Set(candidates);

  for (const image of photos) {
    const shouldAnimate = animated.has(image);
    const target = shouldAnimate ? image.dataset.animatedSrc : image.dataset.staticSrc;
    image.classList.toggle("is-animated", shouldAnimate);
    if (!target || (image.currentSrc || image.src) === target) continue;
    image.src = target;
  }
}

function isCompleteTierRoster(players) {
  if (!Array.isArray(players) || !players.length) return false;
  if (!state.players.length) return true;
  if (players.length < state.players.length * 0.7) return false;
  const countByTier = (roster) => {
    const counts = new Map();
    for (const player of roster) {
      const key = String(player.division || "") + ":" + String(player.tier || "");
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  };
  const previous = countByTier(state.players);
  const incoming = countByTier(players);
  return [...previous].every(([tier, count]) => count < 5 || (incoming.get(tier) || 0) > 0);
}

async function loadRoster(force = false) {
  clearTimeout(rosterReturnTimer);
  rosterReturnTimer = null;
  rosterReturnPending = false;
  refreshButton.disabled = true;
  statusLine.textContent = force ? "최신 티어 명단을 확인하고 있습니다." : "";
  try {
    const response = await fetch("/api/tiers" + (force ? "?refresh=1" : ""));
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "티어 명단을 불러오지 못했습니다.");
    if (!isCompleteTierRoster(data.players)) {
      throw new Error("불완전한 티어 명단이 도착해 기존 명단을 유지합니다.");
    }
    state.players = data.players;
    saveTierRoster();
    keepRosterLiveStatuses();
    const sharedStatuses = Array.isArray(data.liveStatuses)
      ? new Map(data.liveStatuses.map((status) => [keyOf(status.name), status]))
      : new Map();
    if (sharedStatuses.size && !holdLiveSnapshotUntilRefresh) mergeLiveStatuses(sharedStatuses);
    subscribeLiveStatuses();
    render();
    if (force) {
      await loadLive(true);
    } else if (state.liveByName.size && fullLiveChecked) {
      updateLiveStatusLine();
      scheduleLivePoll();
    } else {
      await loadLive();
    }
    if (data.refreshing) await syncDailyRoster();
    return true;
  } catch (error) {
    if (!state.players.length) {
      board.innerHTML = '<div class="empty-card">' + escapeHtml(error.message) + "</div>";
      statusLine.textContent = "잠시 후 새로고침해 주세요.";
    } else {
      statusLine.textContent = "이전에 보던 티어표와 LIVE 표시를 유지하고 있습니다.";
    }
    return false;
  } finally {
    refreshButton.disabled = false;
  }
}

async function syncDailyRoster() {
  try {
    const response = await fetch("/api/tiers?wait=1");
    const data = await response.json();
    if (!response.ok || !isCompleteTierRoster(data.players)) return;
    state.players = data.players;
    saveTierRoster();
    keepRosterLiveStatuses();
    subscribeLiveStatuses();
    render();
    if (!state.liveByName.size) await loadLive();
  } catch {
    // 저장된 명단은 이미 표시 중이므로 다음 방문에서 다시 시도합니다.
  }
}

function statusSignature(status) {
  return JSON.stringify([
    Boolean(status?.isLive),
    status?.broadcastUrl || ""
  ]);
}

function statusDetailsSignature(status) {
  return JSON.stringify([
    status?.title || "",
    Number(status?.viewerCount || 0),
    status?.thumbnail || ""
  ]);
}

function updateLiveCardDetails(name, status) {
  const card = [...board.querySelectorAll(".player-card")]
    .find((item) => item.dataset.player === name);
  if (!card || !status.isLive) return;
  const title = card.querySelector(".popover-title");
  if (title) title.textContent = status.title || "현재 방송 중입니다.";
  const thumb = card.querySelector(".popover-thumb");
  if (thumb) thumb.dataset.viewers = formatViewers(status.viewerCount);
  const image = thumb?.querySelector("img");
  const thumbnail = liveThumbnailUrl(status);
  if (image && thumbnail && image.src !== thumbnail) image.src = thumbnail;
  const href = safeExternalUrl(status.broadcastUrl);
  if (href) {
    card.dataset.href = href;
    const link = card.querySelector(".watch-link");
    if (link) link.href = href;
  }
}

function mergeLiveStatuses(statuses) {
  let changed = 0;
  let updated = 0;
  for (const [name, status] of statuses) {
    // 방송국 조회 실패는 방송 종료 확인이 아닙니다.
    if (status?.stale || status?.available === false) continue;
    const incomingAt = Date.parse(status?.sharedAt || "");
    if (Number.isFinite(incomingAt) && Date.now() - incomingAt > LIVE_STATUS_MAX_AGE_MS) continue;
    const previous = state.liveByName.get(name);
    const previousAt = Date.parse(previous?.sharedAt || "");
    if (Number.isFinite(incomingAt) && Number.isFinite(previousAt) && incomingAt < previousAt) continue;
    const visibilityChanged = statusSignature(previous) !== statusSignature(status);
    const detailsChanged = statusDetailsSignature(previous) !== statusDetailsSignature(status);
    if (!visibilityChanged && !detailsChanged && incomingAt === previousAt) continue;
    if (visibilityChanged) changed += 1;
    else if (detailsChanged) updateLiveCardDetails(name, status);
    state.liveByName.set(name, status);
    updated += 1;
  }
  if (updated) saveLiveStatuses();
  return changed;
}

function expireStaleLiveStatuses() {
  if (state.loadingLive || holdLiveSnapshotUntilRefresh) return;
  let removed = 0;
  for (const [name, status] of state.liveByName) {
    const checkedAt = Date.parse(status?.sharedAt || "");
    if (!Number.isFinite(checkedAt) || Date.now() - checkedAt <= LIVE_DISPLAY_MAX_AGE_MS) continue;
    state.liveByName.delete(name);
    removed += 1;
  }
  if (!removed) return;
  saveLiveStatuses();
  updateLiveStatusLine();
  render();
}

function saveLiveStatuses() {
  try {
    sessionStorage.setItem(LIVE_STATUS_CACHE_KEY, JSON.stringify([...state.liveByName.entries()]));
  } catch {
    // 저장 공간을 사용할 수 없는 환경에서도 LIVE 갱신은 계속 동작합니다.
  }
}

function restoreLiveStatuses() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(LIVE_STATUS_CACHE_KEY) || "[]");
    if (!Array.isArray(saved) || !saved.length) return false;
    state.liveByName = new Map(saved.filter((entry) =>
      Array.isArray(entry) && entry.length === 2 &&
      Number.isFinite(Date.parse(entry[1]?.sharedAt || ""))));
    holdLiveSnapshotUntilRefresh = state.liveByName.size > 0;
    fullLiveChecked = holdLiveSnapshotUntilRefresh && sessionStorage.getItem(LIVE_FULL_CHECK_KEY) === "1";
    return state.liveByName.size > 0;
  } catch {
    return false;
  }
}

function keepRosterLiveStatuses() {
  const rosterNames = new Set(state.players.map((player) => keyOf(player.name)));
  state.liveByName = new Map(
    [...state.liveByName.entries()].filter(([name]) => rosterNames.has(name))
  );
}

function updateLiveStatusLine() {
  const names = state.players
    .filter((player) => matchesDivision(player) && matchesUniversity(player))
    .map((player) => player.name);
  const liveCount = names.reduce((count, name) => {
    return count + Number(Boolean(state.liveByName.get(keyOf(name))?.isLive));
  }, 0);
  statusLine.textContent = liveCount
    ? "현재 " + liveCount + "명이 방송 중입니다."
    : "현재 확인된 LIVE 방송이 없습니다.";
}

function subscribeLiveStatuses() {
  if (!liveSocket?.connected || !state.players.length) return;
  liveSocket.emit("live:subscribe", {
    names: state.players.map((player) => player.name)
  });
}

async function deleteTierAdminPlayer() {
  const player = adminSelectedPlayer();
  if (!player || tierAdminSaving) return;
  if (!window.confirm(player.name + " 선수를 티어표에서 삭제할까요?\n삭제 후에는 이 목록에 표시되지 않습니다.")) return;
  const playerName = player.customPlayer ? player.name : (player.realName || player.name);
  tierAdminSaving = true;
  setTierAdminControlsDisabled(true);
  tierAdminStatus.textContent = playerName + " 선수를 티어표에서 삭제하고 있습니다.";
  try {
    const response = await fetch("/api/admin/tier-players", {
      method: "DELETE",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-CSRF-Token": tierAdminCsrf
      },
      body: JSON.stringify({ playerName, playerSnapshot: adminPlayerSnapshot(player) })
    });
    const data = await readAdminResponse(response);
    updateTierAdminStorage(data.storage);
    await loadRoster(false);
    tierAdminSelectedName = "";
    renderTierAdminEditor();
    tierAdminStatus.textContent = savedAdminMessage(playerName + " 선수를 티어표에서 삭제했습니다.");
  } catch (error) {
    tierAdminStatus.textContent = error.message;
  } finally {
    tierAdminSaving = false;
    if (!tierAdminManager.hidden) setTierAdminControlsDisabled(false);
  }
}

function photoUrl(value) {
  const safe = safeExternalUrl(value);
  return safe;
}

function scheduleSharedLiveSync() {
  clearTimeout(liveSharedSyncTimer);
  liveSharedSyncTimer = null;
  if (document.visibilityState !== "visible") return;
  liveSharedSyncTimer = setTimeout(() => {
    expireStaleLiveStatuses();
    scheduleSharedLiveSync();
  }, LIVE_SHARED_SYNC_MS);
}

function connectLiveStatusSharing() {
  if (typeof window.io !== "function") return;
  liveSocket = window.io({ transports: ["websocket", "polling"] });
  liveSocket.on("connect", () => {
    subscribeLiveStatuses();
    scheduleSharedLiveSync();
  });
  liveSocket.on("live:statuses", (payload = {}) => {
    if (holdLiveSnapshotUntilRefresh) return;
    const statuses = Array.isArray(payload.statuses) ? payload.statuses : [];
    if (!statuses.length) return;
    const rosterNames = new Set(state.players.map((player) => keyOf(player.name)));
    const shared = new Map(
      statuses
        .filter((status) => rosterNames.has(keyOf(status?.name)))
        .map((status) => [keyOf(status.name), {
          ...status,
          sharedAt: status.sharedAt || payload.updatedAt
        }])
    );
    if (!shared.size) return;
    const changed = mergeLiveStatuses(shared);
    updateLiveStatusLine();
    if (changed) render();
  });
}

function scheduleLivePoll() {
  clearTimeout(livePollTimer);
  livePollTimer = null;
  if (document.visibilityState !== "visible") return;
  livePollTimer = setTimeout(() => {
    loadLive(false);
  }, LIVE_POLL_MS);
}

function scheduleRosterReturnRefresh() {
  clearTimeout(rosterReturnTimer);
  rosterReturnTimer = null;
  if (!rosterReturnPending || document.visibilityState !== "visible") return;
  rosterReturnTimer = setTimeout(() => { void loadRoster(); }, LIVE_POLL_MS);
}

async function loadLive(force = false) {
  if (!state.players.length) return;
  if (state.loadingLive) {
    pendingLiveReload = true;
    pendingLiveForce = pendingLiveForce || force;
    return;
  }
  state.loadingLive = true;
  countdown.textContent = "LIVE 확인 중";
  try {
    const names = state.players
      .filter((player) => matchesDivision(player) && matchesUniversity(player))
      .map((player) => player.name);
    if (!names.length) {
      statusLine.textContent = "현재 조건에 맞는 선수가 없습니다.";
      return;
    }
    const statuses = await fetchLiveStatuses(names, force);
    if (document.visibilityState !== "visible") return;
    if (names.every((name) => statuses.has(keyOf(name)))) {
      fullLiveChecked = true;
      try { sessionStorage.setItem(LIVE_FULL_CHECK_KEY, "1"); } catch { /* 저장이 불가능하면 이번 화면에서만 유지합니다. */ }
    }
    holdLiveSnapshotUntilRefresh = false;
    const changed = mergeLiveStatuses(statuses);
    updateLiveStatusLine();
    if (changed) render();
  } catch {
    statusLine.textContent = "LIVE 상태 확인이 지연되고 있습니다. 티어 명단은 정상적으로 볼 수 있습니다.";
  } finally {
    expireStaleLiveStatuses();
    countdown.textContent = "LIVE 15초마다 확인";
    state.loadingLive = false;
    if (pendingLiveReload) {
      const shouldForce = pendingLiveForce;
      pendingLiveReload = false;
      pendingLiveForce = false;
      void loadLive(shouldForce);
    } else {
      scheduleLivePoll();
    }
  }
}

async function fetchLiveStatuses(names, force = false) {
  const uniqueNames = [...new Set(names)];
  const statuses = new Map();
  // The live-status endpoint accepts at most 350 names per request.
  for (let offset = 0; offset < uniqueNames.length; offset += 350) {
    const batch = await fetchLiveBatch(uniqueNames.slice(offset, offset + 350), force);
    for (const item of batch.statuses) statuses.set(keyOf(item.name), { ...item, sharedAt: batch.updatedAt });
  }
  return statuses;
}

async function fetchLiveBatch(names, force) {
  const response = await fetch("/api/live-status", {
    method: "POST",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ names, refresh: force })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "방송 상태를 불러오지 못했습니다.");
  if (!Array.isArray(data.statuses)) throw new Error("LIVE 상태 응답 형식이 올바르지 않습니다.");
  return data;
}

async function refreshTierLive(tier) {
  const tierKey = String(tier || "");
  if (!tierKey || state.loadingLive || state.refreshingTiers.has(tierKey)) return;
  const players = state.players.filter((player) =>
    String(player.tier) === tierKey && matchesDivision(player) && matchesUniversity(player));
  if (!players.length) return;

  state.refreshingTiers.add(tierKey);
  render();
  try {
    const statuses = await fetchLiveStatuses(players.map((player) => player.name), true);
    mergeLiveStatuses(statuses);
    const tierLiveCount = [...statuses.values()].filter((item) => item.isLive).length;
    const tierLabel = tierKey === "FA" ? "FA" : tierKey + "티어";
    statusLine.textContent = tierLabel + " LIVE 상태를 갱신했습니다" +
      (tierLiveCount ? " · 현재 " + tierLiveCount + "명 방송 중" : "") + ".";
  } catch {
    statusLine.textContent = "해당 티어의 LIVE 상태를 갱신하지 못했습니다. 잠시 후 다시 눌러 주세요.";
  } finally {
    state.refreshingTiers.delete(tierKey);
    render();
  }
}

function positionTierAdminDialog(left, top) {
  const rect = tierAdminDialog.getBoundingClientRect();
  const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
  const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
  tierAdminDialog.style.left = Math.min(Math.max(8, left), maxLeft) + "px";
  tierAdminDialog.style.top = Math.min(Math.max(8, top), maxTop) + "px";
  tierAdminDialog.style.transform = "none";
}

function centerTierAdminDialog() {
  tierAdminDialog.style.removeProperty("left");
  tierAdminDialog.style.removeProperty("top");
  tierAdminDialog.style.removeProperty("transform");
}

refreshButton.addEventListener("click", () => loadRoster(true));
liveOnlyToggle.addEventListener("click", () => {
  state.liveOnly = !state.liveOnly;
  saveTierViewState();
  closeOpenCard();
  render();
  scrollToTierFive();
});
divisionFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-division-filter]");
  if (!button) return;
  state.selectedDivision = button.dataset.divisionFilter || ALL_DIVISIONS;
  state.selectedUniversity = ALL_UNIVERSITIES;
  saveTierViewState();
  closeOpenCard();
  render();
  void loadLive(false);
});
universityFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-university-filter]");
  if (!button) return;
  state.selectedUniversity = button.dataset.universityFilter || ALL_UNIVERSITIES;
  saveTierViewState();
  closeOpenCard();
  render();
  void loadLive(false);
});
tierAdminOpen.addEventListener("click", () => {
  if (!tierAdminDialog.open) tierAdminDialog.showModal();
  checkTierAdminSession();
});
tierAdminClose.addEventListener("click", () => tierAdminDialog.close());
tierAdminDialog.addEventListener("click", (event) => {
  if (event.target === tierAdminDialog) tierAdminDialog.close();
});
tierAdminHeader.addEventListener("pointerdown", (event) => {
  if (window.innerWidth < 640 || event.button !== 0 || event.target.closest("button")) return;
  const rect = tierAdminDialog.getBoundingClientRect();
  tierAdminDrag = {
    pointerId: event.pointerId,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top
  };
  tierAdminHeader.setPointerCapture(event.pointerId);
  tierAdminDialog.classList.add("is-dragging");
  event.preventDefault();
});
tierAdminHeader.addEventListener("pointermove", (event) => {
  if (!tierAdminDrag || event.pointerId !== tierAdminDrag.pointerId) return;
  positionTierAdminDialog(
    event.clientX - tierAdminDrag.offsetX,
    event.clientY - tierAdminDrag.offsetY
  );
});
tierAdminHeader.addEventListener("pointerup", (event) => {
  if (!tierAdminDrag || event.pointerId !== tierAdminDrag.pointerId) return;
  tierAdminHeader.releasePointerCapture(event.pointerId);
  tierAdminDrag = null;
  tierAdminDialog.classList.remove("is-dragging");
});
tierAdminHeader.addEventListener("pointercancel", () => {
  tierAdminDrag = null;
  tierAdminDialog.classList.remove("is-dragging");
});
tierAdminHeader.addEventListener("dblclick", (event) => {
  if (!event.target.closest("button")) centerTierAdminDialog();
});
tierAdminLogin.addEventListener("submit", async (event) => {
  event.preventDefault();
  tierAdminStatus.textContent = "로그인하고 있습니다.";
  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ password: tierAdminPassword.value })
    });
    const data = await readAdminResponse(response);
    updateTierAdminStorage(data.storage);
    tierAdminCsrf = data.csrf || "";
    tierAdminPassword.value = "";
    setTierAdminView(true);
    tierAdminStatus.textContent = tierAdminStorage.durable
      ? "로그인되었습니다. 변경 내용은 PostgreSQL에 영구 저장됩니다."
      : tierAdminStorage.message;
  } catch (error) {
    tierAdminStatus.textContent = error.message;
  }
});
tierAdminPlayerSearch.addEventListener("focus", renderTierAdminSuggestions);
tierAdminPlayerSearch.addEventListener("input", () => {
  closeTierAdminCreatePlayer();
  const exact = state.players.find((player) => keyOf(player.name) === keyOf(tierAdminPlayerSearch.value));
  tierAdminSelectedName = exact?.name || "";
  renderTierAdminMemberships();
  renderTierAdminSuggestions();
});
tierAdminPlayerSearch.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (tierAdminPlayerSuggestions.hidden) renderTierAdminSuggestions();
    else moveTierAdminSuggestion(event.key === "ArrowDown" ? 1 : -1);
    return;
  }
  if (event.key === "Enter" && !tierAdminPlayerSuggestions.hidden) {
    const buttons = [...tierAdminPlayerSuggestions.querySelectorAll("[data-player-name]")];
    const selected = buttons[Math.max(0, tierAdminSuggestionIndex)];
    if (selected) {
      event.preventDefault();
      selectTierAdminPlayer(selected.dataset.playerName);
    } else {
      const createButton = tierAdminPlayerSuggestions.querySelector("[data-create-player]");
      if (createButton) {
        event.preventDefault();
        openTierAdminCreatePlayer(createButton.dataset.createPlayer);
      }
    }
    return;
  }
  if (event.key === "Escape") hideTierAdminSuggestions();
});
tierAdminPlayerSuggestions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-player-name]");
  if (button) {
    selectTierAdminPlayer(button.dataset.playerName);
    return;
  }
  const createButton = event.target.closest("[data-create-player]");
  if (createButton) openTierAdminCreatePlayer(createButton.dataset.createPlayer);
});
tierAdminCreateConfirm.addEventListener("click", createTierAdminPlayer);
tierAdminCreateCancel.addEventListener("click", () => {
  closeTierAdminCreatePlayer();
  tierAdminPlayerSearch.focus();
  renderTierAdminSuggestions();
});
tierAdminTier.addEventListener("change", () => {
  const player = adminSelectedPlayer();
  if (!player) return;
  const tier = tierAdminTier.value;
  saveTierAdminPlayer(
    { tier, promotionLight: tier === "FA" ? false : tierAdminPromotion.checked },
    player.name + " 선수를 " + (tier === "FA" ? "FA" : tier + "티어") + "로 변경했습니다."
  );
});
tierAdminRace.addEventListener("change", () => {
  const player = adminSelectedPlayer();
  if (!player) return;
  const race = tierAdminRace.value;
  const raceLabel = ({ T: "테란", P: "프로토스", Z: "저그" })[race] || race;
  saveTierAdminPlayer(
    { race },
    player.name + " 선수의 종족을 " + raceLabel + "으로 변경했습니다."
  );
});
tierAdminUniversityChange.addEventListener("click", () => {
  const player = adminSelectedPlayer();
  if (!player) return;
  const university = String(tierAdminCurrentUniversity.value || "").replace(/\s+/g, " ").trim();
  if (university === "연합팀") {
    tierAdminStatus.textContent = "대학 이름을 정확히 입력하거나 비워서 FA로 변경해 주세요.";
    return;
  }
  const universities = university && university !== "FA" ? [university] : [];
  saveTierAdminPlayer(
    { universities },
    player.name + " 선수의 대학을 " + (universities[0] || "FA") + "로 변경했습니다."
  );
});
tierAdminCurrentUniversity.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  tierAdminUniversityChange.click();
});
tierAdminPromotion.addEventListener("change", () => {
  const player = adminSelectedPlayer();
  if (!player) return;
  saveTierAdminPlayer(
    { promotionLight: tierAdminPromotion.checked },
    player.name + " 선수의 승급불을 " + (tierAdminPromotion.checked ? "켰습니다." : "해제했습니다.")
  );
});
tierAdminAdd.addEventListener("click", () => {
  const player = adminSelectedPlayer();
  const university = String(tierAdminUniversity.value || "").replace(/\s+/g, " ").trim();
  if (!player || !university || university === "FA" || university === "연합팀") {
    tierAdminStatus.textContent = "추가할 대학 이름을 정확히 입력해 주세요.";
    return;
  }
  const next = [...new Set([...playerUniversities(player), university])];
  tierAdminUniversity.value = "";
  saveTierAdminMemberships(next, player.name + " 선수를 " + university + "에 추가했습니다.");
});
tierAdminMemberships.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-university]");
  if (!button) return;
  const player = adminSelectedPlayer();
  if (!player) return;
  const removed = button.dataset.removeUniversity;
  const next = playerUniversities(player).filter((university) => university !== removed);
  saveTierAdminMemberships(next, player.name + " 선수를 " + removed + "에서 제외했습니다.");
});
tierAdminMakeFa.addEventListener("click", () => {
  const player = adminSelectedPlayer();
  if (player) saveTierAdminMemberships([], player.name + " 선수를 FA로 변경했습니다.");
});
tierAdminGlobalRename.addEventListener("click", () => { void changeTierAdminUniversity(false); });
tierAdminGlobalDelete.addEventListener("click", () => { void changeTierAdminUniversity(true); });
tierAdminRevert.addEventListener("click", revertTierAdminMembership);
tierAdminDelete.addEventListener("click", deleteTierAdminPlayer);
tierAdminLogout.addEventListener("click", async () => {
  try {
    const response = await fetch("/api/admin/logout", {
      method: "POST",
      headers: { "Accept": "application/json", "X-CSRF-Token": tierAdminCsrf }
    });
    await readAdminResponse(response);
  } catch {
    // 세션이 이미 끝난 경우에도 로그인 화면으로 돌아갑니다.
  }
  tierAdminCsrf = "";
  setTierAdminView(false);
  tierAdminStatus.textContent = "로그아웃했습니다.";
});
document.addEventListener("visibilitychange", () => {
  syncProfileAnimations();
  if (document.visibilityState === "visible") {
    scheduleLivePoll();
    scheduleRosterReturnRefresh();
    subscribeLiveStatuses();
    scheduleSharedLiveSync();
  } else {
    if (state.liveByName.size) holdLiveSnapshotUntilRefresh = true;
    clearTimeout(livePollTimer);
    livePollTimer = null;
    clearTimeout(liveSharedSyncTimer);
    liveSharedSyncTimer = null;
    clearTimeout(rosterReturnTimer);
    rosterReturnTimer = null;
  }
});
window.addEventListener("pagehide", () => {
  clearTimeout(tierScrollSaveTimer);
  if (state.liveByName.size) holdLiveSnapshotUntilRefresh = true;
});
window.addEventListener("wheel", () => requestAnimationFrame(saveTierScrollY), { passive: true });
window.addEventListener("scroll", () => {
  clearTimeout(tierScrollSaveTimer);
  tierScrollSaveTimer = setTimeout(saveTierScrollY, 800);
}, { passive: true });
reducedMotion.addEventListener?.("change", syncProfileAnimations);
document.addEventListener("click", (event) => {
  if (!event.target.closest(".tier-admin-player-search")) hideTierAdminSuggestions();
  if (state.openCard && !state.openCard.contains(event.target)) closeOpenCard();
});
window.addEventListener("resize", () => {
  if (window.innerWidth < 640) {
    centerTierAdminDialog();
    return;
  }
  if (tierAdminDialog.style.transform === "none") {
    const rect = tierAdminDialog.getBoundingClientRect();
    positionTierAdminDialog(rect.left, rect.top);
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeOpenCard();
});

restoreTierViewState();
restoreLiveStatuses();
const returnScrollY = fullLiveChecked ? savedTierScrollY() : null;
if (returnScrollY !== null) initialTierScrollPending = false;
const restoredRoster = restoreTierRoster();
if (restoredRoster && returnScrollY !== null) {
  requestAnimationFrame(() => window.scrollTo({ top: returnScrollY, behavior: "auto" }));
} else if (!restoredRoster) {
  initialTierScrollPending = true;
}
connectLiveStatusSharing();
if (restoredRoster && fullLiveChecked) {
  rosterReturnPending = true;
  scheduleLivePoll();
  scheduleRosterReturnRefresh();
} else {
  void loadRoster();
}
