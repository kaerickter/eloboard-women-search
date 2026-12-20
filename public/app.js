const $ = (id) => document.getElementById(id);
const DEFAULT_NAME = "\uc774\uc544\uae7d";
const DEFAULT_WR_ID = "627";
const SEARCH_SESSION_KEY = "record-search-session-v3-local-iakkang-627";
const state = {
  query: "",
  data: null,
  selectedYear: "",
  selectedMonth: "",
  requestId: 0,
  activeController: null,
  matchupRows: []
};

function saveSearchSession() {
  if (!state.data) return;
  try {
    const name = $("nameInput").value;
    const session = { name, selectedYear: state.selectedYear, selectedMonth: state.selectedMonth };
    if (cleanName(name) !== cleanName(DEFAULT_NAME)) session.data = state.data;
    sessionStorage.setItem(SEARCH_SESSION_KEY, JSON.stringify(session));
  } catch {
    // 저장 공간이 부족한 경우 검색 기능은 그대로 사용합니다.
  }
}

function restoreSearchSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SEARCH_SESSION_KEY) || "null");
    if (!saved || typeof saved !== "object") return false;
    if (cleanName(saved.name) === cleanName(DEFAULT_NAME) || !saved.data) return false;
    validateSearchResponse(saved.data);
    $("nameInput").value = String(saved.name || DEFAULT_NAME);
    state.query = $("nameInput").value.trim();
    state.data = saved.data;
    state.selectedYear = String(saved.selectedYear || "");
    state.selectedMonth = String(saved.selectedMonth || "");
    render(saved.data);
    setSearchState("success", "이전에 보던 검색 결과를 복원했습니다.");
    return true;
  } catch {
    return false;
  }
}

const TXT = {
  win: "\uc2b9",
  loss: "\ud328",
  noData: "\ud45c\uc2dc\ud560 \ub370\uc774\ud130\uac00 \uc5c6\uc2b5\ub2c8\ub2e4.",
  noResult: "\uac80\uc0c9 \uacb0\uacfc\uac00 \uc5c6\uc2b5\ub2c8\ub2e4. \ud398\uc774\uc9c0 \uc218\ub97c \ub298\ub9ac\uac70\ub098 \uc774\ub984 \uc77c\ubd80\ub9cc \uc785\ub825\ud574\ubcf4\uc138\uc694.",
  detail: "\uc0c1\uc138",
  inputBy: "\uc785\ub825\uc790",
  loading: "\uac8c\uc2dc\ud310 \ub370\uc774\ud130\ub97c \ubd88\ub7ec\uc624\ub294 \uc911\uc785\ub2c8\ub2e4.",
  refreshing: "\uac8c\uc2dc\ud310\uc744 \uc0c8\ub85c \uac00\uc838\uc624\ub294 \uc911\uc785\ub2c8\ub2e4.",
  loadFail: "\ub370\uc774\ud130\ub97c \ubd88\ub7ec\uc624\uc9c0 \ubabb\ud588\uc2b5\ub2c8\ub2e4.",
  basis: "\uae30\uc900",
  pagesFrom: "bj_board",
  pagesUnit: "\ud398\uc774\uc9c0\uc5d0\uc11c",
  readUnit: "\uac1c \uc804\uc801\uc744 \uc77d\uc5c8\uc2b5\ub2c8\ub2e4.",
  gamesUnit: "\uac74",
  gameWord: "\uacbd\uae30",
  profileOpen: "\uc6d0\ubcf8 \ud504\ub85c\ud544",
  noProfile: "\uc120\uc218 \ud504\ub85c\ud544\uc744 \ucc3e\uc9c0 \ubabb\ud588\uc2b5\ub2c8\ub2e4.",
  candidates: "\ud6c4\ubcf4",
  total: "\ucd1d\uc804\uc801",
  women: "\uc5ec\uc131",
  mixed: "\ud63c\uc131",
  recent30: "\ucd5c\uadfc 30\uc77c",
  most: "\ucd5c\ub2e4 \ub9e4\uce58",
  profileMatches: "\uc120\ud0dd \uae30\uac04 \uc804\uc801",
  noPeriod: "\uae30\uac04\ubcc4 \uc804\uc801\uc744 \uacc4\uc0b0\ud560 \uc218 \uc5c6\uc2b5\ub2c8\ub2e4.",
  yearSuffix: "\ub144",
  monthSuffix: "\uc6d4",
  periodBasis: "\ud504\ub85c\ud544 \uc804\uc801 \uae30\uc900",
  opponentReady: "\uc0c1\ub300 \uc774\ub984\uc744 \uc785\ub825\ud558\uba74 \ucd5c\uadfc 90\uc77c \uc804\uc801\uc774 \ud45c\uc2dc\ub429\ub2c8\ub2e4.",
  opponentNoData: "\ucd5c\uadfc 90\uc77c \ub0b4 \ud574\ub2f9 \uc0c1\ub300\uc640\uc758 \uc804\uc801\uc774 \uc5c6\uc2b5\ub2c8\ub2e4.",
  recent90Basis: "\ucd5c\uadfc 90\uc77c \uae30\uc900"
};

function cleanName(value) {
  return String(value || "").replace(/\s+/g, "").toLowerCase();
}

function invalidDefaultProfile(data, name) {
  if (cleanName(name) !== cleanName(DEFAULT_NAME)) return false;
  const p = data?.profile;
  return !p || String(p.wrId) !== DEFAULT_WR_ID || cleanName(p.name) !== cleanName(DEFAULT_NAME) ||
    !p.total?.games || !Array.isArray(p.matches) || !p.matches.length;
}

function fmtPoint(value) {
  const sign = value > 0 ? "+" : "";
  return sign + Number(value || 0).toFixed(1);
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
}

function safeExternalUrl(value) {
  try {
    const url = new URL(String(value || ""), window.location.href);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function setSearchState(kind, message) {
  const status = $("status");
  status.dataset.state = kind;
  status.textContent = message;
  $("profile").setAttribute("aria-busy", kind === "loading" ? "true" : "false");
  $("searchButton").disabled = kind === "loading";
  $("refreshButton").disabled = kind === "loading";
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Accept": "application/json",
      ...(options.headers || {})
    }
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("서버가 올바른 JSON 응답을 보내지 않았습니다.");
  }
  if (!response.ok) throw new Error(data.error || "요청을 처리하지 못했습니다.");
  return data;
}

function autoDiaryStatusSuffix(sync) {
  if (!sync) return "";
  if (sync.error) return " · 스폰일지 자동등록을 다시 확인해 주세요.";
  if (Number(sync.imported) > 0) return " · 새 경기 " + Number(sync.imported) + "건을 스폰일지에 자동등록했습니다.";
  if (sync.initialized) return " · 현재 기록을 기준으로 스폰일지 자동등록을 시작했습니다.";
  return "";
}

function validateSearchResponse(data) {
  if (!data || typeof data !== "object") throw new Error("검색 응답 형식이 올바르지 않습니다.");
  if (!Array.isArray(data.matches) || !Array.isArray(data.players)) {
    throw new Error("검색 결과에 필요한 항목이 없습니다.");
  }
  if (data.profile != null && (typeof data.profile !== "object" || !String(data.profile.name || "").trim())) {
    throw new Error("선수 프로필 응답이 올바르지 않습니다.");
  }
  if (!String(data.fetchedAt || "").trim()) throw new Error("검색 결과의 갱신 시각이 없습니다.");
  return data;
}

async function fetchSearchJson(url, signal, attempts = 2) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const timeoutController = new AbortController();
    const abortFromCaller = () => timeoutController.abort();
    signal.addEventListener("abort", abortFromCaller, { once: true });
    const timeout = setTimeout(() => timeoutController.abort(), 30000);
    try {
      const response = await fetch(url, {
        signal: timeoutController.signal,
        headers: { "Accept": "application/json" }
      });
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error("서버가 올바른 JSON 응답을 보내지 않았습니다.");
      }
      if (response.ok) return validateSearchResponse(data);
      const error = new Error(data.error || TXT.loadFail);
      if (![502, 503, 504].includes(response.status) || attempt === attempts - 1) throw error;
      lastError = error;
    } catch (error) {
      if (signal.aborted) throw new DOMException("요청이 취소되었습니다.", "AbortError");
      lastError = error;
      if (attempt === attempts - 1) {
        if (error?.name === "AbortError") {
          throw new Error("검색 요청 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.");
        }
        if (error instanceof TypeError) {
          throw new Error("검색 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
        }
        throw error;
      }
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", abortFromCaller);
    }
  }
  throw lastError || new Error(TXT.loadFail);
}

function avatarMarkup(name, image) {
  const initial = Array.from(String(name || "?").trim())[0] || "?";
  const imageUrl = safeExternalUrl(image);
  const img = imageUrl ? '<img src="' + escapeHtml(imageUrl) + '" alt="' + escapeHtml(name) + ' 프로필 사진">' : "";
  return '<span class="player-photo">' + img + '<b aria-hidden="true">' + escapeHtml(initial) + '</b></span>';
}

function bindImageFallbacks(root) {
  root.querySelectorAll(".player-photo img").forEach((image) => {
    const fallback = () => { image.hidden = true; };
    image.addEventListener("error", fallback);
    if (image.complete && !image.naturalWidth) fallback();
  });
}

function personal(match, query) {
  const key = cleanName(query);
  const won = cleanName(match.winner).includes(key);
  const lost = cleanName(match.loser).includes(key);
  if (won) return { result: TXT.win, delta: match.point, opponent: match.loser };
  if (lost) return { result: TXT.loss, delta: -match.point, opponent: match.winner };
  return { result: "", delta: match.point, opponent: "" };
}

