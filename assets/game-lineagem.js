/* game-lineagem.js：天堂M式系統 — 製作（黑鋼武器／龍鱗盔甲／血盟徽章／強化卷軸包）
   用打怪賺的金幣製作，成品等級永久收藏、實際套用到角色攻擊/生命（LM_BONUS）。
   入口：主畫面右上「🔨 製作」＋大廳按鈕＋J 鍵。面板層級最高、強制可按，不被裝飾層擋。 */
(function(){
"use strict";
var KEY="lineageM_craft_v1";
var RECIPES=[
 {key:"weapon",icon:"⚔️",name:"黑鋼武器製作",desc:"攻擊 +2%／級",max:10,base:800,atk:.02,hp:0},
 {key:"armor",icon:"🛡️",name:"龍鱗盔甲製作",desc:"生命 +2%／級",max:10,base:800,atk:0,hp:.02},
 {key:"emblem",icon:"🏅",name:"血盟徽章製作",desc:"攻擊 +1%、生命 +1%／級",max:10,base:1200,atk:.01,hp:.01},
 {key:"scroll",icon:"📜",name:"強化卷軸包製作",desc:"製作 3 張強化卷軸（天堂M強化用）",max:999,base:450,atk:0,hp:0}
];
var st={weapon:0,armor:0,emblem:0,scroll:0};
try{var raw=localStorage.getItem(KEY);if(raw){var d=JSON.parse(raw);if(d)for(var k in st)st[k]=Math.max(0,Math.floor(Number(d[k])||0));}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}}
function bonus(){var a=0,h=0;RECIPES.forEach(function(r){a+=(st[r.key]||0)*r.atk;h+=(st[r.key]||0)*r.hp;});return{atk:a,hp:h};}
function applyBonus(){window.LM_BONUS=bonus();
  try{if(typeof player!=="undefined"&&player&&typeof recalcStats==="function")recalcStats(player);}catch(e){}
  try{if(typeof updateHUD==="function")updateHUD(true);}catch(e){}}
function gold(){try{return (typeof joined!=="undefined"&&joined&&player)?(player.gold||0):((playerSave&&playerSave.gold)||0);}catch(e){return 0;}}
function spend(n){if(gold()<n)return false;
  try{if(typeof joined!=="undefined"&&joined&&player){player.gold-=n;if(playerSave)playerSave.gold=player.gold;}
    else if(playerSave)playerSave.gold-=n;
    if(typeof autoSaveAll==="function")autoSaveAll("天堂M製作",true);
    if(typeof updateHUD==="function")updateHUD(true);}catch(e){}
  return true;}
function costOf(r){return Math.round(r.base*(1+(st[r.key]||0)*0.6));}
var panel=null,msgEl=null,listEl=null,goldEl=null;
function msg(t){if(msgEl)msgEl.innerHTML=t||"";}
function render(){if(!panel)return;var b=bonus();
  if(goldEl)goldEl.textContent="🪙 金幣 "+gold()+" · 製作總加成 攻擊 +"+Math.round(b.atk*100)+"%／生命 +"+Math.round(b.hp*100)+"%（已套用到角色）";
  listEl.innerHTML=RECIPES.map(function(r){var lv=st[r.key]||0,c=costOf(r),full=lv>=r.max;
    return '<div style="display:flex;align-items:center;gap:10px;background:linear-gradient(180deg,rgba(38,34,36,.92),rgba(12,10,11,.95));border:1px solid rgba(150,116,62,.7);padding:10px;margin-top:8px">'
    +'<div style="font-size:26px">'+r.icon+'</div><div style="flex:1;min-width:0;text-align:left"><b style="color:#ffe9a8">'+r.name+'</b> <span style="color:#cbb98d">Lv.'+lv+(r.max<999?"/"+r.max:"")+'</span><br><small style="color:#b3a37e">'+r.desc+'</small></div>'
    +'<button type="button" data-craft="'+r.key+'" '+(full?"disabled":"")+' style="flex:none;min-height:44px;padding:8px 12px;font-family:inherit;font-weight:900;color:#ffe9a8;background:linear-gradient(180deg,#6d141c,#38090e);border:1px solid #c9a44a;cursor:pointer;touch-action:manipulation">'
    +(full?"已滿級":"🔨 製作<br><small>"+c+" 金幣</small>")+'</button></div>';}).join("");
}
function craft(key){var r=null;RECIPES.forEach(function(x){if(x.key===key)r=x;});if(!r)return;
  if((st[key]||0)>=r.max){msg("已滿級。");return;}
  var c=costOf(r);
  if(!spend(c)){msg("🪙 金幣不足！製作需要 "+c+" 金幣，目前 "+gold()+" — 出村打怪、打世界王、地牢刷寶賺金幣再來製作。");return;}
  st[key]=(st[key]||0)+1;save();applyBonus();render();
  if(key==="scroll"&&window.LW_SYNC&&window.LW_SYNC.grantScrolls)window.LW_SYNC.grantScrolls(3,false);
  msg("🔨 製作成功！"+r.icon+r.name+" Lv."+st[key]+"（"+r.desc+"），已套用到角色並永久收藏。");
  try{if(typeof sfx==="function"&&player)sfx("ui",player.x,player.y,1);}catch(e){}
}
function build(){if(panel)return;
  panel=document.createElement("div");panel.id="lmPanel";panel.setAttribute("role","dialog");panel.setAttribute("aria-label","天堂M製作系統");
  panel.style.cssText="position:fixed;inset:0;z-index:12500;display:none;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;background:rgba(3,3,5,.78);pointer-events:auto";
  panel.innerHTML='<div style="width:min(620px,96vw);max-height:92svh;overflow-y:auto;touch-action:pan-y;background:linear-gradient(180deg,rgba(26,24,26,.98),rgba(8,7,9,.98));border:1px solid #96743e;outline:1px solid #000;padding:16px 16px calc(16px + max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px)));color:#e8dcc3;box-shadow:0 24px 70px rgba(0,0,0,.85)">'
   +'<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b style="font-size:19px;color:#ffe9a8;letter-spacing:2px">🔨 天堂M系統 · 製作</b>'
   +'<button type="button" id="lmClose" aria-label="關閉製作" style="min-width:44px;min-height:44px;font-size:18px;font-weight:900;background:#2b2118;color:#ffe9a8;border:1px solid #c9a44a;cursor:pointer;touch-action:manipulation">✕</button></div>'
   +'<p style="margin:6px 0 2px;font-size:12.5px;color:#cbb98d;line-height:1.6">天堂M式成長：變身卡／魔法娃娃／收藏／強化（G鍵）＋製作（本頁）＋血盟攻城。製作等級永久收藏、跨輪保留。</p>'
   +'<div id="lmGold" style="font-weight:900;color:#ffd75e;font-size:13px;margin:6px 0"></div>'
   +'<div id="lmMsg" style="min-height:20px;font-weight:900;font-size:13px;color:#ffd75e;line-height:1.55"></div>'
   +'<div id="lmList"></div></div>';
  document.body.appendChild(panel);
  msgEl=panel.querySelector("#lmMsg");listEl=panel.querySelector("#lmList");goldEl=panel.querySelector("#lmGold");
  panel.addEventListener("click",function(ev){var t=ev.target;
    if(t===panel||t.id==="lmClose"){close();return;}
    var b=t.closest&&t.closest("[data-craft]");if(b&&!b.disabled)craft(b.getAttribute("data-craft"));});
  /* 入口：主畫面右上選單＋大廳（選單可能晚於本模組出現，找不到就等一下再掛） */
  function hook(){var mmo=document.getElementById("mmoMenu");
    if(mmo&&!document.getElementById("lmBtn")){var b=document.createElement("button");b.type="button";b.id="lmBtn";
      b.textContent="🔨 製作";b.title="天堂M製作系統：黑鋼武器／龍鱗盔甲／血盟徽章／強化卷軸包（J 鍵）";
      b.addEventListener("click",open);b.addEventListener("pointerdown",function(ev){ev.stopPropagation();});
      mmo.appendChild(b);}
    var row=document.querySelector("#winWait .setRow");
    if(row&&!document.getElementById("lmLobbyBtn")){var b2=document.createElement("button");b2.type="button";b2.id="lmLobbyBtn";b2.className="setBtn";
      b2.textContent="🔨 天堂M製作（武器／盔甲／徽章／卷軸）";b2.addEventListener("click",open);row.appendChild(b2);}
  }
  hook();setTimeout(hook,1200);setTimeout(hook,3500);
  document.addEventListener("keydown",function(ev){
    if(ev.key&&ev.key.toLowerCase()==="j"&&!/input|textarea/i.test(document.activeElement&&document.activeElement.tagName||"")){
      if(panel.style.display==="flex")close();else open();}
    if(ev.key==="Escape"&&panel.style.display==="flex")close();});
}
function open(){if(!panel)build();
  if(window.__closeOtherModals)window.__closeOtherModals("lm");
  panel.style.display="flex";msg("");render();}
function close(){if(panel)panel.style.display="none";}
applyBonus();
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",build);else build();
window.LM_OPEN=open;window.LM_CRAFT={get:function(){return JSON.parse(JSON.stringify(st));},bonus:bonus};
})();
