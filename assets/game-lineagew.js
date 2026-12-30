/* game-lineagew.js：由 index.html 抽出並以 defer 載入，登入第一關先顯示、主程式隨後解析，避免黑屏。內容與抽出前逐字相同。 */

/* ===== 天堂W系統：變身卡抽卡/合成、魔法娃娃、收藏圖鑑、強化分武器／裝備／副手／飾品（壓住連點）=====
   用打怪賺的金幣抽卡；穿戴變身卡與娃娃、收藏登錄、武器強化都會提升攻擊（生命一半），
   實際套用到角色數值（recalcStats 的 LW_BONUS）。進度存本機，與遊戲存檔並存。 */
(function(){
"use strict";
var GRADES=["一般","高級","稀有","英雄","傳說","神話"];
var RATES=[.55,.30,.10,.035,.012,.003];
var CARD_BONUS=[.02,.04,.07,.12,.20,.35];
var DOLL_BONUS=[.01,.02,.04,.07,.12,.20];
var CARDS=[
 [{n:"哥布林",i:"👺"},{n:"骷髏",i:"💀"},{n:"獸人",i:"👹"},{n:"狼人",i:"🐺"}],
 [{n:"黑暗妖精",i:"🗡️"},{n:"石像鬼",i:"🦇"},{n:"食人妖精",i:"🧌"},{n:"腐屍王",i:"🧟"}],
 [{n:"克特",i:"👺"},{n:"黑暗妖精女王",i:"👸"},{n:"巨蟻女皇",i:"🐜"},{n:"鳳凰",i:"🔥"}],
 [{n:"巴風特",i:"🐐"},{n:"死亡騎士",i:"💀"},{n:"林德拜爾",i:"🌪️"},{n:"法利昂",i:"🌊"}],
 [{n:"安塔瑞斯",i:"🐉"},{n:"巴拉卡斯",i:"🌋"},{n:"吉爾塔斯",i:"⚡"},{n:"殷海薩的使者",i:"🕊️"}],
 [{n:"殷海薩",i:"✨"},{n:"格蘭肯",i:"🌑"},{n:"席琳",i:"🕸️"},{n:"混沌之神",i:"🌀"}]
];
var DOLLS2=[
 [{n:"小惡魔娃娃",i:"😈"},{n:"妖精娃娃",i:"🧚"},{n:"骷髏娃娃",i:"💀"},{n:"狼娃娃",i:"🐺"}],
 [{n:"石像鬼娃娃",i:"🦇"},{n:"黑暗妖精娃娃",i:"🗡️"},{n:"人魚娃娃",i:"🧜"},{n:"獨角獸娃娃",i:"🦄"}],
 [{n:"克特娃娃",i:"👺"},{n:"鳳凰娃娃",i:"🔥"},{n:"巨蟻女皇娃娃",i:"🐜"},{n:"死亡騎士娃娃",i:"💀"}],
 [{n:"巴風特娃娃",i:"🐐"},{n:"林德拜爾娃娃",i:"🌪️"},{n:"法利昂娃娃",i:"🌊"},{n:"巴拉卡斯娃娃",i:"🌋"}],
 [{n:"安塔瑞斯娃娃",i:"🐉"},{n:"吉爾塔斯娃娃",i:"⚡"},{n:"殷海薩娃娃",i:"🕊️"},{n:"席琳娃娃",i:"🕸️"}],
 [{n:"混沌娃娃",i:"🌀"},{n:"格蘭肯娃娃",i:"🌑"},{n:"殷海薩娃娃·真",i:"✨"},{n:"席琳娃娃·真",i:"🕸️"}]
];
var KEY="lineageW_systems_v1";
var st={cards:{},dolls:{},wornCard:null,wornDoll:null,plus:7,enh:{weapon:7,armor:6,offhand:0,accessory:0},scrolls:0,bless:0,gifted:true,match:0}; /* 每輪設施歸0；強化分武器/裝備/副手/飾品，武器回+7、裝備回+6起步 */
try{var raw=localStorage.getItem(KEY);if(raw){var d=JSON.parse(raw);if(d&&typeof d==="object")st=d;}}catch(e){}
st.cards=st.cards||{};st.dolls=st.dolls||{};
st.plus=Math.max(7,Math.min(100,st.plus|0)); /* 武器至少+7 */st.scrolls=st.scrolls|0;st.bless=st.bless|0;
var ENH_SLOTS=[{key:"weapon",label:"武器",icon:"⚔️",start:7,rate:.004,scroll:"武器強化卷軸"},
 {key:"armor",label:"裝備",icon:"🛡️",start:6,rate:.002,scroll:"裝備強化卷軸"},
 {key:"offhand",label:"副手",icon:"🔰",start:0,rate:.0015,scroll:"副手強化卷軸"},
 {key:"accessory",label:"飾品",icon:"💍",start:0,rate:.002,scroll:"飾品強化卷軸"}]; /* 強化有分武器/裝備/副手/飾品 */
function enhSlot(key){for(var i=0;i<ENH_SLOTS.length;i++)if(ENH_SLOTS[i].key===key)return ENH_SLOTS[i];return ENH_SLOTS[0];}
function normEnh(enh,plus){enh=(enh&&typeof enh==="object")?enh:{};
  var out={};ENH_SLOTS.forEach(function(sl){
    var v=Math.floor(Number(enh[sl.key])||0);
    if(!v&&sl.key==="weapon")v=Math.floor(Number(plus)||0);
    out[sl.key]=Math.max(sl.start,Math.min(100,v||sl.start));});
  return out;}
st.enh=normEnh(st.enh,st.plus);st.plus=st.enh.weapon; /* 舊存檔只有武士刀plus：自動轉成武器強化，其餘部位起步值 */
st.updatedAt=Math.max(0,Number(st.updatedAt)||0);st.match=Math.max(0,Math.floor(Number(st.match)||0));
var lwApplying=false;
function save(){ /* 變身卡/娃娃/收藏/強化記錄：存本機＋併入主存檔＋排程雲端同步 */
  if(!lwApplying){st.updatedAt=Date.now();
    if(typeof matchNo!=="undefined")st.match=matchNo;} /* 記錄所屬循環序號，下一輪自動歸0 */
  try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}
  try{if(window.LOCAL_SYNC)LOCAL_SYNC.lw=st.updatedAt;
    if(window.pendingLocalLW!==undefined)pendingLocalLW=JSON.parse(JSON.stringify(st));}catch(e){}
  if(!lwApplying&&typeof autoSaveAll==="function")autoSaveAll("天堂W系統",true);
}
function pool(kind){return kind==="card"?CARDS:DOLLS2;}
function bag(kind){return kind==="card"?st.cards:st.dolls;}
function idOf(g,i){return g+"-"+i;}
function gradeOf(id){return parseInt(String(id).split("-")[0],10)||0;}
function itemOf(kind,id){var p=String(id).split("-");return pool(kind)[+p[0]]&&pool(kind)[+p[0]][+p[1]];}
function uniqueCount(){var n=0,k;for(k in st.cards)if(st.cards[k]>0)n++;for(k in st.dolls)if(st.dolls[k]>0)n++;return n;}
function bonus(){
  var b=0;
  if(st.wornCard&&st.cards[st.wornCard]>0)b+=CARD_BONUS[gradeOf(st.wornCard)];
  if(st.wornDoll&&st.dolls[st.wornDoll]>0)b+=DOLL_BONUS[gradeOf(st.wornDoll)];
  b+=uniqueCount()*0.003;                 /* 收藏登錄：每種 +0.3% */
  ENH_SLOTS.forEach(function(sl){b+=(st.enh[sl.key]||0)*sl.rate;}); /* 四部位強化各自加成：武器每+1攻擊+0.4%、裝備/飾品+0.2%、副手+0.15% */
  b+=(st.enh.weapon>=9?0.03:0)+(st.enh.weapon>=30?0.05:0)+(st.enh.weapon>=60?0.08:0)+(st.enh.weapon>=100?0.15:0); /* 武器里程碑加成 */
  return b;
}
function applyBonus(){
  window.LW_BONUS=bonus();
  try{if(typeof player!=="undefined"&&player&&typeof recalcStats==="function")recalcStats(player);}catch(e){}
  try{if(typeof updateHUD==="function")updateHUD(true);}catch(e){}
}
function gold(){try{return (typeof joined!=="undefined"&&joined&&player)?(player.gold||0):((playerSave&&playerSave.gold)||0);}catch(e){return 0;}}
function runes(){ /* 💎 遊戲打到的符元可以用在卡片：與主程式共用同一持有餘額 */
  try{if(window.__cardRunes)return window.__cardRunes.balance();
    var d=JSON.parse(localStorage.getItem("lineage-siege-permanent-v1")||"{}");
    return Math.max(0,Math.floor(Number(d.runes)||0));}catch(e){return 0;}}
function spendRunesLW(n){
  try{if(window.__cardRunes)return window.__cardRunes.spend(n);
    if(runes()<n)return false;
    var d=JSON.parse(localStorage.getItem("lineage-siege-permanent-v1")||"{}");
    d.runes=runes()-n;d.updatedAt=Date.now();
    localStorage.setItem("lineage-siege-permanent-v1",JSON.stringify(d));
    if(typeof updateHUD==="function")updateHUD(true);
    return true;}catch(e){return false;}}
function spend(n){
  if(gold()<n)return false;
  try{
    if(typeof joined!=="undefined"&&joined&&player){player.gold-=n;if(playerSave)playerSave.gold=player.gold;}
    else if(playerSave)playerSave.gold-=n;
    if(typeof autoSaveAll==="function")autoSaveAll("天堂W系統",true);
    if(typeof updateHUD==="function")updateHUD(true);
  }catch(e){}
  return true;
}
/* 固定化（2026-12-28）：變身卡/娃娃抽卡、合成、強化全部改固定（抽獎箱不在此模組、維持隨機）。
   品質用固定序列（比例照原機率）、種類依序輪替、大成功/強化/爆掉用固定累積觸發，進度存 st 不中斷。 */
function fixedSeqLW(key){st.fxN=st.fxN||{};var n=(st.fxN[key]=(st.fxN[key]||0)+1);
  var v=n*0.6180339887498949;return v-Math.floor(v);}
function fixedChanceLW(key,p){if(!(p>0))return false;if(p>=1)return true;
  st.fxAcc=st.fxAcc||{};var v=(st.fxAcc[key]==null?.5:st.fxAcc[key])+p;
  if(v>=1){st.fxAcc[key]=v-1;return true;}st.fxAcc[key]=v;return false;}
function fixedCycleLW(key,n){st.fxN=st.fxN||{};var c=(st.fxN[key]=(st.fxN[key]||0)+1);return (c-1)%n;}
function rollGrade(){var r=fixedSeqLW("grade"),acc=0;for(var g=0;g<6;g++){acc+=RATES[g];if(r<acc)return g;}return 0;}
function draw(kind,count,payRunes){
  var cost=count===10?2700:300;
  var runeCost=Math.ceil(cost/100); /* 💎 符元抽卡：1符元=100金幣（×1=3顆、×10=27顆） */
  if(payRunes){
    if(!spendRunesLW(runeCost)){msg("💎 符元不足！抽"+(kind==="card"?"變身卡":"魔法娃娃")+"需要 "+runeCost+" 顆，目前持有 "+runes()+" 顆 — 去地牢或主地圖打怪打符元，或改用金幣抽。");return;}
  }else if(!spend(cost)){msg("🪙 金幣不足！需要 "+cost+" 金幣，目前 "+gold()+" — 出村打怪、打世界王賺金幣再來抽。");return;}
  var got=[];
  for(var k=0;k<count;k++){
    var g=rollGrade(),i=fixedCycleLW("draw:"+kind+":"+g,4),id=idOf(g,i); /* 種類固定依序輪替 */
    bag(kind)[id]=(bag(kind)[id]||0)+1;
    got.push({g:g,it:pool(kind)[g][i]});
  }
  save();applyBonus();render();
  var best=got.slice().sort(function(a,b){return b.g-a.g;})[0];
  msg((payRunes?"💎 符元用在卡片：花 "+runeCost+" 顆打到的符元抽卡，持有符元剩 "+runes()+" 顆。<br>":"")+
      "🎴 抽到："+got.map(function(x){return x.it.i+"【"+GRADES[x.g]+"】"+x.it.n;}).join("、")+
      (best.g>=3?"<br>🌟 恭喜抽到【"+GRADES[best.g]+"】"+best.it.n+"！點下方卡片即可穿戴。":""));
}
function synth(kind,g){
  if(g>=5)return;
  var ids=Object.keys(bag(kind)).filter(function(id){return gradeOf(id)===g&&bag(kind)[id]>0;});
  var total=ids.reduce(function(a,id){return a+bag(kind)[id];},0);
  if(total<4){msg("合成需要 4 張【"+GRADES[g]+"】，目前只有 "+total+" 張。");return;}
  /* 優先消耗重複的，保留圖鑑種類 */
  ids.sort(function(a,b){return bag(kind)[b]-bag(kind)[a];});
  var need=4;
  for(var j=0;j<ids.length&&need>0;j++){
    var take=Math.min(need,Math.max(0,bag(kind)[ids[j]]-1));
    if(take===0&&need>0&&j===ids.length-1)take=Math.min(need,bag(kind)[ids[j]]);
    bag(kind)[ids[j]]-=take;need-=take;
    if(bag(kind)[ids[j]]<=0){delete bag(kind)[ids[j]];
      if(kind==="card"&&st.wornCard===ids[j])st.wornCard=null;
      if(kind==="doll"&&st.wornDoll===ids[j])st.wornDoll=null;}
  }
  var ng=g+1,big=false;
  if(ng<5&&fixedChanceLW("synthBig",0.10)){ng++;big=true;} /* 大成功固定累積：每10次合成固定跳級1次 */
  var i=fixedCycleLW("synth:"+kind+":"+ng,4),id=idOf(ng,i);
  bag(kind)[id]=(bag(kind)[id]||0)+1;
  save();applyBonus();render();
  msg((big?"🌟 合成大成功！跳級！":"🔮 合成成功！")+"獲得【"+GRADES[ng]+"】"+pool(kind)[ng][i].i+pool(kind)[ng][i].n+" — 點卡片穿戴。");
}
function wear(kind,id){
  if(kind==="card")st.wornCard=(st.wornCard===id?null:id);
  else st.wornDoll=(st.wornDoll===id?null:id);
  save();applyBonus();render();
  var it=itemOf(kind,id);
  msg(it?("✅ 已穿戴【"+GRADES[gradeOf(id)]+"】"+it.i+it.n+"，天堂W系統總加成攻擊 +"+Math.round(bonus()*100)+"%（生命 +"+Math.round(bonus()*50)+"%），已套用到角色。"):"");
}
function enhRate(cur){return Math.max(.18,.985-(cur||0)*.0075);} /* 每升1級固定成功間隔變長 */
function enhance(blessed,slotKey){ /* 強化分武器/裝備/副手/飾品，各自到+100、每升1級固定成功間隔變長；+7後失敗固定累積會爆掉回起步值。壓住按鈕可連續強化 */
  var sl=enhSlot(slotKey),cur=st.enh[sl.key]||0;
  if(cur>=100){msg(sl.icon+" "+sl.label+"已經 +100 滿強化了！");return;}
  if(blessed){if(st.bless<=0){if(!spend(600)){msg("🪙 金幣不足買祝福"+sl.scroll+"（600 金幣）。");return;}st.bless++;}
    st.bless--;}
  else{if(st.scrolls<=0){if(!spend(150)){msg("🪙 金幣不足買"+sl.scroll+"（150 金幣）。");return;}st.scrolls++;}
    st.scrolls--;}
  var rate=enhRate(cur);
  if(fixedChanceLW("enh:"+sl.key,rate)){ /* 強化成功固定累積觸發 */
    var up=blessed?1+fixedCycleLW("blessUp",3):1; /* 祝福卷軸固定輪替+1/+2/+3 */
    st.enh[sl.key]=Math.min(100,cur+up);st.plus=st.enh.weapon;
    save();applyBonus();render();
    msg("✨ 強化成功！"+sl.icon+sl.label+" +"+st.enh[sl.key]+(blessed&&up>1?"（祝福卷軸一次 +"+up+"！）":"")+
        (st.enh[sl.key]>=100?"<br>🌌 +100滿強化！傳說光芒！":st.enh[sl.key]>=9?"<br>🌟 +9閃！"+sl.label+"發出耀眼光芒！":"")+
        "<br>壓住強化按鈕可連續強化，不用一直按。");
  }else if(cur>=7&&fixedChanceLW("enhBoom:"+sl.key,Math.min(.75,.25+(cur-7)*.012))){ /* 爆掉固定累積觸發 */
    st.enh[sl.key]=sl.start;st.plus=st.enh.weapon; /* +7後強化失敗爆掉：該部位爆掉，重新取得起步值 */
    save();applyBonus();render();
    msg("💥💥 爆掉了！+"+cur+" "+sl.icon+sl.label+"強化失敗爆掉消失了（+7後失敗固定累積會爆掉）……重新取得 +"+sl.start+" "+sl.label+"，再衝一次吧！");
  }else{
    save();applyBonus();render();
    msg("💥 強化失敗……"+sl.icon+sl.label+"維持 +"+cur+(cur>=7?"（+7後失敗固定累積會爆掉，這次沒爆）":"（+7以前不會爆掉）")+"。每升1級固定成功間隔變長，目前 "+Math.round(rate*100)+"%，壓住按鈕連續衝吧！");
  }
}
/* ---------- 面板 UI ---------- */
var tab="card",panel,bodyEl,msgEl,goldEl,lwHoldTimer=0,lwHoldSuppressUntil=0;
function msg(html){if(msgEl)msgEl.innerHTML=html;}
function esc(t){return String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;");}
function gridHtml(kind,showLocked){
  var worn=kind==="card"?st.wornCard:st.wornDoll,out="";
  for(var g=5;g>=0;g--)for(var i=0;i<4;i++){
    var id=idOf(g,i),cnt=bag(kind)[id]||0,it=pool(kind)[g][i];
    if(!cnt&&!showLocked)continue;
    out+='<div class="lwItem g'+g+(worn===id?" worn":"")+(!cnt?" locked":"")+'" data-kind="'+kind+'" data-id="'+id+'" role="button" tabindex="0" title="'+(cnt?"點選穿戴／卸下":"尚未收藏")+'">'+
      '<span class="ic">'+it.i+'</span><span class="lwGrade g'+g+'t">【'+GRADES[g]+'】</span><br>'+esc(it.n)+
      '<small>'+(cnt?("持有 ×"+cnt+(worn===id?" · 穿戴中":" · 點選穿戴")):"未收藏")+
      ' · 攻擊+'+Math.round((kind==="card"?CARD_BONUS[g]:DOLL_BONUS[g])*100)+'%</small></div>';
  }
  return out||'<div class="lwNote">還沒有任何'+(kind==="card"?"變身卡":"娃娃")+'，抽一張吧！</div>';
}
function synthHtml(kind){
  var out="";
  for(var g=0;g<5;g++){
    var total=0;for(var i=0;i<4;i++)total+=bag(kind)[idOf(g,i)]||0;
    out+='<div class="lwSynth"><span><span class="lwGrade g'+g+'t">【'+GRADES[g]+'】</span> ×'+total+
      ' → 合成 <span class="lwGrade g'+(g+1)+'t">【'+GRADES[g+1]+'】</span>（4合1，每10次固定大成功跳級1次）</span>'+
      '<button type="button" class="lwBtn sub" data-synth="'+kind+':'+g+'" '+(total<4?"disabled":"")+'>合成</button></div>';
  }
  return out;
}
function render(){
  if(!panel)return;
  goldEl.textContent="🪙 金幣 "+gold()+"　·　💎 符元 "+runes()+" 顆（打到的符元可以用在卡片：抽變身卡／娃娃可改用符元付，1符元=100金幣）　·　天堂W系統總加成：攻擊 +"+Math.round(bonus()*100)+"%／生命 +"+Math.round(bonus()*50)+"%";
  panel.querySelectorAll(".lwTab").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-tab")===tab);});
  var h="";
  if(tab==="card"||tab==="doll"){
    var kind=tab,name=kind==="card"?"變身卡":"魔法娃娃";
    h='<div class="lwRow"><button type="button" class="lwBtn" data-draw="'+kind+':1">🎴 抽'+name+' ×1（300金）</button>'+
      '<button type="button" class="lwBtn" data-draw="'+kind+':10">🎴 抽'+name+' ×10（2700金）</button>'+
      '<button type="button" class="lwBtn runeBtn" data-draw-rune="'+kind+':1"'+(runes()<3?" disabled":"")+' title="用遊戲打到的符元抽卡（地牢和主地圖都能打到符元）">💎 符元抽 ×1（3顆）</button>'+
      '<button type="button" class="lwBtn runeBtn" data-draw-rune="'+kind+':10"'+(runes()<27?" disabled":"")+' title="用遊戲打到的符元抽卡（地牢和主地圖都能打到符元）">💎 符元抽 ×10（27顆）</button></div>'+
      '<div class="lwNote">💎 遊戲打到的符元可以用在卡片：抽'+name+'可改用符元付（1符元=100金幣，持有 '+runes()+' 顆）· 機率：一般55%／高級30%／稀有10%／英雄3.5%／傳說1.2%／神話0.3% · 穿戴最高等級的一張，點卡片穿戴／卸下</div>'+
      '<div class="lwGrid">'+gridHtml(kind,false)+'</div>'+synthHtml(kind);
  }else if(tab==="enhance"){ /* 強化分武器/裝備/副手/飾品四部位，壓住按鈕連續強化不用一直按 */
    h='<div class="lwNote">強化分<b>武器／裝備／副手／飾品</b>四部位，各自強化到 +100（武器從+7、裝備從+6開始），每升1級固定成功間隔變長（+7約93%…+99約24%），+7後失敗固定累積會爆掉回起步值。<br>'+
      '強化卷軸 ×'+st.scrolls+'（沒有時自動花 150 金買）· 祝福卷軸 ×'+st.bless+'（成功一次 +1~+3，沒有時自動花 600 金買）· <b>壓住強化按鈕連續強化，放開停止</b></div>'+
      '<div class="lwEnhGrid">'+ENH_SLOTS.map(function(sl){
        var cur=st.enh[sl.key]||0;
        var rate="衝 +"+(cur+1)+" 固定成功比例 "+Math.round(enhRate(cur)*100)+"%"+
          (cur>=7?"，失敗 "+Math.round(Math.min(.75,.25+(cur-7)*.012)*100)+"% 爆掉":"，+7以前不會爆");
        return '<div class="lwEnhCard"><span class="ic">'+sl.icon+'</span>'+
          '<div class="lwPlus">+'+cur+' '+sl.label+(cur>=9?" ✨閃✨":"")+'</div>'+
          '<small>每 +1 攻擊 +'+(sl.rate*100).toFixed(sl.rate<.002?2:1)+'% · '+(cur>=100?"已滿 +100":rate)+'</small>'+
          '<button type="button" class="lwBtn" data-enh="'+sl.key+':0"'+(cur>=100?" disabled":"")+'>🔨 '+sl.scroll+'衝 +'+(cur+1)+'</button>'+
          '<button type="button" class="lwBtn sub" data-enh="'+sl.key+':1"'+(cur>=100?" disabled":"")+'>🌟 祝福卷軸衝（+1~+3）</button></div>';
      }).join("")+'</div>';
  }else{
    h='<div class="lwNote">收藏登錄 '+uniqueCount()+'／48 種，每種攻擊 +0.3%（目前 +'+(uniqueCount()*0.3).toFixed(1)+'%）· 灰色為尚未收藏</div>'+
      '<h2>🎴 變身卡圖鑑</h2><div class="lwGrid">'+gridHtml("card",true)+'</div>'+
      '<h2>🧸 魔法娃娃圖鑑</h2><div class="lwGrid">'+gridHtml("doll",true)+'</div>';
  }
  bodyEl.innerHTML=h;
}
function build(){
  panel=document.createElement("div");panel.id="lwPanel";
  panel.setAttribute("role","dialog");panel.setAttribute("aria-label","天堂W系統：變身卡、魔法娃娃、收藏圖鑑、武器強化");
  panel.innerHTML='<div id="lwCard"><h1>經典天堂<span class="lwW">系統</span></h1>'+
    '<div class="lwSub">變身卡 · 魔法娃娃 · 收藏圖鑑 · 強化分武器／裝備／副手／飾品（壓住連點）— 加成實際套用到角色攻擊與生命</div>'+
    '<div class="lwGold"></div>'+
    '<div class="lwTabs">'+
    '<button type="button" class="lwTab" data-tab="card">🎴 變身卡</button>'+
    '<button type="button" class="lwTab" data-tab="doll">🧸 娃娃</button>'+
    '<button type="button" class="lwTab" data-tab="enhance">🔨 強化</button>'+
    '<button type="button" class="lwTab" data-tab="collect">📖 收藏</button></div>'+
    '<div class="lwMsg" role="status"></div><div id="lwBody"></div>'+
    '<div class="lwRow"><button type="button" class="lwBtn sub" id="lwClose">返回戰場</button></div></div>';
  document.body.appendChild(panel);
  bodyEl=panel.querySelector("#lwBody");msgEl=panel.querySelector(".lwMsg");goldEl=panel.querySelector(".lwGold");
  function stopLwHold(){if(lwHoldTimer){clearInterval(lwHoldTimer);lwHoldTimer=0;}}
  panel.addEventListener("pointerdown",function(ev){ /* 強化壓住連點：按住武器/裝備/副手/飾品強化按鈕連續強化，放開停止 */
    var en=ev.target&&ev.target.closest?ev.target.closest("[data-enh]"):null;
    if(!en||en.disabled)return;
    ev.preventDefault();
    var ep=en.getAttribute("data-enh").split(":"),blessed=ep[1]==="1",slotKey=ep[0];
    stopLwHold();enhance(blessed,slotKey);lwHoldSuppressUntil=Date.now()+650;
    lwHoldTimer=setInterval(function(){
      if((st.enh[slotKey]||0)>=100||((blessed?st.bless:st.scrolls)<=0&&gold()<(blessed?600:150))){stopLwHold();return;}
      enhance(blessed,slotKey);lwHoldSuppressUntil=Date.now()+650;
    },450);
  });
  document.addEventListener("pointerup",stopLwHold);
  document.addEventListener("pointercancel",stopLwHold);
  panel.addEventListener("click",function(ev){
    var t=ev.target;
    if(t===panel||t.id==="lwClose"){closePanel();return;}
    var tabBtn=t.closest(".lwTab");if(tabBtn){tab=tabBtn.getAttribute("data-tab");msg("");render();return;}
    var dr=t.closest("[data-draw]");if(dr){var p=dr.getAttribute("data-draw").split(":");draw(p[0],+p[1]);return;}
    var drr=t.closest("[data-draw-rune]");if(drr&&!drr.disabled){var q=drr.getAttribute("data-draw-rune").split(":");draw(q[0],+q[1],true);return;}
    var sy=t.closest("[data-synth]");if(sy){var q=sy.getAttribute("data-synth").split(":");synth(q[0],+q[1]);return;}
    var en=t.closest("[data-enh]");if(en){if(Date.now()<lwHoldSuppressUntil)return;var ep=en.getAttribute("data-enh").split(":");enhance(ep[1]==="1"||ep[0]==="1",ep[1]!==undefined?ep[0]:"weapon");return;}
    var it=t.closest(".lwItem");if(it&&!it.classList.contains("locked")){wear(it.getAttribute("data-kind"),it.getAttribute("data-id"));}
  });
  /* 入口：大廳按鈕＋HUD選單按鈕＋G鍵 */
  var lobbyRow=document.querySelector("#winWait .setRow");
  if(lobbyRow){var b1=document.createElement("button");b1.type="button";b1.className="setBtn";
    b1.textContent="🃏 天堂W系統（變身卡／娃娃／強化）";b1.title="變身卡抽卡合成、魔法娃娃、收藏圖鑑、強化分武器／裝備／副手／飾品（壓住連點）（快捷鍵 G）";
    b1.addEventListener("click",open);lobbyRow.appendChild(b1);}
  var mmo=document.getElementById("mmoMenu");
  if(mmo){var b2=document.createElement("button");b2.type="button";b2.id="lwBtn";b2.textContent="🃏 變身卡";
    b2.title="天堂W系統：變身卡／娃娃／收藏／強化（G 鍵）";b2.addEventListener("click",open);mmo.appendChild(b2);}
  document.addEventListener("keydown",function(ev){
    if(ev.key&&ev.key.toLowerCase()==="g"&&!/input|textarea/i.test(document.activeElement&&document.activeElement.tagName||"")){
      if(panel.classList.contains("on"))closePanel();else open();}
    if(ev.key==="Escape"&&panel.classList.contains("on"))closePanel();
  });
}
function closePanel(){if(panel)panel.classList.remove("on");
  if(window.__modalReturnRestore)window.__modalReturnRestore();}
function open(){if(!panel)build();
  if(window.__closeOtherModals)window.__closeOtherModals("lw");
  if(window.__modalReturnSave)window.__modalReturnSave();
  panel.classList.add("on");render();}
applyBonus();
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",build);else build();
window.LW_OPEN=open;
/* 本機/雲端同步橋：主遊戲把變身卡/娃娃/收藏/強化併入同一份進度記錄一起同步 */
window.LW_SYNC={
  grant:function(kind,grade,n){ /* 地牢掉的變身卡/魔法娃娃傳送到主世界入袋 */
    grade=Math.max(0,Math.min(5,Math.floor(Number(grade)||0)));
    n=Math.max(1,Math.floor(Number(n)||1));
    var names=[];
    for(var i=0;i<n;i++){
      var idx=Math.floor(Math.random()*4),id=idOf(grade,idx);
      bag(kind)[id]=(bag(kind)[id]||0)+1;
      var it=itemOf(kind,id);
      if(it)names.push(GRADES[grade]+"·"+it.n);
    }
    save();applyBonus();if(panel)render();
    return names.join("、");},
  grantScrolls:function(n,blessed){ /* 地牢掉的強化/祝福卷軸傳送到主世界 */
    n=Math.max(1,Math.floor(Number(n)||1));
    if(blessed)st.bless=(st.bless|0)+n;else st.scrolls=(st.scrolls|0)+n;
    save();if(panel)render();
    return blessed?st.bless:st.scrolls;},
  get:function(){return JSON.parse(JSON.stringify(st));},
  summary:function(){return{unique:uniqueCount(),plus:st.plus,enh:JSON.parse(JSON.stringify(st.enh)),scrolls:st.scrolls,bless:st.bless};},
  reset:function(match){ /* 下一輪循環：變身卡/娃娃/收藏/卷軸歸0，武士刀回+7；同場接續不重置 */
    match=Math.max(0,Math.floor(Number(match)||0));
    if(st.match===match)return false;
    st={cards:{},dolls:{},wornCard:null,wornDoll:null,plus:7,enh:{weapon:7,armor:6,offhand:0,accessory:0},scrolls:0,bless:0,
      gifted:true,match:match,updatedAt:Date.now()}; /* 下一輪循環四部位強化歸起步值 */
    save();applyBonus();if(panel)render();
    return true;},
  apply:function(data){ /* 套用較新的記錄（本機其他分頁/雲端），下一輪優先、上一輪不復活 */
    if(!data||typeof data!=="object")return false;
    var dataMatch=Math.max(0,Math.floor(Number(data.match)||0));
    if(dataMatch<(st.match||0))return false;
    if(dataMatch===(st.match||0)&&(Number(data.updatedAt)||0)<=(st.updatedAt||0)&&st.updatedAt)return false;
    lwApplying=true;
    var enh=normEnh(data.enh,data.plus);
    st={cards:data.cards||{},dolls:data.dolls||{},wornCard:data.wornCard||null,
      wornDoll:data.wornDoll||null,plus:enh.weapon,enh:enh,
      scrolls:data.scrolls|0,bless:data.bless|0,gifted:true,match:dataMatch,
      updatedAt:Math.max(0,Number(data.updatedAt)||0)};
    save();lwApplying=false;applyBonus();if(panel)render();
    return true;}
};
try{ /* 主存檔裡的記錄較新（例如只剩主存檔）就讀回來；不是本輪的設施直接歸0 */
  if(window.pendingLocalLW)window.LW_SYNC.apply(pendingLocalLW);
  if(window.__facilitiesResetMatch!=null)window.LW_SYNC.reset(window.__facilitiesResetMatch);
  if(!st.updatedAt&&(uniqueCount()>0||st.plus>7||st.scrolls!==0||st.bless!==0))save();
  if(typeof syncSchedulePush==="function")syncSchedulePush(true); /* 開啟即把全部記錄一起同步 */
}catch(e){}
})();