function renderMiniObject(target, object, formatter) {
  const entries = Object.entries(object || {});
  if (!entries.length) {
    target.innerHTML = '<div class="empty">' + TXT.noData + '</div>';
    return;
  }
  target.innerHTML = entries
    .sort((a, b) => {
      const av = typeof a[1] === "number" ? a[1] : a[1].games;
      const bv = typeof b[1] === "number" ? b[1] : b[1].games;
      return bv - av;
    })
    .slice(0, 20)
    .map(([name, value]) => formatter(name, value))
    .join("");
}

function getProfileRows(data) {
  return data && data.profile && Array.isArray(data.profile.matches) ? data.profile.matches : [];
}

function currentKoreaPeriod(date = new Date()) {
  const korea = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return {
    year: String(korea.getUTCFullYear()),
    month: String(korea.getUTCMonth() + 1).padStart(2, "0")
  };
}

function sortedYears(rows, date = new Date()) {
  const current = currentKoreaPeriod(date);
  return [...new Set([
    current.year,
    ...rows.map((row) => String(row.date || "").slice(0, 4)).filter(Boolean)
  ])]
    .sort((a, b) => b.localeCompare(a));
}

function sortedMonths(rows, year, date = new Date()) {
  const current = currentKoreaPeriod(date);
  const months = rows
    .filter((row) => String(row.date || "").startsWith(year + "-"))
    .map((row) => String(row.date || "").slice(5, 7))
    .filter(Boolean);
  if (year === current.year) months.push(current.month);
  return [...new Set(months)]
    .sort((a, b) => b.localeCompare(a));
}

function periodStats(rows) {
  let wins = 0;
  let losses = 0;
  for (const row of rows) {
    if (rowResult(row) === TXT.win) wins += 1;
    else if (rowResult(row) === TXT.loss) losses += 1;
  }
  const games = wins + losses;
  const rate = games ? Math.round((wins / games) * 1000) / 10 : 0;
  return { games, wins, losses, rate };
}

function formatKoreaDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function currentMatchWindow(now = new Date()) {
  const korea = new Date(now.getTime() + (9 * 60 * 60 * 1000));
  const calendarDay = formatKoreaDate(korea);
  const koreaMinutes = (korea.getUTCHours() * 60) + korea.getUTCMinutes();
  const beforeReset = koreaMinutes <= 360;
  const start = new Date(korea);
  if (beforeReset) start.setUTCDate(start.getUTCDate() - 1);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return {
    startDate: formatKoreaDate(start),
    endDate: formatKoreaDate(end),
    calendarDay,
    beforeReset
  };
}

function currentMatchDay(now = new Date()) {
  return currentMatchWindow(now).startDate;
}

function isCurrentMatchDayRow(row, window = currentMatchWindow()) {
  const date = String(row?.date || "");
  return date === window.startDate
    || (window.beforeReset && date === window.calendarDay);
}

function setPeriodValues(prefix, stats) {
  $(prefix + "Games").textContent = stats.games;
  $(prefix + "Wins").textContent = stats.wins;
  $(prefix + "Losses").textContent = stats.losses;
  $(prefix + "Rate").textContent = stats.rate + "%";
}

function resetResultPanels(message, className = "") {
  state.data = null;
  state.selectedYear = "";
  state.selectedMonth = "";
  $("yearSelect").innerHTML = "";
  $("monthSelect").innerHTML = "";
  $("periodLabel").textContent = message;
  $("yearRowLabel").textContent = "해당년도";
  $("monthRowLabel").textContent = "당월";
  setPeriodValues("year", { games: 0, wins: 0, losses: 0, rate: 0 });
  setPeriodValues("month", { games: 0, wins: 0, losses: 0, rate: 0 });
  setPeriodValues("day", { games: 0, wins: 0, losses: 0, rate: 0 });
  renderRaceRates(null);
  $("profileLink").innerHTML = "";
  $("playerChoices").innerHTML = "";
  $("profile").innerHTML = '<div class="empty ' + escapeHtml(className) + '">' + escapeHtml(message) + '</div>';
  resetMatchupPanel();
}

function rowResult(row) {
  if (row?.result === TXT.win || row?.result === TXT.loss) return row.result;
  return Number(row?.elo || 0) > 0 ? TXT.win : Number(row?.elo || 0) < 0 ? TXT.loss : "";
}

