/* game-gm.js：由 index.html 抽出並以 defer 載入，登入第一關先顯示、主程式隨後解析，避免黑屏。內容與抽出前逐字相同。 */

(function(){
"use strict";
/* 線上GM補完模組：補上原本缺少的每日任務、每日簽到、成就與稱號、戰力／血盟排行榜、
   新手引導、連殺播報、回歸報告、操作說明與全域錯誤守護。只讀取既有遊戲狀態、
   獎勵走既有 gainGold／playerSave，不改動核心玩法與平衡。 */
var KEY="lineageW_honor_v1";
var _todayCache={min:-1,val:""};
function todayTW(){var min=Math.floor(Date.now()/60000); /* 日期每分鐘才重算，不每秒做 locale 格式化 */
  if(_todayCache.min===min)return _todayCache.val;
  var v;try{v=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Taipei"});}
  catch(e){var d=new Date();v=d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);}
  _todayCache={min:min,val:v};return v;}
function yesterdayTW(){var p=todayTW().split("-"),d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2])-864e5);
  return d.getUTCFullYear()+"-"+("0"+(d.getUTCMonth()+1)).slice(-2)+"-"+("0"+d.getUTCDate()).slice(-2);}
function weekKeyTW(){var p=todayTW().split("-"),d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));
  var dow=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-dow); /* 週一為一週開始 */
  return d.getUTCFullYear()+"-"+("0"+(d.getUTCMonth()+1)).slice(-2)+"-"+("0"+d.getUTCDate()).slice(-2);}
function monthKeyTW(){return todayTW().slice(0,7);}
var st={day:todayTW(),daily:{mob:0,pk:0,gold:0,play:0,matches:0},claimedDaily:{},claimedAch:{},
  week:weekKeyTW(),weekly:{mob:0,pk:0,gold:0,play:0,matches:0},claimedWeekly:{},
  month:monthKeyTW(),monthly:{mob:0,pk:0,gold:0,play:0,matches:0},claimedMonthly:{},
  signDay:"",signStreak:0,lastSeen:0,bestStreak:0,guide:{},guideClaimed:false,guideToast:false};
try{var raw=localStorage.getItem(KEY);if(raw){var d=JSON.parse(raw);
  if(d&&typeof d==="object"){for(var k in st)if(d[k]!==undefined)st[k]=d[k];}}}catch(e){}
st.daily=st.daily||{};st.claimedDaily=st.claimedDaily||{};st.claimedAch=st.claimedAch||{};st.guide=st.guide||{};
st.weekly=st.weekly||{};st.claimedWeekly=st.claimedWeekly||{};
st.monthly=st.monthly||{};st.claimedMonthly=st.claimedMonthly||{};
var _rollMin=-1;
function rollDay(){var min=Math.floor(Date.now()/60000);
  if(_rollMin===min)return;_rollMin=min; /* 同一分鐘不重算日/週/月 */
  var t=todayTW();if(st.day!==t){st.day=t;
  st.daily={mob:0,pk:0,gold:0,play:0,matches:0};st.claimedDaily={};}
  var w=weekKeyTW();if(st.week!==w){st.week=w;
    st.weekly={mob:0,pk:0,gold:0,play:0,matches:0};st.claimedWeekly={};}
  var m=monthKeyTW();if(st.month!==m){st.month=m;
    st.monthly={mob:0,pk:0,gold:0,play:0,matches:0};st.claimedMonthly={};}}
