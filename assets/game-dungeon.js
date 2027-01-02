/* ===== 攻城經典天堂 · 地牢100關（2026-12-30）=====
   名稱還是《攻城經典天堂》：地牢和主地圖是同一個世界（主村地圖正中央有地牢入口），
   俯視角合作刷怪、四名血盟隊友一起刷、繽紛技能特效、共100關、每五關打一BOSS（第5/10/15/…/100關），
   🎲 地牢也隨機：每關佈局／主題／層詞綴／敵人位置／精英怪／掉落／傳送門／BOSS種類都隨機；
   ⏱️ 地牢正常速度：正常速度不加速（主世界攻速移速兩倍、地牢不跟著加速），公告半透明不擋畫面；
   🤖 自動功能用圖示表現（🤖🎲圖示鍵＋旋轉光環＋自動施放徽章）：自動攻擊不加速（原速）（不加速），
   ✨ 自動選擇技能有獨立開關（左下「選技能」圓鈕／升級與技能面板內開關，預設開、記住選擇）：
   開＝28技能隨機施放＋升級三選一自動隨機選；關＝自己點技能格施放、升級自己選，與自動刷怪開關互不影響；
   打到的寶物（傳說裝備）與金幣都即時回到主世界（主程式已載入直接入帳穿上，未載入先寄放、進主世界自動領取），
   進度自動保存，下次打開從上次關卡接續；第100關BOSS打倒即通關，寶物金幣符元全帶回主世界。
   二十八個技能+BUFF（16主動技能＋12 BUFF，自動隨機施放、升級隨機三選一可強化）；
   每關也有五名敵人（敵方五人小隊）一起打，被技能打飛會飛出去、落地後自動加速跑回來繼續打，不會卡在牆邊或消失；
   🧍 不能穿人：玩家、隊友、五名敵人與怪物都有身體，撞到人被擋下貼著滑開，不能從別人身上穿過去（被打飛在空中除外、落地結算）；
   🤖 自動不亂跑：自動刷怪鎖定一隻打到底不換目標、到射程站定開打不後退放風箏，隊友固定隊形站位不繞圈，敵人鎖定同一人打到底；
   🗣️ 玩家、血盟隊友與五名敵人（BOSS）都會隨機講話（頭上泡泡、隊友接話、敵人嗆聲）；🌗 火把/玩家暖光＋暗角光影，地板圖樣與光暈快取不每幀重算，流暢不卡。
   武器／裝備／副手／飾品與各種物品（藥水包／強化卷軸／祝福卷軸／技能書／變身卡／魔法娃娃／經驗寶珠）
   都會掉落，撿起即傳送到主世界（穿上／入袋／進場自動領取）。 */
