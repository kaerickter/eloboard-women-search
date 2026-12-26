const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("화면 안의 LIVE 및 선택된 카드만 움직이고 숨김·모션 감소 시 정지한다", () => {
  const source = read(path.join("public", "tiers.js"));

  assert.match(source, /data-static-src=/);
  assert.match(source, /data-animated-src=/);
  assert.match(source, /loading="lazy"/);
  assert.match(source, /decoding="async"/);
  assert.match(source, /new IntersectionObserver/);
  assert.match(source, /document\.visibilityState === "visible"/);
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(source, /classList\.contains\("is-live"\)/);
  const fn = source.match(/^function syncProfileAnimations\([\s\S]*?^}/m)[0];
  const photos = ["is-live","is-live","is-open","is-hovered","focus","idle"].map((kind,i)=>({
    dataset:{animatedSrc:"animated",staticSrc:"still",inView:i===1?"0":"1"},
    closest:()=>({classList:{contains:c=>c===kind},matches:()=>kind==="focus"}),
    classList:{toggle(){}}
  }));
  const doc={visibilityState:"visible"},motion={matches:false};
  const sync=new Function("board","document","reducedMotion",fn+"\nreturn syncProfileAnimations;")(
    {querySelectorAll:()=>photos},doc,motion);
  sync();
  assert.deepEqual(photos.map(p=>p.src),["animated","still","animated","animated","animated","still"]);
  photos[1].dataset.inView="1";
  sync();
  assert.equal(photos[1].src,"animated");
  doc.visibilityState="hidden";
  sync();
  assert.ok(photos.every(p=>p.src==="still"));
  doc.visibilityState="visible";
  motion.matches=true;
  sync();
  assert.ok(photos.every(p=>p.src==="still"));
});

test("tier API adds local profile paths and serves them with image caching", () => {
  const source = read("server.js");

  assert.match(source, /function tierProfileAssets/);
  assert.match(source, /tierStaticImage: "\/tier-profiles\/"/);
  assert.match(source, /tierAnimatedImage: "\/tier-profiles\/"/);
  assert.match(source, /visiblePlayers = addTierCctvSources\(applyTierOverrides\(players\)\)/);
  assert.match(source, /return addTierProfileAssets\(applyMenTierDisplayNames\(players\)\)/);
  assert.match(source, /players: visiblePlayers/);
  assert.match(source, /if \(!fs\.existsSync\(staticPath\)\) \{\s*const profileImage = soopProfileImageUrl\(broadcastId\)/);
  assert.match(source, /"\.webp": "image\/webp"/);
  assert.match(source, /isTierProfile \? "public, max-age=31536000, immutable" : "public, no-cache"/);
  const dir=path.join(root,"public","tier-profiles");
  const files=fs.readdirSync(dir).filter(f=>f.endsWith("-static.webp"));
  assert.ok(files.length>0);
  for(const file of files){
    for(const asset of [file,file.replace(/-static\.webp$/,"-animated.webp")]){
      const image=fs.readFileSync(path.join(dir,asset));
      assert.equal(image.toString("ascii",8,12),"WEBP",asset);
    }
  }
});

test("tier cards use 200px desktop photos with larger LIVE and name labels", () => {
  const source = read(path.join("public", "tiers.css"));

  assert.match(source, /\.tier-cards \{[\s\S]*display: flex;[\s\S]*flex-wrap: wrap;[\s\S]*justify-content: center;/);
  assert.match(source, /width: calc\(\(100% - 16px\) \/ 3\)/);
  assert.match(source, /width: calc\(\(100% - 8px\) \/ 2\)/);
  assert.match(source, /\.player-card \{[\s\S]*width: 200px;[\s\S]*height: 200px;/);
  assert.match(source, /\.player-name \{[\s\S]*font-size: 18px;/);
  assert.match(source, /\.live-badge \{[\s\S]*min-height: 30px;[\s\S]*font-size: 13px;/);
});