function joinUniqueMatchLabels(values) {
  const seen = new Set();
  return values
    .map((value) => String(value ?? "").trim())
    .filter((value) => {
      const key = value.replace(/\s+/g, " ").toLocaleLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(" · ");
}

function resetMatchupPanel() {
  if (!$('matchupPanel')) return;
  $('matchupPanel').hidden = true;
  $('matchupInput').value = '';
  $('matchupSummary').innerHTML = '<p class="matchup-hint">상대 이름을 입력하면 전체 및 최근 90일 전적이 표시됩니다.</p>';
  $('matchupRows').innerHTML = '';
}

function setSelectOptions(select, values, suffix) {
  select.innerHTML = values.map((value) => '<option value="' + value + '">' + value + suffix + '</option>').join("");
}

function selectedMonthRows(rows) {
  if (!state.selectedYear || !state.selectedMonth) return rows;
  const prefix = state.selectedYear + "-" + state.selectedMonth;
  return rows.filter((row) => String(row.date || "").startsWith(prefix));
}

function selectedCurrentMonth(date = new Date()) {
  const current = currentKoreaPeriod(date);
  return state.selectedYear === current.year && state.selectedMonth === current.month;
}

function selectedPeriodPrefix() {
  return state.selectedYear + "-" + state.selectedMonth;
}

function selectedMonthComplete(data) {
  const profile = data?.profile;
  return !profile?.periodPartial || (profile.periodCompleteMonths || []).includes(selectedPeriodPrefix());
}

function displayMonth(month) {
  return String(Number(month) || month);
}

function latestMatchDate(rows) {
  const dates = rows
    .map((row) => new Date(String(row.date || "") + "T00:00:00"))
    .filter((date) => !Number.isNaN(date.getTime()))
    .sort((a, b) => b - a);
  return dates[0] || null;
}

function recentRows(rows, days) {
  const latest = latestMatchDate(rows);
  if (!latest) return [];
  const from = new Date(latest);
  from.setDate(from.getDate() - (days - 1));
  return rows.filter((row) => {
    const date = new Date(String(row.date || "") + "T00:00:00");
    return !Number.isNaN(date.getTime()) && date >= from && date <= latest;
  });
}

function renderRaceRates(data) {
  const rows = getProfileRows(data);
  const totalGames = Number(data?.profile?.total?.games || 0);
  const hasCompleteRows = totalGames > 0 && rows.length >= totalGames && !data?.profile?.periodPartial;
  const yearPrefix = state.selectedYear ? state.selectedYear + "-" : "";
  const monthPrefix = state.selectedYear && state.selectedMonth
    ? state.selectedYear + "-" + state.selectedMonth
    : "";
  $("raceYearHeading").textContent = state.selectedYear ? state.selectedYear + "년 승률" : "해당 연도 승률";
  $("raceMonthHeading").textContent = state.selectedMonth ? Number(state.selectedMonth) + "월 승률" : "당월 승률";

  for (const race of ["T", "Z", "P"]) {
    const raceRows = rows.filter((row) => String(row.opponentRace || "").toUpperCase() === race);
    const yearRows = yearPrefix ? raceRows.filter((row) => String(row.date || "").startsWith(yearPrefix)) : [];
    const monthRows = monthPrefix ? raceRows.filter((row) => String(row.date || "").startsWith(monthPrefix)) : [];
    const parsedOverall = data && data.profile && data.profile.raceTotals
      ? data.profile.raceTotals.combined && data.profile.raceTotals.combined[race]
      : null;
    const officialOverall = parsedOverall && Number(parsedOverall.games) > 0 ? parsedOverall : null;
    const values = {
      Overall: officialOverall || (hasCompleteRows ? periodStats(raceRows) : null),
      Year: periodStats(yearRows),
      Month: periodStats(monthRows)
    };
    for (const [period, stats] of Object.entries(values)) {
      const element = $("race" + period + race);
      if (!stats) {
        element.textContent = "전체 전적 확인 불가";
        element.title = "전체 경기 목록이 완전하게 수집되지 않았습니다.";
        element.dataset.empty = "true";
        continue;
      }
      element.innerHTML = '<span class="race-stat-games">' + stats.games + '전</span>' +
        '<span class="race-stat-wins">' + stats.wins + '승</span>' +
        '<span class="race-stat-losses">' + stats.losses + '패</span>' +
        '<span class="race-stat-rate">' + stats.rate + '%</span>';
      element.title = stats.games + "전 " + stats.wins + "승 " + stats.losses + "패";
      element.dataset.empty = stats.games ? "false" : "true";
    }
  }
  const unclassifiedRows = rows.filter((row) => !["T", "Z", "P"].includes(String(row.opponentRace || "").toUpperCase()));
  const unclassifiedYearRows = yearPrefix ? unclassifiedRows.filter((row) => String(row.date || "").startsWith(yearPrefix)) : [];
  const unclassifiedMonthRows = monthPrefix ? unclassifiedRows.filter((row) => String(row.date || "").startsWith(monthPrefix)) : [];
  const unclassifiedOverall = data?.profile?.raceTotals?.unclassified;
  const unclassifiedValues = {
    Overall: unclassifiedOverall && Number(unclassifiedOverall.games) > 0
      ? unclassifiedOverall
      : (hasCompleteRows ? periodStats(unclassifiedRows) : null),
    Year: periodStats(unclassifiedYearRows),
    Month: periodStats(unclassifiedMonthRows)
  };
  for (const [period, stats] of Object.entries(unclassifiedValues)) {
    const element = $("race" + period + "Unknown");
    if (!element) continue;
    if (!stats) {
      element.textContent = "전체 전적 확인 불가";
      element.title = "전체 경기 목록이 완전하게 수집되지 않았습니다.";
      element.dataset.empty = "true";
      continue;
    }
    element.innerHTML = '<span class="race-stat-games">' + stats.games + '전</span>' +
      '<span class="race-stat-wins">' + stats.wins + '승</span>' +
      '<span class="race-stat-losses">' + stats.losses + '패</span>' +
      '<span class="race-stat-rate">' + stats.rate + '%</span>';
    element.title = stats.games + "전 " + stats.wins + "승 " + stats.losses + "패";
    element.dataset.empty = stats.games ? "false" : "true";
  }
  const unknownRow = $("raceOverallUnknown")?.closest?.(".race-rate-row");
  if (unknownRow) {
    unknownRow.hidden = !Object.values(unclassifiedValues).some((stats) => Number(stats?.games || 0) > 0);
  }
}

function renderPeriod(data) {
  const rows = getProfileRows(data);
  const current = currentKoreaPeriod();
  const years = sortedYears(rows);
  const yearSelect = $("yearSelect");
  const monthSelect = $("monthSelect");

  if (!years.includes(state.selectedYear)) state.selectedYear = current.year;
  const months = sortedMonths(rows, state.selectedYear);
  if (!months.includes(state.selectedMonth)) {
    state.selectedMonth = state.selectedYear === current.year
      ? current.month
      : (months[0] || "");
  }

  setSelectOptions(yearSelect, years, TXT.yearSuffix);
  setSelectOptions(monthSelect, months, TXT.monthSuffix);
  yearSelect.value = state.selectedYear;
  monthSelect.value = state.selectedMonth;
  $("yearRowLabel").textContent = state.selectedYear + TXT.yearSuffix;
  $("monthRowLabel").textContent = displayMonth(state.selectedMonth) + TXT.monthSuffix;

  const yearRows = rows.filter((row) => String(row.date || "").startsWith(state.selectedYear + "-"));
  const monthRows = rows.filter((row) => String(row.date || "").startsWith(state.selectedYear + "-" + state.selectedMonth));
  const matchWindow = currentMatchWindow();
  const dayRows = selectedCurrentMonth()
    ? monthRows.filter((row) => isCurrentMatchDayRow(row, matchWindow))
    : [];
  const year = periodStats(yearRows);
  const month = periodStats(monthRows);
  const day = periodStats(dayRows);

  $("periodLabel").textContent = (data.profile?.name || state.query || "선수") + " \u00b7 " + TXT.periodBasis;
  if (!selectedMonthComplete(data)) $("periodLabel").textContent += " · 선택한 달은 확인된 경기만 집계";
  $("dayRowLabel").innerHTML = "<span>당일</span><small>"
    + matchWindow.startDate + " 06:01 ~ " + matchWindow.endDate + " 06:00</small>";
  $("dayRowLabel").title = matchWindow.startDate + " 오전 06:01부터 "
    + matchWindow.endDate + " 오전 06:00까지";
  setPeriodValues("year", year);
  setPeriodValues("month", month);
  setPeriodValues("day", day);
}

function renderProfile(data) {
  const choices = data.players || [];
  $("playerChoices").innerHTML = choices.length > 1
    ? '<span class="small">' + TXT.candidates + '</span>' + choices.slice(0, 8).map((player) => '<button class="choice" type="button" data-name="' + escapeHtml(player.name) + '">' + escapeHtml(player.name) + '</button>').join("")
    : "";

  document.querySelectorAll(".choice").forEach((button) => {
    button.addEventListener("click", () => {
      $("nameInput").value = button.dataset.name;
      search(false);
    });
  });

  const profile = data.profile;
  if (!state.query.trim() || !profile) {
    $("profileLink").innerHTML = "";
    if (cleanName(state.query) === cleanName(DEFAULT_NAME)) {
      $("profile").innerHTML = '<div class="empty">로컬 이아깽 전적 보관본을 불러오지 못했습니다.</div>';
    } else {
      $("profile").innerHTML = '<div class="empty">' + TXT.noProfile + '</div>';
    }
    resetMatchupPanel();
    return;
  }

  const isIakkang = cleanName(profile.name) === cleanName(DEFAULT_NAME) && String(profile.wrId) === DEFAULT_WR_ID;
  const profileUrl = safeExternalUrl(profile.url);
  $("profileLink").innerHTML = isIakkang
    ? ""
    : profileUrl
      ? '<a class="detail-link" href="' + escapeHtml(profileUrl) + '" target="_blank" rel="noreferrer">' + TXT.profileOpen + '</a>'
      : "";
  const recordEntryButton = isIakkang
    ? '<button id="recordEntryOpen" class="record-entry-open" type="button">＋ 전적 등록</button>'
    : "";
  const detailedRecordButton = isIakkang
    ? '<button id="detailedRecordOpen" class="detailed-record-open" type="button">상세기록</button>'
    : "";
  const topStats = isIakkang
    ? '<div class="profile-inline-stats"><div class="profile-inline-stat"><span>총전적</span><strong>' + Number(profile.total?.games || profile.matches?.length || 0) + '경기</strong><small>' + Number(profile.total?.wins || 0) + '승 ' + Number(profile.total?.losses || 0) + '패</small></div><div class="profile-inline-stat"><span>최근 30일</span><strong>' + Number(profile.recent30?.games || 0) + '경기</strong><small>' + Number(profile.recent30?.wins || 0) + '승 ' + Number(profile.recent30?.losses || 0) + '패</small></div></div>'
    : '';
  const profileSummaryClass = "profile-summary-row";
  const cards = [
    !isIakkang && profile.total ? [TXT.total, profile.total.games + TXT.gameWord, profile.total.wins + TXT.win + " " + profile.total.losses + TXT.loss + " \u00b7 " + profile.total.rate + "%"] : null,
    !isIakkang && profile.women ? [TXT.women, profile.women.games + TXT.gameWord, profile.women.wins + TXT.win + " " + profile.women.losses + TXT.loss + " \u00b7 " + profile.women.rate + "%"] : null,
    !isIakkang && profile.mixed ? [TXT.mixed, profile.mixed.games + TXT.gameWord, profile.mixed.wins + TXT.win + " " + profile.mixed.losses + TXT.loss + " \u00b7 " + profile.mixed.rate + "%"] : null,
    !isIakkang && profile.recent30 ? [TXT.recent30, profile.recent30.games + TXT.gameWord, profile.recent30.wins + TXT.win + " " + profile.recent30.losses + TXT.loss] : null
  ].filter(Boolean);

  const most = (profile.mostMatches || []).length
    ? '<div class="profile-section"><h3>' + TXT.most + '</h3><div class="pill-row">' + profile.mostMatches.map((item) => {
      const itemUrl = safeExternalUrl(item.url);
      const label = escapeHtml(item.name) + ' ' + item.wins + TXT.win + ' ' + item.losses + TXT.loss;
      return itemUrl
        ? '<a class="pill" href="' + escapeHtml(itemUrl) + '" target="_blank" rel="noreferrer">' + label + '</a>'
        : '<span class="pill">' + label + '</span>';
    }).join("") + '</div></div>'
    : "";

  const periodRows = sortMatchesByRegistrationNewest(selectedMonthRows(profile.matches || []));
  const periodTitle = state.selectedYear && state.selectedMonth
    ? state.selectedYear + TXT.yearSuffix + " " + state.selectedMonth + TXT.monthSuffix + " " + TXT.profileMatches
    : TXT.profileMatches;
  const renderMatchRow = (match) => {
    const outcome = rowResult(match);
    const resultClass = outcome === TXT.win ? "result-win" : "result-loss";
    const event = joinUniqueMatchLabels([match.eventType, match.eventDetail, match.teamMatch, match.memo]);
    const format = [match.format, match.format !== "단판" && match.setNumber ? match.setNumber + "세트" : ""].filter(Boolean).join(" · ");
    return '<div class="profile-match ' + resultClass + '"><span data-label="날짜">' + escapeHtml(match.date) + '</span><strong data-label="상대">' + escapeHtml(match.opponent) + '</strong><span data-label="결과" class="match-result-text">' + escapeHtml(outcome || "미정") + '</span><span data-label="맵">' + escapeHtml(match.map || "미정") + '</span><span data-label="경기종류" class="profile-match-memo">' + escapeHtml(event || "미분류") + '</span><span data-label="경기방식·세트">' + escapeHtml(format || "미정") + '</span></div>';
  };
  const matchWindow = currentMatchWindow();
  const dayRows = selectedCurrentMonth()
    ? periodRows.filter((match) => isCurrentMatchDayRow(match, matchWindow))
    : [];
  const otherRows = periodRows.filter((match) => !isCurrentMatchDayRow(match, matchWindow));
  const dayGroup = dayRows.length
    ? '<section class="profile-day-group" aria-label="당일 전적"><div class="profile-day-group-title"><strong>당일 전적</strong><small>'
      + matchWindow.startDate + ' 06:01 ~ ' + matchWindow.endDate + ' 06:00</small></div>'
      + dayRows.map(renderMatchRow).join("") + '</section>'
    : "";
  const rows = dayRows.length || periodRows.length
    ? dayGroup + otherRows.map(renderMatchRow).join("")
    : '<div class="empty">' + TXT.noData + '</div>';

  const matchHeader = '<div class="profile-match profile-match-head"><span>날짜</span><span>상대</span><span>결과</span><span>맵</span><span>경기종류·대진</span><span>경기방식·세트</span></div>';

  const iakkangControls = isIakkang ? '<div class="archive-status">로컬 저장 전적 ' + Number(profile.total?.games || profile.matches?.length || 0) + '경기 · 새 기록은 전적 등록에서 추가</div>' : '';
  $("profile").innerHTML = '<div class="profile-title' + (isIakkang ? ' profile-title-iakkang' : '') + '"><div class="profile-identity">' + avatarMarkup(profile.name, profile.image) + '<div><strong>' + escapeHtml(profile.name) + '</strong><span>wr_id=' + profile.wrId + '</span></div></div>' + detailedRecordButton + topStats + (isIakkang ? '<div class="profile-actions">' + recordEntryButton + '</div>' : '') + '</div>' +
    '<div class="' + profileSummaryClass + '"><div class="profile-cards">' + cards.map((card) => '<div class="profile-card"><span>' + card[0] + '</span><strong>' + card[1] + '</strong><small>' + card[2] + '</small></div>').join("") + '</div></div>' +
    iakkangControls +
    most +
    '<div class="profile-section profile-period-section"><h3>' + periodTitle + '</h3><div class="profile-table">' + matchHeader + rows + '</div></div>';
  bindImageFallbacks($("profile"));
  if (isIakkang) {
    bindRecordEntryButton();
    bindDetailedRecordDialog(profile);
  }
  prepareMatchupPanel(profile);
}

const DETAILED_RECORD_CATEGORIES = [
  ["프로리그", "pro_league"], ["팀리그", "team_event"], ["대학리그", "college_event"],
  ["대학컵대회", "college_cup"], ["대학대전", "college_war"], ["미니대전", "college_mini"], ["개인리그", "solo_event"], ["스폰","sponsored"]
];
const IAKKANG_UNIVERSITY_PERIODS = [
  ["보신대", "2023-11-07", "2023-12-29"], ["우끼끼즈", "2024-02-02", "2024-12-04"],
  ["케이대", "2024-12-17", "2025-04-18"], ["JSA", "2025-05-05", "2025-07-17"],
  ["흑카데미", "2025-08-14", "2026-07-09"], ["뉴캣슬", "2026-07-25", ""]
];
const IAKKANG_TIER_PERIODS = [
  ["5티어", "2026-09-21", ""], ["6티어", "2024-12-24", "2026-09-20"],
  ["7티어", "2024-03-08", "2024-12-23"], ["8티어", "2023-10-31", "2024-03-07"],
  ["베이비", "2023-10-16", "2023-10-30"]
];

function detailedScore(wins, losses) {
  return '<em class="detail-win">' + wins + '승</em> <em class="detail-loss">' + losses + '패</em>';
}
function detailedRecordMarkup(profile) {
  const rows = profile.matches || [];
  const byStage = new Map();
  for (const row of rows) {
    const stage = stageKey(row);
    if (!byStage.has(stage)) byStage.set(stage, []);
    byStage.get(stage).push(row);
  }
  const categoryLinks = DETAILED_RECORD_CATEGORIES.map(([label, category]) => {
    const group = byStage.get(category) || [];
    return '<button type="button" data-detail-category="' + category + '">' + escapeHtml(label) + '<span>' + group.length + '전 · ' + detailedScore(group.filter(r=>rowResult(r)===TXT.win).length, group.filter(r=>rowResult(r)===TXT.loss).length) + '</span></button>';
  }).join("");
  const universityCards = IAKKANG_UNIVERSITY_PERIODS.map(([name, start, end]) => {
    const selected = detailedSchoolRows(rows,name,start,end);
    const sponsors = (byStage.get("sponsored") || []).filter(row => row.date >= start && (!end || row.date <= end));
    const sponsorLine = '(스폰 ' + sponsors.length + '전 ' + detailedScore(sponsors.filter(r=>rowResult(r)===TXT.win).length, sponsors.filter(r=>rowResult(r)===TXT.loss).length) + ')';
    const wins = selected.filter((row) => rowResult(row) === TXT.win).length;
    const losses = selected.filter((row) => rowResult(row) === TXT.loss).length;
    const decided = wins + losses;
    const rate = decided ? (wins * 100 / decided).toFixed(1) : "0.0";
    const width = decided ? Math.round(wins * 100 / decided) : 0;
    const periodLabel = start.slice(2).replaceAll("-", ".") + "–" + (end ? end.slice(2).replaceAll("-", ".") : "현재");
    return '<button type="button" class="detailed-university-card" data-detail-university="' + escapeHtml(name) + '" data-detail-start="' + start + '" data-detail-end="' + end + '"><span class="detailed-university-title"><strong>' + escapeHtml(name) + '</strong><b>' + rate + '%</b></span><small>대표 ' + detailedScore(wins, losses) + ' · ' + selected.length + '경기　'+sponsorLine+'</small><span class="detailed-rate-track"><i style="width:' + width + '%"></i></span><small class="detailed-period-label">' + periodLabel + ' · 대표 경기 보기</small></button>';
  }).join("");
  const tierCards = IAKKANG_TIER_PERIODS.map(([name, start, end]) => {
    const selected = rows.filter((row) => {
      const date = String(row.date || "").slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= start && (!end || date <= end);
    });
    const wins = selected.filter((row) => rowResult(row) === TXT.win).length;
    const losses = selected.filter((row) => rowResult(row) === TXT.loss).length;
    const decided = wins + losses;
    const rate = decided ? (wins * 100 / decided).toFixed(1) : "0.0";
    const width = decided ? Math.round(wins * 100 / decided) : 0;
    const periodLabel = start.replaceAll("-", ".") + "–" + (end ? end.replaceAll("-", ".") : "현재");
    return '<button type="button" class="detailed-university-card detailed-tier-card" data-detail-tier="' + escapeHtml(name) + '" data-detail-start="' + start + '" data-detail-end="' + end + '"><span class="detailed-university-title"><strong>' + escapeHtml(name) + '</strong><b>' + rate + '%</b></span><small>' + detailedScore(wins, losses) + ' · ' + selected.length + '경기 · ' + periodLabel + '</small><span class="detailed-rate-track"><i style="width:' + width + '%"></i></span></button>';
  }).join("");
  return '<section class="detailed-category-section"><h3>무대별 전적</h3><p class="detailed-help">전적등록으로 저장한 경기까지 포함해 항목별로 확인합니다.</p><div class="detailed-category-links">' + categoryLinks + '</div></section>' +
    '<section class="detailed-university-section"><div class="detailed-section-title"><div><h3>소속 대학별 전적</h3><p>알려주신 소속 기간 안의 저장 경기를 집계합니다. 대학 카드를 누르면 경기 목록을 확인할 수 있습니다.</p></div></div><div class="detailed-university-grid">' + universityCards + '</div></section>' +
    '<section class="detailed-tier-section"><div class="detailed-section-title"><div><h3>티어별 이력</h3><p>티어 변경일 기준으로 저장 경기의 승·패와 경기 수를 집계합니다.</p></div></div><div class="detailed-tier-grid">' + tierCards + '</div></section>' +
    '<section id="detailedMatchResults" class="detailed-match-results" aria-live="polite"><p>무대·대학·티어를 선택하면 해당 전적을 볼 수 있습니다.</p></section>';
}

function detailedSchoolRows(rows,name,start,end) {
  return rows.filter(row => {
    const date = String(row.date || "").slice(0,10);
    const team = String(row.teamMatch || "").split(/\s*vs\.?\s*/i);
    if (date < start || (end && date > end) || (!team[0].trim() && row.source!=="manual") || stageKey(row)==="sponsored") return false;
    return team[0].trim()===name || (row.source==="manual" && !team[0].trim() &&
      ["college_event","college_cup","college_war","college_mini"].includes(stageKey(row)));
  });
}
function stageKey(row) {
  const key = v => String(v || "").replace(/\s/g,"").toLowerCase();
  // 공식 프로리그 목록에서 확인된 아라미전 두 세트. 다른 팀리그에는 적용하지 않는다.
  if(row.date==="2026-12-11" && row.opponent==="아라미" && row.map==="라데온" && /^낑pl[12]세트[45]경기$/.test(key(row.memo))) return "pro_league";
  for (const [name,code] of DETAILED_RECORD_CATEGORIES) {
    if ([row.category,row.eventType].some(v=>key(v)===code || key(v)===key(name))) return code;
  }
  const e=key(row.eventType);
  if(e==="눈썩리그") return "pro_league";
  if(e==="허접스타리그") return "team_event";
  if(e==="노스타워즈") return "college_cup";
  if(["k-중만컵","박퍼니정선숲퍼컵"].includes(e)) return "college_event";
  if(["멸망전","마예준배마범컵5,6티어대회","시조새배식초퀸유스,8티어대회시즌1","하두링&두방시배5,6티어리그","hm배커널컵5,6티어대회"].includes(e)) return "solo_event";
  if(e==="ck") return "team_event";
  if(e.endsWith("프로리그")) return "pro_league";
  if(e.endsWith("대학리그") || /^jpl시즌/.test(e)) return "college_event";
  if(/^lasl시즌/.test(e) || e==="끝장전") return "solo_event";
  return "";
}
function matchesForDetailedCategory(rows, category) {
  return rows.filter(row=>stageKey(row)===category);
}

function detailedMatchRowsMarkup(rows, heading) {
  const sorted = sortMatchesByRegistrationNewest(rows);
  if (!sorted.length) return '<div class="detailed-results-head"><h3>' + escapeHtml(heading) + ' <small>0경기</small></h3><button type="button" class="detailed-back-button" data-detail-back>상세기록 메인으로</button></div><div class="detailed-empty">' + escapeHtml(heading) + '에 해당하는 저장 전적이 없습니다.</div>';
  return '<div class="detailed-results-head"><h3>' + escapeHtml(heading) + ' <small>' + sorted.length + '경기</small></h3><button type="button" class="detailed-back-button" data-detail-back>상세기록 메인으로</button></div><div class="detailed-match-list">' + sorted.map((row) => {
    const result = rowResult(row) || "미정";
    const opponent = row.opponent || row.name || "상대 미상";
    const tags = joinUniqueMatchLabels([row.eventType, row.eventDetail, row.teamMatch, row.memo]);
    const format = [row.format, row.format && row.format !== "단판" && row.setNumber ? row.setNumber + "세트" : ""].filter(Boolean).join(" · ");
    return '<div class="detailed-match-row"><time>' + escapeHtml(row.date || "날짜 미상") + '</time><strong class="' + (result === TXT.win ? "result-win" : result === TXT.loss ? "result-loss" : "") + '">' + escapeHtml(result) + '</strong><span>' + escapeHtml(opponent) + '</span><span>' + escapeHtml(row.map || "맵 미정") + '</span><span>' + escapeHtml(format || "방식 미상") + '</span><small>' + escapeHtml(tags || "") + '</small></div>';
  }).join("") + '</div>';
}

function bindDetailedRecordDialog(profile) {
  const dialog = $("detailedRecordDialog");
  const open = $("detailedRecordOpen");
  const close = $("detailedRecordClose");
  if (!dialog || !open || !close) return;
  const updateCards = () => {
    if (dialog.renderedMatches && dialog.renderedMatches === profile.matches) return;
    $("detailedRecordContent").innerHTML = detailedRecordMarkup(profile);
    dialog.renderedMatches = profile.matches;
  };
  if (dialog.open) updateCards();
  open.addEventListener("click", () => {
    updateCards();
    dialog.showModal();
    const box = dialog.getBoundingClientRect();
    Object.assign(dialog.style,{margin:"0",inset:"auto",left:Math.max(0,Math.min(box.left,innerWidth-box.width))+"px",top:Math.max(0,Math.min(box.top,innerHeight-box.height))+"px"});
  });
  const head = dialog.querySelector(".detailed-record-head");
  head.onpointerdown = e => {
    if(e.button!==0 || e.target.closest("button")) return;
    const box=dialog.getBoundingClientRect(), dx=e.clientX-box.left, dy=e.clientY-box.top;
    head.setPointerCapture(e.pointerId);
    head.onpointermove = move => {
      if(move.pointerId!==e.pointerId) return;
      dialog.style.left=Math.max(0,Math.min(innerWidth-box.width,move.clientX-dx))+"px";
      dialog.style.top=Math.max(0,Math.min(innerHeight-box.height,move.clientY-dy))+"px";
    };
    head.onlostpointercapture=()=>{head.onpointermove=null};
  };
  close.onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };
  const content = $("detailedRecordContent");
  content.onclick = (event) => {
    const categoryButton = event.target.closest("[data-detail-category]");
    const universityButton = event.target.closest("[data-detail-university]");
    const tierButton = event.target.closest("[data-detail-tier]");
    const backButton = event.target.closest("[data-detail-back]");
    let matches = [];
    let heading = "";
    if (categoryButton) {
      const category = categoryButton.dataset.detailCategory;
      heading = DETAILED_RECORD_CATEGORIES.find(([, value]) => value === category)?.[0] || "분류 미확인";
      matches = matchesForDetailedCategory(profile.matches || [], category);
    } else if (universityButton) {
      heading = universityButton.dataset.detailUniversity + " 소속 기간 전적";
      const start = universityButton.dataset.detailStart;
      const end = universityButton.dataset.detailEnd;
      matches = detailedSchoolRows(profile.matches || [],universityButton.dataset.detailUniversity,start,end);
    } else if (tierButton) {
      heading = tierButton.dataset.detailTier + " 전적";
      const start = tierButton.dataset.detailStart;
      const end = tierButton.dataset.detailEnd;
      matches = (profile.matches || []).filter((row) => {
        const date = String(row.date || "").slice(0, 10);
        return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= start && (!end || date <= end);
      });
    } else if (backButton) {
      $("detailedMatchResults").innerHTML = '<p>무대 또는 대학·티어를 선택하면 해당 저장 전적이 여기에 표시됩니다.</p>';
      return;
    }
    if (heading) $("detailedMatchResults").innerHTML = detailedMatchRowsMarkup(matches, heading);
  };
}

function prepareMatchupPanel(profile) {
  const panel = $("matchupPanel");
  if (!panel) return;
  const previousQuery = panel.hidden ? "" : $("matchupInput").value;
  const enabled = profile && cleanName(profile.name) === cleanName(DEFAULT_NAME) && String(profile.wrId) === DEFAULT_WR_ID;
  panel.hidden = !enabled;
  if (enabled) {
    state.matchupRows = Array.isArray(profile.matches) ? profile.matches : [];
    $("matchupInput").value = previousQuery;
    if (previousQuery) renderOpponentMatchup();
    else {
      $("matchupSummary").innerHTML = '<p class="matchup-hint">상대 이름을 입력하고 검색하면 저장된 전체 전적과 최근 90일 전적을 대조합니다.</p>';
      $("matchupRows").innerHTML = "";
    }
  } else {
    state.matchupRows = [];
  }
}

function resultSummary(rows) {
  const wins = rows.filter((row) => rowResult(row) === TXT.win).length;
  const losses = rows.filter((row) => rowResult(row) === TXT.loss).length;
  const games = wins + losses;
  return { wins, losses, games, rate: games ? Math.round(wins * 1000 / games) / 10 : 0 };
}

function renderOpponentMatchup() {
  const query = cleanName($("matchupInput").value);
  const allRows = state.matchupRows || [];
  if (!query) {
    $("matchupSummary").innerHTML = '<p class="matchup-hint">상대 이름을 입력해 주세요.</p>';
    $("matchupRows").innerHTML = "";
    return;
  }
  const names = [...new Set(allRows.map((row) => String(row.opponent || "").trim()).filter((name) => cleanName(name).includes(query)))];
  const exact = names.find((name) => cleanName(name) === query);
  if (!exact && names.length > 1) {
    $("matchupSummary").innerHTML = '<p class="matchup-hint">이름이 겹칩니다. 선수 이름을 더 입력해 주세요: ' + names.slice(0, 8).map(escapeHtml).join(" · ") + '</p>';
    $("matchupRows").innerHTML = "";
    return;
  }
  if (!names.length) {
    $("matchupSummary").innerHTML = '<p class="matchup-hint">저장된 전적에서 해당 상대를 찾지 못했습니다.</p>';
    $("matchupRows").innerHTML = "";
    return;
  }
  const opponent = exact || names[0];
  const normalized = cleanName(opponent);
  const matches = allRows.filter((row) => cleanName(row.opponent) === normalized);
  const today = new Date();
  const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 89);
  const recent = matches.filter((row) => {
    const date = new Date(String(row.date || "") + "T00:00:00");
    return !Number.isNaN(date.getTime()) && date >= cutoff && date <= today;
  });
  const all = resultSummary(matches), recentStats = resultSummary(recent);
  const card = (label, stats) => '<div class="matchup-stat matchup-stat-' + (label === "전체" ? "all" : "recent") + '"><h4>' + label + ' 전적</h4><div class="matchup-stat-metrics"><div><span>전적</span><b>' + stats.games + '전</b></div><div class="matchup-wins"><span>승</span><b>' + stats.wins + '승</b></div><div class="matchup-losses"><span>패</span><b>' + stats.losses + '패</b></div><div><span>승률</span><b>' + stats.rate + '%</b></div></div></div>';
  $("matchupSummary").innerHTML = '<div class="matchup-opponent-name">' + escapeHtml(opponent) + ' 상대전적</div><div class="matchup-stat-grid">' + card('전체', all) + card('최근 90일', recentStats) + '</div>';
  const rows = matches.map((row) => {
    const result = rowResult(row);
    const team = joinUniqueMatchLabels([row.eventType, row.eventDetail, row.teamMatch, row.memo]);
    const format = [row.format, row.format !== '단판' && row.setNumber ? row.setNumber + '세트' : ''].filter(Boolean).join(' · ');
    return '<div class="matchup-match ' + (result === TXT.win ? 'result-win' : 'result-loss') + '"><time>' + escapeHtml(row.date) + '</time><b>' + escapeHtml(result || '미정') + '</b><span>' + escapeHtml(row.map || '맵 미정') + '</span><small>' + escapeHtml([team, format].filter(Boolean).join(' · ')) + '</small></div>';
  }).join('');
  $("matchupRows").innerHTML = rows || '<p class="matchup-hint">표시할 전적이 없습니다.</p>';
}