(function () {
"use strict";
if (window.__dungeonLoaded) return;
window.__dungeonLoaded = true;

/* ---------- 樣式 ---------- */
var css = [
"#intro::after{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at 50% 38%,transparent 30%,rgba(5,6,10,.55) 78%,rgba(3,4,7,.88)),linear-gradient(180deg,rgba(74,10,18,.28),transparent 34%,transparent 62%,rgba(3,4,7,.72))}",
"#dungeonBanner{position:absolute;left:50%;transform:translateX(-50%);top:calc(8vh + 6px);z-index:10;width:min(560px,92vw);text-align:center;pointer-events:none;color:#fff}",
"#dungeonBanner .dbTitle{font-size:clamp(38px,9vw,64px);font-weight:900;letter-spacing:6px;line-height:1.05;font-family:'Noto Serif TC','PMingLiU',serif;background:linear-gradient(180deg,#fff8dc,#e8c877 42%,#a8843c 72%,#6e5426);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 rgba(43,7,11,.9)) drop-shadow(0 0 22px rgba(255,138,61,.55))}",
"#dungeonBanner .dbSub{margin-top:6px;display:inline-block;padding:6px 16px;border-radius:999px;background:rgba(12,10,12,.78);border:1px solid rgba(201,164,74,.75);box-shadow:0 0 18px rgba(163,22,33,.5);font-size:clamp(13px,3.6vw,16px);font-weight:900;letter-spacing:1px;color:#f3ead2}",
"#dungeonBtn{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(238px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));z-index:10;width:min(430px,88vw);min-height:56px;max-height:72px;padding:8px 16px;font-size:19px;line-height:1.35;font-weight:900;letter-spacing:2px;color:#fff;background:linear-gradient(180deg,#7f1d1d,#2b2118 52%,#111318);border:2px solid #c9a44a;border-radius:2px;clip-path:polygon(14px 0,calc(100% - 14px) 0,100% 14px,100% calc(100% - 14px),calc(100% - 14px) 100%,14px 100%,0 calc(100% - 14px),0 14px);box-shadow:0 12px 34px rgba(0,0,0,.65),0 0 28px rgba(163,22,33,.65),inset 0 1px 0 rgba(255,255,255,.45);touch-action:manipulation;cursor:pointer;font-family:inherit;-webkit-tap-highlight-color:transparent}",
"#dungeonBtn small{display:block;font-size:13px;letter-spacing:1px;color:#f3ead2;margin-top:2px}",
"#dungeonBtn:active{transform:translateX(-50%) scale(.98)}",
"#dungeonLobbyBtn{display:block;width:100%;margin-top:8px;padding:13px 14px;font-size:16px;font-weight:900;color:#fff;background:linear-gradient(180deg,#7f1d1d,#2b2118 55%,#111318);border:2px solid #c9a44a;border-radius:10px;box-shadow:0 0 20px rgba(163,22,33,.45);cursor:pointer;font-family:inherit;touch-action:manipulation}",
"#dungeonMenuBtn{background:linear-gradient(180deg,#5c1016,#2b070b)!important;border-color:#c9a44a!important;color:#fff!important}",
"#dungeon{position:fixed;inset:0;z-index:20000;display:none;overflow:hidden;background:#07090e;color:#fff;font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:none}",
"#dungeon.on{display:block}",
"#dungeonCanvas{position:absolute;inset:0;width:100%;height:100%;display:block}",
"#dgHud{position:absolute;top:0;left:0;right:0;z-index:5;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 6px;pointer-events:none}",
".dgChip{pointer-events:auto;background:rgba(10,10,13,.82);border:1px solid rgba(201,164,74,.7);border-radius:999px;padding:5px 12px;font-size:13px;font-weight:900;color:#f3ead2;box-shadow:0 4px 14px rgba(0,0,0,.45)}",
".dgChip b{color:#ffd75e}",
"#dgExit{margin-left:auto;cursor:pointer;font-family:inherit}",
"#dgBars{position:absolute;top:calc(88px + env(safe-area-inset-top,0px));left:10px;z-index:5;width:min(280px,58vw);pointer-events:none}",
".dgBar{height:16px;border-radius:8px;background:rgba(0,0,0,.65);border:1px solid rgba(255,255,255,.35);overflow:hidden;margin-bottom:5px;position:relative}",
".dgBar i{display:block;height:100%;width:100%;transition:width .15s}",
".dgBar span{position:absolute;inset:0;text-align:center;font-size:11px;font-weight:900;line-height:16px;text-shadow:0 1px 2px #000}",
"#dgHpFill{background:linear-gradient(90deg,#e0483c,#8a0f1a)}" /* 血紅血條 */,
"#dgXpFill{background:linear-gradient(90deg,#38bdf8,#d8b25a)}",
"#dgBossBar{position:absolute;top:calc(140px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:5;width:min(560px,86vw);display:none;text-align:center;pointer-events:none}",
"#dgBossBar .dgBar{height:18px;border-color:#c9a44a}",
"#dgBossFill{background:linear-gradient(90deg,#e11d48,#f97316)}",
"#dgBossName{font-size:14px;font-weight:900;letter-spacing:2px;color:#fecdd3;text-shadow:0 2px 6px #000;margin-bottom:3px}",
"#dgToast{position:absolute;top:22%;left:50%;transform:translate(-50%,-50%);z-index:6;width:min(560px,92vw);text-align:center;pointer-events:none;opacity:0;transition:opacity .25s;padding:14px 18px;border-radius:16px;background:rgba(8,8,11,.42);border:1px solid rgba(201,164,74,.45);box-shadow:0 8px 28px rgba(0,0,0,.35);box-sizing:border-box}" /* 📢 地牢公告半透明：面板透出戰場、文字保持清楚 */,
"#dgToast .t1{font-size:clamp(30px,8vw,52px);font-weight:900;letter-spacing:4px;background:linear-gradient(180deg,#fff7cc,#ffd75e 45%,#ff8a3d);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 rgba(43,7,11,.9)) drop-shadow(0 0 20px rgba(255,180,61,.6))}",
"#dgToast .t2{margin-top:4px;font-size:clamp(13px,3.8vw,17px);font-weight:900;color:#f3ead2;text-shadow:0 2px 8px #000}",
"#dgLoot{position:absolute;left:50%;transform:translateX(-50%);top:31%;z-index:6;max-width:92vw;text-align:center;padding:8px 18px;border-radius:12px;background:rgba(58,32,4,.5);border:2px solid rgba(255,215,94,.65);box-shadow:0 0 18px rgba(255,215,94,.4);font-weight:900;color:#ffe9a8;text-shadow:0 2px 6px #000;display:none;pointer-events:none}" /* 掉落公告也半透明 */,
"#dgSkills{position:absolute;right:10px;bottom:calc(12px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));z-index:5;display:grid;grid-template-columns:repeat(7,46px);gap:6px;padding:8px;border-radius:16px;background:rgba(8,8,11,.62);border:1px solid rgba(201,164,74,.55)}",
".dgSkill{position:relative;width:46px;height:46px;padding:0;border-radius:50%;border:2px solid rgba(255,255,255,.75);color:#fff;font-family:inherit;font-weight:900;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;box-shadow:0 5px 14px rgba(0,0,0,.5)}",
".dgSkill .ic{font-size:19px;display:block;line-height:1.05}",
".dgSkill .nm{font-size:9px;display:block;line-height:1.1;text-shadow:0 1px 3px #000}",
".dgSkill .lv{position:absolute;top:-4px;right:-4px;min-width:17px;height:17px;border-radius:9px;background:#ffd75e;color:#451a03;font-size:10px;line-height:17px;text-align:center;border:1px solid #fff3c4}",
".dgSkill .cd{position:absolute;inset:0;border-radius:50%;background:rgba(5,2,16,.72);display:none;align-items:center;justify-content:center;font-size:17px}",
".dgSkill.buffSkill{border-color:#c9a44a;border-style:dashed}",
".dgSkill:active{transform:scale(.92)}",
"#dgBuffBar{position:absolute;right:10px;bottom:calc(232px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));z-index:5;display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end;max-width:min(340px,72vw);pointer-events:none}",
".dgBuffChip{background:rgba(74,10,18,.88);border:1px solid #c9a44a;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:900;color:#f3ead2;box-shadow:0 0 12px rgba(163,22,33,.55)}",
".dgBuffChip b{color:#ffd75e}",
"#dgAuto{position:absolute;left:12px;bottom:calc(14px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));z-index:6;cursor:pointer;font-family:inherit;width:60px;height:60px;padding:0;border-radius:50%;border:2px solid #c9a44a;background:radial-gradient(circle at 35% 30%,#a31621,#4a0a12 55%,#111318);box-shadow:0 6px 18px rgba(0,0,0,.55),0 0 18px rgba(185,28,28,.65);color:#fff;-webkit-tap-highlight-color:transparent;touch-action:manipulation}",
"#dgAuto .dgAutoIc{font-size:28px;line-height:1;display:block}",
"#dgAuto .dgAutoState{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);min-width:30px;padding:1px 7px;border-radius:999px;background:#22c55e;border:1px solid #bbf7d0;color:#052e16;font-size:11px;font-weight:900;line-height:1.35;white-space:nowrap}",
"#dgAuto.off{border-color:rgba(255,255,255,.45);background:radial-gradient(circle at 35% 30%,#64748b,#334155 55%,#0f172a);box-shadow:0 6px 18px rgba(0,0,0,.55)}",
"#dgAuto.off .dgAutoIc{filter:grayscale(1);opacity:.75}",
"#dgAuto.off .dgAutoState{background:#475569;border-color:#94a3b8;color:#e2e8f0}",
"#dgAuto:active{transform:scale(.93)}",
"#dgAuto::before{content:'';position:absolute;inset:-6px;border-radius:50%;border:3px dashed rgba(201,164,74,.9);animation:dgAutoSpin 7s linear infinite;pointer-events:none}",
"#dgAuto.off::before{border-color:rgba(148,163,184,.35);animation:none}",
"@keyframes dgAutoSpin{to{transform:rotate(360deg)}}",
"#dgAuto .dgAutoDice{position:absolute;top:-9px;right:-9px;font-size:21px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,.7))}",
"#dgAuto.off .dgAutoDice{filter:grayscale(1);opacity:.45}",
"#dgAutoSkill{position:absolute;left:12px;bottom:calc(88px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));z-index:6;cursor:pointer;font-family:inherit;width:60px;height:60px;padding:0;border-radius:50%;border:2px solid #c9a44a;background:radial-gradient(circle at 35% 30%,#7c3aed,#3b0764 55%,#111318);box-shadow:0 6px 18px rgba(0,0,0,.55),0 0 18px rgba(124,58,237,.65);color:#fff;-webkit-tap-highlight-color:transparent;touch-action:manipulation}",
"#dgAutoSkill .dgAutoSkillIc{font-size:28px;line-height:1;display:block}",
"#dgAutoSkill .dgAutoSkillState{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);min-width:30px;padding:1px 7px;border-radius:999px;background:#22c55e;border:1px solid #bbf7d0;color:#052e16;font-size:11px;font-weight:900;line-height:1.35;white-space:nowrap}",
"#dgAutoSkill.off{border-color:rgba(255,255,255,.45);background:radial-gradient(circle at 35% 30%,#64748b,#334155 55%,#0f172a);box-shadow:0 6px 18px rgba(0,0,0,.55)}",
"#dgAutoSkill.off .dgAutoSkillIc{filter:grayscale(1);opacity:.75}",
"#dgAutoSkill.off .dgAutoSkillState{background:#475569;border-color:#94a3b8;color:#e2e8f0}",
"#dgAutoSkill:active{transform:scale(.93)}",
"#dgAutoSkill::before{content:'';position:absolute;inset:-6px;border-radius:50%;border:3px dashed rgba(216,180,254,.9);animation:dgAutoSpin 7s linear infinite;pointer-events:none}",
"#dgAutoSkill.off::before{border-color:rgba(148,163,184,.35);animation:none}",
"#dgAutoSkill .dgAutoSkillDice{position:absolute;top:-9px;right:-9px;font-size:21px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,.7))}",
"#dgAutoSkill.off .dgAutoSkillDice{filter:grayscale(1);opacity:.45}",
".dgAutoSkillToggle{display:inline-flex;align-items:center;gap:8px;margin:0 auto 12px;padding:9px 16px;border-radius:999px;border:2px solid #c9a44a;background:linear-gradient(180deg,rgba(124,58,237,.85),rgba(59,7,100,.85));color:#fff;font-family:inherit;font-size:15px;font-weight:900;cursor:pointer;touch-action:manipulation}",
".dgAutoSkillToggle .dgTglState{padding:1px 10px;border-radius:999px;background:#22c55e;color:#052e16;font-size:13px}",
".dgAutoSkillToggle.off{background:rgba(71,85,105,.85);border-color:rgba(255,255,255,.45)}",
".dgAutoSkillToggle.off .dgTglState{background:#475569;color:#e2e8f0}",
"#dgAutoCast{position:absolute;left:12px;bottom:calc(162px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));z-index:7;display:none;max-width:62vw;padding:6px 12px;border-radius:999px;background:rgba(74,10,18,.5);border:1.5px solid rgba(201,164,74,.65);box-shadow:0 4px 16px rgba(0,0,0,.35),0 0 12px rgba(185,28,28,.35);text-shadow:0 2px 6px #000;font-size:14px;font-weight:900;color:#f3ead2;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
"#dgAutoCast.on{display:block}",
".dgChoice.picked{border-color:#ffd75e;background:linear-gradient(180deg,rgba(217,119,6,.75),rgba(92,16,22,.75));box-shadow:0 0 26px rgba(255,215,94,.8);transform:scale(1.06)}",
".dgChoice.dim{opacity:.42}",
"#dgLevelUpAuto{color:#c9a44a;font-size:15px}",
"#dgSkillList{display:grid;grid-template-columns:1fr 1fr;gap:7px;text-align:left;margin-top:10px}",
".dgSkillRow{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-radius:11px;background:rgba(255,255,255,.07);border:1px solid rgba(201,164,74,.45)}",
".dgSkillRow .ic{font-size:24px}",
".dgSkillRow b{color:#ffe9a8;font-size:14px}",
".dgSkillRow small{display:block;color:#e8dcc3;font-weight:800;line-height:1.45}",
".dgSkillRow .tag{color:#c9a44a}",
"#dgJoy{position:absolute;z-index:4;width:118px;height:118px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(255,255,255,.07);display:none;pointer-events:none;transform:translate(-50%,-50%)}",
"#dgJoyKnob{position:absolute;left:50%;top:50%;width:50px;height:50px;border-radius:50%;background:rgba(201,164,74,.75);border:2px solid #f3ead2;transform:translate(-50%,-50%)}",
"#dgHint{position:absolute;left:12px;bottom:calc(206px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));z-index:5;max-width:44vw;font-size:12px;font-weight:800;line-height:1.55;color:#e8dcc3;text-shadow:0 2px 6px #000;pointer-events:none}",
".dgOverlay{position:absolute;inset:0;z-index:8;display:none;align-items:center;justify-content:center;padding:16px;padding-bottom:calc(16px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));background:rgba(3,4,7,.72);box-sizing:border-box}",
".dgOverlay.on{display:flex}",
".dgCard{width:min(620px,94vw);max-height:100%;overflow-y:auto;background:linear-gradient(180deg,rgba(35,28,22,.97),rgba(10,9,12,.97));border:2px solid #d8b25a;border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.8),0 0 34px rgba(163,22,33,.45);padding:22px 18px;text-align:center;box-sizing:border-box}",
".dgCard h2{margin:0 0 6px;font-size:clamp(26px,7vw,38px);letter-spacing:3px;color:#ffd75e}",
".dgCard p{margin:0 0 14px;color:#e8dcc3;font-weight:800;line-height:1.65;font-size:14px}",
".dgChoices{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}",
".dgChoice{flex:1 1 150px;max-width:190px;padding:16px 10px;border-radius:14px;border:2px solid #8a6d2f;background:linear-gradient(180deg,rgba(92,16,22,.55),rgba(17,19,24,.65));color:#fff;font-family:inherit;cursor:pointer;touch-action:manipulation}",
".dgChoice .ic{font-size:36px;display:block}",
".dgChoice b{display:block;font-size:17px;margin:6px 0 4px;color:#ffe9a8}",
".dgChoice small{color:#e8dcc3;font-weight:800;line-height:1.5}",
".dgChoice:active{transform:scale(.97)}",
".dgBigBtn{display:block;width:min(360px,88vw);margin:10px auto 0;padding:15px 18px;border-radius:13px;border:2px solid #c9a44a;background:linear-gradient(180deg,#7f1d1d,#2b2118 55%,#111318);color:#fff;font-size:19px;font-weight:900;letter-spacing:2px;cursor:pointer;font-family:inherit;touch-action:manipulation}",
".dgGhostBtn{background:rgba(255,255,255,.08);border-color:rgba(201,164,74,.7)}",
"@media (max-width:560px){#dgKillsChip{display:none}#dgBars{top:calc(134px + env(safe-area-inset-top,0px))}#dgBossBar{top:calc(188px + env(safe-area-inset-top,0px))}.dgChip{font-size:12px;padding:4px 9px}#dgHud{gap:4px;padding-left:6px;padding-right:6px}#dgSkills{right:6px;grid-template-columns:repeat(7,34px);gap:4px;padding:5px}.dgSkill{width:34px;height:34px}.dgSkill .ic{font-size:14px}.dgSkill .nm{font-size:8px}#dgBuffBar{bottom:calc(176px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)))}#dgHint{display:none}#dgSkillList{grid-template-columns:1fr}}",
"@media (prefers-reduced-motion:reduce){#dgToast{transition:none}.dgBar i{transition:none}#dgAuto::before,#dgAutoSkill::before{animation:none}}"
].join("\n");
var style = document.createElement("style");
style.id = "dungeonStyle";
style.textContent = css;
document.head.appendChild(style);

/* ---------- 入口：登入畫面橫幅＋按鈕、大廳按鈕、遊戲選單按鈕 ---------- */
function el(tag, id, html) {
  var e = document.createElement(tag);
  if (id) e.id = id;
  if (html != null) e.innerHTML = html;
  return e;
}
var intro = document.getElementById("intro");
if (intro) {
  var banner = el("div", "dungeonBanner",
    '<div class="dbTitle">攻城經典天堂</div>' +
    '<div class="dbSub">🌀 地牢100關 · 每五關BOSS · 🎲隨機地牢 · ✨自動選技能開關 · 二十八技能+BUFF</div>');
  intro.appendChild(banner);
  var db = el("button", "dungeonBtn", "🌀 地牢100關<small>⏱️正常速度（不加速） · 每五關BOSS · 🎲隨機地牢 · ✨自動選技能開關 · 寶物傳送主世界</small>");
  db.type = "button";
  db.setAttribute("aria-label", "進入攻城經典天堂地牢100關");
  db.addEventListener("click", function (ev) { ev.stopPropagation(); openDungeon(); });
  intro.appendChild(db);
  var hint = document.getElementById("introHint");
  if (hint) hint.textContent = "🌀 地牢100關刷寶回主世界 · 或進入遊戲攻城";
}
var storyLobby = document.getElementById("storyLobbyBtn");
if (storyLobby && storyLobby.parentNode) {
  var lb = el("button", "dungeonLobbyBtn", "🌀 地牢100關：⏱️正常速度（不加速） · 每五關BOSS · 🎲隨機地牢 · ✨自動選技能開關 · 二十八技能+BUFF · 武器／裝備／副手／飾品都傳送主世界");
  lb.type = "button";
  lb.addEventListener("click", function () { openDungeon(); });
  storyLobby.parentNode.insertBefore(lb, storyLobby.nextSibling);
}
var mmoMenu = document.getElementById("mmoMenu");
if (mmoMenu) {
  var mb = el("button", "dungeonMenuBtn", "🌀 地牢");
  mb.type = "button";
  mb.title = "地牢100關（⏱️正常速度（不加速）、公告半透明）：每五關打一BOSS（第5/10/…/100關）、🎲地牢每關隨機（佈局／敵人／掉落／層詞綴）、每關五名敵人（被打飛落地自動跑回來繼續打）、二十八個技能+BUFF（✨自動選擇技能獨立開關：開＝技能隨機施放＋升級三選一自動選、關＝自己點技能自己選；🤖自動刷怪只管走位普攻不加速）、武器／裝備／副手／飾品與各種物品、金幣與💎符元都傳送到主世界";
  mb.addEventListener("click", function () { openDungeon(); });
  mmoMenu.appendChild(mb);
}

/* ---------- 地牢 DOM ---------- */
var root = el("div", "dungeon");
root.setAttribute("role", "dialog");
root.setAttribute("aria-label", "攻城經典天堂地牢100關");
root.innerHTML =
  '<canvas id="dungeonCanvas" aria-label="攻城經典天堂地牢100關遊戲畫面：按住拖動移動，自動攻擊，右下按鈕放技能"></canvas>' +
  '<div id="dgHud">' +
    '<span class="dgChip">🌀 第 <b id="dgFloor">1</b> / 100 關</span>' +
    '<span class="dgChip" title="地牢正常速度：不加速也不變慢，公告半透明不擋畫面">⏱️ 正常速度·不加速</span>' +
    '<span class="dgChip">⭐ Lv.<b id="dgLevel">1</b></span>' +
    '<span class="dgChip">👹 剩 <b id="dgLeft">0</b></span>' +
    '<span class="dgChip">⚔️ 敵人 <b id="dgRivals">5</b>/5</span>' +
    '<span class="dgChip" id="dgModChip">🎲 <b id="dgMod">隨機地牢</b></span>' +
    '<span class="dgChip">🪙 主世界 <b id="dgGold">0</b></span>' +
    '<span class="dgChip">💎 符元 <b id="dgRunes">0</b></span>' +
    '<span class="dgChip" id="dgKillsChip">⚔️ 擊殺 <b id="dgKills">0</b></span>' +
    '<button class="dgChip" id="dgSkillPanelBtn" type="button">✨ 二十八技能+BUFF</button>' +
    '<button class="dgChip" id="dgExit" type="button">✕ 離開地牢</button>' +
  '</div>' +
  '<div id="dgBars">' +
    '<div class="dgBar"><i id="dgHpFill"></i><span id="dgHpText"></span></div>' +
    '<div class="dgBar"><i id="dgXpFill"></i><span id="dgXpText"></span></div>' +
  '</div>' +
  '<div id="dgBossBar"><div id="dgBossName">👹 首領</div><div class="dgBar"><i id="dgBossFill"></i><span id="dgBossText"></span></div></div>' +
  '<div id="dgToast"><div class="t1"></div><div class="t2"></div></div>' +
  '<div id="dgLoot" role="status"></div>' +
  '<button id="dgAuto" type="button" aria-pressed="true" aria-label="自動刷怪：開，點按切換手動" title="🤖 自動刷怪：開（自動走位＋普攻不加速（原速）；技能由左下✨選技能開關另外控制）"><span class="dgAutoIc" aria-hidden="true">🤖</span><span class="dgAutoDice" aria-hidden="true">🎲</span><span class="dgAutoState" aria-hidden="true">自動·開</span></button>' +
  '<button id="dgAutoSkill" type="button" aria-pressed="true" aria-label="自動選擇技能：開，點按切換手動選技能" title="✨🎲 自動選擇技能：開（28技能隨機施放＋升級三選一自動隨機選），點按關閉改自己選"><span class="dgAutoSkillIc" aria-hidden="true">✨</span><span class="dgAutoSkillDice" aria-hidden="true">🎲</span><span class="dgAutoSkillState" aria-hidden="true">選技能·開</span></button>' +
  '<div id="dgAutoCast" role="status" aria-label="自動功能目前動作"></div>' +
  '<div id="dgBuffBar" aria-label="地牢BUFF狀態"></div>' +
  '<div id="dgSkills" aria-label="地牢二十八個技能與BUFF，點按施放，自動選擇技能開時隨機施放"></div>' +
  '<div id="dgHint">🕹️ 按住拖動移動（WASD 也可以）· ⏱️地牢正常速度（不加速） · 📢公告半透明<br>🤖 左下自動刷怪只管走位＋普攻不加速（原速）：鎖定一隻打到底、站定開打不亂跑，🧍不能穿人<br>✨ 左下「選技能」開關：開＝二十八技能隨機施放＋升級三選一自動選；關＝自己點技能格、升級自己選<br>🎲 地牢每關隨機：佈局／敵人／掉落／層詞綴都不同<br>👹 每五關打一BOSS（第5/10/…/100關）· ⚔️每關五名敵人被打飛會跑回來<br>🎁 武器／裝備／副手／飾品與各種物品都傳送主世界 · 共100關</div>' +
  '<div id="dgJoy"><div id="dgJoyKnob"></div></div>' +
  '<div class="dgOverlay" id="dgLevelUp"><div class="dgCard"><h2>⭐ 升級！🎲</h2><p id="dgLevelUpSub">隨機三選一，越刷越強</p><p id="dgLevelUpAuto"></p><button class="dgAutoSkillToggle" id="dgLevelUpAutoToggle" type="button" aria-pressed="true">✨ 自動選擇技能<span class="dgTglState">開</span></button><div class="dgChoices" id="dgChoices"></div></div></div>' +
  '<div class="dgOverlay" id="dgSkillPanel"><div class="dgCard"><h2>✨ 二十八個技能+BUFF</h2><p>16 個主動技能＋12 個 BUFF。✨自動選擇技能開關（左下圓鈕或下方開關，預設開）：開＝隨機選擇施放＋升級三選一自動隨機選；關＝點右下技能格手動施放、升級自己選。與🤖自動刷怪（走位＋普攻不加速）分開控制。BUFF 全隊共享，生效中顯示在技能格上方。</p><button class="dgAutoSkillToggle" id="dgSkillPanelAutoToggle" type="button" aria-pressed="true">✨ 自動選擇技能<span class="dgTglState">開</span></button><div id="dgSkillList"></div>' +
    '<button class="dgBigBtn" id="dgSkillPanelClose" type="button">✕ 關閉，繼續刷地牢</button></div></div>' +
  '<div class="dgOverlay" id="dgDead"><div class="dgCard"><h2>💀 倒在地牢裡…</h2><p id="dgDeadSub"></p>' +
    '<button class="dgBigBtn" id="dgRevive" type="button">✨ 隊友拉起我（滿血續刷本關）</button>' +
    '<button class="dgBigBtn dgGhostBtn" id="dgRestart" type="button">↻ 從第 1 關重新開始</button>' +
    '<button class="dgBigBtn dgGhostBtn" id="dgDeadExit" type="button">✕ 回到主世界</button></div></div>' +
  '<div class="dgOverlay" id="dgClear"><div class="dgCard"><h2>🏆 地牢100關通關！</h2><p id="dgClearSub"></p>' +
    '<button class="dgBigBtn" id="dgClearExit" type="button">🏰 帶著寶物金幣符元回到主世界</button>' +
    '<button class="dgBigBtn dgGhostBtn" id="dgClearRestart" type="button">↻ 再挑戰一次100關</button></div></div>';
document.body.appendChild(root);

var canvas = document.getElementById("dungeonCanvas");
var ctx = canvas.getContext("2d");
function $(id) { return document.getElementById(id); }

/* ---------- 遊戲狀態 ---------- */
var W = 1700, H = 1150; /* 每層房間大小 */
var S = null;           /* 本局狀態 */
var raf = 0, lastT = 0, running = false;
var keys = {}, joy = { on: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
var view = { w: 0, h: 0, dpr: 1 };
var music = null, toastTimer = 0, lootTimer = 0;
var skillBtns = {}, lastBuffHtml = "__init__";

var TEAM = [
  { name: "騎士阿鎧", icon: "🛡️", color: "#60a5fa", dark: "#1d4ed8", range: 95,  rate: 0.85, dmg: 0.9,  spd: 235 },
  { name: "法師小焰", icon: "🔮", color: "#b91c1c", dark: "#9d174d", range: 300, rate: 1.05, dmg: 1.25, spd: 225 },
  { name: "妖精疾風", icon: "🏹", color: "#4ade80", dark: "#166534", range: 340, rate: 0.55, dmg: 0.75, spd: 255 },
  { name: "暗影夜刃", icon: "🗡️", color: "#d8b25a", dark: "#6b21a8", range: 90,  rate: 0.5,  dmg: 1.0,  spd: 275 }
];
var RIVALS = [ /* 地牢也有五名敵人：敵方五人小隊，每關都在，血量夠厚能被打飛好幾次、落地自動跑回來 */
  { name: "⚔️敵·君主夜王", icon: "👑", color: "#f43f5e", dark: "#881337", r: 24, hp: 10.0, dmg: 1.25, spd: 218, xp: 8 },
  { name: "⚔️敵·騎士鋼牙", icon: "🛡️", color: "#fb923c", dark: "#7c2d12", r: 24, hp: 11.0, dmg: 1.05, spd: 208, xp: 7 },
  { name: "⚔️敵·妖精月影", icon: "🏹", color: "#a31621", dark: "#701a75", r: 21, hp: 7.5, dmg: 0.95, spd: 242, xp: 7, ranged: true },
  { name: "⚔️敵·法師炎姬", icon: "🔮", color: "#facc15", dark: "#713f12", r: 21, hp: 8.0, dmg: 1.15, spd: 226, xp: 8, ranged: true },
  { name: "⚔️敵·刺客無痕", icon: "🗡️", color: "#38bdf8", dark: "#0c4a6e", r: 21, hp: 8.5, dmg: 1.3, spd: 252, xp: 8 }
];
var FOES = [
  { kind: "史萊姆", icon: "🟢", color: "#4ade80", dark: "#15803d", r: 20, hp: 1.0, dmg: 0.7, spd: 78,  xp: 1 },
  { kind: "骷髏兵", icon: "💀", color: "#e7e5e4", dark: "#78716c", r: 20, hp: 1.4, dmg: 1.0, spd: 92,  xp: 2 },
  { kind: "洞窟蝙蝠", icon: "🦇", color: "#a8843c", dark: "#5b21b6", r: 17, hp: 0.8, dmg: 0.8, spd: 150, xp: 2 },
  { kind: "獸人戰士", icon: "👺", color: "#84cc16", dark: "#3f6212", r: 26, hp: 2.6, dmg: 1.6, spd: 82,  xp: 4 },
  { kind: "邪教法師", icon: "🧙", color: "#b91c1c", dark: "#831843", r: 21, hp: 1.8, dmg: 1.4, spd: 88,  xp: 5, ranged: true },
  { kind: "石像鬼", icon: "🗿", color: "#94a3b8", dark: "#475569", r: 28, hp: 4.2, dmg: 2.0, spd: 66,  xp: 7 }
];
var MAX_FLOOR = 100; /* 共100關 */
var BOSSES = ["深淵魔王", "骷髏君王", "熔火巨獸", "暗影女王", "遠古石魔", "血月君主", "冰封巨龍", "雷霆泰坦", "虛空女皇",
  "地獄三頭犬", "亡靈大法師", "鋼鐵巨像", "毒霧女巫", "狂戰獸王", "星界吞噬者", "腐化聖騎士", "深海利維坦", "詛咒人偶師", "熔岩鳳凰",
  "地牢最終BOSS·混沌魔神"]; /* 每五關打一BOSS：第5/10/15/…/100關共20隻，前19隻隨機抽、第100關固定最終BOSS */
var BOSS_ICONS = ["👹", "👺", "🐉", "🦖", "👾", "💀", "🧌", "🦑"];
var BOSS_COLORS = [["#e11d48", "#4c0519"], ["#2b2118", "#17110d"], ["#ea580c", "#431407"], ["#0891b2", "#082f49"], ["#65a30d", "#1a2e05"], ["#db2777", "#500724"]];
var FLOOR_MODS = [ /* 🎲 地牢也隨機：每關隨機抽一種層詞綴 */
  { ic: "🌙", name: "平靜層", desc: "怪物原速原攻", foeSpd: 1, foeDmg: 1, gold: 1, xp: 1 },
  { ic: "💨", name: "疾風層", desc: "怪移速+15% · 金幣+20%", foeSpd: 1.15, foeDmg: 1, gold: 1.2, xp: 1 },
  { ic: "🪙", name: "富饒層", desc: "金幣+50%", foeSpd: 1, foeDmg: 1, gold: 1.5, xp: 1 },
  { ic: "🔥", name: "狂暴層", desc: "怪攻擊+15% · 經驗+30%", foeSpd: 1.05, foeDmg: 1.15, gold: 1.1, xp: 1.3 },
  { ic: "⭐", name: "經驗層", desc: "經驗+50%", foeSpd: 1, foeDmg: 1, gold: 1, xp: 1.5 },
  { ic: "🎁", name: "寶藏層", desc: "裝備/物品掉更勤 · 金幣+25%", foeSpd: 1, foeDmg: 1.05, gold: 1.25, xp: 1.15, equipEvery: 7, itemEvery: 10 }
];
var DUNGEON_SPEED = 1;         /* ⏱️ 地牢速度用正常速度（2026-12-31）：倍率就是 1，不加速也不變慢；主世界攻速移速兩倍不套用到地牢 */
var BASE_ATK_RATE = 0.42;      /* 🤖 自動攻擊不加速：自動模式普攻間隔固定這個原速，攻速強化／疾風BUFF都不會把自動攻擊變快（手動才吃那些加成） */
var AUTO_CAST_INTERVAL = 0.65; /* 自動放技能也是原速節奏：一招一招隨機放，不連珠炮加速 */
var SLOT_LABEL = { weapon: "武器", armor: "裝備", offhand: "副手", accessory: "飾品" };
var QUALITY_NAMES = ["普通", "優秀", "稀有", "史詩", "傳說", "神話"];
var EQUIP_DROPS = { /* 地牢可以打到武器、裝備、副手、飾品：撿起即傳送到主世界穿上／收藏 */
  weapon: [
    { name: "🔥 烈焰魔劍", atk: 0.18 }, { name: "❄️ 霜凍法杖", atk: 0.15 },
    { name: "⚡ 雷霆戰弓", atk: 0.16 }, { name: "🗡️ 暗影雙刀", atk: 0.17, spd: 0.05 },
    { name: "🔱 深淵三叉戟", atk: 0.19 }, { name: "🌙 月光長劍", atk: 0.14, hp: 0.08 } ],
  armor: [
    { name: "🛡️ 龍鱗戰甲", hp: 0.28 }, { name: "🥾 疾風之靴", spd: 0.12, hp: 0.08 },
    { name: "👘 星辰法袍", hp: 0.18, atk: 0.08 }, { name: "🦺 黑鐵鎧甲", hp: 0.32 },
    { name: "🧥 暗影斗篷", hp: 0.14, spd: 0.08 }, { name: "👑 王者戰袍", hp: 0.22, atk: 0.06 } ],
  offhand: [
    { name: "🔰 不朽聖盾", hp: 0.25 }, { name: "📖 奧術魔典", atk: 0.12, hp: 0.06 },
    { name: "🪬 守護符牌", hp: 0.16, atk: 0.05 }, { name: "🏹 精靈箭袋", atk: 0.11, spd: 0.04 },
    { name: "🧿 深淵寶珠", atk: 0.10, hp: 0.12 }, { name: "⚔️ 副手短劍", atk: 0.13 } ],
  accessory: [
    { name: "👑 深淵王冠", atk: 0.12, hp: 0.15 }, { name: "💍 星辰戒指", atk: 0.10 },
    { name: "📿 生命項鍊", hp: 0.20 }, { name: "🧿 生命寶珠", hp: 0.20 },
    { name: "💎 幸運耳環", atk: 0.06, spd: 0.06 }, { name: "🔮 魔力手鐲", atk: 0.09, hp: 0.08 } ]
};
var ITEM_DROPS = [ /* 各種物品：撿起即傳送到主世界（入袋／學技能／進場自動領取） */
  { kind: "potion",    name: "🧪 藥水包",   icon: "🧪", color: "#fca5a5", val: 20, sub: "主世界藥水 +20 瓶" },
  { kind: "scroll",    name: "📜 強化卷軸", icon: "📜", color: "#fde68a", val: 1,  sub: "主世界強化卷軸 +1" },
  { kind: "skillbook", name: "📚 技能書",   icon: "📚", color: "#d8b25a", val: 1,  sub: "主世界學一招新技能" },
  { kind: "card",      name: "🃏 變身卡",   icon: "🃏", color: "#c9a44a", val: 1,  sub: "主世界變身卡 +1" },
  { kind: "doll",      name: "🧸 魔法娃娃", icon: "🧸", color: "#f9a8d4", val: 1,  sub: "主世界魔法娃娃 +1" },
  { kind: "bless",     name: "✨ 祝福卷軸", icon: "✨", color: "#fef08a", val: 1,  sub: "主世界祝福卷軸 +1" },
  { kind: "xporb",     name: "🌟 經驗寶珠", icon: "🌟", color: "#a3e635", val: 0,  sub: "主世界經驗大增" }
];
var UPGRADES = [
  { ic: "⚔️", name: "攻擊 +20%", sub: "普攻與技能傷害提升", apply: function (p) { p.atk *= 1.2; } },
  { ic: "🏹", name: "多重射擊 +1", sub: "普攻多打一個目標", apply: function (p) { p.shots += 1; } },
  { ic: "💨", name: "攻速 +18%", sub: "手動攻擊間隔縮短（自動攻擊不加速）", apply: function (p) { p.rate *= 0.85; } },
  { ic: "🎯", name: "暴擊 +12%", sub: "暴擊造成 2 倍傷害", apply: function (p) { p.crit += 0.12; } },
  { ic: "❤️", name: "生命 +30%", sub: "上限提升並回復一半", apply: function (p) { p.maxHp = Math.round(p.maxHp * 1.3); p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5); } },
  { ic: "🥾", name: "移速 +14%", sub: "跑得更快、躲首領技能", apply: function (p) { p.spd *= 1.14; } },
  { ic: "🧲", name: "磁力 +70%", sub: "更遠就吸到經驗與金幣", apply: function (p) { p.magnet *= 1.7; } },
  { ic: "🌿", name: "再生 +每秒2%", sub: "持續回復生命", apply: function (p) { p.regen += 0.02; } },
  { ic: "🔥", name: "技能冷卻 -20%", sub: "火焰／閃電／冰霜更快好", apply: function (p) { p.cdr *= 0.8; } },
  { ic: "💥", name: "範圍 +25%", sub: "技能範圍變大", apply: function (p) { p.area *= 1.25; } }
];
var SKILLS = [ /* 二十八個技能+BUFF：16 主動技能 + 12 BUFF，自動隨機施放、升級隨機三選一強化 */
  { id: "fire",     ic: "🔥", name: "火焰新星", kind: "atk",  cd: 6,  range: 300, c1: "#fde68a", c2: "#f97316", c3: "#991b1b", sub: "周身火焰爆炸，擊退並造成大傷害" },
  { id: "bolt",     ic: "⚡", name: "連鎖閃電", kind: "atk",  cd: 5,  range: 400, c1: "#fef9c3", c2: "#eab308", c3: "#2b2118", sub: "閃電連鎖跳躍最多 6 個敵人" },
  { id: "frost",    ic: "❄️", name: "冰霜領域", kind: "atk",  cd: 9,  range: 360, c1: "#e0f2fe", c2: "#38bdf8", c3: "#1e3a8a", sub: "凍結周圍敵人減速並回復生命" },
  { id: "meteor",   ic: "☄️", name: "烈焰隕石", kind: "atk",  cd: 8,  range: 560, c1: "#ffedd5", c2: "#ea580c", c3: "#7f1d1d", sub: "隕石砸向怪群最密集處，大範圍傷害" },
  { id: "blizzard", ic: "🌨️", name: "暴風雪",   kind: "atk",  cd: 10, range: 380, c1: "#f0f9ff", c2: "#7dd3fc", c3: "#155e75", sub: "大範圍冰雪傷害並強力減速" },
  { id: "thunder",  ic: "🌩️", name: "雷霆萬鈞", kind: "atk",  cd: 9,  range: 480, c1: "#fefce8", c2: "#facc15", c3: "#713f12", sub: "天雷同時劈中最多 8 個敵人" },
  { id: "shadow",   ic: "🌑", name: "暗影新星", kind: "atk",  cd: 8,  range: 320, c1: "#e8dcc3", c2: "#4a0a12", c3: "#17110d", sub: "暗影爆發傷害並擊退周圍敵人" },
  { id: "holy",     ic: "✨", name: "聖光審判", kind: "atk",  cd: 11, range: 360, c1: "#fffbeb", c2: "#fbbf24", c3: "#92400e", sub: "聖光傷害敵人，治療自己與隊友" },
  { id: "poison",   ic: "☠️", name: "毒霧沼澤", kind: "atk",  cd: 10, range: 400, c1: "#ecfccb", c2: "#65a30d", c3: "#1a2e05", sub: "毒霧使範圍內敵人持續中毒掉血" },
  { id: "whirl",    ic: "🌀", name: "旋風斬",   kind: "atk",  cd: 7,  range: 260, c1: "#ecfeff", c2: "#06b6d4", c3: "#164e63", sub: "近身旋風重擊周圍所有敵人" },
  { id: "barrage",  ic: "🎆", name: "追蹤魔彈", kind: "atk",  cd: 8,  range: 440, c1: "#fdf4ff", c2: "#d946ef", c3: "#701a75", sub: "射出 10 顆追蹤魔彈自動索敵" },
  { id: "quake",    ic: "💥", name: "大地裂擊", kind: "atk",  cd: 12, range: 400, c1: "#fef3c7", c2: "#d97706", c3: "#451a03", sub: "震裂大地，大範圍傷害並減速" },
  { id: "dragon",   ic: "🐉", name: "龍焰吐息", kind: "atk",  cd: 9,  range: 380, c1: "#ffedd5", c2: "#dc2626", c3: "#450a0a", sub: "龍焰橫掃周圍敵人並打飛" },
  { id: "tsunami",  ic: "🌊", name: "海嘯衝擊", kind: "atk",  cd: 10, range: 400, c1: "#e0f2fe", c2: "#0284c7", c3: "#082f49", sub: "海嘯沖飛周圍敵人並減速" },
  { id: "starfall", ic: "🌠", name: "流星雨",   kind: "atk",  cd: 11, range: 540, c1: "#ede9fe", c2: "#8b5cf6", c3: "#17110d", sub: "流星雨砸中最多 10 個敵人" },
  { id: "vampire",  ic: "🦇", name: "吸血蝠群", kind: "atk",  cd: 9,  range: 440, c1: "#f3ead2", c2: "#5c1016", c3: "#3b0764", sub: "蝠群咬傷最多 6 個敵人並吸血回復" },
  { id: "rage",     ic: "🩸", name: "血之狂暴", kind: "buff", cd: 22, dur: 9,  c1: "#ffe4e6", c2: "#e11d48", c3: "#4c0519", sub: "BUFF：攻擊 +40%，隊友攻擊 +25%" },
  { id: "shield",   ic: "🛡️", name: "守護聖盾", kind: "buff", cd: 24, dur: 9,  c1: "#dbeafe", c2: "#3b82f6", c3: "#172554", sub: "BUFF：受到傷害 -60%" },
  { id: "haste",    ic: "💨", name: "疾風步",   kind: "buff", cd: 20, dur: 9,  c1: "#ccfbf1", c2: "#14b8a6", c3: "#042f2e", sub: "BUFF：移動 +35%、手動攻速 +35%（自動攻擊不加速）" },
  { id: "regenb",   ic: "🌿", name: "再生之泉", kind: "buff", cd: 24, dur: 10, c1: "#dcfce7", c2: "#22c55e", c3: "#052e16", sub: "BUFF：每秒回復 3% 生命，隊友也回復" },
  { id: "critb",    ic: "🎯", name: "暴擊之眼", kind: "buff", cd: 22, dur: 10, c1: "#ffedd5", c2: "#fb923c", c3: "#431407", sub: "BUFF：暴擊率 +35%" },
  { id: "luck",     ic: "🍀", name: "幸運祝福", kind: "buff", cd: 26, dur: 12, c1: "#fef9c3", c2: "#84cc16", c3: "#1a2e05", sub: "BUFF：金幣 +50%、經驗 +30%、磁力大增" },
  { id: "warcry",   ic: "📣", name: "戰意怒吼", kind: "buff", cd: 24, dur: 10, c1: "#fee2e2", c2: "#ef4444", c3: "#450a0a", sub: "BUFF：全隊攻擊大增，隊友 +60%" },
  { id: "king",     ic: "👑", name: "王者威壓", kind: "buff", cd: 26, dur: 10, c1: "#fef3c7", c2: "#f59e0b", c3: "#451a03", sub: "BUFF：全場敵人減速 35%，自己受傷 -20%" },
  { id: "ironwall", ic: "🧱", name: "鐵壁護體", kind: "buff", cd: 24, dur: 10, c1: "#f5f5f4", c2: "#78716c", c3: "#1c1917", sub: "BUFF：受到傷害 -40%" },
  { id: "manaflow", ic: "🔮", name: "魔力湧泉", kind: "buff", cd: 26, dur: 10, c1: "#ede9fe", c2: "#2b2118", c3: "#17110d", sub: "BUFF：技能冷卻回復速度 +80%" },
  { id: "giant",    ic: "🦣", name: "巨人化",   kind: "buff", cd: 26, dur: 10, c1: "#fef3c7", c2: "#b45309", c3: "#451a03", sub: "BUFF：攻擊 +30%，隊友攻擊 +15%" },
  { id: "thorns",   ic: "🌵", name: "荊棘反甲", kind: "buff", cd: 24, dur: 10, c1: "#dcfce7", c2: "#16a34a", c3: "#052e16", sub: "BUFF：受擊時荊棘反傷周圍敵人" }
];
function skillDef(id) { for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i].id === id) return SKILLS[i]; return null; }
function skillLv(id) { return (S && S.skillLv && S.skillLv[id]) || 1; }
function skillMul(id) { return 1 + 0.3 * (skillLv(id) - 1); }       /* 技能等級越高傷害越大 */
function buffPow(id) { return 1 + 0.12 * (skillLv(id) - 1); }       /* BUFF 等級越高效果越強 */
function buffOn(id) { return !!(S && S.buffs && S.buffs[id] > 0); }
function effAtk() { var p = S.player, m = 1;
  if (buffOn("rage")) m *= 1 + 0.4 * buffPow("rage");
  if (buffOn("warcry")) m *= 1 + 0.2 * buffPow("warcry");
  if (buffOn("giant")) m *= 1 + 0.3 * buffPow("giant");
  return p.atk * m; }
