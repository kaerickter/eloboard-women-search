(function (root) {
  "use strict";

  function seoulDate() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    const get = type => parts.find(part => part.type === type).value;
    return `${get("year")}-${get("month")}-${get("day")}`;
  }

  function period(today) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new Error("날짜 형식이 맞지 않습니다.");
    const year = Number(today.slice(0, 4));
    const month = Number(today.slice(5, 7));
    const day = Number(today.slice(8, 10));
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.toISOString().slice(0, 10) !== today) throw new Error("날짜가 올바르지 않습니다.");
    const previousStart = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10);
    return { today, current: today.slice(0, 7), previous: previousStart.slice(0, 7), previousStart };
  }

  function tally(rows) {
    const wins = rows.filter(row => row.result === "승").length;
    const losses = rows.filter(row => row.result === "패").length;
    return { games: wins + losses, wins, losses, rate: wins + losses ? (wins * 100 / (wins + losses)).toFixed(1) : "0.0" };
  }

  function score(stats) {
    return `${stats.games}전${stats.wins}승${stats.losses}패(승률 ${stats.rate}%)`;
  }

  function summarize(inputRows, today, options = {}) {
    if (!Array.isArray(inputRows)) throw new Error("경기 데이터가 없습니다.");
    const dates = period(today);
    const rows = inputRows.filter(row => row &&
      /^\d{4}-\d{2}-\d{2}$/.test(row.date) && ["승", "패"].includes(row.result) &&
      ["P", "Z", "T"].includes(row.race) && typeof row.name === "string" && row.name.trim());
    const current = rows.filter(row => row.date.slice(0, 7) === dates.current);
    const previous = rows.filter(row => row.date.slice(0, 7) === dates.previous);
    const todayRows = rows.filter(row => row.date === today);
    const currentStats = tally(current);
    const previousStats = tally(previous);
    const todayStats = tally(todayRows);
    const divider = "━━━━⊱⋆⊰━━━━";
    const lines = [
      `✎°₊· ${Number(dates.current.slice(5))}월전적`,
      score(currentStats),
      divider,
      `${Number(today.slice(5, 7))}월${Number(today.slice(8, 10))}일전적(${todayStats.wins}승${todayStats.losses}패중)`
    ];
    if (options.showOpponents !== false) {
      const sections = [
        { race: "P", title: "☢️토스전" },
        { race: "Z", title: "☣️저그전" },
        { race: "T", title: "⛔테란전" }
      ];
      for (const section of sections) {
        lines.push(section.title);
        const grouped = new Map();
        for (const row of todayRows.filter(row => row.race === section.race)) {
          const name = row.name.trim();
          if (!grouped.has(name)) grouped.set(name, { wins: 0, losses: 0 });
          grouped.get(name)[row.result === "승" ? "wins" : "losses"] += 1;
        }
        if (!grouped.size) lines.push("전적없음");
        else for (const [name, result] of grouped) {
          lines.push(`⚔️ ${name} ${result.wins ? `${result.wins}승` : ""}${result.wins && result.losses ? " " : ""}${result.losses ? `${result.losses}패` : ""}`);
        }
      }
    }
    if (options.showPrevious !== false) {
      lines.push(divider, `${Number(dates.previous.slice(5))}월▶️ ${score(previousStats)}`);
    }
    return { answer: lines.join("\n"), current: currentStats, today: todayStats, previous: previousStats, dates };
  }

  function addMonths(isoDate, offset) {
    const year = Number(isoDate.slice(0, 4));
    const month = Number(isoDate.slice(5, 7));
    const day = Number(isoDate.slice(8, 10));
    const first = new Date(Date.UTC(year, month - 1 + offset, 1));
    const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    first.setUTCDate(Math.min(day, lastDay));
    return first.toISOString().slice(0, 10);
  }

  function totalRateLikeGenerator(wins, losses) {
    const games = wins + losses;
    if (!games) return "0.0";
    const numerator = wins * 1000;
    const whole = Math.floor(numerator / games);
    const remainder = numerator % games;
    const rounded = whole + (remainder * 2 > games || (remainder * 2 === games && whole % 2 === 1) ? 1 : 0);
    return (rounded / 10).toFixed(1);
  }

  function fromApiMatches(matches, today) {
    if (!Array.isArray(matches) || !matches.length) throw new Error("EloBoard 경기 목록이 비어 있습니다.");
    const dates = period(today);
    const byOpponent = new Map();
    const parsed = [];
    let latestDate = "";
    const usedIds = new Set();
    for (const match of matches) {
      if (!match || typeof match !== "object" || !Number.isSafeInteger(Number(match.id)) || Number(match.id) <= 0) {
        throw new Error("EloBoard 경기 번호 형식이 맞지 않습니다.");
      }
      if (usedIds.has(Number(match.id))) continue;
      usedIds.add(Number(match.id));
      if (![null, undefined, "women", "women_mix"].includes(match.division)) continue;
      const participants = match.participants;
      if (!Array.isArray(participants) || participants.length !== 2) continue;
      const player = participants.find(item => Number(item?.player_id) === 627);
      const opponent = participants.find(item => Number(item?.player_id) !== 627);
      if (!player || !opponent || !["win", "loss"].includes(player.result)) continue;
      const name = String(opponent.name || "").replace(/\s+/g, " ").trim();
      const race = String(opponent.race || "").trim();
      const date = String(match.played_on || "");
      if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("EloBoard 상대 또는 날짜 형식이 맞지 않습니다.");
      const opponentKey = opponent.player_id != null ? `id:${opponent.player_id}` : `name:${name}:${race}`;
      if (!byOpponent.has(opponentKey)) byOpponent.set(opponentKey, { name, race, wins: 0, losses: 0, recentWins: 0, recentLosses: 0 });
      const row = byOpponent.get(opponentKey);
      if (!row.race && race) row.race = race;
      row[player.result === "win" ? "wins" : "losses"] += 1;
      if (date > latestDate) latestDate = date;
      parsed.push({ row, date, category: match.category, result: player.result, race, name });
    }
    if (!latestDate || !byOpponent.size) throw new Error("계산 가능한 EloBoard 경기 기록이 없습니다.");
    const cutoff = addMonths(latestDate, -2);
    const sponsorRows = [];
    for (const item of parsed) {
      if (item.date >= cutoff) item.row[item.result === "win" ? "recentWins" : "recentLosses"] += 1;
      if (item.date >= dates.previousStart && item.date <= today) {
        if (!["P", "Z", "T"].includes(item.race)) throw new Error("최근 경기의 상대 종족을 확인할 수 없습니다.");
        sponsorRows.push({ category: item.category, date: item.date, result: item.result === "win" ? "승" : "패", race: item.race, name: item.name });
      }
    }
    const opponentRows = [...byOpponent.values()].map(row => {
      if (!["P", "Z", "T"].includes(row.race)) throw new Error(`${row.name} 선수의 종족을 확인할 수 없습니다.`);
      const label = `${row.name}(${row.race})`;
      const rate = totalRateLikeGenerator(row.wins, row.losses);
      return {
        name: row.name, race: row.race,
        recent: `⚔️${label} ${row.recentWins}승 ${row.recentLosses}패 👉최근2달전적`,
        total: `⚔️${label} ${row.wins}승 ${row.losses}패 (${rate}% ➤ 전체전적)`
      };
    }).sort((a, b) => {
      const normalized = name => name.replace(/^[^가-힣A-Za-z]+/u, "");
      return normalized(a.name) < normalized(b.name) ? -1 : normalized(a.name) > normalized(b.name) ? 1 : a.name.localeCompare(b.name);
    });
    if (new Set(opponentRows.map(row => row.name)).size !== opponentRows.length) {
      throw new Error("같은 이름의 다른 선수가 있어 자동답변을 안전하게 만들 수 없습니다.");
    }
    return { opponentRows, sponsorRows, latestDate, cutoff, matchesCount: usedIds.size };
  }

  function mergeOpponentRows(current, latest) {
    if (!Array.isArray(latest) || !latest.length) throw new Error("비교할 상대별 전적이 없습니다.");
    const old = new Map((Array.isArray(current) ? current : []).map(row => [row.name, row]));
    const next = [];
    let changed = 0;
    for (const row of latest) {
      const previous = old.get(row.name);
      next.push(previous && previous.race === row.race && previous.recent === row.recent && previous.total === row.total ? previous : row);
      if (!previous || previous.race !== row.race || previous.recent !== row.recent || previous.total !== row.total) changed += 1;
      old.delete(row.name);
    }
    for (const row of old.values()) next.push(row);
    return { rows: next, changed, retainedMissing: old.size };
  }

  root.EloRecord = { seoulDate, period, tally, summarize, fromApiMatches, mergeOpponentRows };
  if (typeof module !== "undefined" && module.exports) module.exports = root.EloRecord;
})(typeof globalThis !== "undefined" ? globalThis : this);
