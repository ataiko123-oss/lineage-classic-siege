/* game-uifix.js：由 index.html 抽出並以 defer 載入，登入第一關先顯示、主程式隨後解析，避免黑屏。內容與抽出前逐字相同。 */

(function(){
"use strict";
var S={runs:0,found:0,fixed:0,remaining:0,last:[],ms:0,at:0,announcedAt:0,vp:""};
var touched=[]; /* 本輪修復動過的元素，縮放/轉向時先還原再重測，避免舊位移疊加 */
function $(id){return document.getElementById(id);}
function visible(el){
  if(!el)return false;
  var r=el.getBoundingClientRect();
  if(r.width<2||r.height<2)return false;
  var cs=getComputedStyle(el);
  return cs.display!=="none"&&cs.visibility!=="hidden"&&parseFloat(cs.opacity||"1")>0.05;
}
function rect(el){return el.getBoundingClientRect();}
function mark(el){if(touched.indexOf(el)<0)touched.push(el);}
function move(el,dx,dy){
  el._uiDx=(el._uiDx||0)+dx;el._uiDy=(el._uiDy||0)+dy;
  el.style.translate=Math.round(el._uiDx)+"px "+Math.round(el._uiDy)+"px";
  mark(el);
}
function clearRepairs(){
  touched.forEach(function(el){
    el._uiDx=0;el._uiDy=0;el.style.translate="";
    el.style.minHeight="";el.style.maxWidth="";el.style.top="";
    el.classList.remove("uiFixHit","uiFixPanel");
  });
  touched=[];document.body.classList.remove("uiFixNoX");
}
/* 量測對象：id＋優先權（高者不動，低者避開）。彈幕/公告/區域名是暫時覆蓋層，不列入。 */
var TARGETS=[
 ["magicBar",90],["playerBars",88],["phaseClock",86],["miniWrap",84],["mmoMenu",82],
 ["shopBtn",80],["recallBtn",80],["castleBtn",80],["autoBadge",80],["goldChip",78],
 ["chatBar",75],["questTrack",45],["hnBadge",40],["netChip",35],["weatherChip",35],
 ["perfChip",30],["camHint",25],["ticker",20]
];
var NAMES={magicBar:"魔法欄",playerBars:"血魔條",phaseClock:"三段時間",miniWrap:"小地圖",
 mmoMenu:"右上選單",shopBtn:"商店鈕",recallBtn:"回捲鈕",castleBtn:"回城鈕",autoBadge:"自動圖示",
 goldChip:"金幣鈕",chatBar:"彈幕鈕",questTrack:"任務窗",hnBadge:"獎勵徽章",netChip:"上線人數",
 weatherChip:"天氣牌",perfChip:"量測牌",camHint:"操作提示",ticker:"提示文字"};
function collect(){
  var out=[];
  TARGETS.forEach(function(t){
    var el=$(t[0]);if(!visible(el))return;
    var pr=t[1];
    if(t[0]==="chatBar"&&!el.classList.contains("min"))pr=85; /* 打字中不搬走彈幕框 */
    out.push({id:t[0],el:el,pr:pr,r:rect(el)});
  });
  return out;
}
function overlap(a,b){
  var x=Math.min(a.right,b.right)-Math.max(a.left,b.left);
  var y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
  return (x>4&&y>4)?{x:x,y:y,area:x*y}:null;
}
function fixOverlap(a,b,ov,issues){
  var low=a.pr<=b.pr?a:b,high=low===a?b:a;
  issues.push(NAMES[low.id]+"與"+NAMES[high.id]+"重疊");
  if(low.id==="ticker"){ /* 提示文字縮寬避開右上選單，不搬位 */
    var w=Math.max(120,high.r.left-low.r.left-8);
    low.el.style.maxWidth=w+"px";mark(low.el);return true;
  }
  var H=innerHeight;
  /* 一次移到完全避開（不是只移重疊量，否則高面板要移很多輪）：選較近且塞得下的方向 */
  var up=low.r.bottom-high.r.top+6,down=high.r.bottom-low.r.top+6;
  var dir=up<=down?-1:1,dy=dir<0?up:down;
  var nt=low.r.top+dir*dy,nb=low.r.bottom+dir*dy;
  if(nt<4||nb>H-4){dir=-dir;dy=dir<0?up:down;nt=low.r.top+dir*dy;nb=low.r.bottom+dir*dy;}
  if(nt<4||nb>H-4){ /* 上下都塞不下：改橫移避開 */
    var W=innerWidth;
    var left=low.r.right-high.r.left+6,right=high.r.right-low.r.left+6;
    var dirx=left<=right?-1:1,dx=dirx<0?left:right;
    var nl=low.r.left+dirx*dx,nr=low.r.right+dirx*dx;
    if(nl<4||nr>W-4){dirx=-dirx;dx=dirx<0?left:right;nl=low.r.left+dirx*dx;nr=low.r.right+dirx*dx;}
    if(nl<4||nr>W-4)return false;
    move(low.el,dirx*dx,0);low.r=rect(low.el);return true;
  }
  move(low.el,0,dir*dy);low.r=rect(low.el);return true;
}
function fixOffscreen(it,issues){
  var r=it.r,W=innerWidth,H=innerHeight,dx=0,dy=0;
  if(r.left<2)dx=2-r.left;else if(r.right>W-2)dx=(W-2)-r.right;
  if(r.top<2)dy=2-r.top;else if(r.bottom>H-2)dy=(H-2)-r.bottom;
  if(!dx&&!dy)return false;
  if(r.width>W-4||r.height>H-4){ /* 比畫面還大：限寬限高捲動 */
    it.el.classList.add("uiFixPanel");mark(it.el);
  }
  move(it.el,dx,dy);it.r=rect(it.el);
  issues.push(NAMES[it.id]+"超出畫面");return true;
}
function fixSmallTouch(issues){
  var n=0,H=innerHeight;
  function grow(el,minH,label){
    if(!visible(el))return;
    if(rect(el).height>=minH)return;
    el.style.minHeight=minH+"px";mark(el);issues.push(label+"太小難點");n++;
  }
  function hit(el,label){
    if(!visible(el)||el.classList.contains("uiFixHit"))return;
    if(rect(el).height>=34)return;
    el.classList.add("uiFixHit");mark(el);issues.push(label+"太小難點");n++;
  }
  hit($("goldChip"),"金幣鈕"); /* 左上空間緊：擴點擊區不擠三段時間 */
  var menuBtns=document.querySelectorAll("#mmoMenu button");
  for(var i=0;i<menuBtns.length;i++){
    if(H>=620)grow(menuBtns[i],36,"右上選單鈕");else hit(menuBtns[i],"右上選單鈕");
  }
  var sp=document.querySelectorAll("#speedPick button");
  for(var j=0;j<sp.length;j++)grow(sp[j],40,"速度鈕");
  grow($("playerName"),40,"名稱輸入框");
  grow($("chatMini"),38,"彈幕鈕");
  return n;
}
function fixPanels(issues){
  var n=0;
  var toast=$("hnToast"); /* 提示框被 top+bottom 拉長蓋畫面：解除 top 還原高度 */
  if(visible(toast)&&rect(toast).height>innerHeight*0.45&&toast.style.top!=="auto"){
    toast.style.top="auto";mark(toast);issues.push("提示框被拉長蓋畫面");n++;
  }
  ["#centerWin .card","#hnCard","#worldMap .wmCard"].forEach(function(sel){
    var el=document.querySelector(sel);
    if(!visible(el)||el.classList.contains("uiFixPanel"))return;
    var r=rect(el);
    if(r.left<2||r.right>innerWidth-2||r.top<2||r.bottom>innerHeight-2){
      el.classList.add("uiFixPanel");mark(el);issues.push("視窗超出畫面");n++;
    }
  });
  return n;
}
function measure(force){
  if(document.hidden)return S;
  if(!force&&typeof window.__bgBusy==="function"&&window.__bgBusy())return S; /* 遊戲正卡：UI量測後臺讓路，下一輪空閒再修（手動點量測牌/轉向仍立即量） */
  var t0=performance.now();
  var vp=innerWidth+"×"+innerHeight;
  if(S.vp&&S.vp!==vp)clearRepairs(); /* 轉向/縮放：還原舊修復，依新尺寸重測 */
  S.vp=vp;
  var issues=[],fixedNow=0;
  if(document.documentElement.scrollWidth>innerWidth+2&&
     !document.body.classList.contains("uiFixNoX")){
    document.body.classList.add("uiFixNoX");issues.push("畫面橫向溢出");fixedNow++;
  }
  fixedNow+=fixSmallTouch(issues);
  fixedNow+=fixPanels(issues);
  for(var pass=0;pass<2;pass++){ /* 修完重測一輪確認，不無限迴圈 */
    var items=collect(),moved=false;
    items.forEach(function(it){if(fixOffscreen(it,issues)){fixedNow++;moved=true;}});
    items=collect();
    for(var i=0;i<items.length;i++)for(var j=i+1;j<items.length;j++){
      var a=items[i],b=items[j];
      if(a.el.contains(b.el)||b.el.contains(a.el))continue;
      var ov=overlap(a.r,b.r);
      if(!ov)continue;
      if(ov.area<Math.min(a.r.width*a.r.height,b.r.width*b.r.height)*0.08)continue; /* 輕微碰邊不算 */
      if(fixOverlap(a,b,ov,issues)){fixedNow++;moved=true;a.r=rect(a.el);b.r=rect(b.el);}
    }
    if(!moved)break;
  }
  /* 修復後重測：還剩幾處 */
  var rest=collect(),remaining=0,restNames=[];
  for(var x=0;x<rest.length;x++){
    var r=rest[x].r;
    if(r.left<-2||r.right>innerWidth+2||r.top<-2||r.bottom>innerHeight+2){remaining++;restNames.push(NAMES[rest[x].id]+"超出畫面");}
    for(var y=x+1;y<rest.length;y++){
      if(rest[x].el.contains(rest[y].el)||rest[y].el.contains(rest[x].el))continue;
      var ov2=overlap(r,rest[y].r);
      if(ov2&&ov2.area>=Math.min(r.width*r.height,rest[y].r.width*rest[y].r.height)*0.08){remaining++;restNames.push(NAMES[rest[x].id]+"與"+NAMES[rest[y].id]+"重疊");}
    }
  }
  S.runs++;S.found=issues.length;S.fixed+=fixedNow;S.remaining=remaining;
  S.last=issues.filter(function(v,idx){return issues.indexOf(v)===idx;});S.rest=restNames;
  S.ms=performance.now()-t0;S.at=Date.now();
  var chip=$("perfChip");
  if(chip)chip.title="📐 自動測量UI＋自動修復UI：每5秒量重疊／超出畫面／觸控大小／面板溢出，量到自動修；點我立刻重測。"+
    "上次量測 "+S.ms.toFixed(1)+"ms，發現 "+S.found+" 處、已修復 "+fixedNow+" 處"+
    (S.last.length?"（"+S.last.join("、")+"）":"")+"，剩餘 "+remaining+" 處"+(restNames.length?"（"+restNames.join("、")+"）":"")+"。"+
    "效能量測：同場景／同裝置／同解析度／同鏡頭角度比 Frame Time，不同裝置不能直接比。"+
    (typeof sysText==="function"?sysText():"");
  if(fixedNow>0&&typeof joined!=="undefined"&&joined&&typeof feed==="function"&&
     Date.now()-S.announcedAt>30000){
    S.announcedAt=Date.now();
    feed("🛠 自動測量UI：發現 "+S.found+" 處（"+S.last.slice(0,3).join("、")+"），已自動修復 "+fixedNow+" 處");
  }
  return S;
}
S.text=function(short){
  if(!S.runs)return short?" · 🛠UI量測中":" · 🛠 UI自動測量中";
  if(S.remaining>0)return short?" · ⚠待修"+S.remaining:" · ⚠ UI待修 "+S.remaining+" 處";
  if(S.fixed>0)return short?" · 🛠修復"+S.fixed+"✓":" · 🛠 UI已自動修復 "+S.fixed+" 處✓";
  return short?" · 🛠正常✓":" · 🛠 UI量測正常✓";
};
S.measure=measure;
window.__UI_FIX=S;
var timer=null;
function schedule(){
  clearTimeout(timer);
  timer=setTimeout(function(){ /* 🛠 後臺慢慢修：先排下一輪、量測排空閒佇列；正卡時量測丟棄也不中斷巡檢排程 */
    schedule();
    if(window.__idleRun)window.__idleRun(function(){measure();},6000,0,"ui-measure");
    else measure();
  },S.ms>8?12000:5000); /* 量測慢就降頻，不卡遊戲 */
}
var rz=null;
addEventListener("resize",function(){clearTimeout(rz);rz=setTimeout(function(){measure(true);},250);});
addEventListener("orientationchange",function(){clearTimeout(rz);rz=setTimeout(function(){measure(true);},350);});
document.addEventListener("visibilitychange",function(){if(!document.hidden)measure(true);});
var chip=$("perfChip");
if(chip)chip.addEventListener("click",function(e){e.stopPropagation();measure(true);});
setTimeout(function(){if(!window.__introOpen)measure(true);},3500); /* 修登入卡住：開場/選角期間不強制量測版面搶主執行緒 */
if(window.__idleRun)window.__idleRun(function(){measure();},8000,0,"ui-measure");
schedule();
})();