function teamMul() { var m = 1; /* BUFF 全隊共享：隊友也吃狂暴與戰意 */
  if (buffOn("rage")) m *= 1 + 0.25 * buffPow("rage");
  if (buffOn("warcry")) m *= 1 + 0.6 * buffPow("warcry");
  if (buffOn("giant")) m *= 1 + 0.15 * buffPow("giant");
  return m; }
function effCrit() { return S.player.crit + (buffOn("critb") ? 0.35 * buffPow("critb") : 0); }
function effSpd() { return S.player.spd * (buffOn("haste") ? 1 + 0.35 * buffPow("haste") : 1); }

function rand(a, b) { return a + Math.random() * (b - a); }
function shuffle(arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function floorMod() { return (S && S.floorMod) || FLOOR_MODS[0]; }
function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

/* ---------- 地牢和主地圖共同：寶物、金幣與💎符元都回到主世界 ---------- */
var PENDING_KEY = "lineage-siege-dungeon-pending-v1"; /* 主程式還沒載入時先寄放，進主世界自動領取 */
var RUN_KEY = "lineage-siege-dungeon-run-v1";         /* 地牢100關進度（關卡＋本趟能力），下次接續 */
function mainBridge() { return (window.__dungeonLoot && typeof window.__dungeonLoot.gold === "function") ? window.__dungeonLoot : null; }
function mainState() {
  var b = mainBridge();
  if (b && b.state) { try { return b.state() || {}; } catch (e) {} }
  return {};
}
function pendingLoad() {
  try { var d = JSON.parse(localStorage.getItem(PENDING_KEY) || "null");
    if (d && typeof d === "object") return { gold: Math.max(0, Math.floor(Number(d.gold) || 0)),
      runes: Math.max(0, Math.floor(Number(d.runes) || 0)),
      runeAcc: Math.max(0, Number(d.runeAcc) || 0),
      treasures: Array.isArray(d.treasures) ? d.treasures.slice(0, 60) : [],
      items: Array.isArray(d.items) ? d.items.slice(0, 120) : [] };
  } catch (e) {}
  return { gold: 0, runes: 0, runeAcc: 0, treasures: [], items: [] };
}
function pendingSave(d) { try { localStorage.setItem(PENDING_KEY, JSON.stringify(d)); } catch (e) {} }
function bankGold(n) { /* 金幣即時回到主世界：主程式在就直接入帳，不在就寄放 */
  n = Math.max(0, Math.floor(n || 0)); if (!n) return;
  var b = mainBridge();
  if (b) { try { b.gold(n); return; } catch (e) {} }
  var d = pendingLoad(); d.gold += n; pendingSave(d);
}
var RUNE_DROP_EVERY = 300; /* 💎 地牢和主地圖都能打到符元：戰鬥金幣掉落額固定累積，每滿300掉1顆，BOSS掉落額大一次多顆 */
function runeProgress(amount) { /* 與主地圖共用同一累積；主程式未載入先寄放累積進度 */
  amount = Math.max(0, Number(amount) || 0); if (!amount) return 0;
  var b = mainBridge();
  if (b && b.runeProgress) { try { return b.runeProgress(amount) || 0; } catch (e) {} }
  var d = pendingLoad(); d.runeAcc += amount;
  var n = Math.floor(d.runeAcc / RUNE_DROP_EVERY);
  d.runeAcc = Math.round((d.runeAcc - n * RUNE_DROP_EVERY) * 10) / 10;
  pendingSave(d); return n;
}
function bankRunes(n) { /* 符元即時回到主世界持有餘額；主程式不在就寄放，進主世界自動領取 */
  n = Math.max(0, Math.floor(n || 0)); if (!n) return;
  var b = mainBridge();
  if (b && b.runes) { try { b.runes(n); return; } catch (e) {} }
  var d = pendingLoad(); d.runes += n; pendingSave(d);
}
function bankTreasure(item, floor) { /* 武器／裝備／副手／飾品傳送到主世界：直接穿上／重覆強化／回收，主程式不在就寄放 */
  var rec = { name: item.name, slot: item.slot || "accessory", quality: item.quality,
    floor: floor || (S ? S.floor : 1) };
  var b = mainBridge();
  if (b && b.treasure) { try { return b.treasure(rec) || ""; } catch (e) {} }
  var d = pendingLoad(); d.treasures.push(rec); pendingSave(d);
  return "已寄放，進主世界自動領取穿上";
}
function bankItem(rec) { /* 各種物品傳送到主世界：藥水包／卷軸／技能書／變身卡／魔法娃娃／經驗寶珠，主程式不在就寄放 */
  var b = mainBridge();
  if (b && b.item) { try { return b.item(rec) || ""; } catch (e) {} }
  var d = pendingLoad(); d.items.push(rec); pendingSave(d);
  return "已傳送到主世界，進場自動領取";
}
function flushPending() { /* 主程式載入後把寄放的金幣寶物物品一次領回主世界 */
  var b = mainBridge(); if (!b) return;
  var d = pendingLoad(); if (!d.gold && !d.runes && !d.runeAcc && !d.treasures.length && !d.items.length) return;
  pendingSave({ gold: 0, runes: 0, runeAcc: 0, treasures: [], items: [] });
  try {
    if (d.gold) b.gold(d.gold);
    if (d.runeAcc && b.runeProgress) { var extra = b.runeProgress(d.runeAcc) || 0; if (extra) d.runes += extra; }
    if (d.runes && b.runes) b.runes(d.runes);
    d.treasures.forEach(function (t) { if (b.treasure) b.treasure(t); });
    d.items.forEach(function (t) { if (b.item) b.item(t); });
  } catch (e) {}
}
function saveRun() { /* 保存100關進度：關卡、本趟能力、寶物清單（金幣已即時回主世界，不重覆記） */
  if (!S || S.state === "clear") return;
  var p = S.player;
  try { localStorage.setItem(RUN_KEY, JSON.stringify({
    floor: S.floor, best: S.best, kills: S.kills, gold: S.gold, runes: S.runes || 0, treasures: S.treasures.slice(0, 60),
    skillLv: S.skillLv, itemsGot: S.itemsGot || 0, dropCycle: S.dropCycle || 0, autoSkill: S.autoSkill !== false, /* ✨ 自動選擇技能開關記住 */
    player: { hp: Math.ceil(p.hp), maxHp: p.maxHp, atk: p.atk, rate: p.rate, spd: p.spd,
      crit: p.crit, shots: p.shots, magnet: p.magnet, regen: p.regen, cdr: p.cdr, area: p.area,
      level: p.level, xp: p.xp, xpNeed: p.xpNeed, legend: p.legend } })); } catch (e) {}
}
function loadRun() {
  try { var d = JSON.parse(localStorage.getItem(RUN_KEY) || "null");
    if (d && d.floor >= 1 && d.floor <= MAX_FLOOR && d.player) return d;
  } catch (e) {}
  return null;
}
function clearRunSave() { try { localStorage.removeItem(RUN_KEY); } catch (e) {} }

function newRun(saved) {
  var prevAutoSkill = S ? S.autoSkill : undefined; /* ✨ 自動選擇技能開關：重開一趟也保留玩家選擇 */
  S = {
    floor: 0, gold: 0, runes: 0, kills: 0, treasures: [], best: S ? Math.max(S.best || 0, S.floor || 0) : 0,
    auto: true, autoSkill: true, state: "play", /* auto＝自動刷怪；autoSkill＝自動選擇技能（獨立開關，預設開） */ time: 0, shake: 0, clearTimer: 0, pendingLevels: 0,
    player: { x: W / 2, y: H / 2 + 160, r: 22, icon: "👑", color: "#fbbf24", dark: "#92400e",
      hp: 320, maxHp: 320, atk: 26, rate: BASE_ATK_RATE, cd: 0, /* 攻擊不加速（原速） */
      spd: 265, crit: 0.12, shots: 1, magnet: 130, regen: 0, cdr: 1, area: 1,
      level: 1, xp: 0, xpNeed: 8, face: -Math.PI / 2, hurtT: 0, legend: 0 },
    mates: [], foes: [], shots: [], parts: [], texts: [], loots: [], rings: [], beams: [],
    pillars: [], torches: [], toSpawn: 0, spawnT: 0, boss: null, portal: null,
    skills: {}, buffs: {}, skillLv: {}, autoCastT: 0, castIdx: 0, itemsGot: 0, dropCycle: 0,
    theme: Math.floor(Math.random() * 6), floorMod: null, lastPickKey: "" /* 🎲 隨機地牢狀態 */
  };
  SKILLS.forEach(function (sk) { S.skills[sk.id] = rand(0.3, 2.8); S.skillLv[sk.id] = 1; }); /* 二十八技能冷卻隨機錯開，自動隨機施放不卡頓 */
  for (var i = 0; i < TEAM.length; i++) {
    var t = TEAM[i];
    S.mates.push({ x: W / 2 + (i - 1.5) * 70, y: H / 2 + 230, r: 20, hp: 260, maxHp: 260,
      name: t.name, icon: t.icon, color: t.color, dark: t.dark, range: t.range,
      rate: t.rate, dmg: t.dmg, spd: t.spd, cd: rand(0, 0.5), face: -Math.PI / 2, slot: i });
  }
  if (saved) { /* 接續上次100關進度：能力與寶物清單一起回來，從保存的關卡繼續 */
    var sp = saved.player, pp = S.player;
    ["maxHp", "atk", "rate", "spd", "crit", "shots", "magnet", "regen", "cdr", "area", "level", "xp", "xpNeed", "legend"]
      .forEach(function (k) { if (isFinite(Number(sp[k]))) pp[k] = Number(sp[k]); });
    pp.hp = Math.min(pp.maxHp, Math.max(1, Number(sp.hp) || pp.maxHp));
    S.kills = Math.max(0, Math.floor(Number(saved.kills) || 0));
    S.gold = Math.max(0, Math.floor(Number(saved.gold) || 0));
    S.runes = Math.max(0, Math.floor(Number(saved.runes) || 0));
    S.treasures = Array.isArray(saved.treasures) ? saved.treasures.slice(0, 60) : [];
    if (saved.skillLv && typeof saved.skillLv === "object") SKILLS.forEach(function (sk) {
      var lv = Math.floor(Number(saved.skillLv[sk.id]) || 1);
      if (lv > 1) S.skillLv[sk.id] = Math.min(30, lv); });
    if (typeof saved.autoSkill === "boolean") S.autoSkill = saved.autoSkill;
    S.itemsGot = Math.max(0, Math.floor(Number(saved.itemsGot) || 0));
    S.dropCycle = Math.max(0, Math.floor(Number(saved.dropCycle) || 0));
    S.best = Math.max(S.best, Math.floor(Number(saved.best) || 0));
    nextFloor(Math.max(1, Math.min(MAX_FLOOR, Math.floor(saved.floor) || 1)));
    toast("🌀 接續地牢進度", "第 " + S.floor + " / 100 關 · 寶物、金幣與💎符元都回到主世界");
  } else nextFloor(1);
  if (typeof prevAutoSkill === "boolean") S.autoSkill = prevAutoSkill;
  setAutoUI(); /* 新一趟自動刷怪預設開、✨自動選技能保留玩家開關，圖示同步 */
}

function nextFloor(n) {
  S.floor = n;
  S.best = Math.max(S.best, n);
  S.foes = []; S.shots = []; S.portal = null; S.boss = null; S.autoTarget = null; S.mates.forEach(function (m) { m.foe = null; }); S.clearTimer = 0; S.talkT = 1.1; S.talkReply = null; /* 🗣️ 進層不久開始隨機講話 */
  var p = S.player;
  p.x = W / 2; p.y = H - 190;
  for (var i = 0; i < S.mates.length; i++) {
    S.mates[i].x = W / 2 + (i - 1.5) * 74;
    S.mates[i].y = H - 120;
    S.mates[i].hp = Math.min(S.mates[i].maxHp, S.mates[i].hp + S.mates[i].maxHp * 0.4);
  }
  /* 🎲 地牢也隨機：每關主題、層詞綴、石柱火把佈局、怪物數量都重新隨機抽 */
  S.theme = Math.floor(Math.random() * 6);
  S.floorMod = pickRandom(FLOOR_MODS);
  S.pillars = []; S.torches = [];
  var pillarCount = 5 + Math.floor(Math.random() * 5); /* 隨機 5~9 根石柱 */
  for (var k = 0; k < pillarCount; k++) {
    for (var attempt = 0; attempt < 24; attempt++) {
      var px = rand(210, W - 210), py = rand(200, H - 400);
      if (Math.sqrt((px - W / 2) * (px - W / 2) + (py - (H - 190)) * (py - (H - 190))) < 280) continue; /* 不擋出生點 */
      var crowded = S.pillars.some(function (pl) { return Math.sqrt((px - pl.x) * (px - pl.x) + (py - pl.y) * (py - pl.y)) < 170; });
      if (crowded) continue;
      S.pillars.push({ x: px, y: py, r: rand(32, 54) });
      break;
    }
  }
  for (var j = 0; j < 8; j++) { /* 火把隨機沿四面牆擺 */
    var wall = Math.floor(Math.random() * 4);
    S.torches.push(wall === 0 ? { x: rand(110, W - 110), y: 86, ph: rand(0, 6.28) } :
      wall === 1 ? { x: rand(110, W - 110), y: H - 86, ph: rand(0, 6.28) } :
      wall === 2 ? { x: 86, y: rand(150, H - 150), ph: rand(0, 6.28) } :
                   { x: W - 86, y: rand(150, H - 150), ph: rand(0, 6.28) });
  }
  var isBoss = n % 5 === 0; /* 👹 每五關打一BOSS：第5/10/15/…/100關 */
  S.toSpawn = isBoss ? 8 + n + Math.floor(rand(0, 7)) : Math.max(8, Math.min(64, 10 + n * 4 + Math.floor(rand(-3, 7))));
  S.spawnT = rand(0.2, 0.6);
  spawnRivals(); /* 每關五名敵人都在場（位置隨機）：打倒五名敵人＋怪物才開傳送門 */
  if (isBoss) spawnBoss();
  var nextBossFloor = isBoss ? n : Math.min(MAX_FLOOR, Math.ceil((n + 1) / 5) * 5);
  toast("🌀 第 " + n + " / 100 關" + (isBoss ? " · 👹 BOSS關" : ""),
    "🎲 隨機地牢 · " + S.floorMod.ic + S.floorMod.name + "（" + S.floorMod.desc + "）" +
    (isBoss ? " · 👹 BOSS＋⚔️五名敵人守關！" : " · ⚔️五名敵人＋👹" + S.toSpawn + "隻怪物 · 下一隻BOSS在第" + nextBossFloor + "關"));
  burst(p.x, p.y, "#d8b25a", 42, 260);
  ring(p.x, p.y, 190, "#8a6d2f");
  updateHud();
}

function foeScale() { return Math.pow(1.045, S.floor - 1) * (1 + (S.floor - 1) * 0.02); } /* 100關曲線：第100關約三倍於第50關，升級三選一＋寶物跟得上 */
function spawnFoe() {
  var pool = Math.min(FOES.length, 2 + Math.floor(S.floor / 2));
  var base = FOES[Math.floor(Math.random() * pool)];
  var side = Math.floor(Math.random() * 3); /* 上／左／右進場 */
  var x = side === 0 ? rand(120, W - 120) : (side === 1 ? 110 : W - 110);
  var y = side === 0 ? 120 : rand(140, H - 320);
  var sc = foeScale(), mod = floorMod();
  var elite = Math.random() < 0.08; /* 🎲 隨機精英怪：更大隻、更厚血、經驗更多 */
  var hp = Math.round(46 * base.hp * sc * (elite ? 2.2 : 1) * rand(0.9, 1.12));
  S.foes.push({ x: x, y: y, r: Math.round(base.r * (elite ? 1.28 : 1)),
    kind: (elite ? "精英·" : "") + base.kind, name: elite ? "⭐精英·" + base.kind : null,
    icon: base.icon, color: elite ? "#fbbf24" : base.color,
    dark: base.dark, hp: hp, maxHp: hp, elite: elite,
    dmg: 7 * base.dmg * Math.pow(1.035, S.floor - 1) * mod.foeDmg * (elite ? 1.3 : 1),
    spd: base.spd * rand(0.9, 1.12) * mod.foeSpd,
    xp: base.xp * (elite ? 3 : 1), ranged: !!base.ranged, cd: rand(0.4, 1.2), slow: 0, flash: 0, wob: rand(0, 6.28) });
  if (elite) ring(x, y, 110, "#fbbf24");
}
function spawnBoss() { /* 👹 每五關一隻：種類/造型/顏色/位置隨機，第100關固定最終BOSS */
  var name = S.floor >= MAX_FLOOR ? BOSSES[BOSSES.length - 1] : pickRandom(BOSSES.slice(0, BOSSES.length - 1));
  var col = pickRandom(BOSS_COLORS);
  var sc = foeScale(), mod = floorMod();
  var bossHp = Math.round(1100 * sc * rand(0.92, 1.12));
  var boss = { x: rand(420, W - 420), y: rand(210, 330), r: 58, kind: name,
    icon: S.floor >= MAX_FLOOR ? "👹" : pickRandom(BOSS_ICONS), color: col[0],
    dark: col[1], hp: bossHp, maxHp: bossHp,
    dmg: 22 * Math.pow(1.035, S.floor - 1) * mod.foeDmg, spd: 72 * mod.foeSpd, xp: 40 + S.floor * 4,
    ranged: true, cd: 1, slow: 0, flash: 0, wob: 0, boss: true, skillT: 3.2 };
  S.foes.push(boss);
  S.boss = boss;
  burst(boss.x, boss.y, "#f43f5e", 60, 320);
  ring(boss.x, boss.y, 260, "#e11d48");
  S.shake = 14;
}

function spawnRivals() { /* 五名敵人排在房間上方進場，之後全程追著玩家與隊友打，沒有活動範圍限制 */
  var sc = foeScale(), mod = floorMod();
  var order = shuffle(RIVALS.slice()); /* 🎲 五名敵人出場順序與位置每關隨機 */
  for (var i = 0; i < order.length; i++) {
    var b = order[i];
    var x = clamp(W / 2 + (i - 2) * rand(130, 210) + rand(-70, 70), 150, W - 150);
    var y = rand(240, 440);
    var hp = Math.round(46 * b.hp * sc * rand(0.9, 1.15));
    S.foes.push({ x: x, y: y, r: b.r, kind: b.name, name: b.name, icon: b.icon, color: b.color,
      dark: b.dark, hp: hp, maxHp: hp,
      dmg: 7 * b.dmg * Math.pow(1.035, S.floor - 1) * mod.foeDmg, spd: b.spd * rand(0.94, 1.06),
      xp: b.xp, ranged: !!b.ranged, cd: 0.6 + i * 0.22, slow: 0, flash: 0, wob: i * 1.3,
      rival: true, slot: i, face: Math.PI / 2, kx: 0, ky: 0, air: 0, airV: 0, flying: false, returnT: 0 });
    burst(x, y, b.color, 18, 220);
    ring(x, y, 90, b.color);
  }
}

/* ---------- 特效 ---------- */
function burst(x, y, color, n, spd) {
  for (var i = 0; i < n && S.parts.length < 420; i++) {
    var a = Math.random() * 6.283, v = rand(spd * 0.25, spd);
    S.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: rand(0.35, 0.85), t: 0, r: rand(2, 6), color: color });
  }
}
function ring(x, y, maxR, color) { if (S.rings.length < 40) S.rings.push({ x: x, y: y, r: 12, maxR: maxR, color: color, t: 0 }); } /* 特效上限不LAG */
function text(x, y, str, color, big) {
  if (S.texts.length > 46) S.texts.shift();
  if (S.texts.length < 60) S.texts.push({ x: x + rand(-14, 14), y: y - 26, str: str, color: color, t: 0, big: !!big }); /* 浮字上限不LAG */
}
function toast(t1, t2) {
  var box = $("dgToast");
  box.querySelector(".t1").textContent = t1;
  box.querySelector(".t2").textContent = t2 || "";
  box.style.opacity = "1";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { box.style.opacity = "0"; }, 2300);
}
function lootToast(msg) {
  var box = $("dgLoot");
  box.textContent = msg;
  box.style.display = "block";
  clearTimeout(lootTimer);
  lootTimer = setTimeout(function () { box.style.display = "none"; }, 3200);
}