rollDay();
var prevLastSeen=st.lastSeen||0; /* 回歸報告用：必須在 tick 更新 lastSeen 前記下 */
function save(){try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function num(v){return Math.max(0,Math.floor(Number(v)||0));}
function myGold(){if(typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player)return num(player.gold);
  return (typeof playerSave!=="undefined"&&playerSave)?num(playerSave.gold):0;}
function myProg(){if(typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player)return player;
  return (typeof playerSave!=="undefined"&&playerSave)?playerSave:{level:1,rebirth:0,loop:0};}
var lastGold=null;
function grant(n,label){ /* 獎勵金幣：走既有管道，跨輪保留並自動存檔 */
  if(typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player&&typeof gainGold==="function")
    gainGold(player,n,label);
  else if(typeof playerSave!=="undefined"&&playerSave){playerSave.gold=num(playerSave.gold)+n;
    if(typeof saveProgress==="function")saveProgress(false);}
  lastGold=myGold(); /* 自己發的獎勵不算進「今日賺金幣」任務 */
}
/* ---------- 每日任務定義 ---------- */
var DAILY=[
 {id:"sign",ic:"📅",name:"每日簽到",desc:"每天登入亞丁大陸領取補給，連續簽到獎勵更多",need:1,unit:"次",
  val:function(){return 1;}, /* 簽到隨時可領，領過以 claimedDaily 擋 */
  reward:function(){var s=(st.signDay===yesterdayTW()?num(st.signStreak):0)+1;
    return 200+Math.min(s,7)*50;},
  extra:function(){var s=(st.signDay===yesterdayTW()?num(st.signStreak):0)+1;
    return st.signDay===st.day?("已連續簽到 "+num(st.signStreak)+" 天"):("領取後連續 "+s+" 天");}},
 {id:"mob30",ic:"🐺",name:"野外狩獵",desc:"今日擊殺怪物 30 隻",need:30,unit:"隻",
  val:function(){return num(st.daily.mob);},reward:function(){return 300;}},
 {id:"mob100",ic:"👹",name:"獵場清剿",desc:"今日擊殺怪物 100 隻",need:100,unit:"隻",
  val:function(){return num(st.daily.mob);},reward:function(){return 800;}},
 {id:"pk3",ic:"⚔️",name:"血盟交鋒",desc:"今日擊殺敵對血盟玩家 3 名",need:3,unit:"名",
  val:function(){return num(st.daily.pk);},reward:function(){return 500;}},
 {id:"pk10",ic:"🩸",name:"戰場修羅",desc:"今日擊殺敵對血盟玩家 10 名",need:10,unit:"名",
  val:function(){return num(st.daily.pk);},reward:function(){return 1500;}},
 {id:"gold1000",ic:"🪙",name:"戰利品",desc:"今日賺取金幣 1,000",need:1000,unit:"金",
  val:function(){return num(st.daily.gold);},reward:function(){return 300;}},
 {id:"gold5000",ic:"💰",name:"富甲一方",desc:"今日賺取金幣 5,000",need:5000,unit:"金",
  val:function(){return num(st.daily.gold);},reward:function(){return 1200;}},
 {id:"play10",ic:"⏳",name:"駐守亞丁",desc:"今日在戰場遊玩 10 分鐘",need:600,unit:"秒",
  val:function(){return num(st.daily.play);},reward:function(){return 400;},
  fmt:function(v){return Math.floor(v/60)+" 分 "+(v%60)+" 秒";}},
 {id:"match1",ic:"🏰",name:"攻城一日",desc:"今日完成 1 場攻城戰",need:1,unit:"場",
  val:function(){return num(st.daily.matches);},reward:function(){return 600;}}
];
/* ---------- 週任務／月任務（台灣時間週一／每月1日重置） ---------- */
function periodQuests(period,scale,label){
  function v(k){return function(){return num(st[period][k]);};}
  function fmtPlay(x){return Math.floor(x/60)+" 分";}
  return [
   {id:"mobA",ic:"🐺",name:label+"狩獵",desc:label+"擊殺怪物 "+(150*scale).toLocaleString()+" 隻",need:150*scale,unit:"隻",val:v("mob"),reward:function(){return 1500*scale;}},
   {id:"mobB",ic:"👹",name:label+"獵場霸主",desc:label+"擊殺怪物 "+(500*scale).toLocaleString()+" 隻",need:500*scale,unit:"隻",val:v("mob"),reward:function(){return 4500*scale;}},
   {id:"pkA",ic:"⚔️",name:label+"血盟交鋒",desc:label+"擊殺敵對血盟玩家 "+(15*scale)+" 名",need:15*scale,unit:"名",val:v("pk"),reward:function(){return 2500*scale;}},
   {id:"pkB",ic:"🩸",name:label+"戰場修羅",desc:label+"擊殺敵對血盟玩家 "+(50*scale)+" 名",need:50*scale,unit:"名",val:v("pk"),reward:function(){return 8000*scale;}},
   {id:"goldA",ic:"🪙",name:label+"戰利品",desc:label+"賺取金幣 "+(8000*scale).toLocaleString(),need:8000*scale,unit:"金",val:v("gold"),reward:function(){return 2000*scale;}},
   {id:"goldB",ic:"💰",name:label+"富甲一方",desc:label+"賺取金幣 "+(30000*scale).toLocaleString(),need:30000*scale,unit:"金",val:v("gold"),reward:function(){return 7000*scale;}},
   {id:"playA",ic:"⏳",name:label+"駐守亞丁",desc:label+"在戰場遊玩 "+(60*scale)+" 分鐘",need:3600*scale,unit:"秒",val:v("play"),reward:function(){return 2500*scale;},fmt:fmtPlay},
   {id:"matchA",ic:"🏰",name:label+"攻城老將",desc:label+"完成 "+(7*scale)+" 場攻城戰",need:7*scale,unit:"場",val:v("matches"),reward:function(){return 3500*scale;}},
   {id:"matchB",ic:"👑",name:label+"攻城傳奇",desc:label+"完成 "+(20*scale)+" 場攻城戰",need:20*scale,unit:"場",val:v("matches"),reward:function(){return 10000*scale;}}
  ];
}
var WEEKLY=periodQuests("weekly",1,"本週");
var MONTHLY=periodQuests("monthly",4,"本月");
/* ---------- 成就定義（讀既有累計戰績／等級／劇情／收藏） ---------- */
var _storyCache={at:0,val:0},_lwCache={at:0,val:{}};
function storyDone(){var now=Date.now(); /* 存檔解析快取2秒，不每秒讀 localStorage */
  if(now-_storyCache.at<2000)return _storyCache.val;
  var v=0;try{var s=JSON.parse(localStorage.getItem("redLionStoryV1")||"null");
    v=s&&Array.isArray(s.done)?s.done.filter(Boolean).length:0;}catch(e){}
  _storyCache={at:now,val:v};return v;}
function lwState(){var now=Date.now();
  if(now-_lwCache.at<2000)return _lwCache.val;
  var v={};try{v=JSON.parse(localStorage.getItem("lineageW_systems_v1")||"null")||{};}catch(e){}
  _lwCache={at:now,val:v};return v;}
function collectCount(){var s=lwState();
  return Object.keys(s.cards||{}).length+Object.keys(s.dolls||{}).length;}
function careerVal(k){var v=(typeof myCareer!=="undefined"&&myCareer)?num(myCareer[k]):0;
  if(k==="kills"&&typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player)
    v+=num(player.kills); /* 本輪擊殺結算前也算 */
  return v;}
var ACH=[
 {id:"m1",ic:"🌱",name:"初入亞丁",desc:"完成 1 場攻城戰",need:1,val:function(){return careerVal("matches");},reward:300},
 {id:"m10",ic:"🛡️",name:"血盟老兵",desc:"完成 10 場攻城戰",need:10,val:function(){return careerVal("matches");},reward:1000},
 {id:"m50",ic:"🏯",name:"百戰之軀",desc:"完成 50 場攻城戰",need:50,val:function(){return careerVal("matches");},reward:4000},
 {id:"w1",ic:"🏆",name:"初嘗勝利",desc:"贏得 1 場攻城戰",need:1,val:function(){return careerVal("wins");},reward:500},
 {id:"w10",ic:"👑",name:"常勝血盟",desc:"贏得 10 場攻城戰",need:10,val:function(){return careerVal("wins");},reward:2500},
 {id:"w50",ic:"🌟",name:"亞丁霸主",desc:"贏得 50 場攻城戰",need:50,val:function(){return careerVal("wins");},reward:10000},
 {id:"c1",ic:"♛",name:"摸到王冠",desc:"親手奪冠 1 次",need:1,val:function(){return careerVal("captures");},reward:1000},
 {id:"c10",ic:"♚",name:"王冠常客",desc:"親手奪冠 10 次",need:10,val:function(){return careerVal("captures");},reward:5000},
 {id:"k10",ic:"🗡️",name:"初露鋒芒",desc:"累計擊殺玩家 10 名",need:10,val:function(){return careerVal("kills");},reward:500},
 {id:"k100",ic:"⚔️",name:"血盟利刃",desc:"累計擊殺玩家 100 名",need:100,val:function(){return careerVal("kills");},reward:2500},
 {id:"k500",ic:"🩸",name:"亞丁修羅",desc:"累計擊殺玩家 500 名",need:500,val:function(){return careerVal("kills");},reward:10000},
 {id:"lv30",ic:"📈",name:"嶄露頭角",desc:"等級達到 Lv.30",need:30,val:function(){var p=myProg();
   return num(p.level)||1;},reward:500},
 {id:"lv60",ic:"🔥",name:"一方強者",desc:"等級達到 Lv.60",need:60,val:function(){var p=myProg();
   return num(p.level)||1;},reward:1500},
 {id:"lv100",ic:"🐉",name:"巔峰之境",desc:"等級達到 Lv.100",need:100,val:function(){var p=myProg();
   return num(p.level)||1;},reward:4000},
 {id:"lv150",ic:"🌟",name:"百五強者",desc:"等級達到 Lv.150（不再轉生，100級封頂）",need:150,val:function(){return num(myProg().level)||1;},reward:3000},
 {id:"lv200",ic:"👑",name:"滿級傳說",desc:"升到最高 Lv.100 封頂（不再轉生、不再循環）",need:200,val:function(){return num(myProg().level)||1;},reward:15000},
 {id:"g10k",ic:"🪙",name:"小有積蓄",desc:"持有金幣 10,000",need:10000,val:myGold,reward:800},
 {id:"g100k",ic:"💎",name:"富可敵國",desc:"持有金幣 100,000",need:100000,val:myGold,reward:6000},
 {id:"s1",ic:"🦁",name:"紅獅啟程",desc:"完成《紅獅傳說》第 1 章",need:1,val:storyDone,reward:500},
 {id:"s7",ic:"📖",name:"復國之路",desc:"完成《紅獅傳說》7 章",need:7,val:storyDone,reward:2000},
 {id:"s14",ic:"👑",name:"紅獅加冕",desc:"《紅獅傳說》14 章全破",need:14,val:storyDone,reward:8000},
 {id:"col12",ic:"🎴",name:"收藏家",desc:"變身卡／娃娃圖鑑登錄 12 種",need:12,val:collectCount,reward:1000},
 {id:"col24",ic:"🧸",name:"圖鑑大師",desc:"變身卡／娃娃圖鑑登錄 24 種",need:24,val:collectCount,reward:3000},
 {id:"col48",ic:"🌈",name:"全圖鑑制霸",desc:"變身卡／娃娃圖鑑 48 種全登錄",need:48,val:collectCount,reward:15000},
 {id:"enh7",ic:"🔨",name:"衝裝勇者",desc:"武士刀強化到 +7",need:7,val:function(){return num(lwState().plus);},reward:2000},
 {id:"enh9",ic:"✨",name:"+9閃",desc:"武士刀強化到 +9 閃",need:9,val:function(){return num(lwState().plus);},reward:8000},
 {id:"streak3",ic:"💥",name:"三連殺",desc:"20 秒內連續擊殺 3 名玩家",need:3,val:function(){return num(st.bestStreak);},reward:800},
 {id:"streak5",ic:"☄️",name:"五連殺",desc:"20 秒內連續擊殺 5 名玩家",need:5,val:function(){return num(st.bestStreak);},reward:2500},
 {id:"streak8",ic:"🌋",name:"無人能擋",desc:"20 秒內連續擊殺 8 名玩家",need:8,val:function(){return num(st.bestStreak);},reward:8000}
];
var TITLES=[[0,"無名旅人"],[3,"亞丁新兵"],[8,"血盟勇士"],[14,"攻城先鋒"],[20,"王冠守護者"],[26,"亞丁傳說"]];
function claimedAchCount(){return ACH.filter(function(a){return st.claimedAch[a.id];}).length;}
function myTitle(){var n=claimedAchCount(),t=TITLES[0][1];
  TITLES.forEach(function(x){if(n>=x[0])t=x[1];});return t;}
/* ---------- 新手引導 ---------- */
var GUIDE=[
 {id:"join",ic:"🚪",name:"選擇職業，進入戰場",desc:"在大廳點任一職業即可加入（換掉一個電腦位），玩家進來不用重置打怪時間、接續目前階段，一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人",
  done:function(){return !!st.guide.join||careerVal("matches")>0;}},
 {id:"hunt",ic:"🐺",name:"野外打怪升級",desc:"前 3 分鐘全自動打怪＋PK（野外音樂），經驗全血盟共享；按住畫面可浮現搖桿手動移動",
  done:function(){return num(st.daily.mob)>0||(num(myProg().level)||1)>1;}},
 {id:"shop",ic:"🛒",name:"逛商店或變身卡",desc:"B 鍵開商店買裝備學技能、G 鍵開變身卡／娃娃／強化",
  done:function(){return !!st.guide.shop;}},
 {id:"siege",ic:"🏰",name:"進入攻城階段",desc:"一般攻城 3 分鐘（有三名玩家變大攻城 5 分鐘）破外城左／右門（攻城音樂）、攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟兩邊站隊15對15）（其他血盟兩邊站隊15對15、兩城各八名弓手、十名步兵警衛（內城四名、外城六名）守城、失敗的一方會被步兵警衛出城追殺）；破門路線：外城左／右門→內城一門→打破中庭守護塔掉皇冠可奪，不需再殺君主",
  done:function(){return !!st.guide.siege||careerVal("matches")>0;}},
 {id:"finish",ic:"🏆",name:"完成一場攻城戰",desc:"結算後電腦自動開下一輪；等級每輪歸1級，金幣、符元、永久神武與符元裝跨輪保留，一般技能/裝備每輪歸0",
  done:function(){return careerVal("matches")>0;}},
 {id:"claim",ic:"🎁",name:"領取任務／成就獎勵",desc:"在本面板（K 鍵）領每日任務與成就金幣",
  done:function(){return Object.keys(st.claimedDaily).length>0||claimedAchCount()>0;}}
];
function guideAllDone(){return GUIDE.every(function(g){return g.done();});}
function claimableDaily(){rollDay();return DAILY.filter(function(q){
  return !st.claimedDaily[q.id]&&q.val()>=q.need;}).length;}
function claimableWeekly(){rollDay();return WEEKLY.filter(function(q){
  return !st.claimedWeekly[q.id]&&q.val()>=q.need;}).length;}
function claimableMonthly(){rollDay();return MONTHLY.filter(function(q){
  return !st.claimedMonthly[q.id]&&q.val()>=q.need;}).length;}
function claimableAch(){return ACH.filter(function(a){
  return !st.claimedAch[a.id]&&a.val()>=a.need;}).length;}
function claimableTotal(){return claimableDaily()+claimableWeekly()+claimableMonthly()+claimableAch()+
  ((guideAllDone()&&!st.guideClaimed)?1:0);}
/* ---------- 面板 UI ---------- */
var panel,bodyEl,msgEl,tab="daily",lastSig="";
function msg(html){if(msgEl)msgEl.innerHTML=html||"";}
function bar(v,need){var p=Math.max(0,Math.min(100,Math.round(v/need*100)));
  return '<div class="hnBar"><i style="width:'+p+'%"></i></div>';}
function questRow(q,claimed,reward,onClaim){
  var v=q.val(),done=v>=q.need;
  var prog=q.fmt?q.fmt(Math.min(v,q.need))+" / "+q.fmt(q.need)
    :Math.min(v,q.need).toLocaleString()+" / "+q.need.toLocaleString()+(q.unit?" "+q.unit:"");
  return '<div class="hnRow'+(done&&!claimed?" done":"")+'"><span class="ic">'+q.ic+'</span>'+
   '<span class="tx"><b>'+esc(q.name)+'</b>　<small style="display:inline">'+esc(q.desc)+
   (q.extra?" · "+esc(q.extra()):"")+'</small><small>進度 '+prog+'</small>'+bar(v,q.need)+'</span>'+
   (claimed?'<button type="button" class="hnBtn got" disabled>✅ 已領取</button>'
    :'<button type="button" class="hnBtn" data-claim="'+onClaim+'" '+(done?"":"disabled")+'>🪙 領 '+reward.toLocaleString()+'</button>')+
   '</div>';}
function rankHtml(){
  var h='<h2>⚔️ 本輪戰力排行榜（30 人即時）</h2>';
  if(typeof units!=="undefined"&&units&&units.length){
    var rows=units.slice().map(function(u){
      var pw=(typeof progTotal==="function"?progTotal(u):num(u.level))*10+
        num(u.kills)*30+num(u.mobKills)*2+num(u.equipScore);
      return{u:u,pw:pw};}).sort(function(a,b){return b.pw-a.pw;}).slice(0,10);
    var medals=["🥇","🥈","🥉"];
    h+=rows.map(function(r,i){var u=r.u;
      var clan=(typeof FACTIONS!=="undefined"&&FACTIONS[u.faction])?FACTIONS[u.faction].name:"";
      var cls=(typeof CLASSES!=="undefined"&&CLASSES[u.cls])?CLASSES[u.cls].name:"";
      var lv=(typeof progLabel==="function")?progLabel(u):("Lv."+u.level);
      return '<div class="hnRank'+(u.isPlayer?" me":"")+'"><span class="no">'+
        (medals[i]||(i+1))+'</span><span class="nm">'+esc(u.name)+(u.isPlayer?"（你）":"")+
        ' <small style="color:#b3a37e">'+esc(clan)+" · "+esc(cls)+" · "+esc(lv)+
        " · 擊殺 "+num(u.kills)+" · 打怪 "+num(u.mobKills)+'</small></span>'+
        '<span class="pw">戰力 '+r.pw.toLocaleString()+'</span></div>';}).join("");
  }else h+='<div class="hnNote">戰場載入中…</div>';
  h+='<h2>🛡️ 十血盟累計排行榜</h2>';
  if(typeof career!=="undefined"&&career&&typeof FACTIONS!=="undefined"){
    var idx=FACTIONS.map(function(f,i){return i;}).sort(function(a,b){
      return (num(career.wins[b])-num(career.wins[a]))||
             (num(career.captures[b])-num(career.captures[a]));});
    var medals2=["🥇","🥈","🥉"];
    h+=idx.map(function(i,r){var f=FACTIONS[i];
      var mine=(typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player&&player.faction===i);
      return '<div class="hnRank'+(mine?" me":"")+'"><span class="no">'+(medals2[r]||(r+1))+
        '</span><span class="nm">'+esc(f.icon||"")+" "+esc(f.name)+(mine?"（你）":"")+
        ((typeof crownHolder!=="undefined"&&crownHolder===i)?" 👑":"")+'</span>'+
        '<span class="pw">勝場 '+num(career.wins[i])+" · 奪冠 "+num(career.captures[i])+
        " · 擊殺 "+num(career.kills[i])+'</span></div>';}).join("");
  }
  return h+'<div class="hnNote">戰力＝總進度×10＋擊殺×30＋打怪×2＋裝備分，依本輪即時狀態計算；血盟榜為跨輪累計戰績。</div>';
}
function render(){
  if(!panel)return;
  var cd=claimableDaily(),cw=claimableWeekly(),cm=claimableMonthly(),ca=claimableAch();
  panel.querySelector(".hnTitle").innerHTML="🏅 稱號【"+esc(myTitle())+"】· 成就 "+
    claimedAchCount()+"／"+ACH.length+" · 🪙 金幣 "+myGold().toLocaleString()+
    (num(st.bestStreak)>=2?" · 💥 最高連殺 "+num(st.bestStreak):"");
  panel.querySelectorAll(".hnTab").forEach(function(b){
    var t=b.getAttribute("data-tab");b.classList.toggle("on",t===tab);
    var dot=b.querySelector(".dot");
    var n=t==="daily"?cd:t==="weekly"?cw:t==="monthly"?cm:t==="ach"?ca:t==="guide"?(guideAllDone()&&!st.guideClaimed?1:0):0;
    if(dot){dot.textContent=n;dot.style.display=n?"inline-block":"none";}});
  var h="";
  var claimAllBtn=panel.querySelector("#hnClaimAll");
  if(claimAllBtn){var ct=claimableTotal();
    claimAllBtn.disabled=ct<=0;
    claimAllBtn.textContent=ct>0?("🎁 一鍵領取全部獎勵（"+ct+" 份）"):"🎁 一鍵領取全部獎勵（目前無可領）";}
  if(tab==="daily"){
    h='<div class="hnNote" style="text-align:center">每日任務於台灣時間午夜重置，進度自動累計，獎勵金幣跨輪保留。</div>'+
      DAILY.map(function(q){return questRow(q,!!st.claimedDaily[q.id],q.reward(),"daily:"+q.id);}).join("");
  }else if(tab==="weekly"){
    h='<div class="hnNote" style="text-align:center">週任務於台灣時間每週一午夜重置（本週自 '+esc(st.week)+' 起），獎勵比日任務更豐厚。</div>'+
      WEEKLY.map(function(q){return questRow(q,!!st.claimedWeekly[q.id],q.reward(),"weekly:"+q.id);}).join("");
  }else if(tab==="monthly"){
    h='<div class="hnNote" style="text-align:center">月任務於台灣時間每月 1 日午夜重置（本月 '+esc(st.month)+'），獎勵最豐厚。</div>'+
      MONTHLY.map(function(q){return questRow(q,!!st.claimedMonthly[q.id],q.reward(),"monthly:"+q.id);}).join("");
  }else if(tab==="ach"){
    h='<div class="hnNote" style="text-align:center">成就達成後領取金幣並累積稱號：'+
      TITLES.map(function(t){return t[0]+" 個【"+t[1]+"】";}).join(" → ")+'。</div>'+
      ACH.map(function(a){return questRow(a,!!st.claimedAch[a.id],a.reward,"ach:"+a.id);}).join("");
  }else if(tab==="rank"){h=rankHtml();
  }else if(tab==="guide"){
    h='<div class="hnNote" style="text-align:center">新手引導會依你的實際遊玩自動打勾，全部完成可領 1,000 金幣。</div>'+
      GUIDE.map(function(g){var done=g.done();
        return '<div class="hnRow'+(done?" done":"")+'"><span class="ic">'+g.ic+'</span>'+
        '<span class="tx"><b>'+esc(g.name)+'</b><small>'+esc(g.desc)+'</small></span>'+
        '<span style="flex:none;font-weight:900;color:'+(done?"#4ade80":"#b3a37e")+'">'+
        (done?"✅ 完成":"○ 未完成")+'</span></div>';}).join("")+
      '<div class="hnRow"><span class="ic">🎁</span><span class="tx"><b>引導完成獎勵</b>'+
      '<small>六個步驟全部完成後領取</small></span>'+
      (st.guideClaimed?'<button type="button" class="hnBtn got" disabled>✅ 已領取</button>'
       :'<button type="button" class="hnBtn" data-claim="guide" '+(guideAllDone()?"":"disabled")+'>🪙 領 1,000</button>')+
      '</div>';
  }else{
    h='<h2>📣 線上GM公告</h2>'+
    '<div class="hnNote"><b>本次更新：主村在地圖正中央、路線也連著他（六村與南北兩城路線匯集主村）；南城艾爾摩城左右外城門兩個、內城門一個，要打破才能進，守護塔打破王冠掉地上可以撿；一般攻城時間三分鐘（兩台攻城車）、有三名玩家變大攻城五分鐘（四台攻城車）、電腦會自己打怪打人（主動索敵追打怪物與敵人）；改為六組（五人一組共30人）、六村十五獵場怪物30隻，六村固定弧形佈局離城門等距、用一切手段不LAG（怪物總數維持30隻、村莊守衛與商店NPC只畫鏡頭附近、像素/粒子/陰影/樹木預算下修、實例化凍結＋視錐剔除、怪物隔幀更新、防LAG更早介入、流暢後逐步恢復）、BUFF全隊共享（不限距離）、武器裝備附加固定能力值（同部位同品質固定：暴擊/閃避/移速/攻速/魔力，不再隨機）、一般攻城兩台攻城車、有三名玩家變大攻城四台攻城車、公頻所有人都看得到（真人訊息優先不被電腦彈幕擠掉、等待遞補也收到）、買商城的玩家得永久👑VVIP稱號、贊助玩家依累計符元從👑VIP1升級到VIP10（VIP等級難度增加十倍：累計10符元VIP1、累計500符元滿級）；角色照參考圖造型（紅髮銀甲君主、金髮玫瑰甲妖精、紫金法袍魔法師、粉髮重甲騎士、深紫長髮三叉爪黑暗妖精）、攻城隊伍一組五人共六組（30人）、修復本機不LAG與爆P（封包精簡＋興趣管理＋丟棄過期包）、本機記錄跟網頁版自動同步、AI影視開場畫面（血月攻城）＋網路免費授權素材、天堂經典版系統（血盟／盟屋／回捲／強化／守護塔奪冠）；玩家最高100級、50級開始難練；電腦最高100級、50級開始難練；主村連著主城一起隨機地圖，有盟屋可買了盟屋按回捲直接回主村；每輪只有金幣一直存在，其他裝備與設施歸0；外城三個門、內城兩個門打完進去打守護塔，王座旁邊是反王與魔女；野外音樂隨機、有攻城音樂、奪冠隊伍有奪冠音樂、音效用好聽的真實錄音；奪冠王族頭上金色大皇冠會旋轉；玩家進來不用重置打怪時間、接續目前階段，一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人。</b>另有暗黑光影、日週月任務一鍵領取、攻速跑速1.5倍、魔法欄20格、商店各職業魔法（十階/屬性/王族/騎士）、5人6組30人、村莊地圖隨機、只有主村買盟屋、唯一伺服器、每日簽到（連續獎勵遞增）、'+
    ACH.length+' 個成就與稱號、本輪戰力排行榜與十血盟累計排行榜、新手引導（完成領 1,000 金）、'+
    '連殺播報（雙殺／三連殺…）、回歸報告，以及錯誤守護（異常時提示修復、不再無聲黑屏）。'+
    '電腦 24H 自動循環、凌晨 05:00–06:00 自動維修、上線人數即時顯示、系統異常GM主動維修。</div>'+
    '<h2>⌨️ 操作說明</h2><div class="hnNote">'+
    '全自動戰鬥：攻擊／魔法／喝藥自動，不用按鍵；電腦血剩三分之一逃跑、玩家半血自動撤退回血（72%再戰）；按住畫面任意處浮現搖桿手動移動接管，放開恢復全自動。公頻喊「GM」找線上GM本人。'+
    'WASD 移動 · B 商店 · G 變身卡／娃娃／強化 · K 日週月任務一鍵領取／成就 · L 紅獅傳說劇情 · '+
    'U 玩家共創 · M 世界地圖 · T 變身 · H 回捲（奪城後回城）· C 回城 · / 對話彈幕 · Esc 選單。'+
    '右鍵／雙指拖動旋轉 3D 視角，滾輪／雙指縮放。</div>'+
    '<h2>🛠️ 進不去／卡住修復</h2><div class="hnNote">若畫面卡住或進不去，先按「清除對局快照重新載入」'+
    '（只清目前對局快照，金幣／裝備／成就進度全部保留；等級每輪歸1級），重新載入後會中途加入下一輪循環。</div>'+
    '<div class="hnRow"><span class="ic">🧹</span><span class="tx"><b>清除對局快照重新載入</b>'+
    '<small>保留全部進度，只重置目前對局</small></span>'+
    '<button type="button" class="hnBtn" data-act="repair">修復重進</button></div>'+
    '<div class="hnRow"><span class="ic">🔄</span><span class="tx"><b>重新載入遊戲</b>'+
    '<small>進度自動存檔，重新載入不會遺失</small></span>'+
    '<button type="button" class="hnBtn sub" data-act="reload">重新載入</button></div>';
  }
  var sc=bodyEl.scrollTop;bodyEl.innerHTML=h;bodyEl.scrollTop=sc;
}
function claim(kind,id){
  rollDay();
  if(kind==="daily"){
    var q=null;DAILY.forEach(function(x){if(x.id===id)q=x;});
    if(!q||st.claimedDaily[id]||q.val()<q.need)return;
    var reward=q.reward();
    if(id==="sign"){st.signStreak=(st.signDay===yesterdayTW()?num(st.signStreak):0)+1;
      st.signDay=st.day;}
    st.claimedDaily[id]=true;save();grant(reward,"每日任務："+q.name);
    msg("🎉 完成每日任務【"+esc(q.name)+"】，領取 🪙 "+reward.toLocaleString()+" 金幣！");
  }else if(kind==="weekly"||kind==="monthly"){
    var list=kind==="weekly"?WEEKLY:MONTHLY;
    var claimed=kind==="weekly"?st.claimedWeekly:st.claimedMonthly;
    var q2=null;list.forEach(function(x){if(x.id===id)q2=x;});
    if(!q2||claimed[id]||q2.val()<q2.need)return;
    var reward2=q2.reward();claimed[id]=true;save();
    grant(reward2,(kind==="weekly"?"週任務：":"月任務：")+q2.name);
    msg("🎉 完成"+(kind==="weekly"?"週":"月")+"任務【"+esc(q2.name)+"】，領取 🪙 "+reward2.toLocaleString()+" 金幣！");
  }else if(kind==="ach"){
    var a=null;ACH.forEach(function(x){if(x.id===id)a=x;});
    if(!a||st.claimedAch[id]||a.val()<a.need)return;
    st.claimedAch[id]=true;save();grant(a.reward,"成就："+a.name);
    msg("🏅 解鎖成就【"+esc(a.name)+"】，領取 🪙 "+a.reward.toLocaleString()+
        " 金幣！目前稱號【"+esc(myTitle())+"】");
    if(typeof announce==="function")announce("🏅 成就解鎖【"+a.name+"】",
      "稱號【"+myTitle()+"】· 成就 "+claimedAchCount()+"／"+ACH.length,false);
  }else if(kind==="guide"){
    if(st.guideClaimed||!guideAllDone())return;
    st.guideClaimed=true;save();grant(1000,"新手引導完成");
    msg("🎉 新手引導全部完成，領取 🪙 1,000 金幣！祝攻城順利，亞丁見！");
  }
  render();updateBadge();
}
function claimAll(){ /* 一鍵領取：日＋週＋月任務＋成就＋新手引導全部一次領完 */
  rollDay();var total=0,count=0;
  DAILY.forEach(function(q){
    if(!st.claimedDaily[q.id]&&q.val()>=q.need){
      total+=q.reward();count++;
      if(q.id==="sign"){st.signStreak=(st.signDay===yesterdayTW()?num(st.signStreak):0)+1;st.signDay=st.day;}
      st.claimedDaily[q.id]=true;}});
  WEEKLY.forEach(function(q){
    if(!st.claimedWeekly[q.id]&&q.val()>=q.need){total+=q.reward();count++;st.claimedWeekly[q.id]=true;}});
  MONTHLY.forEach(function(q){
    if(!st.claimedMonthly[q.id]&&q.val()>=q.need){total+=q.reward();count++;st.claimedMonthly[q.id]=true;}});
  ACH.forEach(function(a){
    if(!st.claimedAch[a.id]&&a.val()>=a.need){total+=a.reward;count++;st.claimedAch[a.id]=true;}});
  if(guideAllDone()&&!st.guideClaimed){total+=1000;count++;st.guideClaimed=true;}
  if(!count){msg("目前沒有可領取的獎勵，完成日／週／月任務後再來一鍵領取。");render();updateBadge();return;}
  save();grant(total,"一鍵領取全部任務獎勵");
  msg("🎁 一鍵領取完成：共 "+count+" 份獎勵，領取 🪙 "+total.toLocaleString()+" 金幣！");
  if(typeof feed==="function")feed("🎁 一鍵領取日週月任務等 "+count+" 份獎勵，共 🪙 "+total.toLocaleString()+" 金幣");
  render();updateBadge();
}
function open(){if(!panel)build();
  if(window.__closeOtherModals)window.__closeOtherModals("hn");
  if(window.__modalReturnSave)window.__modalReturnSave();
  panel.classList.add("on");msg("");render();updateBadge();}
function close(){if(panel)panel.classList.remove("on");
  if(window.__modalReturnRestore)window.__modalReturnRestore();updateBadge();}
function build(){
  panel=document.createElement("div");panel.id="hnPanel";
  panel.setAttribute("role","dialog");
  panel.setAttribute("aria-label","日週月任務一鍵領取、成就稱號、排行榜、新手引導與線上GM公告");
  panel.innerHTML='<div id="hnCard" style="position:relative"><button type="button" id="hnCloseTop" aria-label="關閉任務面板" style="position:absolute;right:10px;top:10px;width:34px;height:34px;border-radius:3px;background:rgba(20,12,8,.9);border:1px solid #a8843c;color:#ffe9a8;font-weight:900;font-size:16px">✕</button><h1>🏆 日週月任務 · 成就</h1>'+
   '<div class="hnSub">每日簽到 · 日／週／月任務 · 成就稱號 · 戰力／血盟排行榜 · 新手引導（K 鍵開關）</div>'+
   '<div style="text-align:center;margin:4px 0 8px"><button type="button" class="hnBtn" id="hnClaimAll" style="font-size:15px;padding:10px 22px">🎁 一鍵領取全部獎勵</button></div>'+
   '<div class="hnTitle"></div><div class="hnTabs">'+
   '<button type="button" class="hnTab" data-tab="daily">📅 日任務<span class="dot"></span></button>'+
   '<button type="button" class="hnTab" data-tab="weekly">🗓️ 週任務<span class="dot"></span></button>'+
   '<button type="button" class="hnTab" data-tab="monthly">🌙 月任務<span class="dot"></span></button>'+
   '<button type="button" class="hnTab" data-tab="ach">🏅 成就稱號<span class="dot"></span></button>'+
   '<button type="button" class="hnTab" data-tab="rank">⚔️ 排行榜</button>'+
   '<button type="button" class="hnTab" data-tab="guide">🌱 新手引導<span class="dot"></span></button>'+
   '<button type="button" class="hnTab" data-tab="gm">📣 GM公告</button></div>'+
   '<div class="hnMsg" role="status"></div><div id="hnBody"></div>'+
   '<div style="text-align:center;margin-top:12px"><button type="button" class="hnBtn sub" id="hnClose">返回戰場</button></div></div>';
  document.body.appendChild(panel);
  bodyEl=panel.querySelector("#hnBody");msgEl=panel.querySelector(".hnMsg");
  panel.addEventListener("click",function(ev){
    var t=ev.target;
    if(t===panel||t.id==="hnClose"||t.id==="hnCloseTop"){close();return;}
    if(t.id==="hnClaimAll"){if(!t.disabled)claimAll();return;}
    var tb=t.closest(".hnTab");if(tb){tab=tb.getAttribute("data-tab");msg("");render();return;}
    var cl=t.closest("[data-claim]");
    if(cl&&!cl.disabled){var p=cl.getAttribute("data-claim").split(":");claim(p[0],p[1]);return;}
    var act=t.closest("[data-act]");
    if(act){if(act.getAttribute("data-act")==="repair"){
        try{localStorage.removeItem("lineage-siege-match-v3");}catch(e){}}
      location.reload();}
  });
}
var badge=document.createElement("button");badge.id="hnBadge";badge.type="button";
badge.title="有日週月任務／成就獎勵可領取，點開一鍵領取（K 鍵）";
badge.addEventListener("click",open);document.body.appendChild(badge);
var lobbyBtn=null;
var _badgeCache={txt:"",on:null,lobby:""};
function updateBadge(){
  var n=claimableTotal();
  var inGame=(typeof joined!=="undefined"&&joined);
  var txt="🎁 有 "+n+" 份獎勵可領取";
  if(_badgeCache.txt!==txt){_badgeCache.txt=txt;badge.textContent=txt;}
  var on=n>0&&inGame&&!(panel&&panel.classList.contains("on"));
  if(_badgeCache.on!==on){_badgeCache.on=on;badge.classList.toggle("on",on);}
  if(lobbyBtn){var lt="🏆 日週月任務／成就／排行榜（K 鍵）"+(n>0?"　🎁 "+n+" 份獎勵可領":"");
    if(_badgeCache.lobby!==lt){_badgeCache.lobby=lt;lobbyBtn.textContent=lt;}}
  return n;
}
/* 入口：大廳＋戰況選單＋K 鍵＋可領獎勵浮動徽章 */
(function entries(){
  var lobbyRow=document.querySelector("#winWait .setRow");
  if(lobbyRow){lobbyBtn=document.createElement("button");lobbyBtn.type="button";
    lobbyBtn.className="setBtn";lobbyBtn.id="hnLobbyBtn";
    lobbyBtn.title="每日簽到、日週月任務一鍵領取、成就稱號、戰力／血盟排行榜、新手引導、線上GM公告（快捷鍵 K）";
    lobbyBtn.addEventListener("click",open);lobbyRow.appendChild(lobbyBtn);}
  var rows=document.querySelectorAll("#winMenu .setRow");
  if(rows.length>1){var b=document.createElement("button");b.type="button";
    b.className="setBtn";b.id="hnMenuBtn";
    b.textContent="🏆 日週月任務／成就／排行榜（K 鍵）";
    b.addEventListener("click",open);rows[1].appendChild(b);}
})();
document.addEventListener("keydown",function(e){
  if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;
  var k=(e.key||"").toLowerCase();
  if(k==="k"&&!e.repeat){if(panel&&panel.classList.contains("on"))close();else open();}
  else if(k==="escape"&&panel&&panel.classList.contains("on")){
    e.stopPropagation();e.preventDefault();close();}
},true);
/* ---------- 提示 toast（回歸報告／新手提示／錯誤守護） ---------- */
var toast=document.createElement("div");toast.id="hnToast";
toast.setAttribute("role","status");document.body.appendChild(toast);
var toastTimer=null;
function showToast(html,ms){
  toast.innerHTML=html+'<div><button type="button" class="hnBtn sub" id="hnToastOk">知道了</button></div>';
  toast.classList.add("on");
  var ok=document.getElementById("hnToastOk");
  if(ok)ok.addEventListener("click",function(){toast.classList.remove("on");});
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){toast.classList.remove("on");},ms||9000);
}
/* 全域錯誤守護：異常不再無聲黑屏，提示修復方式（連線類錯誤已有自動重連，不打擾） */
var lastErrAt=0;
function onError(text){
  text=String(text||"");
  if(/websocket|relay|network|fetch|load failed|resizeobserver|script error/i.test(text))return;
  var now=Date.now();if(now-lastErrAt<90000)return;lastErrAt=now;
  showToast("🛠️ 線上GM偵測到異常，已自動守護，遊戲繼續運作。<br>"+
    "若畫面卡住或進不去，按 K 開面板 → GM公告 →「清除對局快照重新載入」（進度保留）。",12000);
}
window.addEventListener("error",function(e){onError(e&&e.message);});
window.addEventListener("unhandledrejection",function(e){
  onError(e&&e.reason&&(e.reason.message||e.reason));});
