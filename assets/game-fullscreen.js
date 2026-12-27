/* game-fullscreen.js：由 index.html 抽出並以 defer 載入，登入第一關先顯示、主程式隨後解析，避免黑屏。內容與抽出前逐字相同。 */

/* ===== 直向／橫向直接全螢幕（無按鈕） =====
   畫面永遠以 visualViewport 尺寸填滿整個視窗（直拿、橫拿、旋轉、網址列收合都即時跟上）；
   瀏覽器規定要有使用者手勢才能進真正全螢幕，所以第一次觸碰／按鍵就自動進入，不用按任何按鈕。
   不鎖方向——直向橫向都可以，旋轉手機自動跟上。內嵌視窗（App、itch.io iframe、iPhone Safari）
   不允許真正全螢幕時，靜默維持滿版填滿，不跳提示、不反覆重試造成黑閃。
   玩家自己退出全螢幕（Esc／手勢）後尊重選擇，不再強制拉回。 */
(function(){
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
var pseudoFs=false,attempts=0,wasFs=false,userExited=false;
var lastW=0,lastH=0;
function applyViewport(){
  var vv=window.visualViewport;
  var w=Math.round((vv&&vv.width)||window.innerWidth||document.documentElement.clientWidth||0);
  var h=Math.round((vv&&vv.height)||window.innerHeight||document.documentElement.clientHeight||0);
  if(!w||!h)return;
  var root=document.documentElement;
  root.style.setProperty("--app-w",w+"px");
  root.style.setProperty("--app-h",h+"px");
  document.body.setAttribute("data-orient",w>=h?"landscape":"portrait");
  if(Math.abs(w-lastW)>2||Math.abs(h-lastH)>2){
    lastW=w;lastH=h;
    try{if(typeof resize==="function")resize();}catch(e){}
  }
}
var schedPending=false;
function schedule(){
  if(schedPending)return;schedPending=true;
  requestAnimationFrame(function(){schedPending=false;applyViewport();});
  setTimeout(applyViewport,250); /* 旋轉/全螢幕後尺寸穩定再補一次 */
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
/* 第一次觸碰／點擊／按鍵（打字欄位除外）就直接全螢幕；只試一次，不黑閃重試 */
function firstGesture(ev){
  if(window.__introOpen)return;
  if(window.__introClosedAt&&Date.now()-window.__introClosedAt<900)return; /* 關開場的那一下不觸發全螢幕，避免黑屏進不去 */ /* 開場期間不搶全螢幕：避免畫面位移讓「關閉開場」點不到／黑屏進不去 */
  var t=ev&&ev.target;
  if(t&&t.closest&&t.closest("button,input,textarea,select,a,details,summary,label,#centerWin,#intro"))return; /* 按鈕/大廳點擊不觸發全螢幕，進遊戲後第一次碰畫面才進 */
  enterDirect();
}
document.addEventListener("pointerdown",firstGesture,true);
document.addEventListener("touchend",firstGesture,true);
document.addEventListener("click",firstGesture,true);
document.addEventListener("keydown",firstGesture,true);
["fullscreenchange","webkitfullscreenchange"].forEach(function(n){
  document.addEventListener(n,function(){
    if(fsEl()){wasFs=true;unlockOrientation();}
    else if(wasFs){userExited=true;wasFs=false;} /* 玩家自己退出：不再強制全螢幕 */
    schedule();
  });
});
window.addEventListener("resize",schedule);
window.addEventListener("orientationchange",schedule);
if(window.visualViewport){
  window.visualViewport.addEventListener("resize",schedule);
}
if(screen.orientation&&screen.orientation.addEventListener)
  screen.orientation.addEventListener("change",schedule);
unlockOrientation();
schedule();
})();