/* ---------- 🧱 不能隔牆打人＋🔊 攻擊和魔法音效（地牢）----------
   石柱是牆：普攻、技能、投射物、範圍魔法、敵人攻擊都不能穿過石柱打人，
   投射物撞柱停下；中毒已上身照樣掉血。
   音效用主世界同一套錄音 sprite（依音樂音效揀選三套）＋合成備援：
   錄音還沒載好或載不到也有攻擊/魔法聲；音量跟主世界音效滑桿、開關同步，
   玩家自己出手/施法優先發聲，不被混戰節流吃掉；左右聲道依敵人方位。 */
function dgBlocked(x1, y1, x2, y2) {
  if (!S || !S.pillars || !S.pillars.length) return false;
  var dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
  for (var i = 0; i < S.pillars.length; i++) {
    var pl = S.pillars[i], r = pl.r * 0.92;
    var t = len2 ? ((pl.x - x1) * dx + (pl.y - y1) * dy) / len2 : 0;
    if (t <= 0.04 || t >= 0.96) continue; /* 貼著柱子站不誤擋 */
    var cx = x1 + dx * t, cy = y1 + dy * t;
    var ddx = pl.x - cx, ddy = pl.y - cy;
    if (ddx * ddx + ddy * ddy < r * r) return true;
  }
  return false;
}
var DG_SFX = { ctx: null, master: null, noise: null, rec: null, loading: false, last: {}, voices: [] };
var DG_SPRITE = { swing1: [0, .21], swing2: [.33, .138], swing3: [.588, .29], dagger: [.998, .438],
  clash1: [1.557, .684], clash2: [2.361, .777], clash3: [3.258, .874], chop: [4.252, .24],
  wood: [4.612, .239], gate: [4.971, .675], arrow: [6.771, .521], coin: [7.412, .403],
  gem: [7.935, .247], ring: [8.302, .511], magic1: [8.933, 1.385], magic2: [10.438, 1.4],
  spell: [11.958, .633], fire1: [12.711, 1.057], fire2: [13.888, 1.199], ice: [15.207, 1.309],
  thunder: [16.636, 1.275], heal: [18.032, 1.504], hurt: [19.655, .587], die: [20.362, .982], roar: [21.464, .64] };
var DG_THROTTLE = { swing: 110, dagger: 110, hit: 90, crit: 180, bow: 130, arrowHit: 110,
  boltCast: 150, magicHit: 140, magic: 200, fire: 300, ice: 300, thunder: 380, aoe: 380,
  heal: 450, buff: 500, hurt: 350, death: 300, gateHit: 200, loot: 350, levelup: 700, poison: 400 };
function dgSfxSettings() {
  var on = true, vol = .2, pack = "d4";
  try {
    on = localStorage.getItem("lineage-siege-sfx-on") !== "0";
    var v = parseFloat(localStorage.getItem("lineage-siege-sfx-vol"));
    if (!isNaN(v)) vol = Math.max(0, Math.min(.3, v));
    pack = localStorage.getItem("lineage-siege-audio-pack") || "d4";
  } catch (e) {}
  return { on: on, vol: vol, pack: pack };
}
function dgSfxInit() {
  var st = dgSfxSettings();
  if (DG_SFX.ctx) {
    if (DG_SFX.ctx.state === "suspended") { try { DG_SFX.ctx.resume(); } catch (e) {} }
    if (DG_SFX.master) DG_SFX.master.gain.value = st.on ? st.vol * 1.5 : 0;
    return true;
  }
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    DG_SFX.ctx = new AC();
    DG_SFX.master = DG_SFX.ctx.createGain();
    DG_SFX.master.gain.value = st.on ? st.vol * 1.5 : 0; /* 聽得到、仍小於地牢音樂.42 */
    var comp = DG_SFX.ctx.createDynamicsCompressor();
    comp.threshold.value = -24; comp.ratio.value = 10;
    DG_SFX.master.connect(comp); comp.connect(DG_SFX.ctx.destination);
    var len = DG_SFX.ctx.sampleRate, buf = DG_SFX.ctx.createBuffer(1, len, DG_SFX.ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    DG_SFX.noise = buf;
    if (!DG_SFX.rec && !DG_SFX.loading && typeof fetch === "function") {
      DG_SFX.loading = true;
      var src = { d4: "assets/sfx-d4-sprite.mp3", w: "assets/sfx-w-sprite.mp3", classic: "assets/sfx-sprite.mp3" }[st.pack] || "assets/sfx-d4-sprite.mp3";
      fetch(src).then(function (r) { return r.arrayBuffer(); })
        .then(function (ab) { return DG_SFX.ctx.decodeAudioData(ab); })
        .then(function (b) { DG_SFX.rec = b; })
        .catch(function () { DG_SFX.loading = false; });
    }
    return true;
  } catch (e) { return false; }
}
function dgSfx(kind, x, y, boost) {
  var st = dgSfxSettings();
  if (!st.on || st.vol <= 0 || document.hidden) return;
  if (!DG_SFX.ctx && !dgSfxInit()) return;
  var ctx = DG_SFX.ctx;
  if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) {} }
  if (DG_SFX.master) DG_SFX.master.gain.value = st.vol * 1.5;
  var now = performance.now(), prio = (boost || 1) >= 1.05;
  if (!prio && now - (DG_SFX.last[kind] || 0) < (DG_THROTTLE[kind] || 140)) return;
  while (DG_SFX.voices.length && DG_SFX.voices[0] <= now) DG_SFX.voices.shift();
  if (!prio && DG_SFX.voices.length >= 6) return;
  DG_SFX.last[kind] = now; DG_SFX.voices.push(now + 480);
  var p = S && S.player, dx = p ? x - p.x : 0, dy = p ? y - p.y : -120;
  var distPx = Math.sqrt(dx * dx + dy * dy);
  var g = Math.max(.22, 1 - distPx / 900) * (boost || 1);
  if (g > 1) g = 1;
  var t0 = ctx.currentTime;
  var bus = ctx.createGain(); bus.gain.value = 1;
  var out = bus;
  try {
    if (ctx.createStereoPanner) {
      var sp = ctx.createStereoPanner();
      sp.pan.value = Math.max(-.85, Math.min(.85, dx / 520)); /* 敵人在左邊左耳響、右邊右耳響 */
      bus.connect(sp); out = sp;
    }
  } catch (e) {}
  out.connect(DG_SFX.master);
  function rec(name, vol, delay, rate) {
    if (!DG_SFX.rec) return false;
    var m = DG_SPRITE[name]; if (!m) return false;
    var src = ctx.createBufferSource(); src.buffer = DG_SFX.rec;
    src.playbackRate.value = rate || 1;
    var gn = ctx.createGain(); gn.gain.value = vol * g;
    src.connect(gn); gn.connect(bus);
    src.start(t0 + (delay || 0), Math.max(0, m[0] - .03), m[1] + .06);
    return true;
  }
  function noise(dur, type, f0, f1, vol, delay, q) {
    if (!DG_SFX.noise) return;
    var src = ctx.createBufferSource(); src.buffer = DG_SFX.noise; src.loop = true;
    var fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q || .8;
    var gn = ctx.createGain(), st2 = t0 + (delay || 0);
    fl.frequency.setValueAtTime(f0, st2);
    fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), st2 + dur);
    gn.gain.setValueAtTime(Math.max(.0001, vol * g * .3), st2);
    gn.gain.exponentialRampToValueAtTime(Math.max(.0001, vol * g), st2 + Math.min(.03, dur * .3));
    gn.gain.exponentialRampToValueAtTime(.0001, st2 + dur);
    src.connect(fl); fl.connect(gn); gn.connect(bus);
    src.start(st2); src.stop(st2 + dur + .02);
  }
  var pickN = (DG_SFX._n = (DG_SFX._n || 0) + 1);
  switch (kind) {
    case "swing": if (!rec(["swing1", "swing2", "swing3"][pickN % 3], .9)) noise(.16, "bandpass", 480, 2400, .55, 0, 1.1); break;
    case "dagger": if (!rec("dagger", .8)) noise(.1, "bandpass", 1100, 3200, .45, 0, 1.3); break;
    case "hit": if (rec(pickN % 2 ? "clash1" : "clash2", .85)) rec("chop", .45); else noise(.12, "lowpass", 1200, 280, .55); break;
    case "crit": if (!rec("clash3", .95, 0, 1.12)) noise(.18, "bandpass", 700, 2800, .6, 0, 1.1); rec("ring", .4, .02, 1.2); break;
    case "bow": if (!rec("arrow", .9)) noise(.18, "bandpass", 900, 3200, .55, 0, 1.2); break;
    case "arrowHit": if (!rec("wood", .8, 0, 1.3)) noise(.1, "lowpass", 1100, 300, .5); break;
    case "boltCast": if (!rec("spell", .8)) noise(.24, "bandpass", 700, 2900, .45, 0, 2); break;
    case "magic": if (!rec("spell", .85)) noise(.3, "bandpass", 600, 2400, .5, 0, 1.8); rec("magic1", .35, .04, 1.15); break;
    case "magicHit": if (!rec(pickN % 2 ? "magic1" : "magic2", .7, 0, 1.25)) noise(.24, "lowpass", 1500, 300, .6); break;
    case "fire": if (!rec(pickN % 2 ? "fire1" : "fire2", .95)) { noise(.55, "lowpass", 1800, 210, .8); noise(.45, "bandpass", 420, 180, .4, .06, 1.4); } break;
    case "ice": if (!rec("ice", .9)) noise(.42, "highpass", 2400, 5200, .4, 0, .7); break;
    case "thunder": if (!rec("thunder", 1)) noise(.28, "bandpass", 1800, 4200, .6, 0, 1.6); noise(.65, "lowpass", 420, 70, .5, .04); break;
    case "aoe": if (!rec("fire2", .6, 0, .82)) noise(.5, "lowpass", 1250, 125, .7); noise(.4, "lowpass", 500, 90, .5, .02); break;
    case "heal": if (!rec("heal", .8)) noise(.45, "bandpass", 900, 2100, .35, 0, 2.2); break;
    case "buff": if (!rec("ring", .65)) noise(.35, "bandpass", 1200, 2600, .35, 0, 2.4); rec("gem", .45, .05); break;
    case "hurt": if (!rec("hurt", .85)) noise(.2, "lowpass", 800, 220, .55); break;
    case "death": if (!rec("die", .6, 0, .95)) noise(.45, "lowpass", 700, 140, .55); rec("roar", .3, .03, .92); break;
    case "gateHit": if (!rec("gate", .9, 0, .85)) noise(.22, "lowpass", 900, 180, .65); break;
    case "poison": if (!rec("spell", .55, 0, .55)) noise(.26, "lowpass", 700, 240, .4, 0, 1.2); break;
    case "loot": if (!rec("coin", .85)) noise(.16, "bandpass", 2000, 3400, .4, 0, 2.4); rec("gem", .55, .07); break;
    case "levelup": if (!rec("ring", .75)) noise(.4, "bandpass", 1200, 3000, .4, 0, 2.2); rec("gem", .5, .12); break;
    default: if (!rec("spell", .7)) noise(.22, "bandpass", 700, 2200, .42, 0, 1.8); break;
  }
}

/* ---------- 戰鬥 ---------- */
function nearestFoe(from, maxD, ignoreWall) {
  var best = null, bd = maxD || 1e9;
  for (var i = 0; i < S.foes.length; i++) {
    if (!ignoreWall && dgBlocked(from.x, from.y, S.foes[i].x, S.foes[i].y)) continue; /* 🧱 石柱後的不鎖定，不能隔牆打人 */
    var d = dist(from, S.foes[i]);
    if (d < bd) { bd = d; best = S.foes[i]; }
  }
  return best;
}
function knockFoe(f, angle, power) { /* 被打飛：真的飛出去（有高度與影子），撞牆彈回房內，落地後自動跑回來 */
  if (!f || f.dead) return;
  var mul = f.boss ? 0.32 : (f.rival ? 1 : 0.82); /* BOSS比較重、五名敵人飛得最明顯 */
  var v = power * mul;
  f.kx = (f.kx || 0) * 0.35 + Math.cos(angle) * v;
  f.ky = (f.ky || 0) * 0.35 + Math.sin(angle) * v;
  f.airV = Math.max(f.airV || 0, 250 + v * 0.34);
  if (!f.flying && f.rival) text(f.x, f.y - f.r - 18, "💨 被打飛！", "#fda4af", true);
  f.flying = true;
  f.returnT = 0;
}
function hurtFoe(f, dmg, color, crit, src, sfxKind) {
  if (src && dgBlocked(src.x, src.y, f.x, f.y)) return; /* 🧱 不能隔牆打人：石柱擋住就不扣血（中毒已上身不傳 src，照樣掉血） */
  dgSfx(sfxKind || (crit ? "crit" : "hit"), f.x, f.y, src === S.player ? 1.1 : .9); /* 🔊 命中音效 */
  f.hp -= dmg; f.flash = 0.12;
  text(f.x, f.y - f.r, (crit ? "暴擊 " : "") + Math.round(dmg), crit ? "#ffd75e" : (color || "#fff"), crit);
  burst(f.x, f.y, color || "#fda4af", crit ? 14 : 6, 190);
  if (f.hp <= 0 && !f.dead) killFoe(f);
}
function killFoe(f) {
  f.dead = true;
  S.kills++;
  dgSfx(f.boss ? "aoe" : "death", f.x, f.y, f.boss ? 1.2 : .95); /* 🔊 擊殺/BOSS倒下音效 */
  burst(f.x, f.y, f.color, f.boss ? 90 : 22, f.boss ? 380 : 240);
  ring(f.x, f.y, f.boss ? 300 : 90, f.color);
  if (f.boss) {
    S.shake = 18;
    dropEquip(f.x - 46, f.y, true);   /* BOSS 必掉兩件裝備（武器／裝備／副手／飾品輪替） */
    dropEquip(f.x + 46, f.y, true);
    dropItem(f.x, f.y + 54);          /* BOSS 必掉一種物品傳送主世界 */
    toast("🏆 BOSS倒下！", f.kind + " 被擊敗，武器裝備與物品掉落 — 撿起就傳送到主世界");
    S.boss = null;
  } else {
    if (f.rival) text(f.x, f.y - 54, "⚔️ 擊敗敵人 " + f.name.replace("⚔️敵·", "") + "！", "#fda4af", true);
    /* 🎲 地牢隨機掉落：寶藏層掉更勤，掉什麼部位/物品隨機抽 */
    var mod = floorMod();
    if (S.kills % (mod.equipEvery || 9) === 0) dropEquip(f.x, f.y, false);
    if (S.kills % (mod.itemEvery || 13) === 0) dropItem(f.x + 30, f.y + 24);
  }
  /* 經驗寶石＋金幣＋偶爾藥水 */
  var gems = f.boss ? 10 : (f.xp >= 5 ? 3 : 1);
  for (var i = 0; i < gems; i++) {
    S.loots.push({ x: f.x + rand(-34, 34), y: f.y + rand(-34, 34), kind: "xp",
      val: Math.ceil(f.xp * (1 + S.floor / 12) * floorMod().xp / gems), icon: "⭐", color: "#38bdf8", t: rand(0, 6) });
  }
  if (Math.random() < 0.55 || f.boss || f.rival) { /* 五名敵人必掉金幣（符元累積照算） */
    var goldVal = Math.round((6 + S.floor * 2) * rand(0.7, 1.6) * floorMod().gold) * (f.boss ? 8 : (f.rival ? 3 : (f.elite ? 3 : 1)));
    S.loots.push({ x: f.x + rand(-30, 30), y: f.y + rand(-30, 30), kind: "gold",
      val: goldVal, icon: "🪙", color: "#ffd75e", t: rand(0, 6) });
    var runeN = runeProgress(goldVal); /* 💎 地牢也能打到符元：與主地圖共用固定累積 */
    if (runeN > 0) {
      S.loots.push({ x: f.x + rand(-36, 36), y: f.y + rand(-36, 36), kind: "rune",
        val: runeN, icon: "💎", color: "#67e8f9", t: rand(0, 6) });
      ring(f.x, f.y, 130, "#67e8f9");
    }
  }
  if (S.kills % 18 === 0) {
    S.loots.push({ x: f.x, y: f.y, kind: "heal", val: 0.25, icon: "🧪", color: "#4ade80", t: 0 });
  }
}
function dropQuality(boss) { /* 品質隨關卡提升：第1-25關優秀、26-50稀有、51-75史詩、76-100傳說，BOSS再+1（第100關神話） */
  var q = 1 + Math.floor((S.floor - 1) / 25) + (boss ? 1 : 0);
  return Math.max(1, Math.min(5, q));
}
function dropEquip(x, y, boss) { /* 🎲 隨機掉落：武器/裝備/副手/飾品隨機抽部位與品項，撿起傳送到主世界 */
  var slot = pickRandom(["weapon", "armor", "offhand", "accessory"]);
  S.dropCycle = (S.dropCycle || 0) + 1;
  var base = pickRandom(EQUIP_DROPS[slot]);
  var item = { name: base.name, slot: slot, atk: base.atk, hp: base.hp, spd: base.spd,
    quality: dropQuality(boss) };
  S.loots.push({ x: x, y: y, kind: "equip", item: item, icon: item.name.split(" ")[0],
    color: item.quality >= 5 ? "#a31621" : item.quality >= 4 ? "#ffd75e" : "#7dd3fc", t: 0 });
  ring(x, y, 150, "#ffd75e");
  text(x, y - 44, "🎁 " + SLOT_LABEL[slot] + "掉落！", "#ffd75e", true);
}
function dropItem(x, y) { /* 🎲 各種物品隨機掉落：藥水包／卷軸／技能書／變身卡／魔法娃娃／經驗寶珠 */
  var base = pickRandom(ITEM_DROPS);
  var rec = { kind: base.kind, name: base.name, val: base.kind === "xporb" ? 120 + S.floor * 30 : base.val,
    grade: Math.min(5, Math.floor(S.floor / 20)), floor: S.floor };
  S.loots.push({ x: x, y: y, kind: "item", rec: rec, icon: base.icon, color: base.color, t: 0 });
  ring(x, y, 120, base.color);
  text(x, y - 40, base.icon + " " + base.name.split(" ")[1] + "掉落！", base.color, true);
}
function gainXp(v) {
  var p = S.player;
  p.xp += v;
  while (p.xp >= p.xpNeed) {
    p.xp -= p.xpNeed;
    p.level++;
    p.xpNeed = Math.round(8 * Math.pow(1.32, p.level - 1));
    S.pendingLevels++;
  }
  if (S.pendingLevels > 0 && S.state === "play") openLevelUp();
}
var levelUpTimers = [], levelUpCtx = null;
function clearLevelUpTimers() { levelUpTimers.forEach(clearTimeout); levelUpTimers = []; }
function armLevelUpAuto() { /* ✨ 自動選擇技能開：先看清三張，再隨機高亮一張自動選下；關掉開關即取消 */ 
  var ctx = levelUpCtx;
  if (!ctx || ctx.applied || !S || S.state !== "levelup" || !S.autoSkill) return;
  clearLevelUpTimers();
  var autoNote = $("dgLevelUpAuto");
  autoNote.textContent = "✨🎲 自動選擇技能：開 — 馬上隨機選一個（也可以自己點，或按上方開關關掉自己選）";
  levelUpTimers.push(setTimeout(function () {
    if (levelUpCtx !== ctx || ctx.applied || S.state !== "levelup" || !S.autoSkill) return;
    var idx = Math.floor(Math.random() * ctx.picks.length);
    ctx.buttons.forEach(function (b, bi) { b.classList.toggle("picked", bi === idx); b.classList.toggle("dim", bi !== idx); });
    autoNote.textContent = "✨🎲 自動隨機選中：" + ctx.picks[idx].ic + " " + ctx.picks[idx].name;
    showAutoBadge("🎲 升級自動選 " + ctx.picks[idx].ic + ctx.picks[idx].name);
    levelUpTimers.push(setTimeout(function () {
      if (levelUpCtx === ctx && !ctx.applied && S.autoSkill) ctx.applyChoice(ctx.picks[idx]);
    }, 560));
  }, 1250));
}
function openLevelUp() { dgSfx("levelup", S.player.x, S.player.y, 1.1); /* 🔊 升級音效 */
  /* 🎲 跳出來的技能選擇隨機：隨機2技能＋1強化、順序也隨機；✨自動選擇技能開時自動隨機選 */
  clearLevelUpTimers();
  S.state = "levelup";
  $("dgLevelUpSub").textContent = "⭐ Lv." + S.player.level + " — 🎲 隨機三選一（2技能＋1強化）" +
    (S.pendingLevels > 1 ? "（還有 " + S.pendingLevels + " 次）" : "");
  var skillPool = shuffle(SKILLS.map(function (sk) { /* 二十八個技能+BUFF 都能被隨機抽中強化 */
    return { ic: sk.ic, skillId: sk.id,
      name: sk.name + " Lv." + (skillLv(sk.id) + 1),
      sub: (sk.kind === "buff" ? "BUFF 強化：" : "技能強化：") + sk.sub,
      apply: function () { S.skillLv[sk.id] = skillLv(sk.id) + 1; } };
  }));
  var upgradePool = shuffle(UPGRADES.slice());
  var picks, pickKey, tries = 0;
  do { /* 每跳一次重新隨機，且不跟上一次一模一樣 */
    picks = shuffle([skillPool[tries * 2 % skillPool.length], skillPool[(tries * 2 + 1) % skillPool.length],
                     upgradePool[tries % upgradePool.length]]);
    pickKey = picks.map(function (u) { return u.name; }).sort().join("|");
    tries++;
  } while (pickKey === S.lastPickKey && tries < 8);
  S.lastPickKey = pickKey;
  var box = $("dgChoices");
  box.innerHTML = "";
  var applied = false, buttons = [];
  function applyChoice(u) {
    if (applied) return;
    applied = true;
    if (levelUpCtx) levelUpCtx.applied = true;
    clearLevelUpTimers();
    u.apply(S.player);
    S.pendingLevels--;
    burst(S.player.x, S.player.y, "#ffd75e", 46, 300);
    ring(S.player.x, S.player.y, 200, "#ffd75e");
    text(S.player.x, S.player.y - 40, u.ic + " " + u.name, "#ffd75e", true);
    if (u.skillId) refreshSkillBadges();
    if (S.pendingLevels > 0) openLevelUp(); /* 連升：再跳一次隨機三選一，✨自動選擇技能開時再自動隨機選 */
    else { levelUpCtx = null; $("dgLevelUp").classList.remove("on"); S.state = "play"; }
    updateHud();
  }
  levelUpCtx = { picks: picks, buttons: buttons, applyChoice: applyChoice, applied: false };
  picks.forEach(function (u) {
    var b = el("button", null, '<span class="ic">' + u.ic + "</span><b>" + u.name + "</b><small>" + u.sub + "</small>");
    b.type = "button"; b.className = "dgChoice";
    b.addEventListener("click", function () { applyChoice(u); }); /* 自動等待中也能自己點改選 */
    box.appendChild(b);
    buttons.push(b);
  });
  setAutoSkillUI();
  if (S.autoSkill) armLevelUpAuto();
  else $("dgLevelUpAuto").textContent = "🕹️ 自動選擇技能：關 — 自己點一個強化（按上方開關可改自動選）";
  $("dgLevelUp").classList.add("on");
  updateHud();
}