/* ---------- 每秒追蹤：每日進度／連殺／引導／徽章 ---------- */
var tickCount=0;
var last={mob:null,pk:null,matches:null,alive:true},streak=0,streakUntil=0;
var STREAK_NAMES={2:"💥 雙殺！",3:"🔥 三連殺！",4:"☄️ 四連殺！",5:"🌋 五連殺・無人能擋！",
  6:"🐉 六連殺・戰場主宰！",7:"👑 七連殺・亞丁傳說！"};
function delta(cur,prev){if(prev===null||prev===undefined)return 0;
  var d=cur-prev;return d>=0?d:cur;} /* 新一場計數歸零後重新累計 */
function tick(){
  rollDay();
  var inGame=(typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player);
  if(inGame){
    st.guide.join=true;
    if(typeof phase!=="undefined"&&phase===2)st.guide.siege=true;
    var mob=num(player.mobKills),pk=num(player.kills);
    var mobD=delta(mob,last.mob);
    st.daily.mob=num(st.daily.mob)+mobD;
    st.weekly.mob=num(st.weekly.mob)+mobD;
    st.monthly.mob=num(st.monthly.mob)+mobD;
    var pkD=delta(pk,last.pk);
    st.daily.pk=num(st.daily.pk)+pkD;
    st.weekly.pk=num(st.weekly.pk)+pkD;
    st.monthly.pk=num(st.monthly.pk)+pkD;
    last.mob=mob;last.pk=pk;
    if(pkD>0){var now=Date.now();
      streak=(now<=streakUntil?streak:0)+pkD;streakUntil=now+20000;
      if(streak>num(st.bestStreak))st.bestStreak=streak;
      if(streak>=2&&typeof announce==="function")
        announce(STREAK_NAMES[Math.min(streak,7)]||("🌋 "+streak+" 連殺！"),
          "20 秒內連續擊殺 "+streak+" 名玩家，最高連殺 "+num(st.bestStreak),streak>=5);
      else if(streak===1&&typeof feed==="function")feed("⚔️ 擊殺！20 秒內再殺可連殺播報");
    }
    if(last.alive&&player.alive===false)streak=0;
    last.alive=player.alive!==false;
    if(typeof matchState!=="undefined"&&matchState==="playing"){
      st.daily.play=num(st.daily.play)+1;
      st.weekly.play=num(st.weekly.play)+1;
      st.monthly.play=num(st.monthly.play)+1;}
    var g=myGold();
    if(lastGold!==null&&g>lastGold){var gD=g-lastGold;
      st.daily.gold=num(st.daily.gold)+gD;
      st.weekly.gold=num(st.weekly.gold)+gD;
      st.monthly.gold=num(st.monthly.gold)+gD;}
    lastGold=g;
  }else{last.mob=null;last.pk=null;streak=0;lastGold=myGold();}
  var m=careerVal("matches");
  if(last.matches!==null&&m>last.matches){var mD=m-last.matches;
    st.daily.matches=num(st.daily.matches)+mD;
    st.weekly.matches=num(st.weekly.matches)+mD;
    st.monthly.matches=num(st.monthly.matches)+mD;}
  last.matches=m;
  if((typeof winOpen!=="undefined"&&winOpen==="winShop")||
     (document.getElementById("lwPanel")&&
      document.getElementById("lwPanel").classList.contains("on")))st.guide.shop=true;
  st.lastSeen=Date.now();tickCount++;
  var _lagLv=(typeof LAGGOV!=="undefined")?LAGGOV.level:0;
  if(tickCount%(_lagLv>=2?15:5)===0)save(); /* 卡頓時存檔降頻，離開頁面仍立即存 */
  var _claimN=updateBadge();
  if(panel&&panel.classList.contains("on")){
    var sig=tab+"|"+st.daily.mob+"|"+st.daily.pk+"|"+st.daily.gold+"|"+
      Math.floor(num(st.daily.play)/5)+"|"+_claimN+"|"+myGold();
    if(sig!==lastSig){lastSig=sig;render();}
  }
}
setInterval(tick,1000);tick();
window.addEventListener("pagehide",function(){st.lastSeen=Date.now();save();});
/* 回歸報告／新手提示（延後顯示，不擋開場） */
(function welcome(){
  var gap=prevLastSeen?Date.now()-prevLastSeen:0;
  var isNew=!st.guide.join&&careerVal("matches")===0&&!st.guideToast;
  var welcomeTries=0;
  (function tryWelcome(){
    if(typeof joined==="undefined"||!joined){if(++welcomeTries<120)setTimeout(tryWelcome,1000);return;} /* 開頭/選角色不顯示介紹，正式進入遊戲後才提示 */
    if(isNew){st.guideToast=true;save();
      showToast("🌱 歡迎來到亞丁大陸！選職業加入不用重置打怪時間、接續目前階段（一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人），戰鬥全自動。<br>"+
        "按 <b>K</b> 開新手引導與每日簽到，完成引導領 🪙 1,000 金幣。",11000);return;}
    if(gap>30*60*1000){
      var mins=Math.round(gap/40000);
      var away=mins>=1440?Math.round(mins/1440*10)/10+" 天":
        mins>=60?Math.round(mins/60*10)/10+" 小時":mins+" 分鐘";
      var p=myProg();
      var lv=(typeof progLabel==="function")?progLabel(p):("Lv."+(p.level||1));
      var n=claimableTotal();
      showToast("👋 歡迎回來！你離開了 "+away+"，電腦 24H 持續自動循環守護亞丁。<br>"+
        "目前 "+esc(lv)+" · 🪙 金幣 "+myGold().toLocaleString()+" · 稱號【"+esc(myTitle())+"】"+
        (n>0?"<br>🎁 有 "+n+" 份每日／成就獎勵可領，按 K 領取。":""),11000);
    }
  })();
})();
window.openHonor=open;
})();