let recordSetDrafts = [];
let recordActiveSet = 0;
let recordRevealedSets = 1;
let recordTierRosterPromise = null;
let recordTierRoster = null;
let recordRaceLookupTimer = null;
let recordOpponentRaceValue = "";
let manualRecordMutationInFlight = false;
const RECORD_MAP_OPTIONS = ["라데온", "녹아웃", "애티튜드", "폴리포이드", "오디세이", "옥타곤", "백룡", "아이올로스", "컬러리스 페이트", "네오 실피드", "마리골드", "폴스타"];
function bindRecordEntryButton() {
  const button = $("recordEntryOpen");
  if (button) button.addEventListener("click", openRecordEntryDialog);
}

function openRecordEntryDialog() {
  const dialog = $("recordEntryDialog");
  if (manualRecordMutationInFlight) return;
  if (!dialog.open) {
    $("recordEntryForm").reset();
    const today = currentKoreaPeriod();
    const now = new Date();
    const localDate = new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    $("recordDate").value = localDate || today.year + "-" + today.month + "-01";
    $("recordEntryStatus").textContent = "";
    recordOpponentRaceValue = "";
    updateRecordRaceBadge();
    $("recordOpponentOptions").replaceChildren();
    recordSetDrafts = [];
    recordActiveSet = 0;
    recordRevealedSets = 1;
    $("manualRecordOpponentFilter").value = "";
    $("manualRecordDateFilter").value = "";
    $("recordSetList").innerHTML = "";
    renderRecordSets();
    renderManualRecordManagement();
    dialog.showModal();
    $("recordOpponent").focus();
  }
}