function setCd(sk) { S.skills[sk.id] = sk.cd * S.player.cdr; }
function castFire() {
  var p = S.player, R = 240 * p.area, sk = skillDef("fire");
  setCd(sk);
  ring(p.x, p.y, R, "#f97316"); ring(p.x, p.y, R * 0.65, "#fbbf24");
  burst(p.x, p.y, "#fb923c", 70, 420); burst(p.x, p.y, "#fde68a", 36, 300);
  S.shake = Math.max(S.shake, 7);
  dgSfx("fire", p.x, p.y, 1.15); /* 🔊 火焰新星施放音效 */
  S.foes.slice().forEach(function (f) {
    if (dist(p, f) < R + f.r && !dgBlocked(p.x, p.y, f.x, f.y)) { /* 🧱 石柱後的吃不到火焰 */
      var a = Math.atan2(f.y - p.y, f.x - p.x);
      hurtFoe(f, effAtk() * 3.2 * skillMul("fire"), "#fb923c", false, p, "magicHit");
      knockFoe(f, a, 580); /* 火焰新星把敵人打飛，落地自動跑回來 */
    }
  });
}
function castBolt() {
  var p = S.player, from = { x: p.x, y: p.y - 30 }, hit = {};
  var any = false;
  for (var i = 0; i < 6; i++) {
    var best = null, bd = 340 * p.area, bj = -1;
    for (var j = 0; j < S.foes.length; j++) {
      var f = S.foes[j];
      if (hit[j]) continue;
      if (dgBlocked(from.x, from.y, f.x, f.y)) continue; /* 🧱 閃電鏈不穿石柱跳 */
      var d = dist(from, f);
      if (d < bd) { bd = d; best = f; bj = j; }
    }
    if (!best) break;
    hit[bj] = true; any = true;
    S.beams.push({ x1: from.x, y1: from.y, x2: best.x, y2: best.y - 10, t: 0, color: "#fde047" });
    burst(best.x, best.y, "#fde047", 16, 260);
    hurtFoe(best, effAtk() * 2.4 * skillMul("bolt"), "#fde047", false, from, "thunder");
    from = { x: best.x, y: best.y - 10 };
  }
  if (any) { setCd(skillDef("bolt")); dgSfx("boltCast", p.x, p.y, 1.15); } /* 🔊 連鎖閃電施放音效 */
  return any;
}
function castFrost() {
  var p = S.player, R = 300 * p.area;
  setCd(skillDef("frost"));
  ring(p.x, p.y, R, "#38bdf8"); ring(p.x, p.y, R * 0.7, "#bae6fd");
  burst(p.x, p.y, "#7dd3fc", 60, 340);
  S.foes.slice().forEach(function (f) {
    if (dist(p, f) < R + f.r && !dgBlocked(p.x, p.y, f.x, f.y)) { f.slow = 3; hurtFoe(f, effAtk() * 1.6 * skillMul("frost"), "#7dd3fc", false, p, "ice"); }
  });
  p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.08);
  dgSfx("ice", p.x, p.y, 1.15); /* 🔊 冰霜領域施放音效 */
  text(p.x, p.y - 44, "❄️ 冰霜領域 · 回復", "#bae6fd", true);
}
function aoeCast(id, R, mul, color, color2, slow, knock) {
  var p = S.player;
  setCd(skillDef(id));
  ring(p.x, p.y, R, color); ring(p.x, p.y, R * 0.62, color2);
  burst(p.x, p.y, color, 64, 400); burst(p.x, p.y, color2, 30, 280);
  dgSfx(id === "blizzard" ? "ice" : (id === "dragon" || id === "quake") ? "fire" :
        id === "whirl" ? "swing" : id === "shadow" ? "magic" : "aoe", p.x, p.y, 1.15); /* 🔊 範圍魔法施放音效 */
  S.foes.slice().forEach(function (f) {
    if (dist(p, f) < R + f.r && !dgBlocked(p.x, p.y, f.x, f.y)) { /* 🧱 範圍魔法不穿石柱 */
      if (slow) f.slow = Math.max(f.slow, slow);
      hurtFoe(f, effAtk() * mul * skillMul(id), color, false, p, "magicHit");
      if (knock) knockFoe(f, Math.atan2(f.y - p.y, f.x - p.x), 360 + knock * 7); /* 打飛→落地→自動跑回來 */
    }
  });
}
function castMeteor() { /* 隕石砸向怪群最密集處 */
  var p = S.player, best = null, bestN = -1;
  S.foes.forEach(function (f) {
    if (dist(p, f) > 560 || dgBlocked(p.x, p.y, f.x, f.y)) return; /* 🧱 隕石不隔石柱鎖定 */
    var n = 0;
    S.foes.forEach(function (g) { if (dist(f, g) < 190) n++; });
    if (n > bestN) { bestN = n; best = f; }
  });
  if (!best) return false;
  setCd(skillDef("meteor"));
  var R = 195 * p.area;
  S.beams.push({ x1: best.x - 130, y1: best.y - 380, x2: best.x, y2: best.y, t: 0, color: "#fb923c" });
  ring(best.x, best.y, R, "#f97316"); ring(best.x, best.y, R * 0.6, "#fde68a");
  burst(best.x, best.y, "#fb923c", 80, 460); burst(best.x, best.y, "#78716c", 30, 260);
  S.shake = Math.max(S.shake, 11);
  text(best.x, best.y - 60, "☄️ 烈焰隕石！", "#fdba74", true);
  dgSfx("aoe", best.x, best.y, 1.15); /* 🔊 隕石落地音效 */
  S.foes.slice().forEach(function (f) {
    if (dist(best, f) < R + f.r && !dgBlocked(best.x, best.y, f.x, f.y)) { /* 🧱 爆心在柱外，柱後的吃不到 */
      hurtFoe(f, effAtk() * 4.2 * skillMul("meteor"), "#fb923c", false, best, "fire");
      knockFoe(f, Math.atan2(f.y - best.y, f.x - best.x), 640); /* 隕石把敵人炸飛 */
    }
  });
  return true;
}
function castThunder() {
  var p = S.player;
  var targets = S.foes.filter(function (f) { return dist(p, f) < 480 * p.area && !dgBlocked(p.x, p.y, f.x, f.y); }) /* 🧱 天雷不隔石柱劈 */
    .sort(function (a, b) { return dist(p, a) - dist(p, b); }).slice(0, 8);
  if (!targets.length) return false;
  setCd(skillDef("thunder"));
  dgSfx("thunder", p.x, p.y, 1.15); /* 🔊 雷霆萬鈞施放音效 */
  targets.forEach(function (f) {
    S.beams.push({ x1: f.x + rand(-36, 36), y1: f.y - 340, x2: f.x, y2: f.y - 8, t: 0, color: "#fde047" });
    burst(f.x, f.y, "#fde047", 20, 300);
    f.slow = Math.max(f.slow, 0.9);
    hurtFoe(f, effAtk() * 2.1 * skillMul("thunder"), "#fde047", false, p, "thunder");
  });
  text(p.x, p.y - 52, "🌩️ 雷霆萬鈞！", "#fef08a", true);
  return true;
}
function castHoly() {
  var p = S.player, R = 300 * p.area;
  setCd(skillDef("holy"));
  ring(p.x, p.y, R, "#fbbf24"); ring(p.x, p.y, R * 0.55, "#fffbeb");
  burst(p.x, p.y, "#fde68a", 66, 360);
  S.foes.slice().forEach(function (f) {
    if (dist(p, f) < R + f.r && !dgBlocked(p.x, p.y, f.x, f.y)) hurtFoe(f, effAtk() * 2.2 * skillMul("holy"), "#fde68a", false, p, "magicHit");
  });
  p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.12);
  dgSfx("heal", p.x, p.y, 1.15); /* 🔊 聖光審判音效 */
  S.mates.forEach(function (m) { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.22); });
  text(p.x, p.y - 52, "✨ 聖光審判 · 全隊回復", "#fef3c7", true);
}
function castPoison() {
  var p = S.player, R = 330 * p.area, any = false;
  S.foes.slice().forEach(function (f) {
    if (dist(p, f) < R + f.r && !dgBlocked(p.x, p.y, f.x, f.y)) { /* 🧱 毒霧不穿石柱 */
      any = true;
      f.poisonT = 5; f.poisonTick = 0.4;
      f.poisonDps = effAtk() * 0.6 * skillMul("poison");
      burst(f.x, f.y, "#a3e635", 10, 180);
    }
  });
  if (!any) return false;
  setCd(skillDef("poison"));
  dgSfx("poison", p.x, p.y, 1.15); /* 🔊 毒霧沼澤施放音效 */
  ring(p.x, p.y, R, "#65a30d"); ring(p.x, p.y, R * 0.6, "#a3e635");
  burst(p.x, p.y, "#84cc16", 56, 330);
  text(p.x, p.y - 52, "☠️ 毒霧沼澤！", "#bef264", true);
  return true;
}
function castBarrage() {
  var p = S.player;
  var targets = S.foes.filter(function (f) { return dist(p, f) < 460 && !dgBlocked(p.x, p.y, f.x, f.y); }) /* 🧱 魔彈不隔石柱鎖定 */
    .sort(function (a, b) { return dist(p, a) - dist(p, b); });
  if (!targets.length) return false;
  setCd(skillDef("barrage"));
  dgSfx("magic", p.x, p.y, 1.15); /* 🔊 追蹤魔彈施放音效 */
  var cols = ["#a31621", "#38bdf8", "#fbbf24", "#4ade80", "#fb7185"];
  for (var i = 0; i < 10; i++) {
    var t = targets[i % targets.length];
    S.shots.push({ x: p.x + rand(-26, 26), y: p.y - 30 - rand(0, 26), target: t, spd: 620,
      dmg: effAtk() * 1.15 * skillMul("barrage"), color: cols[i % cols.length], r: 8,
      friendly: true, crit: Math.random() < effCrit() });
  }
  text(p.x, p.y - 52, "🎆 追蹤魔彈！", "#c9a44a", true);
  return true;
}
function castStarfall() {
  var p = S.player;
  var targets = S.foes.filter(function (f) { return dist(p, f) < 540 * p.area && !dgBlocked(p.x, p.y, f.x, f.y); }) /* 🧱 流星雨不隔石柱砸 */
    .sort(function (a, b) { return dist(p, a) - dist(p, b); }).slice(0, 10);
  if (!targets.length) return false;
  setCd(skillDef("starfall"));
  dgSfx("magic", p.x, p.y, 1.15); /* 🔊 流星雨施放音效 */
  targets.forEach(function (f) {
    S.beams.push({ x1: f.x - 120, y1: f.y - 320, x2: f.x, y2: f.y - 8, t: 0, color: "#cbb98d" });
    burst(f.x, f.y, "#a8843c", 22, 320); burst(f.x, f.y, "#fde68a", 10, 220);
    hurtFoe(f, effAtk() * 1.9 * skillMul("starfall"), "#cbb98d", false, p, "magicHit");
  });
  text(p.x, p.y - 52, "🌠 流星雨！", "#ddd6fe", true);
  return true;
}
function castVampire() {
  var p = S.player;
  var targets = S.foes.filter(function (f) { return dist(p, f) < 440 * p.area && !dgBlocked(p.x, p.y, f.x, f.y); }) /* 🧱 蝠群不穿石柱咬 */
    .sort(function (a, b) { return dist(p, a) - dist(p, b); }).slice(0, 6);
  if (!targets.length) return false;
  setCd(skillDef("vampire"));
  dgSfx("magic", p.x, p.y, 1.15); /* 🔊 吸血蝠群施放音效 */
  targets.forEach(function (f) {
    S.beams.push({ x1: p.x, y1: p.y - 26, x2: f.x, y2: f.y - 10, t: 0, color: "#a31621" });
    burst(f.x, f.y, "#a31621", 18, 280);
    hurtFoe(f, effAtk() * 2.0 * skillMul("vampire"), "#c9a44a", false, p, "magicHit");
  });
  p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.03 * targets.length);
  text(p.x, p.y - 52, "🦇 吸血蝠群 · 吸血回復", "#f3ead2", true);
  return true;
}
function castBuff(sk) { /* 12 個 BUFF：全隊共享，生效秒數顯示在技能格上方 */
  var p = S.player;
  setCd(sk);
  dgSfx(sk.id === "regenb" ? "heal" : "buff", p.x, p.y, 1.15); /* 🔊 BUFF 施放音效 */
  S.buffs[sk.id] = sk.dur * (1 + 0.08 * (skillLv(sk.id) - 1));
  ring(p.x, p.y, 170, sk.c2);
  burst(p.x, p.y, sk.c2, 42, 300);
  S.mates.forEach(function (m) { burst(m.x, m.y, sk.c2, 14, 190); });
  text(p.x, p.y - 56, sk.ic + " " + sk.name + " BUFF！", "#c9a44a", true);
  if (sk.id === "king") S.foes.slice().forEach(function (f) {
    if (dgBlocked(p.x, p.y, f.x, f.y)) return; /* 🧱 王者威壓不穿石柱 */
    f.slow = Math.max(f.slow, 2.2);
    hurtFoe(f, effAtk() * 1.2 * skillMul("king"), "#fbbf24", false, p, "magicHit");
  });
  updateHud();
}
function castSkill(id, manual) { /* 二十八個技能+BUFF 統一施放口：手動點格／自動隨機施放共用 */
  if (!S || S.state !== "play") return false;
  var sk = skillDef(id);
  if (!sk || S.skills[id] > 0) return false;
  if (sk.kind === "buff") {
    if (!manual && !S.foes.length) return false;
    if (buffOn(id)) return false;
    castBuff(sk);
    return true;
  }
  var near = nearestFoe(S.player, sk.range * S.player.area + 40);
  if (!near) {
    if (manual) text(S.player.x, S.player.y - 44, "附近沒有敵人", "#e8dcc3", false);
    return false;
  }
  var ok = true, p = S.player;
  if (id === "fire") castFire();
  else if (id === "bolt") ok = castBolt();
  else if (id === "frost") castFrost();
  else if (id === "meteor") ok = castMeteor();
  else if (id === "blizzard") aoeCast(id, 330 * p.area, 1.9, "#7dd3fc", "#e0f2fe", 3.5, 0);
  else if (id === "thunder") ok = castThunder();
  else if (id === "shadow") aoeCast(id, 270 * p.area, 2.7, "#8a6d2f", "#e8dcc3", 0, 74);
  else if (id === "holy") castHoly();
  else if (id === "poison") ok = castPoison();
  else if (id === "whirl") { aoeCast(id, 205 * p.area, 3.4, "#22d3ee", "#ecfeff", 0, 30);
    S.shake = Math.max(S.shake, 6); }
  else if (id === "barrage") ok = castBarrage();
  else if (id === "quake") { aoeCast(id, 350 * p.area, 2.1, "#d97706", "#fde68a", 2.5, 42);
    S.shake = Math.max(S.shake, 12); }
  else if (id === "dragon") { aoeCast(id, 300 * p.area, 2.6, "#dc2626", "#fdba74", 0, 60);
    text(p.x, p.y - 52, "🐉 龍焰吐息！", "#fecaca", true); S.shake = Math.max(S.shake, 8); }
  else if (id === "tsunami") { aoeCast(id, 340 * p.area, 2.0, "#0284c7", "#bae6fd", 2, 90);
    text(p.x, p.y - 52, "🌊 海嘯衝擊！", "#bae6fd", true); }
  else if (id === "starfall") ok = castStarfall();
  else if (id === "vampire") ok = castVampire();
  return ok;
}
function autoCast(dt) { /* 🤖🎲 自動隨機選技能：原速節奏一招一招隨機放（不加速連放），從冷卻好的裡隨機抽 */
  S.autoCastT -= dt;
  if (S.autoCastT > 0 || !S.foes.length) return;
  var ready = shuffle(SKILLS.filter(function (sk) {
    return !(S.skills[sk.id] > 0) && !(sk.kind === "buff" && buffOn(sk.id));
  }));
  for (var i = 0; i < ready.length; i++) {
    if (castSkill(ready[i].id, false)) {
      S.autoCastT = AUTO_CAST_INTERVAL;
      showAutoBadge("🎲 " + ready[i].ic + " " + ready[i].name); /* 自動功能圖示表現：徽章顯示自動放了哪招 */
      return;
    }
  }
  S.autoCastT = 0.3;
}

/* ---------- 更新 ---------- */
function collide(e) {
  e.x = clamp(e.x, 70 + e.r, W - 70 - e.r);
  e.y = clamp(e.y, 80 + e.r, H - 70 - e.r);
  for (var i = 0; i < S.pillars.length; i++) {
    var pl = S.pillars[i], dx = e.x - pl.x, dy = e.y - pl.y;
    var d = Math.sqrt(dx * dx + dy * dy), min = pl.r + e.r * 0.8;
    if (d > 0.01 && d < min) { e.x = pl.x + dx / d * min; e.y = pl.y + dy / d * min; }
  }
}
/* 🧍 不能穿人（地牢）：玩家、隊友、五名敵人、怪物、BOSS 都有身體（半徑用各自 r 的 0.82 倍，
   近戰貼身距離 r+對方r+4 仍打得到）；重疊就沿連心線推開到剛好貼著（BOSS/精英較重推不太動），
   被打飛在空中（air>30）從人頭上飛過不擋，落地立刻結算不疊在一起。 */
