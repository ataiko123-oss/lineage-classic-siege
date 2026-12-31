/* game-gpu.js：由 index.html 抽出並以 defer 載入，登入第一關先顯示、主程式隨後解析，避免黑屏。內容與抽出前逐字相同。 */

(function(){
"use strict";
if(typeof HWACCEL==="undefined")return;
/* --- GPU 計時：包住 renderer.render，timer query 量 GPU 真實耗時（非阻塞輪詢） --- */
function wrapRenderer(r){
  if(HWACCEL.mode==="off")return; /* 硬體加速關：不包 render、不做 GPU timer query 量測，呈現路徑最單純不跳動 */
  if(!r||r._hwWrapped)return;r._hwWrapped=true;
  var gl=null,ext=null;
  try{gl=r.getContext();
    if(gl&&typeof WebGL2RenderingContext!=="undefined"&&gl instanceof WebGL2RenderingContext&&
       !(typeof SYS!=="undefined"&&(SYS.software||SYS.noGL))) /* 軟體渲染量 GPU 耗時沒意義、輪詢還會堵管線 */
      ext=gl.getExtension("EXT_disjoint_timer_query_webgl2");}catch(e){}
  HWACCEL.timerQuery=!!ext;
  var orig=r.render.bind(r),pending=[],frameNo=0;
  r.render=function(scene,camera){
    frameNo++;
    var q=null;
    if(ext&&frameNo%3===0&&pending.length<4){try{q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);}catch(e){q=null;}} /* 抽樣量測：每3幀量一次，量測本身不拖幀 */
    orig(scene,camera);
    if(q){try{gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(q);}catch(e){}}
    try{var info=r.info&&r.info.render;
      if(info){HWACCEL.drawCalls=info.calls;HWACCEL.triangles=info.triangles;}}catch(e){}
    if(frameNo%6!==0)return; /* 每6幀才輪詢結果，不跟 GPU 管線同步等待 */
    while(pending.length){
      var pq=pending[0],avail=false,disjoint=false;
      try{avail=gl.getQueryParameter(pq,gl.QUERY_RESULT_AVAILABLE);
        disjoint=!!gl.getParameter(ext.GPU_DISJOINT_EXT);}catch(e){avail=true;}
      if(!avail)break;
      pending.shift();
      if(!disjoint){try{var ms=gl.getQueryParameter(pq,gl.QUERY_RESULT)/1e6;
        if(ms>0&&ms<100){HWACCEL.gpuMs=HWACCEL.gpuSamples?HWACCEL.gpuMs*.9+ms*.1:ms;
          HWACCEL.gpuSamples++;}}catch(e){}}
      try{gl.deleteQuery(pq);}catch(e){}
    }
  };
}
setInterval(function(){ /* 驅動重置重建 renderer 後自動再包上 */
  if(typeof G3!=="undefined"&&G3&&G3.renderer)wrapRenderer(G3.renderer);
},2000);
/* --- 圖片硬體解碼預熱：空閒時先解封面/開場/地面材質，進場不卡解碼 --- */
(function(){
  var warmTries=0;
  var warm=function(){
    if(HWACCEL.mode==="off")return; /* 硬體加速關：不做圖片硬體解碼預熱 */
    if(typeof joined==="undefined"||!joined){if(++warmTries<3)setTimeout(scheduleWarm,20000);return;} /* 修登入卡住：未進場不預熱解碼封面/開場圖搶頻寬與CPU */
    ["assets/w-ground.jpg","assets/w-wall.jpg","assets/w-floor.jpg","assets/w-roof.jpg","assets/w-wood.jpg"].forEach(function(src){
      try{
        if(window.createImageBitmap&&window.fetch){
          fetch(src).then(function(r){return r.blob();})
            .then(function(b){return createImageBitmap(b);})
            .then(function(bm){HWACCEL.imgDecode=(HWACCEL.imgDecode||0)+1;
              if(bm.close)bm.close();}).catch(function(){});
        }else{var im=new Image();im.src=src;
          if(im.decode)im.decode().then(function(){
            HWACCEL.imgDecode=(HWACCEL.imgDecode||0)+1;}).catch(function(){});}
      }catch(e){}
    });
  };
  var scheduleWarm=function(){
    if(window.__idleRun)window.__idleRun(warm,15000,0,"image-warm");
    else setTimeout(warm,8000);};
  scheduleWarm(); /* 真空閒才預熱，不在登入/進場時搶 CPU 解碼 */
})();
/* --- 設定開關＋即時狀態 --- */
function hwStatusText(){
  var soft=(typeof SYS!=="undefined"&&(SYS.noGL||SYS.software));
  var head="⚡ 硬體加速："+hwModeLabel()+
    (HWACCEL.mode==="off"?"（不指定高性能GPU、不用低延遲呈現與GPU合成層，同步呈現＋解析度固定，畫面不跳動）":
     soft?"（⚠️ 瀏覽器軟體渲染，硬體加速未啟用）":
     "（"+(HWACCEL.power==="high-performance"?"高性能GPU":HWACCEL.power==="low-power"?"省電GPU":"瀏覽器選GPU")+
     (HWACCEL.desync?"＋低延遲呈現":"")+(HWACCEL.compositing?"＋GPU合成層":"")+
     (HWACCEL.precompiled?"＋著色器預編譯✓":"")+"）");
  var res=(typeof qDpr==="function")?"\n解析度"+(typeof resModeLabel==="function"?resModeLabel():"原本")+"：3D "+qDpr().toFixed(2)+" 倍／名牌層 "+qOverlayDpr().toFixed(2)+" 倍（固定不跳動，設定上方按鈕可改）· 畫面"+(typeof screenModeLabel==="function"?screenModeLabel():"原本"):"";
  var gpu=res+((typeof SYS!=="undefined"&&SYS.probed)?
    "\nGPU "+SYS.gpu+" · "+(SYS.glVer||"WebGL")+" · 驅動後端 "+SYS.driver:"");
  var meas=HWACCEL.gpuSamples>20?
    "\nGPU 實測 "+HWACCEL.gpuMs.toFixed(1)+"ms/幀 · 繪圖呼叫 "+HWACCEL.drawCalls+
    " · 三角形 "+Number(HWACCEL.triangles||0).toLocaleString():"";
  var hint=(soft&&HWACCEL.mode!=="off")?
    "\n開啟方法：瀏覽器「設定 → 系統」開啟「使用硬體加速」後重新整理本頁；目前已自動退省電畫質，照常玩不黑屏。":"";
  return head+gpu+meas+hint;
}
HWACCEL.statusText=hwStatusText;
var _hwEls=null;
function hwSyncUI(){
  if(typeof winOpen!=="undefined"&&winOpen!=="winSettings")return; /* 設定視窗沒開：不查 DOM、不組狀態字串，後臺不搶幀 */
  hwApplyCompositing();
  if(!_hwEls)_hwEls={btn:document.getElementById("setHwBtn"),st:document.getElementById("hwStatus"),
    lb:document.getElementById("setLagBtn"),ls:document.getElementById("lagStatus")};
  var btn=_hwEls.btn;
  if(btn){var t="⚡ 硬體加速："+hwModeLabel()+"（點切換 "+hwNextLabel(HWACCEL.mode)+"）";
    if(btn.textContent!==t)btn.textContent=t;}
  var st=_hwEls.st;
  if(st){var txt=hwStatusText();if(st.textContent!==txt)st.textContent=txt;}
  var lb=_hwEls.lb,lg=window.__LAG;
  if(lb&&lg){var lt="🚦 自動防LAG："+(lg.enabled?"開":"關")+"（點切換"+(lg.enabled?"關":"開")+"）"+
    (lg.level>0?" · L"+lg.level+" "+lg.cause:" · 流暢✓");
    if(lb.textContent!==lt)lb.textContent=lt;}
  var ls=_hwEls.ls;
  if(ls&&lg){var ltxt=lg.statusText();if(ls.textContent!==ltxt)ls.textContent=ltxt;}
}
var hwBtn=document.getElementById("setHwBtn");
if(hwBtn)hwBtn.addEventListener("click",function(){
  HWACCEL.mode=hwNextMode(HWACCEL.mode); /* 關→自動→全開→省電→關 */
  try{localStorage.setItem("lwHwAccelV1",HWACCEL.mode);}catch(e){}
  if(window.__settingsChanged)window.__settingsChanged(); /* 硬體加速設定同步到瀏覽器/卡片 */
  hwApplyCompositing(); /* 合成層立即生效 */
  hwSyncUI();
  if(typeof feed==="function")feed("⚡ 硬體加速："+hwModeLabel()+
    (HWACCEL.mode==="off"?"（不指定高性能GPU、同步呈現、解析度固定，畫面不跳動）":
     HWACCEL.mode==="eco"?"（低功耗GPU＋關合成層，不耗電不發燙）":
     HWACCEL.mode==="full"?"（強制高性能GPU＋GPU合成層）":
     "（高性能GPU優先、低電量自動退省電）")+
    "；GPU 指定下次重新整理生效，合成層已立即生效");
});
var lagBtn=document.getElementById("setLagBtn");
if(lagBtn)lagBtn.addEventListener("click",function(){
  var lg=window.__LAG;if(!lg)return;
  lg.enabled=!lg.enabled;
  try{localStorage.setItem("lwLagGovV1",lg.enabled?"on":"off");}catch(e){}
  if(window.__settingsChanged)window.__settingsChanged(); /* 自動防LAG設定同步到瀏覽器/卡片 */
  if(!lg.enabled&&lg.level>0&&typeof lagApply==="function")lagApply(0,"已手動關閉自動防LAG");
  hwSyncUI();
  if(typeof feed==="function")feed("🚦 自動防LAG："+(lg.enabled?
    "開（量測GPU/CPU/UI/網路/記憶體找卡頓原因，分級關閉不必要的程式與網路，流暢自動恢復）":
    "關（背景程式與網路全開，不再自動降載）"));
});
hwSyncUI();
setInterval(hwSyncUI,2000);
})();