function captureRecordSets() {
  const nextDrafts = [...recordSetDrafts];
  [...document.querySelectorAll(".record-set")].forEach((card, index) => {
    const setIndex = Number(card.dataset.setNumber) - 1;
    const draftIndex = Number.isInteger(setIndex) && setIndex >= 0 ? setIndex : index;
    nextDrafts[draftIndex] = {
      result: card.querySelector(".record-set-result").value,
      map: recordSetMapValue(card),
      memo: card.querySelector(".record-set-memo").value.trim()
    };
  });
  recordSetDrafts = nextDrafts;
}

function recordSetMapValue(card) {
  const selectedButton = card.querySelector(".record-map-option.is-selected");
  if (selectedButton && selectedButton.dataset.map !== "__custom__") {
    return String(selectedButton.dataset.map || "").trim();
  }
  return String(card.querySelector(".record-set-map")?.value || "").trim();
}

function renderRecordSets() {
  captureRecordSets();
  const format = $("recordFormat").value;
  const count = Number(format.match(/^\d+/)?.[0]) || 1;
  const previous = recordSetDrafts;
  $("recordSetList").innerHTML = Array.from({ length: count }, (_, index) => {
    const draft = previous[index] || {};
    const opponent = escapeHtml($("recordOpponent").value.trim() || "상대 선수");
    const pickedMap = draft.map || "";
    const mapButtons = RECORD_MAP_OPTIONS.map((map) => '<button type="button" class="record-map-option ' + (pickedMap === map ? "is-selected" : "") + '" data-map="' + escapeHtml(map) + '" aria-pressed="' + (pickedMap === map) + '">' + escapeHtml(map) + '</button>').join("");
    const customSelected = pickedMap && !RECORD_MAP_OPTIONS.includes(pickedMap);
    const winnerSummary = draft.result === "승" ? "이아깽 승" : draft.result === "패" ? escapeHtml($("recordOpponent").value.trim() || "상대") + " 승" : "";
    const mapSummary = pickedMap
      ? '<span class="record-map-summary"><span aria-hidden="true">✓</span> ' + escapeHtml(pickedMap) + '</span>'
      : draft.result ? "맵 미선택" : "";
    const headerSummary = [winnerSummary, mapSummary].filter(Boolean).join(" · ");
    const unlocked = index < recordRevealedSets;
    const active = index === recordActiveSet && unlocked;
    return '<article class="record-set ' + (active ? "is-active" : "") + ' ' + (draft.result && draft.map ? "is-complete" : "") + '" data-set-number="' + (index + 1) + '"><button type="button" class="record-set-header" data-set-index="' + index + '" aria-expanded="' + active + '" ' + (unlocked ? "" : "disabled") + '><strong>' + (count === 1 ? '단판' : (index + 1) + '세트') + '</strong><span class="record-set-summary">' + headerSummary + '</span><span class="record-set-chevron" aria-hidden="true">⌄</span></button><div class="record-set-content" ' + (active ? "" : "hidden") + '><div class="record-winner-title">승자</div><div class="record-winner-options"><button type="button" class="record-winner-option ' + (draft.result === "승" ? "is-selected iakkang-win" : "") + '" data-result="승" aria-pressed="' + (draft.result === "승") + '"><b>이아깽</b></button><span class="record-winner-vs">VS</span><button type="button" class="record-winner-option ' + (draft.result === "패" ? "is-selected opponent-win" : "") + '" data-result="패" aria-pressed="' + (draft.result === "패") + '"><b>' + opponent + '</b></button></div><select class="record-set-result" aria-label="승자"><option value="">승자를 선택하세요</option><option value="승" ' + (draft.result === "승" ? "selected" : "") + '>이아깽 승</option><option value="패" ' + (draft.result === "패" ? "selected" : "") + '>상대 승</option></select><div class="record-map-title">맵</div><div class="record-map-options">' + mapButtons + '<button type="button" class="record-map-option record-map-custom ' + (customSelected ? "is-selected" : "") + '" data-map="__custom__" aria-pressed="' + Boolean(customSelected) + '">다른 맵</button></div><input class="record-set-map record-set-map-custom" maxlength="80" value="' + escapeHtml(customSelected ? pickedMap : "") + '" placeholder="맵 이름 직접 입력" ' + (customSelected ? "" : "hidden") + '><label class="record-set-memo-label">경기 메모 (한 세트에만 입력하면 전체 세트에 적용)<input class="record-set-memo" maxlength="200" value="' + escapeHtml(draft.memo || '') + '" placeholder="필요할 때 한 번만 입력"></label></div></article>';
  }).join('');
}