function dgBodyInvMass(e) { return e.boss ? 0.18 : e.elite ? 0.45 : e.rival ? 0.8 : 1; }
function dgResolveBodies() {
  var list = [S.player].concat(S.mates, S.foes.filter(function (f) { return !f.dead && !((f.air || 0) > 30); }));
  for (var pass = 0; pass < 2; pass++) {
    for (var i = 0; i < list.length; i++) {
      for (var j = i + 1; j < list.length; j++) {
        var a = list[i], b = list[j];
        var dx = b.x - a.x, dy = b.y - a.y;
        var min = (a.r + b.r) * 0.82;
        if (dx > min || dx < -min || dy > min || dy < -min) continue;
        var d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        var ia = dgBodyInvMass(a), ib = dgBodyInvMass(b), tot = ia + ib;
        var d = Math.sqrt(d2), nx, ny;
        if (d < 0.01) { var ang = (i * 31 + j) * 2.399963; nx = Math.cos(ang); ny = Math.sin(ang); d = 0; }
        else { nx = dx / d; ny = dy / d; }
        var overlap = min - d;
        a.x -= nx * overlap * ia / tot; a.y -= ny * overlap * ia / tot;
        b.x += nx * overlap * ib / tot; b.y += ny * overlap * ib / tot;
        /* 擊飛速度撞到人也停在人身前（空中飛過除外，上面已排除） */
        var rkx = (b.kx || 0) - (a.kx || 0), rky = (b.ky || 0) - (a.ky || 0);
        var relk = rkx * nx + rky * ny;
        if (relk < 0) {
          a.kx = (a.kx || 0) + nx * relk * ia / tot; a.ky = (a.ky || 0) + ny * relk * ia / tot;
          b.kx = (b.kx || 0) - nx * relk * ib / tot; b.ky = (b.ky || 0) - ny * relk * ib / tot;
        }
      }
    }
    list.forEach(collide); /* 被人推開也不能推穿牆/石柱 */
  }
}
function update(dt) {
  S.time += dt;
  var p = S.player;
  dgTalkTick(dt); /* 🗣️ 玩家/隊友/敵人隨機講話 */
  /* 生成怪物 */
  if (S.toSpawn > 0) {
    S.spawnT -= dt;
    var aliveCap = 16 + Math.min(14, S.floor);
    if (S.spawnT <= 0 && S.foes.length < aliveCap) {
      var batch = Math.min(S.toSpawn, 3 + Math.floor(S.floor / 3));
      for (var i = 0; i < batch; i++) spawnFoe();
      S.toSpawn -= batch;
      S.spawnT = 1.5;
    }
  }
  /* 玩家移動：搖桿／鍵盤優先，否則自動刷怪走位 */
  var mx = 0, my = 0;
  if (joy.on && (Math.abs(joy.dx) > 0.12 || Math.abs(joy.dy) > 0.12)) { mx = joy.dx; my = joy.dy; }
  else {
    if (keys.a || keys.arrowleft) mx -= 1;
    if (keys.d || keys.arrowright) mx += 1;
    if (keys.w || keys.arrowup) my -= 1;
    if (keys.s || keys.arrowdown) my += 1;
  }
  if ((mx || my)) {
    var ml = Math.sqrt(mx * mx + my * my);
    p.x += mx / ml * effSpd() * dt; p.y += my / ml * effSpd() * dt;
    p.face = Math.atan2(my, mx);
  } else if (S.auto && S.state === "play") {
    /* 🤖 自動不亂跑：鎖定一隻打到底（死了才換下一隻），不因別隻稍近就改追別的；
       走位找怪不擋柱：柱後的也走過去繞柱打，不站著發呆 */
    if (!S.autoTarget || S.autoTarget.dead || S.foes.indexOf(S.autoTarget) < 0)
      S.autoTarget = nearestFoe(p, 1e9, true);
    var target = S.portal || S.autoTarget;
    var loot = null, ld = 260;
    if (!S.portal && (!target || dist(p, target) > 420)) { /* 有怪在身邊先打完，只撿260內的掉落，不跑遍房間撿東西 */
      for (var li = 0; li < S.loots.length; li++) {
        var dd = dist(p, S.loots[li]);
        if (dd < ld) { ld = dd; loot = S.loots[li]; }
      }
    }
    var goal = loot || target;
    if (goal) {
      var want = (goal === S.portal) ? 10 : (loot ? 6 : 215);
      var gd = dist(p, goal);
      if (gd > want + 10) { /* 直線走到射程就站定，10px容差不微調抖動 */
        p.x += (goal.x - p.x) / gd * effSpd() * dt;
        p.y += (goal.y - p.y) / gd * effSpd() * dt;
        p.face = Math.atan2(goal.y - p.y, goal.x - p.x);
      } else if (target && target !== S.portal) {
        p.face = Math.atan2(target.y - p.y, target.x - p.x);
        /* 🤖 站定開打：敵人貼身也不後退放風箏跑來跑去（🧍身體碰撞擋著，敵人穿不過來） */
      }
    }
  }
  if (S.autoSkill && S.state === "play") autoCast(dt); /* ✨ 自動選擇技能開：二十八個技能+BUFF 隨機施放（與自動刷怪分開） */
  collide(p);
  var regenRate = p.regen + (buffOn("regenb") ? 0.03 * buffPow("regenb") : 0);
  if (regenRate) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * regenRate * dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  SKILLS.forEach(function (sk) {
    S.skills[sk.id] = Math.max(0, (S.skills[sk.id] || 0) - dt * (buffOn("manaflow") ? 1 + 0.8 * buffPow("manaflow") : 1)); /* 魔力湧泉：冷卻回復加速 */
    if (S.buffs[sk.id]) S.buffs[sk.id] = Math.max(0, S.buffs[sk.id] - dt);
  });

  /* 玩家普攻：🤖 自動攻擊不加速——自動模式間隔固定原速0.42秒，不吃攻速強化／疾風BUFF；手動才吃加成 */
  p.cd -= dt;
  if (p.cd <= 0 && S.state === "play") {
    var sorted = S.foes.slice().sort(function (a, b) { return dist(p, a) - dist(p, b); });
    var fired = 0;
    for (var si = 0; si < sorted.length && fired < p.shots; si++) {
      var sf = sorted[si];
      if (dist(p, sf) > 360) break;
      if (dgBlocked(p.x, p.y, sf.x, sf.y)) continue; /* 🧱 普攻不隔石柱打人，改打看得到的 */
      S.shots.push({ x: p.x, y: p.y - 18, target: sf, spd: 640, dmg: effAtk(), color: "#fbbf24", r: 7, friendly: true, crit: Math.random() < effCrit() });
      fired++;
    }
    if (fired) { dgSfx("boltCast", p.x, p.y, 1.15); /* 🔊 玩家普攻出手音效（優先發聲） */
      p.cd = S.auto ? BASE_ATK_RATE : p.rate / (buffOn("haste") ? 1 + 0.35 * buffPow("haste") : 1); /* 🤖 自動攻擊不加速：固定原速間隔；手動才吃疾風BUFF/攻速強化 */ p.face = Math.atan2(sorted[0].y - p.y, sorted[0].x - p.x); }
    else p.cd = 0.08;
  }
  /* 隊友：🤖 固定隊形站位（不再繞著玩家轉圈）＋鎖定一隻打到底＋自動攻擊；
     近戰隊友直線走到射程站定打，遠程隊友站隊形點射擊，玩家不動隊友就不動 */
  var MATE_FORM = [[-128, 30], [-46, 88], [46, 88], [128, 30]];
  S.mates.forEach(function (m, idx) {
    var hx = p.x + MATE_FORM[idx][0], hy = p.y + MATE_FORM[idx][1];
    if (!m.foe || m.foe.dead || S.foes.indexOf(m.foe) < 0 || dist(m, m.foe) > m.range + 260)
      m.foe = nearestFoe(m, m.range + 160);
    var foe = m.foe;
    var gx = hx, gy = hy;
    if (foe && m.range < 150) { gx = foe.x; gy = foe.y; } /* 近戰隊友到敵人身邊站定打，不在隊形點與敵人之間來回跑 */
    var gd2 = Math.sqrt((gx - m.x) * (gx - m.x) + (gy - m.y) * (gy - m.y));
    var stopD = (foe && m.range < 150 && gx === foe.x) ? m.range * 0.85 : 16;
    if (gd2 > stopD) { m.x += (gx - m.x) / gd2 * m.spd * dt; m.y += (gy - m.y) / gd2 * m.spd * dt; m.face = Math.atan2(gy - m.y, gx - m.x); }
    collide(m);
    m.cd -= dt;
    if (foe && dist(m, foe) <= m.range + foe.r && m.cd <= 0) {
      m.cd = m.rate; m.face = Math.atan2(foe.y - m.y, foe.x - m.x);
      if (m.range < 150) { dgSfx("swing", m.x, m.y, .95); /* 🔊 隊友近戰揮砍音效 */
        hurtFoe(foe, p.atk * m.dmg * teamMul(), m.color, false, m); }
      else { dgSfx(m.range > 320 ? "bow" : "boltCast", m.x, m.y, .95); /* 🔊 隊友弓箭/魔法音效 */
        S.shots.push({ x: m.x, y: m.y - 16, target: foe, spd: 560, dmg: p.atk * m.dmg * teamMul(), color: m.color, r: 6, friendly: true, crit: false }); }
    }
    m.hp = Math.min(m.maxHp, m.hp + m.maxHp * (0.012 + (buffOn("regenb") ? 0.03 * buffPow("regenb") : 0)) * dt);
  });
  /* 怪物 */
  S.foes.forEach(function (f) {
    f.flash = Math.max(0, f.flash - dt);
    f.slow = Math.max(0, f.slow - dt);
    if (f.poisonT > 0) { /* 毒霧沼澤：持續中毒掉血 */
      f.poisonT -= dt;
      f.poisonTick = (f.poisonTick || 0) - dt;
      if (f.poisonTick <= 0 && !f.dead) { f.poisonTick = 1; hurtFoe(f, f.poisonDps || 1, "#a3e635", false, null, "poison"); }
      if (f.dead) return;
    }
    f.wob += dt * 6;
    /* 被打飛：空中滑行＋撞牆彈回房內（不會飛出地牢、不會卡牆），落地立刻自動跑回來 */
    if (f.flying || Math.abs(f.kx || 0) > 24 || Math.abs(f.ky || 0) > 24 || (f.air || 0) > 0) {
      f.x += (f.kx || 0) * dt; f.y += (f.ky || 0) * dt;
      var decay = Math.exp(-3.1 * dt);
      f.kx = (f.kx || 0) * decay; f.ky = (f.ky || 0) * decay;
      f.air = Math.max(0, (f.air || 0) + (f.airV || 0) * dt);
      f.airV = (f.airV || 0) - 980 * dt;
      var minX = 70 + f.r, maxX = W - 70 - f.r, minY = 80 + f.r, maxY = H - 70 - f.r;
      if (f.x < minX) { f.x = minX; f.kx = Math.abs(f.kx) * 0.45; }
      if (f.x > maxX) { f.x = maxX; f.kx = -Math.abs(f.kx) * 0.45; }
      if (f.y < minY) { f.y = minY; f.ky = Math.abs(f.ky) * 0.45; }
      if (f.y > maxY) { f.y = maxY; f.ky = -Math.abs(f.ky) * 0.45; }
      if (Math.abs(f.kx) > 40 || Math.abs(f.ky) > 40) f.face = Math.atan2(f.ky, f.kx);
      if (f.air <= 0 && f.airV <= 0) {
        f.air = 0; f.airV = 0;
        if (f.flying) {
          f.flying = false;
          f.returnT = 2.6; /* 落地：自動加速跑回玩家身邊繼續打 */
          burst(f.x, f.y + f.r * 0.7, "#d6d3d1", 12, 150);
          if (f.rival && !f.dead) text(f.x, f.y - f.r - 18, "🏃 自動跑回來！", "#fda4af", true);
        }
      }
      if (f.flying || f.air > 2) { f.cd = Math.max(f.cd, 0.25); return; } /* 空中不能攻擊 */
    }
    /* 🤖 敵人鎖定同一人打到底：不因隊友稍近就改追別的到處亂跑（目標不存在才重新選最近的） */
    var prey = (f.prey && (f.prey === p || S.mates.indexOf(f.prey) >= 0) && dist(f, f.prey) < 520) ? f.prey : null;
    if (!prey) {
      prey = p;
      var pd0 = dist(f, p);
      S.mates.forEach(function (m) { var d = dist(f, m); if (d < pd0 * (f.rival ? 0.55 : 0.75)) { pd0 = d; prey = m; } });
      f.prey = prey;
    }
    var pd = dist(f, prey);
    f.face = Math.atan2(prey.y - f.y, prey.x - f.x);
    f.returnT = Math.max(0, (f.returnT || 0) - dt);
    var returning = f.returnT > 0;
    var spd = f.spd * (f.slow > 0 ? 0.42 : 1) * (buffOn("king") ? 0.65 : 1); /* 王者威壓全場減速 */
    if (returning) spd *= f.rival ? 1.75 : 1.4; /* 跑回來時加速，保證追得上玩家、不會被甩在牆邊 */
    var wantD = f.ranged ? (returning ? 185 : 250) : f.r + prey.r + 4;
    var wallBetween = dgBlocked(f.x, f.y, prey.x, prey.y); /* 🧱 石柱擋著：敵人繞柱追，不隔牆打人 */
    if (pd > wantD + 8 || wallBetween) { f.x += (prey.x - f.x) / pd * spd * dt; f.y += (prey.y - f.y) / pd * spd * dt; }
    else f.returnT = 0; /* 🤖 到射程站定開打：遠程敵人不再後退放風箏（🧍身體碰撞擋著不穿人） */
    collide(f);
    f.cd -= dt;
    if (f.cd <= 0 && pd <= wantD + 26 && !wallBetween) { /* 🧱 隔著石柱不攻擊，先繞過來 */
      f.cd = f.rival ? (f.ranged ? 1.45 : 0.85) : (f.ranged ? 1.7 : 0.95);
      if (f.ranged) {
        dgSfx(f.rival ? "boltCast" : "magic", f.x, f.y, prey === p ? 1.1 : .9); /* 🔊 敵人遠程/魔法音效 */
        S.shots.push({ x: f.x, y: f.y - 14, tx: prey.x, ty: prey.y, spd: f.rival ? 390 : 330, dmg: f.dmg, color: f.rival ? f.color : "#a31621", r: 8, friendly: false });
      } else if (prey === p) { dgSfx("swing", f.x, f.y, 1.1); hurtPlayer(f.dmg, f); } /* 🔊 敵人近戰音效 */
      else { dgSfx("swing", f.x, f.y, .85); prey.hp = Math.max(30, prey.hp - f.dmg); }
    }
    if (f.boss) {
      f.skillT -= dt;
      if (f.skillT <= 0) {
        f.skillT = 3.6;
        ring(f.x, f.y, 300, "#e11d48");
        burst(f.x, f.y, "#fb7185", 54, 360);
        S.shake = Math.max(S.shake, 10);
        text(f.x, f.y - 80, "💥 暗影新星！", "#fda4af", true);
        dgSfx("aoe", f.x, f.y, 1.15); /* 🔊 BOSS 暗影新星音效 */
        if (dist(f, p) < 300) hurtPlayer(f.dmg * 1.5, f); /* 🧱 躲石柱後吃不到新星 */
        for (var bi = 0; bi < 10; bi++) {
          var ba = bi / 10 * 6.283;
          S.shots.push({ x: f.x, y: f.y - 20, tx: f.x + Math.cos(ba) * 420, ty: f.y + Math.sin(ba) * 420,
            spd: 300, dmg: f.dmg * 0.8, color: "#fb7185", r: 9, friendly: false });
        }
      }
    }
  });
  S.foes = S.foes.filter(function (f) { return !f.dead; });
  if (S.boss && S.boss.dead) S.boss = null;
  dgResolveBodies(); /* 🧍 不能穿人：玩家/隊友/敵人/怪物身體碰撞結算 */
  /* 投射物 */
  S.shots.forEach(function (s) {
    var tx, ty;
    if (s.friendly) {
      if (!s.target || s.target.dead) { s.dead = true; return; }
      tx = s.target.x; ty = s.target.y - 8;
    } else { tx = s.tx; ty = s.ty; }
    var dx = tx - s.x, dy = ty - s.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 22) {
      s.dead = true;
      if (s.friendly) {
        hurtFoe(s.target, s.dmg * (s.crit ? 2 : 1), s.color, s.crit, s, s.crit ? "crit" : "magicHit"); /* 🔊 彈道命中音效 */
        if (s.crit) knockFoe(s.target, Math.atan2(s.target.y - p.y, s.target.x - p.x), 430); /* 暴擊也能把敵人打飛 */
      }
      else if (dist(s, p) < 46) hurtPlayer(s.dmg, s);
      burst(s.x, s.y, s.color, 8, 170);
    } else {
      var nx = s.x + dx / d * s.spd * dt, ny = s.y + dy / d * s.spd * dt;
      if (dgBlocked(s.x, s.y, nx, ny)) { /* 🧱 投射物撞石柱停下，不穿柱打人 */
        s.dead = true;
        dgSfx("gateHit", s.x, s.y, s.friendly ? 1.05 : 1.1); /* 撞柱聲：聽得出被擋下 */
        burst(s.x, s.y, "#d6c9a8", 10, 160);
        return;
      }
      s.x = nx; s.y = ny;
      if (S.parts.length < 420 && Math.random() < 0.65)
        S.parts.push({ x: s.x, y: s.y, vx: rand(-24, 24), vy: rand(-24, 24), life: 0.3, t: 0, r: 3, color: s.color });
    }
    if (s.x < 30 || s.x > W - 30 || s.y < 40 || s.y > H - 30) s.dead = true;
  });
  S.shots = S.shots.filter(function (s) { return !s.dead; });
  /* 掉落物磁吸拾取 */
  S.loots.forEach(function (l) {
    l.t += dt * 4;
    var d = dist(l, p);
    var magnet = p.magnet * (buffOn("luck") ? 1.8 : 1);
    if (d < magnet || (l.kind === "equip" || l.kind === "item" || l.kind === "rune") && d < magnet * 1.6) {
      var pull = 560 * dt;
      l.x += (p.x - l.x) / Math.max(d, 1) * pull;
      l.y += (p.y - l.y) / Math.max(d, 1) * pull;
    }
    if (d < 42) {
      l.dead = true;
      if (l.kind === "xp") { gainXp(Math.round(l.val * (buffOn("luck") ? 1.3 : 1))); burst(p.x, p.y - 20, "#38bdf8", 6, 150); }
      else if (l.kind === "gold") { dgSfx("loot", p.x, p.y, .9); var gv = Math.round(l.val * (buffOn("luck") ? 1.5 : 1));
        S.gold += gv; bankGold(gv); text(p.x, p.y - 34, "🪙 +" + gv + " 回主世界", "#ffd75e", false); }
      else if (l.kind === "rune") { dgSfx("loot", p.x, p.y, 1.1); S.runes = (S.runes || 0) + l.val; bankRunes(l.val);
        text(p.x, p.y - 46, "💎 +" + l.val + " 符元回主世界", "#67e8f9", true);
        burst(p.x, p.y, "#67e8f9", 30, 260); ring(p.x, p.y, 150, "#67e8f9");
        lootToast("💎 打到符元 +" + l.val + " 顆 → 回到主世界持有（贊助／收費投票優先抵扣）"); }
      else if (l.kind === "heal") {
        dgSfx("heal", p.x, p.y, 1.05);
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * l.val);
        text(p.x, p.y - 40, "🧪 回復生命", "#4ade80", true);
        burst(p.x, p.y, "#4ade80", 26, 220);
      } else if (l.kind === "equip") { dgSfx("loot", p.x, p.y, 1.1); /* 🔊 掉寶音效 */ /* 武器／裝備／副手／飾品：地牢加成＋傳送到主世界 */
        var it = l.item, qMul = 0.5 + it.quality * 0.25;
        if (it.atk) p.atk *= 1 + it.atk * qMul;
        if (it.hp) { p.maxHp = Math.round(p.maxHp * (1 + it.hp * qMul)); p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3); }
        if (it.spd) p.spd *= 1 + it.spd * qMul;
        p.legend++;
        S.treasures.push(it.name);
        var bankMsg = bankTreasure(it, S.floor);
        lootToast("🎁 【" + QUALITY_NAMES[it.quality] + "】" + it.name + "（" + SLOT_LABEL[it.slot] +
          "）→ 傳送到主世界" + (bankMsg ? "（" + bankMsg + "）" : ""));
        saveRun();
        burst(p.x, p.y, "#ffd75e", 70, 360);
        ring(p.x, p.y, 230, "#ffd75e");
      } else if (l.kind === "item") { dgSfx("loot", p.x, p.y, 1.05); /* 各種物品：傳送到主世界入袋／學技能／進場領取 */
        S.itemsGot = (S.itemsGot || 0) + 1;
        var itemMsg = bankItem(l.rec);
        lootToast(l.rec.name + " → 傳送到主世界" + (itemMsg ? "（" + itemMsg + "）" : ""));
        text(p.x, p.y - 48, l.rec.name + " 傳送主世界", "#c9a44a", true);
        if (l.rec.kind === "potion") p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.2);
        if (l.rec.kind === "xporb") gainXp(6 + S.floor);
        saveRun();
        burst(p.x, p.y, "#c9a44a", 46, 320);
        ring(p.x, p.y, 190, "#c9a44a");
      }
      updateHud();
    }
  });
  S.loots = S.loots.filter(function (l) { return !l.dead; });
  /* 特效壽命 */
  S.parts.forEach(function (pt) { pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.92; pt.vy = pt.vy * 0.92 + 130 * dt; });
  S.parts = S.parts.filter(function (pt) { return pt.t < pt.life; });
  S.rings.forEach(function (r) { r.t += dt; r.r += (r.maxR - r.r) * dt * 7; });
  S.rings = S.rings.filter(function (r) { return r.t < 0.55; });
  S.beams.forEach(function (b) { b.t += dt; });
  S.beams = S.beams.filter(function (b) { return b.t < 0.28; });
  S.texts.forEach(function (t) { t.t += dt; t.y -= 46 * dt; });
  S.texts = S.texts.filter(function (t) { return t.t < 0.95; });
  S.shake = Math.max(0, S.shake - dt * 42);
  /* 清層 → 傳送門 */
  if (S.state === "play" && S.toSpawn === 0 && S.foes.length === 0 && !S.portal) {
    if (S.floor >= MAX_FLOOR) { dungeonClear(); return; } /* 第100關BOSS倒下：通關，寶物金幣全回主世界 */
    S.portal = { x: W / 2, y: 240, r: 46 };
    for (var pa = 0; pa < 24; pa++) { /* 🎲 傳送門位置隨機（不壓石柱） */
      var cand = { x: rand(260, W - 260), y: rand(200, 380), r: 46 };
      if (!S.pillars.some(function (pl) { return dist(cand, pl) < pl.r + 90; })) { S.portal = cand; break; }
    }
    S.clearTimer = 5;
    dgSfx("levelup", p.x, p.y, 1.1); /* 🔊 清層傳送門音效 */
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25);
    saveRun(); /* 每關清除保存進度，下次接續 */
    toast("✨ 第 " + S.floor + " / 100 關清除！", "🌀 走進隨機傳送門前往第 " + (S.floor + 1) + " 關" + ((S.floor + 1) % 5 === 0 ? "（👹 BOSS關！）" : "") + "（生命回復 25%）");
    ring(S.portal.x, S.portal.y, 220, "#38bdf8");
    burst(S.portal.x, S.portal.y, "#7dd3fc", 60, 300);
  }
  if (S.portal && S.state === "play") {
    S.clearTimer -= dt;
    if (dist(p, S.portal) < 62 || S.clearTimer <= 0) nextFloor(Math.min(MAX_FLOOR, S.floor + 1));
  }
}
function dungeonClear() { /* 100關通關：結算本趟寶物金幣（都已即時回到主世界），清除進度可再挑戰 */
  S.state = "clear";
  flushPending();
  var st = mainState();
  $("dgClearSub").innerHTML = "你打倒第100關BOSS，攻城經典天堂地牢100關通關！<br>" +
    "⭐ Lv." + S.player.level + " · ⚔️ 擊殺 " + S.kills + " · 🎁 武器裝備副手飾品 " + S.treasures.length +
    " 件 · 📦 各種物品 " + (S.itemsGot || 0) + " 件" +
    (S.treasures.length ? "（" + S.treasures.slice(-6).join("、") + "）" : "") +
    "<br>🪙 本趟金幣 " + S.gold + " · 💎 本趟符元 " + (S.runes || 0) + " 顆，已全部回到主世界" +
    (st.gold != null ? "，主世界目前共 " + st.gold + " 金幣" : "，進主世界自動領取");
  $("dgClear").classList.add("on");
  clearRunSave();
  burst(S.player.x, S.player.y, "#ffd75e", 90, 380);
  ring(S.player.x, S.player.y, 280, "#ffd75e");
  updateHud();
}
function hurtPlayer(dmg, src) {
  var p = S.player;
  if (src && dgBlocked(src.x, src.y, p.x, p.y)) return; /* 🧱 不能隔牆打人：躲石柱後不吃傷害 */
  if (S.state !== "play" || p.hurtT > 0.12) return;
  dgSfx("hurt", p.x, p.y, 1.15); /* 🔊 玩家受傷音效（優先發聲） */
  if (buffOn("shield")) dmg *= Math.max(0.15, 1 - 0.6 * buffPow("shield")); /* 守護聖盾 */
  if (buffOn("king")) dmg *= 0.8; /* 王者威壓 */
  if (buffOn("ironwall")) dmg *= Math.max(0.3, 1 - 0.4 * buffPow("ironwall")); /* 鐵壁護體 */
  p.hp -= dmg;
  if (buffOn("thorns")) { /* 荊棘反甲：受擊反傷周圍敵人 */
    ring(p.x, p.y, 190, "#22c55e");
    S.foes.slice().forEach(function (f) {
      if (dist(p, f) < 190 + f.r) hurtFoe(f, effAtk() * 1.1 * skillMul("thorns"), "#4ade80", false, p, "hit");
    });
  }
  p.hurtT = 0.35;
  S.shake = Math.max(S.shake, 5);
  text(p.x, p.y - 40, "-" + Math.round(dmg), "#fda4af", false);
  burst(p.x, p.y, "#f43f5e", 12, 210);
  if (p.hp <= 0) {
    p.hp = 0;
    S.state = "dead";
    saveRun(); /* 倒下也保存關卡進度，寶物金幣已回主世界不遺失 */
    $("dgDeadSub").innerHTML = "你倒在第 <b>" + S.floor + " / 100 關</b> · Lv." + p.level +
      " · 擊殺 " + S.kills + " · 本趟金幣 " + S.gold + " · 💎符元 " + (S.runes || 0) +
      " 顆（已傳送主世界）· 武器裝備 " + p.legend + " 件 · 各種物品 " + (S.itemsGot || 0) +
      " 件<br>隊友還在等你，拉起來繼續刷！";
    $("dgDead").classList.add("on");
  }
  updateHud();
}

