/* game-wsystems.js：天堂W系統製作 — 靈魂刻印／坐騎收藏／血盟捐獻技能／討伐成就與每日補給
   原創實作：用打怪賺的金幣與打到的符元成長，永久收藏、跨輪保留，
   加成實際套用到角色攻擊／生命／防禦／暴擊／移速（W_BONUS，見 game-main recalcStats）。
   入口：主畫面右上選單「W系統」小按鈕直接按＋大廳按鈕＋X 鍵。面板層級最高、強制可按。 */
(function(){
"use strict";
var KEY="lineageW_systems_v2";
var IMPRINTS=[
 {key:"fire",icon:"🔥",name:"火焰刻印",desc:"攻擊 +1.5%／級",atk:.015,hp:0,def:0,crit:0,spd:0},
 {key:"water",icon:"💧",name:"流水刻印",desc:"生命 +1.5%／級",atk:0,hp:.015,def:0,crit:0,spd:0},
 {key:"wind",icon:"🌪️",name:"疾風刻印",desc:"移速 +1%、暴擊 +0.5%／級",atk:0,hp:0,def:0,crit:.005,spd:.01},
 {key:"earth",icon:"🪨",name:"大地刻印",desc:"防禦 +0.8%／級",atk:0,hp:0,def:.008,crit:0,spd:0},
 {key:"light",icon:"✨",name:"光輝刻印",desc:"攻擊 +0.7%、生命 +0.7%／級",atk:.007,hp:.007,def:0,crit:0,spd:0},
 {key:"dark",icon:"🌑",name:"暗影刻印",desc:"暴擊 +1%、攻擊 +0.5%／級",atk:.005,hp:0,def:0,crit:.01,spd:0}
];
var MOUNTS=[
 {key:"horse",icon:"🐎",name:"草原戰馬",grade:"一般",cost:2000,atk:.02,hp:.02,spd:.03},
 {key:"wolf",icon:"🐺",name:"黑鬃戰狼",grade:"高級",cost:5000,atk:.035,hp:.03,spd:.045},
 {key:"elk",icon:"🦌",name:"雪原靈鹿",grade:"稀有",cost:12000,atk:.05,hp:.05,spd:.06},
 {key:"lizard",icon:"🦎",name:"熔岩巨蜥",grade:"英雄",cost:30000,atk:.075,hp:.07,spd:.07},
 {key:"griffin",icon:"🦅",name:"蒼穹獅鷲",grade:"傳說",cost:80000,atk:.11,hp:.10,spd:.09},
 {key:"unicorn",icon:"🦄",name:"星界獨角獸",grade:"神話",cost:200000,atk:.16,hp:.14,spd:.12}
];
var st={imprint:{},stones:0,mounts:{},mountWorn:null,clanPoints:0,claimed:{},daily:""};
try{var raw=localStorage.getItem(KEY);if(raw){var d=JSON.parse(raw);if(d&&typeof d==="object")st=d;}}catch(e){}
st.imprint=st.imprint||{};st.mounts=st.mounts||{};st.claimed=st.claimed||{};
st.stones=Math.max(0,Math.floor(Number(st.stones)||0));
st.clanPoints=Math.max(0,Math.floor(Number(st.clanPoints)||0));
IMPRINTS.forEach(function(r){st.imprint[r.key]=Math.max(0,Math.min(10,Math.floor(Number(st.imprint[r.key])||0)));});
function save(){try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}
  try{if(typeof autoSaveAll==="function")autoSaveAll("天堂W系統",true);}catch(e){}}
function clanLv(){return Math.min(10,Math.floor(st.clanPoints/100));}
function mountOf(key){for(var i=0;i<MOUNTS.length;i++)if(MOUNTS[i].key===key)return MOUNTS[i];return null;}
function bonus(){var b={atk:0,hp:0,def:0,crit:0,spd:0};
  IMPRINTS.forEach(function(r){var lv=st.imprint[r.key]||0;
    b.atk+=lv*r.atk;b.hp+=lv*r.hp;b.def+=lv*r.def;b.crit+=lv*r.crit;b.spd+=lv*r.spd;});
  var owned=0;MOUNTS.forEach(function(m){if(st.mounts[m.key])owned++;});
  b.atk+=owned*.005;b.hp+=owned*.005; /* 坐騎收藏登錄：每隻攻擊/生命 +0.5% */
  var worn=mountOf(st.mountWorn);
  if(worn&&st.mounts[worn.key]){b.atk+=worn.atk;b.hp+=worn.hp;b.spd+=worn.spd;}
  b.atk+=clanLv()*.01;b.hp+=clanLv()*.01; /* 血盟技能：每級攻擊/生命 +1% */
  return b;}
function applyBonus(){window.W_BONUS=bonus();
  try{if(typeof player!=="undefined"&&player&&typeof recalcStats==="function")recalcStats(player);}catch(e){}
  try{if(typeof updateHUD==="function")updateHUD(true);}catch(e){}}
function gold(){try{return (typeof joined!=="undefined"&&joined&&player)?(player.gold||0):((playerSave&&playerSave.gold)||0);}catch(e){return 0;}}
function addGold(n){try{
    if(typeof joined!=="undefined"&&joined&&player){player.gold=(player.gold||0)+n;if(playerSave)playerSave.gold=player.gold;}
    else if(playerSave)playerSave.gold=(playerSave.gold||0)+n;
  }catch(e){}}
function spend(n){if(gold()<n)return false;addGold(-n);return true;}
function runes(){try{if(window.__cardRunes)return window.__cardRunes.balance();
  var d=JSON.parse(localStorage.getItem("lineage-siege-permanent-v1")||"{}");
  return Math.max(0,Math.floor(Number(d.runes)||0));}catch(e){return 0;}}
function spendRunes(n){try{if(window.__cardRunes)return window.__cardRunes.spend(n);
  if(runes()<n)return false;
  var d=JSON.parse(localStorage.getItem("lineage-siege-permanent-v1")||"{}");
  d.runes=runes()-n;d.updatedAt=Date.now();
  localStorage.setItem("lineage-siege-permanent-v1",JSON.stringify(d));
  if(typeof updateHUD==="function")updateHUD(true);return true;}catch(e){return false;}}
function today(){var d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();}
function achievements(){
  var kills=0,wins=0,caps=0,level=1,unique=0,craft=0;
  try{if(typeof myCareer!=="undefined"&&myCareer){kills=myCareer.kills||0;wins=myCareer.wins||0;caps=myCareer.captures||0;}}catch(e){}
  try{level=(typeof joined!=="undefined"&&joined&&player)?(player.level||1):((playerSave&&playerSave.level)||1);}catch(e){}
  try{if(window.LW_SYNC)unique=window.LW_SYNC.summary().unique||0;}catch(e){}
  try{if(window.LM_CRAFT){var c=window.LM_CRAFT.get();craft=(c.weapon||0)+(c.armor||0)+(c.emblem||0);}}catch(e){}
  return[
   {key:"kill10",name:"討伐入門",desc:"累計擊殺 10 名敵人",cur:kills,goal:10,reward:1000},
   {key:"kill100",name:"戰場老兵",desc:"累計擊殺 100 名敵人",cur:kills,goal:100,reward:5000},
   {key:"win1",name:"首場勝利",desc:"累計勝場 1 場",cur:wins,goal:1,reward:2000},
   {key:"cap1",name:"奪冠者",desc:"累計奪冠 1 次",cur:caps,goal:1,reward:3000},
   {key:"lv50",name:"半百強者",desc:"角色達到 Lv.50",cur:level,goal:50,reward:5000},
   {key:"lv100",name:"巔峰君主",desc:"角色達到 Lv.100",cur:level,goal:100,reward:20000},
   {key:"collect12",name:"收藏家",desc:"變身卡／娃娃收藏 12 種",cur:unique,goal:12,reward:4000},
   {key:"craft10",name:"名匠之路",desc:"天堂M製作合計 10 級",cur:craft,goal:10,reward:4000}
  ];}
/* ---------- 操作 ---------- */
var panel=null,msgEl=null,bodyEl=null,goldEl=null,tab="imprint";
function msg(t){if(msgEl)msgEl.innerHTML=t||"";}
function done(t){save();applyBonus();render();msg(t);
  try{if(typeof sfx==="function"&&typeof player!=="undefined"&&player)sfx("ui",player.x,player.y,1);}catch(e){}}
function craftStones(count,payRunes){
  var cost=count===10?2700:300,runeCost=count===10?27:3;
  if(payRunes){if(!spendRunes(runeCost)){msg("💎 符元不足！製作刻印石 ×"+count+" 需要 "+runeCost+" 顆，目前持有 "+runes()+" 顆。");return;}}
  else if(!spend(cost)){msg("🪙 金幣不足！製作刻印石 ×"+count+" 需要 "+cost+" 金幣，目前 "+gold()+"。");return;}
  st.stones+=count;done("🔮 刻印石製作完成 ×"+count+"，目前持有 "+st.stones+" 顆。");}
function upgradeImprint(key){
  var r=null;IMPRINTS.forEach(function(x){if(x.key===key)r=x;});if(!r)return;
  var lv=st.imprint[key]||0;
  if(lv>=10){msg(r.icon+r.name+"已滿級 Lv.10。");return;}
  var cost=500*(lv+1);
  if(st.stones<1){msg("🔮 刻印石不足！先在上方製作刻印石（300 金幣或 3 符元一顆）。");return;}
  if(!spend(cost)){msg("🪙 金幣不足！"+r.name+" 升 Lv."+(lv+1)+" 需要 "+cost+" 金幣，目前 "+gold()+"。");return;}
  st.stones--;st.imprint[key]=lv+1;
  done("✨ "+r.icon+r.name+" 升到 Lv."+(lv+1)+"（"+r.desc+"），已套用到角色。");}
function buyMount(key,payRunes){
  var m=mountOf(key);if(!m)return;
  if(st.mounts[key]){st.mountWorn=(st.mountWorn===key?null:key);
    done(st.mountWorn?("🐎 已騎乘【"+m.grade+"】"+m.icon+m.name+"，移速與攻防加成已套用。"):("已下馬，"+m.name+" 回到收藏。"));return;}
  var runeCost=Math.ceil(m.cost/100);
  if(payRunes){if(!spendRunes(runeCost)){msg("💎 符元不足！"+m.name+" 需要 "+runeCost+" 顆符元，目前持有 "+runes()+" 顆。");return;}}
  else if(!spend(m.cost)){msg("🪙 金幣不足！"+m.name+" 需要 "+m.cost+" 金幣，目前 "+gold()+" — 也可用 "+runeCost+" 顆符元購買。");return;}
  st.mounts[key]=1;st.mountWorn=key;
  done("🎉 獲得坐騎【"+m.grade+"】"+m.icon+m.name+" 並自動騎乘！收藏登錄攻擊/生命 +0.5%，騎乘再加攻擊 +"+Math.round(m.atk*100)+"%／生命 +"+Math.round(m.hp*100)+"%／移速 +"+Math.round(m.spd*100)+"%。");}
function donate(amount){
  if(clanLv()>=10){msg("🏅 血盟技能已滿級 Lv.10。");return;}
  if(!spend(amount)){msg("🪙 金幣不足！捐獻需要 "+amount+" 金幣，目前 "+gold()+"。");return;}
  var before=clanLv();st.clanPoints+=Math.floor(amount/100);
  done("🏅 血盟捐獻 "+amount+" 金幣，血盟點數 "+st.clanPoints+"／1000"+(clanLv()>before?("，血盟技能升到 Lv."+clanLv()+"！全盟攻擊/生命 +"+clanLv()+"%。"):"。"));}
function claimDaily(){
  if(st.daily===today()){msg("🎁 今日補給已領取，明天再來。");return;}
  st.daily=today();addGold(500);
  try{if(typeof joined!=="undefined"&&joined&&typeof potions!=="undefined")potions=Math.min(999,potions+20);}catch(e){}
  done("🎁 每日補給領取成功：金幣 +500"+((typeof joined!=="undefined"&&joined)?"、藥水 +20 瓶":"（進場後藥水照常補給）")+"。");}
function claimAch(key){
  var a=null;achievements().forEach(function(x){if(x.key===key)a=x;});if(!a)return;
  if(st.claimed[key]){msg("🏆 成就「"+a.name+"」獎勵已領取。");return;}
  if(a.cur<a.goal){msg("🏆 成就「"+a.name+"」尚未達成（"+a.cur+"／"+a.goal+"）。");return;}
  st.claimed[key]=1;addGold(a.reward);
  done("🏆 成就達成「"+a.name+"」！獎勵金幣 +"+a.reward+"。");}
/* ---------- 面板 ---------- */
function esc(t){return String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;");}
function pct(v){return (v*100).toFixed(v*100%1?1:0)+"%";}
function rowHtml(icon,title,sub,btnHtml){
  return '<div style="display:flex;align-items:center;gap:10px;background:linear-gradient(180deg,rgba(38,34,36,.92),rgba(12,10,11,.95));border:1px solid rgba(150,116,62,.7);padding:10px;margin-top:8px">'
   +'<div style="font-size:26px;flex:none">'+icon+'</div>'
   +'<div style="flex:1;min-width:0;text-align:left"><b style="color:#ffe9a8">'+title+'</b><br><small style="color:#b3a37e;line-height:1.55">'+sub+'</small></div>'
   +'<div style="flex:none;display:flex;flex-direction:column;gap:6px">'+btnHtml+'</div></div>';}
function btn(attr,label,disabled){
  return '<button type="button" '+attr+(disabled?" disabled":"")+' style="min-height:44px;padding:8px 12px;font-family:inherit;font-weight:900;color:#ffe9a8;background:linear-gradient(180deg,#6d141c,#38090e);border:1px solid #c9a44a;cursor:pointer;touch-action:manipulation;opacity:'+(disabled?".45":"1")+'">'+label+'</button>';}
function render(){if(!panel)return;var b=bonus();
  goldEl.textContent="🪙 金幣 "+gold()+" · 💎 符元 "+runes()+" 顆 · 🔮 刻印石 "+st.stones
   +" · 天堂W總加成 攻擊 +"+pct(b.atk)+"／生命 +"+pct(b.hp)+"／防禦 +"+pct(b.def)+"／暴擊 +"+pct(b.crit)+"／移速 +"+pct(b.spd)+"（已套用到角色）";
  panel.querySelectorAll("[data-wtab]").forEach(function(x){
    var on=x.getAttribute("data-wtab")===tab;
    x.style.background=on?"linear-gradient(180deg,#b91c1c,#7f1d1d)":"linear-gradient(180deg,#2b2118,#120d0a)";
    x.setAttribute("aria-pressed",on?"true":"false");});
  var h="";
  if(tab==="imprint"){
    h='<p style="margin:4px 0;font-size:12.5px;color:#cbb98d;line-height:1.6;text-align:left">靈魂刻印六系各 Lv.10，升級消耗刻印石 ×1＋金幣（500×目標等級），永久保留、跨輪不消失。</p>'
     +'<div style="display:flex;flex-wrap:wrap;gap:6px">'
     +btn('data-stone="1"',"🔮 製作刻印石 ×1<br><small>300 金幣</small>",gold()<300)
     +btn('data-stone="10"',"🔮 製作 ×10<br><small>2700 金幣</small>",gold()<2700)
     +btn('data-stone-rune="1"',"💎 符元製作 ×1<br><small>3 顆</small>",runes()<3)
     +btn('data-stone-rune="10"',"💎 符元製作 ×10<br><small>27 顆</small>",runes()<27)
     +'</div>'
     +IMPRINTS.map(function(r){var lv=st.imprint[r.key]||0,full=lv>=10,cost=500*(lv+1);
       return rowHtml(r.icon,esc(r.name)+' <span style="color:#cbb98d">Lv.'+lv+'/10</span>',
         esc(r.desc)+(full?" · 已滿級":" · 下一級需刻印石 ×1＋"+cost+" 金幣"),
         btn('data-imprint="'+r.key+'"',full?"已滿級":"✨ 刻印升級",full||st.stones<1||gold()<cost));}).join("");
  }else if(tab==="mount"){
    h='<p style="margin:4px 0;font-size:12.5px;color:#cbb98d;line-height:1.6;text-align:left">坐騎收藏登錄每隻攻擊/生命 +0.5%，騎乘中的坐騎再加攻防與移速；點已擁有坐騎可騎乘／下馬。可用金幣或符元（1符元=100金幣）購買，永久收藏。</p>'
     +MOUNTS.map(function(m){var owned=!!st.mounts[m.key],worn=st.mountWorn===m.key;
       var sub="【"+m.grade+"】騎乘 攻擊 +"+pct(m.atk)+"／生命 +"+pct(m.hp)+"／移速 +"+pct(m.spd)
         +(owned?(worn?" · 騎乘中":" · 已收藏，點騎乘"):" · "+m.cost+" 金幣 或 "+Math.ceil(m.cost/100)+" 符元");
       var btns=owned?btn('data-mount="'+m.key+'"',worn?"下馬":"🐎 騎乘",false)
         :btn('data-mount="'+m.key+'"',m.cost+" 金幣",gold()<m.cost)
          +btn('data-mount-rune="'+m.key+'"',Math.ceil(m.cost/100)+" 符元",runes()<Math.ceil(m.cost/100));
       return rowHtml(m.icon,esc(m.name),esc(sub),btns);}).join("");
  }else if(tab==="clan"){
    var lv=clanLv();
    h='<p style="margin:4px 0;font-size:12.5px;color:#cbb98d;line-height:1.6;text-align:left">血盟捐獻：每 100 金幣得 1 點，累計 100 點升 1 級（上限 Lv.10），血盟技能每級攻擊/生命 +1%，永久保留。</p>'
     +rowHtml("🏅","血盟技能 Lv."+lv+"/10",
       "血盟點數 "+st.clanPoints+"／1000 · 目前攻擊/生命 +"+lv+"%"+(lv>=10?" · 已滿級":" · 距下一級 "+(100-(st.clanPoints%100))+" 點"),
       btn('data-donate="1000"',"捐獻 1000 金幣<br><small>+10 點</small>",lv>=10||gold()<1000)
       +btn('data-donate="5000"',"捐獻 5000 金幣<br><small>+50 點</small>",lv>=10||gold()<5000))
     +["Lv.1 盟軍戰意：攻擊/生命 +1%","Lv.3 盟軍守護：攻擊/生命 +3%","Lv.5 盟軍疾行：攻擊/生命 +5%",
       "Lv.7 盟軍狂潮：攻擊/生命 +7%","Lv.10 盟軍霸權：攻擊/生命 +10%"].map(function(s){
       var need=parseInt(s.slice(3),10);
       return rowHtml(lv>=need?"✅":"🔒",esc(s.split("：")[0]),esc(s.split("：")[1])+(lv>=need?" · 已啟用":" · 尚未啟用"),"");}).join("");
  }else{
    var dailyDone=st.daily===today();
    h='<p style="margin:4px 0;font-size:12.5px;color:#cbb98d;line-height:1.6;text-align:left">討伐成就依累計戰績、等級與收藏判定，達成領金幣獎勵（每項一次）；每日補給每天領一次。</p>'
     +rowHtml("🎁","每日補給",dailyDone?"今日已領取，明天再來":"金幣 +500、藥水 +20 瓶",
       btn('data-daily="1"',dailyDone?"已領取":"🎁 領取補給",dailyDone))
     +achievements().map(function(a){var got=!!st.claimed[a.key],ok=a.cur>=a.goal;
       return rowHtml(got?"✅":ok?"🏆":"🎯",esc(a.name),
         esc(a.desc)+" · 進度 "+Math.min(a.cur,a.goal)+"／"+a.goal+" · 獎勵 "+a.reward+" 金幣"+(got?" · 已領取":""),
         btn('data-ach="'+a.key+'"',got?"已領取":ok?"🏆 領獎勵":"未達成",got||!ok));}).join("");
  }
  bodyEl.innerHTML=h;}
function build(){if(panel)return;
  panel=document.createElement("div");panel.id="wsysPanel";
  panel.setAttribute("role","dialog");panel.setAttribute("aria-label","天堂W系統：靈魂刻印、坐騎收藏、血盟技能、討伐成就");
  panel.style.cssText="position:fixed;inset:0;z-index:12600;display:none;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;background:rgba(3,3,5,.78);pointer-events:auto";
  panel.innerHTML='<div style="width:min(640px,96vw);max-height:92svh;overflow-y:auto;touch-action:pan-y;background:linear-gradient(180deg,rgba(26,24,26,.98),rgba(8,7,9,.98));border:1px solid #96743e;outline:1px solid #000;padding:16px 16px calc(16px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));color:#e8dcc3;box-shadow:0 24px 70px rgba(0,0,0,.85)">'
   +'<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b style="font-size:19px;color:#ffe9a8;letter-spacing:2px">⚔️ 天堂W系統</b>'
   +'<button type="button" id="wsysClose" aria-label="關閉天堂W系統" style="min-width:44px;min-height:44px;font-size:18px;font-weight:900;background:#2b2118;color:#ffe9a8;border:1px solid #c9a44a;cursor:pointer;touch-action:manipulation">✕</button></div>'
   +'<p style="margin:6px 0 2px;font-size:12.5px;color:#cbb98d;line-height:1.6;text-align:left">靈魂刻印 · 坐騎收藏 · 血盟捐獻技能 · 討伐成就與每日補給 — 永久收藏、跨輪保留，加成實際套用到角色（X 鍵開關）。</p>'
   +'<div id="wsysGold" style="font-weight:900;color:#ffd75e;font-size:13px;margin:6px 0;line-height:1.6;text-align:left"></div>'
   +'<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">'
   +[["imprint","🔮 靈魂刻印"],["mount","🐎 坐騎"],["clan","🏅 血盟技能"],["ach","🏆 討伐成就"]].map(function(t){
     return '<button type="button" data-wtab="'+t[0]+'" aria-pressed="false" style="flex:1 1 120px;min-height:44px;padding:8px 6px;font-family:inherit;font-weight:900;color:#ffe9a8;border:1px solid #c9a44a;cursor:pointer;touch-action:manipulation">'+t[1]+'</button>';}).join("")
   +'</div>'
   +'<div id="wsysMsg" role="status" style="min-height:20px;font-weight:900;font-size:13px;color:#ffd75e;line-height:1.55;text-align:left"></div>'
   +'<div id="wsysBody"></div></div>';
  document.body.appendChild(panel);
  msgEl=panel.querySelector("#wsysMsg");bodyEl=panel.querySelector("#wsysBody");goldEl=panel.querySelector("#wsysGold");
  panel.addEventListener("pointerdown",function(ev){ev.stopPropagation();});
  panel.addEventListener("click",function(ev){var t=ev.target;
    if(t===panel||t.id==="wsysClose"){close();return;}
    var b=t.closest&&t.closest("button");if(!b||b.disabled)return;
    if(b.hasAttribute("data-wtab")){tab=b.getAttribute("data-wtab");msg("");render();}
    else if(b.hasAttribute("data-stone"))craftStones(+b.getAttribute("data-stone"),false);
    else if(b.hasAttribute("data-stone-rune"))craftStones(+b.getAttribute("data-stone-rune"),true);
    else if(b.hasAttribute("data-imprint"))upgradeImprint(b.getAttribute("data-imprint"));
    else if(b.hasAttribute("data-mount"))buyMount(b.getAttribute("data-mount"),false);
    else if(b.hasAttribute("data-mount-rune"))buyMount(b.getAttribute("data-mount-rune"),true);
    else if(b.hasAttribute("data-donate"))donate(+b.getAttribute("data-donate"));
    else if(b.hasAttribute("data-daily"))claimDaily();
    else if(b.hasAttribute("data-ach"))claimAch(b.getAttribute("data-ach"));});
  function hook(){var mmo=document.getElementById("mmoMenu");
    if(mmo&&!document.getElementById("wsysBtn")){var b=document.createElement("button");b.type="button";b.id="wsysBtn";
      b.textContent="⚔️ W系統";b.title="天堂W系統：靈魂刻印／坐騎收藏／血盟技能／討伐成就（X 鍵）";
      b.addEventListener("click",open);b.addEventListener("pointerdown",function(ev){ev.stopPropagation();});
      mmo.appendChild(b);}
    var row=document.querySelector("#winWait .setRow");
    if(row&&!document.getElementById("wsysLobbyBtn")){var b2=document.createElement("button");b2.type="button";b2.id="wsysLobbyBtn";b2.className="setBtn";
      b2.textContent="⚔️ 天堂W系統（刻印／坐騎／血盟／成就）";b2.addEventListener("click",open);row.appendChild(b2);}}
  hook();setTimeout(hook,1200);setTimeout(hook,3500);
  document.addEventListener("keydown",function(ev){
    if(/input|textarea/i.test(document.activeElement&&document.activeElement.tagName||""))return;
    if(ev.key&&ev.key.toLowerCase()==="x"&&!ev.repeat){
      if(panel.style.display==="flex")close();else open();}
    if(ev.key==="Escape"&&panel.style.display==="flex")close();});}
function open(){if(!panel)build();
  if(window.__closeOtherModals)window.__closeOtherModals("wsys");
  if(window.__modalReturnSave)window.__modalReturnSave();
  panel.style.display="flex";msg("");render();}
function close(){if(panel)panel.style.display="none";
  if(window.__modalReturnRestore)window.__modalReturnRestore();}
applyBonus();
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",build);else build();
window.WSYS_OPEN=open;
window.W_SYSTEMS={get:function(){return JSON.parse(JSON.stringify(st));},bonus:bonus,clanLv:clanLv};
})();