function compactRecordName(value) {
  return String(value || "").normalize("NFC").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
}

async function loadRecordTierRoster() {
  if (recordTierRoster) return recordTierRoster;
  if (!recordTierRosterPromise) {
    recordTierRosterPromise = requestJson("/api/tiers").then((data) => {
      recordTierRoster = Array.isArray(data.players) ? data.players : [];
      return recordTierRoster;
    }).finally(() => { recordTierRosterPromise = null; });
  }
  return recordTierRosterPromise;
}

function recordRaceCode(value) {
  const race = String(value || "").trim().toUpperCase();
  if (race === "T" || race.includes("테란")) return "T";
  if (race === "Z" || race.includes("저그")) return "Z";
  if (race === "P" || race.includes("프로토스")) return "P";
  return "";
}

function updateRecordRaceBadge() {
  const badge = $("recordRaceBadge");
  const race = recordOpponentRaceValue;
  const labels = { T: ["테란", "T"], Z: ["저그", "Z"], P: ["프로토스", "P"] };
  if (!race || !labels[race]) {
    badge.hidden = true;
    badge.textContent = "";
    badge.dataset.race = "";
    return;
  }
  badge.hidden = false;
  badge.dataset.race = race;
  badge.innerHTML = '<span>' + labels[race][0] + '</span><b>' + labels[race][1] + '</b>';
}

async function lookupRecordOpponentRace() {
  const opponent = $("recordOpponent").value.trim();
  if (!opponent) {
    recordOpponentRaceValue = "";
    updateRecordRaceBadge();
    $("recordOpponentOptions").replaceChildren();
    return;
  }
  try {
    const roster = await loadRecordTierRoster();
    if ($("recordOpponent").value.trim() !== opponent) return;
    const key = compactRecordName(opponent);
    const suggestions = roster
      .map((entry) => String(entry.name || "").trim())
      .filter((name, index, names) => name && names.indexOf(name) === index)
      .map((name) => ({ name, key: compactRecordName(name) }))
      .filter((entry) => entry.key.startsWith(key) || entry.key.includes(key))
      .sort((a, b) => Number(!a.key.startsWith(key)) - Number(!b.key.startsWith(key)) || a.name.localeCompare(b.name, "ko"))
      .slice(0, 20);
    $("recordOpponentOptions").innerHTML = suggestions.map((entry) => '<option value="' + escapeHtml(entry.name) + '"></option>').join("");
    const player = roster.find((entry) => compactRecordName(entry.name) === key);
    const race = recordRaceCode(player?.race);
    if (race) {
      recordOpponentRaceValue = race;
      updateRecordRaceBadge();
    } else {
      recordOpponentRaceValue = "";
      updateRecordRaceBadge();
    }
  } catch {
    $("recordOpponentOptions").replaceChildren();
    recordOpponentRaceValue = "";
    updateRecordRaceBadge();
  }
}

function scheduleRecordRaceLookup() {
  clearTimeout(recordRaceLookupTimer);
  recordOpponentRaceValue = "";
  updateRecordRaceBadge();
  if (!$("recordOpponent").value.trim()) {
    $("recordOpponentOptions").replaceChildren();
    return;
  }
  recordRaceLookupTimer = setTimeout(lookupRecordOpponentRace, 350);
}