/* ---------- 🗣️ 玩家和電腦隨機講話（地牢）----------
   玩家、四名血盟隊友、五名敵人與BOSS依情境隨機講話：頭上白色泡泡（敵人紅邊），
   隊友會接話、BOSS關開場嗆聲、低血求援；同屏泡泡上限3，不擋戰鬥不卡頓。 */
var DG_TALK_PLAYER=["這關交給我，跟緊！","清完這波進傳送門！","掉寶了，快撿！","技能好了就放，別省！","小心五敵切後排！","越刷越強，繼續衝！","隊友掩護我輸出！","這層詞綴小心一點！"];
var DG_TALK_MATE=["收到，我在你旁邊！","掩護你，儘管打！","這隻交給我！","BUFF開了，一起上！","低血就退，我頂著！","傳送門快開了，跟緊！","寶物記得撿，回主世界！","五敵來了，集火君主夜王！"];
var DG_TALK_RIVAL=["又來送死了？","這一關就是你們的終點！","王冠與寶物都是我們的！","被打飛還會回來，怕了吧！","先過我們五人這關！","地牢深處不是你們能來的！"];
var DG_TALK_BOSS=["渺小的人類，跪下！","這一層由我鎮守！","想拿寶物，先打倒我！","你們的血盟到此為止！"];
var DG_TALK_LOW=["快沒血了，掩護我！","治療跟上，拜託！","先退一下，別硬撐！"];
function dgTalkPick(arr){
  if(!arr||!arr.length)return "";
  if(arr.length===1)return arr[0];
  var idx=Math.floor(Math.random()*arr.length);
  if(idx===arr._last)idx=(idx+1+Math.floor(Math.random()*(arr.length-1)))%arr.length;
  arr._last=idx;return arr[idx];
}
function dgSay(e,text){
  if(!e||e.dead||!text||e.bubbleT>0)return false;
  e.bubble=text;e.bubbleT=3.8;return true;
}
function dgTalkTick(dt){
  var p=S.player,all=[p].concat(S.mates);
  for(var i=0;i<all.length;i++)if(all[i].bubbleT>0)all[i].bubbleT-=dt;
  for(var j=0;j<S.foes.length;j++)if(S.foes[j].bubbleT>0)S.foes[j].bubbleT-=dt;
  if(S.talkReply){
    S.talkReply.t-=dt;
    if(S.talkReply.t<=0){dgSay(S.talkReply.e,S.talkReply.text);S.talkReply=null;}
  }
  S.talkT=(S.talkT==null?1.4:S.talkT)-dt;
  if(S.talkT>0)return;
  S.talkT=3.4+Math.random()*3.2;
  var bubbling=0;
  all.forEach(function(e){if(e.bubbleT>0)bubbling++;});
  S.foes.forEach(function(e){if(e.bubbleT>0)bubbling++;});
  if(bubbling>=3)return;
  var roll=Math.random(),speaker=null,line="";
  var rivals=S.foes.filter(function(f){return f.rival&&!f.dead;});
  if(S.boss&&!S.boss.dead&&roll<.22){speaker=S.boss;line=dgTalkPick(DG_TALK_BOSS);}
  else if(roll<.48){speaker=p;line=p.hp<p.maxHp*.3?dgTalkPick(DG_TALK_LOW):dgTalkPick(DG_TALK_PLAYER);}
  else if(roll<.8||!rivals.length){
    var mates=S.mates.filter(function(m){return m.hp>0;});
    speaker=mates.length?mates[Math.floor(Math.random()*mates.length)]:p;
    line=speaker.hp<speaker.maxHp*.3?dgTalkPick(DG_TALK_LOW):dgTalkPick(DG_TALK_MATE);
  }else{
    speaker=rivals[Math.floor(Math.random()*rivals.length)];
    line=dgTalkPick(DG_TALK_RIVAL);
  }
  if(!dgSay(speaker,line))return;
  /* 隊友接話：玩家講完隊友回、隊友講完玩家偶爾回 */
  if(speaker===p&&Math.random()<.55){
    var ms=S.mates.filter(function(m){return m.hp>0&&!(m.bubbleT>0);});
    if(ms.length)S.talkReply={e:ms[Math.floor(Math.random()*ms.length)],text:dgTalkPick(DG_TALK_MATE),t:1+Math.random()*1.1};
  }else if(speaker!==p&&S.mates.indexOf(speaker)>=0&&Math.random()<.22&&!(p.bubbleT>0)){
    S.talkReply={e:p,text:dgTalkPick(DG_TALK_PLAYER),t:1.1+Math.random()*1.1};
  }
}

/* ---------- 繪圖 ---------- */
/* 🌗🌊 光暈精靈快取：每種顏色只畫一次放射漸層，之後 drawImage 縮放（不每幀建漸層） */
var _glowCache={};
function glowSprite(color){
  if(_glowCache[color])return _glowCache[color];
  var cv=document.createElement("canvas");cv.width=cv.height=128;
  var c=cv.getContext("2d"),g=c.createRadialGradient(64,64,2,64,64,64);
  g.addColorStop(0,"#ffffff");g.addColorStop(.32,color);g.addColorStop(1,"rgba(0,0,0,0)");
  c.fillStyle=g;c.fillRect(0,0,128,128);
  _glowCache[color]=cv;return cv;
}
function drawGlow(x,y,radius,color,alpha){
  ctx.globalAlpha=alpha;
  ctx.drawImage(glowSprite(color),x-radius,y-radius,radius*2,radius*2);
  ctx.globalAlpha=1;
}
/* 地板圖樣快取：2×2 石磚小圖重複填滿，不每幀迴圈畫整張地圖 */
var _floorPat=null,_floorPatTheme=-1;
function floorPattern(theme,cols){
  if(_floorPat&&_floorPatTheme===theme)return _floorPat;
  var tile=86,cv=document.createElement("canvas");cv.width=cv.height=tile*2;
  var c=cv.getContext("2d");
  c.fillStyle=cols[0];c.fillRect(0,0,tile*2,tile*2);
  c.fillStyle=cols[1];c.fillRect(tile,0,tile,tile);c.fillRect(0,tile,tile,tile);
  c.strokeStyle="rgba(201,164,74,.13)";c.lineWidth=2;
  c.strokeRect(0,0,tile,tile);c.strokeRect(tile,0,tile,tile);
  c.strokeRect(0,tile,tile,tile);c.strokeRect(tile,tile,tile,tile);
  _floorPat=ctx.createPattern(cv,"repeat");_floorPatTheme=theme;
  return _floorPat;
}
var _vigCache={};
function vignetteGrad(w,h,red){
  var key=w+"x"+h+(red?"r":"");
  if(_vigCache[key])return _vigCache[key];
  var g=ctx.createRadialGradient(w/2,h/2,h*.34,w/2,h/2,h*.82);
  g.addColorStop(0,"rgba(0,0,0,0)");
  g.addColorStop(1,red?"rgba(190,18,40,.46)":"rgba(5,3,2,.68)"); /* 暖黑重暗角 */
  _vigCache[key]=g;return g;
}
function resize() {
  view.dpr = Math.min(1.6, window.devicePixelRatio || 1);
  view.w = root.clientWidth || window.innerWidth;
  view.h = root.clientHeight || window.innerHeight;
  canvas.width = Math.round(view.w * view.dpr);
  canvas.height = Math.round(view.h * view.dpr);
}
function drawFigure(e, isPlayer) {
  var bob = Math.sin(S.time * 7 + e.x * 0.02) * 2.4;
  var lift = e.air || 0; /* 被打飛的高度：身體升空、影子留在地面縮小 */
  var shScale = Math.max(0.42, 1 - lift / 300);
  ctx.save();
  ctx.translate(e.x, e.y);
  /* 影子 */
  ctx.fillStyle = "rgba(0,0,0," + (0.42 * shScale + 0.08) + ")";
  ctx.beginPath(); ctx.ellipse(0, e.r * 0.82, e.r * 0.85 * shScale, e.r * 0.34 * shScale, 0, 0, 6.283); ctx.fill();
  ctx.save();
  ctx.translate(0, -lift);
  if (lift > 2) ctx.rotate(Math.max(-0.65, Math.min(0.65, (e.kx || 0) / 950)) * Math.min(1, lift / 70));
  if (isPlayer) {
    ctx.strokeStyle = "rgba(255,215,94,.9)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, e.r * 0.82, e.r * 1.15, e.r * 0.46, 0, 0, 6.283); ctx.stroke();
  }
  /* 身體（漸層依顏色/半徑快取，不每幀重建） */
  var gk = e.color + "|" + e.dark + "|" + Math.round(e.r);
  if (!e._grad || e._gradKey !== gk) {
    e._gradKey = gk;
    var g = ctx.createRadialGradient(-e.r * 0.35, -e.r * 0.7, e.r * 0.2, 0, 0, e.r * 1.35);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.28, e.color); g.addColorStop(1, e.dark);
    e._grad = g;
  }
  ctx.save(); ctx.translate(0, bob);
  ctx.fillStyle = e.flash > 0 ? "#ffffff" : e._grad;
  ctx.beginPath(); ctx.arc(0, 0, e.r, 0, 6.283); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(10,4,24,.75)"; ctx.stroke();
  /* 🌗 左上受光高光弧：火光方向感，角色立體不扁平 */
  ctx.beginPath(); ctx.arc(0, 0, e.r - 2.5, Math.PI * 0.95, Math.PI * 1.55);
  ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(255,240,200,.55)"; ctx.stroke();
  ctx.restore();
  /* 武器／方向 */
  if (e.face != null) {
    ctx.save(); ctx.rotate(e.face);
    ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(e.r * 0.55, 4); ctx.lineTo(e.r * 1.55, -4); ctx.stroke();
    ctx.restore();
  }
  ctx.font = Math.round(e.r * 1.05) + "px 'Noto Sans TC',sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(e.icon, 0, bob - 1);
  ctx.restore();
  ctx.restore();
  /* 名字＋血條（隊友與首領；一般怪只顯示血條） */
  if (e.name || isPlayer) {
    ctx.font = "900 13px 'Noto Sans TC',sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = isPlayer ? "#ffd75e" : (e.rival ? "#fda4af" : "#f3ead2");
    ctx.shadowColor = "#000"; ctx.shadowBlur = 5;
    ctx.fillText(isPlayer ? "⭐ " + (S.heroName || "你") + " Lv." + e.level : e.name, e.x, e.y - lift - e.r - 22);
    ctx.shadowBlur = 0;
  }
  if (!isPlayer && e.maxHp) {
    var w = Math.max(42, e.r * 1.9), pct = clamp(e.hp / e.maxHp, 0, 1);
    ctx.fillStyle = "rgba(0,0,0,.68)";
    ctx.fillRect(e.x - w / 2, e.y - lift - e.r - 15, w, 7);
    ctx.fillStyle = e.boss ? "#f43f5e" : (e.elite ? "#fbbf24" : (e.rival ? "#fb7185" : (e.name ? "#4ade80" : "#fb7185")));
    ctx.fillRect(e.x - w / 2 + 1, e.y - lift - e.r - 14, (w - 2) * pct, 5);
  }
  if (e.bubbleT > 0 && e.bubble) { /* 🗣️ 隨機講話泡泡（淡出、寬度快取） */
    ctx.save();
    ctx.globalAlpha = Math.min(1, e.bubbleT / 0.4);
    ctx.font = "700 13px 'Noto Sans TC',sans-serif";
    if (e._bubKey !== e.bubble) { e._bubKey = e.bubble; e._bubW = ctx.measureText(e.bubble).width; }
    var bw = Math.min(230, e._bubW + 22), bh = 24;
    var bx = Math.max(8, Math.min(W - bw - 8, e.x - bw / 2));
    var by = e.y - lift - e.r - 58;
    ctx.fillStyle = "rgba(255,255,255,.96)";
    ctx.strokeStyle = e.rival || e.boss ? "rgba(190,30,50,.85)" : "rgba(30,30,30,.6)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 11); else ctx.rect(bx, by, bw, bh);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(e.x - 5, by + bh); ctx.lineTo(e.x + 5, by + bh); ctx.lineTo(e.x, by + bh + 7);
    ctx.closePath(); ctx.fillStyle = "rgba(255,255,255,.96)"; ctx.fill();
    ctx.fillStyle = "#191919"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(e.bubble, bx + bw / 2, by + bh / 2 + 1, bw - 12);
    ctx.restore();
  }
  if (e.flying || lift > 2) {
    ctx.font = "20px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("💨", e.x + e.r + 4, e.y - lift - e.r - 6);
  } else if (e.returnT > 0 && e.rival) {
    ctx.font = "18px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("🏃", e.x + e.r + 4, e.y - e.r - 6);
  }
  if (e.slow > 0) {
    ctx.font = "18px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("❄️", e.x + e.r, e.y - lift - e.r);
  }
  if (e.poisonT > 0) {
    ctx.font = "18px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("☠️", e.x - e.r, e.y - lift - e.r);
  }
}
function draw() {
  var p = S.player;
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.fillStyle = "#07090e";
  ctx.fillRect(0, 0, view.w, view.h);
  var camX = clamp(p.x - view.w / 2, 0, Math.max(0, W - view.w));
  var camY = clamp(p.y - view.h / 2, 0, Math.max(0, H - view.h));
  if (W < view.w) camX = (W - view.w) / 2;
  if (H < view.h) camY = (H - view.h) / 2;
  var shx = S.shake ? rand(-S.shake, S.shake) : 0;
  var shy = S.shake ? rand(-S.shake, S.shake) : 0;
  ctx.save();
  ctx.translate(-camX + shx, -camY + shy);
  /* 地牢地板：石磚＋彩色符文光暈 */
  var theme = (S.theme || 0) % 6; /* 🎲 每關隨機主題 */
  var floorCols = [["#221c16", "#191410"], ["#1e211b", "#151713"], ["#2a1712", "#1f100c"], ["#1c1e22", "#14161a"],
                   ["#28200f", "#1d170b"], ["#1d2018", "#14160f"]][theme]; /* 暗黑寫實：灰褐石地六種荒原石材 */
  ctx.fillStyle = floorPattern(theme, floorCols); /* 🌊 地板圖樣快取填滿，不每幀迴圈畫磚 */
  ctx.fillRect(0, 0, W, H);
  /* 中央魔法陣 */
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.rotate(S.time * 0.12);
  ctx.strokeStyle = "rgba(201,164,74,.4)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 190, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = "rgba(79,216,196,.4)"; /* 青藍魂火符文 */
  ctx.beginPath(); ctx.arc(0, 0, 150, 0, 6.283); ctx.stroke();
  for (var ri = 0; ri < 8; ri++) {
    var ra = ri / 8 * 6.283;
    ctx.fillStyle = "rgba(255,215,94,.75)";
    ctx.beginPath(); ctx.arc(Math.cos(ra) * 170, Math.sin(ra) * 170, 7, 0, 6.283); ctx.fill();
  }
  ctx.restore();
  /* 牆壁 */
  ctx.fillStyle = "#0b0e13";
  ctx.fillRect(0, 0, W, 64); ctx.fillRect(0, H - 56, W, 56);
  ctx.fillRect(0, 0, 56, H); ctx.fillRect(W - 56, 0, 56, H);
  ctx.strokeStyle = "#2b2118"; ctx.lineWidth = 5;
  ctx.strokeRect(58, 66, W - 116, H - 124);
  ctx.font = "900 30px 'Noto Sans TC',sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "#cbb98d";
  ctx.fillText("攻城經典天堂 · 地牢第 " + S.floor + " / 100 關" + (S.floor % 5 === 0 ? " · 👹BOSS關" : "") + " · 🎲" + floorMod().ic + floorMod().name, W / 2, 42);
  /* 🌗 火把光暈＋玩家暖光（加色混合精靈，閃爍放慢柔和） */
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  S.torches.forEach(function (t) {
    var fl = 0.88 + Math.sin(S.time * 6.5 + t.ph) * 0.12 + Math.sin(S.time * 11 + t.ph * 2) * 0.04;
    drawGlow(t.x, t.y, 150 * fl, "#f59e0b", 0.34);
  });
  drawGlow(p.x, p.y, 190 + Math.sin(S.time * 3.2) * 10, "#fbbf24", 0.16); /* 玩家周邊暖光圈 */
  ctx.restore();
  S.torches.forEach(function (t) {
    ctx.font = "30px sans-serif"; ctx.fillText("🔥", t.x, t.y + 4);
  });
  /* 石柱 */
  S.pillars.forEach(function (pl) {
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath(); ctx.ellipse(pl.x, pl.y + pl.r * 0.8, pl.r, pl.r * 0.36, 0, 0, 6.283); ctx.fill();
    if (!pl._grad) {
      var pg = ctx.createRadialGradient(-pl.r * 0.3, -pl.r * 0.4, 6, 0, 0, pl.r * 1.3);
      pg.addColorStop(0, "#a8a29e"); pg.addColorStop(0.55, "#57534e"); pg.addColorStop(1, "#292524");
      pl._grad = pg;
    }
    ctx.save(); ctx.translate(pl.x, pl.y);
    ctx.fillStyle = pl._grad;
    ctx.beginPath(); ctx.arc(0, 0, pl.r, 0, 6.283); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(201,164,74,.55)"; ctx.lineWidth = 3; ctx.stroke();
    ctx.font = Math.round(pl.r * 0.9) + "px sans-serif";
    ctx.fillText("🏛️", pl.x, pl.y + 2);
  });
  /* 傳送門 */
  if (S.portal) {
    var po = S.portal, pulse = 1 + Math.sin(S.time * 5) * 0.1;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    drawGlow(po.x, po.y, 104 * pulse, "#2dd4bf", 0.75);
    ctx.restore();
    ctx.save(); ctx.translate(po.x, po.y); ctx.rotate(S.time * 1.6);
    ctx.strokeStyle = "#bae6fd"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 48 * pulse, 0, 4.4); ctx.stroke();
    ctx.strokeStyle = "#d8b25a";
    ctx.beginPath(); ctx.arc(0, 0, 34 * pulse, 3.1, 7.5); ctx.stroke();
    ctx.restore();
    ctx.font = "900 19px 'Noto Sans TC',sans-serif"; ctx.fillStyle = "#e0f2fe";
    ctx.shadowColor = "#0369a1"; ctx.shadowBlur = 10;
    ctx.fillText("🌀 前往第 " + (S.floor + 1) + " 關", po.x, po.y - 86);
    ctx.shadowBlur = 0;
  }
  /* 掉落物 */
  S.loots.forEach(function (l) {
    var bobY = Math.sin(l.t) * 5;
    drawGlow(l.x, l.y + bobY, (l.kind === "equip" || l.kind === "item") ? 52 : 30, l.color, 0.5);
    ctx.font = ((l.kind === "equip" || l.kind === "item") ? 38 : l.kind === "rune" ? 34 : 25) + "px sans-serif";
    ctx.fillText(l.icon, l.x, l.y + bobY);
    if (l.kind === "equip" || l.kind === "item") {
      ctx.font = "900 14px 'Noto Sans TC',sans-serif";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(8,20,32,.9)";
      var lootLabel = l.kind === "equip"
        ? "【" + QUALITY_NAMES[l.item.quality] + "】" + l.item.name.split(" ")[1] + "·" + SLOT_LABEL[l.item.slot]
        : l.rec.name.split(" ")[1];
      ctx.strokeText(lootLabel, l.x, l.y + bobY + 32);
      ctx.fillStyle = "#ffe9a8"; ctx.fillText(lootLabel, l.x, l.y + bobY + 32);
    }
    if (l.kind === "rune") {
      ctx.font = "900 15px 'Noto Sans TC',sans-serif";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(8,20,32,.9)";
      ctx.strokeText("符元×" + l.val, l.x, l.y + bobY + 30);
      ctx.fillStyle = "#a5f3fc"; ctx.fillText("符元×" + l.val, l.x, l.y + bobY + 30);
    }
  });
  /* 技能光圈 */
  S.rings.forEach(function (r) {
    ctx.globalAlpha = Math.max(0, 1 - r.t / 0.55);
    ctx.strokeStyle = r.color; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.283); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.88, 0, 6.283); ctx.stroke();
    ctx.globalAlpha = 1;
  });
  /* 連鎖閃電 */
  S.beams.forEach(function (b) {
    ctx.globalAlpha = Math.max(0, 1 - b.t / 0.28);
    ctx.strokeStyle = b.color; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.shadowColor = b.color; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.moveTo(b.x1, b.y1);
    var seg = 5;
    for (var bi = 1; bi < seg; bi++) {
      ctx.lineTo(b.x1 + (b.x2 - b.x1) * bi / seg + rand(-20, 20),
                 b.y1 + (b.y2 - b.y1) * bi / seg + rand(-20, 20));
    }
    ctx.lineTo(b.x2, b.y2); ctx.stroke();
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  });
  /* 角色（依 y 排序，俯視遮擋自然） */
  var actors = S._actors || (S._actors = []); /* 🌊 重用陣列，不每幀配置 */
  actors.length = 0;
  for (var ai = 0; ai < S.foes.length; ai++) actors.push(S.foes[ai]);
  for (var aj = 0; aj < S.mates.length; aj++) actors.push(S.mates[aj]);
  actors.push(p);
  actors.sort(function (a, b) { return a.y - b.y; });
  actors.forEach(function (e) { drawFigure(e, e === p); });
  /* 投射物 */
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  S.shots.forEach(function (s) { drawGlow(s.x, s.y, s.r * 2.6, s.color, 0.9); });
  ctx.restore();
  /* 粒子 */
  S.parts.forEach(function (pt) {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.283); ctx.fill();
  });
  ctx.globalAlpha = 1;
  /* 傷害數字 */
  S.texts.forEach(function (t) {
    ctx.globalAlpha = Math.max(0, 1 - t.t / 0.95);
    ctx.font = "900 " + (t.big ? 25 : 17) + "px 'Noto Sans TC',sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10,4,24,.85)";
    ctx.strokeText(t.str, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.str, t.x, t.y);
  });
  ctx.globalAlpha = 1;
  ctx.restore();
  /* 🌗 暗角光影：邊緣壓暗、中央戰場亮（漸層快取，不每幀重建） */
  ctx.fillStyle = vignetteGrad(view.w, view.h, false);
  ctx.fillRect(0, 0, view.w, view.h);
  /* 受傷紅邊 */
  if (p.hurtT > 0.18) {
    ctx.fillStyle = vignetteGrad(view.w, view.h, true);
    ctx.fillRect(0, 0, view.w, view.h);
  }
}

