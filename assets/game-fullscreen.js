/* game-fullscreen.js：由 index.html 抽出並以 defer 載入，登入第一關先顯示、主程式隨後解析，避免黑屏。內容與抽出前逐字相同。 */

/* ===== 直向／橫向滿版固定（不自動全螢幕、畫面不跳動）=====
   版面尺寸開機量好一次就鎖定：網址列/宿主工具列伸縮、鍵盤、全螢幕切換都不改版面，
   視窗介面（任務/地圖/血條/商店/魔法欄）位置固定不跳；只有直橫翻轉或寬度大改才重新套用一次。
   不再第一次觸碰就自動進全螢幕——那會讓畫面尺寸跳一次、解析度跟著跳（2026-12-28 使用者要求）。 */
(function(){
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
var pseudoFs=false,attempts=0,wasFs=false,userExited=false;
var lastW=0,lastH=0;
function applyViewport(force){
  var vv=window.visualViewport;
  var w=Math.round((vv&&vv.width)||window.innerWidth||document.documentElement.clientWidth||0);
  var h=Math.round((vv&&vv.height)||window.innerHeight||document.documentElement.clientHeight||0);
  if(!w||!h)return;
  /* 版面鎖定不跳動（2026-12-28）：高度變化（網址列/工具列/鍵盤/全螢幕）一律不改版面；
     只有直橫翻轉、或寬度大改 >25%（桌機拉視窗/分割畫面）才重新套用一次。
     進場前（大廳）寬高小幅跟上宿主尺寸，進場後鎖死。 */
  var flip=lastW&&((lastW>=lastH)!==(w>=h));
  var inGame=(typeof joined!=="undefined"&&joined);
  if(lastW&&!flip){
    if(inGame){if(Math.abs(w-lastW)<=lastW*.25)return;}
    else if(Math.abs(w-lastW)<=2&&Math.abs(h-lastH)<=8)return;
  }
  lastW=w;lastH=h;
  var root=document.documentElement;
  root.style.setProperty("--app-w",w+"px");
  root.style.setProperty("--app-h",h+"px");
  document.body.setAttribute("data-orient",w>=h?"landscape":"portrait");
  try{if(typeof resize==="function")resize(!!force);}catch(e){}
}
var schedPending=false;
function schedule(force){
  if(schedPending&&!force)return;schedPending=true;
  requestAnimationFrame(function(){schedPending=false;applyViewport(force);});
  setTimeout(function(){applyViewport(force);},250); /* 旋轉/全螢幕後尺寸穩定再補一次 */
}
function unlockOrientation(){
  try{
    if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock();
  }catch(e){}
}
function tryReq(el){
  if(!el)return Promise.resolve(false);
  var req=el.requestFullscreen||el.webkitRequestFullscreen||el.mozRequestFullScreen||el.msRequestFullscreen;
  if(!req)return Promise.resolve(false);
  return new Promise(function(resolve){
    var settled=false;
    function done(v){if(!settled){settled=true;resolve(v);}}
    try{
      var r;
      try{r=req.call(el,{navigationUI:"hide"});}catch(e1){r=req.call(el);}
      if(r&&typeof r.then==="function")r.then(function(){done(true);},function(){done(false);});
      else setTimeout(function(){done(!!fsEl());},90); /* Safari 同步版：等事件確認真的進了 */
    }catch(e){done(false);}
    setTimeout(function(){done(!!fsEl());},600); /* 保底不卡住 */
  });
}
function enterDirect(){
  if(attempts>=2||userExited||fsEl())return; /* 最多試兩次（按下＋放開），失敗就滿版，不黑閃重試 */
  attempts++;
  var cands=[document.documentElement]; /* 只試一次根元素，失敗就滿版，不連環重試造成黑閃 */
  var i=0;
  (function next(){
    if(i>=cands.length){
      /* 不允許真正全螢幕：滿版備援填滿整個畫面並捲動收起網址列，靜默不打擾 */
      pseudoFs=true;
      document.body.classList.add("pseudo-fs");
      schedule();
      try{window.scrollTo(0,1);}catch(e){}
      setTimeout(function(){try{window.scrollTo(0,1);}catch(e){}schedule();},120);
      return;
    }
    tryReq(cands[i++]).then(function(ok){
      if(ok||fsEl()){pseudoFs=false;document.body.classList.remove("pseudo-fs");
        unlockOrientation();schedule();return;}
      next();
    });
  })();
}
/* 不自動進全螢幕（2026-12-28）：第一次觸碰進全螢幕會讓版面與解析度跳一次；
   改為滿版固定顯示，畫面不跳動。enterDirect 保留但不再自動觸發。 */
["fullscreenchange","webkitfullscreenchange"].forEach(function(n){
  document.addEventListener(n,function(){
    if(fsEl()){wasFs=true;unlockOrientation();}
    else if(wasFs){userExited=true;wasFs=false;} /* 玩家自己退出：不再強制全螢幕 */
    schedule(true); /* 進出全螢幕是真尺寸變化，強制套用一次 */
  });
});
window.addEventListener("resize",function(){schedule();});
window.addEventListener("orientationchange",function(){schedule(true);});
if(window.visualViewport){
  window.visualViewport.addEventListener("resize",function(){schedule();});
}
if(screen.orientation&&screen.orientation.addEventListener)
  screen.orientation.addEventListener("change",function(){schedule(true);});
unlockOrientation();
schedule();
})();