async function saveManualRecords(event) {
  event.preventDefault();
  if (manualRecordMutationInFlight) return;
  captureRecordSets();
  const opponent = $("recordOpponent").value.trim();
  const date = $("recordDate").value;
  const setCount = Number($("recordFormat").value.match(/^\d+/)?.[0]) || 1;
  const selectedSets = recordSetDrafts.slice(0, setCount).map((row, index) => ({ ...row, setNumber: index + 1 })).filter((row) => row.result || row.map || row.memo);
  const sharedMemo = selectedSets.map((row) => String(row.memo || "").trim()).find(Boolean) || "";
  const sets = selectedSets.map((row) => ({ ...row, memo: sharedMemo || String(row.memo || "").trim() }));
  if (!opponent) { $("recordEntryStatus").textContent = "상대 이름을 입력해 주세요."; return; }
  if (!sets.length || sets.some((row) => !row.result || !row.map)) { $("recordEntryStatus").textContent = "기록할 세트마다 승자와 맵을 입력해 주세요."; return; }
  const submit = $("recordEntrySave");
  const pendingRegistrationId = "pending:" + Date.now();
  const pendingRegisteredAt = new Date().toISOString();
  const pendingRows = sets.map((row, index) => ({
    date,
    opponent,
    opponentRace: recordOpponentRaceValue,
    map: row.map,
    elo: 0,
    eloText: "수기",
    result: row.result,
    format: $("recordFormat").value,
    eventType: $("recordEventType").value,
    eventDetail: $("recordEventDetail").value.trim(),
    eventId: "",
    teamMatch: $("recordTeamMatch").value.trim(),
    setNumber: String(row.setNumber || index + 1),
    registrationId: pendingRegistrationId,
    registeredAt: pendingRegisteredAt,
    memo: row.memo || "",
    source: "manual",
    url: "pending:manual:" + Date.now() + ":" + index
  }));
  submit.disabled = true;
  manualRecordMutationInFlight = true;
  applyManualRecordDelta(pendingRows);
  $("recordEntryDialog").close();
  setSearchState("loading", "전적을 저장하고 있습니다. 화면에는 먼저 반영했습니다.");
  try {
    const saved = await requestJson("/api/iakkang-records/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        opponent,
        opponentRace: recordOpponentRaceValue,
        eventType: $("recordEventType").value,
        eventDetail: $("recordEventDetail").value.trim(),
        teamMatch: $("recordTeamMatch").value.trim(),
        matchFormat: $("recordFormat").value,
        sets
      })
    });
    if (Array.isArray(saved.records)) {
      applyManualRecordDelta(saved.records, pendingRows);
    } else {
      setSearchState("success", "전적은 저장됐습니다. 삭제·관리 기능까지 사용하려면 최신 서버 파일도 배포해 주세요.");
      return;
    }
    setSearchState("success", saved.message || "전적을 저장했습니다.");
  } catch (error) {
    applyManualRecordDelta([], pendingRows);
    $("recordEntryDialog").showModal();
    $("recordEntryStatus").textContent = error.message || "전적 저장에 실패했습니다.";
  } finally {
    manualRecordMutationInFlight = false;
    submit.disabled = false;
  }
}

function renderManualRecordManagement() {
  const list = $("manualRecordList");
  if (!list) return;
  const allManualRows = (state.data?.profile?.matches || []).filter((match) =>
    match.source === "manual" && String(match.url || "").startsWith("manual:iakkang:")
  );
  const nameQuery = cleanName($("manualRecordOpponentFilter")?.value || "");
  const dateQuery = String($("manualRecordDateFilter")?.value || "").trim();
  if (!nameQuery && !dateQuery) {
    list.innerHTML = '<p class="manual-record-empty">수기 전적 ' + allManualRows.length + '건이 저장되어 있습니다. 삭제할 기록의 상대 이름 또는 날짜를 입력해 주세요.</p>';
    return;
  }
  const rows = allManualRows.filter((match) =>
    (!nameQuery || cleanName(match.opponent).includes(nameQuery))
      && (!dateQuery || String(match.date || "") === dateQuery)
  ).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  list.innerHTML = rows.length
    ? '<p class="manual-record-count">검색 결과 ' + rows.length + '건 · 최신순 최대 30건 표시</p>' + rows.slice(0, 30).map((match) => '<div class="manual-record-item"><span><strong>' + escapeHtml(match.date || "날짜 미상") + '</strong><b>' + escapeHtml(match.opponent || "상대 미상") + '</b><small>' + escapeHtml(match.map || "맵 미정") + ' · ' + escapeHtml(match.format || "경기방식 미상") + ' · ' + escapeHtml(match.format !== "단판" && match.setNumber ? match.setNumber + "세트" : "") + '</small></span><button type="button" class="manual-record-delete" data-record-url="' + escapeHtml(match.url) + '" data-record-date="' + escapeHtml(match.date || "") + '" data-record-opponent="' + escapeHtml(match.opponent || "") + '" data-record-map="' + escapeHtml(match.map || "") + '">삭제</button></div>').join("")
    : '<p class="manual-record-empty">조건에 맞는 수기 전적이 없습니다.</p>';
}

function changeSummary(summary, rows, direction) {
  if (!summary) return;
  let gamesDelta = 0;
  for (const row of rows) {
    const result = rowResult(row);
    if (result === TXT.win) {
      summary.wins = Math.max(0, Number(summary.wins || 0) + direction);
      gamesDelta += 1;
    } else if (result === TXT.loss) {
      summary.losses = Math.max(0, Number(summary.losses || 0) + direction);
      gamesDelta += 1;
    }
  }
  summary.games = Math.max(0, Number(summary.games ?? (Number(summary.wins || 0) + Number(summary.losses || 0))) + direction * gamesDelta);
  summary.rate = summary.games ? Math.round(Number(summary.wins || 0) * 1000 / summary.games) / 10 : 0;
}

function applyManualRecordDelta(added = [], removed = []) {
  const profile = state.data?.profile;
  if (!profile) return;
  const removedUrls = new Set(removed.map((row) => String(row.url || "")).filter(Boolean));
  let rows = (profile.matches || []).filter((row) => !removedUrls.has(String(row.url || "")));
  const knownUrls = new Set(rows.map((row) => String(row.url || "")).filter(Boolean));
  const inserted = added.filter((row) => row?.url && !knownUrls.has(String(row.url)));
  rows = sortMatchesByRegistrationNewest([...rows, ...inserted]);
  profile.matches = rows;
  state.matchupRows = rows;
  changeSummary(profile.total, inserted, 1);
  changeSummary(profile.total, removed, -1);

  const today = new Date();
  const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29);
  const isRecent30 = (row) => {
    const date = new Date(String(row.date || "") + "T00:00:00");
    return !Number.isNaN(date.getTime()) && date >= cutoff && date <= today;
  };
  changeSummary(profile.recent30, inserted.filter(isRecent30), 1);
  changeSummary(profile.recent30, removed.filter(isRecent30), -1);

  const raceTotals = profile.raceTotals?.combined;
  if (raceTotals) {
    for (const race of ["T", "Z", "P"]) {
      const raceRows = (items) => items.filter((row) => String(row.opponentRace || "").toUpperCase() === race);
      changeSummary(raceTotals[race], raceRows(inserted), 1);
      changeSummary(raceTotals[race], raceRows(removed), -1);
    }
    if (raceTotals.unclassified) {
      const unknownRows = (items) => items.filter((row) => !["T", "Z", "P"].includes(String(row.opponentRace || "").toUpperCase()));
      changeSummary(raceTotals.unclassified, unknownRows(inserted), 1);
      changeSummary(raceTotals.unclassified, unknownRows(removed), -1);
    }
  }
  render(state.data);
}

function sortMatchesByRegistrationNewest(rows) {
  const groups = [];
  const explicitGroups = new Map();
  const groupSet = new Set();
  const legacyKey = (row) => [row.date, row.opponent, row.format, row.eventType, row.eventDetail, row.teamMatch]
    .map((value) => String(value || "").trim().toLowerCase()).join("|");
  for (const [index, row] of rows.entries()) {
    const isManual = row?.source === "manual";
    const registrationId = String(row?.registrationId || "");
    let group = registrationId ? explicitGroups.get(registrationId) : null;
    let isNewGroup = false;
    if (!group && isManual && !registrationId) {
      const key = legacyKey(row);
      const previous = groups[groups.length - 1];
      const previousSet = Number(previous?.rows.at(-1)?.setNumber || 0);
      const currentSet = Number(row?.setNumber || 0);
      if (previous?.legacyKey === key && currentSet > previousSet) group = previous;
      if (!group) {
        group = { legacyKey: key, rows: [], index, date: String(row?.date || ""), isManual: true };
        isNewGroup = true;
      }
    }
    if (!group) {
      group = { rows: [], index, date: String(row?.date || ""), isManual };
      if (registrationId) explicitGroups.set(registrationId, group);
      isNewGroup = true;
    }
    group.rows.push(row);
    group.index = index;
    if (isNewGroup || !groupSet.has(group)) {
      groups.push(group);
      groupSet.add(group);
    }
  }
  groups.sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate) return byDate;
    const aTime = Date.parse(a.rows[0]?.registeredAt || "") || 0;
    const bTime = Date.parse(b.rows[0]?.registeredAt || "") || 0;
    if (aTime && bTime && aTime !== bTime) return bTime - aTime;
    if (aTime !== bTime) return bTime ? 1 : -1;
    if (a.isManual !== b.isManual) return a.isManual ? -1 : 1;
    return b.index - a.index;
  });
  return groups.flatMap((group) => group.rows.sort((a, b) =>
    Number(b?.setNumber || 0) - Number(a?.setNumber || 0)
  ));
}