/* ---------- HUD ---------- */
function updateHud() {
  if (!S) return;
  var p = S.player;
  $("dgFloor").textContent = S.floor;
  $("dgLevel").textContent = p.level;
  $("dgLeft").textContent = S.toSpawn + S.foes.length;
  var _rv = $("dgRivals"); if (_rv) _rv.textContent = S.foes.filter(function (f) { return f.rival && !f.dead; }).length;
  var _mod = $("dgMod"); if (_mod) _mod.textContent = floorMod().ic + floorMod().name + (S.floor % 5 === 0 ? " · 👹BOSS" : "");
  var _st = mainState(); $("dgGold").textContent = (_st.gold != null ? _st.gold : S.gold + pendingLoad().gold);
  var _dgRunes = $("dgRunes"); if (_dgRunes) _dgRunes.textContent = (_st.runes != null ? _st.runes : pendingLoad().runes);
  $("dgKills").textContent = S.kills;
  $("dgHpFill").style.width = clamp(p.hp / p.maxHp * 100, 0, 100) + "%";
  $("dgHpText").textContent = "❤️ " + Math.ceil(p.hp) + " / " + p.maxHp;
  $("dgXpFill").style.width = clamp(p.xp / p.xpNeed * 100, 0, 100) + "%";
  $("dgXpText").textContent = "⭐ 經驗 " + Math.floor(p.xp) + " / " + p.xpNeed;
  var bossBar = $("dgBossBar");
  if (S.boss && !S.boss.dead) {
    bossBar.style.display = "block";
    $("dgBossName").textContent = (S.boss.icon || "👹") + " BOSS · " + S.boss.kind + "（第 " + S.floor + " 關 · 每五關一隻）";
    $("dgBossFill").style.width = clamp(S.boss.hp / S.boss.maxHp * 100, 0, 100) + "%";
    $("dgBossText").textContent = Math.ceil(S.boss.hp) + " / " + S.boss.maxHp;
  } else bossBar.style.display = "none";
  SKILLS.forEach(function (sk) {
    var btn = skillBtns[sk.id];
    if (!btn) return;
    var left = S.skills[sk.id] || 0, shown = left > 0.05 ? Math.ceil(left) : 0;
    if (btn._cdShown !== shown) {
      btn._cdShown = shown;
      var cd = btn.querySelector(".cd");
      if (shown) { cd.style.display = "flex"; cd.textContent = shown; }
      else cd.style.display = "none";
    }
  });
  var buffHtml = SKILLS.filter(function (sk) { return sk.kind === "buff" && buffOn(sk.id); })
    .map(function (sk) { return '<span class="dgBuffChip">' + sk.ic + " " + sk.name +
      " <b>" + Math.ceil(S.buffs[sk.id]) + "秒</b></span>"; }).join("");
  if (buffHtml !== lastBuffHtml) { lastBuffHtml = buffHtml; $("dgBuffBar").innerHTML = buffHtml; }
}

/* ---------- 主迴圈／開關 ---------- */
var _dgAcc = 0, _dgHudAt = 0, _dgDrawAt = 0;
function loop(t) {
  if (!running) return;
  raf = requestAnimationFrame(loop);
  /* ⏱️ 地牢正常速度不加速也不LAG：固定步進 1/60 秒、倍率1；掉幀時補步追回正常速度（最多補5步防螺旋），
     不會因為卡一下就整體變慢，也不會暴衝加速；HUD 每100ms 更新一次，DOM 不塞住主執行緒。 */
  var frame = Math.min(0.12, (t - lastT) / 1000 || 0.016) * DUNGEON_SPEED;
  lastT = t;
  _dgAcc += frame;
  var step = 1 / 60, steps = 0;
  while (_dgAcc >= step && steps < 5) {
    _dgAcc -= step; steps++;
    if (S.state === "play") update(step);
    else {
      /* 升級／死亡畫面時特效照跑，畫面不凍結 */
      S.time += step;
      S.parts.forEach(function (pt) { pt.t += step; pt.x += pt.vx * step; pt.y += pt.vy * step; });
      S.parts = S.parts.filter(function (pt) { return pt.t < pt.life; });
      S.rings.forEach(function (r) { r.t += step; r.r += (r.maxR - r.r) * step * 7; });
      S.rings = S.rings.filter(function (r) { return r.t < 0.55; });
    }
  }
  if (steps >= 5) _dgAcc = 0; /* 落後太多直接捨棄積壓，不螺旋卡死 */
  if (t - (_dgDrawAt || 0) >= 14) { _dgDrawAt = t; draw(); } /* 🌊 繪圖上限約60幀：高刷新螢幕不重畫同一狀態 */
  if (t - _dgHudAt >= 100) { _dgHudAt = t; updateHud(); }
}
function musicWanted() {
  try {
    var s = JSON.parse(localStorage.getItem("lineage-siege-settings-v1") || "null");
    return !s || s.musicOn !== false;
  } catch (e) { return true; }
}
function openDungeon() {
  root.classList.add("on");
  resize();
  flushPending(); /* 主程式已載入：寄放的寶物金幣先領回主世界 */
  if (!S || S.state === "clear") newRun(loadRun());
  else if (S.state === "dead") { $("dgDead").classList.add("on"); updateHud(); }
  else updateHud();
  refreshSkillBadges();
  setAutoUI(); /* 自動刷怪＋✨自動選技能圖示與目前開關同步 */
  if (S.state === "levelup" && S.autoSkill) armLevelUpAuto(); /* 升級中離開又回來：自動選接續，不卡住 */
  var st = mainState();
  S.heroName = st.name || S.heroName || "你"; /* 地牢和主地圖共同：同一個角色 */
  if (!running) { running = true; lastT = performance.now(); _dgAcc = 0; _dgHudAt = 0; raf = requestAnimationFrame(loop); }
  try { dgSfxInit(); } catch (e) {} /* 🔊 地牢攻擊和魔法音效：進場手勢當下建引擎、預載錄音 sprite */
  /* 地牢音樂用卡片同一套打怪曲；登入音樂先停，離開再接回 */
  try {
    if (window.__introMusicEl && !window.__introMusicEl.paused) window.__introMusicEl.pause();
    if (musicWanted()) {
      var _ap = "d4"; try { _ap = localStorage.getItem("lineage-siege-audio-pack") || "d4"; } catch (e) {}
      var _field = { d4: "assets/music-d4-field.mp3", w: "assets/music-w-field.mp3", classic: "assets/music-field4.mp3" }[_ap] || "assets/music-d4-field.mp3";
      if (music && music.getAttribute("data-src") !== _field) { music.pause(); music = null; }
      if (!music) { music = new Audio(_field); music.setAttribute("data-src", _field); music.loop = true; music.volume = 0.42; }
      var pr = music.play(); if (pr && pr.catch) pr.catch(function () {});
    }
  } catch (e) {}
}
function closeDungeon() {
  clearLevelUpTimers(); /* 離開時取消自動隨機選計時，不在背景偷選 */
  saveRun(); /* 離開地牢保存100關進度，寶物金幣已即時回主世界 */
  flushPending();
  root.classList.remove("on");
  running = false;
  cancelAnimationFrame(raf);
  joy.on = false; $("dgJoy").style.display = "none";
  try {
    if (music) music.pause();
    if (window.__introOpen && window.__introMusicEl && musicWanted()) {
      var pr = window.__introMusicEl.play(); if (pr && pr.catch) pr.catch(function () {});
    }
  } catch (e) {}
}
window.__openDungeon = openDungeon;
window.__closeDungeon = closeDungeon;

$("dgExit").addEventListener("click", closeDungeon);
$("dgDeadExit").addEventListener("click", function () { $("dgDead").classList.remove("on"); closeDungeon(); });
$("dgRevive").addEventListener("click", function () {
  var p = S.player;
  p.hp = p.maxHp;
  p.x = W / 2; p.y = H - 190;
  S.mates.forEach(function (m, i) { m.hp = m.maxHp; m.x = W / 2 + (i - 1.5) * 74; m.y = H - 120; });
  S.foes.forEach(function (f) { f.kx = 0; f.ky = 0; f.air = 0; f.airV = 0; f.flying = false; f.returnT = 2.6; if (dist(f, p) < 420) f.y = Math.max(150, f.y - 320); }); /* 敵人落地後照樣自動跑回來 */
  S.state = "play";
  $("dgDead").classList.remove("on");
  toast("✨ 隊友把你拉起來了", "滿血續刷第 " + S.floor + " / 100 關");
  burst(p.x, p.y, "#4ade80", 60, 320);
  updateHud();
});
$("dgRestart").addEventListener("click", function () {
  $("dgDead").classList.remove("on");
  clearRunSave();
  newRun();
});
$("dgClearExit").addEventListener("click", function () {
  $("dgClear").classList.remove("on");
  closeDungeon();
});
$("dgClearRestart").addEventListener("click", function () {
  $("dgClear").classList.remove("on");
  clearRunSave();
  newRun();
});
var autoBadgeTimer = 0;
function showAutoBadge(msg) { /* 自動功能圖示表現：🤖徽章即時顯示自動在做什麼（隨機放哪招/選哪張） */
  var badge = $("dgAutoCast");
  if (!badge) return;
  badge.textContent = "🤖 " + msg;
  badge.classList.add("on");
  clearTimeout(autoBadgeTimer);
  autoBadgeTimer = setTimeout(function () { badge.classList.remove("on"); }, 1700);
}
function setAutoSkillUI() { /* ✨ 自動選擇技能開關圖示：左下圓鈕＋升級/技能面板開關一起同步 */
  if (!S) return;
  var on = S.autoSkill !== false;
  var btn = $("dgAutoSkill");
  if (btn) {
    btn.classList.toggle("off", !on);
    btn.querySelector(".dgAutoSkillIc").textContent = on ? "✨" : "🕹️";
    btn.querySelector(".dgAutoSkillState").textContent = on ? "選技能·開" : "選技能·關";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "自動選擇技能：開（28技能隨機施放、升級三選一自動隨機選），點按關閉改自己選" : "自動選擇技能：關（自己點技能格施放、升級自己選），點按開啟自動選");
    btn.title = on ? "✨🎲 自動選擇技能：開（28技能隨機施放＋升級三選一自動隨機選），點按關閉" : "🕹️ 自動選擇技能：關（自己選技能），點按開啟";
  }
  ["dgLevelUpAutoToggle", "dgSkillPanelAutoToggle"].forEach(function (id) {
    var t = $(id);
    if (!t) return;
    t.classList.toggle("off", !on);
    t.setAttribute("aria-pressed", on ? "true" : "false");
    t.querySelector(".dgTglState").textContent = on ? "開" : "關";
  });
}
function toggleAutoSkill() { /* ✨ 自動選擇技能開關：與自動刷怪互不影響，選擇會記住 */
  if (!S) return;
  S.autoSkill = !(S.autoSkill !== false);
  setAutoSkillUI();
  saveRun();
  showAutoBadge(S.autoSkill ? "✨ 選技能·開：隨機施放＋升級自動選" : "選技能·關：自己點技能、自己選");
  if (S.player) text(S.player.x, S.player.y - 56, S.autoSkill ? "✨🎲 選技能·開" : "🕹️ 選技能·關", "#d8b4fe", true);
  if (S.state === "levelup" && levelUpCtx && !levelUpCtx.applied) {
    if (S.autoSkill) armLevelUpAuto(); /* 升級畫面中打開：馬上自動選這一張 */
    else { /* 升級畫面中關掉：取消自動選，改自己點 */
      clearLevelUpTimers();
      levelUpCtx.buttons.forEach(function (b) { b.classList.remove("picked", "dim"); });
      $("dgLevelUpAuto").textContent = "🕹️ 自動選擇技能：關 — 自己點一個強化（按上方開關可改自動選）";
    }
  }
}
function setAutoUI() { /* 自動刷怪鍵圖示：🤖＋旋轉光環＝開，🕹️灰色＝手動走位（技能另由✨選技能開關控制） */
  var btn = $("dgAuto");
  if (!btn || !S) return;
  btn.classList.toggle("off", !S.auto);
  btn.querySelector(".dgAutoIc").textContent = S.auto ? "🤖" : "🕹️";
  btn.querySelector(".dgAutoState").textContent = S.auto ? "自動·開" : "自動·關";
  btn.setAttribute("aria-pressed", S.auto ? "true" : "false");
  btn.setAttribute("aria-label", S.auto ? "自動刷怪：開（自動走位、普攻不加速（原速）；技能由自動選擇技能開關控制），點按切換手動走位" : "自動刷怪：關（手動走位；技能由自動選擇技能開關控制），點按切換自動");
  btn.title = S.auto ? "🤖 自動刷怪：開（自動走位＋普攻不加速（原速））" : "🕹️ 自動刷怪：關（手動走位）";
  setAutoSkillUI();
}
$("dgAuto").addEventListener("click", function () {
  if (!S) return;
  S.auto = !S.auto;
  if (S.auto) S.player.cd = Math.max(S.player.cd, BASE_ATK_RATE); /* 切回自動也守原速間隔，不吃手動加速的剩餘冷卻 */
  setAutoUI();
  showAutoBadge(S.auto ? "🤖 自動刷怪·開：走位＋普攻不加速" : "自動刷怪·關：手動走位");
  text(S.player.x, S.player.y - 56, S.auto ? "🤖 自動·開" : "🕹️ 自動·關", "#c9a44a", true);
});
$("dgAutoSkill").addEventListener("click", toggleAutoSkill);
$("dgLevelUpAutoToggle").addEventListener("click", toggleAutoSkill);
$("dgSkillPanelAutoToggle").addEventListener("click", toggleAutoSkill);
function refreshSkillBadges() {
  SKILLS.forEach(function (sk) {
    var btn = skillBtns[sk.id];
    if (btn) btn.querySelector(".lv").textContent = skillLv(sk.id);
  });
}
(function buildSkillGrid() { /* 二十八個技能+BUFF 技能格：點按施放，虛線邊框是 BUFF */
  var grid = $("dgSkills");
  SKILLS.forEach(function (sk) {
    var b = el("button", null,
      '<span class="ic">' + sk.ic + '</span><span class="nm">' + sk.name.slice(0, 4) +
      '</span><span class="lv">1</span><span class="cd"></span>');
    b.type = "button";
    b.className = "dgSkill" + (sk.kind === "buff" ? " buffSkill" : "");
    b.style.background = "radial-gradient(circle at 35% 30%," + sk.c1 + "," + sk.c2 + " 55%," + sk.c3 + ")";
    b.title = sk.ic + " " + sk.name + "（" + (sk.kind === "buff" ? "BUFF" : "主動技能") + "）：" + sk.sub;
    b.setAttribute("aria-label", sk.name + (sk.kind === "buff" ? "BUFF" : "技能"));
    b.addEventListener("click", function () { castSkill(sk.id, true); });
    grid.appendChild(b);
    skillBtns[sk.id] = b;
  });
})();
function openSkillPanel() {
  if (!S || S.state !== "play") return;
  S.state = "skills";
  $("dgSkillList").innerHTML = SKILLS.map(function (sk, i) {
    return '<div class="dgSkillRow"><span class="ic">' + sk.ic + '</span><div><b>' +
      (i + 1) + ". " + sk.name + " Lv." + skillLv(sk.id) + '</b> <span class="tag">' +
      (sk.kind === "buff" ? "BUFF · 持續 " + sk.dur + " 秒" : "主動技能") +
      " · 冷卻 " + sk.cd + " 秒</span><small>" + sk.sub + "</small></div></div>";
  }).join("");
  $("dgSkillPanel").classList.add("on");
}
$("dgSkillPanelBtn").addEventListener("click", openSkillPanel);
$("dgSkillPanelClose").addEventListener("click", function () {
  $("dgSkillPanel").classList.remove("on");
  if (S && S.state === "skills") S.state = "play";
});

/* 浮動搖桿：按住畫面任意處拖動 */
canvas.addEventListener("pointerdown", function (e) {
  joy.on = true; joy.id = e.pointerId;
  joy.ox = e.clientX; joy.oy = e.clientY; joy.dx = 0; joy.dy = 0;
  var j = $("dgJoy");
  j.style.display = "block";
  j.style.left = e.clientX + "px"; j.style.top = e.clientY + "px";
  $("dgJoyKnob").style.transform = "translate(-50%,-50%)";
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
});
canvas.addEventListener("pointermove", function (e) {
  if (!joy.on || e.pointerId !== joy.id) return;
  var dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
  var d = Math.sqrt(dx * dx + dy * dy), max = 52;
  if (d > max) { dx = dx / d * max; dy = dy / d * max; }
  joy.dx = dx / max; joy.dy = dy / max;
  $("dgJoyKnob").style.transform = "translate(calc(-50% + " + dx + "px),calc(-50% + " + dy + "px))";
});
function joyEnd(e) {
  if (e.pointerId !== joy.id) return;
  joy.on = false; joy.dx = 0; joy.dy = 0;
  $("dgJoy").style.display = "none";
}
canvas.addEventListener("pointerup", joyEnd);
canvas.addEventListener("pointercancel", joyEnd);

document.addEventListener("keydown", function (e) {
  if (!root.classList.contains("on")) return;
  var k = String(e.key || "").toLowerCase();
  keys[k] = true;
  if (k === "1") castSkill("frost", true);
  else if (k === "2") castSkill("bolt", true);
  else if (k === "3") castSkill("fire", true);
  else if (k === "escape") {
    if ($("dgSkillPanel").classList.contains("on")) {
      $("dgSkillPanel").classList.remove("on");
      if (S && S.state === "skills") S.state = "play";
    } else closeDungeon();
  }
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].indexOf(k) >= 0) e.preventDefault();
});
document.addEventListener("keyup", function (e) {
  keys[String(e.key || "").toLowerCase()] = false;
});
window.addEventListener("resize", function () { if (root.classList.contains("on")) resize(); });
})();