async function deleteManualRecord(button) {
  if (manualRecordMutationInFlight) return;
  const opponent = button.dataset.recordOpponent || "상대 선수";
  const date = button.dataset.recordDate || "날짜 미상";
  const map = button.dataset.recordMap || "맵 미정";
  if (!window.confirm(date + " · " + opponent + " · " + map + " 수기 전적을 삭제할까요?\nELOBoard에서 가져온 원본 전적은 삭제되지 않습니다.")) return;
  const localRecord = (state.data?.profile?.matches || []).find((row) => row.url === button.dataset.recordUrl);
  if (!localRecord) {
    window.alert("삭제할 기록을 화면 데이터에서 찾지 못했습니다. 날짜나 상대 이름으로 다시 검색해 주세요.");
    return;
  }
  button.disabled = true;
  button.textContent = "삭제 중";
  manualRecordMutationInFlight = true;
  applyManualRecordDelta([], [localRecord]);
  renderManualRecordManagement();
  $("recordEntryStatus").textContent = "삭제 처리 중입니다. 화면에서 먼저 숨겼습니다.";
  setSearchState("loading", "수기 전적 삭제를 처리하고 있습니다. 화면에는 먼저 반영했습니다.");
  try {
    const deleted = await requestJson("/api/iakkang-records/manual", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: button.dataset.recordUrl })
    });
    if (!deleted.record) {
      renderManualRecordManagement();
      setSearchState("success", deleted.message || "수기 전적을 삭제했습니다.");
      return;
    }
    renderManualRecordManagement();
    $("recordEntryStatus").textContent = "삭제가 완료됐습니다.";
    setSearchState("success", deleted.message || "수기 전적을 삭제했습니다.");
  } catch (error) {
    applyManualRecordDelta([localRecord]);
    renderManualRecordManagement();
    $("recordEntryStatus").textContent = error.message || "삭제에 실패해 기록을 복구했습니다.";
    window.alert(error.message || "수기 전적을 삭제하지 못했습니다.");
  } finally {
    manualRecordMutationInFlight = false;
  }
}

function render(data) {
  renderPeriod(data);
  renderRaceRates(data);
  renderProfile(data);
}

async function load(name = "", refresh = false) {
  if (state.activeController) state.activeController.abort();
  const controller = new AbortController();
  state.activeController = controller;
  const requestId = state.requestId + 1;
  state.requestId = requestId;
  const pages = 10;
  setSearchState("loading", refresh ? TXT.refreshing : TXT.loading);
  const keep = !!state.data?.profile && cleanName(state.query) === cleanName(name);
  if (!keep) resetResultPanels("검색 결과를 확인하고 있습니다.", "search-loading");
  const params = new URLSearchParams({ pages: String(pages) });
  if (name) params.set("name", name);
  if (refresh) params.set("refresh", "1");
  if (cleanName(name) === cleanName(DEFAULT_NAME) && !refresh) {
    params.set("profileOnly", "1");
    params.set("wr_id", DEFAULT_WR_ID);
  }

  const data = await fetchSearchJson("/api/data?" + params.toString(), controller.signal);
  if (requestId !== state.requestId) return;
  if (invalidDefaultProfile(data,name) || (keep && !data.profile)) {
    throw new Error("새 전적을 확인하지 못했습니다. 저장된 전적은 유지합니다.");
  }

  state.query = name;
  state.data = data;
  render(data);
  saveSearchSession();
  const when = new Date(data.fetchedAt).toLocaleString("ko-KR");
  if (name && (!data.profile || data.resultState === "empty")) {
    setSearchState("empty", TXT.noResult);
  } else {
    if (data.cacheNotice) {
      setSearchState("success", data.cacheNotice);
      return;
    }
    const successMessage = data.profileOnly
      ? when + " " + TXT.basis + " \u00b7 " + (data.profile?.name || name) + " \ud504\ub85c\ud544 \uc804\uc801\uc744 \uc77d\uc5c8\uc2b5\ub2c8\ub2e4."
      : when + " " + TXT.basis + " \u00b7 " + TXT.pagesFrom + " " + data.pagesLoaded + TXT.pagesUnit + " " + data.matches.length + TXT.readUnit;
    setSearchState("success", successMessage + autoDiaryStatusSuffix(data.autoDiarySync));
  }
}

async function search(refresh = false) {
  const expectedRequestId = state.requestId + 1;
  try {
    await load($("nameInput").value.trim(), refresh);
  } catch (error) {
    if (error?.name === "AbortError") return;
    if (expectedRequestId !== state.requestId) return;
    const errorMessage = error.message || TXT.loadFail;
    setSearchState("error", errorMessage);
    if (state.data?.profile) return;
    resetResultPanels(errorMessage);
    $("profile").innerHTML = '<div class="empty search-error">' +
      escapeHtml(errorMessage) +
      '<button id="retrySearch" class="ghost" type="button">다시 시도</button></div>';
    $("retrySearch").addEventListener("click", () => search(true), { once: true });
  } finally {
    if (expectedRequestId === state.requestId) {
      $("searchButton").disabled = false;
      $("refreshButton").disabled = false;
    }
  }
}

$("searchButton").addEventListener("click", () => search(false));
$("refreshButton").addEventListener("click", () => search(true));
$("matchupSearchButton").addEventListener("click", renderOpponentMatchup);
$("matchupInput").addEventListener("keydown", (event) => { if (event.key === "Enter") renderOpponentMatchup(); });
$("recordFormat").addEventListener("change", () => {
  recordActiveSet = 0;
  recordRevealedSets = 1;
  renderRecordSets();
});
$("recordOpponent").addEventListener("input", () => {
  const opponent = $("recordOpponent").value.trim() || "상대 선수";
  document.querySelectorAll(".record-winner-option[data-result='패'] b").forEach((name) => { name.textContent = opponent; });
  scheduleRecordRaceLookup();
});
$("recordSetList").addEventListener("input", (event) => {
  if (event.target.matches(".record-set-map-custom, .record-set-memo")) captureRecordSets();
});
$("recordSetList").addEventListener("change", (event) => {
  if (!event.target.matches(".record-set-map-custom")) return;
  captureRecordSets();
  const card = event.target.closest(".record-set");
  const setIndex = Number(card?.dataset.setNumber) - 1;
  if (event.target.value.trim() && card.querySelector(".record-set-result").value && setIndex + 1 < document.querySelectorAll(".record-set").length) {
    recordRevealedSets = Math.max(recordRevealedSets, setIndex + 2);
    recordActiveSet = setIndex + 1;
    renderRecordSets();
  }
});
$("recordSetList").addEventListener("click", (event) => {
  const winner = event.target.closest(".record-winner-option");
  const mapButton = event.target.closest(".record-map-option");
  const setHeader = event.target.closest(".record-set-header");
  if (!winner && !mapButton && !setHeader) return;
  const card = event.target.closest(".record-set");
  if (!card) return;
  const setIndex = Number(card.dataset.setNumber) - 1;
  if (setHeader) {
    if (setIndex >= recordRevealedSets) return;
    captureRecordSets();
    recordActiveSet = setIndex;
    renderRecordSets();
    return;
  }
  if (winner) {
    const result = winner.dataset.result;
    card.querySelector(".record-set-result").value = result;
    card.querySelectorAll(".record-winner-option").forEach((button) => {
      const selected = button === winner;
      button.classList.toggle("is-selected", selected);
      button.classList.toggle("iakkang-win", selected && result === "승");
      button.classList.toggle("opponent-win", selected && result === "패");
      button.setAttribute("aria-pressed", String(selected));
    });
    captureRecordSets();
    const selectedMap = recordSetMapValue(card);
    if (selectedMap && setIndex + 1 < document.querySelectorAll(".record-set").length) {
      recordRevealedSets = Math.max(recordRevealedSets, setIndex + 2);
      recordActiveSet = setIndex + 1;
      renderRecordSets();
      return;
    }
  }
  if (mapButton) {
    const isCustom = mapButton.dataset.map === "__custom__";
    const mapInput = card.querySelector(".record-set-map");
    card.querySelectorAll(".record-map-option").forEach((button) => {
      const selected = button === mapButton;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    if (!isCustom) mapInput.value = mapButton.dataset.map;
    else if (RECORD_MAP_OPTIONS.includes(mapInput.value)) mapInput.value = "";
    mapInput.hidden = !isCustom;
    if (isCustom) mapInput.focus();
    captureRecordSets();
    if (card.querySelector(".record-set-result").value && mapInput.value && setIndex + 1 < document.querySelectorAll(".record-set").length) {
      recordRevealedSets = Math.max(recordRevealedSets, setIndex + 2);
      recordActiveSet = setIndex + 1;
      renderRecordSets();
      return;
    }
    captureRecordSets();
    return;
  }
  captureRecordSets();
  renderRecordSets();
});
$("recordEntryForm").addEventListener("submit", saveManualRecords);
$("recordEntryDialog").addEventListener("click", (event) => {
  const button = event.target.closest(".manual-record-delete");
  if (!button) return;
  event.preventDefault();
  event.stopPropagation();
  deleteManualRecord(button);
});
$("recordEntryDialog").addEventListener("input", (event) => {
  if (event.target.matches("#manualRecordOpponentFilter, #manualRecordDateFilter")) renderManualRecordManagement();
});
$("recordEntryClose").addEventListener("click", () => $("recordEntryDialog").close());
$("recordEntryCancel").addEventListener("click", () => $("recordEntryDialog").close());
$("recordEntryDialog").addEventListener("click", (event) => {
  if (event.target === $("recordEntryDialog")) $("recordEntryDialog").close();
});
$("nameInput").addEventListener("keydown", (event) => { if (event.key === "Enter") search(false); });
$("yearSelect").addEventListener("change", (event) => {
  state.selectedYear = event.target.value;
  state.selectedMonth = "";
  render(state.data);
  saveSearchSession();
});
$("monthSelect").addEventListener("change", (event) => {
  state.selectedMonth = event.target.value;
  render(state.data);
  saveSearchSession();
});
$("nameInput").value = DEFAULT_NAME;
search(false);
