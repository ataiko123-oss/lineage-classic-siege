/* game-main.js：由 index.html 抽出並以 defer 載入，登入第一關先顯示、主程式隨後解析，避免黑屏。內容與抽出前逐字相同。 */

"use strict";
/* ===== 固定化（2026-12-28）：除抽獎箱外，所有隨機改成固定 =====
   機率型（暴擊/閃避/掉落/強化/爆掉/觸發BUFF/控場/電腦買箱/變身等）改「固定累積觸發」：
   每次判定累積該機率，累滿1就觸發一次——長期比例與原機率相同，但間隔固定、可預期，不再看運氣。
   傷害/金幣/裝備分數改固定值不浮動；地圖/村莊/獵場/世界王/天氣/晝夜/名字/音樂/喊話每輪固定同一套；
   位置/粒子/巡邏等改固定序列（黃金比例低差異序列）散佈，畫面不呆板但每次都一樣。
   唯一保留真隨機：商店抽獎箱（開箱內容）與連線識別碼（防撞號，屬技術必要）。 */
var _fixedSeqN=0,_fixedByKey={},_fixedAcc={};
function fixed01(){_fixedSeqN++;var v=_fixedSeqN*0.6180339887498949;return v-Math.floor(v);}
function fixedSeq(key){var n=(_fixedByKey[key]=(_fixedByKey[key]||0)+1);
  var h=0;for(var i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))%997;
  var v=n*0.6180339887498949+h*0.001618;return v-Math.floor(v);}
function fixedChance(owner,key,p){ /* 固定累積觸發：p=原機率，累滿1觸發 */
  if(!(p>0))return false;if(p>=1)return true;
  var id=(owner&&owner.id!=null)?"u"+owner.id:(owner&&owner.name)?"n"+owner.name:"g";
  var k=id+"|"+key,v=(_fixedAcc[k]==null?.5:_fixedAcc[k])+p; /* 起始累積0.5：高固定成功比例第一次就成功、不會先必失敗 */
  if(v>=1){_fixedAcc[k]=v-1;return true;}
  _fixedAcc[k]=v;return false;}
function fixedCyclePick(arr,key){ /* 依序輪替：喊話/音樂/音效/台詞照順序輪，不隨機 */
  if(!arr||!arr.length)return undefined;
  var n=(_fixedByKey[key]=(_fixedByKey[key]||0)+1);
  return arr[(n-1)%arr.length];}
function boxRand(a,b){return a+Math.random()*(b-a);} /* 抽獎箱專用真隨機（唯一保留） */
/* ================= 世界設定：大城堡＋兩層城門（外城門／內城門，左右各兩層塔樓）＋守護塔封王冠 ================= */
var WORLD={w:7100,h:5390}; /* 🗺️ 六組共30人地圖：7100×5390，兩座城大小一樣（各2100×1460、南北鏡像、城牆塔樓配置相同），主村、六血盟村莊與出生地每輪固定 */
var CX=3550,CY=2590; // 地圖中軸（CY=3D原點）；地圖正中央=（WORLD.w/2, WORLD.h/2）=（3550,2695），主村就固定在正中央
var CASTLE={x:CX-1050,y:270,w:2100,h:1460}; /* 城堡做大：寬2100×深1460（原1560×1080），參考天堂經典版亞丁城：灰石大磚高牆、藍灰尖塔、垂掛旗幟；主城每輪隨機落點（西／中／東） */
var INNER_CASTLE={x:CX-555,y:635,w:1110,h:730};    /* 內城做大：中庭守護塔四周的內城牆，只有一個城門（南側內城門），中庭寬敞不擠 */
var GATE={x:CX,y:1730};                           // 北城外城南牆中點（主村往北路線的城前終點）
var GATE_S={x:CX,y:1730},GATE_N={x:CX,y:270},GATE_W={x:CX-1050,y:1000},GATE_E={x:CX+1050,y:1000}; /* 外城只有左側（西）與右側（東）兩邊城門；南北牆完整無門，破左門或右門進外城庭院 */
var GATE_L=GATE_W,GATE_R=GATE_E;    /* 外城左門／右門（同一物件，搬移時只移一次） */
var GATE_OUT={x:CX,y:1875},GATE_IN={x:CX,y:1600};
var INNER_GATE={x:CX,y:1365};                     // 內城南門
var INNER_S={x:CX,y:1365},INNER_N={x:CX,y:635},INNER_W={x:CX-555,y:1000},INNER_E={x:CX+555,y:1000}; /* 內城只有一個城門：南側 INNER_S；其餘三面完整城牆無門 */
var INNER_OUT={x:CX,y:1525},INNER_IN={x:CX,y:1210};
var THRONE={x:CX,y:790};                          // 王座在內城北側（守護塔北方）
var GUARD_TOWER={x:CX,y:1000};                    // 守護塔在內城中庭正中央：打破守護塔掉皇冠可奪，不需再殺君主
var CROWN={x:GUARD_TOWER.x,y:GUARD_TOWER.y};       // 皇冠掉落在中庭守護塔處
var KING_HOME={x:CX+205,y:870};                   // 反王肯恩站在王座右側（固定強度、不再改變）
var WITCH_HOME0={x:CX-205,y:4520};                // 魔女賽尼斯在南城艾爾摩城，守王座旁（與北城反王肯恩鏡像站位，固定強度、會攻擊闖入南城者）
/* ===== 兩座城大小一樣（2026-12-29）：北城叫亞丁城（反王肯恩守，上）＋南城叫艾爾摩城（魔女賽尼斯守，下），亞丁城鎮在兩城之間 =====
   兩城同為 2100×1460、內城同為 1110×730、南北鏡像：外城左右兩門、內城一門、四角塔＋門塔＋正面箭塔數量相同，
   兩城箭塔都會攻擊靠近的敵人；反王肯恩守北城王座、魔女賽尼斯守南城王座，兩位城主都會攻擊闖入自己城裡的人。
   兩城城牆上各有八名弓手、城內各有八名城堡警衛會主動打人；兩城城門都要打破才能進，
   守護塔打破掉王冠。攻城結束後進入雙城對戰：北城城主（奪冠血盟）守北城、南城城主（其餘最強血盟）入主南城，
   其他四血盟自由加入北城／南城陣營（電腦自由選邊加入人少的一邊、真人點左下陣營鈕隨時換邊），
   兩軍在亞丁城鎮交戰，並依序打破對方外城門、內城門、守護塔掉王冠判勝。 */
var CASTLE2={x:CX-1050,y:3660,w:2100,h:1460};      /* 南城艾爾摩城外城：與北城 CASTLE 大小完全一樣（2100×1460），南北鏡像對望 */
var CASTLE2_INNER={x:CX-555,y:4025,w:1110,h:730};  /* 南城內城：與北城內城一樣大（1110×730），鏡像位置 */
var CASTLE2_GATE={x:CX,y:3660};                    /* 南城北牆正面中點（雙城對戰攻打目標，與北城南牆正面鏡像） */
var CASTLE2_GATE_W={x:CX-1050,y:4390},CASTLE2_GATE_E={x:CX+1050,y:4390}; /* 南城艾爾摩城左右外城門兩個：左門在西牆、右門在東牆（與北城一樣左右兩門，門扇有血量、要打破才能進） */
var CASTLE2_INNER_GATE={x:CX,y:4025};              /* 南城艾爾摩城一個內城門：內城北門（面向北城，與北城內城南門鏡像，門扇有血量可攻破） */
var CASTLE2_KEEP={x:CX,y:4390};                    /* 南城守護塔（內城中庭正中央，與北城守護塔鏡像，打破掉王冠） */
var CASTLE2_THRONE={x:CX,y:4600};                  /* 南城王座（賽尼斯守在王座旁，與北城王座鏡像） */
var DUAL=null;                                     /* 雙城對戰狀態：攻城結束瞬間陣營歸屬，null=未開戰 */
var DUAL_CASTLE_HP=2400;                           /* 雙城守護塔耐久（與守護塔同血量）：破外城門→內城門→打破守護塔掉王冠判勝 */
function dualActive(){return !!(DUAL&&typeof postSiege!=="undefined"&&postSiege);}
function dualSideOf(f){return DUAL&&f>=0&&f<6?DUAL.side[f]:-1;}
function dualAllyF(a,b){return dualActive()&&a>=0&&b>=0&&a!==b&&DUAL.side[a]===DUAL.side[b];}
function dualEnemyF(a,b){return a>=0&&b>=0&&a!==b&&(!dualActive()||DUAL.side[a]!==DUAL.side[b]);}
function dualCastleName(side){return side===0?"北城·亞丁城":"南城·艾爾摩城";}
function dualOwner(side){return DUAL?(side===0?DUAL.north:DUAL.south):-1;}
function dualSideFactions(side){var out=[];if(DUAL)for(var i=0;i<6;i++)if(DUAL.side[i]===side)out.push(i);return out;}
function dualSideNames(side){return dualSideFactions(side).map(function(f){return FACTIONS[f].name;}).join("＋");}
function inCastle2(x,y){return x>CASTLE2.x+18&&x<CASTLE2.x+CASTLE2.w-18&&y>CASTLE2.y+18&&y<CASTLE2.y+CASTLE2.h-18;}
function zoneOf2(x,y){ /* 南城：0=城外 1=庭院 2=內城 */
  if(!inCastle2(x,y))return 0;
  return (x>CASTLE2_INNER.x+18&&x<CASTLE2_INNER.x+CASTLE2_INNER.w-18&&
          y>CASTLE2_INNER.y+18&&y<CASTLE2_INNER.y+CASTLE2_INNER.h-18)?2:1;}
function dualFront(side){return side===0?{x:CX,y:2050}:{x:CX,y:3520};} /* 兩軍集結／重生：各自城堡前方 */
function dualRallyPos(u){ /* 集結隊形：同邊三盟各一列、每列五人，15 人整隊出發 */
  var side=dualSideOf(u.faction),list=dualSideFactions(side),order=Math.max(0,list.indexOf(u.faction));
  var form=order*5+Math.max(0,Math.min(4,u.slot||0)),c=dualFront(side);
  return{x:c.x+((form%5)-2)*112,y:c.y+(Math.floor(form/5)-1)*86};}
var DUAL_OBJ=[{x:CX,y:1730,alive:true,isDualCastle:true,side:0,name:"北城·亞丁城"},
              {x:CX,y:3660,alive:true,isDualCastle:true,side:1,name:"南城·艾爾摩城"}]; /* 可被攻打的城堡物件：兩城正面牆中點，耐久相同 */
var GATE_DIRS={s:{x:0,y:1},n:{x:0,y:-1},w:{x:-1,y:0},e:{x:1,y:0}}; /* 城門朝外方向：南門朝南、北門朝北… */
function gateApproach(gt,distOut){var d=GATE_DIRS[gt.side]||GATE_DIRS.s;return{x:gt.x+d.x*distOut,y:gt.y+d.y*distOut};} /* 門外接近點 */
function gateInside(gt,distIn){var d=GATE_DIRS[gt.side]||GATE_DIRS.s;return{x:gt.x-d.x*distIn,y:gt.y-d.y*distIn};} /* 門內落點 */
var GAME_TIME=9*60;           /* 一般整輪九分鐘：打怪3分鐘＋一般攻城3分鐘＋攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）（大攻城整輪11分鐘） */
var HUNT_TIME=3*60;           /* 第一階段：野外打怪升級＋PK 三分鐘（野外音樂；有新玩家加入就從打怪時間重新開始） */
var SIEGE_TIME=3*60;          /* 第二階段一般攻城三分鐘（兩台攻城車：左門一台、右門一台） */
var BIG_SIEGE_TIME=5*60;      /* 大攻城五分鐘：有三名玩家變大攻城（四台攻城車：左門兩台、右門兩台），結束銜接攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營） */
var BIG_SIEGE_HUMANS=3;       /* 真人玩家滿三名就變大攻城五分鐘，未滿三名是一般攻城三分鐘 */
var MAX_GAME_TIME=HUNT_TIME+BIG_SIEGE_TIME+3*60; /* 大攻城整輪11分鐘：同步/還原計時上限 */
var POST_TIME=3*60;           /* 第三階段：攻城結束後雙城對戰三分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營；不刷野怪，兩軍互打並破對方城門打守護塔掉王冠） */
var postSiege=false;          /* true=攻城結束後雙城對戰階段（最後3分鐘） */
function isHuntPhase(){return phase===1||postSiege;} /* 打怪階段或雙城對戰：撿裝/技能照野外規則（雙城不刷野怪，索敵另走 dualThink） */
/* 六個安全區村莊：六支血盟各有一個自己的石造城鎮，沿城門南方大弧線等角分佈八處（每輪固定位置、離城門等距），
每個村莊離城門距離相近、野外空間大，各有一條路線連到地圖正中央的主村；
出生與重生在自己血盟村莊，村內回血回魔、不可 PK，野怪不進任何村莊 */
var VILLAGES=[ /* 六個血盟村莊（六組、共30人）：固定弧形佈局——以城門為圓心半徑3000、南方半圓等角分佈六村，離城門距離相同保公平、每輪位置固定不變（主城與主村也固定） */
{name:"說話之島",x:6505,y:2396,rx:340,ry:220},
{name:"肯特村",x:5779,y:3882,rx:340,ry:220},
{name:"風木村",x:5095,y:4447,rx:340,ry:220},
{name:"銀騎士村",x:2005,y:4447,rx:340,ry:220},
{name:"海音村",x:1321,y:3882,rx:340,ry:220},
{name:"古魯丁村",x:595,y:2396,rx:340,ry:220},
];
/* 主村亞丁城鎮：在地圖正中央（3550,2695＝WORLD 7100×5390 的正中心，北城亞丁城與南城艾爾摩城之間等距），
   大型中立安全區；路線也連著他——六個血盟村莊各有一條路線通到主村，主村再往北連北城、往南連南城，
   全部路線以主村為樞紐匯集。有商店 NPC、噴泉、市集與盟屋空地；
   買盟屋後攻城階段死亡在亞丁城鎮復活、沒買盟屋仍回自己血盟村莊（購買後立即生效），打怪階段復活在自己血盟村莊；村內不可 PK、野怪不進 */
VILLAGES.forEach(function(v){v.rx=405;v.ry=262;}); /* 六村固定弧形位置不縮放，只放大村莊範圍不擠 */
var MAP_CENTER={x:WORLD.w/2,y:WORLD.h/2}; /* 地圖正中央（3550,2695） */
var MAIN_VILLAGE={name:"亞丁城鎮",x:MAP_CENTER.x,y:MAP_CENTER.y,rx:625,ry:398,main:true}; /* 主村在地圖正中央：亞丁城鎮安全區擴大，北距北城南牆、南距南城北牆各965等距 */
var SOUTH_ROAD_END={x:CX,y:3515}; /* 主村往南路線終點：南城艾爾摩城北牆前（城牆 y=3660 前145） */
/* 路線樞紐（路線也連著主村）：六村→主村（正中央）＋主村→北城城前＋主村→南城城前，共八段；
   3D官道、2D地面、小地圖/世界地圖、官道疾行與樹木避讓共用同一組路段，永遠一致。路段物件重用不重建（防LAG）。 */
var ROAD_SEGS=[];for(var _ri=0;_ri<8;_ri++)ROAD_SEGS.push({ax:0,ay:0,bx:0,by:0,color:"#ffd75e",label:""});
function roadSegments(){
  for(var i=0;i<VILLAGES.length;i++){var v=VILLAGES[i],s=ROAD_SEGS[i];
    s.ax=v.x;s.ay=v.y-40;s.bx=MAIN_VILLAGE.x;s.by=MAIN_VILLAGE.y;
    s.color=(typeof FACTIONS!=="undefined"&&FACTIONS[i])?FACTIONS[i].color:"#ffd75e";
    s.label="🛣️ "+v.name+" → 主村（地圖正中央）";}
  var sn=ROAD_SEGS[6];sn.ax=MAIN_VILLAGE.x;sn.ay=MAIN_VILLAGE.y;sn.bx=GATE_OUT.x;sn.by=GATE_OUT.y;
  sn.color="#ffd75e";sn.label="🛣️ 主村 → 北城·亞丁城";
  var ss=ROAD_SEGS[7];ss.ax=MAIN_VILLAGE.x;ss.ay=MAIN_VILLAGE.y;ss.bx=SOUTH_ROAD_END.x;ss.by=SOUTH_ROAD_END.y;
  ss.color="#c4b5fd";ss.label="🛣️ 主村 → 南城·艾爾摩城";
  return ROAD_SEGS;}
var ALL_SAFE=VILLAGES.concat([MAIN_VILLAGE]); /* 全部安全區：六血盟村莊＋主村亞丁城鎮（主村在地圖正中央） */
/* 商店 NPC：每個村莊一名（站在村裡有招牌），亞丁城鎮兩名（道具裝備商人／技能導師）；點 NPC 或商店按鈕開商店 */
var SHOP_NPCS=[];
VILLAGES.forEach(function(v,vi){SHOP_NPCS.push({x:v.x+125,y:v.y-30,f:vi,vil:vi,cls:"mage",label:"🛒 商店NPC",sub:"只有抽獎箱"});});
SHOP_NPCS.push({x:MAIN_VILLAGE.x-205,y:MAIN_VILLAGE.y-72,ox:-205,oy:-72,main:true,f:4,cls:"mage",label:"🛒 抽獎箱商人",sub:"只有抽獎箱"});
SHOP_NPCS.push({x:MAIN_VILLAGE.x+205,y:MAIN_VILLAGE.y-72,ox:205,oy:-72,main:true,f:3,cls:"prince",label:"📚 技能導師",sub:"學新技能·自動施放"});
/* 盟屋空地：只有主村亞丁城鎮六塊（六組各一塊），血盟村莊不賣盟屋；
   買下後盟屋不顯示任何血盟圖示，成員在盟屋範圍回血更快＋能力加成、按回捲直接回主村，盟屋每輪歸0 */
var CLAN_PLOTS=[]; /* 只有主村（亞丁城鎮）能買盟屋：六組各一塊盟屋地，血盟村莊不賣盟屋 */
for(var _pi=0;_pi<VILLAGES.length;_pi++){var _pa=_pi/VILLAGES.length*Math.PI*2,_po=[Math.round(Math.cos(_pa)*548),Math.round(Math.sin(_pa)*320)];
  CLAN_PLOTS.push({kind:"main",faction:_pi,ox:_po[0],oy:_po[1],x:MAIN_VILLAGE.x+_po[0],y:MAIN_VILLAGE.y+_po[1],price:8000});} /* 六組共30人：盟屋價8000（依每盟5人比例） */

var FACTIONS=[ /* 六組血盟，共 30 人；spawn=自己血盟村莊北側重生點 */
 {name:"暗影血盟",icon:"🗡️",color:"#2456a8",dark:"#1a3e7a",spawn:{x:VILLAGES[0].x,y:VILLAGES[0].y-78},side:"說話之島（地圖東北）"},
 {name:"血誓血盟",icon:"🔥",color:"#b01e24",dark:"#8a141c",spawn:{x:VILLAGES[1].x,y:VILLAGES[1].y-78},side:"肯特村（地圖東南）"},
 {name:"龍焰血盟",icon:"🐉",color:"#1e7a3c",dark:"#145a2c",spawn:{x:VILLAGES[2].x,y:VILLAGES[2].y-78},side:"風木村（地圖南邊偏東）"},
 {name:"夜幕血盟",icon:"🌙",color:"#6a2ea8",dark:"#4e1e7a",spawn:{x:VILLAGES[3].x,y:VILLAGES[3].y-78},side:"銀騎士村（地圖南邊偏西）"},
 {name:"鐵壁血盟",icon:"🛡️",color:"#b87714",dark:"#8a5410",spawn:{x:VILLAGES[4].x,y:VILLAGES[4].y-78},side:"海音村（地圖西南）"},
 {name:"蒼鷹血盟",icon:"🦅",color:"#0e7490",dark:"#155e75",spawn:{x:VILLAGES[5].x,y:VILLAGES[5].y-78},side:"古魯丁村（地圖西北）"},
];
var TEAM_SIZES=[5,5,5,5,5,5]; /* 六組攻城隊伍共 30 人：每組 5 人 */
var TEAM_OFFSETS=[];(function(){var acc=0;for(var i=0;i<TEAM_SIZES.length;i++){TEAM_OFFSETS.push(acc);acc+=TEAM_SIZES[i];}})();
var TOTAL_UNITS=TEAM_SIZES.reduce(function(a,b){return a+b;},0); /* 六組共 30 人 */
function teamSize(f){return TEAM_SIZES[f]||5;}
function teamOffset(f){return TEAM_OFFSETS[f]||0;}
function factionOfSlot(slot){for(var i=TEAM_OFFSETS.length-1;i>=0;i--)if(slot>=TEAM_OFFSETS[i])return i;return 0;}
/* ⚡ 攻速移速兩倍：五職業移速×2、普攻間隔減半（攻速×2），真人與電腦、傭兵一體適用；怪物/BOSS/守護者固定強度不變 */
var CLASSES={
 prince:{name:"君主",icon:"👑",role:"唯一能奪取王冠",hp:700,mp:130,dmg:32,range:76,speed:462,atkCd:.24,crit:.10,dodge:.06,
   desc:"君主（紅獅傳說·特羅斯王子）：鮮紅短髮、銀白華麗鎧甲配深紅紋飾與白紅大披風、手持金護手大劍，紅髮獅子杜克德比之子，為奪回亞坦王位而戰。君主光環提升隊友攻擊；打破外城左門或右門與內城唯一城門、打破中庭守護塔掉皇冠，打破的血盟直接奪冠稱王。",
   s1:{name:"君主光環",key:"Q",cd:14,mp:30,ic:"✨"},s2:{name:"君主治癒",key:"E",cd:16,mp:40,ic:"💚"},
   s3:{name:"君主重擊",cd:9,mp:14,ic:"⚜️"},s4:{name:"君主威壓",cd:15,mp:22,ic:"🌟"}},
 knight:{name:"騎士",icon:"🛡️",role:"前排坦克 · 近戰",hp:1020,mp:85,dmg:38,range:74,speed:456,atkCd:.26,crit:.08,dodge:.04,
   desc:"粉紫長髮、銀白重甲與大盾的騎士，血量最高，移到敵人旁邊才以衝擊之暈暈眩敵人，是城門口的壁壘。",
   s1:{name:"衝擊之暈",key:"Q",cd:8,mp:20,ic:"💥"},s2:{name:"鋼鐵防禦",key:"E",cd:18,mp:25,ic:"🛡️"},
   s3:{name:"破甲斬",cd:9,mp:14,ic:"🪓"},s4:{name:"旋風斬",cd:14,mp:22,ic:"🌪️"}},
 mage:{name:"魔法師",icon:"🔮",role:"範圍魔法 · 治癒 · 射程1.5倍",hp:470,mp:230,dmg:42,range:411, /* 射程 274×1.5=411 */speed:438,atkCd:.365,crit:.12,dodge:.05,
   desc:"深色長髮、紫金華麗法袍與寶石法杖的魔法師，射程為原本1.5倍，閃電鏈跳躍敵群，火牢引爆魔法陣。",
   s1:{name:"火牢",key:"Q",cd:6,mp:35,ic:"🔥"},s2:{name:"治癒術",key:"E",cd:10,mp:45,ic:"✚"},
   s3:{name:"極道落雷",cd:10,mp:20,ic:"☄️"},s4:{name:"冰矛",cd:15,mp:26,ic:"❄️"}},
 elf:{name:"妖精",icon:"🏹",role:"遠程射手 · 高速 · 射程2倍",hp:560,mp:115,dmg:26,range:612, /* 射程 306×2=612 */speed:528,atkCd:.175,crit:.16,dodge:.12,
desc:"金色長髮、玫瑰金輕甲與尖耳的妖精，射程為原本2倍、全場最遠、攻速最快，三重矢齊射壓制城門。",
s1:{name:"三重矢",key:"Q",cd:7,mp:25,ic:"🏹"},s2:{name:"疾風步",key:"E",cd:12,mp:20,ic:"🍃"},
s3:{name:"穿透箭",cd:8,mp:14,ic:"🎯"},s4:{name:"箭雨",cd:14,mp:22,ic:"🌠"}},
rogue:{name:"黑暗妖精",icon:"🗡️",role:"三叉爪 · 暗影隱身背刺",hp:430,mp:125,dmg:24,range:72,speed:594,atkCd:.14,crit:.35,critMul:2.1,dodge:.24,
desc:"深紫長髮、黑色華麗輕甲、三叉利爪與短刀的黑暗妖精：移動與攻速最快、暴擊與背刺傷害高、閃避高但血量低。暗影隱身接近敵人現身背刺，毒刃讓敵人中毒持續掉血，專屬雙刀裝備掉落。",
s1:{name:"暗影隱身",key:"Q",cd:16,mp:22,ic:"👤"},s2:{name:"毒刃",key:"E",cd:10,mp:18,ic:"☠️"},
s3:{name:"背刺",cd:8,mp:14,ic:"🗡️"},s4:{name:"暗影連斬",cd:14,mp:22,ic:"🌑"}}
};
/* ===== 戰鬥距離：近戰（君主/騎士/黑暗妖精）攻擊距離短；自動模式主動追到敵人旁邊開打，手動模式移到敵人旁邊才開始打；
   魔法師射程原本1.5倍（274→411）、妖精射程原本2倍（306→612），職業技能/強襲/範圍/已學技能射程固定不變 ===== */
function isMeleeCls(cls){return cls==="prince"||cls==="knight"||cls==="rogue";}
function isMelee(u){return !!u&&isMeleeCls(u.cls);}
function isBotUnit(u){return !!u&&!u.isPlayer&&!u.human;} /* 電腦角色：會自己主動打怪打人（真人/玩家角色不由電腦索敵追擊） */
function rangeMul(u){return u&&u.cls==="mage"?1.5:u&&u.cls==="elf"?2:1;}
function skillReach(u,base){var _r=u&&u.bRange>0?1.2:1;return isMelee(u)?CLASSES[u.cls].range*_r:base*rangeMul(u)*_r;} /* 👁️鷹眼：射程+20% */ /* 近戰技能也只打旁邊的敵人 */
var MONSTER_TYPES={ /* 十種怪物：村外低等、荒原高等，種類繁多 */
 wolf:{name:"狼人",lv:2,hp:200,dmg:13,xp:34,speed:104,range:46,cd:1.0},
 goblin:{name:"哥布林",lv:3,hp:270,dmg:16,xp:48,speed:94,range:44,cd:1.05},
 spider:{name:"巨大蜘蛛",lv:4,hp:300,dmg:21,xp:66,speed:118,range:44,cd:.95},
 zombie:{name:"腐屍",lv:4,hp:370,dmg:19,xp:62,speed:78,range:46,cd:1.15},
 skeleton:{name:"骷髏戰士",lv:5,hp:430,dmg:22,xp:80,speed:86,range:46,cd:1.1},
 orc:{name:"獸人",lv:6,hp:560,dmg:27,xp:102,speed:92,range:50,cd:1.1},
 troll:{name:"食人妖精",lv:7,hp:780,dmg:32,xp:138,speed:74,range:56,cd:1.25},
 gargoyle:{name:"石像鬼",lv:8,hp:880,dmg:36,xp:165,speed:96,range:52,cd:1.15},
 wraith:{name:"死亡騎士",lv:9,hp:1080,dmg:41,xp:205,speed:90,range:52,cd:1.15},
 darkelf:{name:"黑暗妖精斥候",lv:10,hp:960,dmg:44,xp:240,speed:112,range:52,cd:1.05}
};
/* ===== 怪物 1～100 級（2026-12-29）：30 隻怪固定分級，村外獵場低等（Lv.1 起）、野外獵場一路到 Lv.100；
   血量／攻擊／經驗依等級公式固定成長（除抽獎箱外不隨機），名牌顯示 Lv.，高等怪經驗金幣掉寶更好。
   電腦與自動玩家只主動追打自己等級+30 以內的怪（貼身怪照打），不會一出村就送給 Lv.100 怪。 ===== */
var MON_LEVELS=[[1,5],[3,8],[6,12],[9,16],[12,20],[15,25],   /* 六村村外獵場：Lv.1～25 */
 [28,38],[42,50],[55,63],[66,72],[75,82],[84,90],[92,96],[98,100],[60,70]]; /* 九處野外獵場：Lv.28～100 */
function monStats(lv){lv=clamp(Math.round(lv)||1,1,100);
  return{hp:Math.round(160+lv*38+lv*lv*.55),          /* Lv.1 約199血、Lv.50 約3435血、Lv.100 約9460血 */
         dmg:Math.round(10+lv*1.15),                  /* Lv.1 約11攻、Lv.50 約68攻、Lv.100 約125攻 */
         xp:Math.round(26+lv*7.5)};}                  /* Lv.1 約34經驗、Lv.100 約776經驗 */
/* ===== BUFF 增益魔法（魔法欄第 5~8 格）：攻擊/防禦/加速/再生，自動施放 ===== */
var BUFF_SKILLS={
 5:{name:"戰意BUFF",full:"戰意高漲",ic:"⚔️",cd:24,mp:14,dur:12,kind:"atk",color:"#ffd75e"},
 6:{name:"守護BUFF",full:"守護結界",ic:"🔰",cd:24,mp:14,dur:9,kind:"def",color:"#93c5fd"},
 7:{name:"疾風BUFF",full:"疾風祝福",ic:"💨",cd:20,mp:12,dur:7,kind:"speed",color:"#a7f3d0"},
 8:{name:"再生BUFF",full:"再生術",ic:"🌿",cd:22,mp:16,dur:12,kind:"regen",color:"#2e7a44"}
};
/* BUFF 共十種（2026-12-28）：相關效果合併成同一種，全隊共享；
   頭頂與 BUFF 欄最多十個圖示。隱身／毒刃是黑暗妖精職業狀態，不列入十種。 */
var BUFF_DEFS=[
 {field:"buffAtk",ic:"⚔️",label:"戰意（攻擊+35%·全傷害+20%·魔法+30%）",full:"戰意",color:"#ffd75e",dur:12,fields:["buffAtk","bDmg","bMagic"]},
 {field:"buffDef",ic:"🔰",label:"守護（防禦·護盾減傷15%·法力護盾·反傷15%）",full:"守護",color:"#93c5fd",dur:9,fields:["buffDef","bShield","bManaShield","bReflect"]},
 {field:"speedBuff",ic:"💨",label:"疾風（移速·攻速+30%·閃避+15%·射程+20%）",full:"疾風",color:"#a7f3d0",dur:7,fields:["speedBuff","bAtkSpd","bDodge","bRange"]},
 {field:"buffRegen",ic:"🌿",label:"再生（回血·治療+40%·吸血8%）",full:"再生",color:"#4ade80",dur:12,fields:["buffRegen","bHeal","bLifesteal"]},
 {field:"bCrit",ic:"🎯",label:"暴擊（暴擊率+15%·暴擊傷害+50%）",full:"暴擊",color:"#f87171",dur:24,fields:["bCrit","bCritDmg"]},
 {field:"bMpRegen",ic:"🔮",label:"回魔（回魔加速·冷卻-20%）",full:"回魔",color:"#c4b5fd",dur:26,fields:["bMpRegen","bCdr"]},
 {field:"bXp",ic:"📚",label:"經驗+30%",full:"經驗",color:"#93c5fd",dur:30,fields:["bXp"]},
 {field:"bGold",ic:"🪙",label:"金幣+30%",full:"金幣",color:"#ffd75e",dur:30,fields:["bGold"]},
 {field:"bTenacity",ic:"🗿",label:"抗控50%",full:"抗控",color:"#cbd5e1",dur:26,fields:["bTenacity"]},
 {field:"bLuck",ic:"🍀",label:"幸運掉寶",full:"幸運",color:"#86efac",dur:30,fields:["bLuck"]}
];
var BUFF_EXTRA_DEFS=BUFF_DEFS.slice(4); /* 後六種自動輪流補上 */
var CLASS_STATE_DEFS=[
 {field:"stealth",ic:"👤",label:"暗影隱身（職業狀態）",color:"#c4b5fd"},
 {field:"poisonBlade",ic:"☠️",label:"毒刃（職業狀態）",color:"#a3e635"}
];
var BUFF_FIELD_TO_DEF={};var BUFF_ALL_FIELDS=[];
BUFF_DEFS.forEach(function(d){d.fields.forEach(function(f){
  BUFF_FIELD_TO_DEF[f]=d;if(BUFF_ALL_FIELDS.indexOf(f)<0)BUFF_ALL_FIELDS.push(f);});});
function buffDefOf(field){return BUFF_FIELD_TO_DEF[field]||null;}
function buffRemain(u,d){var m=0;for(var i=0;i<d.fields.length;i++)m=Math.max(m,u[d.fields[i]]||0);return m;}
function buffActive(u,d){return buffRemain(u,d)>0;}
function buffMask(u){var m=0;for(var i=0;i<BUFF_DEFS.length;i++)if(buffActive(u,BUFF_DEFS[i]))m|=1<<i;
  if(u.stealth>0)m|=1<<10;if(u.poisonBlade>0)m|=1<<11;return m;}
function applyBuffDef(u,d,dur){var was=buffActive(u,d);
  for(var i=0;i<d.fields.length;i++)u[d.fields[i]]=Math.max(u[d.fields[i]]||0,dur);
  return was;}
var BUFF_TOTAL=10;
/* ===== 🌌 世界王：野外定時出現，體型巨大、血厚攻高、紫金光圈專屬名稱與大血條，各血盟組隊圍攻 ===== */
var BOSS_TYPES=[ /* 🌌 世界王：戰爭進化傳說級，體型更大、血更厚攻更高，掉史詩～傳說（低機率神話）裝備 */
{type:"troll",name:"世界王·巴風特",lv:90,hp:16800,dmg:80,xp:760,speed:88,range:88,cd:1.15,scale:2.18},
{type:"gargoyle",name:"世界王·克特",lv:95,hp:17600,dmg:78,xp:790,speed:96,range:86,cd:1.1,scale:2.12},
{type:"wraith",name:"世界王·死亡騎士",lv:100,hp:18600,dmg:85,xp:840,speed:94,range:88,cd:1.1,scale:2.08},
{type:"darkelf",name:"世界王·巨蟻女皇",lv:98,hp:17200,dmg:88,xp:860,speed:110,range:86,cd:1.0,scale:2.02},
{type:"skeleton",name:"世界王·安塔瑞斯",lv:92,hp:16400,dmg:82,xp:770,speed:90,range:88,cd:1.15,scale:2.14}
];
var BOSS_SPOTS=[ /* BOSS 出現地點：廣大野外中央一帶，不進村莊、不進亞丁城 */
 {x:2700,y:3350,label:"傲慢之塔周邊"},{x:1950,y:2550,label:"古魯丁地監入口"},
 {x:5450,y:2550,label:"螞蟻洞窟"},{x:CX,y:3450,label:"亞丁南荒原"}
];
var bossTimer=30,bossSpawnCount=0,bossIdx=0,bossRef=null; /* 開場 30 秒後第一隻 BOSS，之後打死約 65 秒再出現下一隻 */
function mt(){var a=[];for(var i=0;i<arguments.length;i+=2)
  for(var j=0;j<arguments[i+1];j++)a.push(arguments[i]);return a;} /* 怪物組成表：種類,數量,… */
var VIL_HUNT_PAIRS=[["wolf","spider"],["goblin","skeleton"],["spider","orc"],["zombie","skeleton"],["wolf","orc"],["goblin","zombie"],["spider","skeleton"],["wolf","zombie"],["goblin","orc"],["spider","zombie"]];
var HUNT_ZONES=VILLAGES.map(function(v,vi){ /* 六村村外獵場：沿官道往城門方向約 680 處（村外不進安全區），每處2隻、六村怪物組成輪替不重覆 */
  var dx=GATE_OUT.x-v.x,dy=GATE_OUT.y-v.y,dl=Math.hypot(dx,dy)||1;
  return{name:v.name+"外獵場",x:Math.round(v.x+dx/dl*680),y:Math.round(v.y+dy/dl*680),r:315,
    types:VIL_HUNT_PAIRS[vi%VIL_HUNT_PAIRS.length].slice()};}) /* 六村×2隻 */.concat([ /* ＋九處野外獵場（高等怪）：共十五處、共30隻怪（30人配30怪、怪物總數不增加不LAG），走到哪都打得到怪；
野怪只在自己的獵場巡邏，不進任何村莊、不進亞丁城 */
{name:"龍之谷",x:1050,y:1750,r:300,types:mt("troll",1,"gargoyle",1)},
{name:"伊娃王國",x:6350,y:1750,r:300,types:mt("orc",1,"troll",1)},
{name:"傲慢之塔周邊",x:CX,y:3450,r:300,types:mt("wraith",1,"darkelf",1)},
{name:"奇岩地監入口",x:2350,y:1700,r:300,types:mt("troll",1,"darkelf",1)},
{name:"火龍窟外圍",x:2250,y:1350,r:280,types:mt("gargoyle",1,"wraith",1)},
{name:"死亡廢墟",x:1500,y:950,r:300,types:mt("skeleton",1,"wraith",1)},
{name:"隱藏之谷",x:5600,y:950,r:300,types:mt("gargoyle",1,"darkelf",1)},
{name:"歐瑞雪原",x:6050,y:2650,r:300,types:mt("orc",1,"gargoyle",1)},
{name:"威頓荒原",x:1050,y:2650,r:300,types:mt("zombie",1,"troll",1)}
]);
var TEAM_COMPS=[ /* 六組共30人：每組五人、五職業各一名（君主摸皇冠＋騎士/魔法師/妖精/黑暗妖精，BUFF全隊共享） */
["prince","knight","mage","elf","rogue"],
["prince","knight","mage","elf","rogue"],
["prince","knight","mage","elf","rogue"],
["prince","knight","mage","elf","rogue"],
["prince","knight","mage","elf","rogue"],
["prince","knight","mage","elf","rogue"]];
function teamComp(f){return TEAM_COMPS[((f%TEAM_COMPS.length)+TEAM_COMPS.length)%TEAM_COMPS.length];}
/* ===== 🎲 每輪隨機地圖（暗黑風格）＋🤖 電腦24H自動循環 =====
   種子由循環序號決定：同一局所有玩家（房主/客戶端/中途加入/重開頁面）看到同一張隨機地圖；
   每輪換暗黑主題（地面/樹冠/獵場光環色調）、十五獵場位置與怪物組成、世界王出現點、
   樹林/岩石/灌木位置、晝夜起始時段與天氣傾向。村莊/城堡/官道位置固定（公平攻城）。 */
var MAP_THEMES=[ /* 經典版美術：土黃泥地＋橄欖草叢＋灰石城牆（照經典攻城影片配色），每輪只微調色溫不換風格 */
{name:"奇岩平原",icon:"🏰",grass:0xffffff,outer:0x6a6248,ring:0xb01e24,canopy:[0x3e5c2e,0x4a6a34,0x35502c,0x55763c],weather:"clear"},
{name:"說話之島草原",icon:"🌿",grass:0xf4ecd8,outer:0x5c6644,ring:0x2e7a44,canopy:[0x40663a,0x4c7440,0x385c34,0x5a8048],weather:"clear"},
{name:"古魯丁荒原",icon:"🌾",grass:0xf8e8cc,outer:0x70644a,ring:0x9a5a24,canopy:[0x4a5c2e,0x5a6a36,0x42542a,0x66763e],weather:"overcast"},
{name:"海音海岸",icon:"🌊",grass:0xeef0e2,outer:0x5e6a58,ring:0x2e7a9a,canopy:[0x3c603e,0x48704a,0x345638,0x548052],weather:"clear"},
{name:"歐瑞雪原",icon:"❄️",grass:0xe8ecec,outer:0x6a7272,ring:0x7dd3fc,canopy:[0x3a5048,0x466258,0x32463e,0x527064],weather:"snow"},
{name:"風木原野",icon:"🍃",grass:0xf2eeda,outer:0x64684a,ring:0x65a30d,canopy:[0x46622e,0x527038,0x3e582a,0x5e7c42],weather:"clear"},
{name:"亞丁近郊",icon:"⚔️",grass:0xf6ead2,outer:0x6c6046,ring:0xb87714,canopy:[0x425e30,0x4e6c38,0x3a542c,0x5a7840],weather:"overcast"},
{name:"龍之谷外圍",icon:"🐲",grass:0xf0e2c8,outer:0x665a44,ring:0x8a1420,canopy:[0x3e562c,0x4a6434,0x364c28,0x546e3c],weather:"fog"}];
var MAP={match:-1,seed:0,theme:MAP_THEMES[0],name:MAP_THEMES[0].name,icon:MAP_THEMES[0].icon,timeOff:260};
HUNT_ZONES.slice(VILLAGES.length).forEach(function(z){z.x=Math.round(z.x*0.955);z.y=Math.round(z.y*0.955);z.r=Math.round(z.r*1.0);}); /* 野外獵場隨大地圖放大分散 */
BOSS_SPOTS.forEach(function(b){if(b.x!==CX)b.x=Math.round(b.x*0.955);b.y=Math.round(b.y*0.955);}); /* 世界王出現點隨大地圖放大 */
var HUNT_BASE=HUNT_ZONES.map(function(z){return{name:z.name,x:z.x,y:z.y,r:z.r,types:z.types.slice()};});
var BOSS_BASE=BOSS_SPOTS.map(function(s){return{x:s.x,y:s.y,label:s.label};});
function mapRng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;
  var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;
  return((t^t>>>14)>>>0)/4294967296;};}
function mapShuffle(rnd,arr){var a=arr.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function mapSpotOk(x,y){ /* 怪物分佈隨機點：全地圖野外都可能，不進村莊/亞丁/城堡、不貼左右城門 */
  if(x<460||x>WORLD.w-460||y<350||y>WORLD.h-350)return false;
  if(x>CASTLE.x-340&&x<CASTLE.x+CASTLE.w+340&&y>CASTLE.y-340&&y<CASTLE.y+CASTLE.h+340)return false;
  if(x>CASTLE2.x-300&&x<CASTLE2.x+CASTLE2.w+300&&y>CASTLE2.y-300&&y<CASTLE2.y+CASTLE2.h+300)return false; /* 野怪不進南城艾爾摩城 */
  if(inSafe(x,y))return false;
  if(Math.hypot(x-MAIN_VILLAGE.x,y-MAIN_VILLAGE.y)<820)return false;
  for(var i=0;i<VILLAGES.length;i++)if(Math.hypot(x-VILLAGES[i].x,y-VILLAGES[i].y)<620)return false; /* 六村弧形佈局：野怪點離村620外仍不進安全區 */
  return true;}
function randomizeMap(){ /* 固定地圖（2026-12-28）：每輪同一張——固定種子生成村莊/獵場/世界王/樹林位置，主題固定奇岩平原、晝夜固定白天開始，全員一致、每輪不變 */
  var seed=0x51AB3C7D>>>0,rnd=mapRng(seed);
  MAP.match=matchNo;MAP.seed=seed;
  MAP.theme=MAP_THEMES[0];
  MAP.name=MAP.theme.name;MAP.icon=MAP.theme.icon;
  MAP.timeOff=10; /* 固定白天開始，土黃地面灰石城看得最清楚 */
  randomizeCastleMain(rnd); /* 主城與主村每輪隨機落點（同循環序號同位置，全員一致） */
  randomizeVillages(rnd); /* 六個血盟村莊＋出生地固定弧形位置 */
  var zones=[],i;
  for(i=0;i<VILLAGES.length;i++){ /* 村外獵場：方向/距離每輪不同（不再固定朝城門） */
    var v=VILLAGES[i],baseAng=Math.atan2(GATE_OUT.y-v.y,GATE_OUT.x-v.x);
    var ang=baseAng+(rnd()-.5)*1.15,dist=620+rnd()*200;
    var x=v.x+Math.cos(ang)*dist,y=v.y+Math.sin(ang)*dist;
    if(inSafe(x,y)||y<1950){dist+=220;x=v.x+Math.cos(baseAng)*dist;y=v.y+Math.sin(baseAng)*dist;}
    if(x>CASTLE2.x-260&&x<CASTLE2.x+CASTLE2.w+260&&y>CASTLE2.y-260&&y<CASTLE2.y+CASTLE2.h+260)
      x=x<CX?CASTLE2.x-460:CASTLE2.x+CASTLE2.w+460; /* 南邊兩村獵場不落進南城，推到城外兩側 */
    zones.push({name:v.name+"外獵場",x:Math.round(clamp(x,340,WORLD.w-340)),y:Math.round(clamp(y,1950,WORLD.h-340)),
      r:Math.round(300+rnd()*70),types:mapShuffle(rnd,HUNT_BASE[i].types)});}
  var wildSpots=mapShuffle(rnd,HUNT_BASE.slice(VILLAGES.length));
  var wildComps=mapShuffle(rnd,HUNT_BASE.slice(VILLAGES.length).map(function(b){return b.types;}));
  for(i=VILLAGES.length;i<HUNT_BASE.length;i++){ /* 野外獵場：怪物分佈地每輪全地圖隨機（位置＋怪物組成全洗牌） */
    var spot=wildSpots[i-VILLAGES.length],px=spot.x,py=spot.y,placed=false;
    for(var tr=0;tr<60&&!placed;tr++){var jx=460+rnd()*(WORLD.w-920),jy=350+rnd()*(WORLD.h-700);
      if(mapSpotOk(jx,jy)&&zones.every(function(z){return Math.hypot(z.x-jx,z.y-jy)>470;})) /* 六村獵場較密，野外獵場間距放寬到470仍不重疊 */{px=jx;py=jy;placed=true;}}
    if(!placed)for(var tr3=0;tr3<9;tr3++){var jx3=spot.x+(rnd()-.5)*420,jy3=Math.max(1950,spot.y+(rnd()-.5)*365);
      if(mapSpotOk(jx3,jy3)){px=jx3;py=jy3;break;}}
    zones.push({name:HUNT_BASE[i].name,x:Math.round(px),y:Math.round(py),
      r:Math.round(305+rnd()*80),types:mapShuffle(rnd,wildComps[i-VILLAGES.length])});}
  HUNT_ZONES=zones;
  BOSS_SPOTS=mapShuffle(rnd,BOSS_BASE).map(function(s){ /* 世界王出現點每輪不同 */
    var bx=s.x,by=s.y;
    for(var tr2=0;tr2<9;tr2++){var jx2=s.x+(rnd()-.5)*465,jy2=s.y+(rnd()-.5)*400;
      if(mapSpotOk(jx2,jy2)){bx=jx2;by=jy2;break;}}
    return{x:Math.round(bx),y:Math.round(by),label:s.label};});
  if(typeof TREES!=="undefined"&&TREES.length){ /* 樹林重新生成（數量不變，3D 實例矩陣直接更新、不重建場景不卡頓） */
    var target=TREES.length,newTrees=[],guard=0;
    while(newTrees.length<target&&guard++<target*14){
      var tx=60+rnd()*(WORLD.w-120),ty=60+rnd()*(WORLD.h-120);
      if(tx>CASTLE.x-90&&tx<CASTLE.x+CASTLE.w+90&&ty>CASTLE.y-90&&ty<CASTLE.y+CASTLE.h+90)continue;
      if(onRoad(tx,ty,100))continue;
      var inVil=false;
      for(var vi=0;vi<ALL_SAFE.length;vi++){var vv=ALL_SAFE[vi];
        var dvx=(tx-vv.x)/(vv.rx+70),dvy=(ty-vv.y)/(vv.ry+70);
        if(dvx*dvx+dvy*dvy<1){inVil=true;break;}}
      if(inVil)continue;
      newTrees.push({x:tx,y:ty,r:22+rnd()*16,s:rnd()});}
    while(newTrees.length<target)newTrees.push({x:160+rnd()*(WORLD.w-320),y:2000+rnd()*(WORLD.h-2300),r:24,s:rnd()});
    TREES.length=0;newTrees.forEach(function(t){TREES.push(t);});}
  if(typeof WEATHER!=="undefined")WEATHER.bucket=-1; /* 天氣依新地圖主題重抽 */
  applyMapVisual();
}
function randomizeVillages(rnd){ /* 六個血盟村莊固定弧形佈局（2026-12-28 六組共30人）：以城門為圓心半徑3000、南方半圓等角分佈，
   六村離城門距離相同保公平、彼此間距約930不擠，每輪位置固定不變（除抽獎箱外全部固定）；出生點偏移也固定輪替 */
  var _vilAng=[10,42,59,121,138,170]; /* 南邊兩村（風木/銀騎士）角度避開放大後的南城艾爾摩城，半徑同為3000、離城門等距不變 */
  for(var i=0;i<VILLAGES.length;i++){
    var ang=_vilAng[i]*Math.PI/180;
    VILLAGES[i].x=Math.round(CX+Math.cos(ang)*3000);
    VILLAGES[i].y=Math.round(GATE_OUT.y+Math.sin(ang)*3000);
  }
  var offs=[[0,-78],[-90,-40],[90,-40],[-60,30],[60,30],[0,-110],[-110,10],[110,10],[-40,-95],[40,-95]];
  for(var si=0;si<FACTIONS.length;si++){ /* 出生地固定：每組在自己村莊範圍內固定偏移點，每輪同一處 */
    var o=offs[si%offs.length];FACTIONS[si].spawnOff={x:o[0],y:o[1]};}
  relayoutVillageData();
}
var castleOff={x:0,y:0};
function shiftCastleTo(dx,dy){ /* 主城隨機搬移：城堡/三城門/守護塔/王座/牆/塔/守護者整體平移，3D城堡群組同步平移，不重建不卡頓 */
  var mx=dx-castleOff.x,my=dy-castleOff.y;if(!mx&&!my)return;castleOff={x:dx,y:dy};
  [CASTLE,INNER_CASTLE,GATE,GATE_S,GATE_N,GATE_W,GATE_E,GATE_OUT,GATE_IN,INNER_GATE,INNER_S,INNER_N,INNER_W,INNER_E,INNER_OUT,INNER_IN,THRONE,GUARD_TOWER,CROWN,KING_HOME].forEach(function(o){o.x+=mx;o.y+=my;}); /* 賽尼斯守南城，不跟北城搬移 */
  if(typeof WALLS!=="undefined")WALLS.forEach(function(o){if(!o.south){o.x+=mx;o.y+=my;}}); /* 南城牆不跟北城搬移 */
  if(typeof TOWERS!=="undefined")TOWERS.forEach(function(o){if(!o.south){o.x+=mx;o.y+=my;}}); /* 南城塔不跟北城搬移 */
  if(typeof FENCES!=="undefined")FENCES.forEach(function(o){o.x+=mx;o.y+=my;});
  if(typeof TORCHES!=="undefined")TORCHES.forEach(function(o){if(o.castle){o.x+=mx;o.y+=my;}});
  [typeof GATE_OBJS!=="undefined"?GATE_OBJS:null,typeof INNER_OBJS!=="undefined"?INNER_OBJS:null].forEach(function(list){
    if(list)list.forEach(function(o){o.x+=mx;o.y+=my;});});
  if(typeof TOWER_OBJ!=="undefined"){TOWER_OBJ.x+=mx;TOWER_OBJ.y+=my;}
  if(typeof KING!=="undefined"){KING.x+=mx;KING.y+=my;}
  if(typeof GATE_WALL!=="undefined")GATE_WALL=null;
  if(typeof rebuildObstacles==="function")rebuildObstacles();
  if(typeof G3!=="undefined"&&G3.castleGroup){var _bo=G3.castleBuildOff||{x:0,y:0};G3.castleGroup.position.x=(dx-_bo.x)*S3;G3.castleGroup.position.z=(dy-_bo.y)*S3;}
  if(typeof groundCache!=="undefined")groundCache=null;
}
function moveMainVillage(nx,ny){ /* 主村隨機搬移：盟屋地/商店NPC/房屋/設施/守衛跟著搬 */
  MAIN_VILLAGE.x=nx;MAIN_VILLAGE.y=ny;
  CLAN_PLOTS.forEach(function(pl){pl.x=nx+pl.ox;pl.y=ny+pl.oy;});
  if(typeof SHOP_NPCS!=="undefined")SHOP_NPCS.forEach(function(n){if(n.main){n.x=nx+n.ox;n.y=ny+n.oy;}});
  [typeof HOUSES!=="undefined"?HOUSES:null,typeof VPROPS!=="undefined"?VPROPS:null,typeof GUARDS!=="undefined"?GUARDS:null,typeof TORCHES!=="undefined"?TORCHES:null]
   .forEach(function(list){if(list)list.forEach(function(o){if(o.main){o.x=nx+o.ox;o.y=ny+o.oy;}});});
  if(typeof rebuildObstacles==="function")rebuildObstacles();
  if(typeof groundCache!=="undefined")groundCache=null;
}
function randomizeCastleMain(rnd){ /* 固定落點：北城在北、南城在南、主村在地圖正中央，每輪不變 */
  shiftCastleTo(0,0);
  moveMainVillage(MAP_CENTER.x,MAP_CENTER.y); /* 主村在地圖正中央（3550,2695），路線樞紐 */
}
function relayoutVillageData(){ /* 村莊搬家後同步出生點/商店NPC/房屋/設施/守衛/火把/碰撞（主村盟屋地不動） */
  VILLAGES.forEach(function(v,i){var so=FACTIONS[i].spawnOff||{x:0,y:-78};FACTIONS[i].spawn.x=v.x+so.x;FACTIONS[i].spawn.y=v.y+so.y;FACTIONS[i].side=v.name;});
  if(typeof SHOP_NPCS!=="undefined")SHOP_NPCS.forEach(function(n){
    if(n.vil>=0){n.x=VILLAGES[n.vil].x+125;n.y=VILLAGES[n.vil].y-30;}});
  [typeof HOUSES!=="undefined"?HOUSES:null,typeof VPROPS!=="undefined"?VPROPS:null,
   typeof GUARDS!=="undefined"?GUARDS:null,typeof TORCHES!=="undefined"?TORCHES:null]
   .forEach(function(list){if(!list)return;list.forEach(function(o){
     if(o.vil>=0){o.x=VILLAGES[o.vil].x+o.ox;o.y=VILLAGES[o.vil].y+o.oy;}});});
  if(typeof rebuildObstacles==="function")rebuildObstacles();
  if(typeof groundCache!=="undefined")groundCache=null;
}
function applyVillageVisual(){ /* 村莊固定位置套到 3D：只搬移既有物件/更新實例矩陣，不重建場景、不卡頓 */
  if(typeof G3==="undefined"||!G3.ready||typeof THREE==="undefined")return;
  try{
    if(G3.roads){var _segs=roadSegments();G3.roads.forEach(function(r,i){var s=_segs[i];if(!s)return;
      var dx=s.bx-s.ax,dy=s.by-s.ay,len=Math.hypot(dx,dy)||1;
      r.road.scale.x=len/r.baseLen;r.edge.scale.x=len/r.baseLen;
      r.road.rotation.y=-Math.atan2(dy,dx);r.edge.rotation.y=-Math.atan2(dy,dx);
      setPos3(r.road,(s.ax+s.bx)/2,(s.ay+s.by)/2,0.7);
      setPos3(r.edge,(s.ax+s.bx)/2,(s.ay+s.by)/2,0.95);
      if(r.tex)r.tex.repeat.set(len/68,1.15);});} /* 八段路線以地圖正中央主村為樞紐：六村→主村、主村→北城、主村→南城 */
    if(G3.safeVisuals)G3.safeVisuals.forEach(function(sv){
      setPos3(sv.plaza,sv.v.x,sv.v.y,0.8);setPos3(sv.ring,sv.v.x,sv.v.y,1.15);setPos3(sv.glow,sv.v.x,sv.v.y,1.0);});
    if(G3.fountainGroups)G3.fountainGroups.forEach(function(g,i){var v=ALL_SAFE[i];if(v)setPos3(g,v.x,v.y,0);});
    if(G3.bannerGroups)G3.bannerGroups.forEach(function(g,i){var f=FACTIONS[i];if(f)setPos3(g,f.spawn.x,f.spawn.y-44,0);});
    if(G3.plotGroups)G3.plotGroups.forEach(function(g,i){var pl=CLAN_PLOTS[i];if(pl)setPos3(g,pl.x,pl.y,0);});
    if(G3.castleGroup){var _bo2=G3.castleBuildOff||{x:0,y:0};G3.castleGroup.position.x=(castleOff.x-_bo2.x)*S3;G3.castleGroup.position.z=(castleOff.y-_bo2.y)*S3;}
    if(G3.shopRigs)G3.shopRigs.forEach(function(rig,i){var n=SHOP_NPCS[i];if(n)setPos3(rig.g,n.x,n.y,0);});
    if(G3.villageGuardRigs)G3.villageGuardRigs.forEach(function(rig,i){var gd=GUARDS[i];if(gd)setPos3(rig.g,gd.x,gd.y,0);});
    if(G3.instList)G3.instList.forEach(function(rec){
      rec.list.forEach(function(it,i){rec.fn(it,i);rec.im.setMatrixAt(i,rec.m4);});
      rec.im.instanceMatrix.needsUpdate=true;
      if(rec.im.computeBoundingSphere)try{rec.im.computeBoundingSphere();}catch(e){} /* 村莊搬家後重算包圍球，視錐剔除不誤判不LAG */});
    if(G3.torchGeo){var pos=G3.torchGeo.attributes.position;
      TORCHES.forEach(function(t,i){pos.setXYZ(i,(t.x-CX)*S3,5.15,(t.y-CY)*S3);});
      pos.needsUpdate=true;}
  }catch(e){}
}
function applyMapVisual(){ /* 把隨機地圖套到已建好的 3D 場景：只改顏色/矩陣，不重建、不卡頓 */
  applyVillageVisual();
  if(typeof G3==="undefined"||!G3.ready||typeof THREE==="undefined")return;
  try{
    if(G3.grassMat)G3.grassMat.color.setHex(MAP.theme.grass); /* 經典土黃地面材質本身明亮，只微調色溫 */
    if(G3.outerMat)G3.outerMat.color.setHex(MAP.theme.outer);
    if(G3.huntRings)G3.huntRings.forEach(function(ring,i){var z=HUNT_ZONES[i];if(!z)return;
      setPos3(ring,z.x,z.y,0.9);ring.scale.set(z.r*S3,z.r*S3*.86,1);
      if(ring.material&&ring.material.color)ring.material.color.setHex(MAP.theme.ring);});
    var rnd=mapRng((MAP.seed^0x51AB3)>>>0);
    if(G3.treeIMs&&typeof TREES!=="undefined"&&TREES.length){
      var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v3=new THREE.Vector3(),sv=new THREE.Vector3();
      var n=Math.min(TREES.length,G3.treeIMs[0].count||TREES.length);
      for(var i=0;i<n;i++){var t=TREES[i],sc=(t.r/30)*(.85+t.s*.6)*.66;
        e.set(0,t.s*6.28,0);q.setFromEuler(e);
        m4.compose(v3.set((t.x-CX)*S3,2.3*sc,(t.y-CY)*S3),q,sv.set(sc,sc,sc));G3.treeIMs[0].setMatrixAt(i,m4);
        m4.compose(v3.set((t.x-CX)*S3,7.3*sc,(t.y-CY)*S3),q,sv.set(sc,sc*.92,sc));G3.treeIMs[1].setMatrixAt(i,m4);
        m4.compose(v3.set((t.x-CX)*S3,10.3*sc,(t.y-CY)*S3),q,sv.set(sc,sc*.92,sc));G3.treeIMs[2].setMatrixAt(i,m4);
        var c=col3(MAP.theme.canopy[i%MAP.theme.canopy.length]);
        G3.treeIMs[1].setColorAt(i,c);G3.treeIMs[2].setColorAt(i,c.clone().multiplyScalar(1.18));}
      G3.treeIMs.forEach(function(im){im.instanceMatrix.needsUpdate=true;
        if(im.instanceColor)im.instanceColor.needsUpdate=true;
        if(im.computeBoundingSphere)try{im.computeBoundingSphere();}catch(e){}});}
    function scatter(im,count,yBase,sMin,sMax){ /* 岩石/灌木/骨堆重新散佈 */
      if(!im||!count)return;
      var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v3=new THREE.Vector3(),sv=new THREE.Vector3();
      for(var i=0;i<count;i++){var x=0,y=0,ok=false;
        for(var tr=0;tr<12&&!ok;tr++){x=80+rnd()*(WORLD.w-160);y=80+rnd()*(WORLD.h-160);
          ok=!inCastle(x,y)&&!inCastle2(x,y)&&!inSafe(x,y)&&!onRoad(x,y,90);}
        var s=sMin+rnd()*(sMax-sMin),r=rnd()*3;
        e.set(r,r*2,0);q.setFromEuler(e);
        m4.compose(v3.set((x-CX)*S3,yBase*s,(y-CY)*S3),q,sv.set(s,s*.78,s));
        im.setMatrixAt(i,m4);}
      im.instanceMatrix.needsUpdate=true;
      if(im.computeBoundingSphere)try{im.computeBoundingSphere();}catch(e){}}
    scatter(G3.rockIM,G3.rockCount||0,.7,.7,2.6);
    scatter(G3.shrubIM,G3.shrubCount||0,.95,.7,2.2);
    scatter(G3.boneIM,G3.shrubCount||0,.55,.7,2.2);
    if(typeof groundCache!=="undefined")groundCache=null; /* 2D 備援地面依新地圖重建 */
  }catch(err){}
}

var NAMES=["Arthur","Lancelot","Merlin","Legolas","Tristan","Gawain","Percival","Gareth",
"Morgana","Guinevere","Elaine","Viviane","Rowan","Cedric","Alaric","Theron",
"Kael","Darius","Lysander","Evander","Seraphina","Isolde","Freya","Astrid",
"Sigrid","Bjorn","Ragnar","Leif","Ingrid","Ronan","Finnian","Caspian",
"Dorian","Lucian","Valeria","Octavia","Aurelia","Cyrus","Helena","Marcus","Elric","Sabine","Tobias","Mira","Jonas","Althea","Rurik","Selene","Casimir","Odette",
"Felix","Adrian","Silas","Orion","Lyra","Nova","Atlas","Raven","Nyx","Vesper","Shade","Corvin"]; /* 電腦角色全英文名 */
function shuffledBotNames(){ /* 固定分配：電腦英文名每輪照固定順序、不重複 */
  return NAMES.slice();
}
function freshBotName(self){ /* 真人離開、電腦補回時換一個場上沒人用的英文名 */
  var used={};
  units.forEach(function(u){if(u!==self)used[u.name]=true;});
  var pool=NAMES.filter(function(n){return !used[n];});
  return pool.length?pool[0]:NAMES[0]; /* 固定取第一個沒人用的名字 */
}

/* 城牆：外城只有左側、右側兩邊城門（南北牆完整）；內城只有一個城門（南側）；守護塔在內城中庭 */
var WALLS=[];
(function buildWalls(){
  var t=38,g=72; /* 大城堡：城牆加厚、城門洞加寬（144） */
  function ring(r,sideTag,gates){ /* gates={n,s,w,e}：只有指定面留 112 寬城門洞，其餘面完整城牆 */
    var tag=function(sd){return sideTag==="inner"?"inner":sideTag==="south"?"south"+sd:sideTag==="southinner"?"southinner":sd;};
    if(gates.n){WALLS.push({x:r.x,y:r.y,w:r.w/2-g,h:t,side:tag("n")});WALLS.push({x:r.x+r.w/2+g,y:r.y,w:r.w/2-g,h:t,side:tag("n")});}
    else WALLS.push({x:r.x,y:r.y,w:r.w,h:t,side:tag("n")});
    if(gates.s){WALLS.push({x:r.x,y:r.y+r.h-t,w:r.w/2-g,h:t,side:tag("s")});WALLS.push({x:r.x+r.w/2+g,y:r.y+r.h-t,w:r.w/2-g,h:t,side:tag("s")});}
    else WALLS.push({x:r.x,y:r.y+r.h-t,w:r.w,h:t,side:tag("s")});
    if(gates.w){WALLS.push({x:r.x,y:r.y,w:t,h:r.h/2-g,side:tag("w")});WALLS.push({x:r.x,y:r.y+r.h/2+g,w:t,h:r.h/2-g,side:tag("w")});}
    else WALLS.push({x:r.x,y:r.y,w:t,h:r.h,side:tag("w")});
    if(gates.e){WALLS.push({x:r.x+r.w-t,y:r.y,w:t,h:r.h/2-g,side:tag("e")});WALLS.push({x:r.x+r.w-t,y:r.y+r.h/2+g,w:t,h:r.h/2-g,side:tag("e")});}
    else WALLS.push({x:r.x+r.w-t,y:r.y,w:t,h:r.h,side:tag("e")});
  }
  ring(CASTLE,"outer",{w:true,e:true});       /* 北城外城左側、右側兩邊城門 */
  ring(INNER_CASTLE,"inner",{s:true});        /* 北城內城一個城門 */
  var _southStart=WALLS.length;
  ring(CASTLE2,"south",{w:true,e:true});       /* 南城艾爾摩城外城左側、右側兩邊城門（與北城一樣） */
  ring(CASTLE2_INNER,"southinner",{n:true});   /* 南城內城一個城門：北側（與北城內城南門鏡像） */
  for(var _sw=_southStart;_sw<WALLS.length;_sw++)WALLS[_sw].south=true; /* 標記南城牆：不跟北城搬移 */
})();
var TOWERS=(function(){ /* 外城四角塔＋內城四角塔＋三城門兩側兩層箭塔（外城左門、右門、內城一門，每門左右各一座） */
  var list=[
   {x:CASTLE.x,y:CASTLE.y},{x:CASTLE.x+CASTLE.w,y:CASTLE.y},
   {x:CASTLE.x,y:CASTLE.y+CASTLE.h},{x:CASTLE.x+CASTLE.w,y:CASTLE.y+CASTLE.h},
   {x:INNER_CASTLE.x,y:INNER_CASTLE.y,inner:true},{x:INNER_CASTLE.x+INNER_CASTLE.w,y:INNER_CASTLE.y,inner:true},
   {x:INNER_CASTLE.x,y:INNER_CASTLE.y+INNER_CASTLE.h,inner:true},{x:INNER_CASTLE.x+INNER_CASTLE.w,y:INNER_CASTLE.y+INNER_CASTLE.h,inner:true}];
  [[GATE_W,"外城左門",false],[GATE_E,"外城右門",false],
   [INNER_S,"內城門",true]
  ].forEach(function(cfg){
    var gt=cfg[0],vert=(gt===GATE_W||gt===GATE_E);
    [-154,154].forEach(function(off){ /* 大城堡門塔間距加大 */
      list.push({x:gt.x+(vert?0:off),y:gt.y+(vert?off:0),gate:true,inner:cfg[2],
        arrowTower:!cfg[2],label:"🏹 "+cfg[1]+(off<0?"·左箭塔":"·右箭塔")});
    });
  });
  /* 北城正面（南牆）兩座箭塔：雙城對戰時北城正面也會攻擊攻城的南邊軍（與南城北牆箭塔鏡像） */
  [-154,154].forEach(function(off){
    list.push({x:CX+off,y:CASTLE.y+CASTLE.h,gate:true,arrowTower:true,
      label:"🏹 北城南牆"+(off<0?"·左箭塔":"·右箭塔")});
  });
  /* 南城艾爾摩城：與北城完全鏡像——外城四角塔＋內城四角塔＋三城門兩側塔＋北牆正面箭塔，共16座與北城相同 */
  [{x:CASTLE2.x,y:CASTLE2.y},{x:CASTLE2.x+CASTLE2.w,y:CASTLE2.y},
   {x:CASTLE2.x,y:CASTLE2.y+CASTLE2.h},{x:CASTLE2.x+CASTLE2.w,y:CASTLE2.y+CASTLE2.h},
   {x:CASTLE2_INNER.x,y:CASTLE2_INNER.y,inner:true},{x:CASTLE2_INNER.x+CASTLE2_INNER.w,y:CASTLE2_INNER.y,inner:true},
   {x:CASTLE2_INNER.x,y:CASTLE2_INNER.y+CASTLE2_INNER.h,inner:true},{x:CASTLE2_INNER.x+CASTLE2_INNER.w,y:CASTLE2_INNER.y+CASTLE2_INNER.h,inner:true}
  ].forEach(function(t){t.south=true;list.push(t);});
  [[CASTLE2_GATE_W,"艾爾摩城外城左門",false],[CASTLE2_GATE_E,"艾爾摩城外城右門",false],
   [CASTLE2_INNER_GATE,"艾爾摩城內城門",true]
  ].forEach(function(cfg){
    var gt=cfg[0],vert=(gt===CASTLE2_GATE_W||gt===CASTLE2_GATE_E);
    [-154,154].forEach(function(off){
      list.push({x:gt.x+(vert?0:off),y:gt.y+(vert?off:0),gate:true,inner:cfg[2],south:true,
        arrowTower:!cfg[2],label:"🏹 "+cfg[1]+(off<0?"·左箭塔":"·右箭塔")});
    });
  });
  [-154,154].forEach(function(off){ /* 南城正面（北牆）兩座箭塔：雙城對戰時南城正面也會攻擊攻城的北邊軍 */
    list.push({x:CX+off,y:CASTLE2.y,gate:true,south:true,arrowTower:true,
      label:"🏹 南城北牆"+(off<0?"·左箭塔":"·右箭塔")});
  });
  return list;
})();
/* 場景物件（兼作碰撞圓） */
var HOUSES=[]; /* 村莊變大：每個村莊九棟房屋＋野外廢屋 */
VILLAGES.forEach(function(v,vi){
  [[-312,-156],[312,-156],[-354,60],[354,60],[-198,180],[198,180]].forEach(function(o){ /* 大村莊房屋拉開不擠 */
    HOUSES.push({x:v.x+o[0],y:v.y+o[1],vil:vi,ox:o[0],oy:o[1]});
  });
});
[[-518,-144],[518,-144],[-362,-282],[362,-282],[-548,72],[548,72]].forEach(function(o){
  HOUSES.push({x:MAIN_VILLAGE.x+o[0],y:MAIN_VILLAGE.y+o[1],main:true,ox:o[0],oy:o[1]}); /* 主村中世紀歐洲石木屋（隨主村搬移） */
});
[[1245,1387],[5843,1387],[816,1004],[6276,979],[1053,2203],[6038,2203],[2302,1722],[4790,1722]]
  .forEach(function(p){HOUSES.push({x:p[0],y:p[1]});});
var VPROPS=[]; /* 大村莊設施：市集攤位／訓練木人／貨箱酒桶／燈籠柱（每村各一組） */
VILLAGES.forEach(function(v,vi){
  VPROPS.push({kind:"stall",x:v.x+-258,y:v.y+22,f:vi,vil:vi,ox:-258,oy:22});
  VPROPS.push({kind:"stall",x:v.x+258,y:v.y+22,f:vi,vil:vi,ox:258,oy:22});
  VPROPS.push({kind:"dummy",x:v.x+-126,y:v.y+142,f:vi,vil:vi,ox:-126,oy:142});
  VPROPS.push({kind:"dummy",x:v.x+126,y:v.y+142,f:vi,vil:vi,ox:126,oy:142});
  VPROPS.push({kind:"crates",x:v.x+-314,y:v.y+-74,f:vi,vil:vi,ox:-314,oy:-74});
  VPROPS.push({kind:"crates",x:v.x+314,y:v.y+-74,f:vi,vil:vi,ox:314,oy:-74});
  VPROPS.push({kind:"lantern",x:v.x+-180,y:v.y+-142,f:vi,vil:vi,ox:-180,oy:-142});
  VPROPS.push({kind:"lantern",x:v.x+180,y:v.y+-142,f:vi,vil:vi,ox:180,oy:-142});
  VPROPS.push({kind:"lantern",x:v.x+-432,y:v.y+154,f:vi,vil:vi,ox:-432,oy:154});
  VPROPS.push({kind:"lantern",x:v.x+432,y:v.y+154,f:vi,vil:vi,ox:432,oy:154});
});
/* 亞丁城鎮設施：市集攤位／訓練木人／貨箱／燈籠（中立大村莊） */
[["stall",-398,48],["stall",398,48],["dummy",-168,144],["dummy",168,144],
 ["crates",-308,-180],["crates",308,-180],["lantern",-216,-348],["lantern",216,-348],
 ["lantern",-566,180],["lantern",566,180],["lantern",-108,362],["lantern",108,362]].forEach(function(o){
  VPROPS.push({kind:o[0],x:MAIN_VILLAGE.x+o[1],y:MAIN_VILLAGE.y+o[2],main:true,ox:o[1],oy:o[2],f:4});
});
var GUARDS=[]; /* 每個大村莊北口兩名村莊守衛（穿該血盟顏色） */
VILLAGES.forEach(function(v,vi){
  GUARDS.push({x:v.x-186,y:v.y-274,dir:1,f:vi,vil:vi,ox:-186,oy:-274});
  GUARDS.push({x:v.x+186,y:v.y-274,dir:-1,f:vi,vil:vi,ox:186,oy:-274});
});
GUARDS.push({x:MAIN_VILLAGE.x-216,y:MAIN_VILLAGE.y-362,main:true,ox:-216,oy:-362,dir:1,f:4,label:"亞丁城鎮守衛"});
GUARDS.push({x:MAIN_VILLAGE.x+216,y:MAIN_VILLAGE.y-362,main:true,ox:216,oy:-362,dir:-1,f:4,label:"亞丁城鎮守衛"});
var TREES=[],TORCHES=[],FENCES=[];
(function scenery(){
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  for(var i=0;i<48;i++){ /* 不卡頓：六組30人同場，樹木減量至48棵嘗試點，野外仍有景但不拖幀 */
    var x=60+rnd()*(WORLD.w-120),y=60+rnd()*(WORLD.h-120);
    if(x>CASTLE.x-90&&x<CASTLE.x+CASTLE.w+90&&y>CASTLE.y-90&&y<CASTLE.y+CASTLE.h+90)continue;
    if(x>CASTLE2.x-90&&x<CASTLE2.x+CASTLE2.w+90&&y>CASTLE2.y-90&&y<CASTLE2.y+CASTLE2.h+90)continue; /* 南城內不長樹 */
    if(onRoad(x,y,100))continue; /* 連著主村的八段路線上不長樹 */
    var inVil=false;
    for(var vi2=0;vi2<ALL_SAFE.length;vi2++){var vv=ALL_SAFE[vi2];
      var dvx=(x-vv.x)/(vv.rx+70),dvy=(y-vv.y)/(vv.ry+70);
      if(dvx*dvx+dvy*dvy<1){inVil=true;break;}}
    if(inVil)continue; /* 六個村莊與亞丁城鎮內不長樹 */
    TREES.push({x:x,y:y,r:22+rnd()*16,s:rnd()});
  }
  // 外城門、內城門與王座火把
  [[GATE_W.x-66,GATE_W.y-100],[GATE_W.x-66,GATE_W.y+100],[GATE_E.x+66,GATE_E.y-100],[GATE_E.x+66,GATE_E.y+100],
   [INNER_S.x-118,INNER_S.y+72],[INNER_S.x+118,INNER_S.y+72],
   [THRONE.x-238,THRONE.y+78],[THRONE.x+238,THRONE.y+78],
   [GUARD_TOWER.x-196,GUARD_TOWER.y+92],[GUARD_TOWER.x+196,GUARD_TOWER.y+92],
   [GUARD_TOWER.x-196,GUARD_TOWER.y-92],[GUARD_TOWER.x+196,GUARD_TOWER.y-92],
   [CX-196,2080],[CX+196,2080],[CX-196,2480],[CX+196,2480],[CX-196,2880],[CX+196,2880],
   [CX-196,3280],[CX+196,3280],[CX-118,4097],[CX+118,4097],[CX-238,4522],[CX+238,4522],[CX-196,4482],[CX+196,4482],[CX-196,4298],[CX+196,4298]].forEach(function(p,i){TORCHES.push({x:p[0],y:p[1],castle:i<12});}); /* 南城內城門/王座/主塔火把與北城鏡像 */
  FACTIONS.forEach(function(f,fi){TORCHES.push({x:f.spawn.x-70,y:f.spawn.y-40,vil:fi,ox:-70,oy:-118});TORCHES.push({x:f.spawn.x+70,y:f.spawn.y-40,vil:fi,ox:70,oy:-118});});
  VILLAGES.forEach(function(v,vi){ /* 大村莊四角火把 */
    [[-362,-228],[362,-228],[-458,48],[458,48]].forEach(function(o){TORCHES.push({x:v.x+o[0],y:v.y+o[1],vil:vi,ox:o[0],oy:o[1]});});
  });
  [[-566,-228],[566,-228],[-602,108],[602,108],[0,-398]].forEach(function(o){
    TORCHES.push({x:MAIN_VILLAGE.x+o[0],y:MAIN_VILLAGE.y+o[1],main:true,ox:o[0],oy:o[1]}); /* 亞丁城鎮火把（隨主村搬移） */
  });
  // 木柵欄：城門外兩側防線
  for(var fx=CX-740;fx<=CX-300;fx+=52)FENCES.push({x:fx,y:1920});
  for(var fx2=CX+300;fx2<=CX+740;fx2+=52)FENCES.push({x:fx2,y:1920});
  for(var fy=1980;fy<=2220;fy+=52){FENCES.push({x:CX-740,y:fy});FENCES.push({x:CX+740,y:fy});}
})();
var OBSTACLES=[];
var OBSTACLE_GRID={},OBSTACLE_CELL=512; /* 空間格：碰撞只查腳下那格，不每幀掃全部約268個障礙（卡頓主因之一） */
function rebuildObstacles(){ /* 村莊固定佈局重建碰撞（只在循環開始跑一次，不卡頓） */
  OBSTACLES.length=0;
  HOUSES.forEach(function(h){OBSTACLES.push({x:h.x,y:h.y,r:78});});
  GUARDS.forEach(function(g){OBSTACLES.push({x:g.x,y:g.y,r:24});});
  VILLAGES.forEach(function(v){OBSTACLES.push({x:v.x,y:v.y,r:46});}); /* 六個村莊噴泉 */
  OBSTACLES.push({x:MAIN_VILLAGE.x,y:MAIN_VILLAGE.y,r:46}); /* 主村亞丁城鎮噴泉 */
  SHOP_NPCS.forEach(function(n){OBSTACLES.push({x:n.x,y:n.y,r:22});});
  CLAN_PLOTS.forEach(function(pl){OBSTACLES.push({x:pl.x,y:pl.y,r:72});}); /* 主村盟屋／盟屋空地 */
  TOWERS.forEach(function(t){OBSTACLES.push({x:t.x,y:t.y,r:t.gate?62:58});});
  OBSTACLES.push({x:THRONE.x,y:THRONE.y,r:70});
  OBSTACLES.push({x:GUARD_TOWER.x,y:GUARD_TOWER.y,r:120}); /* 守護塔塔身碰撞：繞塔攻擊，不穿塔 */
  OBSTACLES.push({x:CASTLE2_KEEP.x,y:CASTLE2_KEEP.y,r:120}); /* 南城主塔碰撞（與北城守護塔相同） */
  OBSTACLES.push({x:CASTLE2_THRONE.x,y:CASTLE2_THRONE.y,r:70}); /* 南城王座碰撞（與北城王座相同） */
  VPROPS.forEach(function(pr){if(pr.kind!=="lantern")OBSTACLES.push({x:pr.x,y:pr.y,r:pr.kind==="stall"?44:30});});
  OBSTACLE_GRID={};
  for(var oi=0;oi<OBSTACLES.length;oi++){var ob=OBSTACLES[oi];
    var gx0=Math.floor((ob.x-ob.r)/OBSTACLE_CELL),gx1=Math.floor((ob.x+ob.r)/OBSTACLE_CELL);
    var gy0=Math.floor((ob.y-ob.r)/OBSTACLE_CELL),gy1=Math.floor((ob.y+ob.r)/OBSTACLE_CELL);
    for(var gx=gx0;gx<=gx1;gx++)for(var gy=gy0;gy<=gy1;gy++){
      var gk=gx+gy*64;(OBSTACLE_GRID[gk]||(OBSTACLE_GRID[gk]=[])).push(ob);}}
}
rebuildObstacles();

/* ================= 狀態 ================= */
var _hwMode0="off";try{_hwMode0=localStorage.getItem("lwHwAccelV1")||"off";}catch(e){}
var canvas=document.getElementById("game"),ctx=canvas.getContext("2d",{alpha:true,desynchronized:(_hwMode0==="full"||_hwMode0==="auto")}); /* 硬體加速關/省電：同步呈現不撕裂不跳動；只有自動/全開才用低延遲呈現 */
/* ===== 降低 LAG：自動依裝置效能調整特效等級（高/中/低），手機也要順暢 =====
   依實際幀時間升降級：解析度上限、粒子數量、投射物軌跡、氛圍特效一起調整。 */
var QUALITY={tier:1,fps:60,ema:16.7,workAcc:0,workFrames:0,slowFrames:0,upStreak:0,coolUntil:0,upBlockUntil:0,bestTier:0,batterySaver:false,idleSaver:false,mobile:false};
/* ===== 遊戲內更改原本的解析度和畫面（2026-12-28）=====
   預設改回原本解析度＋原本畫面；玩家在設定（O鍵）點按切換：
   解析度 原本→清晰→流暢→省電、畫面 原本→明亮→電影，立即生效一次後固定不跳動，
   自動存檔並同步到瀏覽器（卡片改了瀏覽器跟上，反之亦然）。 */
var RES_MODES=["original","clear","smooth","eco"],SCREEN_MODES=["original","bright","cinema"];
var resMode="original",screenMode="original";
try{var _rm0=localStorage.getItem("lwResModeV1");if(RES_MODES.indexOf(_rm0)>=0)resMode=_rm0;
  var _sm0=localStorage.getItem("lwScreenModeV1");if(SCREEN_MODES.indexOf(_sm0)>=0)screenMode=_sm0;}catch(e){}
function resModeLabel(m){return {original:"原本",clear:"清晰",smooth:"流暢",eco:"省電"}[m||resMode]||"原本";}
function screenModeLabel(m){return {original:"原本",bright:"明亮",cinema:"電影"}[m||screenMode]||"原本";}
function resMul(){return {original:1,clear:1.33,smooth:.8,eco:.62}[resMode]||1;}
function applyScreenMode(){if(document.body){document.body.classList.toggle("screenBright",screenMode==="bright");
  document.body.classList.toggle("screenCinema",screenMode==="cinema");}}
applyScreenMode();
/* ===== 解析度調好、不要一直跳動（2026-12-28）=====
   解析度開機依裝置調好一次（手機低畫質/電腦中畫質、軟體渲染或弱硬體開機先鎖），
   遊玩中永遠不升不降：掉幀只收粒子/視野/AI思考/背景程式（防LAG），不改畫布尺寸。
   視窗尺寸同理固定：網址列/宿主工具列造成的小幅高度變化不重配畫布、不跳動；
   只有寬度改變、高度大改（鍵盤/全螢幕）或直橫翻轉才重新套用一次。 */
var VIEW={w:innerWidth||0,h:innerHeight||0,applied:false};
function viewStable(force){
  var w=innerWidth,h=innerHeight;
  if(!w||!h)return false;
  if(!VIEW.applied){VIEW.w=w;VIEW.h=h;VIEW.applied=true;return true;}
  var flip=(VIEW.w>=VIEW.h)!==(w>=h);
  if(flip){VIEW.w=w;VIEW.h=h;return true;} /* 直橫翻轉才重新套用一次 */
  var inGame=(typeof joined!=="undefined"&&joined);
  if(inGame){
    /* 解析度固定不跳動（2026-12-28）：進場後尺寸鎖死——網址列/宿主工具列/鍵盤/全螢幕
       造成的高度變化一律不重配畫布（畫布CSS填滿、內容不跳）；只有寬度大改
       （桌機拉視窗/分割畫面，>25%）才重新套用一次 */
    if(Math.abs(w-VIEW.w)>VIEW.w*.25){VIEW.w=w;VIEW.h=h;return true;}
    return false;
  }
  if(Math.abs(w-VIEW.w)>2||Math.abs(h-VIEW.h)>8){VIEW.w=w;VIEW.h=h;return true;} /* 大廳期間跟上宿主尺寸，進場前調好 */
  return false;
}
/* ===== ⚡ 硬體加速（2026-12-27）=====
   3D 走 WebGL GPU 渲染（高性能 GPU 優先＋低延遲呈現 desynchronized）、
   名牌/天氣 2D 疊加層同樣低延遲、畫布與動畫層交給 GPU 合成器（compositor），
   著色器在空閒時預先編譯、GPU 實際耗時用 timer query 量測回饋瓶頸判定。
   模式：自動（桌機/效能足夠的手機用高性能 GPU、低電量退省電）／全開（強制高性能 GPU）／
   省電（低功耗 GPU＋關合成層，保留原本不耗電不發燙）。瀏覽器若回報軟體渲染，
   代表瀏覽器本身的硬體加速被關閉，遊戲內會明示並自動退省電畫質不黑屏。 */
var HWACCEL={mode:"off",power:"default",gpuMs:0,gpuSamples:0,drawCalls:0,triangles:0,
  compositing:false,precompiled:false,desync:false,ctxAttrs:null};
try{var _hwSaved=localStorage.getItem("lwHwAccelV1");
  if(_hwSaved==="full"||_hwSaved==="eco"||_hwSaved==="auto"||_hwSaved==="off")HWACCEL.mode=_hwSaved;}catch(e){}
function hwModeLabel(){return HWACCEL.mode==="full"?"全開":HWACCEL.mode==="eco"?"省電":HWACCEL.mode==="off"?"關":"自動";}
function hwNextMode(m){return m==="off"?"auto":m==="auto"?"full":m==="full"?"eco":"off";}
function hwNextLabel(m){return {off:"自動",auto:"全開",full:"省電",eco:"關"}[m]||"自動";}
function hwPowerPreference(){
  if(HWACCEL.mode==="off")return"default"; /* 硬體別加速：不指定高性能GPU，交瀏覽器預設、同步呈現不跳動 */
  if(HWACCEL.mode==="eco")return"low-power";
  if(HWACCEL.mode==="full")return"high-performance";
  if(QUALITY.batterySaver)return"low-power"; /* 低電量自動退省電 GPU */
  if(typeof SYS!=="undefined"&&(SYS.software||SYS.noGL))return"default"; /* 軟體渲染硬撐高性能只會更慢 */
  var mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||Math.min(innerWidth,innerHeight)<=820;
  if(!mobile)return"high-performance"; /* 桌機雙顯卡：指定獨顯/高效能 GPU */
  var cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||4;
  return(cores>=6||mem>=6)?"high-performance":"default"; /* 手機多為單 GPU：效能足夠指定高性能、弱機交瀏覽器挑不發燙 */
}
function hwApplyCompositing(){
  HWACCEL.compositing=(HWACCEL.mode==="full"||HWACCEL.mode==="auto")&&
    !(typeof SYS!=="undefined"&&(SYS.software||SYS.noGL)); /* 關/省電不用GPU合成層；軟體渲染時合成器多半也是 CPU，全螢幕合成層反而拖慢 */
  if(document.body){document.body.classList.toggle("hwAccel",HWACCEL.compositing);
    document.body.classList.toggle("hwOff",HWACCEL.mode==="off");}
}
hwApplyCompositing();
HWACCEL.text=function(short){
  var soft=(typeof SYS!=="undefined"&&(SYS.noGL||SYS.software));
  if(HWACCEL.mode==="off")return short?" · ⚡加速關✓":" · ⚡硬體加速關（不指定高性能GPU、同步呈現、解析度固定，畫面不跳動）";
  if(short)return soft?" · ⚡軟體渲染":" · ⚡GPU加速"+(HWACCEL.gpuSamples>20?" "+HWACCEL.gpuMs.toFixed(1)+"ms":"")+"✓";
  return" · ⚡硬體加速"+hwModeLabel()+(soft?"（瀏覽器軟體渲染、已退省電畫質）":
    "（"+(HWACCEL.power==="high-performance"?"高性能GPU":HWACCEL.power==="low-power"?"省電GPU":"瀏覽器選GPU")+
    (HWACCEL.desync?"＋低延遲呈現":"")+(HWACCEL.compositing?"＋GPU合成層":"")+
    (HWACCEL.gpuSamples>20?" · GPU "+HWACCEL.gpuMs.toFixed(1)+"ms":"")+
    (HWACCEL.drawCalls?" · 繪圖呼叫 "+HWACCEL.drawCalls:"")+"）");
};
window.__HWACCEL=HWACCEL;
/* ===== 📐 先量測再優化（固定條件建立基準→一次只改一項→同條件重測）=====
   量 Frame Time／運算／UI 更新耗時／DOM 寫入次數；進場穩定後自動記基準，
   之後同場景同裝置同解析度同鏡頭角度重測才可比，不同裝置不能直接比。 */
var PERF={frameEma:16.7,workEma:0,uiEma:0,uiMax:0,uiCalls:0,uiTotal:0,frames:0,domWrites:0,
  winStart:0,uiRate:0,domRate:0,ring:[],ringI:0,base:null,chipAt:0,
  parts:{magic:0,mmo:0,mini:0,units:0,proj:0,rest:0},uiRing:[],uiSpikes:0,stepEma:0,drawEma:0}; /* 進場卡住診斷：模擬/繪圖分開量 */ /* UI 分項耗時：魔法欄／任務小地圖／小地圖繪圖，一次只改瓶頸那項 */
function perfPart(k,ms){if(ms>=0&&ms<400)PERF.parts[k]=PERF.parts[k]?PERF.parts[k]*.6+ms*.4:ms;} /* 上限放寬：大耗時不被丟棄、量測才看得到真瓶頸 */ /* >100ms 是載入/系統搶佔尖峰不計入平均 */
function perfCond(){return innerWidth+"×"+innerHeight+" DPR"+(window.devicePixelRatio||1)+
  " 畫質"+["高","中","低","省電"][QUALITY.tier]+(typeof phase!=="undefined"?(phase===1?" 野外":(typeof postSiege!=="undefined"&&postSiege)?" 雙城對戰":" 攻城"):"")+
  (typeof units!=="undefined"?" "+units.length+"人":"");}
function perfFrame(frameMs,workMs){ /* 每幀只做 EMA＋環形緩衝，量測本身不卡頓 */
  if(!(frameMs>0&&frameMs<250))return;
  PERF.frames++;PERF.frameEma=PERF.frameEma*.92+frameMs*.08;
  if(workMs>=0&&workMs<250)PERF.workEma=PERF.workEma*.92+workMs*.08;
  PERF.ring[PERF.ringI]=frameMs;PERF.ringI=(PERF.ringI+1)%180;
  if(!PERF.base&&typeof joined!=="undefined"&&joined&&PERF.frames>=240&&PERF.uiTotal>=12)
    PERF.base={fps:1000/Math.max(1,PERF.frameEma),frame:PERF.frameEma,ui:PERF.uiEma,
      uiMax:PERF.uiMax,dom:PERF.domRate,cond:perfCond()}; /* 基準：進場穩定後自動記錄一次 */
}
function perfUi(ms){if(!(ms>=0&&ms<1000))return;PERF.uiCalls++;PERF.uiTotal++;
  if(PERF.uiTotal>3){ /* 前3次是進場暖機（底圖/字體/3D初始化尖峰）不計入，量測才準 */
    if(ms>100)PERF.uiSpikes++; /* 系統搶佔/載入尖峰另計，不污染平均（最高值仍顯示） */
    else{PERF.uiRing.push(ms);if(PERF.uiRing.length>30)PERF.uiRing.shift();
      var sorted=PERF.uiRing.slice().sort(function(a,b){return a-b;});
      PERF.uiEma=sorted[Math.floor(sorted.length/2)];} /* UI 耗時用中位數：可靠比較，不被單次尖峰拉偏 */
    if(ms>PERF.uiMax)PERF.uiMax=ms;}
  var now=performance.now();
  if(!PERF.winStart)PERF.winStart=now;
  else if(now-PERF.winStart>=2000){var sec=(now-PERF.winStart)/1000;
    PERF.uiRate=Math.round(PERF.uiCalls/sec);PERF.domRate=Math.round(PERF.domWrites/sec);
    PERF.uiCalls=0;PERF.domWrites=0;PERF.winStart=now;PERF.uiMax=0;}}
function perfWrite(n){PERF.domWrites+=n||1;}
function perfP95(){if(PERF.ring.length<20)return PERF.frameEma;
  var a=PERF.ring.slice().sort(function(x,y){return x-y;});
  return a[Math.min(a.length-1,Math.floor(a.length*.95))];}
function perfText(){var fps=Math.round(1000/Math.max(1,PERF.frameEma));
  return "📐 "+perfCond()+" · FPS "+fps+" · Frame "+PERF.frameEma.toFixed(1)+"ms（p95 "+perfP95().toFixed(1)+
  "）· 運算 "+PERF.workEma.toFixed(1)+"ms · UI更新 "+PERF.uiEma.toFixed(2)+"ms/次（近2秒最高 "+PERF.uiMax.toFixed(1)+
  "ms · 尖峰 "+PERF.uiSpikes+"次 · "+PERF.uiRate+"次/秒 · DOM寫入 "+PERF.domRate+"/秒 · 分項 魔法欄 "+PERF.parts.magic.toFixed(2)+
  "／任務 "+PERF.parts.mmo.toFixed(2)+"／小地圖 "+PERF.parts.mini.toFixed(2)+"ms · 長幀 "+(PERF.longFrames||0)+"次）";}
function perfBaseText(){if(!PERF.base)return "基準量測中（進場穩定後自動記錄，之後同條件重測比）";
  var b=PERF.base,nowF=PERF.frameEma;
  return "基準（"+b.cond+"）：FPS "+Math.round(b.fps)+" · Frame "+b.frame.toFixed(1)+"ms · UI "+b.ui.toFixed(2)+
  "ms/次 · DOM寫入 "+b.dom+"/秒 → 現在 Frame "+nowF.toFixed(1)+"ms（"+(nowF<=b.frame?"▼":"▲")+
  Math.abs(nowF-b.frame).toFixed(1)+"ms）· UI "+PERF.uiEma.toFixed(2)+"ms/次 · DOM寫入 "+PERF.domRate+
  "/秒；不同裝置／解析度／場景不能直接比";}
window.__PERF=PERF;
PERF.longFrames=0;PERF._longAt=[];PERF._longCool=0;
(function(){ /* 🌐 網路解法（web.dev Long Animation Frames）：主執行緒被長任務堵住=卡片延遲元兇；偵測到連續長幀立刻降一級，不等 FPS 平均慢慢反應 */
  if(typeof PerformanceObserver==="undefined")return;
  var t0=performance.now();
  function onLong(dur,blocking){
    if(performance.now()-t0<3000)return; /* 載入暖機不算（修進場卡住：暖機縮短，長任務早降級） */
    if(typeof joined==="undefined"||!joined||window.__introOpen)return;
    if(typeof winOpen!=="undefined"&&winOpen)return; /* 開視窗捲動的長幀不誤降遊戲畫質 */
    if(!(blocking>50||dur>90))return;
    PERF.longFrames++;
    var now=performance.now();PERF._longAt.push(now);
    PERF._longAt=PERF._longAt.filter(function(t){return now-t<10000;});
    if(PERF._longAt.length>=2&&now>PERF._longCool){
      PERF._longAt=[];PERF._longCool=now+20000;
      /* 解析度固定不跳動：長任務只記數給防LAG收粒子/背景程式，不改畫布尺寸 */
      if(typeof particles!=="undefined"&&particles.length>8)particles.length=8;
    }
  }
  try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){onLong(e.duration,e.blockingDuration||0);});})
    .observe({type:"long-animation-frame",buffered:true});}
  catch(e){try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){onLong(e.duration,e.duration-50);});})
    .observe({type:"longtask",buffered:true});}catch(e2){}}
})();
/* ===== 🖥 量測 GPU／CPU／驅動程式／系統並修護（2026-12-27）=====
   瀏覽器能讀到的都量：GPU 型號與驅動後端（WebGL UNMASKED_RENDERER／ANGLE 後端，
   驅動版本號瀏覽器不提供、不假裝能代更新驅動）、CPU 核心數、裝置記憶體、JS 堆、
   作業系統／瀏覽器、螢幕與渲染像素、WebGL 版本與貼圖上限；再用 Frame／運算／UI
   三個耗時判定瓶頸在 GPU、CPU 還是 UI。量到異常就修護：軟體渲染鎖省電畫質、
   弱 GPU／低記憶體／少核心鎖低畫質、瓶頸持續降一級並鎖定、記憶體吃緊清視覺粒子、
   驅動重置（context lost）退 2D 不黑屏、恢復後降畫質重建。只降不升、不跟自動畫質打架。 */
var SYS={gpu:"量測中",gpuVendor:"",driver:"",glVer:"",maxTex:0,software:false,weak:false,noGL:false,
  cores:navigator.hardwareConcurrency||0,memGB:navigator.deviceMemory||0,os:"",browser:"",arch:"",model:"",
  ctxLost:0,repairs:[],repairKeys:{},slowStreak:0,coolUntil:0,heapCoolUntil:0,probed:false,fromRenderer:false,ms:0};
function sysClean(s){return String(s||"").replace(/\s+/g," ").trim().slice(0,72);}
function sysProbeGPU(fromRenderer){
  var t0=performance.now(),gl=null,temp=null;
  try{
    if(fromRenderer&&typeof G3!=="undefined"&&G3&&G3.renderer)gl=G3.renderer.getContext();
    if(!gl){temp=document.createElement("canvas");
      var _hwAttrs={powerPreference:hwPowerPreference(),failIfMajorPerformanceCaveat:false};
      gl=temp.getContext("webgl2",_hwAttrs)||temp.getContext("webgl",_hwAttrs)||temp.getContext("experimental-webgl");} /* 探測與正式渲染指定同一顆 GPU，量到的型號才是實際在跑的那顆 */
    if(!gl){SYS.noGL=true;SYS.probed=true;SYS.ms=performance.now()-t0;
      SYS.gpu="無 WebGL（驅動／瀏覽器未啟用硬體加速）";SYS.driver="無";return;}
    SYS.noGL=false;
    var is2=(typeof WebGL2RenderingContext!=="undefined"&&gl instanceof WebGL2RenderingContext);
    SYS.glVer=is2?"WebGL2":"WebGL1";
    var raw="",vendor="";
    try{var ext=gl.getExtension("WEBGL_debug_renderer_info");
      if(ext){raw=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||"";
        vendor=gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)||"";}}catch(e){}
    if(!raw)raw=gl.getParameter(gl.RENDERER)||"";
    if(!vendor)vendor=gl.getParameter(gl.VENDOR)||"";
    var m=String(raw).match(/ANGLE\s*\(([^,]+),\s*([^,)]+)/);
    SYS.gpu=sysClean(m?m[2].replace(/^ANGLE\s+(Metal|Vulkan|OpenGL ES?)\s+Renderer:\s*/i,""):raw)||"瀏覽器未提供型號";
    SYS.gpuVendor=sysClean(m?m[1]:vendor);
    var bk=String(raw).match(/Direct3D\s?1[12]|Direct3D\s?9|Metal|Vulkan|OpenGL\s?ES\s?[\d.]+|OpenGL/i);
    SYS.driver=bk?bk[0].replace(/\s+/g,""):"瀏覽器未提供";
    try{SYS.maxTex=gl.getParameter(gl.MAX_TEXTURE_SIZE)||0;}catch(e){}
    var low=(raw+" "+vendor).toLowerCase();
    SYS.software=/swiftshader|llvmpipe|software renderer|basic render|microsoft basic|angle \(google[^)]*swiftshader/.test(low);
    SYS.weak=!SYS.software&&(/mali-t\d|adreno \(tm\) [34]\d\d|powervr sgx|vivante gc|intel\(r\) hd graphics [23]000/.test(low)||!is2);
    SYS.probed=true;SYS.fromRenderer=!!fromRenderer;
    if(temp){try{var lc=gl.getExtension("WEBGL_lose_context");if(lc)lc.loseContext();}catch(e){}}
  }catch(e){SYS.noGL=true;SYS.probed=true;SYS.gpu="WebGL 探測失敗（驅動異常）";SYS.driver="未知";}
  SYS.ms=performance.now()-t0;
}
(function sysProbeSystem(){
  var ua=navigator.userAgent||"",os="未知系統",br="未知瀏覽器",m;
  if(/Android\s([\d.]+)/.test(ua))os="Android "+RegExp.$1;
  else if(/iPhone|iPad|iPod/.test(ua)){m=ua.match(/OS\s([\d_]+)/);os="iOS"+(m?" "+m[1].replace(/_/g,"."):"");}
  else if(/Windows NT 10/.test(ua))os="Windows 10/11";
  else if(/Windows/.test(ua))os="Windows";
  else if(/Mac OS X\s([\d_]+)/.test(ua))os="macOS "+RegExp.$1.replace(/_/g,".");
  else if(/CrOS/.test(ua))os="ChromeOS";
  else if(/Linux/.test(ua))os="Linux";
  if(/SamsungBrowser\/([\d.]+)/.test(ua))br="Samsung Internet "+RegExp.$1;
  else if(/Edg\/([\d.]+)/.test(ua))br="Edge "+RegExp.$1;
  else if(/Firefox\/([\d.]+)/.test(ua))br="Firefox "+RegExp.$1;
  else if(/Chrome\/([\d.]+)/.test(ua))br="Chrome "+RegExp.$1;
  else if(/Version\/([\d.]+).*Safari/.test(ua))br="Safari "+RegExp.$1;
  SYS.os=os;SYS.browser=br;
  try{var uad=navigator.userAgentData;
    if(uad&&uad.getHighEntropyValues)uad.getHighEntropyValues(
      ["platform","platformVersion","architecture","bitness","model"]).then(function(v){
        if(v.platform)SYS.os=v.platform+(v.platformVersion?" "+v.platformVersion:"");
        if(v.architecture)SYS.arch=v.architecture+(v.bitness?" "+v.bitness+"位元":"");
        if(v.model)SYS.model=v.model;
      }).catch(function(){});}catch(e){}
  setTimeout(function(){sysProbeGPU(false);sysStaticCaps();},1200); /* 修登入卡住：GPU探測建立WebGL context延到主程式讓出主執行緒後，登入按鈕與職業卡先能點 */
})();
function sysHeapPct(){try{var pm=performance.memory;
  if(pm&&pm.jsHeapSizeLimit>0)return pm.usedJSHeapSize/pm.jsHeapSizeLimit;}catch(e){}return -1;}
function sysBottleneck(){
  if(PERF.frames<120)return"量測中";
  if(PERF.frameEma<=19)return"流暢（無瓶頸）";
  if(PERF.uiEma>5&&PERF.uiEma>PERF.workEma*.5)return"UI 更新";
  if(HWACCEL.gpuSamples>30&&HWACCEL.gpuMs>13&&HWACCEL.gpuMs>PERF.frameEma*.55)return"GPU 繪圖（硬體加速中）"; /* timer query 實測 GPU 耗時 */
  if(PERF.workEma>=PERF.frameEma*.62)return"CPU 運算";
  if(PERF.frameEma-PERF.workEma>=10)return"GPU／畫面合成";
  return"CPU＋GPU 混合";
}
function sysRepair(key,label){
  if(SYS.repairKeys[key])return false;
  SYS.repairKeys[key]=1;SYS.repairs.push(label);
  if(typeof joined!=="undefined"&&joined&&typeof feed==="function")
    feed("🛠 系統修護："+label);
  return true;
}
function sysCapTier(minTier,key,label){
  if(typeof joined!=="undefined"&&joined&&QUALITY.tier<minTier){
    /* 解析度固定不跳動：遊玩中量到弱硬體也不改畫布，記下來下次開啟直接用該等級 */
    try{localStorage.setItem("lwQualityTierV3",String(minTier));}catch(e){}
    sysRepair(key,label+"（解析度固定不跳動，下次開啟生效）");return false;}
  var changed=false;
  if(QUALITY.tier<minTier){QUALITY.tier=minTier;changed=true;}
  if(QUALITY.bestTier<minTier){QUALITY.bestTier=minTier;changed=true;}
  if(changed){sysRepair(key,label);
    if(typeof particles!=="undefined"&&typeof applyQuality==="function")applyQuality();}
  return changed;
}
function sysStaticCaps(){ /* 循環開始與重測都套用：量到什麼等級就鎖什麼等級，不硬撐 */
  hwApplyCompositing(); /* 量到軟體渲染就關 GPU 合成層，避免 CPU 合成全螢幕層卡頓 */
  if(SYS.noGL||SYS.software)
    sysCapTier(3,"software",(SYS.noGL?"無 WebGL 硬體加速":"GPU 為軟體渲染（"+SYS.gpu+"）")+"→鎖省電畫質、退輕量渲染保流暢");
  else if(SYS.weak)
    sysCapTier(2,"weakgpu","GPU 較弱／僅 WebGL1（"+SYS.gpu+"）→鎖低畫質、關陰影與毛玻璃");
  if(SYS.memGB&&SYS.memGB<=2)
    sysCapTier(2,"lowmem","裝置記憶體約 "+SYS.memGB+"GB→鎖低畫質、粒子與貼圖收斂");
  if(SYS.cores&&SYS.cores<=2)
    sysCapTier(2,"fewcores","CPU 僅 "+SYS.cores+" 核→鎖低畫質、AI 思考降頻");
}
function sysCheck(){ /* 每 8 秒低頻重測：瓶頸持續才動手，一次只降一級、鎖定不回升 */
  if(document.hidden)return;
  if(!SYS.fromRenderer&&typeof G3!=="undefined"&&G3&&G3.renderer&&G3.ready){
    sysProbeGPU(true); /* 3D 起來後用真渲染器重測 GPU／驅動，比臨時探測準 */
    if(SYS.software||SYS.weak)sysStaticCaps();
  }
  var heap=sysHeapPct(),now=performance.now();
  if(heap>.85&&now>SYS.heapCoolUntil){SYS.heapCoolUntil=now+60000;
    var trimmed=0;
    if(typeof particles!=="undefined"&&particles.length>8){trimmed+=particles.length-8;particles.length=8;}
    if(typeof effects!=="undefined"&&effects.length>10){trimmed+=effects.length-10;effects.length=10;}
    if(typeof floaters!=="undefined"&&floaters.length>8){trimmed+=floaters.length-8;floaters.length=8;}
    SYS.repairKeys.heap=0;
    sysRepair("heap","JS 記憶體用掉 "+Math.round(heap*100)+"%→清除 "+trimmed+" 個視覺粒子／特效釋放記憶體");
    sysCapTier(2,"heapTier","記憶體吃緊→鎖低畫質");
  }
  if(typeof joined==="undefined"||!joined||PERF.frames<90)return; /* 修進場卡住：90幀就修護判定 */
  if(PERF.frameEma>24&&now>SYS.coolUntil){
    if(++SYS.slowStreak>=2){SYS.slowStreak=0;SYS.coolUntil=now+45000;
      var bn=sysBottleneck();
      /* 解析度固定不跳動：瓶頸持續只收粒子/特效保幀率，不降解析度、不閃畫面 */
      if(typeof particles!=="undefined"&&particles.length>8)particles.length=8;
      if(typeof effects!=="undefined"&&effects.length>10)effects.length=10;
      sysRepair("bnFixed","瓶頸在"+bn+"（Frame "+PERF.frameEma.toFixed(1)+
        "ms）→解析度固定不跳動，改收粒子/特效保幀率");
    }
  }else SYS.slowStreak=0;
}
function sysShort(short){
  if(!SYS.probed)return short?" · 🖥量測中":" · 🖥 GPU/CPU/系統量測中";
  if(SYS.noGL||SYS.software)return short?" · 🖥已修護✓":" · 🖥 軟體GPU已修護（省電畫質）✓";
  if(SYS.repairs.length)return short?" · 🖥修護"+SYS.repairs.length+"✓":
    " · 🖥 系統已修護 "+SYS.repairs.length+" 項✓";
  return short?" · 🖥系統正常✓":" · 🖥 GPU/CPU/系統正常✓";
}
function sysText(){
  var heap=sysHeapPct();
  var pix=(typeof qDpr==="function")?Math.round(innerWidth*innerHeight*Math.pow(qDpr(),2)/10000):0;
  return "🖥 系統量測：GPU "+SYS.gpu+(SYS.gpuVendor?"（"+SYS.gpuVendor+"）":"")+
    " · 驅動後端 "+SYS.driver+" · "+(SYS.glVer||"WebGL 未知")+
    (SYS.maxTex?" · 貼圖上限 "+SYS.maxTex:"")+
    " · CPU "+(SYS.cores?SYS.cores+" 核":"核心數未提供")+(SYS.arch?"（"+SYS.arch+"）":"")+
    " · 記憶體 "+(SYS.memGB?"約 "+SYS.memGB+"GB":"瀏覽器未提供")+
    (heap>=0?"（JS 堆用掉 "+Math.round(heap*100)+"%）":"")+
    " · 系統 "+SYS.os+(SYS.model?" · "+SYS.model:"")+" · 瀏覽器 "+SYS.browser+
    " · 螢幕 "+innerWidth+"×"+innerHeight+" DPR"+(window.devicePixelRatio||1)+
    (pix?" · 實際渲染約 "+pix+" 萬像素":"")+
    HWACCEL.text(false)+
    " · 瓶頸判定："+sysBottleneck()+
    (SYS.ctxLost?" · 驅動重置 "+SYS.ctxLost+" 次（已自動退2D／降畫質重建）":"")+
    " · 修護："+(SYS.repairs.length?SYS.repairs.join("；"):"無需修護，硬體與系統正常")+
    "（驅動版本號瀏覽器不提供、無法代更新驅動；異常時只收粒子保流暢、解析度固定不跳動，點左下量測牌可立刻重測）";
}
window.__SYS=SYS;
setInterval(sysCheck,8000);
(function(){
  var cv=document.getElementById("game3d");
  if(cv){cv.addEventListener("webglcontextlost",function(){
      SYS.ctxLost++;SYS.repairKeys.ctx=0;
      sysRepair("ctx","顯示驅動重置→自動退 2D 畫面繼續玩，不黑屏");});
    cv.addEventListener("webglcontextrestored",function(){
      sysCapTier(2,"ctxTier","驅動恢復後鎖低畫質重建 3D，避免再次重置");});}
  var chip=document.getElementById("perfChip");
  if(chip)chip.addEventListener("click",function(){
    sysProbeGPU(!!(typeof G3!=="undefined"&&G3&&G3.renderer));
    sysStaticCaps();sysCheck();
    chip.title=sysText();
    if(typeof joined!=="undefined"&&joined&&typeof feed==="function")
      feed("🖥 GPU "+SYS.gpu+" · 驅動 "+SYS.driver+" · CPU "+(SYS.cores||"?")+"核 · "+
        SYS.os+" · 瓶頸："+sysBottleneck()+" · 修護 "+SYS.repairs.length+" 項");
  });
})();
/* ===== 🚦 自動防LAG：找出卡頓原因＋關掉不必要的程式與網路（2026-12-27）=====
   硬體加速（GPU）之外再加軟體加速治理：每2秒量 Frame/p95/運算/UI/GPU實測/
   長任務/記憶體/連線ping-jitter，判定瓶頸在 GPU、CPU、UI、網路、記憶體
   還是背景長任務（其他分頁/程式搶CPU，遊戲關不掉別人的程式，就關自己的），
   分三級自動關閉不必要的背景程式與網路，只保留對局連線與真人公頻：
   L1 輕微：暫停雲端同步定時拉取、共創背景抓取、上鏈檢查、大廳探測、
      公告人聲預載；同步上傳改30秒合併；粒子/視野/AI思考軟體收斂（解析度固定）。
   L2 明顯：再關電腦彈幕與一般話、HUD/小地圖降頻、定時存檔降為24秒
      （離開/切背景仍立即存）、音效同時發聲上限降低、關毛玻璃。
   L3 嚴重：再關天氣疊加層、一般話全停、粒子/特效/浮字立即收斂釋放記憶體。
   流暢持續約18秒自動降一級恢復，回到L0自動補一次雲端同步。設定(O鍵)可關閉。 */
var LAGGOV={level:0,cause:"流暢",off:[],enabled:true,slowStreak:0,okStreak:0,
  lastChange:0,longBase:0,checks:0,history:[],_saveSkip:0};
try{if(localStorage.getItem("lwLagGovV1")==="off")LAGGOV.enabled=false;}catch(e){}
/* 🛠 後臺慢慢修：維修巡檢/UI量測/音效取樣/人聲預載等非即時工作一律排到瀏覽器空閒時段
   分片執行（requestIdleCallback），永遠不跟遊戲幀搶主執行緒；逾時保證會跑、不會餓死。 */
window.__idleQueue={};window.__idleRunning=false;window.__idleSeq=0;
window.__idleRun=function(fn,timeout,tries,key,essential){ /* 修登入/進場卡住：同類後臺工作合併成一件、一次只跑一件；正卡時非必要工作延後或丟棄，絕不逾時硬跑凍住畫面 */
  if(typeof key==="boolean"){essential=key;key=null;}
  key=key||("task"+(++window.__idleSeq));
  var q=window.__idleQueue;
  if(q[key]){q[key].fn=fn;q[key].essential=q[key].essential||!!essential;return;}
  q[key]={fn:fn,timeout:timeout||4000,essential:!!essential,at:performance.now()};
  window.__idlePump();};
window.__idlePump=function(){
  if(window.__idleRunning)return;
  var q=window.__idleQueue,keys=Object.keys(q);if(!keys.length)return;
  var key=keys[0],job=q[key],waited=performance.now()-job.at;
  var busy=typeof window.__bgBusy==="function"&&window.__bgBusy();
  if(busy&&(!job.essential||waited<45000)){
    if(!job.essential&&waited>30000){delete q[key];setTimeout(window.__idlePump,50);return;} /* 非必要工作等太久直接丟棄，下一輪巡檢/觸發會再排 */
    setTimeout(window.__idlePump,1800);return;}
  window.__idleRunning=true;
  var run=function(d){
    var waited2=performance.now()-job.at;
    if(typeof window.__bgBusy==="function"&&window.__bgBusy()&&(!job.essential||waited2<45000)){
      window.__idleRunning=false;setTimeout(window.__idlePump,1200);return;} /* 空閒回呼觸發時遊戲又忙起來：重新排隊不硬跑 */
    delete q[key];
    try{job.fn(d);}catch(e){}
    window.__idleRunning=false;setTimeout(window.__idlePump,30);};
  if(window.requestIdleCallback)requestIdleCallback(run,{timeout:job.essential?job.timeout:Math.min(job.timeout,2500)});
  else setTimeout(function(){run(null);},120);};
window.__bgBusy=function(){ /* 目前幀已吃緊：後臺工作先讓路，下一輪空閒再修 */
  return (typeof LAGGOV!=="undefined"&&LAGGOV.level>=2)||
    (typeof PERF!=="undefined"&&PERF.frames>45&&PERF.frameEma>24); /* 修進場卡住：更早判定吃緊 */};
function lagFxMul(){return [1,.5,.28,.14][LAGGOV.level];}        /* 粒子/軌跡密度（GPU軟體加速） */
function lagDprMul(){return 1;}      /* 修閃畫面：防LAG不改解析度，改畫布尺寸會閃；只收粒子/視野/思考頻率 */
function lagViewMul(){return [1,.9,.82,.72][LAGGOV.level];}      /* 同屏繪製範圍（GPU+CPU） */
function lagThinkMul(){return [1,1.35,1.7,2.1][LAGGOV.level];} /* AI思考/怪物索敵間隔（CPU） */
function lagOffList(level){
  if(level<=0)return[];
  var a=["雲端同步定時拉取","共創背景抓取","上鏈檢查","大廳探測","人聲預載"];
  if(level>=2)a=a.concat(["電腦彈幕","HUD/小地圖降頻","定時存檔降頻","毛玻璃"]);
  if(level>=3)a=a.concat(["天氣疊加層","電腦一般話","多餘粒子特效"]);
  return a;}
function lagClassify(longDelta){
  var heap=(typeof sysHeapPct==="function")?sysHeapPct():-1;
  if(heap>.85)return"記憶體吃緊（JS堆"+Math.round(heap*100)+"%）";
  if(typeof netPing!=="undefined"&&(netPing>450||netJitter>180))
    return"網路延遲（ping "+netPing+"ms／抖動 "+netJitter+"ms）";
  if(PERF.uiEma>5&&PERF.uiEma>PERF.workEma*.5)return"UI更新（"+PERF.uiEma.toFixed(1)+"ms/次）";
  if(HWACCEL.gpuSamples>30&&HWACCEL.gpuMs>13&&HWACCEL.gpuMs>PERF.frameEma*.55)
    return"GPU繪圖（實測"+HWACCEL.gpuMs.toFixed(1)+"ms/幀）";
  if(longDelta>=2)return"背景長任務（其他分頁/程式搶CPU）";
  if(PERF.workEma>=PERF.frameEma*.62)return"CPU運算（"+PERF.workEma.toFixed(1)+"ms/幀）";
  if(PERF.frameEma-PERF.workEma>=10)return"GPU/畫面合成";
  return"CPU+GPU混合負載";}
function lagApply(level,cause){
  var prev=LAGGOV.level;
  LAGGOV.level=level;LAGGOV.cause=cause;LAGGOV.off=lagOffList(level);
  LAGGOV.lastChange=performance.now();
  LAGGOV.history.push({level:level,cause:cause,at:Date.now()});
  if(LAGGOV.history.length>12)LAGGOV.history.shift();
  if(document.body){document.body.classList.toggle("lag2",level>=2);
    document.body.classList.toggle("lag3",level>=3);}
  if(level>=3){ /* 立即收斂視覺物件釋放記憶體與繪製負載 */
    if(typeof particles!=="undefined"&&particles.length>8)particles.length=8;
    if(typeof effects!=="undefined"&&effects.length>10)effects.length=10;
    if(typeof floaters!=="undefined"&&floaters.length>8)floaters.length=8;}
  if(typeof particles!=="undefined"&&typeof qParticleCap==="function"&&particles.length>qParticleCap())
    particles.length=qParticleCap(); /* 解析度固定不跳動：防LAG只收粒子，不重配畫布 */
  if(typeof joined!=="undefined"&&joined&&typeof feed==="function"&&level!==prev){
    if(level>prev)feed("🚦 自動防LAG L"+level+"：偵測到卡頓原因「"+cause+"」→已關閉不必要的程式與網路（"+
      LAGGOV.off.join("、")+"），只保留對局連線與真人公頻，流暢後自動恢復");
    else if(level===0)feed("🚦 自動防LAG：已恢復流暢，背景程式與網路全部重新開啟並補同步");
    else feed("🚦 自動防LAG 降回 L"+level+"：卡頓緩解，逐步恢復背景程式與網路");}
  if(level===0&&prev>0&&typeof syncNow==="function")syncNow("online"); /* 恢復後補一次雲端同步 */
}
function lagCheck(){ /* 每2秒低頻檢查，量測本身不卡頓 */
  if(document.hidden||window.__introOpen)return;
  if(!LAGGOV.enabled){if(LAGGOV.level>0)lagApply(0,"已手動關閉自動防LAG");return;}
  if(typeof joined==="undefined"||!joined||PERF.frames<30)return; /* 修進場卡住：30幀就判定，不等180幀 */
  if(typeof winOpen!=="undefined"&&winOpen)return; /* 開視窗捲動的慢幀不誤判 */
  LAGGOV.checks++;
  var longDelta=(PERF.longFrames||0)-LAGGOV.longBase;LAGGOV.longBase=PERF.longFrames||0;
  var p95=perfP95(),frame=PERF.frameEma;
  var heap=(typeof sysHeapPct==="function")?sysHeapPct():-1;
  var netBad=(typeof netPing!=="undefined"&&(netPing>450||netJitter>180));
  var severe=frame>28||p95>42||heap>.88; /* frame>45 直接L3見下方 */
  var moderate=frame>21||p95>32||heap>.85;
  var mild=frame>18.5||p95>25||netBad||longDelta>=2;
  var target=severe?3:moderate?2:mild?1:0;
  if(target>LAGGOV.level){
    LAGGOV.okStreak=0;
    if(++LAGGOV.slowStreak>=2||target>=2){ /* 輕微連續兩次確認，中度以上立刻動手不拖 */
      LAGGOV.slowStreak=0;
      lagApply(frame>45?3:Math.min(target,LAGGOV.level+(severe?2:1)),lagClassify(longDelta)); /* 修進場卡住：幀>45ms直接L3全關背景，不一級一級慢慢降 */}
  }else if(target<LAGGOV.level){
    LAGGOV.slowStreak=0;
    if(++LAGGOV.okStreak>=9){LAGGOV.okStreak=0; /* 流暢約18秒降一級，逐步恢復不震盪 */
      lagApply(LAGGOV.level-1,target===0?"流暢":"緩解中（"+lagClassify(longDelta)+"）");}}
  else{LAGGOV.slowStreak=0;LAGGOV.okStreak=0;
    if(LAGGOV.level>0)LAGGOV.cause=lagClassify(longDelta);}
}
setInterval(lagCheck,1000); /* 修進場卡住：防LAG每秒判定，狀態標籤即時 */
LAGGOV.text=function(short){
  if(!LAGGOV.enabled)return short?" · 🚦防LAG關":" · 🚦 自動防LAG已關閉（設定O鍵可開啟）";
  if(LAGGOV.level<=0){var _slow=typeof PERF!=="undefined"&&PERF.frames>30&&PERF.frameEma>28;
    return short?(_slow?" · 🚦防LAG判定中":" · 🚦流暢✓"):(_slow?" · 🚦 自動防LAG判定中（幀時間偏高，正在降載）":" · 🚦 自動防LAG監測中（流暢，背景程式與網路全開）✓");}
  return short?" · 🚦防LAG L"+LAGGOV.level+"（"+LAGGOV.cause.split("（")[0]+"）":
    " · 🚦 自動防LAG L"+LAGGOV.level+"：原因「"+LAGGOV.cause+"」，已關閉 "+
    LAGGOV.off.join("、")+"（只保留對局連線與真人公頻，流暢後自動恢復）";};
LAGGOV.statusText=function(){
  var head="🚦 軟體加速（自動防LAG）："+(LAGGOV.enabled?"開":"關")+
    " · 目前 L"+LAGGOV.level+" · 原因："+LAGGOV.cause;
  var off=LAGGOV.off.length?"\n已關閉不必要的程式與網路："+LAGGOV.off.join("、")+
    "（只保留對局連線與真人公頻）":"\n背景程式與網路全開（雲端同步/共創/上鏈/探測正常運作）";
  var hist=LAGGOV.history.length?"\n最近處理："+LAGGOV.history.slice(-3).map(function(h){
    return"L"+h.level+"（"+h.cause+"）";}).join(" → "):"";
  return head+off+hist+"\n量測 GPU/CPU/UI/網路/記憶體/長任務自動找原因，分級關閉、流暢自動恢復；其他分頁/程式搶CPU時也會自動降載保幀率。";};
window.__LAG=LAGGOV;
(function(){ /* 依裝置先選起始等級，之後依實際 FPS＋運算負載升降級（手機/電腦都不卡頓） */
  var mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||Math.min(innerWidth,innerHeight)<=820;
  QUALITY.mobile=mobile;
  var cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||4;
  QUALITY.tier=mobile?2:1; /* 本機不卡頓：手機低畫質起步先穩幀、跑得動自動升清晰；電腦中畫質起步 */
  try{var savedTier=parseInt(localStorage.getItem("lwQualityTierV3"),10); /* 記住這台裝置跑得動的等級 */
    if(savedTier>=0&&savedTier<=3)QUALITY.tier=mobile?Math.max(2,savedTier):savedTier;}catch(e){} /* 手機一律低畫質起步先穩幀（上次記到省電就省電起步），真的跑得動才慢慢升，不一進場就卡 */
  QUALITY.bestTier=mobile?2:0; /* 修卡片：手機最高只到低畫質級(無陰影遍)，不再升上去卡了再降、週期性頓挫；清晰靠材質與名牌層 */
  /* 解析度固定：慢網路只降載同步/音樂預載（slowNet），不改解析度等級 */
  sysStaticCaps(); /* 🖥 GPU／CPU／記憶體量測修護：軟體渲染鎖省電、弱硬體鎖低畫質，循環開始就用跑得動的等級 */
  if(window.__SIMPLE_MODE){QUALITY.tier=3;QUALITY.bestTier=3;} /* 簡約版：省電畫質起步且不自動升回去，先穩幀能玩 */
  if(document.body){document.body.classList.toggle("noBlur",QUALITY.tier>=1);document.body.classList.toggle("qLow",QUALITY.tier>=2);}
  if(navigator.getBattery)navigator.getBattery().then(function(b){
    var upd=function(){QUALITY.batterySaver=!b.charging&&b.level<=.25;};
    b.addEventListener("levelchange",upd);b.addEventListener("chargingchange",upd);upd();
  }).catch(function(){});
})();
function slowNet(){ /* 不管用什麼網路開啟都不LAG：慢網路/省流量模式時，音樂串流不預載、同步降頻、公告人聲用到才載，遊戲本體永遠優先 */
  try{var c=navigator.connection;if(!c)return false;
    return !!c.saveData||c.effectiveType==="slow-2g"||c.effectiveType==="2g"||c.effectiveType==="3g"||
      (typeof c.downlink==="number"&&c.downlink>0&&c.downlink<2.5)||
      (typeof c.rtt==="number"&&c.rtt>400);}catch(e){return false;}} /* 下行<2.5Mbps或延遲>400ms也算慢網路：先保遊戲與正在播的音樂 */
function qPixDpr(base,budget){ /* 解析度回歸正常（2026-12-28）：以總像素預算封頂防爆量，下限0.5只在4K以上大螢幕觸發（4K約以1080p正常解析度渲染） */
  var area=Math.max(1,(VIEW.w||innerWidth)*(VIEW.h||innerHeight)); /* 穩定尺寸算像素預算，解析度不隨網址列跳動 */
  return Math.max(.5,Math.min(base,Math.sqrt(budget/area)));}
function qNativeDpr(){var cap={original:1.5,clear:2,smooth:1.15,eco:1}[resMode]||1.5;
  return Math.min(window.devicePixelRatio||1,cap);} /* 原本解析度：跟原生DPR走、上限1.5；清晰才放寬到2，流暢/省電收上限保幀率 */
var RES_LOCK={mode:"",dpr:0,overlay:0}; /* 解析度鎖（2026-12-28）：開機依裝置調好一次就鎖死，
   畫質等級/防LAG/量測修護再怎麼變都不改解析度，畫面永遠不跳；只有玩家在設定改解析度才解鎖重算一次 */
function resLockClear(){RES_LOCK.mode="";RES_LOCK.dpr=0;RES_LOCK.overlay=0;}
function qDpr(){ /* 原本解析度：3D原本倍率0.85~1.5（手機低畫質級=1.0原生、桌機中畫質Retina=1.25），算好鎖定不跳動 */
  if(RES_LOCK.dpr&&RES_LOCK.mode===resMode)return RES_LOCK.dpr;
  var v=Math.max(.5,Math.min(qPixDpr([1.5,1.25,1.0,0.85][QUALITY.tier],[2600000,2100000,1400000,800000][QUALITY.tier])*resMul(),
    qNativeDpr()));
  RES_LOCK.mode=resMode;RES_LOCK.dpr=v;return v;}
function qOverlayDpr(){ /* 原本解析度：2D主畫面/名牌血條原本倍率0.9~1.5（手機=1.15名牌清晰），算好鎖定不跳動 */
  if(RES_LOCK.overlay&&RES_LOCK.mode===resMode)return RES_LOCK.overlay;
  var v=window.__SIMPLE_MODE?Math.max(.5,Math.min(qPixDpr(1.0,1000000)*resMul(),qNativeDpr()))
    :Math.max(.5,Math.min(qPixDpr([1.5,1.35,1.15,0.9][QUALITY.tier],[2600000,2200000,1500000,900000][QUALITY.tier])*resMul(),
    qNativeDpr()));
  RES_LOCK.mode=resMode;RES_LOCK.overlay=v;return v;}
function qParticleCap(){return Math.max(4,Math.round([24,12,7,4][QUALITY.tier]*lagFxMul()));} /* 不LAG：混戰粒子封頂，法術光效仍華麗 */ /* 30人不LAG粒子收斂 */ /* 不LAG：粒子上限再收斂，混戰不爆量 */ /* 10人同場粒子總量收斂不卡頓 */ /* 粒子總量（解析度提高後粒子略收，總負載平衡） */
function qBurstScale(){return [.16,.09,.045,.025][QUALITY.tier]*lagFxMul();}           /* 爆發粒子密度 */
function qTrail(){return [.10,.035,.015,.008][QUALITY.tier]*lagFxMul();} /* 不LAG：投射物軌跡再降頻 */                /* 投射物軌跡密度 */
function qTargetFps(){return (QUALITY.batterySaver||QUALITY.idleSaver||(QUALITY.mobile&&QUALITY.tier>=2))?30:[60,60,60,30][QUALITY.tier];} /* 正常遊戲修復：手機穩30幀不抖 */ /* 幀率上限：低畫質也拚60幀（45幀上限在60Hz螢幕會被量化成30幀、看起來頓）；真的撐不住自動降省電級穩30幀 */
function qThinkInterval(){return [.45,.55,.7,.9][QUALITY.tier]*lagThinkMul();} /* 30人AI思考錯峰降頻 */ /* 不LAG：AI思考降頻，移動攻擊仍每幀流暢 */      /* AI思考間隔：流暢銜接技能（出手不拖泥帶水），低畫質仍降頻省電 */
function qDanmakuCap(){var c=[3,3,2,2][QUALITY.tier];return LAGGOV.level>=3?Math.min(c,1):LAGGOV.level>=2?Math.min(c,2):c;} /* 防LAG：電腦彈幕收斂，真人公頻不丟 */
function qViewR(){return [920,850,720,640][QUALITY.tier]*lagViewMul();} /* 不LAG人數設定：6組30人同場不變，同屏只畫鏡頭附近（低畫質範圍收斂穩幀） */ /* 不LAG：彈幕同屏上限收斂 */           /* 彈幕同屏上限 */
function applyQuality(){
  if(!window.__SIMPLE_MODE)try{localStorage.setItem("lwQualityTierV3",String(QUALITY.tier));}catch(e){} /* 記住等級，下次開啟直接用調好的畫質（簡約版鎖省電不覆寫） */
  if(document.body){document.body.classList.toggle("noBlur",QUALITY.tier>=1);document.body.classList.toggle("qLow",QUALITY.tier>=2);} /* 中低畫質關毛玻璃+全螢幕濾鏡，低畫質再少一層色罩（手機最耗效能） */
  QUALITY._appliedTier=QUALITY.tier; /* 解析度鎖定：畫質等級變化只收粒子/特效，絕不重配畫布、不跳動 */
  if(typeof particles!=="undefined"&&particles.length>qParticleCap())particles.length=qParticleCap();
}
function qualityTick(workMs,frameMs){ /* 解析度固定不跳動（2026-12-28）：遊玩中不升不降解析度；
   掉幀由防LAG收粒子/視野/AI思考/背景程式處理，這裡只維持統計不動畫布 */
  if(!(workMs>=0)||workMs>250||frameMs>250)return;
  QUALITY.workAcc+=workMs;QUALITY.workFrames++;
  if(QUALITY.workFrames>=24){QUALITY.workAcc=0;QUALITY.workFrames=0;QUALITY.slowFrames=0;}
}
var units=[],projectiles=[],particles=[],floaters=[],effects=[];
var player=null,selectedClass="prince",selectedFaction=0; /* 玩家自選血盟：大廳六支任選（沒選過固定預選暗影血盟、記住上次選擇） */
var factionPickedByUser=false; /* 使用者親自選的血盟：雲端同步/連線分配都不得覆蓋（選哪盟就進哪盟） */
var classPickedByUser=false; /* 使用者親自選的職業：存檔/雲端同步/連線分配都不得覆蓋（選黑妖就是黑妖） */
var running=false,paused=false,speed=1,timeLeft=GAME_TIME,elapsed=0;
var phase=1,monsters=[],mobKills=FACTIONS.map(function(){return 0;}); /* phase 1=打怪升級 2=攻城 */
var drops=[],dropUid=0; /* 怪物掉落的武器裝備（地上發光，自動撿起穿上） */
var sharedXpPending=0,sharedXpMobs=0,sharedXpKills=0,sharedXpLastFlush=0; /* 血盟共享經驗提示累計（節流顯示） */
var MERCENARIES=[],mercFaction=-1; /* 奪冠後六名警衛（攻城結束後3分鐘跟隨君主） */
var crownHolder=-1,holdTime=FACTIONS.map(function(){return 0;}),kills=FACTIONS.map(function(){return 0;}),captures=FACTIONS.map(function(){return 0;});
/* ===== 城堡稅收：奪城血盟收稅——其他血盟商店買抽獎箱付含稅價（自己血盟免稅）、另收六村稅收，
   全部進城堡金庫，每30秒結算分給奪城血盟全員（君主雙份）；稅率預設10%，奪城君主可調0/5/10/15/20% ===== */
var CASTLE_TAX_RATES=[0,.05,.10,.15,.20];
var castleTaxRate=.10,castleTreasury=0,castleTaxTimer=30,castleTaxTotal=FACTIONS.map(function(){return 0;});
/* ===== 多人連線：playing=對局中 settlement=結算重選；真人自動連線同一局、空位電腦補滿30人、加入換掉電腦位、可中途加入；
   🤖 電腦24H自動循環：沒真人也打完整輪並自動開下一輪，🎲 每輪隨機經典地圖，玩家任何時間中途加入同一局 ===== */
var SETTLE_TIME=15; /* 結算顯示與下一輪倒數（秒），到時自動開始下一輪 */
var matchNo=1,matchState="playing",settleLeft=0,lastWinner=-1,joined=false,settleFanfareFor=0,hasPlayed=false;
/* ♾️ 永遠只有一局循環：永遠是第 1 局（唯一一局），打怪→攻城→攻城結束後雙城對戰→結算→回到本局下一輪，無限循環、永不開新局；
   玩家任何階段隨時加入（換掉一個電腦位接續同一局）。內部 matchNo 只是循環輪次序號（單調遞增），
   雲端快照/連線同步/隨機地圖種子用它比新舊，顯示永遠第 1 局、不會被舊資料覆蓋或倒退。 */
var MATCH_CYCLE=1; /* ♾️ 永遠只有一局循環：顯示永遠第 1 局（唯一一局），結算後回到本局下一輪，玩家隨時加入 */
function matchDisp(n){n=Math.max(1,Math.floor(Number(n===undefined?matchNo:n)||1));return ((n-1)%MATCH_CYCLE)+1;}
function matchDispNext(){return matchDisp(matchNo+1);}
window.__matchDisp=matchDisp;window.__singleLoop=true; /* ♾️ 永遠只有一局循環、玩家隨時加入 */
/* ===== 🛠️ 每日自動維修：24H自動循環＋凌晨5點後臺維修不中斷循環 =====
   每天台灣時間（Asia/Taipei，UTC+8 無日光節約）05:00–06:00 自動維修：
   維修前 10/5/1 分鐘公告提醒；05:00 後臺維修（電腦照打、本局照常循環、玩家照常隨時加入），
   進度自動存檔，畫面顯示維修倒數；06:00 維修結束自動開下一輪循環（不用重整）。
   其餘 24 小時電腦自動循環、玩家隨時中途加入。所有玩家用同一台灣時鐘，
   真人連線唯一伺服器同步維修、同步循環開始。維修時間不算進 catchUpWorld 世界進度。 */
var MAINT={active:false,remainSec:0,toStartSec:0,warned:{},booted:false};
function maintInfo(nowMs){ /* 台灣時間今日秒數 → 是否維修中／距循環開始／距維修秒數 */
  var tpe=new Date((nowMs||Date.now())+8*3600*1000);
  var sod=tpe.getUTCHours()*3600+tpe.getUTCMinutes()*60+tpe.getUTCSeconds();
  var start=5*3600,end=6*3600;
  if(sod>=start&&sod<end)return{active:false,background:true,remainSec:end-sod,toStartSec:86400-sod+start}; /* ♾️ 後臺維修不中斷本局循環：世界照常打、玩家照常隨時加入，永遠不凍結 */
  return{active:false,remainSec:0,toStartSec:sod<start?start-sod:86400-sod+start};
}
function maintFmt(sec){sec=Math.max(0,Math.ceil(sec));
  var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),ss=sec%60;
  return h>0?h+" 小時 "+m+" 分 "+("0"+ss).slice(-2)+" 秒":m+" 分 "+("0"+ss).slice(-2)+" 秒";}
function maintBannerSync(){ /* 橫幅＋倒數（維修中才顯示） */
  var b=document.getElementById("maintBanner");if(!b)return;
  b.classList.toggle("on",MAINT.active);
  if(MAINT.active){var sub=document.getElementById("maintBannerSub");
    var subTxt="每日凌晨 05:00–06:00 自動維修（台灣時間）· 距後臺維修結束還有 "+maintFmt(MAINT.remainSec)+" · 進度已自動存檔，不用重整";
    if(sub&&sub.textContent!==subTxt)sub.textContent=subTxt;}
}
function maintEnter(){ /* 05:00 進入維修：存檔、凍結、公告（世界由 loop 檢查 MAINT.active 停推進） */
  try{saveProgress(true);}catch(e){}
  try{if(typeof saveMatchSnapshotNow==="function")saveMatchSnapshotNow(true);}catch(e){}
  maintBannerSync();
  if(typeof announce==="function")announce("🛠️ 伺服器後臺自動維修（本局照常循環）","每日凌晨 05:00–06:00 自動維修（台灣時間）— 後臺維修不中斷本局循環、玩家照常隨時加入、進度已存檔，不用重整");
  if(typeof addSystemChat==="function")addSystemChat("🛠️ 每日自動維修開始（05:00–06:00 台灣時間）：後臺維修中、本局照常循環、玩家照常隨時加入，進度已自動存檔；06:00 自動循環。");
  if(typeof feed==="function")feed("🛠️ 後臺自動維修中 — 本局照常循環、玩家隨時加入，進度已存檔");
  if(typeof updateLiveStatus==="function")updateLiveStatus();
  if(typeof updateHUD==="function")updateHUD(true);
}
function maintExit(){ /* 06:00 維修結束：自動開下一輪循環（房主/單機循環開始，客戶端等房主同步新場） */
  MAINT.warned={};
  maintBannerSync();
  if(typeof addSystemChat==="function")addSystemChat("🌅 後臺自動維修結束，本局照常循環！選職業隨時中途加入。");
  if(typeof netRole==="undefined"||netRole!=="client"){startNextMatch(true);}
  else if(typeof announce==="function")announce("🌅 後臺維修結束，本局照常循環","本局照常循環，馬上同步進場");
  if(typeof updateLiveStatus==="function")updateLiveStatus();
  if(typeof updateHUD==="function")updateHUD(true);
}
function maintTick(){ /* 每 0.5 秒檢查台灣時鐘：維修進出切換＋維修前提醒＋倒數刷新 */
  var info=maintInfo(Date.now());
  MAINT.remainSec=info.remainSec;MAINT.toStartSec=info.toStartSec;
  if(info.active&&!MAINT.active){MAINT.active=true;
    if(MAINT.booted)maintEnter();else maintBannerSync();} /* 開頁就在維修中：只顯示橫幅，不跳公告 */
  else if(!info.active&&MAINT.active){MAINT.active=false;
    if(MAINT.booted)maintExit();else maintBannerSync();}
  else if(MAINT.active)maintBannerSync(); /* 倒數每 0.5 秒刷新 */
  if(!info.active&&MAINT.booted){ /* 維修前 10/5/1 分鐘各提醒一次（以維修日期為鍵，隔天自動重置） */
    var dayKey=new Date(Date.now()+8*3600*1000).toISOString().slice(0,10);
    [600,300,60].forEach(function(mark){
      if(info.toStartSec<=mark&&info.toStartSec>mark-30&&!MAINT.warned[dayKey+"-"+mark]){
        MAINT.warned[dayKey+"-"+mark]=true;
        var mins=Math.round(mark/60);
        if(typeof announce==="function")announce("🛠️ "+mins+" 分鐘後後臺自動維修（不中斷本局循環）","凌晨 05:00–06:00 後臺自動維修（台灣時間），不中斷本局循環、玩家照常隨時加入，進度會自動存檔");
        if(typeof addSystemChat==="function")addSystemChat("🛠️ 系統公告："+mins+" 分鐘後（凌晨 05:00）伺服器後臺自動維修，不中斷本局循環、玩家照常隨時加入，進度自動存檔。");
      }});
  }
}
function maintEffectiveSeconds(seconds){ return seconds; /* ♾️ 永遠只有一局循環：後臺維修不凍結世界，離開期間每一秒都算進本局循環進度 */
  /* 以下為舊維修窗計算（保留備查，不再執行） */
  var now=Date.now(),startMs=now-seconds*1000;
  var tpe=new Date(startMs+8*3600*1000);
  var dayStartUtc=Date.UTC(tpe.getUTCFullYear(),tpe.getUTCMonth(),tpe.getUTCDate())-8*3600*1000;
  var overlap=0,lastEnd=0;
  for(var d=-1;d<=9;d++){ /* 每天 05:00–06:00 台灣時間的維修窗（UTC 毫秒） */
    var wStart=dayStartUtc+d*86400*1000+5*3600*1000,wEnd=wStart+3600*1000;
    var o=Math.min(now,wEnd)-Math.max(startMs,wStart);
    if(o>0)overlap+=o/1000;
    if(wEnd>startMs&&wEnd<=now)lastEnd=Math.max(lastEnd,wEnd);
  }
  if(lastEnd)return Math.max(0,(now-lastEnd)/1000); /* 跨過維修循環開始：新世界從 06:00 起算 */
  return Math.max(0,seconds-overlap);
}
setInterval(maintTick,1000);maintTick(); /* 每秒檢查就夠，少一半背景喚醒 */
var career={matches:0,wins:FACTIONS.map(function(){return 0;}),captures:FACTIONS.map(function(){return 0;}),kills:FACTIONS.map(function(){return 0;})}; /* 六支血盟累計戰績（跨輪保留） */
var myCareer={matches:0,wins:0,captures:0,kills:0}; /* 玩家個人累計戰績（跨輪保留） */
/* ===== 全部一級開始、最高100級封頂：不再有1轉、也不再循環 =====
   玩家與電腦每輪都從 Lv.1 重新升級、最高 Lv.100（只有金幣跨輪保留，技能/裝備/盟屋每輪歸0）。
   真人經驗與金幣 2 倍。舊存檔的轉數/循環一律歸零（sanitizeProg）。
   怪物/BOSS/城門/內城門/反王肯恩/警衛固定強度不變（WORLD_POWER）。 */
var MAX_LEVEL=100,MAX_REBIRTH=0,BOT_MAX_LEVEL=100; /* 玩家最高100級、50級開始難練；電腦最高100級、50級開始難練；全部1級開始、不再有1轉與循環 */
function startEnhanceFor(slot){return slot==="weapon"?7:slot==="armor"?6:0;} /* 武器從+7開始、防具從+6開始 */
function applyStartEnhance(item){if(!item)return item;var st=startEnhanceFor(item.slot);if((item.enhance||0)<st){var d=st-(item.enhance||0);item.enhance=st;item.atk=(item.atk||0)+(item.slot==="weapon"?.012:item.slot==="accessory"?.008:item.slot==="offhand"?.006:.004)*d;item.def=(item.def||0)+(item.slot==="armor"?.008:item.slot==="offhand"?.006:item.slot==="accessory"?.005:.003)*d;item.hp=Math.round((item.hp||0)+(item.slot==="armor"?18:item.slot==="accessory"?12:item.slot==="offhand"?10:6)*d);item.score=(item.score||0)+3*d;}return item;} /* 起步強化同時給足對應屬性，不是只有標籤 */
function xpNext(lv){var base=22+(lv-1)*1.8+Math.pow(lv-1,1.35)*.13,d=Math.max(0,lv-49);
  return Math.round(base*(d?Math.pow(1.02,d)*(1+d*.04):1));} /* 玩家最高100級：50級開始明顯難練，之後每級經驗加速變陡 */
function xpNextBot(lv){var base=28+lv*2.0+Math.pow(lv,1.35)*.12,d=Math.max(0,lv-49);
  return Math.round(base*(d?Math.pow(1.02,d)*(1+d*.04):1));} /* 電腦100級：50級開始明顯難練，之後每級經驗加速變陡 */
var SAVE_KEY="lineage-siege-progress-v1";
/* 商店可學的新技能：學了進魔法欄（已學技能列）自動施放，每輪歸0要重學 */
var LEARNABLE_SKILLS=[
 {id:"flameNova",icon:"🔥",name:"火牢術",price:800,cd:12,mp:26,desc:"自動對最近敵人周圍引爆火焰範圍傷害"},
 {id:"frostNova",icon:"❄️",name:"冰矛",price:800,cd:13,mp:24,desc:"自動冰凍身邊敵人：範圍傷害＋緩速"},
 {id:"thunder",icon:"⚡",name:"極道落雷術",price:1500,cd:15,mp:34,desc:"自動閃電鏈跳躍攻擊附近多名敵人"},
 {id:"holyHeal",icon:"💚",name:"高級治癒術",price:700,cd:16,mp:30,desc:"低血自動治癒自己與附近隊友＋再生"},
 {id:"warCry",icon:"📣",name:"戰吼",price:600,cd:22,mp:18,desc:"戰鬥自動怒吼：附近隊友攻擊/防禦提升"},
 {id:"goldLuck",icon:"🪙",name:"金幣祝福",price:1000,cd:0,mp:0,passive:true,desc:"被動：打怪掉金幣 +50%"}
];
/* ===== 天W魔法補完：魔法師一～十階全有、妖精/黑暗妖精地水火風（暗）屬性魔法全有、
   王族（君主）與騎士技能補齊。商店依職業販售（只能學自己職業＋通用被動），學了進魔法欄自動施放 ===== */
var SPELL_META={flameNova:{cls:"mage",tier:6,element:"火"},frostNova:{cls:"mage",tier:8,element:"水"},
  thunder:{cls:"mage",tier:7,element:"風"},holyHeal:{cls:"mage",tier:7,element:"光"},
  warCry:{cls:"prince",tier:3,element:"王族"},goldLuck:{cls:null,tier:0,element:"通用"}};
LEARNABLE_SKILLS.forEach(function(sk){var m=SPELL_META[sk.id];if(m){sk.cls=m.cls;sk.tier=m.tier;sk.element=m.element;}});
var SPELL_KIND_TXT={dmg:"單體魔法傷害",aoe:"範圍魔法傷害",slowAoe:"範圍傷害＋緩速",chain:"閃電鏈跳躍多名敵人",
  heal:"治癒自己與附近隊友",buffAtk:"攻擊提升",buffDef:"防禦提升",buffSpeed:"移動加速",buffRegen:"持續回血",
  allyBuff:"全隊攻擊/防禦提升",shieldHeal:"治癒＋防禦提升",stun:"傷害＋暈眩",poison:"傷害＋中毒持續掉血",
  drain:"吸取生命（傷害並回血）",stealth:"暗影隱身加速"};
var SPELL_BOOK={
mage:[ /* 一～十階，每階兩招（六階火牢/七階落雷與高級治癒/八階冰矛為既有技能） */
 [1,"光","✨","光箭","dmg"],[1,"光","🛡️","保護罩","buffDef"],
 [2,"水","🧊","冰箭","dmg"],[2,"光","💧","解毒術","heal"],
 [3,"火","🔥","火球術","aoe"],[3,"風","💨","加速術","buffSpeed"],
 [4,"風","⚡","閃電術","chain"],[4,"光","💚","體力回復術","heal"],
 [5,"水","❄️","冰雪暴","slowAoe"],[5,"火","💪","力量提升","buffAtk"],
 [6,"光","🔰","魔法屏障","shieldHeal"],
 [8,"暗","👤","隱身術","stealth"],
 [9,"火","☄️","流星雨","aoe"],[9,"光","🌟","完全回復","heal"],
 [10,"火","🌋","隕石術","aoe"],[10,"光","👑","生命之泉","allyBuff"],
 [7,"風","🌩️","雷霆萬鈞","chain"],[7,"光","💖","聖光治癒","heal"]], /* 七階另有既有極道落雷術/高級治癒術 */
prince:[ /* 王族技能 */
 [1,"王族","✨","王族光箭","dmg"],[1,"王族","💚","王族治癒","heal"],[2,"王族","🛡️","王族保護罩","buffDef"],
 [3,"王族","⚜️","君主祝福","buffAtk"],[4,"王族","🌟","王者威壓","slowAoe"],
 [5,"王族","📣","血盟號令","allyBuff"],[6,"王族","🦁","紅獅咆哮","aoe"],[7,"王族","👑","王冠守護","shieldHeal"]],
knight:[ /* 騎士技能 */
 [1,"騎士","✨","騎士光箭","dmg"],[1,"騎士","💚","騎士治癒","heal"],[2,"騎士","🛡️","騎士保護罩","buffDef"],
 [3,"騎士","🔰","盾牆","buffDef"],[4,"騎士","💥","衝鋒","stun"],[5,"騎士","⚔️","決鬥宣言","buffAtk"],
 [6,"騎士","🌪️","旋風斬","aoe"],[7,"騎士","🗡️","不屈意志","shieldHeal"],[8,"騎士","⚖️","審判之劍","aoe"]],
elf:[ /* 妖精屬性魔法：地水火風全有 */
 [1,"火","🔥","火焰箭","dmg"],[1,"水","💧","水之箭","dmg"],[1,"風","🍃","風刃","dmg"],[1,"地","🌍","大地之箭","dmg"],
 [2,"水","💚","精靈治癒","heal"],[2,"風","💨","風之疾走","buffSpeed"],
 [3,"火","🔥","火焰之舞","buffAtk"],[3,"水","🛡️","水之守護","buffDef"],[3,"地","🪨","大地守護","shieldHeal"],
 [4,"風","🌠","暴風箭雨","aoe"],[4,"地","🌋","地震術","slowAoe"],
 [5,"火","☄️","火精靈之怒","aoe"],[5,"水","❄️","冰雪精靈","slowAoe"],
 [6,"光","🌙","月光箭","dmg"],[7,"光","⭐","星光祝福","allyBuff"]],
rogue:[ /* 黑暗妖精屬性魔法：暗影＋地水火風 */
 [1,"暗","🌑","暗影箭","dmg"],[1,"火","🔥","暗黑之火","dmg"],[1,"水","🧊","冰霜毒刃","poison"],
 [2,"風","⚡","雷電暗襲","chain"],[2,"地","☠️","大地腐蝕","slowAoe"],
 [3,"暗","👤","影遁","stealth"],[3,"暗","🗡️","影分身","buffAtk"],
 [4,"暗","🩸","血之契約","drain"],[4,"暗","💜","暗黑治癒","heal"],
 [5,"暗","💀","死亡之觸","dmg"],[5,"火","🌋","暗影爆發","aoe"],
 [6,"暗","🌘","夜幕降臨","slowAoe"],[7,"暗","👻","靈魂吸取","drain"],[8,"暗","🌌","暗黑君主","allyBuff"]]};
Object.keys(SPELL_BOOK).forEach(function(cls){
  SPELL_BOOK[cls].forEach(function(e,i){
    var tier=e[0],kind=e[4];
    var cd=kind==="allyBuff"||kind.indexOf("buff")===0?20:kind==="heal"||kind==="shieldHeal"?12+tier:
      kind==="aoe"||kind==="slowAoe"?10+tier:kind==="chain"?11+tier:kind==="stealth"?16:6.5+tier*.7;
    LEARNABLE_SKILLS.push({id:cls+"Sp"+i,cls:cls,tier:tier,element:e[1],icon:e[2],name:e[3],kind:kind,
      price:Math.round(120*Math.pow(tier,1.55)/10)*10,cd:Math.round(cd*10)/10,mp:10+tier*4,
      power:kind==="heal"||kind==="shieldHeal"?90+tier*48:kind==="aoe"||kind==="slowAoe"?.72+tier*.24:
        kind==="drain"?.8+tier*.2:kind==="allyBuff"||kind.indexOf("buff")===0?7+tier:.88+tier*.3,
      desc:CLASSES[cls].name+" "+tier+"階"+e[1]+"屬性魔法："+SPELL_KIND_TXT[kind]+"，學了進魔法欄自動施放"});
  });
});
function skillById(id){for(var i=0;i<LEARNABLE_SKILLS.length;i++)if(LEARNABLE_SKILLS[i].id===id)return LEARNABLE_SKILLS[i];return null;}
function hasSkill(u,id){return !!(u&&u.skills&&u.skills.indexOf(id)>=0);}
/* 盟屋擁有狀態（主村亞丁城鎮盟屋，每輪歸0） */
var clanHouses=[];for(var _ci=0;_ci<FACTIONS.length;_ci++)clanHouses.push({village:false,main:false});
function clanHouseCount(f){var h=clanHouses[f];return h&&(h.main||h.village)?1:0;} /* 只有主村能買盟屋（一組一間）；舊存檔村莊盟屋自動視同主村盟屋 */
function plotOwned(plot){var h=clanHouses[plot.faction];return !!(h&&h[plot.kind]);}
function canMainRespawn(f){return clanHouseCount(f)>0;} /* 買盟屋後才能在亞丁復活：血盟已購買盟屋（村莊或亞丁城鎮任一間），攻城死亡在亞丁城鎮復活；還沒買盟屋仍回自己血盟村莊，購買後立即生效 */
function clanHousePlot(f){if(clanHouseCount(f)<=0)return null;
  for(var i=0;i<CLAN_PLOTS.length;i++)if(CLAN_PLOTS[i].faction===f)return CLAN_PLOTS[i];return null;}
function hasClanHouse(u){return !!(u&&clanHousePlot(u.faction));} /* 有盟屋：買了盟屋按回捲直接回主村前 */
function isHumanUnit(u){return !!(u&&(u.isPlayer||u.human));} /* 真人玩家（本機或連線遠端）：經驗與金幣 2 倍；電腦不算 */
function respawnPlace(u){ /* 重生點優先序：雙城對戰回自己那邊城堡前＞拿到王冠的血盟在亞丁城裡重生＞買盟屋攻城在亞丁城鎮＞自己血盟村莊 */
  if(dualActive()&&u&&DUAL.hp[dualSideOf(u.faction)]>0)return "dual"; /* 自己城還在：回城前再戰；城陷落改回村莊 */
  if(phase===2&&!postSiege&&u&&crownHolder===u.faction)return "castle";
  if(phase===2&&u&&canMainRespawn(u.faction))return "main";
  return "village";
}
function castleRespawnPos(u){ /* 王冠血盟在亞丁城王座大廳重生（王座南方列隊，內城門以北） */
  var ang=((u&&u.slot)||0)/teamSize(u?u.faction:0)*Math.PI*2;
  return{x:THRONE.x+Math.cos(ang)*185,y:THRONE.y+190+Math.sin(ang)*42};
}
var playerSave={level:1,xp:0,rebirth:0}; /* 玩家自己的等級/經驗/轉數（跨輪＋本機儲存） */
var playerSaveMatch=0; /* playerSave 所屬循環序號：下一輪循環等級/裝備/技能消失重打，上一輪記錄不帶入下一輪（只保留金幣） */
/* ===== 永久權益：商城 VVIP＋贊助 VIP1→VIP10＋現金神武永久 =====
   一般裝備下一輪循環消失重打；用儲值現金在商城買神武的玩家得永久👑VVIP稱號（以前買過也補發）；
   贊助創作者依累計符元從👑VIP1升級到👑VIP10（VIP等級難度增加十倍：門檻 10/20/40/70/110/160/220/290/370/500 符元，累計500滿級；已取得的永久VIP等級不降）。
   VVIP 與 VIP 等級可同時顯示，名牌／公頻／左上狀態所有人都看得到，並同步給連線真人。 */
var PERM_KEY="lineage-siege-permanent-v1";
function permLoad(){try{var d=JSON.parse(localStorage.getItem(PERM_KEY)||"{}");
  return (d&&typeof d==="object")?d:{};}catch(e){return{};}}
function permSave(patch){var d=permLoad();for(var k in patch)d[k]=patch[k];
  d.updatedAt=Date.now();try{localStorage.setItem(PERM_KEY,JSON.stringify(d));}catch(e){}return d;}
var VIP_THRESHOLDS=[0,10,20,40,70,110,160,220,290,370,500]; /* VIP1..VIP10 累計贊助符元門檻（難度增加十倍：舊門檻1/2/4/7/11/16/22/29/37/50） */
function vipLevelForTokens(tokens){tokens=Math.max(0,Math.floor(Number(tokens)||0));var lv=0;
  for(var i=1;i<=10;i++)if(tokens>=VIP_THRESHOLDS[i])lv=i;return lv;}
function vipNextNeed(tokens,curLv){var lv=Math.max(vipLevelForTokens(tokens),Math.min(10,Math.floor(Number(curLv)||0)));
  return lv>=10?0:Math.max(0,VIP_THRESHOLDS[lv+1]-Math.max(0,Math.floor(Number(tokens)||0)));} /* 已取得永久等級不降，下一級依新門檻計算 */
function mySponsorTokens(){var d=permLoad();
  return Math.max(Math.floor(Number(d.sponsorTokens)||0),
    (typeof coMySponsorTokens!=="undefined"?(coMySponsorTokens||0):0));}
function myVipLevel(){var d=permLoad();
  return Math.max(vipLevelForTokens(mySponsorTokens()),
    Math.min(10,Math.floor(Number(d.vipLv)||0)),d.vip?1:0);}
function isVip(){return myVipLevel()>0;}
function isVvip(){var d=permLoad();return !!d.vvip||Array.isArray(d.godWeapon);} /* 以前買過商城神武也補 VVIP */
function titleTagFrom(vvip,lv){lv=Math.max(0,Math.min(10,Math.floor(Number(lv)||0)));
  return (vvip?"👑VVIP・":"")+(lv>0?"👑VIP"+lv+"・":"");}
function vipTag(u){ /* 稱號：商城 VVIP＋贊助 VIP1~VIP10，本機與連線同步過來的都顯示 */
  if(u&&u.isPlayer)return titleTagFrom(isVvip()||u.vvip,Math.max(myVipLevel(),u.vipLv||0));
  if(u)return titleTagFrom(u.vvip,u.vipLv||(u.vip?1:0));
  return "";}
function applyMyTitles(u){if(!u)return u;u.vipLv=myVipLevel();u.vvip=isVvip();u.vip=u.vipLv>0;return u;}
function titleCode(u){if(!u)return 0; /* 連線封包：VVIP=100、VIP等級=1~10，可疊加 */
  var lv=u.isPlayer?Math.max(myVipLevel(),u.vipLv||0)
    :Math.max(0,Math.min(10,Math.floor(Number(u.vipLv)||(u.vip?1:0))));
  var vv=u.isPlayer?(isVvip()||u.vvip):u.vvip;
  return (vv?100:0)+lv;}
function applyTitleCode(u,code){if(!u||code==null)return;
  code=Math.max(0,Math.floor(Number(code)||0));
  u.vvip=code>=100;u.vipLv=Math.min(10,code%100);u.vip=u.vipLv>0;}
/* ===== 🎁 VIP／VVIP 專屬獎勵（永久、固定數值、VIP 與 VVIP 可疊加）=====
   VIP 每級：經驗+2%、金幣+3%、攻擊與生命+1%、每輪開場藥水+5瓶、陣亡掉金幣-5%（VIP10 掉金幣減半）；
   VIP5 商店城堡稅半價、VIP10 商店免城堡稅；每升一級再領一次升級金幣禮包（只領一次、舊 VIP 補發）。
   VVIP（商城買神武）：經驗+10%、金幣+15%、攻擊與生命+5%、每輪開場藥水+50瓶、
   商店免城堡稅、陣亡不掉金幣也不掉裝備，並領一次 VVIP 金幣禮包（舊 VVIP 補發）。 */
var VIP_GIFT_GOLD=[0,500,800,1200,1800,2600,3600,4800,6200,8000,12000]; /* VIP1..VIP10 升級禮包金幣（每級只領一次） */
var VVIP_GIFT_GOLD=8000; /* VVIP 一次性禮包金幣 */
function unitVipLv(u){if(!u)return 0;
  if(u.isPlayer)return Math.max(myVipLevel(),Math.min(10,Math.floor(Number(u.vipLv)||0)));
  return Math.max(0,Math.min(10,Math.floor(Number(u.vipLv)||(u.vip?1:0))));}
function unitVvip(u){if(!u)return false;return u.isPlayer?(isVvip()||!!u.vvip):!!u.vvip;}
function vipRewards(u){var lv=unitVipLv(u),vv=unitVvip(u);
  return{lv:lv,vvip:vv,xpPct:lv*2+(vv?10:0),goldPct:lv*3+(vv?15:0),
    statPct:lv+(vv?5:0),potions:lv*5+(vv?50:0),deathGoldCutPct:lv*5};}
function myVipRewards(){return vipRewards({isPlayer:true});}
function potionStartCount(){return POTION_START+myVipRewards().potions;} /* 每輪開場藥水：100瓶＋VIP/VVIP專屬加瓶 */
function vipRewardText(u){var r=vipRewards(u||{isPlayer:true});
  if(!r.lv&&!r.vvip)return "";
  return "🎁 "+(r.vvip?"👑VVIP":"")+(r.lv?(r.vvip?"＋":"")+"👑VIP"+r.lv:"")+"專屬獎勵：經驗+"+r.xpPct+"%・金幣+"+r.goldPct
    +"%・攻擊/生命+"+r.statPct+"%・每輪藥水+"+r.potions+"瓶（開場"+(POTION_START+r.potions)+"瓶）"
    +(r.lv?"・陣亡掉金幣-"+r.deathGoldCutPct+"%":"")
    +(r.vvip||r.lv>=10?"・商店免城堡稅":r.lv>=5?"・商店城堡稅半價":"")
    +(r.vvip?"・陣亡不掉金幣裝備":"");}
function vipRewardTableText(){ /* 贊助／商城視窗共用的獎勵一覽 */
  return "🎁 VIP專屬獎勵（每級疊加、永久）：經驗+2%／級（VIP10 +20%）、金幣+3%／級（VIP10 +30%）、攻擊與生命+1%／級（VIP10 +10%）、"
    +"每輪開場藥水+5瓶／級（VIP10 開場150瓶）、陣亡掉金幣-5%／級（VIP10 減半）；VIP5 商店城堡稅半價、VIP10 商店免城堡稅；"
    +"每升一級領升級金幣禮包（VIP1 🪙500 起、VIP10 🪙12,000，每級只領一次、舊VIP補發）。"
    +"👑 VVIP專屬獎勵（商城買神武、與VIP疊加）：經驗+10%、金幣+15%、攻擊與生命+5%、每輪開場藥水+50瓶、商店免城堡稅、"
    +"陣亡不掉金幣也不掉裝備，再領一次性 VVIP 禮包 🪙"+VVIP_GIFT_GOLD+" 金幣（舊VVIP補發）。";}
function addMyGold(n){ /* 禮包金幣入帳：對局中加角色、未加入加存檔，立即存檔同步 */
  n=Math.max(0,Math.floor(Number(n)||0));if(!n)return 0;
  try{
    if(typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player){
      player.gold=(player.gold||0)+n;if(playerSave)playerSave.gold=player.gold;}
    else if(playerSave)playerSave.gold=(playerSave.gold||0)+n;
    if(typeof autoSaveAll==="function")autoSaveAll("VIP獎勵",true);
    if(typeof updateHUD==="function")updateHUD(true);
  }catch(e){}
  return n;}
function claimVipGifts(silent){ /* 升級禮包只領一次：依已領等級補發到目前 VIP 等級＋VVIP 禮包 */
  var d=permLoad(),lv=myVipLevel(),claimed=Math.max(0,Math.min(10,Math.floor(Number(d.vipGiftLv)||0))),sum=0,msgs=[];
  if(lv>claimed){for(var i=claimed+1;i<=lv;i++)sum+=VIP_GIFT_GOLD[i];
    permSave({vipGiftLv:lv});addMyGold(sum);
    msgs.push("🎁 VIP專屬獎勵：領取 VIP"+(claimed+1)+(lv>claimed+1?"～VIP"+lv:"")+" 升級禮包 🪙"+sum+" 金幣（每級只領一次）");}
  if(isVvip()&&!d.vvipGift){permSave({vvipGift:1});addMyGold(VVIP_GIFT_GOLD);
    msgs.push("🎁 VVIP專屬獎勵：領取 VVIP 禮包 🪙"+VVIP_GIFT_GOLD+" 金幣（只領一次）");}
  if(msgs.length&&typeof feed==="function") /* 禮包只領一次，補發也要讓玩家看到 */msgs.forEach(function(m){feed(m+" — 目前共 "+coGoldSafe()+" 金幣");});
  return msgs.length;}
function coGoldSafe(){try{return (typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player)?(player.gold||0):((playerSave&&playerSave.gold)||0);}catch(e){return 0;}}
function refreshMyVipStats(){ /* VIP/VVIP 變動後立即套用能力加成（不用等下一輪） */
  if(typeof player!=="undefined"&&player){applyMyTitles(player);
    if(typeof recalcStats==="function"){var ratio=player.maxHp>0?player.hp/player.maxHp:1;
      recalcStats(player);player.hp=Math.min(player.maxHp,Math.max(1,Math.round(player.maxHp*ratio)));}}}
function grantVip(silent,knownPrev){ /* 贊助升級：依累計符元升 VIP1→VIP10，永久保留 */
  var tokens=mySponsorTokens(),lv=vipLevelForTokens(tokens),d=permLoad();
  var prev=(knownPrev!=null)?knownPrev
    :Math.max(Math.min(10,Math.floor(Number(d.vipLv)||0)),d.vip?1:0);
  var next=Math.max(prev,lv,Math.min(10,Math.floor(Number(d.vipLv)||0)));
  if(next>0&&(d.vipLv!==next||d.sponsorTokens!==tokens||!d.vip))
    permSave({vip:1,vipLv:next,sponsorTokens:tokens});
  refreshMyVipStats();claimVipGifts(silent); /* 🎁 專屬獎勵立即生效＋升級禮包入帳（舊VIP補發） */
  if(next>prev&&!silent&&typeof feed==="function"){
    feed("👑 謝謝贊助！你升級為永久【VIP"+next+"】稱號"+(next>=10?"（已滿級 VIP10）"
      :"，再贊助 "+vipNextNeed(tokens,next)+" 符元升 VIP"+(next+1))
      +" — 名字前顯示 👑VIP"+next+"・，公頻、名牌與左上狀態所有人都看得到。"+vipRewardText());
    if(typeof announce==="function")announce("👑 VIP"+next+" 專屬獎勵","贊助創作者升級為 VIP"+next+"（VIP1→VIP10），專屬獎勵已生效！",true);}
  if(typeof updateHUD==="function")try{updateHUD(true);}catch(e){}
  return next;}
function grantVvip(silent){ /* 買商城的玩家得永久 VVIP 稱號 */
  var was=isVvip();if(!was)permSave({vvip:1});
  refreshMyVipStats();claimVipGifts(silent); /* 🎁 VVIP專屬獎勵立即生效＋禮包入帳（舊VVIP補發） */
  if(!was&&!silent&&typeof feed==="function"){
    feed("👑 商城購買成功：你獲得永久【VVIP】稱號 — 名字前顯示 👑VVIP・，公頻、名牌與左上狀態所有人都看得到。"+vipRewardText());
    if(typeof announce==="function")announce("👑 VVIP 專屬獎勵","在商城購買的玩家獲得永久 VVIP 稱號與專屬獎勵！",true);}
  if(typeof updateHUD==="function")try{updateHUD(true);}catch(e){}
  return true;}
function persistPermWeapon(u){ /* 現金神武（含強化等級）存永久權益，進入下一輪自動穿回 */
  if(!u||!u.isPlayer||!u.equip||!u.equip.weapon||!u.equip.weapon.perm)return false;
  try{permSave({godWeapon:encodeItem(u.equip.weapon)});}catch(e){return false;}
  return true;}
function restorePermWeapon(u,encoded){ /* 下一輪循環/本局重新循環：一般裝備消失，只有現金神武永久穿回（換職業自動換成該職業神武、保留強化） */
  if(!u||!u.equip)return false;
  var enc=Array.isArray(encoded)?encoded:permLoad().godWeapon;
  if(!Array.isArray(enc))return false;
  var it=null;try{it=decodeItem(enc);}catch(e){}
  if(!it||it.slot!=="weapon")return false;
  it.perm=true;it.cash=true;it.god=true;
  if(it.clsReq!==u.cls&&typeof ITEM_NAMES!=="undefined"&&ITEM_NAMES.weapon[u.cls]){
    it.clsReq=u.cls;it.baseName="神武·"+ITEM_NAMES.weapon[u.cls][5];
    it.name=it.baseName;it.icon=ITEM_ICONS.weapon[u.cls];}
  u.equip.weapon=it;
  if(typeof recalcStats==="function")recalcStats(u);
  return true;}
var botSaves=[];for(var _bi=0;_bi<TOTAL_UNITS;_bi++)botSaves.push({level:1,xp:0,rebirth:0}); /* 三十名電腦角色只有金幣保留、技能每輪歸0，等級每輪歸 1 級、最高 100 級（50級開始難練）不轉生 */
var WORLD_POWER=1; /* 全場強度倍率：依真人進度放大怪物與城防，電腦每輪歸1級 */
function sanitizeProg(p,cap){p=p||{};
  var rb=0; /* 不再有1轉：舊存檔/舊同步帶入的轉數一律歸零 */
  var lv=clamp(Math.floor(Number(p.level)||1),1,cap||MAX_LEVEL); /* 真人100級、電腦100級 */
  var loop=0; /* 不再循環：舊存檔循環次數一律歸零，100級封頂 */
  var skills=[];
  if(Array.isArray(p.skills))p.skills.forEach(function(id){
    if(skillById(id)&&skills.indexOf(id)<0)skills.push(id);});
  var equip=null; /* 裝備（含強化等級）也是進度記錄：一併存本機並同步 */
  if(p.equip&&typeof p.equip==="object"&&!Array.isArray(p.equip)&&typeof EQUIP_SLOTS!=="undefined"){
    try{equip=encodeEquip(p);}catch(e){equip=null;}}
  else if(Array.isArray(p.equip))equip=p.equip.slice(0,4).map(function(a){
    return Array.isArray(a)?a.slice(0,13):null;});
  return{level:lv,xp:Math.max(0,Math.floor(Number(p.xp)||0)),rebirth:rb,loop:loop,
    gold:Math.max(0,Math.floor(Number(p.gold)||0)),skills:skills,equip:equip};} /* 只有金幣跨輪保留，技能/裝備每輪歸0 */
function sanitizeMyCareer(c){c=c||{};function n(v){return Math.max(0,Math.floor(Number(v)||0));}
  return{matches:n(c.matches),wins:n(c.wins),captures:n(c.captures),kills:n(c.kills)};} /* 個人累計戰績（同步用） */
/* ===== 所有進度記錄都和本機同步 =====
   角色（等級/轉生/循環/經驗/金幣/技能/裝備）、電腦30人、盟屋、個人與血盟戰績、循環序號、
   變身卡/魔法娃娃/收藏/武士刀強化、設定，全部寫入同一份本機存檔並參與雲端同步快照；
   同機多分頁以 storage 事件即時互相同步（合併不倒退），對局快照與區塊鏈紀錄另存本機。 */
var LOCAL_SYNC={progress:0,settings:0,match:0,lw:0,chain:0,tab:0};
var localSyncApplying=false,_lastSaveCore="",pendingLocalLW=null,pendingLocalSettings=null;
function equipArrScore(a){if(!Array.isArray(a))return -1;
  return (a[11]?1000000:0)+(Math.floor(Number(a[1])||0)*1000)+(Number(a[2])||0)+(Math.floor(Number(a[9])||0)*60);} /* 永久現金神武同步永遠優先，不被舊裝備蓋掉 */
function mergeEquipArr(a,b){ /* 每部位取較好的裝備（品質/分數/強化），同步不倒退 */
  var out=[],i;for(i=0;i<4;i++){var x=Array.isArray(a)?a[i]:null,y=Array.isArray(b)?b[i]:null;
    out.push((equipArrScore(y)>equipArrScore(x)||
      (equipArrScore(y)===equipArrScore(x)&&JSON.stringify(y)>JSON.stringify(x)))?y:x);}
  return out;}
function applySavedEquip(u,arr){ /* 把本機/雲端同步的裝備穿回角色（同部位取較好者） */
  if(!u||!Array.isArray(arr)||typeof EQUIP_SLOTS==="undefined")return;
  var cur=null;try{cur=encodeEquip(u);}catch(e){}
  u.equip=decodeEquip(mergeEquipArr(cur,arr));}
function sanitizeLW(d){ /* 天堂W系統記錄（變身卡/娃娃/收藏/強化/卷軸）同步用清理 */
  if(!d||typeof d!=="object")return null;
  function bag(o){var out={};if(o&&typeof o==="object")Object.keys(o).slice(0,60).forEach(function(k){
    if(/^[0-5]-[0-3]$/.test(k))out[k]=Math.max(0,Math.min(9999,Math.floor(Number(o[k])||0)));});
    return out;}
  function worn(v,b){return (typeof v==="string"&&/^[0-5]-[0-3]$/.test(v)&&b[v]>0)?v:null;}
  var cards=bag(d.cards),dolls=bag(d.dolls);
  var enhIn=(d.enh&&typeof d.enh==="object")?d.enh:{};
  function enhPlus(k,start,fallback){var v=Math.floor(Number(enhIn[k])||0);
    if(!v&&fallback)v=Math.floor(Number(fallback)||0);
    return Math.max(start,Math.min(100,v||start));}
  var enh={weapon:enhPlus("weapon",7,d.plus),armor:enhPlus("armor",6,0),
    offhand:enhPlus("offhand",0,0),accessory:enhPlus("accessory",0,0)}; /* 強化分武器/裝備/副手/飾品 */
  return{cards:cards,dolls:dolls,wornCard:worn(d.wornCard,cards),wornDoll:worn(d.wornDoll,dolls),
    plus:enh.weapon,enh:enh,
    scrolls:Math.max(0,Math.min(9999,Math.floor(Number(d.scrolls)||0))),
    bless:Math.max(0,Math.min(9999,Math.floor(Number(d.bless)||0))),
    gifted:true,match:Math.max(0,Math.floor(Number(d.match)||0)),
    updatedAt:Math.max(0,Number(d.updatedAt)||0)};}
function sanitizeSettingsSync(d){ /* 設定記錄（全部設定）同步用清理：卡片改任何設定都同步到瀏覽器 */
  if(!d||typeof d!=="object")return null;
  return{autoAllow:true,musicOn:d.musicOn!==false,sfxOn:d.sfxOn!==false,
    sfxVol:Math.max(0,Math.min(1,isNaN(Number(d.sfxVol))?.20:Number(d.sfxVol))),
    speed:[1,2,3,4,5].indexOf(d.speed)>=0?d.speed:1,
    faction:(d.faction>=0&&d.faction<FACTIONS.length)?Math.floor(d.faction):-1,
    questOpen:d.questOpen!==false,barsOpen:d.barsOpen!==false,
    autoMode:d.autoMode!==false, /* 自動練功開/手動 */
    hwAccel:(d.hwAccel==="full"||d.hwAccel==="eco"||d.hwAccel==="auto"||d.hwAccel==="off")?d.hwAccel:"off", /* 硬體加速 關/自動/全開/省電，預設關不跳動 */
    lagGov:d.lagGov!==false, /* 自動防LAG開/關 */
    simpleMode:d.simpleMode===true, /* 簡約版開/關（完整版） */
    resMode:RES_MODES.indexOf(d.resMode)>=0?d.resMode:"original", /* 解析度 原本/清晰/流暢/省電 */
    screenMode:SCREEN_MODES.indexOf(d.screenMode)>=0?d.screenMode:"original", /* 畫面 原本/明亮/電影 */
    updatedAt:Math.max(0,Number(d.updatedAt)||0)};}
var pendingGoldAt=0,pendingBotGoldAt=0,pendingSaveUpdatedAt=0; /* 主存檔裡的金幣變動時間：讀回來參與合併，金幣不被舊雲端進度回溯 */
function loadProgress(){try{
  var raw=localStorage.getItem(SAVE_KEY);if(!raw)return;
  var d=JSON.parse(raw);playerSave=sanitizeProg(d.player,MAX_LEVEL);
  if(Array.isArray(d.bots))for(var i=0;i<TOTAL_UNITS;i++)botSaves[i]=sanitizeProg(d.bots[i],BOT_MAX_LEVEL);
  if(Array.isArray(d.houses))for(var hi=0;hi<FACTIONS.length;hi++){
    var hh=d.houses[hi]||{};clanHouses[hi]={village:false,main:!!(hh.main||hh.village)};} /* 舊村莊盟屋轉主村盟屋，不遺失 */
  if(d.career&&Array.isArray(d.career.wins))career=sanitizeCareer(d.career); /* 六支血盟戰績（舊存檔自動補齊） */
  myCareer=sanitizeMyCareer(d.myCareer); /* 戰績也跨次保留並參與進度同步 */
  if(d.name){var _pn=document.getElementById("playerName");if(_pn)_pn.value=String(d.name).slice(0,8);}
  if(d.cls&&CLASSES[d.cls])selectedClass=d.cls;
  playerSaveMatch=Math.floor(Number(d.match)||0); /* 記錄所屬循環序號：進入下一輪後加入不帶舊裝備技能 */
  if(Math.floor(Number(d.match)||0)>matchNo)matchNo=Math.floor(Number(d.match)); /* 循環序號也存本機 */
  pendingLocalLW=sanitizeLW(d.lw);pendingLocalSettings=sanitizeSettingsSync(d.settings);
  if(pendingLocalLW)LOCAL_SYNC.lw=pendingLocalLW.updatedAt||0;
  syncLocalUpdatedAt=Math.max(0,Number(d.updatedAt)||0);
  pendingSaveUpdatedAt=syncLocalUpdatedAt;
  pendingGoldAt=Math.max(0,Number(d.goldAt)||0); /* 以前沒讀回：換瀏覽器/網頁版金幣時間歸0，舊雲端金幣就蓋回來（回溯） */
  pendingBotGoldAt=Math.max(0,Number(d.botGoldAt)||0);
  LOCAL_SYNC.progress=syncLocalUpdatedAt;
}catch(e){}}
var saveTimer=0;
function collectSaves(){ /* 把目前單位狀態收進 playerSave/botSaves（存檔與雲端同步共用） */
  if(units&&units.length)units.forEach(function(u){
    if(joined&&u===player){playerSave=sanitizeProg(u,MAX_LEVEL);playerSaveMatch=matchNo;persistPermWeapon(u);}
    else if(u!==player&&netRole!=="client"&&u.id>=0&&u.id<TOTAL_UNITS)botSaves[u.id]=sanitizeProg(u,isHumanUnit(u)?MAX_LEVEL:BOT_MAX_LEVEL);
  });
}
function localRecordCore(){ /* 本機完整進度記錄：所有記錄都在同一份（不含寫入時間） */
  return{player:playerSave,bots:botSaves,houses:clanHouses,career:career,myCareer:myCareer,
    match:matchNo,name:getPlayerName(),cls:selectedClass,
    goldAt:(typeof syncGoldAt!=="undefined"?syncGoldAt:0),
    botGoldAt:(typeof syncBotGoldAt!=="undefined"?syncBotGoldAt:0),
    lw:(window.LW_SYNC?window.LW_SYNC.get():pendingLocalLW),
    settings:(typeof GAME_SETTINGS!=="undefined"?Object.assign({},GAME_SETTINGS):pendingLocalSettings)};}
function saveProgress(now){ /* 節流先行：沒到寫入時間直接返回，不做三十人快照（降低LAG）；升級/金幣頻繁呼叫也不卡 */
  var t=Date.now();if(!now&&t-saveTimer<4000)return;
  if(now&&t-saveTimer<700&&!document.hidden)return; /* 連點視窗/按鈕不重複做快照寫入，點按不卡；離開/切背景照常存 */
  saveTimer=t;
  collectSaves();
  if(typeof syncNoteGoldChange==="function")syncNoteGoldChange(t);
  var coreObj=localRecordCore(),core=JSON.stringify(coreObj);
  if(core===_lastSaveCore)return; /* 沒變就不重寫本機：多分頁不互相洗版、時間戳不假更新 */
  var _writeSave=function(){
    if(core===_lastSaveCore)return;
    _lastSaveCore=core;syncLocalUpdatedAt=t;LOCAL_SYNC.progress=t;
    if(!localSyncApplying){ /* 套用其他分頁的本機記錄時不回寫，避免來回觸發 */
      try{coreObj.updatedAt=t;localStorage.setItem(SAVE_KEY,JSON.stringify(coreObj));}catch(e){}
      if(typeof syncSchedulePush==="function")syncSchedulePush(!!now); /* 進度直接同步：排程自動上傳雲端 */
    }};
  if(joined&&!document.hidden&&!window.__leaving&&typeof window.__bgBusy==="function"&&window.__bgBusy()){
    window.__idleRun(_writeSave,6000,0,"save-write",true);return;} /* 修進場卡住：正卡時本機寫入合併排空閒佇列，不在戰鬥步進裡同步寫localStorage；離開/切背景照常立即存 */
  _writeSave();
}
loadProgress();
/* ================= 自動允許＋自動存檔 =================
   自動允許：遊戲內權限/設定一律自動允許、不用每次確認——音樂與音效首次觸碰即解鎖、
   防熄屏（Wake Lock）與持久儲存自動申請、設定點了立即生效、記錄自動同步在網站上
   不用同步碼、不用確認。瀏覽器本身的系統權限彈窗仍由瀏覽器決定，遊戲不另外攔截詢問。
   自動存檔：進度（等級/轉生/金幣/技能/盟屋/戰績）、循環序號（目前這一輪快照）、設定
   （音樂/音效/音量/速度/名稱/職業/血盟/面板開關）每 8 秒自動存本機、雲端約每 90 秒同步（變動排程上傳、失敗退避）；
   切到背景、離開對局、關閉/離開頁面（pagehide/beforeunload）立即存並盡快上傳雲端。 */
var SETTINGS_KEY="lineage-siege-settings-v1";
var GAME_SETTINGS={autoAllow:true,musicOn:true,sfxOn:true,sfxVol:.20,speed:1,faction:-1,questOpen:true,barsOpen:true,autoMode:true,hwAccel:"off",lagGov:true,simpleMode:false,resMode:"original",screenMode:"original",updatedAt:0};
try{var _gs=JSON.parse(localStorage.getItem(SETTINGS_KEY)||"{}");
  if(_gs&&typeof _gs==="object")for(var _gk in GAME_SETTINGS)if(_gk in _gs)GAME_SETTINGS[_gk]=_gs[_gk];
  /* 舊版分開存的開關第一次納入同步：以本機現況為準播種，不覆蓋玩家已選的設定 */
  if(!_gs||!("autoMode" in _gs))GAME_SETTINGS.autoMode=localStorage.getItem("lineage-siege-auto-mode")!=="0";
  if(!_gs||!("hwAccel" in _gs)){var _hw0=localStorage.getItem("lwHwAccelV1");
    if(_hw0==="full"||_hw0==="eco"||_hw0==="auto"||_hw0==="off")GAME_SETTINGS.hwAccel=_hw0;}
  if(!_gs||!("lagGov" in _gs))GAME_SETTINGS.lagGov=localStorage.getItem("lwLagGovV1")!=="off";
  if(!_gs||!("simpleMode" in _gs))GAME_SETTINGS.simpleMode=!!window.__SIMPLE_MODE;
  if(!_gs||!("resMode" in _gs))GAME_SETTINGS.resMode=resMode;
  if(!_gs||!("screenMode" in _gs))GAME_SETTINGS.screenMode=screenMode;
}catch(e){}
if(pendingLocalSettings&&(pendingLocalSettings.updatedAt||0)>(GAME_SETTINGS.updatedAt||0))
  Object.assign(GAME_SETTINGS,pendingLocalSettings); /* 本機主存檔的設定較新就用它 */
if(RES_MODES.indexOf(GAME_SETTINGS.resMode)>=0)resMode=GAME_SETTINGS.resMode;else GAME_SETTINGS.resMode=resMode;
if(SCREEN_MODES.indexOf(GAME_SETTINGS.screenMode)>=0)screenMode=GAME_SETTINGS.screenMode;else GAME_SETTINGS.screenMode=screenMode;
applyScreenMode();
LOCAL_SYNC.settings=GAME_SETTINGS.updatedAt||0;
/* 網頁版也要有音樂：以前音樂開關會被雲端共用記錄同步關掉，現在音樂以本機為準（見 syncMerge），
   並一次性把被同步關掉的音樂恢復開啟；之後自己按靜音仍會記住、不再被雲端改掉。 */
try{if(!localStorage.getItem("lineage-siege-music-fix-v2")){
  GAME_SETTINGS.musicOn=true;
  localStorage.setItem("lineage-siege-music-fix-v1","1");localStorage.setItem("lineage-siege-music-fix-v2","1");
  localStorage.setItem(SETTINGS_KEY,JSON.stringify(GAME_SETTINGS));}}catch(e){}
if(window.__NORMAL_RES_MIGRATE){ /* 解析度回歸正常＋軟體/硬體加速全開：最新時間戳同步到瀏覽器那邊一起跟上，舊雲端設定不蓋回來 */
  GAME_SETTINGS.hwAccel="full";GAME_SETTINGS.lagGov=true;
  GAME_SETTINGS.updatedAt=Date.now();LOCAL_SYNC.settings=GAME_SETTINGS.updatedAt;
  if(typeof HWACCEL!=="undefined"){HWACCEL.mode="full";if(typeof hwApplyCompositing==="function")hwApplyCompositing();}
  if(typeof LAGGOV!=="undefined")LAGGOV.enabled=true;
  try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(GAME_SETTINGS));
    localStorage.setItem("lwHwAccelV1","full");localStorage.setItem("lwLagGovV1","on");}catch(e){}
  setTimeout(function(){if(typeof syncSchedulePush==="function")syncSchedulePush(true);},3000);}
if(window.__ORIG_RES_SCREEN_MIGRATE){ /* 解析度＋畫面改回原本：最新時間戳同步到瀏覽器那邊一起跟上，舊雲端設定不蓋回來；之後玩家在設定更改照常同步 */
  resMode="original";screenMode="original";applyScreenMode();
  GAME_SETTINGS.resMode="original";GAME_SETTINGS.screenMode="original";
  GAME_SETTINGS.updatedAt=Date.now();LOCAL_SYNC.settings=GAME_SETTINGS.updatedAt;
  try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(GAME_SETTINGS));
    localStorage.setItem("lwResModeV1","original");localStorage.setItem("lwScreenModeV1","original");}catch(e){}
  setTimeout(function(){if(typeof syncSchedulePush==="function")syncSchedulePush(true);},3000);}
if(window.__WIN_BACK_MIGRATE){ /* 以前那些視窗用回來：完整版＋任務/血條視窗全開，最新時間戳同步到瀏覽器那邊一起跟上 */
  GAME_SETTINGS.simpleMode=false;GAME_SETTINGS.questOpen=true;GAME_SETTINGS.barsOpen=true;
  GAME_SETTINGS.updatedAt=Date.now();LOCAL_SYNC.settings=GAME_SETTINGS.updatedAt;
  try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(GAME_SETTINGS));
    localStorage.setItem("lwSimpleModeV2","0");}catch(e){}
  setTimeout(function(){if(typeof syncSchedulePush==="function")syncSchedulePush(true);},3000);}
if(window.__NO_HW_WIN_MIGRATE){ /* 硬體別加速＋解析度固定不跳＋視窗介面用回來（2026-12-28）：
     硬體加速關、完整版視窗全開（任務/地圖/血條/商店/魔法欄），最新時間戳同步、舊雲端設定不蓋回來；
     之後玩家在設定手動改照常生效 */
  GAME_SETTINGS.hwAccel="off";GAME_SETTINGS.simpleMode=false;
  GAME_SETTINGS.questOpen=true;GAME_SETTINGS.barsOpen=true;
  GAME_SETTINGS.updatedAt=Date.now();LOCAL_SYNC.settings=GAME_SETTINGS.updatedAt;
  if(typeof HWACCEL!=="undefined"){HWACCEL.mode="off";HWACCEL.desync=false;
    if(typeof hwApplyCompositing==="function")hwApplyCompositing();}
  try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(GAME_SETTINGS));
    localStorage.setItem("lwHwAccelV1","off");localStorage.setItem("lwSimpleModeV2","0");}catch(e){}
  try{["questTrack","playerBars"].forEach(function(id){var el=document.getElementById(id);
      if(el)el.classList.remove("hudHidden");});
    ["questShow","playerBarsShow"].forEach(function(id){var el=document.getElementById(id);
      if(el)el.hidden=true;});}catch(e){}
  setTimeout(function(){if(typeof syncSchedulePush==="function")syncSchedulePush(true);},3000);}
if(GAME_SETTINGS.faction<0)GAME_SETTINGS.faction=selectedFaction;
if(GAME_SETTINGS.faction>=FACTIONS.length)GAME_SETTINGS.faction=0; /* 改六組：舊存檔選的第七／六組已不存在，回到第一組不卡住 */
try{_lastSaveCore=JSON.stringify(localRecordCore());}catch(e){} /* 已存本機的記錄不重寫 */
if([1,2,3,4,5].indexOf(GAME_SETTINGS.speed)>=0)speed=GAME_SETTINGS.speed;
if(GAME_SETTINGS.faction>=0&&GAME_SETTINGS.faction<FACTIONS.length)selectedFaction=GAME_SETTINGS.faction;
var lastAutoSaveAt=0,lastAutoSaveReason="",wakeLockObj=null;
var _lastSettingsCore=JSON.stringify(Object.assign({},GAME_SETTINGS,{updatedAt:0}));
var applyingSettings=false;
function saveSettings(){ /* 設定自動存檔：有變動才寫入本機（多分頁/雲端以 updatedAt 判定新舊） */
  if(applyingSettings)return;
  try{
    if(typeof musicOn!=="undefined")GAME_SETTINGS.musicOn=!!musicOn;
    if(typeof sfxOn!=="undefined")GAME_SETTINGS.sfxOn=!!sfxOn;
    if(typeof sfxVol!=="undefined")GAME_SETTINGS.sfxVol=sfxVol;
    GAME_SETTINGS.speed=speed;GAME_SETTINGS.autoAllow=true;
    if(typeof factionPickedByUser!=="undefined"&&factionPickedByUser)GAME_SETTINGS.faction=selectedFaction; /* 親選血盟才寫入，雲端套用不回寫造成兩邊互洗 */
    else if(GAME_SETTINGS.faction<0)GAME_SETTINGS.faction=selectedFaction;
    if(typeof autoMode!=="undefined")GAME_SETTINGS.autoMode=!!autoMode;
    if(typeof HWACCEL!=="undefined")GAME_SETTINGS.hwAccel=HWACCEL.mode;
    if(typeof LAGGOV!=="undefined")GAME_SETTINGS.lagGov=!!LAGGOV.enabled;
    GAME_SETTINGS.simpleMode=(window.__simpleModePending!==undefined)?!!window.__simpleModePending:!!window.__SIMPLE_MODE; /* 切換簡約版重載前先記新值同步出去 */
    GAME_SETTINGS.resMode=resMode;GAME_SETTINGS.screenMode=screenMode;
    var qp=document.getElementById("questTrack"),bp=document.getElementById("playerBars");
    if(qp)GAME_SETTINGS.questOpen=!qp.classList.contains("hudHidden");
    if(bp)GAME_SETTINGS.barsOpen=!bp.classList.contains("hudHidden");
    var core=JSON.stringify(Object.assign({},GAME_SETTINGS,{updatedAt:0}));
    if(core===_lastSettingsCore)return;
    _lastSettingsCore=core;GAME_SETTINGS.updatedAt=Date.now();LOCAL_SYNC.settings=GAME_SETTINGS.updatedAt;
    localStorage.setItem(SETTINGS_KEY,JSON.stringify(GAME_SETTINGS));
    /* 舊開關鍵同步寫回：開機先讀舊鍵的路徑（簡約版/硬體加速/防LAG/自動練功）永遠與同步設定一致 */
    try{localStorage.setItem("lineage-siege-auto-mode",GAME_SETTINGS.autoMode?"1":"0");
      localStorage.setItem("lwHwAccelV1",GAME_SETTINGS.hwAccel);
      localStorage.setItem("lwLagGovV1",GAME_SETTINGS.lagGov?"on":"off");
      localStorage.setItem("lwSimpleModeV2",GAME_SETTINGS.simpleMode?"1":"0");
      localStorage.setItem("lwResModeV1",GAME_SETTINGS.resMode);
      localStorage.setItem("lwScreenModeV1",GAME_SETTINGS.screenMode);}catch(e2){}
    if(typeof syncSchedulePush==="function")syncSchedulePush(true); /* 設定一改立刻排程上雲端，瀏覽器那邊自動跟上 */
  }catch(e){}
}
function applySyncedSettings(s2){ /* 套用本機其他分頁/雲端同步過來的設定記錄（卡片改設定→瀏覽器自動跟上，反之亦然） */
  var clean=sanitizeSettingsSync(s2);if(!clean)return;
  applyingSettings=true; /* 套用期間不回寫、不推時間戳，兩邊不會互洗設定 */
  Object.assign(GAME_SETTINGS,clean);LOCAL_SYNC.settings=clean.updatedAt||Date.now();
  _lastSettingsCore=JSON.stringify(Object.assign({},GAME_SETTINGS,{updatedAt:0}));
  try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(GAME_SETTINGS));}catch(e){}
  if(typeof musicOn!=="undefined"){GAME_SETTINGS.musicOn=musicOn; /* 網頁版要有音樂：音樂開關以本機為準，雲端同步不把音樂關掉；自己在本機按靜音仍會記住 */
    if(musicOn&&typeof startMusic==="function"&&(joined||musicUnlocked))startMusic();}
  if(typeof sfxOn!=="undefined")sfxOn=clean.sfxOn;
  if(typeof sfxVol!=="undefined")sfxVol=clean.sfxVol;
  if(typeof sfxPersist==="function")sfxPersist();
  if(typeof sfxApplyGain==="function")sfxApplyGain();
  speed=clean.speed;
  if(!joined&&!factionPickedByUser&&clean.faction>=0)selectedFaction=clean.faction; /* 親選血盟不被雲端同步覆蓋 */
  if(typeof setLeftPanel==="function"){
    setLeftPanel("questTrack","questClose","questShow",clean.questOpen);
    setLeftPanel("playerBars","playerBarsClose","playerBarsShow",clean.barsOpen);}
  /* 自動練功／硬體加速／自動防LAG／簡約版一起跟上，並寫回舊開關鍵供下次開機 */
  if(typeof autoMode!=="undefined")autoMode=clean.autoMode;
  try{localStorage.setItem("lineage-siege-auto-mode",clean.autoMode?"1":"0");
    localStorage.setItem("lwHwAccelV1",clean.hwAccel);
    localStorage.setItem("lwLagGovV1",clean.lagGov?"on":"off");
    localStorage.setItem("lwSimpleModeV2",clean.simpleMode?"1":"0");
    localStorage.setItem("lwResModeV1",clean.resMode);
    localStorage.setItem("lwScreenModeV1",clean.screenMode);}catch(e){}
  if(resMode!==clean.resMode||screenMode!==clean.screenMode){ /* 解析度/畫面同步跟上：套用一次、固定不跳動 */
    resMode=clean.resMode;screenMode=clean.screenMode;applyScreenMode();
    if(typeof resLockClear==="function")resLockClear();
    if(typeof resize==="function")resize(true);}
  if(typeof HWACCEL!=="undefined"&&HWACCEL.mode!==clean.hwAccel){HWACCEL.mode=clean.hwAccel;
    if(typeof hwApplyCompositing==="function")hwApplyCompositing();} /* 合成層立即生效，GPU指定下次重整生效 */
  if(typeof LAGGOV!=="undefined"&&LAGGOV.enabled!==clean.lagGov){LAGGOV.enabled=clean.lagGov;
    if(!clean.lagGov&&LAGGOV.level>0&&typeof lagApply==="function")lagApply(0,"設定同步：自動防LAG已關閉");}
  if(typeof syncAutoBtn==="function")syncAutoBtn();
  if(typeof syncSettingBtns==="function")syncSettingBtns();
  var _hb=document.getElementById("setHwBtn");
  if(_hb)_hb.textContent="⚡ 硬體加速："+({off:"關",auto:"自動",full:"全開",eco:"省電"}[clean.hwAccel]||"關")+"（點切換 "+hwNextLabel(clean.hwAccel)+"）";
  var _lb=document.getElementById("setLagBtn");
  if(_lb)_lb.textContent="🚦 自動防LAG："+(clean.lagGov?"開":"關")+"（點切換"+(clean.lagGov?"關":"開")+"）";
  var _sb=document.getElementById("setSimpleBtn");
  if(_sb)_sb.textContent=clean.simpleMode?"🪶 簡約版：開（點切換完整版）":"🪶 簡約版：關（完整版，點切換簡約版）";
  if(typeof renderLobby==="function")renderLobby();
  _lastSettingsCore=JSON.stringify(Object.assign({},GAME_SETTINGS,{updatedAt:0}));
  applyingSettings=false;
  if(clean.simpleMode!==((window.__simpleModePending!==undefined)?!!window.__simpleModePending:!!window.__SIMPLE_MODE)){ /* 簡約版要重載才生效：沒在打就自動重載跟上，打到一半不打斷、下次開啟生效 */
    if(typeof joined!=="undefined"&&joined){
      if(typeof feed==="function")feed("🪶 設定同步：簡約版已改為"+(clean.simpleMode?"開":"關（完整版）")+"，下次開啟遊戲自動生效（不打斷這一局）");}
    else if(!window.__simpleSyncReloaded){window.__simpleSyncReloaded=true;
      setTimeout(function(){location.reload();},600);}}
}
function renderAutoSaveStatus(){
  var t=lastAutoSaveAt?new Date(lastAutoSaveAt).toLocaleTimeString("zh-TW",{hour12:false}):"";
  var txt="✅ 自動允許：開（音樂／音效／防熄屏／儲存／同步免確認）· 💾 同一局進度只進不退：等級／金幣／技能／裝備／盟屋／戰績每 8 秒自動存本機並同步網站（不用同步碼）；下一輪循環等級與裝備消失、從 Lv.1 重新打（只保留金幣，技能／盟屋／設施也歸0），上一輪記錄不會帶回下一輪 · 🎵 網頁版音樂串流播放（點一下畫面即響、載不到自動換曲），慢網路自動降載同步與預載，不管什麼網路都不LAG，離開自動存"+
    (t?" · 上次存檔 "+t+(lastAutoSaveReason?"（"+lastAutoSaveReason+"）":""):"");
  ["autoSaveStatus","autoSaveStatus2"].forEach(function(id){
    var el=document.getElementById(id);if(el&&el.offsetParent!==null)el.textContent=txt;}); /* 看不到就不更新DOM */
}
window.__settingsChanged=function(){autoSaveAll("設定",true);}; /* 任一設定開關改了：立即存檔＋排程同步到瀏覽器/卡片 */
function autoSaveAll(reason,force){ /* 統一自動存檔入口：設定＋進度＋循環序號（force=離開/切背景/設定變更，立即存並盡快上雲端） */
  saveSettings();
  saveProgress(!!force);
  if(typeof saveMatchSnapshotNow==="function")saveMatchSnapshotNow(!!force);
  if(force&&typeof syncPushOnlyNow==="function"){
    if(/離開|背景|斷線/.test(reason||""))syncPushOnlyNow(); /* 真的要離開才立刻上傳 */
    else if(typeof syncSchedulePush==="function")syncSchedulePush(true); /* 點設定/選職業：排程合併上傳，不當下卡點按 */
  }
  lastAutoSaveAt=Date.now();lastAutoSaveReason=reason||"定時";
  renderAutoSaveStatus();
}
function autoAllowWakeLock(){ /* 自動允許：掛機防熄屏，失敗靜默（不彈窗詢問） */
  try{
    if(navigator.wakeLock&&navigator.wakeLock.request&&!document.hidden)
      navigator.wakeLock.request("screen").then(function(w){wakeLockObj=w;}).catch(function(){});
  }catch(e){}
}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});}catch(e){} /* 自動允許：申請持久儲存，存檔不易被瀏覽器清除 */
setInterval(function(){if(document.hidden)return; /* 定時自動存檔：合併排到空閒佇列，一次一件、正卡延後，不跟遊戲幀搶時間 */
  if(typeof LAGGOV!=="undefined"&&LAGGOV.level>=2&&((LAGGOV._saveSkip=(LAGGOV._saveSkip||0)+1)%3!==0))return; /* 🚦防LAG L2：定時存檔降為每24秒，離開/切背景仍立即存 */
  window.__idleRun(function(){if(!document.hidden)autoSaveAll("定時",false);},6000,0,"autosave",true);},8000);
window.addEventListener("beforeunload",function(){window.__leaving=true;autoSaveAll("離開",true);});
window.addEventListener("pagehide",function(){window.__leaving=true;autoSaveAll("離開",true);}); /* 手機關頁/切走最可靠的離開訊號 */
document.addEventListener("visibilitychange",function(){
  if(document.hidden)autoSaveAll("切到背景",true); /* 離開畫面立即存 */
  else{autoAllowWakeLock();if(typeof syncNow==="function")syncNow("visible");} /* 回來自動拉雲端最新進度 */
});
window.addEventListener("online",function(){autoSaveAll("恢復連線",true); /* 斷線期間存本機，連上自動上雲端 */
  if(typeof syncNow==="function")syncNow("online");
  if(!joined&&typeof fetchMatchCloud==="function")fetchMatchCloud();}); /* 所有連線恢復即跟卡片遊戲記錄對齊 */
/* ================= 記錄自動同步在網站上（不用同步碼） =================
   所有記錄（等級/轉生/循環/經驗/金幣/裝備/技能/盟屋/戰績/循環序號/變身卡/娃娃/收藏/
   強化/設定）自動同步到網站共用的同一份雲端記錄：以固定網站種子推導簽名金鑰，
   存到多個免費公開中繼（Nostr relays，免註冊、全程免費），與對局雲端同一種方式。
   遊戲空間／公開網站／itch.io 開啟即自動拉取最新記錄、遊玩中進度變動排程上傳、約每90秒自動同步，
   不用複製或貼上任何代碼；換手機或清除瀏覽器資料後開啟網站也會自動同步回來。
   合併規則：等級/轉生/循環取較高、技能聯集、盟屋取已購買、戰績取較高、金幣以
   最後變動為準，進度不會倒退。舊版同步碼的雲端進度第一次開啟會自動搬過來合併，
   之後不再需要同步碼。 */
var SYNC_CODE_KEY="lineage-siege-sync-code-v1" /* 舊版同步碼（僅供第一次開啟自動搬移舊進度，之後清除） */,SYNC_META_KEY="lineage-siege-sync-meta-v1";
var SYNC_AUTO_SEED="lineage-classic-siege-auto-sync-website-v1"; /* 網站自動同步種子：所有副本推導出同一份記錄，不用同步碼 */
var SYNC_DTAG="lineage-classic-siege-progress-v1";
var SYNC_RELAYS=["wss://nos.lol","wss://relay.primal.net","wss://offchain.pub",
  "wss://relay.snort.social","wss://relay.damus.io","wss://relay.nostr.wirednet.jp"]; /* 免費公開中繼（多個備援） */
/* ===== 網路不順修復：中繼健康排序＋分批連線＋快速通道 =====
   舊做法每次同步同時開6條WebSocket、等最慢一條（逾時9秒）才完成，進度同步＋對局雲端＋共創
   三路一起跑時十幾條連線同時搶頻寬與手機網路，音樂串流與真人連線跟著頓。
   新做法：記住每條中繼快慢與失敗（失敗冷卻90秒排最後）；先連最快的3條，700ms內沒湊齊
   快速通道才逐條補開其餘中繼；湊齊就先完成（讀取取消其餘連線、寫入讓其餘在背景送完保備援），
   不再被一條慢/死中繼拖住整次同步；離線時完全不開連線空轉，恢復連線自動補同步。 */
var RELAY_HEALTH={};
function relayHealthOf(url){return RELAY_HEALTH[url]||(RELAY_HEALTH[url]={fail:0,lat:0,coolUntil:0});}
function relayNote(url,ok,ms){var h=relayHealthOf(url);
  if(ok){h.fail=0;h.coolUntil=0;h.lat=h.lat?Math.round(h.lat*.6+ms*.4):ms;}
  else{h.fail++;h.coolUntil=Date.now()+Math.min(180000,45000*h.fail);}} /* 連續失敗冷卻45→90→180秒，不一直敲死中繼 */
function relayOrder(){var now=Date.now();
  return SYNC_RELAYS.slice().sort(function(a,b){var ha=relayHealthOf(a),hb=relayHealthOf(b);
    var ca=ha.coolUntil>now?1:0,cb=hb.coolUntil>now?1:0;
    if(ca!==cb)return ca-cb;
    return (ha.lat||1200)-(hb.lat||1200);});} /* 快的先連、冷卻中的排最後（全冷卻時照樣能連） */
function relayTimeoutMs(){return (typeof slowNet==="function"&&slowNet())?7000:5000;} /* 慢網路給7秒、一般5秒，不再等9秒 */
function relayOffline(){return typeof navigator!=="undefined"&&navigator.onLine===false;}
function relayRun(runOne,isOk,quorum,cancelOnQuorum){ /* 分批連線＋快速通道：先3條、之後每700ms補1條，湊齊即完成 */
  return new Promise(function(resolve){
    var urls=relayOrder(),results=[],started=0,settled=0,finished=false,ctls={},hedgeTimer=0;
    function finish(){if(finished)return;finished=true;clearTimeout(hedgeTimer);
      if(cancelOnQuorum)Object.keys(ctls).forEach(function(u){try{ctls[u].cancel&&ctls[u].cancel();}catch(e){}});
      resolve(results);}
    function startOne(){
      if(finished||started>=urls.length)return;
      var url=urls[started++],ctl={},t0=Date.now();ctls[url]=ctl;
      var p;try{p=runOne(url,ctl);}catch(e){p=Promise.resolve(null);}
      Promise.resolve(p).then(function(r){
        settled++;delete ctls[url];
        relayNote(url,!!isOk(r),Date.now()-t0);
        if(r!==null&&r!==undefined)results.push(r);
        if(finished)return; /* 寫入背景補送完成只更新健康紀錄，不影響已回報結果 */
        if(quorum(results)||settled>=urls.length)finish();
        else if(started<urls.length&&settled>=started)startOne(); /* 已開的都回來還沒湊齊：立刻補開下一條 */
      },function(){settled++;delete ctls[url];relayNote(url,false,Date.now()-t0);
        if(!finished&&(quorum(results)||settled>=urls.length))finish();});
    }
    for(var i=0;i<Math.min(3,urls.length);i++)startOne();
    (function hedge(){hedgeTimer=setTimeout(function(){
      if(finished)return;
      if(started<urls.length){startOne();hedge();} /* 快速通道沒湊齊才逐條補開，不一次全開搶頻寬 */
    },700);})();
  });}
function relayFetchQuorum(results){ /* 讀取快速通道：3條回應，或2條回應且最新事件一致，就不等其餘慢中繼 */
  var ok=results.filter(function(r){return r&&r.ok;});
  if(ok.length>=3)return true;
  if(ok.length>=2){var ids={};
    for(var i=0;i<ok.length;i++){var ev=ok[i].event;
      if(ev&&ev.id){if(ids[ev.id])return true;ids[ev.id]=1;}}}
  return false;}
var SYNC_ALPHABET="0123456789ABCDEFGHJKMNPQRSTVWXYZ";
var syncCode=SYNC_AUTO_SEED,syncLegacyCode="",syncKeys=null,syncKeysFor="",syncReady=false,syncBusy=false,syncPending=false;
var syncState="init",syncMsg="同步準備中…",syncLastAt=0,syncLocalUpdatedAt=0;
var syncLastPushHash="",syncLastPushPlayerHash="",syncLastEventAt=0,syncPushTimer=0,syncDeviceId="";
var syncLastStart=0,syncFailStreak=0,syncNextAllowed=0; /* 同步節流：不跟點按/戰鬥搶效能，連不上退避不一直重試看起來像斷線 */
var syncGoldAt=0,syncBotGoldAt=0,syncKnownPlayerGold=null,syncKnownBotGoldSum=null;
try{var _syncMeta=JSON.parse(localStorage.getItem(SYNC_META_KEY)||"{}");
  syncLocalUpdatedAt=Math.max(pendingSaveUpdatedAt||0,Number(_syncMeta.updatedAt)||0); /* 主存檔與同步記錄取較新，不被舊時間戳蓋回 */
  syncLastAt=Math.max(0,Number(_syncMeta.lastAt)||0);
  syncGoldAt=Math.max(pendingGoldAt||0,Number(_syncMeta.goldAt)||0);
  syncBotGoldAt=Math.max(pendingBotGoldAt||0,Number(_syncMeta.botGoldAt)||0);
  syncDeviceId=String(_syncMeta.deviceId||"");}catch(e){}
if(!syncDeviceId)syncDeviceId=Math.random().toString(36).slice(2,10);
function syncSaveMeta(){try{localStorage.setItem(SYNC_META_KEY,JSON.stringify(
  {updatedAt:syncLocalUpdatedAt,lastAt:syncLastAt,goldAt:syncGoldAt,botGoldAt:syncBotGoldAt,deviceId:syncDeviceId}));}catch(e){}}
function syncBotGoldSum(){var s2=0;botSaves.forEach(function(b){s2+=(b&&b.gold)||0;});return s2;}
function syncNoteGoldChange(t){ /* 金幣最後變動時間：合併時以較新的金幣為準（花掉的金幣不會被舊進度退回） */
  var pg=(playerSave&&playerSave.gold)||0,bg=syncBotGoldSum();
  if(syncKnownPlayerGold!==null&&pg!==syncKnownPlayerGold)syncGoldAt=t;
  if(syncKnownBotGoldSum!==null&&bg!==syncKnownBotGoldSum)syncBotGoldAt=t;
  syncKnownPlayerGold=pg;syncKnownBotGoldSum=bg;syncSaveMeta();
}
function syncNormCode(s2){return String(s2||"").toUpperCase().replace(/O/g,"0").replace(/[IL]/g,"1").replace(/[^0-9A-Z]/g,"");}
function syncValidCode(c){return /^[0-9A-HJ-KM-NP-TV-Z]{26}$/.test(c||"");}
function syncSha256(str){
  if(window.crypto&&crypto.subtle&&crypto.subtle.digest)
    return crypto.subtle.digest("SHA-256",new TextEncoder().encode(str)).then(function(buf){return new Uint8Array(buf);});
  var out=new Uint8Array(32),h1=2166136261,h2=987654321,i,j; /* 非安全環境備援：確定性展開 */
  for(i=0;i<32;i++){for(j=0;j<str.length;j++){h1=Math.imul(h1^(str.charCodeAt(j)+i),16777619);
    h2=Math.imul(h2^str.charCodeAt(j),1103515245)+12345;}
    out[i]=((h1>>>((i%4)*8))^(h2>>>((i%3)*8)))&255;}
  return Promise.resolve(out);
}
function syncDeriveKeys(code){ /* 種子 → 簽名金鑰＋加密金鑰（同一組種子在任何網站都推導出同一把鑰匙） */
  if(syncKeys&&syncKeysFor===code)return Promise.resolve(syncKeys);
  if(!window.NostrTools)return Promise.reject(new Error("nostr-tools not loaded"));
  return Promise.all([syncSha256("lineage-classic-siege-sync-sign-v1:"+code),
                      syncSha256("lineage-classic-siege-sync-enc-v1:"+code)]).then(function(parts){
    var counter=0;
    function tryKey(key){
      try{var ks={sk:key,pk:NostrTools.getPublicKey(key),enc:parts[1]};
        if(code===SYNC_AUTO_SEED){syncKeys=ks;syncKeysFor=code;} /* 只快取網站記錄金鑰，舊進度搬移不覆蓋 */
        return ks;}
      catch(e){counter++;return syncSha256("lineage-classic-siege-sync-sign-v1:"+code+":"+counter).then(tryKey);}
    }
    return tryKey(parts[0]);
  });
}
function syncB64(bytes){var s2="",i;for(i=0;i<bytes.length;i+=8192)
  s2+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));return btoa(s2);}
function syncUnB64(str){var s2=atob(str),out=new Uint8Array(s2.length);
  for(var i=0;i<s2.length;i++)out[i]=s2.charCodeAt(i);return out;}
function syncEncrypt(keys,text){ /* 進度先加密再上雲端，中繼看不到內容；加密不可用時只存本機、不明文上傳 */
  if(!(window.crypto&&crypto.subtle&&crypto.subtle.encrypt))
    return Promise.reject(new Error("WebCrypto unavailable"));
  return crypto.subtle.importKey("raw",keys.enc,{name:"AES-GCM"},false,["encrypt"]).then(function(k){
    var iv=new Uint8Array(12);crypto.getRandomValues(iv);
    return crypto.subtle.encrypt({name:"AES-GCM",iv:iv},k,new TextEncoder().encode(text)).then(function(buf){
      var ct=new Uint8Array(buf),all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);
      return "enc1."+syncB64(all);});
  });
}
function syncDecrypt(keys,content){
  if(String(content).indexOf("plain.")===0)
    return Promise.resolve(new TextDecoder().decode(syncUnB64(String(content).slice(6))));
  if(String(content).indexOf("enc1.")!==0)return Promise.reject(new Error("unknown sync content"));
  var all=syncUnB64(String(content).slice(5)),iv=all.slice(0,12),ct=all.slice(12);
  return crypto.subtle.importKey("raw",keys.enc,{name:"AES-GCM"},false,["decrypt"]).then(function(k){
    return crypto.subtle.decrypt({name:"AES-GCM",iv:iv},k,ct);
  }).then(function(buf){return new TextDecoder().decode(buf);});
}
function syncSnapshot(){ /* 目前完整進度快照：等級/轉生/經驗/金幣/技能/盟屋/戰績/名字/職業 */
  collectSaves();
  return{v:1,updatedAt:syncLocalUpdatedAt||Date.now(),goldAt:syncGoldAt,botGoldAt:syncBotGoldAt,device:syncDeviceId,
    player:sanitizeProg(playerSave,MAX_LEVEL),
    bots:botSaves.map(function(b){return sanitizeProg(b,BOT_MAX_LEVEL);}),
    houses:clanHouses.map(function(h){return{village:false,main:!!(h.main||h.village)};}),
    career:sanitizeCareer(career),myCareer:sanitizeMyCareer(myCareer),match:matchNo,
    lw:sanitizeLW(window.LW_SYNC?window.LW_SYNC.get():pendingLocalLW),
    settings:sanitizeSettingsSync(typeof GAME_SETTINGS!=="undefined"?GAME_SETTINGS:pendingLocalSettings),
    name:getPlayerName(),cls:CLASSES[selectedClass]?selectedClass:"prince"};
}
function syncSanitizePayload(d){
  if(!d||typeof d!=="object"||!d.player)return null;
  var bots=[],i;for(i=0;i<TOTAL_UNITS;i++)bots.push(sanitizeProg(Array.isArray(d.bots)?d.bots[i]:null,BOT_MAX_LEVEL));
  var houses=[];for(i=0;i<FACTIONS.length;i++){var h=(Array.isArray(d.houses)?d.houses[i]:null)||{};
    houses.push({village:false,main:!!(h.main||h.village)});}
  return{v:1,updatedAt:Math.max(0,Number(d.updatedAt)||0),
    goldAt:Math.max(0,Number(d.goldAt)||0),botGoldAt:Math.max(0,Number(d.botGoldAt)||0),
    device:String(d.device||""),player:sanitizeProg(d.player,MAX_LEVEL),bots:bots,houses:houses,
    career:sanitizeCareer(d.career),myCareer:sanitizeMyCareer(d.myCareer),
    match:Math.max(0,Math.floor(Number(d.match)||0)),
    lw:sanitizeLW(d.lw),settings:sanitizeSettingsSync(d.settings),
    name:String(d.name||"").replace(/[<>&"'`]/g,"").trim().slice(0,8),
    cls:CLASSES[d.cls]?d.cls:"prince"};
}
function syncCore(snap){return JSON.stringify({p:snap.player,b:snap.bots,h:snap.houses,
  c:snap.career,m:snap.myCareer,mn:snap.match||0,lw:snap.lw||null,st:snap.settings||null,
  n:snap.name,cls:snap.cls});}
function syncPlayerCore(snap){return JSON.stringify({p:snap.player,h:snap.houses,
  c:snap.career,m:snap.myCareer,mn:snap.match||0,lw:snap.lw||null,st:snap.settings||null,
  n:snap.name,cls:snap.cls});} /* 玩家進度（不含電腦金幣） */
function syncUnionSkills(a,b){var out=(a||[]).slice();
  (b||[]).forEach(function(id){if(out.indexOf(id)<0)out.push(id);});return out;}
function syncMerge(local,cloud,linkMode){ /* 只有金幣跨輪一直存在：不同循環序號時以較下一輪數的等級/裝備/技能/盟屋為準，上一輪設施不復活；同一局才合併不倒退 */
  var lp=local.player,cp=cloud.player;
  var localMatch=local.match||0,cloudMatch=cloud.match||0;
  /* 同一局進度不要一直回溯：同循環序號合併一律取較高/聯集，只進不退。
     但下一輪循環等級/裝備消失重打：本機循環序號較新時以本機歸0為準（見 facilitySide），
     雲端上一輪等級/裝備/技能/盟屋不復活；只有金幣跨輪保留。 */
  var protectLocal=(typeof joined!=="undefined"&&joined);
  /* 下一輪循環等級/裝備消失重打：本機已進下一輪（循環序號較新）時以本機歸0為準，
     就算正在打也不讓雲端上一輪的等級/裝備/技能/盟屋復活；雲端循環序號較新且未加入才對齊雲端。 */
  var facilitySide=localMatch>cloudMatch?"local":
    (!protectLocal&&cloudMatch>localMatch)?"cloud":null;
  function progAhead(a,b){return (a.level||1)>(b.level||1)||((a.level||1)===(b.level||1)&&(a.xp||0)>(b.xp||0));} /* 等級優先再比經驗（100級以上不被經驗較多的低等級蓋回） */
  var levelSide=facilitySide==="cloud"?cp:facilitySide==="local"?lp:(progAhead(cp,lp)?cp:lp);
  var goldSide=(linkMode||(cloud.goldAt||0)>(local.goldAt||0))?cp:lp;
  var playerGold=protectLocal?Math.max(lp.gold||0,cp.gold||0): /* 打到一半金幣不被別的副本花掉/重置回溯 */
    (!(local.goldAt||0)&&!(cloud.goldAt||0))?Math.max(lp.gold||0,cp.gold||0): /* 兩邊都沒時間戳就取較多，不倒退 */
    (goldSide.gold||0);
  var player={level:levelSide.level,xp:levelSide.xp,rebirth:levelSide.rebirth,loop:levelSide.loop||0,
    gold:playerGold,
    skills:facilitySide==="cloud"?(cp.skills||[]).slice():facilitySide==="local"?(lp.skills||[]).slice():syncUnionSkills(lp.skills,cp.skills),
    equip:facilitySide==="cloud"?cp.equip:facilitySide==="local"?lp.equip:mergeEquipArr(lp.equip,cp.equip)};
  var botGoldFromCloud=linkMode||(cloud.botGoldAt||0)>(local.botGoldAt||0);
  var bots=local.bots.map(function(lb,i){var cb=cloud.bots[i]||lb;
    var botLevelSide=facilitySide==="cloud"?cb:facilitySide==="local"?lb:(progAhead(cb,lb)?cb:lb); /* 同局/保護中電腦等級也只進不退 */
    return{level:botLevelSide.level,xp:botLevelSide.xp,rebirth:botLevelSide.rebirth,loop:botLevelSide.loop||0,
      gold:(botGoldFromCloud?cb:lb).gold||0,
      skills:facilitySide==="cloud"?(cb.skills||[]).slice():facilitySide==="local"?(lb.skills||[]).slice():syncUnionSkills(lb.skills,cb.skills),
      equip:facilitySide==="cloud"?cb.equip:facilitySide==="local"?lb.equip:mergeEquipArr(lb.equip,cb.equip)};});
  var houses=local.houses.map(function(lh,i){var ch=cloud.houses[i]||{};
    if(facilitySide==="cloud")return{village:false,main:!!(ch.main||ch.village)};
    if(facilitySide==="local")return{village:false,main:!!(lh.main||lh.village)};
    return{village:false,main:!!(lh.main||lh.village||ch.main||ch.village)};});
  function maxArr(a,b){return a.map(function(v,i){return Math.max(v||0,(b&&b[i])||0);});}
  var career2={matches:Math.max(local.career.matches,cloud.career.matches),
    wins:maxArr(local.career.wins,cloud.career.wins),
    captures:maxArr(local.career.captures,cloud.career.captures),
    kills:maxArr(local.career.kills,cloud.career.kills)};
  var my2={matches:Math.max(local.myCareer.matches,cloud.myCareer.matches),
    wins:Math.max(local.myCareer.wins,cloud.myCareer.wins),
    captures:Math.max(local.myCareer.captures,cloud.myCareer.captures),
    kills:Math.max(local.myCareer.kills,cloud.myCareer.kills)};
  var nameSide=protectLocal?local:(linkMode||cloud.updatedAt>local.updatedAt)?cloud:local;
  /* 變身卡/娃娃/收藏/強化：整份記錄以較新的為準；正在打這一局時不被別的副本下一輪歸0蓋回 */
  var lwSide;
  if(cloud.lw&&local.lw&&(cloud.lw.match||0)!==(local.lw.match||0)&&
     ((local.lw.match||0)>(cloud.lw.match||0)||!protectLocal))
    lwSide=(cloud.lw.match||0)>(local.lw.match||0)?cloud.lw:local.lw; /* 下一輪歸0後的卡片/娃娃/強化不被上一輪蓋回 */
  else if(protectLocal&&local.lw)lwSide=local.lw;
  else lwSide=(cloud.lw&&(!local.lw||linkMode||(cloud.lw.updatedAt||0)>(local.lw.updatedAt||0)))?cloud.lw:local.lw;
  /* 設定全部同步（簡約版/音樂/音效/音量/速度/自動練功/硬體加速/自動防LAG/血盟/面板）：
     以最後修改的一邊為準——卡片更改任何設定，瀏覽器自動跟上；在瀏覽器改，卡片也跟上。
     套用雲端設定不回寫時間戳（applySyncedSettings），兩邊同時開著也不會互洗。 */
  var setSide=!local.settings?cloud.settings:!cloud.settings?local.settings:
    ((cloud.settings.updatedAt||0)>(local.settings.updatedAt||0)?cloud.settings:local.settings);
  return{v:1,updatedAt:Math.max(local.updatedAt,cloud.updatedAt),lw:lwSide||null,settings:setSide||null,
    match:protectLocal?(local.match||0):Math.max(local.match||0,cloud.match||0), /* 打到一半循環序號不被別的副本推進/回溯；未加入才對齊較下一輪數 */
    goldAt:Math.max(local.goldAt||0,cloud.goldAt||0),
    botGoldAt:Math.max(local.botGoldAt||0,cloud.botGoldAt||0),device:syncDeviceId,
    player:player,bots:bots,houses:houses,career:career2,myCareer:my2,
    name:nameSide.name||local.name,cls:nameSide.cls||local.cls};
}
function syncApply(merged){ /* 把合併後的進度套用到目前遊戲（不中斷對局） */
  playerSave=sanitizeProg(merged.player,MAX_LEVEL);
  if(merged.match)playerSaveMatch=merged.match;
  botSaves=merged.bots.map(function(b){return sanitizeProg(b,BOT_MAX_LEVEL);});
  clanHouses=merged.houses.slice(0,FACTIONS.length).map(function(h){return{village:false,main:!!(h.main||h.village)};});
  career=sanitizeCareer(merged.career);myCareer=sanitizeMyCareer(merged.myCareer);
  if(merged.lw){pendingLocalLW=merged.lw;
    if(window.LW_SYNC)window.LW_SYNC.apply(merged.lw); /* 變身卡/娃娃/收藏/強化同步到本機 */
    LOCAL_SYNC.lw=Math.max(LOCAL_SYNC.lw,merged.lw.updatedAt||0);}
  if(merged.settings&&(merged.settings.updatedAt||0)>((typeof GAME_SETTINGS!=="undefined"&&GAME_SETTINGS.updatedAt)||0))
    applySyncedSettings(merged.settings); /* 設定記錄同步到本機 */
  if(!joined&&(merged.match||0)>matchNo)matchNo=merged.match; /* 未加入時循環序號跟雲端對齊，加入即接續同一局 */
  syncGoldAt=Math.max(syncGoldAt,merged.goldAt||0);
  syncBotGoldAt=Math.max(syncBotGoldAt,merged.botGoldAt||0);
  syncKnownPlayerGold=playerSave.gold||0;syncKnownBotGoldSum=syncBotGoldSum(); /* 套用雲端金幣不算本機變動 */
  if(!joined){
    if(merged.name){var pn=document.getElementById("playerName");if(pn)pn.value=merged.name;}
    if(CLASSES[merged.cls]&&!classPickedByUser)selectedClass=merged.cls; /* 親選職業不被雲端舊記錄覆蓋 */
  }
  if(joined&&player){
    var hpRatio=player.maxHp?player.hp/player.maxHp:1,mpRatio=player.maxMp?player.mp/player.maxMp:1;
    if(merged.match&&merged.match!==matchNo){ /* 不同局同步：只帶金幣，上一輪等級/裝備不復活；永久神武穿回 */
      player.gold=Math.max(player.gold||0,playerSave.gold||0);
      restorePermWeapon(player);applyMyTitles(player);
    }else{
    player.level=playerSave.level;player.xp=playerSave.xp;player.rebirth=playerSave.rebirth;
    player.loop=playerSave.loop||0;player.gold=playerSave.gold||0;
    player.skills=(playerSave.skills||[]).slice();
    applySavedEquip(player,playerSave.equip);restorePermWeapon(player); /* 同局裝備同步穿回＋永久神武優先 */
    }
    recalcStats(player);
    player.hp=clamp(Math.round(player.maxHp*hpRatio),player.alive?1:0,player.maxHp);
    player.mp=clamp(Math.round(player.maxMp*mpRatio),0,player.maxMp);
  }
  if(units&&units.length)units.forEach(function(u){
    if((u!==player||!joined)&&!u.human&&u.id>=0&&u.id<TOTAL_UNITS&&botSaves[u.id]){
      u.gold=botSaves[u.id].gold||0;u.skills=(botSaves[u.id].skills||[]).slice();
      applySavedEquip(u,botSaves[u.id].equip);recalcStats(u);}
  });
  computeWorldPower();
  saveProgress(true);
  renderLobby();
  if(typeof winOpen!=="undefined"&&winOpen==="winShop")renderShop();
  if(typeof winOpen!=="undefined"&&winOpen==="winMall"&&typeof renderMall==="function")renderMall();
  refreshPlayerUI();updateHUD(true);renderSyncUI();
}
function syncRelayPublish(url,ev,ctl){return new Promise(function(resolve){
  var done=false,ws=null;
  function fin(ok){if(done)return;done=true;try{if(ws)ws.close();}catch(e){}resolve(ok);}
  if(ctl)ctl.cancel=function(){clearTimeout(to);fin(false);};
  try{ws=new WebSocket(url);}catch(e){resolve(false);return;}
  var to=setTimeout(function(){fin(false);},relayTimeoutMs());
  ws.onopen=function(){try{ws.send(JSON.stringify(["EVENT",ev]));}catch(e){clearTimeout(to);fin(false);}};
  ws.onmessage=function(m){try{var d=JSON.parse(m.data);
    if(d[0]==="OK"&&d[1]===ev.id){clearTimeout(to);fin(!!d[2]);}}catch(e){}};
  ws.onerror=function(){clearTimeout(to);fin(false);};
  ws.onclose=function(){clearTimeout(to);fin(false);};
});}
function syncRelayFetch(url,pk,ctl){return new Promise(function(resolve){
  var done=false,ws=null,best=null,sub="sync"+Math.random().toString(36).slice(2,9);
  function fin(ok){if(done)return;done=true;try{if(ws)ws.close();}catch(e){}resolve({ok:ok,event:best});}
  if(ctl)ctl.cancel=function(){clearTimeout(to);fin(!!best);};
  try{ws=new WebSocket(url);}catch(e){resolve({ok:false,event:null});return;}
  var to=setTimeout(function(){fin(!!best);},relayTimeoutMs());
  ws.onopen=function(){try{ws.send(JSON.stringify(["REQ",sub,
    {kinds:[30078],authors:[pk],"#d":[SYNC_DTAG],limit:5}]));}catch(e){clearTimeout(to);fin(false);}};
  ws.onmessage=function(m){try{var d=JSON.parse(m.data);
    if(d[0]==="EVENT"&&d[1]===sub&&d[2]&&d[2].pubkey===pk&&d[2].kind===30078){
      var ev=d[2],hasTag=(ev.tags||[]).some(function(t){return t[0]==="d"&&t[1]===SYNC_DTAG;});
      var sigOk=true;try{sigOk=!NostrTools.verifyEvent||NostrTools.verifyEvent(ev);}catch(e){sigOk=false;}
      if(hasTag&&sigOk&&(!best||ev.created_at>best.created_at))best=ev;
    }
    if(d[0]==="EOSE"&&d[1]===sub){clearTimeout(to);fin(true);}
  }catch(e){}};
  ws.onerror=function(){clearTimeout(to);fin(!!best);};
  ws.onclose=function(){clearTimeout(to);fin(!!best);};
});}
function syncFetchAll(keys,trackTime){
  return relayRun(function(url,ctl){return syncRelayFetch(url,keys.pk,ctl);},
    function(r){return !!(r&&r.ok);},relayFetchQuorum,true)
  .then(function(results){
    var reachable=0,events=[];
    results.forEach(function(r){if(r.ok)reachable++;if(r.event)events.push(r.event);});
    events.sort(function(a,b){return b.created_at-a.created_at;});
    var chain=Promise.resolve(null);
    events.forEach(function(ev){chain=chain.then(function(found){
      if(found)return found;
      return syncDecrypt(keys,ev.content).then(function(text){
        var payload=syncSanitizePayload(JSON.parse(text));
        if(payload&&trackTime)syncLastEventAt=Math.max(syncLastEventAt,ev.created_at);
        return payload;
      }).catch(function(){return null;});
    });});
    return chain.then(function(payload){return{reachable:reachable,payload:payload};});
  });
}
function syncPush(keys,snap){
  snap.updatedAt=Math.max(snap.updatedAt||0,Date.now());
  return syncEncrypt(keys,JSON.stringify(snap)).then(function(content){
    var nowSec=Math.floor(Date.now()/1000);
    var created=Math.max(nowSec,syncLastEventAt+1);
    if(created>nowSec+120)created=nowSec; /* 避免時間漂移太遠被中繼拒絕 */
    var ev=NostrTools.finalizeEvent({kind:30078,created_at:created,
      tags:[["d",SYNC_DTAG]],content:content},keys.sk);
    syncLastEventAt=Math.max(syncLastEventAt,created);
    return relayRun(function(url,ctl){return syncRelayPublish(url,ev,ctl);},
        function(r){return !!r;},
        function(rs){return rs.filter(Boolean).length>=3;},false) /* 3條確認即完成，其餘背景送完保備援 */
      .then(function(oks){
        var okCount=oks.filter(Boolean).length;
        if(okCount>0){syncLastPushHash=syncCore(snap);syncLastPushPlayerHash=syncPlayerCore(snap);syncLastAt=Date.now();syncSaveMeta();}
        return okCount;
      });
  });
}
function syncTimeText(t){return t?new Date(t).toLocaleTimeString("zh-TW",{hour12:false}):"";}
function syncSetState(state,msg){syncState=state;syncMsg=msg;renderSyncUI();}
function renderSyncUI(){
  var st=document.getElementById("syncStatus");
  if(st){st.textContent=syncMsg;st.className="syncStatus "+syncState;}
  var lobby=document.getElementById("syncLobbyBtn");
  if(lobby){var short=syncState==="ok"?("● 已同步 "+syncTimeText(syncLastAt)):
    syncState==="syncing"?"同步中…":
    syncState==="offline"?"○ 雲端暫時連不上，進度先存本機、稍後自動重試":
    syncState==="error"?syncMsg:"準備中…";
    lobby.textContent="🔄 記錄自動同步："+short+"（不用同步碼，所有連線都跟卡片遊戲記錄同步，卡片／網站／itch.io 全部一致）";}
  var gs=document.getElementById("gameSyncStatus");
  if(gs){
    var phaseTxt=(typeof matchState!=="undefined"&&matchState==="settlement")?"🏁 結算中":
      (typeof postSiege!=="undefined"&&postSiege)?"⚔️ 攻城結束後 · 雙城對戰":
      (typeof crownHolder!=="undefined"&&crownHolder>=0)?"👑 奪冠守城":
      (typeof phase!=="undefined"&&phase===2)?"⚔️ 攻城階段":"🌿 野外階段";
    var musicTxt2=(typeof MUSIC_LABEL!=="undefined"&&typeof musicMode!=="undefined")?MUSIC_LABEL[musicMode]:"🎵 音樂";
    if(window.__introOpen)musicTxt2="🎬 開場音樂攻城重金屬《中世紀重金屬》（固定四段：野外田野風／攻城重金屬／奪冠隊伍史詩風只有奪冠隊伍聽得到／攻城結束榮耀風，固定後不再改變）";
    gs.innerHTML="👥 上線人數：真人 "+(typeof netHumans!=="undefined"?netHumans:0)+" 人<br>"+
      "📈 記錄自動同步（不用同步碼）："+syncMsg+"<br>"+
      "♾️ 永遠只有一局循環（第 "+(typeof matchDisp==="function"?matchDisp():1)+" 局，玩家隨時加入）· "+phaseTxt+
      ((typeof matchCloudMatchNo!=="undefined"&&matchCloudMatchNo>0)?" · 雲端同為唯一一局循環":"")+
      ((typeof matchCloudChecked!=="undefined"&&matchCloudChecked)?" · ✅ 已與雲端對齊":" · 🔄 雲端對齊中…")+"<br>"+
      "🎵 目前音樂："+musicTxt2+((typeof musicOn!=="undefined"&&!musicOn)?"（已靜音）":"")+
      " · 🔊 音效："+((typeof sfxOn!=="undefined"&&sfxOn)?"開（音量 "+Math.round((typeof sfxVol!=="undefined"?sfxVol:.45)*100)+"%）":"關")+"<br>"+
      "✨ 畫面流暢：約 "+Math.round((typeof QUALITY!=="undefined"?QUALITY.fps:60))+" FPS · 畫質"+["高","中","低","省電"][(typeof QUALITY!=="undefined"?QUALITY.tier:1)]+"（自動分級，電腦與玩家不卡頓）<br>"+
      "🛡️ 線上GM："+((typeof gmStatusText==="function")?gmStatusText():"守護中（斷線自動重連回原位置）");
  }
  var loc=document.getElementById("localSyncList");
  if(loc){var lwSum=(window.LW_SYNC&&window.LW_SYNC.summary)?window.LW_SYNC.summary():null;
    var eqScore=0;try{var _eq=(joined&&player)?encodeEquip(player):playerSave.equip;
      if(Array.isArray(_eq))_eq.forEach(function(a){if(a)eqScore+=Number(a[2])||0;});}catch(e){}
    var hc2=clanHouses.reduce(function(a,h){return a+((h.main||h.village)?1:0);},0);
    function lt(t){return t?(" <span class=\"ok\">✓ 本機已同步 "+syncTimeText(t)+"</span>"):" <span class=\"ok\">✓ 本機同步中</span>";}
    loc.innerHTML="<b>💾 所有記錄自動同步在網站上</b>（不用同步碼 · 自動存本機 · 同機多分頁即時互相同步 · 網站雲端同一份）<br>"+
      "👑 角色：等級（最高100級、不再轉生循環）／經驗／金幣／技能／裝備（分數 "+eqScore+"）"+lt(LOCAL_SYNC.progress)+"<br>"+
      "🤖 電腦 30 人：金幣／技能／裝備"+lt(LOCAL_SYNC.progress)+"<br>"+
      "🏠 盟屋 "+hc2+" 間 · 🏆 個人與血盟戰績"+lt(LOCAL_SYNC.progress)+"<br>"+
      "♾️ 唯一一局循環與對局快照"+lt(LOCAL_SYNC.match||LOCAL_SYNC.progress)+"<br>"+
      "🃏 變身卡／魔法娃娃／收藏圖鑑／武士刀強化"+(lwSum?("：收藏 "+lwSum.unique+"／48 種 · 強化 +"+lwSum.plus+" · 卷軸 "+lwSum.scrolls+"／祝福 "+lwSum.bless):"")+lt(LOCAL_SYNC.lw)+"<br>"+
      "⚙️ 設定全部同步：簡約版／音樂／音效／音量／速度／自動練功／硬體加速／自動防LAG／血盟／面板（卡片改任何設定，瀏覽器自動跟上）"+lt(LOCAL_SYNC.settings)+"<br>"+
      "⛓ 區塊鏈紀錄："+((typeof blocks!=="undefined")?blocks.length:0)+" 個區塊"+lt(LOCAL_SYNC.chain)+
      ((typeof coPending!=="undefined"&&coPending.length)?"<br>🤝 玩家共創："+coPending.length+" 則待同步（已存本機，連上自動送出）":"")+
      (LOCAL_SYNC.tab?"<br>🪟 其他分頁進度已即時同步到本機 "+syncTimeText(LOCAL_SYNC.tab):"");}
  var sum=document.getElementById("syncSummary");
  if(sum){var p=(joined&&player)?player:playerSave;
    var houseCount=clanHouses.reduce(function(a,h){return a+((h.main||h.village)?1:0);},0);
    sum.textContent="目前進度："+progLabel(p)+" · 經驗 "+Math.floor(p.xp||0)+
      " · 🪙金幣 "+(p.gold||0)+" · 📚技能 "+((p.skills||[]).length)+" 招 · 🏠盟屋 "+houseCount+
      " 間 · 🏆戰績 勝"+myCareer.wins+"／奪冠"+myCareer.captures+"／擊殺"+myCareer.kills+
      (syncLastAt?" · 上次同步 "+syncTimeText(syncLastAt):"");}
}
function syncClearLegacy(){ /* 舊進度已搬進網站記錄：清除舊同步碼，之後完全不用它 */
  syncLegacyCode="";try{localStorage.removeItem(SYNC_CODE_KEY);}catch(e){}}
function syncNow(reason){ /* 拉取網站記錄→合併→需要時上傳，所有副本收斂到同一份記錄（不用同步碼） */
  if(joined&&!window.__syncForce&&reason!=="manual"&&reason!=="open"&&reason!=="hidden"&&
     typeof window.__bgBusy==="function"&&window.__bgBusy()){
    window.__idleRun(function(){window.__syncForce=true;try{syncNow(reason);}finally{window.__syncForce=false;}},8000,0,"sync-now",true);
    return Promise.resolve(false);} /* 修進場卡住：正卡時雲端同步排空閒佇列，不載程式庫/不連6條中繼搶幀；本機先存、流暢後補同步 */
  if(typeof LAGGOV!=="undefined"&&LAGGOV.level>=1&&(reason==="interval"||reason==="focus"))
    return Promise.resolve(false); /* 🚦防LAG：暫停雲端同步定時拉取，頻寬與CPU留給對局（手動/離開/恢復時照常同步） */
  if(relayOffline()){syncSetState("offline","○ 網路中斷，記錄先存本機，恢復連線自動同步");return Promise.resolve(false);} /* 離線不開6條連線空轉 */
  if(syncBusy){syncPending=true;return Promise.resolve(false);}
  if(!window.NostrTools){syncSetState("syncing","🔄 自動同步程式庫載入中…");return lazyScript("assets/nostr.bundle.js").then(function(){return syncNow(reason);}).catch(function(){syncSetState("offline","○ 自動同步程式庫載入失敗，記錄先存本機，稍後自動重試");return false;});}
  var _syncNowMs=Date.now(),_syncFree=(reason==="manual"||reason==="init"||reason==="online"); /* pending也遵守退避，連不上不立刻重敲6條中繼 */
  if(!_syncFree&&_syncNowMs<syncNextAllowed)return Promise.resolve(false); /* 中繼連不上退避中：先存本機，不一直重連 */
  var _slow=(typeof slowNet==="function"&&slowNet()); /* 慢網路同步降頻：進度先存本機，頻寬留給遊戲與音樂，不管什麼網路都不LAG */
  var _syncGap=_slow?(reason==="interval"?180000:90000):reason==="open"?45000:reason==="interval"?90000:20000;
  if(!_syncFree&&syncLastStart&&_syncNowMs-syncLastStart<_syncGap)return Promise.resolve(false); /* 開視窗/切回前景不重複同步卡點按 */
  syncLastStart=_syncNowMs;
  syncBusy=true;syncSetState("syncing","🔄 自動同步中…（連接免費雲端中繼，不用同步碼）");
  return syncDeriveKeys(syncCode).then(function(keys){
    var legacyP=syncLegacyCode?syncDeriveKeys(syncLegacyCode).then(function(lk){
        return syncFetchAll(lk,false); /* 第一次開啟：把舊同步碼的雲端進度自動搬過來 */
      }).catch(function(){return{reachable:0,payload:null};})
      :Promise.resolve(null);
    return Promise.all([syncFetchAll(keys,true),legacyP]).then(function(both){
      var res=both[0],legacyRes=both[1];
      var legacyDone=!syncLegacyCode||!!(legacyRes&&legacyRes.reachable>0);
      var local0=syncSnapshot(),local=local0;
      if(legacyRes&&legacyRes.payload)local=syncMerge(local,legacyRes.payload,false);
      if(res.payload){
        var merged=syncMerge(local,res.payload,false);
        if(syncCore(merged)!==syncCore(local0))syncApply(merged);
        if(syncCore(merged)!==syncCore(res.payload)){
          return syncPush(keys,merged).then(function(okCount){
            if(okCount>0){if(legacyDone)syncClearLegacy();
              syncSetState("ok","● 已自動同步 "+syncTimeText(syncLastAt)+"（雲端中繼 "+okCount+" 條已確認、其餘背景備援）— 不用同步碼，記錄自動同步在網站上");}
            else syncSetState("offline","○ 雲端暫時連不上，記錄先存本機、稍後自動重試");
            return okCount>0;});
        }
        syncLastPushHash=syncCore(merged);syncLastPushPlayerHash=syncPlayerCore(merged);syncLastAt=Date.now();syncSaveMeta();
        if(legacyDone)syncClearLegacy();
        syncSetState("ok","● 已自動同步 "+syncTimeText(syncLastAt)+" — 不用同步碼，記錄自動同步在網站上");
        return true;
      }
      if(!res.reachable){
        if(syncCore(local)!==syncCore(local0))syncApply(local); /* 網站記錄連不上也先套用搬過來的舊進度，不遺失 */
        syncSetState("offline","○ 雲端暫時連不上，記錄先存本機、稍後自動重試");
        return false;
      }
      return syncPush(keys,local).then(function(okCount){ /* 網站上還沒有記錄：把目前記錄自動上傳 */
        if(okCount>0){if(legacyDone)syncClearLegacy();
          syncSetState("ok","● 已自動同步 "+syncTimeText(syncLastAt)+"（雲端中繼 "+okCount+" 條已確認、其餘背景備援）— 不用同步碼，記錄自動同步在網站上");}
        else syncSetState("offline","○ 雲端暫時連不上，記錄先存本機、稍後自動重試");
        return okCount>0;});
    });
  }).catch(function(){
    syncSetState("offline","○ 雲端暫時連不上，記錄先存本機、稍後自動重試");
    return false;
  }).then(function(result){
    if(result){syncFailStreak=0;syncNextAllowed=0;}
    else{syncFailStreak++;syncNextAllowed=Date.now()+Math.min(300000,60000*Math.pow(2,Math.min(3,syncFailStreak-1)));} /* 失敗退避1→2→4→5分鐘，不塞爆中繼與效能 */
    syncBusy=false;renderSyncUI();
    if(syncPending){syncPending=false;
      setTimeout(function(){syncNow("pending");},Math.max(900,Math.min(45000,syncNextAllowed-Date.now())));} /* 退避到期再補同步，不塞車 */
    return result;
  });
}
function syncPushIfChanged(){
  if(syncBusy){setTimeout(syncPushIfChanged,5000);return;}
  var snap=syncSnapshot();
  if(syncCore(snap)===syncLastPushHash)return; /* 沒變就不上傳，不浪費中繼 */
  syncNow("push");
}
function syncSchedulePush(force){ /* 遊玩中進度變動排程上傳、約每90秒自動同步；購買/離開/切到背景時盡快上傳 */
  if(!syncReady||!syncCode)return;
  if(syncPushTimer){if(!force)return;clearTimeout(syncPushTimer);}
  syncPushTimer=setTimeout(function(){syncPushTimer=0;syncPushIfChanged();},
    (force&&!(typeof window.__bgBusy==="function"&&window.__bgBusy()))?800:((typeof slowNet==="function"&&slowNet())||(typeof LAGGOV!=="undefined"&&LAGGOV.level>=1)||(typeof window.__bgBusy==="function"&&window.__bgBusy()))?30000:8000); /* 防LAG：上傳改30秒合併，不搶頻寬 */ /* 本機變動上傳網頁版；慢網路合併久一點再傳，不搶頻寬 */
}
function syncPushOnlyNow(){ /* 關閉頁面前最後嘗試：直接上傳目前進度（不等拉取） */
  if(!syncReady||!syncCode||!syncKeys||syncBusy)return;
  var snap=syncSnapshot();
  if(syncPlayerCore(snap)===syncLastPushPlayerHash)return; /* 玩家進度沒變就不上傳，避免舊分頁蓋掉另一邊的新進度 */
  syncPush(syncKeys,snap).catch(function(){});
}
function openSync(){
  if(typeof winOpen!=="undefined"&&winOpen!=="winSync")
    winReturn=winOpen||(joined?"winMenu":"winWait");
  showWin("winSync");renderSyncUI();
  syncNow("open"); /* 開啟同步視窗立即拉取最新進度 */
  if(!joined&&typeof fetchMatchCloud==="function")fetchMatchCloud(); /* 同時對齊雲端循環序號 */
}
function closeSync(){
  showWin(winReturn||"winWait");
  if(winReturn==="winMenu")renderMenuStandings();
  else if(winReturn==="winWait")renderLobby();
}
function syncInit(){
  try{var legacy=syncNormCode(localStorage.getItem(SYNC_CODE_KEY)||"");
    if(syncValidCode(legacy))syncLegacyCode=legacy;}catch(e){} /* 舊進度第一次開啟自動搬移，之後清除、不用再貼碼 */
  syncCode=SYNC_AUTO_SEED; /* 記錄自動同步在網站上：固定網站記錄，不用同步碼 */
  syncKnownPlayerGold=(playerSave&&playerSave.gold)||0;
  syncKnownBotGoldSum=syncBotGoldSum();
  renderSyncUI();
  setTimeout(function(){if(window.__idleRun)window.__idleRun(function(){syncNow("init");},6000,0,"sync-init",true);else syncNow("init");},2500); /* 修卡片：雲端同步延到開場/選角之後空閒才跑，不跟首屏與進場搶網路 */
  setInterval(function(){if(!document.hidden)syncNow("interval");},45000); /* 本機↔網頁版每45秒自動對齊 */ /* 自動同步：每 90 秒拉取/上傳（進度變動另有排程上傳，不用30秒連6個中繼搶效能） */
  document.addEventListener("visibilitychange",function(){
    if(document.hidden)syncNow("hidden"); /* 切到背景前把記錄上傳 */
    else syncNow("visible"); /* 切回來自動拉取網站上的最新記錄 */
  });
  window.addEventListener("focus",function(){syncNow("focus");});
  window.addEventListener("online",function(){syncNow("online");});
  window.addEventListener("beforeunload",function(){syncPushOnlyNow();});
}
/* 同步視窗按鈕 */
["syncLobbyBtn","syncBtnWait","syncBtnMenu","syncBtnSettle"].forEach(function(id){
  var el=document.getElementById(id);if(el)el.addEventListener("click",openSync);});
(function(){
  var closeBtn=document.getElementById("closeSync");
  if(closeBtn)closeBtn.addEventListener("click",closeSync);
  var nowBtn=document.getElementById("syncNowBtn");
  if(nowBtn)nowBtn.addEventListener("click",function(){syncNow("manual");});
})();
syncReady=true;
/* ===== 本機多分頁同步：同機任一分頁的進度記錄即時同步到其他分頁（合併不倒退、不來回洗版） ===== */
window.addEventListener("storage",function(e){
  if(!e.key||!e.newValue)return;
  try{
    if(e.key===SAVE_KEY){
      var d=JSON.parse(e.newValue);if(!d||!d.player)return;
      var incoming=syncSanitizePayload(d);if(!incoming)return;
      var local=syncSnapshot(),merged=syncMerge(local,incoming,false);
      LOCAL_SYNC.tab=Date.now();
      if(syncCore(merged)===syncCore(incoming)){ /* 本機沒有額外進度：直接套用、不回寫 */
        localSyncApplying=true;syncApply(merged);localSyncApplying=false;
        _lastSaveCore=JSON.stringify(localRecordCore());
      }else syncApply(merged); /* 本機有較新/較高進度：合併後寫回一次，其他分頁再套用 */
      renderSyncUI();
    }else if(e.key===SETTINGS_KEY){
      var sd=JSON.parse(e.newValue);
      if(sd&&(sd.updatedAt||0)>((GAME_SETTINGS.updatedAt)||0)){
        applySyncedSettings(sd);LOCAL_SYNC.tab=Date.now();renderSyncUI();}
    }else if(e.key==="lineageW_systems_v1"){
      var ld=sanitizeLW(JSON.parse(e.newValue));
      if(ld&&window.LW_SYNC&&window.LW_SYNC.apply(ld)){LOCAL_SYNC.tab=Date.now();renderSyncUI();}
    }else if(typeof MATCH_SAVE_KEY!=="undefined"&&e.key===MATCH_SAVE_KEY&&!joined){
      var snap=JSON.parse(e.newValue);
      if(snap&&(Number(snap.savedAt)||0)>matchSnapAt+30000&&applyMatchSnapshot(snap)){ /* 多分頁都在跑24H世界：只接續明顯更新的局，不互相重置 */
        LOCAL_SYNC.match=snap.savedAt;LOCAL_SYNC.tab=Date.now();renderLobby();renderSyncUI();}
    }else if(e.key==="lineage-siege-chain-v1"&&typeof restoreChainLocal==="function"){
      restoreChainLocal(true);LOCAL_SYNC.tab=Date.now();renderSyncUI();
    }
  }catch(err){localSyncApplying=false;}
});

/* ================= 玩家共創更新：提建議／投票／熱門排行／作者採納 =================
   玩家一起更新遊戲：建議（新職業/新地圖/新怪物/新技能/平衡調整/其他）、投票與作者採納標記
   都以本機自動產生的金鑰簽名（不用註冊），廣播到與進度同步相同的免費公開中繼（Nostr relays），
   所有玩家（遊戲空間／公開網站／itch.io）讀到同一份；熱門建議排行榜即時計算。
   每人每則一票（以金鑰計、可取消，最新一票為準）；作者採納需管理員密碼推導的專屬金鑰簽名，
   遊戲內只存作者公開金鑰驗證，別人無法冒充採納。離線時建議/投票先存本機排隊，連上自動同步。 */
var CO_TAG="lineage-classic-siege-cocreate-v1";
var CO_ADMIN_PK="7665dcd8f1de2a2a3e7c36312a997366aaf29f8ba0dc31d36fba87a0d21783d1"; /* 作者公開金鑰（密碼不在遊戲內） */
var CO_CATS=[["class","🗡️ 新職業"],["map","🗺️ 新地圖"],["monster","👹 新怪物"],
             ["skill","✨ 新技能"],["balance","⚖️ 平衡調整"],["bug","🛠️ 問題回報"],["other","💡 其他"]];
var CO_STATUS={adopted:"✅ 作者已採納",done:"🎉 已實作上線",rejected:"🚫 作者不採納",hidden:"🙈 已隱藏"};
var CO_KEY="lineage-siege-cocreate-key-v1",CO_CACHE_KEY="lineage-siege-cocreate-cache-v1",
    CO_PENDING_KEY="lineage-siege-cocreate-pending-v1";
var coEvents={},coSugs=[],coMySk=null,coMyPk="",coAdminSk=null;
var coCat="class",coFilter="all",coSort="hot",coReturn="winWait";
var coLoading=false,coLoaded=false,coRelayOk=-1,coLastFetch=0,coCacheLoaded=false;
var coPending=[],coCooldownUntil=0,coSubmitting=false;
/* ===== 收費投票／贊助創作者符元：1符元=100遊戲金幣（不收真實貨幣），收費票每符元+2熱門分 ===== */
var SP_TOKEN_GOLD=100,SP_WEIGHT=2,SP_PAID_CAP=50; /* 每人每則建議收費上限50符元，防灌爆排行 */
var SP_LINK="https://ataiko123-oss.github.io/lineage-classic-siege/#sponsor";
var coSponsors=[],coMySponsorTokens=0,coSponsorTotal=0,spReturn="winWait",spArmedKey="",spArmedTimer=0;
try{coPending=JSON.parse(localStorage.getItem(CO_PENDING_KEY)||"[]");if(!Array.isArray(coPending))coPending=[];}catch(e){coPending=[];}
function coEsc(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function coClean(t,max){return String(t==null?"":t).replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);}
function coCatLabel(cat){for(var i=0;i<CO_CATS.length;i++)if(CO_CATS[i][0]===cat)return CO_CATS[i][1];return "💡 其他";}
function coBytesToHex(b){var o="";for(var i=0;i<b.length;i++)o+=("0"+b[i].toString(16)).slice(-2);return o;}
function coHexToBytes(h){var o=new Uint8Array(h.length/2);
  for(var i=0;i<o.length;i++)o[i]=parseInt(h.substr(i*2,2),16);return o;}
function coTimeAgo(at){var d=Math.max(0,Math.floor(Date.now()/1000)-at);
  if(d<60)return"剛剛";if(d<3600)return Math.floor(d/60)+" 分鐘前";
  if(d<86400)return Math.floor(d/3600)+" 小時前";if(d<86400*30)return Math.floor(d/86400)+" 天前";
  var dt=new Date(at*1000);return (dt.getMonth()+1)+"/"+dt.getDate();}
function coEnsureLib(){
  if(window.NostrTools)return Promise.resolve(true);
  return lazyScript("assets/nostr.bundle.js").then(function(){return true;});}
function coIdentity(){ /* 本機自動產生金鑰＝玩家身分（免註冊）；同一台裝置投票/建議認同一人 */
  if(coMySk&&coMyPk)return true;
  if(!window.NostrTools)return false;
  var hex="";try{hex=localStorage.getItem(CO_KEY)||"";}catch(e){}
  if(/^[0-9a-f]{64}$/.test(hex)){
    try{coMySk=coHexToBytes(hex);coMyPk=NostrTools.getPublicKey(coMySk);return true;}catch(e){coMySk=null;coMyPk="";}
  }
  try{coMySk=NostrTools.generateSecretKey();coMyPk=NostrTools.getPublicKey(coMySk);
    try{localStorage.setItem(CO_KEY,coBytesToHex(coMySk));}catch(e){}
    return true;}catch(e){return false;}
}
function coSign(type,data,sk){ /* 簽出一則共創事件（建議/投票/採納），seq 用毫秒確保同秒切換投票也分得出先後 */
  var content={v:1,t:type,seq:Date.now()},k;
  for(k in data)content[k]=data[k];
  var tags=[["t",CO_TAG],["t","lcs-"+type]];
  if(data&&data.ref)tags.push(["e",data.ref]);
  return NostrTools.finalizeEvent({kind:1,created_at:Math.floor(Date.now()/1000),
    tags:tags,content:JSON.stringify(content)},sk||coMySk);
}
function coIngest(ev){ /* 驗證簽名與欄位後收進本機（防假造/防灌水格式/作者採納只認作者金鑰） */
  if(!ev||ev.kind!==1||!ev.id||!ev.pubkey||typeof ev.content!=="string")return false;
  if(coEvents[ev.id])return false;
  var tags=ev.tags||[],has=false,i;
  for(i=0;i<tags.length;i++)if(tags[i]&&tags[i][0]==="t"&&tags[i][1]===CO_TAG)has=true;
  if(!has)return false;
  if(window.NostrTools&&NostrTools.verifyEvent){
    try{if(!NostrTools.verifyEvent(ev))return false;}catch(e){return false;}}
  var d;try{d=JSON.parse(ev.content);}catch(e){return false;}
  if(!d||d.v!==1)return false;
  var at=Number(ev.created_at)||0;
  if(!at||at>Date.now()/1000+86400)return false;
  var rec={id:ev.id,pk:ev.pubkey,at:at,seq:Number(d.seq)||at*1000,type:d.t,raw:ev,
           voteCount:0,myVote:false,status:""};
  if(d.t==="sug"){
    rec.cat=CO_CATS.some(function(c){return c[0]===d.cat;})?d.cat:"other";
    rec.title=coClean(d.title,60);rec.body=coClean(d.body,400);
    rec.name=coClean(d.name,16)||"玩家";
    if(rec.title.length<2)return false;
  }else if(d.t==="vote"){
    if(!/^[0-9a-f]{64}$/.test(d.ref||""))return false;
    rec.ref=d.ref;rec.on=d.on?1:0;
  }else if(d.t==="paidvote"){ /* 收費投票：花符元加權（金幣在本機扣除後簽名廣播） */
    if(!/^[0-9a-f]{64}$/.test(d.ref||""))return false;
    if([1,5].indexOf(Number(d.tokens))<0)return false;
    rec.ref=d.ref;rec.tokens=Number(d.tokens);rec.name=coClean(d.name,16)||"玩家";
  }else if(d.t==="sponsor"){ /* 贊助創作者符元：上贊助牆 */
    if([1,5,10,50].indexOf(Number(d.tokens))<0)return false;
    rec.tokens=Number(d.tokens);rec.name=coClean(d.name,16)||"玩家";
  }else if(d.t==="adopt"){
    if(ev.pubkey!==CO_ADMIN_PK)return false; /* 只有作者金鑰簽的採納才算數 */
    if(!/^[0-9a-f]{64}$/.test(d.ref||""))return false;
    if(d.status!=="none"&&!CO_STATUS[d.status])return false;
    rec.ref=d.ref;rec.status=d.status;
  }else return false;
  coEvents[ev.id]=rec;return true;
}
function coRebuild(){ /* 彙總：免費票每人最新一票、收費票符元加權（每人每則上限50符元）、贊助牆、作者採納 */
  var votes={},adopt={},sugs=[],paid={},spon={};
  Object.keys(coEvents).forEach(function(id){var r=coEvents[id];
    if(r.type==="vote"){var m=votes[r.ref]||(votes[r.ref]={}),cur=m[r.pk];
      if(!cur||r.seq>cur.seq||(r.seq===cur.seq&&r.at>=cur.at))m[r.pk]=r;}
    else if(r.type==="paidvote"){var pm=paid[r.ref]||(paid[r.ref]={});
      pm[r.pk]=Math.min(SP_PAID_CAP,(pm[r.pk]||0)+(r.tokens||0));}
    else if(r.type==="sponsor"){var sp=spon[r.pk]||(spon[r.pk]={pk:r.pk,name:r.name,tokens:0,at:0});
      sp.tokens+=r.tokens||0;if(r.at>=sp.at){sp.at=r.at;sp.name=r.name;}}
    else if(r.type==="adopt"){var cur2=adopt[r.ref];
      if(!cur2||r.seq>cur2.seq||(r.seq===cur2.seq&&r.at>=cur2.at))adopt[r.ref]=r;}
    else if(r.type==="sug")sugs.push(r);
  });
  sugs.forEach(function(sg){var m=votes[sg.id]||{},c=0;
    Object.keys(m).forEach(function(pk){if(m[pk].on)c++;});
    var pm=paid[sg.id]||{},pt=0;
    Object.keys(pm).forEach(function(pk){pt+=pm[pk];});
    sg.voteCount=c;sg.myVote=!!(coMyPk&&m[coMyPk]&&m[coMyPk].on);
    sg.paidTokens=pt;sg.paidWeight=pt*SP_WEIGHT;
    sg.myPaidTokens=(coMyPk&&pm[coMyPk])||0;
    sg.score=c+sg.paidWeight; /* 熱門分＝免費票＋收費權重 */
    sg.status=(adopt[sg.id]&&adopt[sg.id].status!=="none")?adopt[sg.id].status:"";});
  coSponsors=Object.keys(spon).map(function(pk){return spon[pk];})
    .sort(function(a,b){return b.tokens-a.tokens||b.at-a.at;});
  coSponsorTotal=coSponsors.reduce(function(a,x){return a+x.tokens;},0);
  coMySponsorTokens=0;
  coSponsors.forEach(function(x){if(coMyPk&&x.pk===coMyPk)coMySponsorTokens=x.tokens;});
  if(coMySponsorTokens>0&&typeof grantVip==="function")grantVip(true); /* 以前贊助過也依累計符元補 VIP1~VIP10 等級 */
  coSugs=sugs;return sugs;
}
function coVisible(){return coSugs.filter(function(sg){return sg.status!=="hidden"||!!coAdminSk;});}
function coHotList(){ /* 熱門排行：票數高優先（已實作/不採納/隱藏不佔排行，讓待採納建議浮上來） */
  return coVisible().filter(function(sg){
      return sg.status!=="done"&&sg.status!=="rejected"&&sg.status!=="hidden";})
    .sort(function(a,b){return (b.score||0)-(a.score||0)||b.at-a.at;});}
function coSaveCache(){
  try{var evs=Object.keys(coEvents).map(function(id){return coEvents[id].raw;})
    .sort(function(a,b){return b.created_at-a.created_at;}).slice(0,400);
    localStorage.setItem(CO_CACHE_KEY,JSON.stringify(evs));}catch(e){}}
function coSavePending(){
  try{localStorage.setItem(CO_PENDING_KEY,JSON.stringify(coPending.slice(-50)));}catch(e){}}
function coLoadLocal(){ /* 先讀本機快取＋離線排隊，開面板立刻看得到，雲端回來再合併 */
  if(coCacheLoaded)return;coCacheLoaded=true;
  try{var evs=JSON.parse(localStorage.getItem(CO_CACHE_KEY)||"[]");
    if(Array.isArray(evs))evs.forEach(function(ev){coIngest(ev);});}catch(e){}
  coPending.forEach(function(ev){coIngest(ev);});
  coRebuild();
}
function coRelayPublish(url,ev,ctl){return new Promise(function(resolve){
  var done=false,ws=null;
  function fin(ok){if(done)return;done=true;try{if(ws)ws.close();}catch(e){}resolve(ok);}
  if(ctl)ctl.cancel=function(){clearTimeout(to);fin(false);};
  try{ws=new WebSocket(url);}catch(e){resolve(false);return;}
  var to=setTimeout(function(){fin(false);},relayTimeoutMs());
  ws.onopen=function(){try{ws.send(JSON.stringify(["EVENT",ev]));}catch(e){clearTimeout(to);fin(false);}};
  ws.onmessage=function(m){try{var d=JSON.parse(m.data);
    if(d[0]==="OK"&&d[1]===ev.id){clearTimeout(to);fin(!!d[2]);}}catch(e){}};
  ws.onerror=function(){clearTimeout(to);fin(false);};
  ws.onclose=function(){clearTimeout(to);fin(false);};
});}
function coPublish(ev){ /* 廣播到免費中繼（3條確認即完成、其餘背景送完）；離線/全連不上就排隊，連上自動補送 */
  if(relayOffline()){if(!coPending.some(function(p){return p.id===ev.id;})){coPending.push(ev);coSavePending();}return Promise.resolve(0);}
  return relayRun(function(url,ctl){return coRelayPublish(url,ev,ctl);},
    function(r){return !!r;},
    function(rs){return rs.filter(Boolean).length>=3;},false)
    .then(function(oks){var ok=oks.filter(Boolean).length;
      if(ok===0&&!coPending.some(function(p){return p.id===ev.id;})){
        coPending.push(ev);coSavePending();}
      return ok;});
}
function coFlushPending(){ /* 待送逐筆補送：舊做法待送×6條中繼同時全開（最多300條連線）會塞爆網路 */
  if(!coPending.length||relayOffline())return Promise.resolve(0);
  var list=coPending.slice(),res=[],chain=Promise.resolve();
  list.forEach(function(ev){chain=chain.then(function(){
    return relayRun(function(url,ctl){return coRelayPublish(url,ev,ctl);},
      function(r){return !!r;},
      function(rs){return rs.filter(Boolean).length>=3;},false)
      .then(function(oks){res.push({ev:ev,ok:oks.filter(Boolean).length});});});});
  return chain.then(function(){
    var sent=0;
    res.forEach(function(r){if(r.ok>0){sent++;
      coPending=coPending.filter(function(p){return p.id!==r.ev.id;});}});
    coSavePending();return sent;});
}
function coRelayFetch(url,ctl){return new Promise(function(resolve){
  var done=false,ws=null,evs=[],sub="co"+Math.random().toString(36).slice(2,9);
  function fin(ok){if(done)return;done=true;try{if(ws)ws.close();}catch(e){}
    resolve({ok:ok,evs:evs});}
  if(ctl)ctl.cancel=function(){clearTimeout(to);fin(evs.length>0);};
  try{ws=new WebSocket(url);}catch(e){resolve({ok:false,evs:evs});return;}
  var to=setTimeout(function(){fin(evs.length>0);},relayTimeoutMs());
  ws.onopen=function(){try{ws.send(JSON.stringify(["REQ",sub,
    {kinds:[1],"#t":[CO_TAG],limit:300}]));}catch(e){clearTimeout(to);fin(false);}};
  ws.onmessage=function(m){try{var d=JSON.parse(m.data);
    if(d[0]==="EVENT"&&d[1]===sub&&d[2]&&evs.length<400)evs.push(d[2]);
    if(d[0]==="EOSE"&&d[1]===sub){clearTimeout(to);fin(true);}
  }catch(e){}};
  ws.onerror=function(){clearTimeout(to);fin(evs.length>0);};
  ws.onclose=function(){clearTimeout(to);fin(evs.length>0);};
});}
function coFetch(silent){ /* 從免費中繼拉全部建議/投票/採納並合併（去重、驗簽） */
  if(coLoading)return Promise.resolve(false);
  if(silent&&typeof LAGGOV!=="undefined"&&LAGGOV.level>=1&&
     !(typeof winOpen!=="undefined"&&(winOpen==="winCoCreate"||winOpen==="winSponsor")))
    return Promise.resolve(false); /* 🚦防LAG：暫停共創背景抓取（開著面板看時照常更新） */
  coLoading=true;if(!silent)coRenderStatus();
  return coEnsureLib().then(function(){
    coIdentity();coLoadLocal();coRebuild();coRender();
    return relayRun(function(url,ctl){return coRelayFetch(url,ctl);},
      function(r){return !!(r&&r.ok);},
      function(rs){return rs.filter(function(r){return r&&r.ok;}).length>=3;},true); /* 3條回應即完成，不等慢中繼 */
  }).then(function(results){
    var reachable=0,added=0;
    results.forEach(function(r){if(r.ok)reachable++;
      r.evs.forEach(function(ev){if(coIngest(ev))added++;});});
    coRelayOk=reachable;coLoaded=true;coLastFetch=Date.now();
    coRebuild();coSaveCache();coRender();coUpdateLobby();
    if(reachable>0)coFlushPending().then(function(sent){if(sent>0)coRenderStatus();});
    return reachable>0;
  }).catch(function(){
    coRelayOk=0;coLoaded=true;coRebuild();coRender();coUpdateLobby();return false;
  }).then(function(ok){coLoading=false;coRenderStatus();return ok;});
}
function coTotalVotes(){return coVisible().reduce(function(a,sg){return a+sg.voteCount;},0);}
function coRenderStatus(){
  var el=document.getElementById("coStatus");if(!el)return;
  var n=coVisible().length,pend=coPending.length;
  if(coLoading&&!coLoaded){el.className="coStatus loading";
    el.textContent="🔄 連接免費雲端中繼中…（同步所有玩家的建議與投票）";return;}
  if(coRelayOk>0){el.className="coStatus ok";
    el.textContent="● 已連接免費雲端中繼 "+coRelayOk+"/"+SYNC_RELAYS.length+
      " · 共 "+n+" 則玩家建議 · "+coTotalVotes()+" 免費票 · 💎贊助符元 "+coSponsorTotal+
      (coLastFetch?" · 更新 "+new Date(coLastFetch).toLocaleTimeString("zh-TW",{hour12:false}):"")+
      (pend?" · "+pend+" 則待同步":"");}
  else if(coLoaded){el.className="coStatus offline";
    el.textContent="○ 雲端中繼暫時連不上，先顯示本機建議（共 "+n+" 則）"+
      (pend?"，"+pend+" 則已排隊、連上自動同步給所有玩家":"，送出的建議會排隊、連上自動同步");}
  else{el.className="coStatus loading";el.textContent="🔄 連接免費雲端中繼中…";}
}
function coUpdateLobby(){
  var btn=document.getElementById("coLobbyBtn");if(!btn)return;
  var hot=coHotList(),n=coVisible().length;
  if(!coLoaded&&n===0)return;
  if(n===0){btn.textContent="🤝 玩家共創更新：還沒有建議，來提第一則（新職業／地圖／怪物／技能／平衡，免費免註冊）";return;}
  var top=hot[0];
  btn.textContent="🤝 玩家共創更新：共 "+n+" 則建議"+
    (top?" · 🏆 熱門「"+(top.title.length>16?top.title.slice(0,16)+"…":top.title)+"」🔥"+(top.score||top.voteCount):"")+
    "（點此提建議／投票，作者優先採納熱門建議）";
}
function coMsg(text,kind){
  var el=document.getElementById("coMsg");if(!el)return;
  el.textContent=text||"";el.className="coMsg"+(kind?" "+kind:"");}
function coRenderChips(){
  var catBox=document.getElementById("coCatChips");
  if(catBox)catBox.innerHTML=CO_CATS.map(function(c){
    return '<button type="button" class="coChip'+(coCat===c[0]?" on":"")+
      '" data-cat="'+c[0]+'">'+c[1]+"</button>";}).join("");
  var counts={all:coVisible().length};
  coVisible().forEach(function(sg){counts[sg.cat]=(counts[sg.cat]||0)+1;});
  var fBox=document.getElementById("coFilterChips");
  if(fBox)fBox.innerHTML=[["all","📋 全部"]].concat(CO_CATS).map(function(c){
    return '<button type="button" class="coChip'+(coFilter===c[0]?" on":"")+
      '" data-filter="'+c[0]+'">'+c[1]+" "+(counts[c[0]]||0)+"</button>";}).join("");
  var sBox=document.getElementById("coSortChips");
  if(sBox)Array.prototype.forEach.call(sBox.querySelectorAll("[data-sort]"),function(b){
    b.classList.toggle("on",b.getAttribute("data-sort")===coSort);});
  var nameLine=document.getElementById("coNameLine");
  if(nameLine)nameLine.textContent="以玩家名稱「"+getPlayerName()+"」提出 · 免註冊、免費同步給所有玩家";
}
function coRender(){
  coRenderStatus();coRenderChips();coUpdateLobby();spRender();
  var board=document.getElementById("coBoard"),list=document.getElementById("coList");
  if(!board||!list)return;
  var hot=coHotList().slice(0,5),medals=["🥇","🥈","🥉","4️⃣","5️⃣"];
  board.innerHTML=hot.length?hot.map(function(sg,i){
    return '<button type="button" class="coBoardItem" data-jump="'+sg.id+'">'+
      '<span class="rank">'+medals[i]+"</span>"+
      '<span class="bt">'+coEsc(sg.title)+
      "<small>"+coCatLabel(sg.cat)+" · "+coEsc(sg.name)+" · "+coTimeAgo(sg.at)+
      (sg.status?" · "+CO_STATUS[sg.status]:"")+"</small></span>"+
      '<span class="bv">🔥 '+(sg.score||sg.voteCount)+"<small style=\"display:block;font-size:10px;color:#cbb98d\">👍"+sg.voteCount+" 💎"+(sg.paidTokens||0)+"</small></span></button>";
  }).join(""):'<div class="coEmpty">🏆 還沒有玩家建議，排行榜等你來攻佔！<br>在下方提出第一則更新建議（新職業／新地圖／新怪物／新技能／平衡調整），其他玩家就能投票支持你。</div>';
  var items=coVisible().filter(function(sg){return coFilter==="all"||sg.cat===coFilter;});
  items.sort(coSort==="new"
    ?function(a,b){return b.at-a.at||b.voteCount-a.voteCount;}
    :function(a,b){return (b.score||0)-(a.score||0)||b.at-a.at;});
  if(!items.length){
    list.innerHTML='<div class="coEmpty">'+(coLoaded
      ?"這個分類還沒有建議，來提第一則吧！✍️"
      :"載入玩家建議中…")+"</div>";return;}
  list.innerHTML=items.map(function(sg){
    var adminBtns="";
    if(coAdminSk){
      adminBtns='<span class="coAdminBtns">'+
        '<button type="button" data-adopt="'+sg.id+':adopted">✅ 採納</button>'+
        '<button type="button" data-adopt="'+sg.id+':done">🎉 已實作</button>'+
        '<button type="button" data-adopt="'+sg.id+':rejected">🚫 不採納</button>'+
        '<button type="button" data-adopt="'+sg.id+':hidden">🙈 隱藏</button>'+
        (sg.status?'<button type="button" data-adopt="'+sg.id+':none">↩️ 清除狀態</button>':"")+
        "</span>";
    }
    return '<article class="coCard'+(sg.status==="hidden"?" hiddenCard":"")+'" id="co-card-'+sg.id+'">'+
      '<div class="coCardHead"><span class="coCatBadge">'+coCatLabel(sg.cat)+"</span>"+
      (sg.status?'<span class="coStBadge '+sg.status+'">'+CO_STATUS[sg.status]+"</span>":
       (sg.score||sg.voteCount)>=3?'<span class="coStBadge adopted">🛡️ GM製作佇列</span>':
       sg.cat==="bug"?'<span class="coStBadge adopted">🛡️ GM維修中</span>':"")+
      '<span class="coMeta">'+coEsc(sg.name)+" · "+coTimeAgo(sg.at)+
      (coMyPk&&sg.pk===coMyPk?" · 我的建議":"")+"</span></div>"+
      '<div class="coTitle2">'+coEsc(sg.title)+"</div>"+
      (sg.body?'<div class="coBody2">'+coEsc(sg.body)+"</div>":"")+
      '<div class="coCardFoot"><button type="button" class="coVoteBtn'+(sg.myVote?" mine":"")+
      '" data-vote="'+sg.id+'" title="免費投票支持這則建議（每人一票，再按一次取消）">'+
      (sg.myVote?"✅ 已投票":"👍 免費投票")+" · "+sg.voteCount+"</button>"+
      '<button type="button" class="coPaidBtn'+(spArmedKey==="paid:"+sg.id+":1"?" armed":"")+'" data-paid="'+sg.id+':1" title="收費投票：花1符元（100金幣）加權+2熱門分；按一次確認、再按一次才扣金幣">'+
      (spArmedKey==="paid:"+sg.id+":1"?"⚠️ 再按確認扣100金幣":"💎 收費票 +1符元")+"</button>"+
      '<button type="button" class="coPaidBtn'+(spArmedKey==="paid:"+sg.id+":5"?" armed":"")+'" data-paid="'+sg.id+':5" title="收費投票：花5符元（500金幣）加權+10熱門分；按一次確認、再按一次才扣金幣">'+
      (spArmedKey==="paid:"+sg.id+":5"?"⚠️ 再按確認扣500金幣":"💎 +5符元")+"</button>"+
      '<span class="coScore">🔥熱門分 <b>'+(sg.score||sg.voteCount)+"</b>（👍"+sg.voteCount+"＋💎"+(sg.paidTokens||0)+"符元×2）"+
      (sg.myPaidTokens?" · 我已收費投 "+sg.myPaidTokens+" 符元":"")+"</span>"+adminBtns+"</div></article>";
  }).join("");
}
function coVote(id){
  coEnsureLib().then(function(){
    if(!coIdentity()){coMsg("投票身分產生失敗，請重新整理後再試。","err");return;}
    var sg=null;coSugs.forEach(function(x){if(x.id===id)sg=x;});
    if(!sg)return;
    var ev=coSign("vote",{ref:id,on:sg.myVote?0:1});
    coIngest(ev);coRebuild();coSaveCache();coRender();
    
    coPublish(ev).then(function(ok){
      coRenderStatus();
      coMsg(ok>0?(sg.myVote?"✅ 已投票支持，同步給所有玩家！":"已取消投票。")
               :"○ 雲端暫時連不上，投票已存本機排隊，連上自動同步。",ok>0?"ok":"");
    });
  }).catch(function(){coMsg("連線程式庫載入失敗，請檢查網路後再試。","err");});
}
function coSubmit(){
  if(coSubmitting)return;
  var titleEl=document.getElementById("coTitle"),bodyEl=document.getElementById("coBody");
  var title=coClean(titleEl?titleEl.value:"",40),body=coClean(bodyEl?bodyEl.value:"",300);
  if(title.length<4){coMsg("請先寫建議標題（至少 4 個字，例如「新增職業：死靈魔法師」）。","err");
    if(titleEl)titleEl.focus();return;}
  var wait=Math.ceil((coCooldownUntil-Date.now())/1000);
  if(wait>0){coMsg("送出太頻繁了，請等 "+wait+" 秒再提下一則建議。","err");return;}
  coSubmitting=true;
  var btn=document.getElementById("coSubmit");
  if(btn){btn.disabled=true;btn.textContent="📨 送出同步中…";}
  coEnsureLib().then(function(){
    if(!coIdentity())throw new Error("identity");
    var ev=coSign("sug",{cat:coCat,title:title,body:body,name:getPlayerName()});
    coIngest(ev);
    var voteEv=coSign("vote",{ref:ev.id,on:1}); /* 提出者自動支持自己一票 */
    coIngest(voteEv);
    coRebuild();coSaveCache();coRender();
    coCooldownUntil=Date.now()+45000;
    if(titleEl)titleEl.value="";if(bodyEl)bodyEl.value="";
    coFilter="all";coSort="hot";coRender();
    return Promise.all([coPublish(ev),coPublish(voteEv)])
      .then(function(oks){return oks[0];});
  }).then(function(ok){
    coMsg((ok>0?"🎉 已送出並同步給所有玩家！"
              :"○ 雲端暫時連不上，已存本機排隊，連上後自動同步。")
          +" 🛡️ 線上GM回覆：已收到你的"+(coCat==="bug"?"問題回報，GM會主動檢查維修":"建議，已排入製作佇列，票數越高越優先製作")+"，有任何問題都可再回覆。",
          ok>0?"ok":"");
    try{feed("🛡️ 線上GM：已收到玩家"+(coCat==="bug"?"問題回報，主動維修中":"建議，排入製作佇列")+" — 有任何問題都可回覆（U鍵共創面板）");}catch(e){}
    
    if(ok>0)coFetch(true);
  }).catch(function(){
    coMsg("送出失敗：連線程式庫載入不了，請檢查網路後再試（建議內容還在欄位裡）。","err");
  }).then(function(){
    coSubmitting=false;
    if(btn){btn.disabled=false;btn.textContent="📨 送出建議（同步給所有玩家）";}
    coRenderStatus();
  });
}
function coAdopt(id,status){ /* 作者採納標記：管理員金鑰簽名後同步給所有玩家 */
  if(!coAdminSk)return;
  coEnsureLib().then(function(){
    var ev=coSign("adopt",{ref:id,status:status},coAdminSk);
    coIngest(ev);coRebuild();coSaveCache();coRender();
    return coPublish(ev);
  }).then(function(ok){
    coMsg(ok>0?"👑 作者標記已同步給所有玩家："+(CO_STATUS[status]||"已清除狀態")
              :"○ 雲端暫時連不上，作者標記已排隊，連上自動同步。",ok>0?"ok":"");
  }).catch(function(){coMsg("作者標記送出失敗，請再試一次。","err");});
}
function coAdminLogin(){
  var input=document.getElementById("coAdminCode"),state=document.getElementById("coAdminState");
  var btn=document.getElementById("coAdminBtn");
  if(coAdminSk){ /* 登出：金鑰只存在記憶體，登出即清除 */
    coAdminSk=null;if(input)input.value="";
    if(btn)btn.textContent="登入採納";
    if(state){state.className="";state.textContent="已登出管理員模式。";}
    coRebuild();coRender();return;}
  var code=String(input?input.value:"").toUpperCase().replace(/[^0-9A-Z]/g,"");
  if(code.length<8){if(state){state.className="err";
    state.textContent="請輸入完整的管理員密碼（作者專屬，格式 XXXX-XXXX-XXXX）。";}return;}
  coEnsureLib().then(function(){
    function tryDerive(n){
      return syncSha256("lineage-classic-siege-admin-v1:"+code+(n?":"+n:""))
        .then(function(key){
          try{return{sk:key,pk:NostrTools.getPublicKey(key)};}
          catch(e){return tryDerive(n+1);}});
    }
    return tryDerive(0);
  }).then(function(r){
    if(r.pk!==CO_ADMIN_PK){
      if(state){state.className="err";
        state.textContent="管理員密碼不正確，無法登入（採納標記需作者密碼簽名，別人無法冒充）。";}
      return;}
    coAdminSk=r.sk;if(input)input.value="";
    if(btn)btn.textContent="登出管理員";
    if(state){state.className="ok";
      state.textContent="👑 管理員模式已開啟：每則建議下方可按「採納／已實作／不採納／隱藏」，標記會同步給所有玩家；隱藏的建議只有你看得到。";}
    coRebuild();coRender();
    
  }).catch(function(){
    if(state){state.className="err";state.textContent="登入失敗：連線程式庫載入不了，請檢查網路。";}});
}
function coCopyHot(){ /* 把熱門清單複製成文字，作者可貼給 Muse 排進下次更新 */
  var hot=coHotList().slice(0,10);
  if(!hot.length){coMsg("還沒有玩家建議可以複製，先邀玩家來提建議吧！","err");return;}
  var lines=["🤝 攻城經典天堂（國際版）｜玩家共創更新・熱門建議排行榜（共 "+coVisible().length+" 則建議）"];
  hot.forEach(function(sg,i){
    lines.push((i+1)+". 🔥"+(sg.score||sg.voteCount)+"（👍"+sg.voteCount+"＋💎"+(sg.paidTokens||0)+"符元） "+coCatLabel(sg.cat)+"｜"+sg.title+
      "（"+sg.name+"）"+(sg.status?"｜"+CO_STATUS[sg.status]:"")+
      (sg.body?"\n   "+sg.body:""));});
  lines.push("請作者查看採納，熱門建議優先排進下次更新。");
  var text=lines.join("\n");
  function done(){coMsg("📋 熱門建議清單已複製，貼給作者／Muse 即可排進下次更新。","ok");}
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(text).then(done).catch(function(){fallback();});
  else fallback();
  function fallback(){
    var ta=document.createElement("textarea");ta.value=text;
    ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);
    ta.select();try{if(document.execCommand("copy"))done();
      else coMsg("自動複製失敗，請手動抄下熱門排行榜。","err");}
    catch(e){coMsg("自動複製失敗，請手動抄下熱門排行榜。","err");}
    document.body.removeChild(ta);}
}
/* ===== 收費投票／贊助創作者符元：金幣兌換、兩段確認扣款、贊助牆、連結 ===== */
function coGold(){try{return (typeof joined!=="undefined"&&joined&&player)?(player.gold||0):((playerSave&&playerSave.gold)||0);}catch(e){return 0;}}
function coSpendGold(n){ /* 扣遊戲金幣買符元：對局中扣角色、未加入扣存檔，立即自動存檔同步 */
  if(coGold()<n)return false;
  try{
    if(typeof joined!=="undefined"&&joined&&player){player.gold-=n;if(playerSave)playerSave.gold=player.gold;}
    else if(playerSave)playerSave.gold-=n;
    if(typeof autoSaveAll==="function")autoSaveAll("符元",true);
    if(typeof updateHUD==="function")updateHUD(true);
  }catch(e){}
  return true;
}
function spMsg(text,kind){var el=document.getElementById("spMsg");if(!el)return;
  el.textContent=text||"";el.className="coMsg"+(kind?" "+kind:"");}
function spArm(key){ /* 兩段確認：第一次按只武裝提示，4秒內再按同一顆才扣金幣，防誤觸 */
  if(spArmedKey===key){spArmedKey="";clearTimeout(spArmedTimer);return true;}
  spArmedKey=key;clearTimeout(spArmedTimer);
  spArmedTimer=setTimeout(function(){spArmedKey="";coRender();},4000);
  return false;
}
function spRender(){
  var st=document.getElementById("spStatus"),wall=document.getElementById("spWall");
  var myLv=myVipLevel(),myTok=mySponsorTokens();
  if(st)st.textContent="🪙 我的金幣 "+coGold()+"（可兌換 "+Math.floor(coGold()/SP_TOKEN_GOLD)+" 符元）"+
    " · 💎 我累計贊助創作者 "+myTok+" 符元"+(myLv>0
      ?" · 👑VIP"+myLv+" 稱號"+(myLv>=10?"（已滿級 VIP10）":"，再贊助 "+vipNextNeed(myTok,myLv)+" 符元升 VIP"+(myLv+1))
      :" · 累計贊助10符元得 👑VIP1，累計500符元升滿 VIP10（VIP難度增加十倍）")+
    (isVvip()?" · 👑VVIP（商城購買）":"")+(vipRewardText()?" · "+vipRewardText():"")+
    " · 🏆 全玩家累計贊助 "+coSponsorTotal+" 符元／"+coSponsors.length+" 位贊助者";
  if(st)st.className="coStatus "+(coLoaded?"ok":"loading");
  if(wall){
    wall.innerHTML=coSponsors.length?coSponsors.slice(0,20).map(function(x,i){
      var medal=["🥇","🥈","🥉"][i]||((i+1)+".");
      var xLv=vipLevelForTokens(x.tokens);var title=(xLv>0?"👑VIP"+xLv+"・":"")+(x.tokens>=500?"傳奇贊助者":x.tokens>=100?"血盟金主":x.tokens>=50?"熱心玩家":"支持者"); /* 贊助牆顯示 VIP1~VIP10 等級 */
      return '<div class="spWallItem"><span>'+medal+'</span><span class="nm">'+coEsc(x.name)+
        " · "+title+(coMyPk&&x.pk===coMyPk?"（我）":"")+'</span><span class="tk">💎 '+x.tokens+" 符元</span></div>";
    }).join(""):'<div class="coEmpty">🏆 贊助牆還空著，來當第一位贊助創作者的玩家！選上方符元數量即可贊助。</div>';
  }
  /* 贊助按鈕武裝狀態文字 */
  var tiers=document.getElementById("spTiers");
  if(tiers)Array.prototype.forEach.call(tiers.querySelectorAll("[data-sponsor]"),function(b){
    var t=b.getAttribute("data-sponsor"),armed=spArmedKey==="sponsor:"+t;
    b.classList.toggle("armed",armed);
    var t3=b.querySelector(".t3");
    if(t3)t3.textContent=armed?"⚠️ 再按一次確認扣 "+(Number(t)*SP_TOKEN_GOLD)+" 金幣":
      "贊助後 👑VIP"+vipLevelForTokens(mySponsorTokens()+Number(t))+"・"+
      (t==="10"?"小額支持":t==="50"?"熱心玩家":t==="100"?"血盟金主":"傳奇贊助者");
  });
}
function coPaidVote(id,tokens){ /* 收費投票：扣金幣兌符元、簽名廣播、熱門分即時上升 */
  tokens=Number(tokens);if([1,5].indexOf(tokens)<0)return;
  var cost=tokens*SP_TOKEN_GOLD;
  if(!spArm("paid:"+id+":"+tokens)){
    coMsg("💎 收費投票 "+tokens+" 符元將扣 "+cost+" 金幣（目前 "+coGold()+" 金幣），再按同一顆按鈕確認。");
    coRender();return;}
  coEnsureLib().then(function(){
    if(!coIdentity()){coMsg("身分產生失敗，請重新整理後再試。","err");coRender();return;}
    var sg=null;coSugs.forEach(function(x){if(x.id===id)sg=x;});
    if(!sg){coRender();return;}
    if((sg.myPaidTokens||0)+tokens>SP_PAID_CAP){
      coMsg("這則建議你已收費投 "+sg.myPaidTokens+" 符元，達每人上限 "+SP_PAID_CAP+" 符元，不能再加。","err");coRender();return;}
    if(!coSpendGold(cost)){
      coMsg("🪙 金幣不足：收費投票 "+tokens+" 符元需要 "+cost+" 金幣，目前 "+coGold()+" 金幣 — 進遊戲打怪／BOSS／攻城賺金幣再來。","err");
      coRender();return;}
    var ev=coSign("paidvote",{ref:id,tokens:tokens,name:getPlayerName()});
    coIngest(ev);coRebuild();coSaveCache();coRender();
    try{feed("💎 收費投票："+getPlayerName()+" 花 "+tokens+" 符元支持「"+sg.title+"」，熱門分 🔥"+sg.score);}catch(e){}
    coPublish(ev).then(function(ok){
      coRenderStatus();spRender();
      coMsg(ok>0?"💎 收費投票成功！已扣 "+cost+" 金幣（"+tokens+" 符元，熱門分 +"+(tokens*SP_WEIGHT)+"），同步給所有玩家。"
                :"○ 雲端暫時連不上，收費票已存本機排隊，連上自動同步（金幣已扣）。",ok>0?"ok":"");
    });
  }).catch(function(){coMsg("連線程式庫載入失敗，未扣金幣，請檢查網路後再試。","err");coRender();});
}
function coSponsor(tokens){ /* 贊助創作者符元：扣金幣、簽名廣播、上贊助牆 */
  tokens=Number(tokens);if([1,5,10,50].indexOf(tokens)<0)return;
  var cost=tokens*SP_TOKEN_GOLD;
  if(!spArm("sponsor:"+tokens)){
    spMsg("💎 贊助創作者 "+tokens+" 符元將扣 "+cost+" 金幣（目前 "+coGold()+" 金幣），贊助後累計 "+(mySponsorTokens()+tokens)+" 符元、稱號 👑VIP"+vipLevelForTokens(mySponsorTokens()+tokens)+"，再按同一顆按鈕確認。");
    spRender();return;}
  coEnsureLib().then(function(){
    if(!coIdentity()){spMsg("身分產生失敗，請重新整理後再試。","err");spRender();return;}
    if(!coSpendGold(cost)){
      spMsg("🪙 金幣不足：贊助 "+tokens+" 符元需要 "+cost+" 金幣，目前 "+coGold()+" 金幣 — 進遊戲打怪／BOSS／攻城賺金幣再來贊助。","err");
      spRender();return;}
    var vipBefore=myVipLevel();
    var ev=coSign("sponsor",{tokens:tokens,name:getPlayerName()});
    coIngest(ev);coRebuild();coSaveCache();grantVip(false,vipBefore);coRender(); /* 贊助依累計符元升 VIP1→VIP10 */
    try{feed("👑 贊助創作者："+getPlayerName()+" 贊助 "+tokens+" 符元，累計 "+mySponsorTokens()+" 符元上贊助牆，稱號 👑VIP"+myVipLevel()+"！");}catch(e){}
    coPublish(ev).then(function(ok){
      spRender();
      spMsg(ok>0?"🎉 謝謝贊助！已扣 "+cost+" 金幣贊助創作者 "+tokens+" 符元，你累計 "+mySponsorTokens()+" 符元、稱號 👑VIP"+myVipLevel()+(myVipLevel()>=10?"（滿級）":"，再贊助 "+vipNextNeed(mySponsorTokens(),myVipLevel())+" 符元升 VIP"+(myVipLevel()+1))+"，已同步上贊助牆。"
                :"○ 雲端暫時連不上，贊助已存本機排隊，連上自動同步上牆（金幣已扣）。",ok>0?"ok":"");
    });
  }).catch(function(){spMsg("連線程式庫載入失敗，未扣金幣，請檢查網路後再試。","err");spRender();});
}
function spCopyLink(){
  function done(){spMsg("📋 贊助連結已複製："+SP_LINK+"（貼給朋友，打開直達贊助／收費投票頁）","ok");}
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(SP_LINK).then(done).catch(function(){fallback();});
  else fallback();
  function fallback(){
    var ta=document.createElement("textarea");ta.value=SP_LINK;
    ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);
    ta.select();try{if(document.execCommand("copy"))done();
      else spMsg("自動複製失敗，請手動複製上方連結。","err");}
    catch(e){spMsg("自動複製失敗，請手動複製上方連結。","err");}
    document.body.removeChild(ta);}
}
function openSponsor(){
  if(typeof winOpen!=="undefined"&&winOpen&&winOpen!=="winSponsor")spReturn=winOpen;
  else if(joined&&matchState==="playing")spReturn="game";
  else if(typeof winOpen==="undefined"||!winOpen)spReturn=joined?"game":"winWait";
  if(spReturn==="game"&&joined&&matchState==="playing"){paused=true;stopMusic();}
  showWin("winSponsor");
  spRender();
  if(!coLoaded||Date.now()-coLastFetch>60000)coFetch(false);
}
function closeSponsor(){
  spArmedKey="";
  if(spReturn==="game"){
    hideWin();paused=false;
    if(musicOn)startMusic();
    if(typeof updateHUD==="function")updateHUD(true);
  }else{
    showWin(spReturn||"winWait");
    if(spReturn==="winCoCreate")coRender();
    else if(spReturn==="winMenu"&&typeof renderMenuStandings==="function")renderMenuStandings();
    else if(spReturn==="winWait"&&typeof renderLobby==="function")renderLobby();
  }
}
function openCoCreate(){
  if(typeof winOpen!=="undefined"&&winOpen&&winOpen!=="winCoCreate")coReturn=winOpen;
  else if(joined&&matchState==="playing")coReturn="game";
  else if(typeof winOpen==="undefined"||!winOpen)coReturn=joined?"game":"winWait";
  if(coReturn==="game"&&joined&&matchState==="playing"){paused=true;stopMusic();}
  showWin("winCoCreate");
  coRender();coMsg("");
  if(!coLoaded||Date.now()-coLastFetch>60000)coFetch(false); /* 剛抓過就用現有清單，開視窗不卡；按↻可強制更新 */
}
function closeCoCreate(){
  if(coReturn==="game"){
    hideWin();paused=false;
    if(musicOn)startMusic();
    if(typeof updateHUD==="function")updateHUD(true);
  }else{
    showWin(coReturn||"winWait");
    if(coReturn==="winMenu"&&typeof renderMenuStandings==="function")renderMenuStandings();
    else if(coReturn==="winWait"&&typeof renderLobby==="function")renderLobby();
  }
  coUpdateLobby();
}
/* 共創視窗按鈕與事件（事件委派：投票/採納/排行榜跳轉/分類篩選） */
["coLobbyBtn","coBtnWait","coBtnMenu","coBtnSettle","coBtn"].forEach(function(id){
  var el=document.getElementById(id);
  if(el)el.addEventListener("click",function(){openCoCreate();});});
["spLobbyBtn","spBtn","spFromCo"].forEach(function(id){
  var el=document.getElementById(id);
  if(el)el.addEventListener("click",function(){openSponsor();});});
(function(){
  var closeBtn=document.getElementById("closeCoCreate");
  if(closeBtn)closeBtn.addEventListener("click",closeCoCreate);
  var refreshBtn=document.getElementById("coRefresh");
  if(refreshBtn)refreshBtn.addEventListener("click",function(){coFetch(false);});
  var copyBtn=document.getElementById("coCopy");
  if(copyBtn)copyBtn.addEventListener("click",coCopyHot);
  var spClose=document.getElementById("closeSponsor");
  if(spClose)spClose.addEventListener("click",closeSponsor);
  var spRef=document.getElementById("spRefresh");
  if(spRef)spRef.addEventListener("click",function(){coFetch(false);});
  var spCopy=document.getElementById("spCopyLink");
  if(spCopy)spCopy.addEventListener("click",spCopyLink);
  var spToCo=document.getElementById("spToCo");
  if(spToCo)spToCo.addEventListener("click",function(){openCoCreate();});
  var spTiers=document.getElementById("spTiers");
  if(spTiers)spTiers.addEventListener("click",function(e){
    var b=e.target.closest?e.target.closest("[data-sponsor]"):null;
    if(b)coSponsor(b.getAttribute("data-sponsor"));});
  var submitBtn=document.getElementById("coSubmit");
  if(submitBtn)submitBtn.addEventListener("click",coSubmit);
  var titleEl=document.getElementById("coTitle");
  if(titleEl)titleEl.addEventListener("keydown",function(e){
    if(e.key==="Enter"){e.preventDefault();coSubmit();}});
  var adminBtn=document.getElementById("coAdminBtn");
  if(adminBtn)adminBtn.addEventListener("click",coAdminLogin);
  var adminInput=document.getElementById("coAdminCode");
  if(adminInput)adminInput.addEventListener("keydown",function(e){
    if(e.key==="Enter"){e.preventDefault();coAdminLogin();}});
  var catBox=document.getElementById("coCatChips");
  if(catBox)catBox.addEventListener("click",function(e){
    var b=e.target.closest?e.target.closest("[data-cat]"):null;
    if(b){coCat=b.getAttribute("data-cat");coRenderChips();}});
  var filterBox=document.getElementById("coFilterChips");
  if(filterBox)filterBox.addEventListener("click",function(e){
    var b=e.target.closest?e.target.closest("[data-filter]"):null;
    if(b){coFilter=b.getAttribute("data-filter");coRender();}});
  var sortBox=document.getElementById("coSortChips");
  if(sortBox)sortBox.addEventListener("click",function(e){
    var b=e.target.closest?e.target.closest("[data-sort]"):null;
    if(b){coSort=b.getAttribute("data-sort");coRender();}});
  var board=document.getElementById("coBoard");
  if(board)board.addEventListener("click",function(e){
    var b=e.target.closest?e.target.closest("[data-jump]"):null;if(!b)return;
    coFilter="all";coSort="hot";coRender();
    var card=document.getElementById("co-card-"+b.getAttribute("data-jump"));
    if(card){card.scrollIntoView({behavior:"smooth",block:"center"});
      card.classList.add("flash");
      setTimeout(function(){card.classList.remove("flash");},1800);}});
  var list=document.getElementById("coList");
  if(list)list.addEventListener("click",function(e){
    if(!e.target.closest)return;
    var pv=e.target.closest("[data-paid]");
    if(pv){var pp=pv.getAttribute("data-paid").split(":");coPaidVote(pp[0],pp[1]);return;}
    var v=e.target.closest("[data-vote]");
    if(v){coVote(v.getAttribute("data-vote"));return;}
    var a=e.target.closest("[data-adopt]");
    if(a){var parts=a.getAttribute("data-adopt").split(":");
      coAdopt(parts[0],parts[1]);}});
  /* 開遊戲後背景載入一次（大廳按鈕顯示建議數與熱門第一名）；面板開著時每45秒自動更新 */
  setTimeout(function(){coFetch(true);},20000); /* 背景載入延後：先進遊戲不卡，之後大廳顯示熱門 */
  setInterval(function(){
    if(!document.hidden&&typeof winOpen!=="undefined"&&(winOpen==="winCoCreate"||winOpen==="winSponsor"))coFetch(true);
  },90000);
  window.addEventListener("online",function(){
    if(coPending.length)coFetch(true);});
  if(/sponsor|paidvote/i.test(location.hash||"")){ /* 贊助連結直達：開場動畫結束後自動開贊助頁 */
    var spTries=0,spIv=setInterval(function(){
      spTries++;
      if(window.__introClosed||spTries>60){clearInterval(spIv);openSponsor();}
    },500);}
})();


function levelCap(u){return isHumanUnit(u)?MAX_LEVEL:BOT_MAX_LEVEL;} /* 真人100級、電腦100級 */
function progLabel(u){return "Lv."+clamp(Math.floor(Number(u.level)||1),1,levelCap(u));} /* 名字旁/視窗只顯示等級 */
function progTotal(p){return clamp(Math.floor(Number(p.level)||1),1,isHumanUnit(p)?MAX_LEVEL:BOT_MAX_LEVEL)-1;} /* 總進度＝等級-1 */
function setProgTotal(u,total){total=Math.max(0,Math.round(total));
  u.rebirth=0;u.loop=0; /* 不再有1轉和循環 */
  u.level=clamp(total+1,1,levelCap(u));
  u.xp=0;}
function computeWorldPower(){WORLD_POWER=1;} /* 怪物/城堡/BOSS/城堡守護者固定強度，永遠不再改變（不隨等級/轉生放大） */
function xpScale(){return 1;}
/* ===== 全場平均等級：電腦衝刺100級，怪物/BOSS/城門/內城門/反王肯恩/警衛隨全場等級固定不變 =====
   FIELD_T=三十人平均總進度（電腦=等級-1，真人=(循環+轉數)*99+等級-1）；每1.5秒檢查一次，
   變化夠大才等比例放大血量（保留血量比例）、攻擊與經驗，不每幀重算（降低LAG）。 */
var FIELD_T=0,FIELD_APPLIED_T=0,fieldTimer=0,matchFirst100=false;
function fieldSq(){return Math.sqrt(Math.max(0,FIELD_T));}
function fieldHpScale(){return 1;}   /* 固定：怪物/BOSS/警衛血量不變 */
function fieldDmgScale(){return 1;}  /* 固定：怪物/BOSS/守護者攻擊不變 */
function fieldXpScale(){return 1;}
function fieldGateScale(){return 1;} /* 固定：城門/守護塔/守護者血量不變 */
function computeFieldT(){if(!units.length)return 0;var s2=0;
  for(var i=0;i<units.length;i++)s2+=progTotal(units[i]);return s2/units.length;}
function applyFieldScale(){
  FIELD_APPLIED_T=FIELD_T;
  var hpS=1,dmgS=1,xpS=1,gateS=1; /* 怪物/BOSS/城堡守護者保持原等級與原強度，永遠不再升級、不隨任何同步放大 */
  for(var i=0;i<monsters.length;i++){var m=monsters[i];if(!m.baseHp)continue;
    var nm=Math.round(m.baseHp*hpS);
    if(nm!==m.maxHp){if(m.alive&&m.maxHp>0)m.hp*=nm/m.maxHp;m.maxHp=nm;}
    m.dmg=Math.round(m.baseDmg*dmgS);m.xp=Math.round(m.baseXp*xpS);}
  var ng=GATE_MAX;
  if(!gateBroken&&GATE_MAX>0)gateHp*=ng/GATE_MAX;GATE_MAX=ng;
  var ni=INNER_MAX;
  if(!innerBroken&&INNER_MAX>0)innerHp*=ni/INNER_MAX;INNER_MAX=ni;
  var nk=Math.round(3200*gateS);
  if(KING.alive&&KING.maxHp>0)KING.hp*=nk/KING.maxHp;
  KING_MAX=nk;KING.maxHp=nk;
  if(typeof TOWER_MAX!=="undefined"&&typeof crownDropped!=="undefined"){var nt=Math.round(2400*gateS); /* 守護塔血量固定不變（王冠已掉落不回血） */
    if(!crownDropped&&TOWER_MAX>0)towerHp*=nt/TOWER_MAX;TOWER_MAX=nt;}
  if(typeof WITCH!=="undefined"){var nw=Math.round(1500*gateS); /* 魔女賽尼斯血量固定不變 */
    if(WITCH.alive&&WITCH.maxHp>0)WITCH.hp*=nw/WITCH.maxHp;
    WITCH_MAX=nw;WITCH.maxHp=nw;}
  for(var gi=0;gi<WALL_GUARDS.length;gi++){var g=WALL_GUARDS[gi];
    var gm=Math.round(580*hpS);
    if(gm!==g.maxHp){if(g.alive&&g.maxHp>0)g.hp*=gm/g.maxHp;g.maxHp=gm;}}
}
function fieldTick(dt){fieldTimer-=dt;if(fieldTimer>0)return;fieldTimer=1.5;
  FIELD_T=computeFieldT();
  if(Math.abs(FIELD_T-FIELD_APPLIED_T)>=3)applyFieldScale(); /* 與上次套用值比，累積變化夠大才放大 */}
/* ===== 金幣：打怪/BOSS/殺人掉落，地上金幣自動飛向擊殺者撿起，跨輪保留並存入本機，電腦也會累積 ===== */
var coinDrops=[];
function gainGold(u,amount,label){ 
  if(!u||!u.cls)return 0;
  /* 真人玩家金幣率 2 倍（金幣祝福被動再 +50%）；🎁 VIP/VVIP專屬獎勵金幣加成再疊加；電腦維持原倍率 */
  var vipGoldPct=isHumanUnit(u)?vipRewards(u).goldPct:0;
  amount=Math.max(1,Math.round(amount*(isHumanUnit(u)?2:1)*(hasSkill(u,"goldLuck")?1.5:1)*(1+vipGoldPct/100)));
  u.gold=(u.gold||0)+amount;
  if(u.isPlayer&&joined){
    addFloater(u.x,u.y,"🪙 +"+amount+" 金幣（真人2倍"+(vipGoldPct?"＋VIP獎勵"+vipGoldPct+"%":"")+"，共 "+u.gold+"）","#ffd75e",15,30);
    if(amount>=200)feed("🪙 "+(label||"獲得金幣")+" +"+amount+" 金幣（真人玩家金幣 2 倍）！目前共 "+u.gold+" 金幣 — 到商店只有抽獎箱（神武只有商城現金賣、永久）（金幣跨輪保留；血盟總金幣達8000 會自動集資買盟屋）");
  }
  saveProgress(false); /* 節流存檔，關掉頁面再回來金幣也在 */
  checkAutoClanHouse(u.faction); /* 血盟全體成員總金幣達8000：立即自動集資購買盟屋，不用手動買 */
  return amount;
}
function castleTaxRatePct(){return Math.round(castleTaxRate*100);}
function castleTaxFor(u,price){ /* 商店稅：有血盟奪城才收、奪城血盟自己免稅；🎁 VVIP與VIP10免稅、VIP5起半價；含稅價多付的部分進城堡金庫 */
  if(crownHolder<0||!u||u.faction===crownHolder||castleTaxRate<=0)return 0;
  if(unitVvip(u)||unitVipLv(u)>=10)return 0;
  var tax=Math.max(1,Math.round(price*castleTaxRate));
  return unitVipLv(u)>=5?Math.max(1,Math.round(tax/2)):tax;}
function castleTaxText(){
  if(crownHolder<0)return "🏰 城堡稅收：尚無血盟奪城 — 奪下亞丁城後開始收稅（商店含稅＋六村稅收進金庫，每30秒分給奪城血盟、君主雙份，稅率預設10%）";
  return "🏰 城堡稅收："+FACTIONS[crownHolder].icon+" "+FACTIONS[crownHolder].name+"持有亞丁城 · 稅率 "+castleTaxRatePct()+"% · 城堡金庫 🪙"+castleTreasury+" · 本輪累計稅收 🪙"+castleTaxTotal[crownHolder]+"（商店含稅＋六村稅收，每30秒分給全血盟、君主雙份，自己血盟買東西免稅）";}
function addCastleTax(amount){
  if(amount<=0||crownHolder<0)return;
  castleTreasury+=amount;castleTaxTotal[crownHolder]+=amount;}
function payoutCastleTax(holder,reason){ /* 金庫結算分給持冠血盟全員，君主雙份；連線客戶端只顯示、房主結算後同步金幣 */
  if(holder<0||castleTreasury<=0){if(holder>=0)castleTreasury=0;return 0;}
  if(typeof netRole!=="undefined"&&netRole==="client")return 0;
  var total=castleTreasury;castleTreasury=0;
  var members=units.filter(function(u){return u.faction===holder;});
  if(!members.length)return total;
  var prince=princeOf(holder);
  var shares=members.length+(prince?1:0);
  var per=Math.floor(total/shares),rem=total-per*shares,myShare=0;
  members.forEach(function(u){
    var amt=per+(u===prince?per:0);
    if(rem>0){amt+=1;rem--;}
    u.gold=(u.gold||0)+amt;
    if(u.isPlayer&&joined){myShare=amt;
      addFloater(u.x,u.y,"🏰 城堡稅收 +"+amt+" 金幣","#ffd75e",16,44);
      burst(u.x,u.y,"#ffd75e",16,150,{vz:160});}
  });
  if(joined&&player&&player.faction===holder)
    feed("🏰 城堡稅收結算（"+reason+"）："+FACTIONS[holder].name+"金庫 "+total+" 金幣分給全血盟（君主雙份），你分到 "+myShare+" 金幣，目前共 "+(player.gold||0)+" 金幣");
  else if(joined)
    feed("🏰 城堡稅收結算（"+reason+"）："+FACTIONS[holder].name+"金庫 "+total+" 金幣分給奪城血盟全員（君主雙份）");
  saveProgress(true);updateHUD(true);
  if(typeof checkAutoClanHouse==="function")checkAutoClanHouse(holder);
  if(typeof renderTaxPanel==="function")renderTaxPanel();
  return total;}
function castleTaxTick(dt){ /* 持冠期間每30秒：收六村稅收＋金庫結算分紅（攻城與攻城結束後雙城對戰都收） */
  if(typeof netRole!=="undefined"&&netRole==="client")return;
  if(matchState!=="playing"||crownHolder<0)return;
  castleTaxTimer-=dt;if(castleTaxTimer>0)return;castleTaxTimer=30;
  var villageTax=Math.round(45*castleTaxRate/0.10); /* 六村稅收：稅率10%時每30秒45金幣，稅率越高收越多、0%不收 */
  if(villageTax>0)addCastleTax(villageTax);
  payoutCastleTax(crownHolder,"每30秒結算"+(villageTax>0?"・含六村稅收"+villageTax:""));}
function canSetCastleTax(){return !!(joined&&player&&crownHolder>=0&&player.faction===crownHolder&&player.cls==="prince");}
function setCastleTaxRate(rate,byUnit){
  var snap=CASTLE_TAX_RATES[0];
  CASTLE_TAX_RATES.forEach(function(r){if(Math.abs(r-rate)<Math.abs(snap-rate))snap=r;});
  if(snap===castleTaxRate){renderTaxPanel();return;}
  castleTaxRate=snap;
  if(crownHolder>=0)feed("🏰 城堡稅率調整："+FACTIONS[crownHolder].name+"君主"+(byUnit?"「"+byUnit.name+"」":"")+"把亞丁城稅率調為 "+castleTaxRatePct()+"% — 其他血盟商店買抽獎箱付含稅價、六村稅收照稅率收進金庫，每30秒分給奪城血盟（自己血盟免稅）");
  if(typeof netRole!=="undefined"&&netRole==="host"&&typeof netBroadcast==="function")netBroadcast();
  renderTaxPanel();updateHUD(true);}
function renderTaxPanel(){
  var el=$("taxPanel");if(!el)return;
  var mine=canSetCastleTax();
  var sig=crownHolder+"|"+castleTaxRate+"|"+castleTreasury+"|"+(crownHolder>=0?castleTaxTotal[crownHolder]:0)+"|"+(mine?1:0)+"|"+(player?player.faction:-1);
  if(el._sig===sig)return;el._sig=sig;
  var btns=CASTLE_TAX_RATES.map(function(r){
    return '<button type="button" class="taxRateBtn'+(r===castleTaxRate?" sel":"")+'" data-taxrate="'+r+'"'+(mine?"":" disabled")+">"+Math.round(r*100)+"%</button>";}).join("");
  el.innerHTML='<div class="taxTitle">🏰 城堡稅收</div><div class="taxInfo">'+castleTaxText()+
    (crownHolder<0?"<br>奪城後稅率預設 10%，奪城血盟君主可在這裡調稅率。":
     mine?"<br>👑 你是奪城血盟君主：點下方稅率立即調整（0% 不收稅、20% 收最多）。":
     (joined&&player&&player.faction===crownHolder?"<br>你是奪城血盟成員：稅收每30秒自動分給你（君主雙份），稅率由君主調整。":
      "<br>稅率由奪城血盟君主調整；你買抽獎箱的含稅價會進對方金庫，奪回城堡就換你的血盟收稅。"))+
    '</div><div class="taxBtns">'+btns+"</div>";
}
(function(){var tp=$("taxPanel");if(!tp)return;
  tp.addEventListener("click",function(e){
    var b=e.target&&e.target.closest?e.target.closest("[data-taxrate]"):null;
    if(!b||b.disabled||!canSetCastleTax())return;
    var rate=parseFloat(b.getAttribute("data-taxrate"));
    if(typeof netRole!=="undefined"&&netRole==="client"){netSend({t:"tax",rate:rate});feed("🏰 已送出調整城堡稅率為 "+Math.round(rate*100)+"%（房主驗證君主身分後生效）");}
    else setCastleTaxRate(rate,player);
  });})();
function dropCoins(src,x,y,amount,label){ /* 掉落金幣：地上發光金幣自動撿起（飛向擊殺者） */
  if(!src||!src.cls||netRole==="client")return; /* 連線時由房主決定金幣並同步 */
  if(src.bGold>0)amount*=1.3; /* 🪙財運亨通：金幣+30% */
  if(coinDrops.length>140){var old=coinDrops.shift();if(old)gainGold(old.owner,old.amount,old.label);}
  coinDrops.push({x:x+rand(-24,24),y:y+rand(-16,16),amount:Math.max(1,Math.round(amount)),owner:src,label:label||"",t:0});
}
function updateCoinDrops(dt){
  for(var i=coinDrops.length-1;i>=0;i--){
    var c=coinDrops[i];c.t+=dt;
    var o=c.owner;
    if(!o||c.t>2.4){if(o)gainGold(o,c.amount,c.label);coinDrops.splice(i,1);continue;}
    var dx=o.x-c.x,dy=o.y-c.y,d=Math.hypot(dx,dy);
    if(d<48){gainGold(o,c.amount,c.label);
      burst(o.x,o.y,"#ffd75e",8,90,{vz:130,r:3.6});
      coinDrops.splice(i,1);continue;}
    var spd=260+c.t*900; /* 磁吸加速飛向擊殺者，自動撿起 */
    c.x+=dx/d*spd*dt;c.y+=dy/d*spd*dt;
  }
}
function drawCoinDrop(c,now){
  var p=iso(c.x,c.y),bob=Math.sin(now*6+c.x)*3;
  ctx.save();ctx.globalCompositeOperation="lighter";
  ctx.drawImage(glowSprite("gold"),p.x-30,p.y-34+bob,60,44);ctx.restore();
  ctx.fillStyle="#b87714";ctx.strokeStyle="#ffe9a8";ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(p.x,p.y-14+bob,11,13,0,0,7);ctx.fill();ctx.stroke();
  ctx.fillStyle="#fff7cc";ctx.font="900 12px sans-serif";ctx.textAlign="center";
  ctx.fillText("金",p.x,p.y-10+bob);
  if(c.amount>=100){var ls=labelScale();
    ctx.font="900 "+Math.round(12*ls)+"px 'Noto Sans TC',sans-serif";
    ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=2.6;
    ctx.strokeText("🪙"+c.amount,p.x,p.y-36+bob);
    ctx.fillStyle="#ffd75e";ctx.fillText("🪙"+c.amount,p.x,p.y-36+bob);}
}
/* ===== 商店：道具／裝備箱／學技能／盟屋（村莊與亞丁城鎮商店 NPC、商店分頁共用） ===== */
var GOD_WEAPON_CASH_PRICE=300; /* 神武售價：儲值現金 NT$300（商城限定，遊戲金幣不能買） */
var SHOP_ITEMS=[ /* 商店只有抽獎箱；神武只有商城用儲值現金賣（永久），商店/抽獎箱都沒有神武 */
 {id:"god_weapon",slot:"weapon",group:"🌌 神武（商城限定・只能用儲值現金購買・永久）",icon:"🌌",name:"神武（永久）",price:GOD_WEAPON_CASH_PRICE,desc:"依職業的神話武器，現金購買後永久保留：下一輪循環一般裝備消失、神武自動穿回，不掉落、不爆掉｜只能用儲值現金 NT$300 購買，遊戲金幣不能買｜買商城的玩家得永久👑VVIP稱號"},
 {id:"box1",group:"🎁 抽獎箱（商店只有抽獎箱，壓住連點連抽）",icon:"🎁",name:"精良抽獎箱",price:250,desc:"隨機抽：優秀～稀有裝備（盔甲/副手/飾品）／技能書／藥水／強化；不含神武"},
 {id:"box2",group:"🎁 抽獎箱（商店只有抽獎箱，壓住連點連抽）",icon:"🎁",name:"稀有抽獎箱",price:700,desc:"隨機抽：稀有～史詩裝備（盔甲/副手/飾品）／技能書／藥水／強化；不含神武"},
 {id:"box3",group:"🎁 抽獎箱（商店只有抽獎箱，壓住連點連抽）",icon:"🎁",name:"傳說抽獎箱",price:1600,desc:"隨機抽：史詩～傳說裝備（盔甲/副手/飾品）／技能書／藥水／強化；不含神武"},
 {id:"box4",group:"🎁 抽獎箱（商店只有抽獎箱，壓住連點連抽）",icon:"🌌",name:"神話抽獎箱",price:4000,desc:"隨機抽：史詩～傳說裝備、低機率神話裝備（盔甲/副手/飾品）／技能書／藥水／強化；不含神武，神武只有商城現金賣"},
];
function shopItemById(id){if(id==="scroll")return null; /* 商店只有抽獎箱：舊強化卷軸商品已下架 */
  for(var i=0;i<SHOP_ITEMS.length;i++)if(SHOP_ITEMS[i].id===id)return SHOP_ITEMS[i];return null;}
function makeShopItem(u,minQ,maxQ){ /* 商店裝備箱：依職業、優先補最弱部位，保證比身上好 */
  var weakest=null,ws=1e12;
  var boxSlots=EQUIP_SLOTS.filter(function(sl){return sl.key!=="weapon";}); /* 抽獎箱不含神武/武器：神武只有商城現金賣 */
  boxSlots.forEach(function(sl){var it=u.equip[sl.key];
    var sc=it?it.score:-1;if(sc<ws){ws=sc;weakest=sl.key;}});
  var slot=Math.random()<.62?weakest:boxSlots[Math.floor(Math.random()*boxSlots.length)].key; /* 抽獎箱：保留隨機 */
  var quality=(maxQ>=5)?(Math.random()<.18?5:(Math.random()<.55?4:3)) /* 神話箱：神話機率低 */
:minQ+Math.floor(Math.random()*(maxQ-minQ+1));
var score=Math.round(46+u.level*1.1+(u.rebirth||0)*9+(u.loop||0)*14+quality*26+(quality>=5?70:0)+boxRand(0,18));
  var cur=u.equip[slot];
  if(cur&&score<=cur.score)score=cur.score+12+Math.floor(boxRand(0,10));
  var tier=quality>=5?5:clamp(Math.floor(quality*1.1)+Math.floor((u.rebirth||0)/25),0,4); /* 神話品質用神話專屬名稱 */
  var base=(slot==="weapon"||slot==="offhand")?ITEM_NAMES[slot][u.cls][tier]:ITEM_NAMES[slot][tier];
  var item={slot:slot,quality:quality,score:score,enhance:startEnhanceFor(slot),baseName:base,
    name:QUALITIES[quality].prefix+base,
    icon:(slot==="weapon"||slot==="offhand")?ITEM_ICONS[slot][u.cls]:ITEM_ICONS[slot],
    clsReq:(slot==="weapon"||slot==="offhand")?u.cls:null,atk:0,def:0,hp:0};
  if(slot==="weapon")item.atk=score*.0012;
else if(slot==="armor"){item.def=score*.0009;item.hp=Math.round(score*1.2);}
else if(slot==="offhand"){item.def=score*.0006;item.hp=Math.round(score*.6);item.atk=score*.0004;}
else{item.atk=score*.0006;item.def=score*.0004;item.hp=Math.round(score*.8);}
if(quality>=5){item.atk*=1.45;item.def*=1.45;item.hp=Math.round(item.hp*1.45);} /* 🐉世界王能力最強 */
return applyStartEnhance(applyFixedItemBonus(item)); /* 抽獎箱裝備附加固定能力值＋武器+7／防具+6起步 */
}
function makeGodItem(u,slot){ /* 商店神武/神裝/神副手/神飾品：必出神話品質、依職業、保證比身上強、保留原強化等級 */
  var label={weapon:"神武",armor:"神裝",offhand:"神副手",accessory:"神飾品"}[slot]||"神裝";
  var tier=5,base=(slot==="weapon"||slot==="offhand")?ITEM_NAMES[slot][u.cls][tier]:ITEM_NAMES[slot][tier];
  var cur=u.equip[slot];
  var score=Math.round(360+(u.level||1)*1.2+12); /* 神武分數固定 */
  if(cur&&score<=cur.score)score=cur.score+40+8; /* 固定+48，連買每次固定更強 */ /* 連點連買每次都更強，不白花金幣 */
  var item={slot:slot,quality:5,score:score,enhance:startEnhanceFor(slot),baseName:label+"·"+base,
    name:label+"·"+base,icon:(slot==="weapon"||slot==="offhand")?ITEM_ICONS[slot][u.cls]:ITEM_ICONS[slot],
    clsReq:(slot==="weapon"||slot==="offhand")?u.cls:null,atk:0,def:0,hp:0,god:true};
  if(slot==="weapon")item.atk=score*.0012;
  else if(slot==="armor"){item.def=score*.0009;item.hp=Math.round(score*1.2);}
  else if(slot==="offhand"){item.def=score*.0006;item.hp=Math.round(score*.6);item.atk=score*.0004;}
  else{item.atk=score*.0006;item.def=score*.0004;item.hp=Math.round(score*.8);}
  item.atk*=1.8;item.def*=1.8;item.hp=Math.round(item.hp*1.8); /* 神級能力最強（高於神話箱） */
  applyStartEnhance(item);
  if(cur&&(cur.enhance||0)>(item.enhance||0)){var d=cur.enhance-item.enhance; /* 保留原強化等級與對應屬性 */
    item.enhance=cur.enhance;
    item.atk+=(slot==="weapon"?.012:slot==="accessory"?.008:slot==="offhand"?.006:.004)*d;
    item.def+=(slot==="armor"?.008:slot==="offhand"?.006:slot==="accessory"?.005:.003)*d;
    item.hp+=Math.round((slot==="armor"?18:slot==="accessory"?12:slot==="offhand"?10:6)*d);
    item.score+=3*d;}
  return applyFixedItemBonus(item); /* 神武附加固定能力值（神話3條） */
}
function applyEnhance(u,slot){ /* 強化卷軸：+1（最高+100，每升1級固定成功間隔變長；+7後失敗固定累積會爆掉） */
  var cur=u.equip[slot];
  if(!cur||(cur.enhance||0)>=MAX_ENHANCE)return false;
  if(!fixedChance(u,"enhance:"+slot,enhanceRate(cur.enhance||0))){ /* 強化成功固定累積觸發 */
    if(rollExplode(cur.enhance||0,u,slot)){explodeEquip(u,slot);return "explode";}
    addFloater(u.x,u.y,"🔨 強化失敗 +"+(cur.enhance||0)+"（固定成功比例"+Math.round(enhanceRate(cur.enhance||0)*100)+"%）","#fca5a5",15,42);
    if(u.isPlayer)feed("🔨 強化失敗："+cur.name+" 維持 +"+(cur.enhance||0)+"（固定成功比例 "+Math.round(enhanceRate(cur.enhance||0)*100)+"%"+((cur.enhance||0)>=7?"，+7後失敗有 "+Math.round(explodeRate(cur.enhance)*100)+"% 固定累積爆掉，這次沒爆":"，+7以前+7後失敗固定累積會爆掉")+"）");
    return "fail";}
  cur.enhance=(cur.enhance||0)+1;
  var oldMax=u.maxHp;
  var atkUp=slot==="weapon"?.012:slot==="accessory"?.008:slot==="offhand"?.006:.004;
  var defUp=slot==="armor"?.008:slot==="offhand"?.006:slot==="accessory"?.005:.003;
  var hpUp=slot==="armor"?18:slot==="accessory"?12:slot==="offhand"?10:6;
  cur.atk=(cur.atk||0)+atkUp;cur.def=(cur.def||0)+defUp;
  cur.hp=Math.round((cur.hp||0)+hpUp);cur.score=(cur.score||0)+3;
  recalcStats(u);
  if(u.maxHp>oldMax)u.hp=Math.min(u.maxHp,u.hp+(u.maxHp-oldMax));
  addFloater(u.x,u.y,"🔨 強化卷軸 +"+cur.enhance+" "+cur.name,"#ffd75e",16,42);
  burst(u.x,u.y,"#ffd75e",30,210,{vz:200});
  fx({type:"ring",x:u.x,y:u.y,r:60,life:.9,color:"#ffd75e"});
  return true;
}
function buyClanHouse(u,plot,paidBy,opts){ /* 買盟屋：旗幟與名稱顯示、成員加成、每輪歸0；opts.auto=總金幣達8000自動購買 */
  if(plotOwned(plot))return false;
  opts=opts||{};
  clanHouses[plot.faction][plot.kind]=true;
  units.forEach(function(o){if(o.faction===plot.faction)recalcStats(o);});
  var where="主村亞丁城鎮"; /* 只有主村能買盟屋 */
  if(opts.auto){
    announce("🏠 "+FACTIONS[plot.faction].name+" 總金幣達8000，自動買下盟屋！",
      "全體成員總金幣 "+(opts.totalBefore||8000)+" 達到 8000 — 系統自動按比例集資扣除 "+plot.price+" 金幣買下"+where+"盟屋，不用手動買；主村盟屋不顯示血盟圖示，成員回血更快、全血盟能力加成，攻城死亡改在主村亞丁城鎮復活、按回捲直接回主村，盟屋每輪歸0！");
    feed("🏠 自動購買盟屋："+FACTIONS[plot.faction].name+" 全盟總金幣達 "+(opts.totalBefore||8000)+"（門檻 8000），自動集資扣除 "+plot.price+" 金幣買下"+where+"盟屋 — 不用手動買，立即生效：攻城死亡在亞丁城鎮復活、成員靠近盟屋快速回復、全血盟能力加成，盟屋每輪歸0");
    addBlock("自動購買盟屋",FACTIONS[plot.faction].name+" 全體成員總金幣達 "+(opts.totalBefore||8000)+"，自動集資扣除 "+plot.price+" 金幣買下"+where+"盟屋，成員盟屋範圍快速回復＋能力加成，盟屋每輪歸0",false);
  }else{
    announce("🏠 "+FACTIONS[plot.faction].name+" 買下盟屋！",
      where+"盟屋落成 — 不顯示任何血盟圖示，成員在盟屋範圍回血更快、按回捲直接回主村、全血盟能力加成；立即生效：買盟屋後攻城死亡在亞丁城鎮復活、沒買仍回自己村莊，立即生效，盟屋每輪歸0！");
    feed("🏠 "+FACTIONS[plot.faction].name+" 在"+where+"買下盟屋（"+plot.price+" 金幣"+(paidBy?"，"+paidBy:"")+"）— 成員靠近盟屋快速回血回魔，全血盟攻擊/生命/防禦加成；立即生效：攻城死亡改在主村亞丁城鎮復活、按回捲直接回主村（沒買盟屋的血盟仍回自己村莊），盟屋每輪歸0");
    addBlock("購買盟屋",FACTIONS[plot.faction].name+" 在"+where+"買下盟屋（"+plot.price+" 金幣），成員盟屋範圍快速回復＋能力加成，盟屋每輪歸0",false);
  }
  burst(plot.x,plot.y,FACTIONS[plot.faction].color,46,240,{vz:210});
  fx({type:"pillar",x:plot.x,y:plot.y,life:1.8,color:"#ffd75e"});
  saveProgress(true);
  return true;
}
/* ===== 血盟總金幣達8000自動購買盟屋 =====
   同一血盟全體成員金幣總額 >= 8000 且還有未買的盟屋時，立即自動按各成員金幣比例集資
   扣除盟屋價格（亞丁城鎮盟屋 8000）並公告，不用手動買；
   手動購買保留。兩間都買齊後不再觸發。連線時由房主判定並同步盟屋與金幣。 */
var AUTO_HOUSE_TOTAL=8000 /* 六組共30人：總金幣達8000自動買盟屋 */,autoHouseChecking={};
function clanGoldTotal(f){return units.filter(function(o){return o.faction===f;})
  .reduce(function(a,o){return a+(o.gold||0);},0);}
function checkAutoClanHouse(f){
  if(netRole==="client"||autoHouseChecking[f]||f<0||f>=FACTIONS.length)return false;
  if(clanHouseCount(f)>=1)return false; /* 主村盟屋已買 */
  var members=units.filter(function(o){return o.faction===f;});
  if(members.length<teamSize(f))return false;
  var total=members.reduce(function(a,o){return a+(o.gold||0);},0);
  if(total<AUTO_HOUSE_TOTAL)return false;
  var plot=null;
  CLAN_PLOTS.forEach(function(pl){
    if(pl.faction===f&&!plotOwned(pl)&&(!plot||pl.price<plot.price))plot=pl;});
  if(!plot)return false;
  autoHouseChecking[f]=true;
  try{
    var shares=members.map(function(o){
      return{o:o,take:Math.min(o.gold||0,Math.floor(plot.price*(o.gold||0)/total))};});
    var remain=plot.price-shares.reduce(function(a,x){return a+x.take;},0);
    shares.sort(function(a,b){return (b.o.gold||0)-(a.o.gold||0);});
    while(remain>0){
      var progressed=false;
      for(var i=0;i<shares.length&&remain>0;i++){
        if(shares[i].take<(shares[i].o.gold||0)){shares[i].take++;remain--;progressed=true;}
      }
      if(!progressed)break;
    }
    if(remain>0)return false;
    shares.forEach(function(x){x.o.gold=(x.o.gold||0)-x.take;});
    buyClanHouse(princeOf(f)||members[0],plot,"全血盟總金幣達 "+total+" 自動集資",
      {auto:true,totalBefore:total});
    updateHUD(true);
    return true;
  }finally{autoHouseChecking[f]=false;}
}
function checkAutoClanHouses(){FACTIONS.forEach(function(f,fi){checkAutoClanHouse(fi);});}
function buyItem(u,id,opts){ /* 商店購買（玩家/電腦/遠端真人共用）；opts.remotePotion=遠端真人藥水只扣金幣 */
  opts=opts||{};
  if(!u||!u.cls)return{ok:false,msg:"找不到角色"};
  u.gold=u.gold||0;u.skills=u.skills||[];
  function pay(price){var tax=castleTaxFor(u,price),total=price+tax; /* 城堡稅收：含稅價，稅金進奪城血盟金庫 */
    if(u.gold<total)return false;u.gold-=total;
    if(tax>0){addCastleTax(tax);
      if(u.isPlayer)feed("🏰 城堡稅收："+FACTIONS[crownHolder].name+"持有亞丁城、稅率"+castleTaxRatePct()+"%，本次多付稅金 "+tax+" 金幣進城堡金庫（每30秒分給奪城血盟）");}
    return true;}
  if(id.indexOf("skill:")===0||id.indexOf("house:")===0||
     ["god_armor","god_offhand","god_accessory","pot20","pot60","xpPotion","scroll","scroll_weapon","scroll_armor","scroll_offhand","scroll_accessory"].indexOf(id)>=0)
    return{ok:false,msg:"商店只有抽獎箱（技能書/藥水/強化改由抽獎箱隨機抽出；神武只有商城用現金買、永久保留）"};
  if(false&&id.indexOf("skill:")===0){
    var sk=skillById(id.slice(6));
    if(!sk)return{ok:false,msg:"技能不存在"};
    if(hasSkill(u,sk.id))return{ok:false,msg:"已學會「"+sk.name+"」"};
    if(sk.cls&&sk.cls!==u.cls)return{ok:false,msg:"「"+sk.name+"」是"+CLASSES[sk.cls].name+"的魔法，你的職業是"+CLASSES[u.cls].name+"，不能學（商店可切換職業分頁瀏覽）"};
    if(!pay(sk.price))return{ok:false,msg:"金幣不足（需要 "+sk.price+"，目前 "+u.gold+"）"};
    u.skills.push(sk.id);
    addFloater(u.x,u.y,"📚 學會 "+sk.icon+sk.name+"！","#e9d5ff",17,44);
    burst(u.x,u.y,"#c084fc",30,200,{vz:200});
    fx({type:"ring",x:u.x,y:u.y,r:64,life:.9,color:"#c084fc"});
    if(u.isPlayer){feed("📚 你在商店 NPC 學會新技能 "+sk.icon+"「"+sk.name+"」（"+sk.price+" 金幣）— 已進魔法欄自動施放，技能每輪歸0要重學！剩 "+u.gold+" 金幣");
      }
    else feed("📚 "+FACTIONS[u.faction].name+"「"+u.name+"」學會新技能 "+sk.icon+sk.name+"，自動施放變強");
    saveProgress(!!u.isPlayer);updateHUD(true);
    return{ok:true,msg:"學會 "+sk.name};
  }
  if(id.indexOf("house:")===0){
    var kind=id.slice(6),plot=null;
    if(kind!=="main")return{ok:false,msg:"只有主村（亞丁城鎮）能買盟屋，血盟村莊不賣盟屋"};
    CLAN_PLOTS.forEach(function(pl){if(pl.kind===kind&&pl.faction===u.faction)plot=pl;});
    if(!plot)return{ok:false,msg:"找不到盟屋空地"};
    if(plotOwned(plot))return{ok:false,msg:"盟屋已購買"};
    if(!pay(plot.price))return{ok:false,msg:"金幣不足（盟屋需要 "+plot.price+"，目前 "+u.gold+"）"};
    buyClanHouse(u,plot,u.isPlayer?"你出資":"「"+u.name+"」出資");
    updateHUD(true);
    return{ok:true,msg:"買下盟屋"};
  }
  var it=shopItemById(id);
  if(!it)return{ok:false,msg:"商品不存在"};
  if(id==="scroll"||id.indexOf("scroll_")===0){ /* 強化分武器/裝備/副手/飾品；scroll=電腦自動挑最強部位 */
    var wantSlot=id==="scroll"?null:id.slice(7);
    var bestSlot=null,bs=-1;
    if(wantSlot){
      var we=u.equip[wantSlot];
      if(!we)return{ok:false,msg:"該部位還沒有裝備（先打怪掉裝備或抽獎箱抽裝備）"};
      if((we.enhance||0)>=MAX_ENHANCE)return{ok:false,msg:"該部位已強化到 +100 滿級"};
      bestSlot=wantSlot;
    }else EQUIP_SLOTS.forEach(function(sl){var e=u.equip[sl.key];
      if(e&&(e.enhance||0)<MAX_ENHANCE&&e.score>bs){bs=e.score;bestSlot=sl.key;}});
    if(!bestSlot)return{ok:false,msg:"沒有可強化的裝備（先打怪掉裝備或抽獎箱抽裝備）"};
    if(!pay(it.price))return{ok:false,msg:"金幣不足（需要 "+(it.price+castleTaxFor(u,it.price))+(castleTaxFor(u,it.price)>0?"（含城堡稅"+castleTaxFor(u,it.price)+"）":"")+"，目前 "+u.gold+"）"};
    var enhRes=applyEnhance(u,bestSlot);
    if(u.isPlayer&&enhRes!==false&&enhRes!=="explode"&&u.equip[bestSlot])feed("🔨 使用強化卷軸（"+it.price+" 金幣）："+u.equip[bestSlot].icon+u.equip[bestSlot].name+(enhRes==="fail"?" 強化失敗維持":" 強化到")+" +"+u.equip[bestSlot].enhance+" / +100，剩 "+u.gold+" 金幣");
  }else if(id==="pot20"||id==="pot60"){
    if(!pay(it.price))return{ok:false,msg:"金幣不足（需要 "+(it.price+castleTaxFor(u,it.price))+(castleTaxFor(u,it.price)>0?"（含城堡稅"+castleTaxFor(u,it.price)+"）":"")+"，目前 "+u.gold+"）"};
    var add=id==="pot20"?20:60;
    if(u.isPlayer&&!opts.remotePotion){potions=Math.min(999,potions+add);
      feed("🧪 買了藥水包 +"+add+" 瓶（"+it.price+" 金幣）— 目前藥水 "+potions+" 瓶，低血自動喝，剩 "+u.gold+" 金幣");}
  }else if(id==="xpPotion"){
    if(!pay(it.price))return{ok:false,msg:"金幣不足（需要 "+(it.price+castleTaxFor(u,it.price))+(castleTaxFor(u,it.price)>0?"（含城堡稅"+castleTaxFor(u,it.price)+"）":"")+"，目前 "+u.gold+"）"};
    var xpGain=Math.round((120+30*Math.sqrt(progTotal(u)))*xpScale()); /* 經驗藥水隨總進度放大（電腦100級/真人轉生同一曲線） */
    xpGain=gainXp(u,xpGain,true); /* 真人經驗 2 倍，顯示實際獲得 */
    addFloater(u.x,u.y,"✨ 經驗藥水 +"+xpGain+" 經驗","#a3e635",16,40);
    if(u.isPlayer)feed("✨ 喝下經驗藥水（"+it.price+" 金幣）+"+xpGain+" 經驗（真人 2 倍）— 目前 "+progLabel(u)+"，剩 "+u.gold+" 金幣");
  }else if(id.indexOf("god_")===0){ /* 神武（商城儲值現金）/神裝/神副手/神飾品（商店金幣）：直接購買必出神話、自動穿上 */
    if(id==="god_weapon"&&!opts.cashPaid)return{ok:false,msg:"神武只能在🏬商城用儲值現金購買，遊戲金幣不能買"};
    if(!(id==="god_weapon"&&opts.cashPaid)&&!pay(it.price))return{ok:false,msg:"金幣不足（需要 "+(it.price+castleTaxFor(u,it.price))+(castleTaxFor(u,it.price)>0?"（含城堡稅"+castleTaxFor(u,it.price)+"）":"")+"，目前 "+u.gold+"）"};
    var gitem=makeGodItem(u,it.slot);
    if(id==="god_weapon"){gitem.perm=true;gitem.cash=true;gitem.god=true;} /* 現金買的神武是永久的 */
    if(u.isPlayer)feed(id==="god_weapon"
      ?"🌌 在商城以儲值現金 NT$"+GOD_WEAPON_CASH_PRICE+" 購買【神武】獲得【神話】"+gitem.icon+gitem.name+"，自動穿上！"
      :"🌌 購買【"+it.name+"】（"+it.price+" 金幣）獲得【神話】"+gitem.icon+gitem.name+"，自動穿上！剩 "+u.gold+" 金幣");
    announce("🌌 神級裝備誕生！",FACTIONS[u.faction].name+"「"+u.name+"」"+(id==="god_weapon"?"在商城以儲值現金購買【神武】":"在商店購買【"+it.name+"】")+gitem.name+" — 神話品質、能力最強！",true);
    equipItem(u,gitem);
    if(id==="god_weapon")persistPermWeapon(u);
  }else{ /* 抽獎箱：隨機裝備/技能書/藥水/強化（不含神武） */
    if(!pay(it.price))return{ok:false,msg:"金幣不足（需要 "+(it.price+castleTaxFor(u,it.price))+(castleTaxFor(u,it.price)>0?"（含城堡稅"+castleTaxFor(u,it.price)+"）":"")+"，目前 "+u.gold+"）"};
    var roll=Math.random(); /* 抽獎箱：保留隨機抽裝備/技能書/藥水/強化 */
    if(roll<.12){ /* 抽中技能書：自己職業未學技能隨機一招 */
      var pool=LEARNABLE_SKILLS.filter(function(sk){return !hasSkill(u,sk.id)&&(!sk.cls||sk.cls===u.cls);});
      if(pool.length){var sk2=pool[Math.floor(Math.random()*pool.length)];
        u.skills.push(sk2.id);
        addFloater(u.x,u.y,"📚 抽中技能書 "+sk2.icon+sk2.name+"！","#e9d5ff",17,44);
        burst(u.x,u.y,"#c084fc",30,200,{vz:200});
        if(u.isPlayer)feed("🎁 開"+it.name+"抽中技能書 "+sk2.icon+"「"+sk2.name+"」— 已進魔法欄自動施放，剩 "+u.gold+" 金幣");
        saveProgress(!!u.isPlayer);updateHUD(true);return{ok:true,msg:"抽中技能書 "+sk2.name};}}
    else if(roll<.21){ /* 抽中藥水 */
      if(u.isPlayer&&!opts.remotePotion)potions=Math.min(999,potions+20);
      addFloater(u.x,u.y,"🧪 抽中藥水包 +20瓶！","#fca5a5",16,42);
      if(u.isPlayer)feed("🎁 開"+it.name+"抽中藥水包 +20 瓶 — 目前藥水 "+potions+" 瓶，剩 "+u.gold+" 金幣");
      saveProgress(!!u.isPlayer);updateHUD(true);return{ok:true,msg:"抽中藥水包"};}
    else if(roll<.30){ /* 抽中強化：隨機已穿部位 +1（永久神武也可強化、不爆） */
      var eqSlots=EQUIP_SLOTS.map(function(sl){return sl.key;}).filter(function(k){
        return u.equip[k]&&(u.equip[k].enhance||0)<MAX_ENHANCE;});
      if(eqSlots.length){var es=eqSlots[Math.floor(Math.random()*eqSlots.length)];
        var curE=u.equip[es];curE.enhance=(curE.enhance||0)+1;
        curE.atk=(curE.atk||0)+(es==="weapon"?.012:es==="accessory"?.008:es==="offhand"?.006:.004);
        curE.def=(curE.def||0)+(es==="armor"?.008:es==="offhand"?.006:es==="accessory"?.005:.003);
        curE.hp=Math.round((curE.hp||0)+(es==="armor"?18:es==="accessory"?12:es==="offhand"?10:6));
        curE.score=(curE.score||0)+3;recalcStats(u);persistPermWeapon(u);
        addFloater(u.x,u.y,"🔨 抽中強化！"+curE.name+" +"+curE.enhance,"#ffd75e",16,42);
        burst(u.x,u.y,"#ffd75e",30,210,{vz:200});
        if(u.isPlayer)feed("🎁 開"+it.name+"抽中強化："+curE.icon+curE.name+" 強化到 +"+curE.enhance+"，剩 "+u.gold+" 金幣");
        saveProgress(!!u.isPlayer);updateHUD(true);return{ok:true,msg:"抽中強化 +"+curE.enhance};}}
    var range=id==="box1"?[1,2]:id==="box2"?[2,3]:id==="box4"?[3,5]:[3,4];
    var item=makeShopItem(u,range[0],range[1]);
    if(u.isPlayer)feed("🎁 開"+it.name+"（"+it.price+" 金幣）獲得【"+QUALITIES[item.quality].name+"】"+item.icon+item.name+"，自動穿上！剩 "+u.gold+" 金幣");
if(item.quality>=5)announce("🌌 神話裝備誕生！",FACTIONS[u.faction].name+"「"+u.name+"」開出【神話】"+item.name+" — 最高品質紫金光效、能力最強！",true);
    equipItem(u,item);
  }
  saveProgress(!!u.isPlayer);updateHUD(true);
  return{ok:true,msg:"購買成功"};
}
function botShop(u){ /* 電腦商店也只有抽獎箱：累積金幣抽箱變強（裝備/技能書/藥水/強化隨機）；神武是商城現金限定，電腦不能買 */
  if(!u||u.isPlayer||u.human||netRole==="client"||!u.alive)return;
  u.gold=u.gold||0;u.skills=u.skills||[];
  var spendable=u.gold-(clanHouseCount(u.faction)<1?2000:0); /* 保留集資盟屋金幣 */
  if(spendable<=0)return;
  if(spendable>=5200&&fixedChance(u,"botBox4",.25)){buyItem(u,"box4");return;} /* 電腦買抽獎箱時機固定累積，箱內容仍隨機 */
  if(spendable>=2600&&fixedChance(u,"botBox3",.3)){buyItem(u,"box3");return;}
  if(spendable>=1100&&fixedChance(u,"botBox2",.55)){buyItem(u,"box2");return;}
  if(spendable>=400&&fixedChance(u,"botBox1",.6))buyItem(u,"box1");
}
var botShopTimer=4;
function botShopTick(dt){
  if(netRole==="client")return;
  botShopTimer-=dt;if(botShopTimer>0)return;
  var _lagShop=(typeof LAGGOV!=="undefined"&&LAGGOV.level>=2)||(typeof window.__bgBusy==="function"&&window.__bgBusy());
  botShopTimer=_lagShop?5.2:2.6; /* 修進場卡住：正卡時電腦商店降頻減量，買裝/公告/存檔不集中在同一幀 */
  for(var i=0;i<(_lagShop?2:7);i++){
    botShopTick._i=((botShopTick._i||0)+1)%Math.max(1,units.length);var u=units[botShopTick._i]; /* 電腦商店固定依序輪替檢查 */
    if(u)botShop(u);
  }
  /* 血盟全體成員總金幣達8000 自動購買盟屋（六支血盟都適用，含玩家血盟；手動買保留） */
  checkAutoClanHouses();
}
/* ===== 已學技能自動施放（進魔法欄） ===== */
function castLearned(u,sk){
  if(!u||!u.alive||u.stun>0||!sk||sk.passive)return false;
  u.skillCds=u.skillCds||{};
  if((u.skillCds[sk.id]||0)>0||u.mp<sk.mp)return false;
  var c=CLASSES[u.cls];
  function hitList(cx,cy,r){
    var hit=[];
    if(isHuntPhase()&&!dualActive())monsters.forEach(function(o){if(o.alive&&Math.hypot(o.x-cx,o.y-cy)<r)hit.push(o);});
    units.forEach(function(o){
      if(o.alive&&dualEnemyF(u.faction,o.faction)&&!inSafe(o.x,o.y)&&Math.hypot(o.x-cx,o.y-cy)<r&&
        (isHuntPhase()||zonesOpen(zoneOf(u.x,u.y),zoneOf(o.x,o.y),u)))hit.push(o);});
    if(phase===2){
      WALL_GUARDS.forEach(function(g){if(canAttackGuard(u,g)&&Math.hypot(g.x-cx,g.y-cy)<r)hit.push(g);});
      GATE_OBJS.forEach(function(o){if(!o.broken&&Math.hypot(o.x-cx,o.y-cy)<r+40)hit.push(o);});
      if(gateBroken)INNER_OBJS.forEach(function(o){if(!o.broken&&Math.hypot(o.x-cx,o.y-cy)<r+40)hit.push(o);});
      SOUTH_GATES.forEach(function(o){if(!o.broken&&Math.hypot(o.x-cx,o.y-cy)<r+40)hit.push(o);}); /* 已學範圍魔法也可打艾爾摩城三門 */
      if(innerBroken&&KING.alive&&Math.hypot(KING.x-cx,KING.y-cy)<r+30)hit.push(KING);
    if(SOUTH_INNER_OBJ.broken&&WITCH.alive&&Math.hypot(WITCH.x-cx,WITCH.y-cy)<r+30)hit.push(WITCH);
    if(innerBroken&&!crownDropped&&Math.hypot(TOWER_OBJ.x-cx,TOWER_OBJ.y-cy)<r+70)hit.push(TOWER_OBJ); /* 技能也可打守護塔掉王冠 */
    if(SOUTH_INNER_OBJ.broken&&!southCrownDropped&&Math.hypot(SOUTH_TOWER_OBJ.x-cx,SOUTH_TOWER_OBJ.y-cy)<r+70)hit.push(SOUTH_TOWER_OBJ);
    }
    return hit;
  }
  var kind=sk.kind||null;
  if(kind==="heal"||kind==="shieldHeal"||sk.id==="holyHeal"){
    var hurt=units.some(function(o){return o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction))&&o.hp<o.maxHp*.78&&dist(u,o)<270;});
    if(!hurt)return false;
  }else if(kind&&(kind.indexOf("buff")===0||kind==="allyBuff"||kind==="stealth")){
    if(inSafe(u.x,u.y))return false;
    if(!nearestFoe(u,skillReach(u,540)))return false;
    if(kind==="buffAtk"&&u.buffAtk>2.5&&!allyMissingBuff(u,"buffAtk"))return false;
    if(kind==="buffDef"&&u.buffDef>2.5&&!allyMissingBuff(u,"buffDef"))return false;
    if(kind==="buffSpeed"&&u.speedBuff>2.5&&!allyMissingBuff(u,"speedBuff"))return false;
    if(kind==="buffRegen"&&u.buffRegen>2.5&&!allyMissingBuff(u,"buffRegen"))return false;
    if(kind==="allyBuff"&&u.buffAtk>2.5&&u.buffDef>2.5)return false;
    if(kind==="stealth"&&(u.stealth||0)>1)return false;
  }else if(sk.id!=="warCry"){
    if(inSafe(u.x,u.y))return false;
    if(!nearestFoe(u,sk.id==="frostNova"?195:skillReach(u,430)))return false; /* 近戰貼身才放、魔法師1.5倍/妖精2倍射程；冰矛以自身為中心，旁邊有敵人才放 */
  }
  u.mp-=sk.mp;u.skillCds[sk.id]=sk.cd;flowCast(u); /* 已學技能同樣流暢施法、邊走邊放 */
  addFloater(u.x,u.y,sk.icon+" "+sk.name+"！","#e9d5ff",16,34);
  sfx({flameNova:"fire",frostNova:"ice",thunder:"thunder",holyHeal:"heal",warCry:"warcry"}[sk.id]||
    (kind==="heal"||kind==="shieldHeal"?"heal":kind&&(kind.indexOf("buff")===0||kind==="allyBuff"||kind==="stealth")?"buff":
     {"火":"fire","水":"ice","風":"thunder","地":"gateHit","暗":"magic","光":"heal"}[sk.element]||"magic"),
    u.x,u.y,u.isPlayer?1.05:.85); /* 已學魔法柔和音效：依屬性（火/冰/雷/地/暗/光） */
  if(sk.id==="flameNova"){
    var t=nearestFoe(u,skillReach(u,430));
    magicCircle(t.x,t.y,175,"#f97316");
    fx({type:"pillar",x:t.x,y:t.y,life:1.0,color:"#9a5a24"});
    fx({type:"ring",x:t.x,y:t.y,r:185,life:.7,color:"#9a5a24"});
    smoke(t.x,t.y,6);
    if(u.isPlayer&&typeof edgePulse==="function")edgePulse("rgba(249,115,22,.55)",.6);
    burst(t.x,t.y,"#9a5a24",38,270,{vz:210});
    hitList(t.x,t.y,175).forEach(function(o){damage(u,o,c.dmg*1.9*(u.atkMul||1),"magic");});
  }else if(sk.id==="frostNova"){
    magicCircle(u.x,u.y,195,"#2e5e8a");
    fx({type:"pillar",x:u.x,y:u.y,life:.95,color:"#2e5e8a"});
    fx({type:"ring",x:u.x,y:u.y,r:205,life:.7,color:"#2e5e8a"});
    burst(u.x,u.y,"#e0f2fe",26,240,{vz:210,r:4}); /* 冰霜爆裂 */
    if(u.isPlayer&&typeof edgePulse==="function")edgePulse("rgba(125,211,252,.5)",.55);
    burst(u.x,u.y,"#2e5e8a",36,260,{vz:200});
    hitList(u.x,u.y,195).forEach(function(o){
      damage(u,o,c.dmg*1.45*(u.atkMul||1),"magic");
      if(o.cls)o.slow=Math.max(o.slow,2.6);});
  }else if(sk.id==="thunder"){
    var foes=[],thunderR=isMelee(u)?440:440*rangeMul(u); /* 雷霆射程：魔法師1.5倍、妖精2倍；近戰須先貼身才觸發 */
    if(isHuntPhase()&&!dualActive())monsters.forEach(function(o){if(o.alive&&dist(u,o)<thunderR)foes.push(o);});
    units.forEach(function(o){
      if(o.alive&&dualEnemyF(u.faction,o.faction)&&!inSafe(o.x,o.y)&&dist(u,o)<thunderR&&
        (isHuntPhase()||zonesOpen(zoneOf(u.x,u.y),zoneOf(o.x,o.y),u)))foes.push(o);});
    foes.sort(function(a,b){return dist(u,a)-dist(u,b);});
    var from=u;
    foes.slice(0,4).forEach(function(o,i){
      lightning(from.x,from.y,o.x,o.y,"#c084fc");
      damage(u,o,c.dmg*(1.75-i*.28)*(u.atkMul||1),"bolt");
      from=o;
    });
    burst(u.x,u.y,"#c084fc",24,200,{vz:200});
  }else if(sk.id==="holyHeal"){
    units.forEach(function(o){ /* BUFF共享：全隊一起補血＋再生（雙城同邊盟友一起補） */
      if(o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction))){
        heal(o,185*(u.atkMul||1));}});shareAllyBuff(u,"buffRegen",9,0,true);
    fx({type:"ring",x:u.x,y:u.y,r:150,life:.8,color:"#2e7a44"});
  }else if(sk.id==="warCry"){
    units.forEach(function(o){ /* BUFF共享：戰吼全隊共享（雙城同邊盟友一起吃） */
      if(o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction))){
        burst(o.x,o.y,"#ffd75e",7,80,{vz:130});}});
      shareAllyBuff(u,"buffAtk",11,0,true);shareAllyBuff(u,"buffDef",8,0,true);
    fx({type:"ring",x:u.x,y:u.y,r:170,life:.8,color:"#ffd75e"});
  }else if(kind){ /* 通用魔法效果：十階/屬性/王族/騎士共用引擎，階級越高越強 */
    var col={"火":"#f97316","水":"#38bdf8","風":"#a3e635","地":"#d97706","暗":"#a855f7","光":"#fde68a","王族":"#ffd75e","騎士":"#e2e8f0"}[sk.element]||"#c084fc";
    var tier=sk.tier||1,t=nearestFoe(u,skillReach(u,470))||u;
    if(kind==="dmg"||kind==="stun"||kind==="poison"||kind==="drain"){
      lightning(u.x,u.y,t.x,t.y,col);
      burst(t.x,t.y,col,16+tier*2,190,{vz:170});
      fx({type:"ring",x:t.x,y:t.y,r:52+tier*4,life:.55,color:col});
      var dealt=damage(u,t,c.dmg*sk.power*(u.atkMul||1),"magic");
      if(kind==="stun"&&t.cls)t.stun=Math.max(t.stun||0,.7+tier*.09);
      if(kind==="poison"&&t.cls){t.poisonT=Math.max(t.poisonT||0,3+tier*.4);t.poisonDps=Math.max(t.poisonDps||0,c.dmg*.16*(1+tier*.12));t.poisonSrc=u;}
      if(kind==="drain"&&dealt>0)heal(u,dealt*.38);
    }else if(kind==="aoe"||kind==="slowAoe"){
      var R=138+tier*9;
      magicCircle(t.x,t.y,R,col);
      fx({type:"pillar",x:t.x,y:t.y,life:.85,color:col});
      fx({type:"ring",x:t.x,y:t.y,r:R+12,life:.65,color:col});
      burst(t.x,t.y,col,24+tier*3,240,{vz:190});
      hitList(t.x,t.y,R).forEach(function(o){
        damage(u,o,c.dmg*sk.power*(u.atkMul||1),"magic");
        if(kind==="slowAoe"&&o.cls)o.slow=Math.max(o.slow||0,1.6+tier*.18);});
    }else if(kind==="chain"){
      var foes2=hitList(u.x,u.y,skillReach(u,440)).sort(function(a,b){return dist(u,a)-dist(u,b);});
      var from2=u,n=Math.min(foes2.length,3+Math.floor(tier/3));
      for(var ci=0;ci<n;ci++){var o2=foes2[ci];
        lightning(from2.x,from2.y,o2.x,o2.y,col);
        damage(u,o2,c.dmg*sk.power*(1-ci*.16)*(u.atkMul||1),"bolt");from2=o2;}
      burst(u.x,u.y,col,16,170,{vz:170});
    }else if(kind==="heal"||kind==="shieldHeal"){
      units.forEach(function(o){ /* BUFF共享：治癒/守護/再生全隊共享（雙城同邊盟友一起補） */
        if(o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction))){
          heal(o,sk.power*(u.atkMul||1));}});
      if(kind==="shieldHeal")shareAllyBuff(u,"buffDef",6+tier,0,true);
      shareAllyBuff(u,"buffRegen",6+tier*.5,0,true);
      fx({type:"ring",x:u.x,y:u.y,r:145,life:.8,color:col});
    }else if(kind==="allyBuff"){
      units.forEach(function(o){ /* BUFF共享：全隊增益共享、不限距離（雙城同邊盟友一起吃） */
        if(o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction))){
          burst(o.x,o.y,col,6,75,{vz:120});}});
      shareAllyBuff(u,"buffAtk",sk.power,0,true);shareAllyBuff(u,"buffDef",sk.power*.8,0,true);
      fx({type:"ring",x:u.x,y:u.y,r:180,life:.8,color:col});
    }else if(kind==="stealth"){
      u.stealth=Math.max(u.stealth||0,3.5+tier*.45);
      applyBuffDef(u,buffDefOf("speedBuff"),5+tier*.5); /* 隱身疾風只給自己 */
      burst(u.x,u.y,col,18,150,{vz:150});
    }else{ /* buffAtk/buffDef/buffSpeed/buffRegen：BUFF全隊共享 */
      var field={buffAtk:"buffAtk",buffDef:"buffDef",buffSpeed:"speedBuff",buffRegen:"buffRegen"}[kind];
      if(field)shareAllyBuff(u,field,sk.power,320);
      burst(u.x,u.y,col,16,140,{vz:170});
      fx({type:"ring",x:u.x,y:u.y,r:130,life:.7,color:col});
    }
  }
  if(u.isPlayer){castFlash.learned[sk.id]=performance.now();
    if(netRole==="client")netSend({t:"learned",id:sk.id});}
  return true;
}
function autoLearnedSkills(u,foeNear){ /* 已學魔法自動施放（不用按）：只放自己職業的、一次最多2招＋全域冷卻0.9秒，10人不卡頓不吵 */
  if(!u||!u.alive||!u.skills||!u.skills.length)return;
  if(typeof LAGGOV!=="undefined"&&LAGGOV.level>=3&&!u.isPlayer&&player&&dist(u,player)>900)return; /* 防LAG L3：遠處電腦先普攻+BUFF，技能特效/傷害鏈留給玩家附近戰鬥 */
  if((u.learnedGcd||0)>0)return;
  var ready=[];
  for(var i=0;i<u.skills.length;i++){
    var sk=skillById(u.skills[i]);
    if(!sk||sk.passive)continue;
    if(sk.cls&&sk.cls!==u.cls)continue; /* 換職業後舊職業魔法保留但不施放 */
    if(((u.skillCds||{})[sk.id]||0)>0||u.mp<sk.mp)continue;
    var healKind=sk.kind==="heal"||sk.kind==="shieldHeal"||sk.id==="holyHeal";
    if(healKind){if(units.some(function(o){return o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction))&&o.hp<o.maxHp*.82&&dist(u,o)<300;}))ready.push({sk:sk,pri:100+(sk.tier||0)});} /* 有補血技能就幫受傷盟友補血，不只補自己 */
    else if(foeNear)ready.push({sk:sk,pri:(sk.tier||0)+(sk.kind==="allyBuff"||sk.id==="warCry"?2:0)});
  }
  if(!ready.length)return;
  ready.sort(function(a,b){return b.pri-a.pri;});
  var casted=0;
  for(var j=0;j<ready.length&&casted<2;j++){
    if(castLearned(u,ready[j].sk))casted++;
  }
  if(casted>0)u.learnedGcd=.9;
}
var pendingClass=null,repickDrawnFor=0; /* 結算時重選的下一輪職業；沒選=null 沿用上一輪 */
var POTION_START=100,POT_CD=2.5; /* 玩家一開始有 100 瓶藥水：每輪開始/中途加入補滿 100，低血自動喝（冷卻 2.5 秒），本輪內不補充 */
var cam={x:0,y:0},potions=POTION_START,autoBattle=true,autoMagic=true;
var autoMode=true; /* 自動練功圖示切換：true=自動（自己打怪攻城/半血撤退），false=手動（自己走位，靠近才自動攻擊施法喝藥） */
try{autoMode=localStorage.getItem("lineage-siege-auto-mode")!=="0";}catch(e){} /* 記住上次的手動/自動選擇 */
var GATE_MAX=2400,gateHp=GATE_MAX,gateBroken=false,gateWarn={}; /* 外城左門、右門各固定2400血，永遠不變 */
function makeGateObj(pt,side,inner,name,maxHp,faction){
  return{x:pt.x,y:pt.y,side:side,isGate:!inner,isInnerGate:!!inner,inner:!!inner,
    alive:true,broken:false,hp:maxHp,maxHp:maxHp,faction:faction,name:name};}
var GATE_OBJS=[makeGateObj(GATE_W,"w",false,"外城左門",GATE_MAX,-99),
 makeGateObj(GATE_E,"e",false,"外城右門",GATE_MAX,-99)]; /* 外城只有左側、右側兩邊城門 */
var GATE_OBJ=GATE_OBJS[0];
/* 內城門＋中庭守護塔：皇冠封印在中庭守護塔頂；
   流程：打破外城左門或右門→打破內城唯一城門→打破中庭守護塔掉皇冠可奪，不需再殺君主 */
var INNER_MAX=1800,innerHp=INNER_MAX,innerBroken=false,innerWarn={}; /* 內城一個城門固定1800血，永遠不變 */
var INNER_OBJS=[makeGateObj(INNER_S,"s",true,"內城門",INNER_MAX,-97)]; /* 北城亞丁城內城只有一個城門 */
var INNER_OBJ=INNER_OBJS[0];
/* ===== 南城艾爾摩城城門：左右外城門兩個＋內城門一個，門扇有血量、擋路、要打破才能進 =====
   賽尼斯在南城艾爾摩城守王座；要進南城先打破艾爾摩城左外城門或右外城門進庭院、再打破內城門進內城，打破南城守護塔就能拿王冠（掉王冠奪冠）。
   雙城對戰也一樣：南城城門關閉，北邊軍要打破外城門與內城門才能進去打守護塔（守方自己可自由進出），
   與北城亞丁城三門規則一致。 */
var SOUTH_GATE_OBJS=[makeGateObj(CASTLE2_GATE_W,"w",false,"艾爾摩城外城左門",GATE_MAX,-93),
 makeGateObj(CASTLE2_GATE_E,"e",false,"艾爾摩城外城右門",GATE_MAX,-93)]; /* 南城左右外城門兩個：左門西牆、右門東牆，要打破才能進 */
var SOUTH_INNER_OBJ=makeGateObj(CASTLE2_INNER_GATE,"n",true,"艾爾摩城內城門",INNER_MAX,-92); /* 南城一個內城門 */
var SOUTH_GATES=SOUTH_GATE_OBJS.concat([SOUTH_INNER_OBJ]);
SOUTH_GATES.forEach(function(o){o.south=true;o.isSouthGate=true;o.isGate=false;o.isInnerGate=false;});
function southOuterBroken(){return SOUTH_GATE_OBJS.some(function(o){return o.broken;});}
function resetSouthGates(){SOUTH_GATES.forEach(function(o){o.maxHp=o.inner?INNER_MAX:GATE_MAX;o.hp=o.maxHp;o.broken=false;o.alive=true;o.warn={};});}
function preferredGateObj(u,inner){ /* 外城分攻左門／右門兩邊（依血盟輪替）；內城只有一個城門，全軍匯集內城門 */
  var list=inner?INNER_OBJS:GATE_OBJS,idx=((u&&u.faction)||0)%list.length;
  if(list[idx]&&!list[idx].broken)return list[idx];
  return nearestGateObj(u,inner)||list[idx];}
function nearestGateObj(u,inner){var list=inner?INNER_OBJS:GATE_OBJS,best=null,bd=1e18;
  list.forEach(function(o){if(o.broken)return;var d=dist(u,o);if(d<bd){bd=d;best=o;}});return best;}
function brokenGateObj(inner){var list=inner?INNER_OBJS:GATE_OBJS;
  for(var i=0;i<list.length;i++)if(list[i].broken)return list[i];return null;}
function syncGateState(){gateBroken=GATE_OBJS.some(function(o){return o.broken;});
  innerBroken=INNER_OBJS.some(function(o){return o.broken;});
  var go=GATE_OBJS.filter(function(o){return !o.broken;}),io=INNER_OBJS.filter(function(o){return !o.broken;});
  gateHp=go.length?Math.min.apply(null,go.map(function(o){return o.hp;})):0;
  innerHp=io.length?Math.min.apply(null,io.map(function(o){return o.hp;})):0;}
function gatesPayload(){return GATE_OBJS.concat(INNER_OBJS).concat(SOUTH_GATES).map(function(o){return[Math.round(o.hp),o.broken?1:0];});} /* 北城亞丁城三門＋南城艾爾摩城三門（外城兩門＋內城一門） */
function applyGateState(arr,fg,fi){ /* 六城門狀態還原（北城亞丁城外城兩門＋內城一門、南城艾爾摩城外城兩門＋內城一門；舊八門快照對應左門/右門/內城門） */
  var all=GATE_OBJS.concat(INNER_OBJS).concat(SOUTH_GATES);
  if(Array.isArray(arr)&&arr.length>=8)arr=[arr[3],arr[1],arr[4]]; /* 舊版順序：南/東/北/西＋內南/東/北/西 */
  if(Array.isArray(arr)&&arr.length>=all.length){all.forEach(function(o,i){
    var a=arr[i]||[];o.broken=!!a[1];o.alive=!o.broken;
    o.hp=o.broken?0:clamp(Math.round(Number(a[0])||o.maxHp),1,o.maxHp);});}
  else{GATE_OBJS.forEach(function(o,i){o.broken=i===0&&!!(fg&&fg[1]);o.alive=!o.broken;
      o.hp=o.broken?0:clamp(Math.round(Number(fg&&fg[0])||GATE_MAX),1,GATE_MAX);});
    INNER_OBJS.forEach(function(o,i){o.broken=i===0&&!!(fi&&fi[1]);o.alive=!o.broken;
      o.hp=o.broken?0:clamp(Math.round(Number(fi&&fi[0])||INNER_MAX),1,INNER_MAX);});}
  syncGateState();}
function gateText(inner){var list=inner?INNER_OBJS:GATE_OBJS;
  return list.map(function(o){return o.name.replace(inner?"內城":"外城","")+(o.broken?"已破":Math.ceil(o.hp));}).join("/");}
function resetInnerGate(){INNER_OBJS.forEach(function(o){o.hp=INNER_MAX;o.maxHp=INNER_MAX;o.broken=false;o.alive=true;o.warn={};});
  innerWarn={};syncGateState();} /* 內城一門固定血量重置 */
function damageInnerGate(src,amount,obj){
  obj=obj&&obj.isInnerGate?obj:(src?nearestGateObj(src,true):INNER_OBJS[0]);
  if(phase!==2||!obj||obj.broken)return; /* 打怪階段不能攻內城門；攻城與雙城對戰都要打破內城門才能進中庭 */
  if(src&&src.cls&&dist(src,obj)>360)return; /* 靠近城門才會主動打：遠處不打門 */
  if(src&&src.cls&&inSafe(src.x,src.y))return;
  if(dualActive()){if(!src||dualSideOf(src.faction)!==1)return;} /* 雙城：只有南邊軍能打北城內城門，北邊守方不打自己城門 */
  else if(crownHolder>=0&&src&&src.faction===crownHolder)return; /* 守城方不打自己的內城門 */
  if(src&&src.cls&&zoneOf(src.x,src.y)!==1)return; /* 必須打破外城門進外城庭院才能打內城門 */
  var crInner=critRoll(src,obj,"melee");amount*=crInner.mul;
  if(src&&src.cls)breakStealth(src);
  /* 固定傷害：不浮動 */
  obj.hp-=amount;syncGateState();
  addFloater(obj.x+rand(-42,42),obj.y+16,(crInner.crit?"💥暴擊 ":"")+Math.round(amount),crInner.crit?"#7a3a8a":"#fde68a",crInner.crit?16:14);
  burst(obj.x+rand(-48,48),obj.y+8,"#d8b25a",5,120,{vz:90});
  sfx("gateHit",obj.x,obj.y,1.25);
  if(fixed01()<.35)smoke(obj.x+rand(-46,46),obj.y,1);
  
  var pct=obj.hp/INNER_MAX;obj.warn=obj.warn||{};
  [75,50,25].forEach(function(th){
    if(pct*100<=th&&!obj.warn[th]&&obj.hp>0){
      obj.warn[th]=true;
      feed("🚪 "+obj.name+"血量剩 "+th+"%（"+Math.ceil(obj.hp)+" / "+INNER_MAX+"）— 打破內城唯一城門就能進中庭打守護塔！");
      
    }
  });
  if(obj.hp<=0){
    obj.hp=0;obj.broken=true;obj.alive=false;syncGateState();
    battleBlast(obj.x,obj.y,1.7); /* 破內城門：大火球黑煙柱衝擊波 */
    fx({type:"ring",x:obj.x,y:obj.y,r:175,life:.95,color:"#ffd75e"});
    mythBurst(obj.x,obj.y);
    sfx("gateBreak",obj.x,obj.y,1.7);
    if(src&&src.cls)dropCoins(src,obj.x,obj.y+60,220,"攻破"+obj.name);
    announce("🌌🚪 "+obj.name+"被攻破了！","全軍衝進中庭 — 打破中庭守護塔掉皇冠可奪，不需再殺君主！",true);
    feed("💥 "+obj.name+"被攻破！衝進中庭打破守護塔，王冠就會掉落"+(dualActive()?"，南邊軍獲勝！":"可奪，不需再殺君主！"));
    addBlock("破內城門",obj.name+"被攻破（剩餘 "+fmtTime(timeLeft)+"），攻城方衝入內城挑戰守護者",false);
    
    
  }
  updateHUD(true);
}
/* ===== 守護塔在中庭：打守塔會掉皇冠可奪，不需再殺君主 =====
   流程：破外城左門或右門 → 破內城一個城門 → 打破中庭守護塔 → 皇冠掉落、打破者血盟奪冠。
   反王肯恩與魔女賽尼斯只守塔干擾、不擋奪冠；奪冠後城門修復、守護塔重建，
   其他血盟再破左／右門、內城門、打守護塔掉皇冠即可再奪冠，不需殺持冠君主。 */
var TOWER_MAX=2400,towerHp=TOWER_MAX,towerWarn={},crownDropped=false,towerFlash=0;
var TOWER_OBJ={x:GUARD_TOWER.x,y:GUARD_TOWER.y,isGuardTower:true,alive:true,faction:-94,name:"守護塔"};
function resetGuardTower(){TOWER_MAX=2400; /* 守護塔固定2400血不變 */
  towerHp=TOWER_MAX;towerWarn={};crownDropped=false;towerFlash=0;TOWER_OBJ.alive=true;}
/* ===== 南城艾爾摩城守護塔：與北城守護塔一樣，破外城門→破內城門→打破守護塔掉王冠 =====
   攻城階段打破南城守護塔，王冠掉落、打破者血盟奪冠；雙城對戰北邊軍打破南城守護塔掉王冠判勝。 */
var SOUTH_TOWER_MAX=2400,southTowerHp=SOUTH_TOWER_MAX,southTowerWarn={},southCrownDropped=false,southTowerFlash=0;
var SOUTH_TOWER_OBJ={x:CASTLE2_KEEP.x,y:CASTLE2_KEEP.y,isSouthGuardTower:true,alive:true,faction:-91,name:"艾爾摩城守護塔"};
function resetSouthGuardTower(){SOUTH_TOWER_MAX=2400; /* 南城守護塔固定2400血，與北城一樣 */
  southTowerHp=SOUTH_TOWER_MAX;southTowerWarn={};southCrownDropped=false;southTowerFlash=0;SOUTH_TOWER_OBJ.alive=true;}
function damageSouthGuardTower(src,amount,kind){
  if(phase!==2||southCrownDropped)return; /* 打怪階段/王冠已掉落不再受擊 */
  if(dualActive()){if(!src||dualSideOf(src.faction)!==0)return;} /* 雙城：只有北邊軍能打南城守護塔 */
  else if(src&&crownHolder>=0&&src.faction===crownHolder)return; /* 持冠血盟已持王冠，不打南城守護塔 */
  if(!SOUTH_INNER_OBJ.broken)return; /* 南城城門要打破才能進：先破外城門、再破內城門，才能打守護塔 */
  if(src&&src.cls&&inSafe(src.x,src.y))return;
  if(src&&src.cls&&zoneOf2(src.x,src.y)!==2&&dist(src,SOUTH_TOWER_OBJ)>=460)return; /* 必須進南城內城才能打守護塔 */
  var crST=critRoll(src,SOUTH_TOWER_OBJ,"melee");amount*=crST.mul;
  if(src&&src.cls)breakStealth(src);
  southTowerHp-=amount;southTowerFlash=.14;
  if(dualActive()){DUAL.hp[1]=Math.max(0,southTowerHp);DUAL.score[0]+=amount/60;}
  addFloater(CASTLE2_KEEP.x+rand(-46,46),CASTLE2_KEEP.y+30,(crST.crit?"💥暴擊 ":"")+Math.round(amount),crST.crit?"#fde68a":"#e9d5ff",crST.crit?16:14);
  burst(CASTLE2_KEEP.x+rand(-52,52),CASTLE2_KEEP.y+18,"#c084fc",5,125,{vz:110});
  sfx("gateHit",CASTLE2_KEEP.x,CASTLE2_KEEP.y,1.3);
  if(fixed01()<.35)smoke(CASTLE2_KEEP.x+rand(-50,50),CASTLE2_KEEP.y+10,1);
  var pctST=southTowerHp/SOUTH_TOWER_MAX;
  [75,50,25].forEach(function(th){
    if(pctST*100<=th&&!southTowerWarn[th]&&southTowerHp>0){
      southTowerWarn[th]=true;
      feed("🗼 艾爾摩城守護塔血量剩 "+th+"%（"+Math.ceil(southTowerHp)+" / "+SOUTH_TOWER_MAX+"）— 打倒它，王冠就會從塔頂掉落！");
    }
  });
  if(southTowerHp<=0){
    southTowerHp=0;southCrownDropped=true;SOUTH_TOWER_OBJ.alive=false;
    battleBlast(CASTLE2_KEEP.x,CASTLE2_KEEP.y,2.1);
    burst(CASTLE2_KEEP.x,CASTLE2_KEEP.y,"#ffd75e",44,260,{vz:230});
    fx({type:"ring",x:CASTLE2_KEEP.x,y:CASTLE2_KEEP.y,r:210,life:1.05,color:"#c084fc"});
    mythBurst(CASTLE2_KEEP.x,CASTLE2_KEEP.y);mythBurst(CASTLE2_THRONE.x,CASTLE2_THRONE.y);
    sfx("gateBreak",CASTLE2_KEEP.x,CASTLE2_KEEP.y,1.8);
    sfx("crown",CASTLE2_THRONE.x,CASTLE2_THRONE.y,1.6);
    if(src&&src.cls)dropCoins(src,CASTLE2_KEEP.x,CASTLE2_KEEP.y-90,420,"打倒艾爾摩城守護塔");
    announce("🌌🗼 艾爾摩城守護塔倒下了！王冠掉落了！",dualActive()?"王冠從南城艾爾摩城守護塔掉落 — 北邊軍攻破南城獲勝！":"王冠從南城守護塔掉落 — 打破守護塔的血盟奪冠，不需再殺君主！",true);
    feed("👑 王冠從艾爾摩城守護塔掉落！"+(dualActive()?"北邊軍攻破南城艾爾摩城獲勝！":"打破守護塔的血盟奪冠，不需再殺君主！"));
    addBlock("艾爾摩城守護塔倒下","南城守護塔被打破（剩餘 "+fmtTime(timeLeft)+"），王冠掉落在南城中庭"+(dualActive()?"，北邊軍獲勝":"，打破者血盟奪冠"),false);
    if(src&&src.cls&&src.alive){
      var stXp=Math.round((220+26*fieldSq())*xpScale());
      var stGained=gainXp(src,stXp,true);shareXp(src,stXp,true,"kill");
      addFloater(src.x,src.y,"🗼 打破艾爾摩城守護塔 +"+stGained+" 經驗","#ffd75e",16,34);
    }
    if(dualActive()){dualTowerFell(1,src);return;}
    if(src&&src.faction>=0&&src.faction!==crownHolder){
      var stPrince=princeOf(src.faction)||src;
      captureCrown(stPrince,{viaTower:true,killer:src});
    }
  }
  updateHUD(true);
}
function damageGuardTower(src,amount,kind){
  if(phase!==2||crownDropped)return; /* 打怪階段/王冠已掉落：守護塔不再受擊（已奪冠後守護塔重建，可再打塔奪冠） */
  if(dualActive()){if(!src||dualSideOf(src.faction)!==1)return;} /* 雙城：只有南邊軍能打北城守護塔，打破掉王冠判勝 */
  else if(src&&crownHolder>=0&&src.faction===crownHolder)return; /* 持冠血盟不打自己的守護塔 */
  if(!innerBroken)return; /* 必須先打破內城唯一城門進中庭，才能打守護塔 */
  if(src&&src.cls&&inSafe(src.x,src.y))return;
  if(src&&src.cls&&zoneOf(src.x,src.y)!==2&&!(innerBroken&&dist(src,TOWER_OBJ)<460))return; /* 必須進中庭才能打守護塔（不需先殺反王或君主） */
  var crT=critRoll(src,TOWER_OBJ,"melee");amount*=crT.mul;
  if(src&&src.cls)breakStealth(src);
  /* 固定傷害：不浮動 */
  towerHp-=amount;towerFlash=.14;
  if(dualActive()){DUAL.hp[0]=Math.max(0,towerHp);DUAL.score[1]+=amount/60;} /* 雙城守護塔耐久與得分同步 */
  addFloater(GUARD_TOWER.x+rand(-46,46),GUARD_TOWER.y+30,(crT.crit?"💥暴擊 ":"")+Math.round(amount),crT.crit?"#fde68a":"#ffe9a8",crT.crit?16:14);
  burst(GUARD_TOWER.x+rand(-52,52),GUARD_TOWER.y+18,"#d8b25a",5,125,{vz:110});
  sfx("gateHit",GUARD_TOWER.x,GUARD_TOWER.y,1.3); /* 打守護塔音效 */
  if(fixed01()<.35)smoke(GUARD_TOWER.x+rand(-50,50),GUARD_TOWER.y+10,1);
  var pct=towerHp/TOWER_MAX;
  [75,50,25].forEach(function(th){
    if(pct*100<=th&&!towerWarn[th]&&towerHp>0){
      towerWarn[th]=true;
      feed("🗼 守護塔血量剩 "+th+"%（"+Math.ceil(towerHp)+" / "+TOWER_MAX+"）— 打倒它，王冠就會從塔頂掉落！");
    }
  });
  if(towerHp<=0){
    towerHp=0;crownDropped=true;TOWER_OBJ.alive=false;
    battleBlast(GUARD_TOWER.x,GUARD_TOWER.y,2.1); /* 守護塔倒下：全場最大爆炸 */
    burst(GUARD_TOWER.x,GUARD_TOWER.y,"#ffd75e",44,260,{vz:230});
    fx({type:"ring",x:GUARD_TOWER.x,y:GUARD_TOWER.y,r:210,life:1.05,color:"#ffd75e"});
    fx({type:"pillar",x:THRONE.x,y:THRONE.y,life:2.2,color:"#ffd75e"});
    mythBurst(GUARD_TOWER.x,GUARD_TOWER.y);mythBurst(THRONE.x,THRONE.y);
    sfx("gateBreak",GUARD_TOWER.x,GUARD_TOWER.y,1.8);
    sfx("crown",THRONE.x,THRONE.y,1.6);
    if(src&&src.cls)dropCoins(src,GUARD_TOWER.x,GUARD_TOWER.y+90,420,"打倒守護塔");
    announce("🌌🗼 北城守護塔倒下了！王冠掉落了！",dualActive()?"王冠從北城亞丁城守護塔掉落 — 南邊軍攻破北城獲勝！":"王冠從中庭守護塔掉落 — 打破守護塔的血盟奪冠，不需再殺君主！奪冠後守護塔重建，再打破即可再奪冠。",true);
    feed("👑 王冠從北城守護塔掉落！"+(dualActive()?"南邊軍攻破北城亞丁城獲勝！":"打破守護塔的血盟奪冠，不需再殺君主！"));
    addBlock("守護塔倒下","北城守護塔被打破（剩餘 "+fmtTime(timeLeft)+"），王冠掉落在中庭"+(dualActive()?"，南邊軍獲勝":"，打破者血盟奪冠，不需再殺君主"),false);
    if(src&&src.cls&&src.alive){ /* 打倒守護塔經驗全血盟共享 */
      var towerXp=Math.round((220+26*fieldSq())*xpScale());
      var towerGained=gainXp(src,towerXp,true);shareXp(src,towerXp,true,"kill");
      addFloater(src.x,src.y,"🗼 打破守護塔 +"+towerGained+" 經驗","#ffd75e",16,34);
    }
    if(dualActive()){dualTowerFell(0,src);return;} /* 雙城：北城守護塔倒下掉王冠，南邊軍獲勝（王冠歸屬不改） */
    /* 打守塔掉皇冠可奪：打破者所屬血盟君主立即持冠，不需再殺君主、不用再摸冠 */
    if(src&&src.faction>=0&&src.faction!==crownHolder){
      var towerPrince=princeOf(src.faction)||src;
      captureCrown(towerPrince,{viaTower:true,killer:src});
    }
  }
  updateHUD(true);
}
var KING_MAX=3200;
var KING={isKing:true,name:"反王肯恩",faction:-96,x:KING_HOME.x,y:KING_HOME.y,
  hp:KING_MAX,maxHp:KING_MAX,alive:true,atkTimer:0,slamCd:5,boltCd:2.5,pressCd:6,healCd:8,flash:0,stun:0,poisonT:0,poisonDps:0,poisonSrc:null,
  dir:1,face:Math.PI/2,walk:0,moving:false,swing:0,target:null};
function resetKing(){ /* 只在下一輪循環開始時呼叫：反王肯恩重新站回王座下 */
  KING.deadThisMatch=false;
  KING_MAX=3200;KING.maxHp=KING_MAX; /* 城堡守護者固定3200血不變 */
  KING.x=KING_HOME.x;KING.y=KING_HOME.y;KING.hp=KING_MAX;KING.alive=true;
  KING.atkTimer=0;KING.slamCd=5;KING.boltCd=2.5;KING.pressCd=6;KING.healCd=8;KING.flash=0;KING.stun=0;KING.moving=false;
  KING.swing=0;KING.target=null;KING.dir=1;KING.face=Math.PI/2;
KING.warn75=false;KING.warn50=false;KING.warn25=false;KING.poisonT=0;KING.poisonDps=0;KING.poisonSrc=null;
}
function resetGates(){resetGate();resetInnerGate();resetSouthGates();} /* 修復北城亞丁城三門＋南城艾爾摩城三門（外城兩門＋內城一門） */
function resetCastleDefenses(){ /* 開場重置城防：兩城外城左／右門、內城一門、兩城守護塔；反王肯恩與賽尼斯本輪死後不復活 */
  resetGates();resetGuardTower();resetSouthGuardTower();
  if(!KING.deadThisMatch)resetKing();
  if(!WITCH.deadThisMatch)resetWitch();
}
/* ===== 魔女賽尼斯：守南城艾爾摩城王座的黑魔法師（與北城反王肯恩各守一城、兩城大小一樣） =====
   她會以黑魔法回復自己、詛咒新星震退闖入者、黑魔法彈攻擊闖入南城內城的人；
   攻城階段南城對所有血盟都是敵城、誰闖入她打誰；雙城對戰時她只打北邊軍、守護南城。
   她被打倒後本輪不再出現，下一輪重新守南城。 */
var WITCH_HOME={x:WITCH_HOME0.x,y:WITCH_HOME0.y};
var WITCH_MAX=1500;
var WITCH={isWitch:true,name:"魔女賽尼斯",faction:-95,x:WITCH_HOME.x,y:WITCH_HOME.y,
  hp:WITCH_MAX,maxHp:WITCH_MAX,alive:true,deadThisMatch:false,vanished:false,
  atkTimer:1.2,curseCd:6,blessCd:4,flash:0,stun:0,poisonT:0,poisonDps:0,poisonSrc:null,
  dir:1,face:Math.PI/2,walk:0,moving:false,swing:0,swingDur:.5,target:null};
function resetWitch(){ /* 只在下一輪循環開始時呼叫：賽尼斯重新站回南城王座旁守城 */
  WITCH.deadThisMatch=false;WITCH.vanished=false;
  WITCH_MAX=1500;WITCH.maxHp=WITCH_MAX; /* 魔女固定1500血不變 */
  WITCH.x=WITCH_HOME.x;WITCH.y=WITCH_HOME.y;WITCH.hp=WITCH_MAX;WITCH.alive=true;
  WITCH.atkTimer=1.2;WITCH.curseCd=6;WITCH.blessCd=4;WITCH.flash=0;WITCH.stun=0;
  WITCH.moving=false;WITCH.swing=0;WITCH.target=null;WITCH.dir=1;WITCH.face=Math.PI/2;
  WITCH.warn75=false;WITCH.warn50=false;WITCH.warn25=false;
  WITCH.poisonT=0;WITCH.poisonDps=0;WITCH.poisonSrc=null;
}
function damageWitch(src,amount,kind){
  if(phase===1||!WITCH.alive)return;
  if(src&&src.cls&&inSafe(src.x,src.y))return;
  if(dualActive()&&src&&src.faction>=0&&dualSideOf(src.faction)!==0)return; /* 雙城對戰：只有北邊軍能打賽尼斯，南邊盟友不能打自己城主 */
  if(src&&src.cls&&zoneOf2(src.x,src.y)!==2&&dist(src,WITCH)>=400)return; /* 必須進南城內城才能打賽尼斯 */
  var crW=null;
  if(kind!=="poison"){crW=critRoll(src,WITCH,kind);amount*=crW.mul;
    if(kind==="melee")applyPoison(src,WITCH);
    if(src&&src.cls)breakStealth(src);}
  /* 固定傷害：不浮動 */
  WITCH.hp-=amount;WITCH.flash=.12;
  if(kind!=="poison")sfx(kind==="arrow"?"arrowHit":(kind==="magic"||kind==="bolt")?"magicHit":"hit",WITCH.x,WITCH.y,1.15);
  if(kind!=="poison"){
    addFloater(WITCH.x+rand(-14,14),WITCH.y-30,
      crW&&crW.backstab?"🗡️背刺 "+Math.round(amount):crW&&crW.crit?"💥暴擊 "+Math.round(amount):Math.round(amount),
      crW&&crW.backstab?"#7a3a8a":kind==="magic"?"#fdba74":"#e9d5ff",crW&&crW.crit?17:15);
    burst(WITCH.x,WITCH.y-24,kind==="magic"?"#9a5a24":"#c084fc",7,130,{vz:110});
  }
  var pct=WITCH.hp/WITCH_MAX;
  [75,50,25].forEach(function(th){
    if(pct*100<=th&&!WITCH["warn"+th]&&WITCH.hp>0){
      WITCH["warn"+th]=true;
      feed("🔮 魔女賽尼斯血量剩 "+th+"%（"+Math.ceil(WITCH.hp)+" / "+WITCH_MAX+"）— 打倒她，南城艾爾摩城就失去城主黑魔法守護！");
    }
  });
  if(WITCH.hp<=0){
    WITCH.hp=0;WITCH.alive=false;WITCH.moving=false;WITCH.target=null;
    WITCH.deadThisMatch=true; /* 賽尼斯被打倒後本輪不再出現，下一輪才重新守南城 */
    burst(WITCH.x,WITCH.y,"#c084fc",56,300,{vz:230,r:6});
    burst(WITCH.x,WITCH.y,"#7a3a8a",34,220,{vz:190});
    smoke(WITCH.x,WITCH.y,10);
    fx({type:"ring",x:WITCH.x,y:WITCH.y,r:185,life:.95,color:"#c084fc"});
    sfx("death",WITCH.x,WITCH.y,1.6);
    announce("🔮 魔女賽尼斯倒下了！","南城艾爾摩城城主被打倒，本輪不再出現 — 南城失去黑魔法守護，下一輪她才重新守南城！",true);
    feed("🔮 魔女賽尼斯被打倒！本輪不會再出現，南城艾爾摩城失去城主黑魔法守護！");
    addBlock("魔女賽尼斯倒下","守南城王座的魔女賽尼斯被打倒（剩餘 "+fmtTime(timeLeft)+"），本輪不再出現，南城失去城主守護",false);
    if(src&&src.cls&&src.alive){ /* 打倒賽尼斯經驗全血盟共享 */
      var witchXp=Math.round((200+24*fieldSq())*xpScale());
      var witchGained=gainXp(src,witchXp,true);shareXp(src,witchXp,true,"kill");
      dropCoins(src,WITCH.x,WITCH.y,540*(1+WORLD_POWER*.1),"打倒魔女賽尼斯");
      addFloater(src.x,src.y,"🔮 打倒魔女賽尼斯 +"+witchGained+" 經驗","#e9d5ff",16,34);
    }
  }
  updateHUD(true);
}
function updateWitch(dt){ /* 魔女賽尼斯 AI：在南城艾爾摩城守城，會放技能（黑魔法回復／詛咒新星／黑魔法彈）攻擊闖入艾爾摩城內城的人，站位在南城王座旁不離太遠 */
  WITCH.flash-=dt;if(WITCH.swing>0)WITCH.swing-=dt;
  if(WITCH.alive)tickPoison(WITCH,dt);if(!WITCH.alive)return;
  if(phase!==2){WITCH.moving=false;return;} /* 攻城與雙城對戰都守南城攻擊闖入者 */
  if(netRole==="client"){WITCH.moving=false;return;} /* 連線時由房主決定賽尼斯 */
  if(WITCH.stun>0){WITCH.stun-=dt;WITCH.moving=false;return;}
  WITCH.atkTimer-=dt;WITCH.curseCd-=dt;WITCH.blessCd-=dt;
  var best=null,bd=560,nearCount=0;
  units.forEach(function(o){
    if(!o.alive||inSafe(o.x,o.y)||!canSeeUnit(WITCH,o))return;
    if(dualActive()&&dualSideOf(o.faction)!==0)return; /* 雙城對戰：只打攻打南城的北邊軍，不打南邊盟友 */
    if(zoneOf2(o.x,o.y)!==2&&dist(o,WITCH)>380)return; /* 只守南城內城 */
    var d=dist(WITCH,o);
    if(d<205)nearCount++;
    if(d<bd){bd=d;best=o;}
  });
  WITCH.target=best;
  /* 黑魔法回復：自己受傷且闖入者在場時，賽尼斯以黑魔法回復自己守南城 */
  if(WITCH.blessCd<=0&&best&&WITCH.hp<WITCH_MAX*.92){
    WITCH.blessCd=9;WITCH.swing=.5;WITCH.swingDur=.5;
    var healAmt=Math.round(WITCH_MAX*.035+40);
    WITCH.hp=Math.min(WITCH_MAX,WITCH.hp+healAmt);
    magicCircle(WITCH.x,WITCH.y,120,"#7a3a8a");
    fx({type:"ring",x:WITCH.x,y:WITCH.y,r:110,life:.8,color:"#c084fc"});
    burst(WITCH.x,WITCH.y,"#c084fc",22,170,{vz:190});
    addFloater(WITCH.x,WITCH.y-40,"🔮 賽尼斯 技能·黑魔法回復 +"+healAmt,"#e9d5ff",15,36);
    sfx("buff",WITCH.x,WITCH.y,1.2);
  }
  /* 詛咒新星：身邊闖入者多時範圍黑魔法 */
  if(WITCH.curseCd<=0&&nearCount>=2){
    WITCH.curseCd=8.5;WITCH.swing=.5;WITCH.swingDur=.5;
    fx({type:"ring",x:WITCH.x,y:WITCH.y,r:205,life:.75,color:"#a21caf"});
    magicCircle(WITCH.x,WITCH.y,190,"#7a3a8a");
    burst(WITCH.x,WITCH.y,"#c084fc",36,260,{vz:190});
    addFloater(WITCH.x,WITCH.y,"🔮 賽尼斯 技能·詛咒新星！","#e9d5ff",16,42);
    sfx("aoe",WITCH.x,WITCH.y,1.3);
    units.forEach(function(o){
      if(o.alive&&(!dualActive()||dualSideOf(o.faction)===0)&&dist(WITCH,o)<205){
        damage(WITCH,o,Math.round(34*fieldDmgScale()*(1+(WORLD_POWER-1)*.5)),"magic");
        o.slow=Math.max(o.slow||0,2);} /* 詛咒新星附帶緩速 */
    });
  }
  /* 黑魔法彈：攻擊南城內城裡最近的闖入者 */
  if(best){
    WITCH.dir=best.x<WITCH.x?-1:1;WITCH.face=Math.atan2(best.y-WITCH.y,best.x-WITCH.x);
    if(WITCH.atkTimer<=0&&bd<=470){
      WITCH.atkTimer=1.55;WITCH.swing=.5;WITCH.swingDur=.5;
      magicCircle(WITCH.x,WITCH.y,74,"#7a3a8a");
      burst(WITCH.x,WITCH.y,"#c084fc",8,140,{vz:160,r:3.6});
      sfx("fire",WITCH.x,WITCH.y,1.05);
      addFloater(WITCH.x,WITCH.y,"🔮 賽尼斯 技能·黑魔法彈！","#e9d5ff",14,40);
      fireProjectile(WITCH,best,Math.round(30*fieldDmgScale()*(1+(WORLD_POWER-1)*.5)),"magic",0);
    }
  }
  /* 站位：守在南城王座旁；敵人貼身就後退拉開距離，不離王座太遠 */
  var ax=WITCH_HOME.x,ay=WITCH_HOME.y,tx2=ax,ty2=ay;
  if(best&&bd<210){tx2=WITCH.x+(WITCH.x-best.x)/(bd||1)*160;ty2=WITCH.y+(WITCH.y-best.y)/(bd||1)*160;}
  var dx2=tx2-WITCH.x,dy2=ty2-WITCH.y,dd=Math.hypot(dx2,dy2);
  WITCH.moving=false;
  if(dd>16){
    var spd=best&&bd<210?122:96;
    WITCH.x+=dx2/dd*spd*dt;WITCH.y+=dy2/dd*spd*dt;
    if(!best){WITCH.dir=dx2<0?-1:1;WITCH.face=Math.atan2(dy2,dx2);}
    WITCH.walk+=dt*7.5;WITCH.moving=true;
    var hd=Math.hypot(WITCH.x-WITCH_HOME.x,WITCH.y-WITCH_HOME.y);
    if(hd>360){WITCH.x=WITCH_HOME.x+(WITCH.x-WITCH_HOME.x)/hd*360;
      WITCH.y=WITCH_HOME.y+(WITCH.y-WITCH_HOME.y)/hd*360;}
  }
  if(!best){ /* 無闖入者：緩慢回血 */
    WITCH.hp=Math.min(WITCH_MAX,WITCH.hp+dt*6);
    if(WITCH.hp>WITCH_MAX*.76)WITCH.warn75=false;
    if(WITCH.hp>WITCH_MAX*.51)WITCH.warn50=false;
    if(WITCH.hp>WITCH_MAX*.26)WITCH.warn25=false;
  }
}
function damageKing(src,amount,kind){
  if(phase===1||!KING.alive)return;
  if(src&&src.cls&&inSafe(src.x,src.y))return;
  if(dualActive()&&src&&src.faction>=0&&dualSideOf(src.faction)!==1)return; /* 雙城對戰：只有南邊軍能打反王肯恩，北邊盟友不能打自己城主 */
  if(!dualActive()&&crownHolder>=0&&src&&src.faction===crownHolder)return; /* 反王肯恩與守城方同陣線 */
  if(src&&src.cls&&zoneOf(src.x,src.y)!==2&&!(innerBroken&&dist(src,KING)<400))return; /* 必須進王座大廳才能打 反王肯恩 */
  var crKing=null;
  if(kind!=="poison"){crKing=critRoll(src,KING,kind);amount*=crKing.mul;
    if(kind==="melee")applyPoison(src,KING);
    if(src&&src.cls)breakStealth(src);}
  /* 固定傷害：不浮動 */
  KING.hp-=amount;KING.flash=.12;
  if(kind!=="poison")sfx(kind==="arrow"?"arrowHit":(kind==="magic"||kind==="bolt")?"magicHit":"hit",KING.x,KING.y,1.2); /* 打 反王肯恩音效 */
  if(kind!=="poison"){
    addFloater(KING.x+rand(-14,14),KING.y-30,
      crKing&&crKing.backstab?"🗡️背刺 "+Math.round(amount):crKing&&crKing.crit?"💥暴擊 "+Math.round(amount):Math.round(amount),
      crKing&&crKing.backstab?"#7a3a8a":kind==="magic"?"#fdba74":"#ffe9a8",crKing&&crKing.crit?17:15);
    burst(KING.x,KING.y-24,kind==="magic"?"#9a5a24":"#fca5a5",7,130,{vz:110});
  }
  
  var pct=KING.hp/KING_MAX;
  [75,50,25].forEach(function(th){
    if(pct*100<=th&&!KING["warn"+th]&&KING.hp>0){
      KING["warn"+th]=true;
      feed("👑 反王肯恩血量剩 "+th+"%（"+Math.ceil(KING.hp)+" / "+KING_MAX+"）— 王座守塔者快倒了 — 全軍打中庭守護塔，打破掉皇冠直接奪冠！");
      
    }
  });
  if(KING.hp<=0){
    KING.hp=0;KING.alive=false;KING.moving=false;KING.target=null;
    KING.deadThisMatch=true; /* 反王肯恩死後本輪不會再復活，打破中庭守護塔掉皇冠可奪，不需再殺君主，拿到後再打破中庭守護塔掉皇冠即可易主，不需殺君主 */
    burst(KING.x,KING.y,"#ffd75e",64,320,{vz:240,r:6});
    burst(KING.x,KING.y,"#ffffff",36,240,{vz:200});
    smoke(KING.x,KING.y,12);
    fx({type:"ring",x:THRONE.x,y:THRONE.y,r:210,life:1.05,color:"#ffd75e"});
    mythBurst(THRONE.x,THRONE.y);
    sfx("death",KING.x,KING.y,1.7); /* 反王肯恩倒下音效 */
    announce("🌌👑 反王肯恩倒下了！本輪不再復活！","全軍打破中庭的守護塔，皇冠掉落直接奪冠；拿到王冠後再打破中庭守護塔掉皇冠即可易主，不需殺君主，反王肯恩下一輪才重新出現！",true);
    feed("👑 反王肯恩被打倒！本輪不會再復活 — 全軍打破守護塔，皇冠掉落直接奪冠！");
    addBlock("反王肯恩倒下","王座下的 反王肯恩被打倒（剩餘 "+fmtTime(timeLeft)+"），本輪不再復活，等待打破中庭守護塔掉皇冠可奪，不需再殺君主",false);
    if(src&&src.cls&&src.alive){ /* 打倒 反王肯恩經驗全血盟共享 */
      var kingXp=Math.round((260+30*fieldSq())*xpScale()); /* 打倒反王肯恩經驗隨全場等級放大 */
      var kingGained=gainXp(src,kingXp,true);shareXp(src,kingXp,true,"kill");
      dropCoins(src,KING.x,KING.y,760*(1+WORLD_POWER*.1),"打倒 反王肯恩"); /* 打倒 反王肯恩掉大量金幣 */
      addFloater(src.x,src.y,"👑 打倒反王肯恩 +"+kingGained+" 經驗","#ffd75e",16,34);
    }
    
    
  }
  updateHUD(true);
}
function updateKing(dt){ /* 反王肯恩 AI：守北城亞丁城王座，會放技能（君主重擊／黑王斬擊／王者威壓／黑王回復），攻擊闖入王座大廳的敵人（守城方不打；雙城對戰只打南邊軍） */
  KING.flash-=dt;if(KING.swing>0)KING.swing-=dt;
  if(KING.alive)tickPoison(KING,dt);if(!KING.alive)return;
  if(phase!==2||!KING.alive){KING.moving=false;return;} /* 攻城與雙城對戰都守北城攻擊闖入者 */
  if(netRole==="client"){KING.moving=false;return;} /* 連線時由房主決定 反王肯恩 */
  if(KING.stun>0){KING.stun-=dt;KING.moving=false;return;}
  KING.atkTimer-=dt;KING.slamCd-=dt;KING.boltCd=(KING.boltCd||0)-dt;KING.pressCd=(KING.pressCd||0)-dt;KING.healCd=(KING.healCd||0)-dt;
  var best=null,bd=460;
  units.forEach(function(o){
    if(!o.alive||inSafe(o.x,o.y)||!canSeeUnit(KING,o))return;
    if(dualActive()&&dualSideOf(o.faction)!==1)return; /* 雙城對戰：只打攻打北城的南邊軍，不打北邊盟友 */
    if(!dualActive()&&crownHolder>=0&&o.faction===crownHolder)return; /* 不打守城方 */
    if(zoneOf(o.x,o.y)!==2&&dist(o,KING)>330)return; /* 只守王座大廳 */
    var d=dist(KING,o);if(d<bd){bd=d;best=o;}
  });
  KING.target=best;KING.moving=false;
  if(best){
    KING.dir=best.x<KING.x?-1:1;KING.face=Math.atan2(best.y-KING.y,best.x-KING.x);
    if(bd>84){ /* 追擊闖入者，但不離王座太遠 */
      var dx=best.x-KING.x,dy=best.y-KING.y;
      KING.x+=dx/bd*122*dt;KING.y+=dy/bd*122*dt;
      KING.walk+=dt*9;KING.moving=true;
      var hd=Math.hypot(KING.x-KING_HOME.x,KING.y-KING_HOME.y);
      if(hd>330){KING.x=KING_HOME.x+(KING.x-KING_HOME.x)/hd*330;
        KING.y=KING_HOME.y+(KING.y-KING_HOME.y)/hd*330;}
    }else if(KING.atkTimer<=0){
      KING.atkTimer=1.05;KING.swing=.36;KING.swingDur=.36;
      damage(KING,best,Math.round(48*fieldDmgScale()*(1+(WORLD_POWER-1)*.5)),"melee"); /* 反王肯恩攻擊隨全場平均等級固定不變 */
      slashFx(KING);
      
    }
    /* 君主重擊：身邊敵人多時範圍震擊 */
    if(KING.slamCd<=0){
      var near=units.filter(function(o){return o.alive&&(dualActive()?dualSideOf(o.faction)===1:!(crownHolder>=0&&o.faction===crownHolder))&&dist(KING,o)<165;});
      if(near.length>=2){
        KING.slamCd=6.5;KING.swing=.44;KING.swingDur=.44;
        fx({type:"ring",x:KING.x,y:KING.y,r:170,life:.7,color:"#b87714"});
        burst(KING.x,KING.y,"#fbbf24",34,260,{vz:180});
        addFloater(KING.x,KING.y,"👑 反王肯恩 技能·君主重擊！","#fbbf24",17,40);
        near.forEach(function(o){damage(KING,o,Math.round(42*fieldDmgScale()*(1+(WORLD_POWER-1)*.5)),"melee");});
        
      }else KING.slamCd=.8;
    }
    /* 反王肯恩技能·黑王斬擊：中距離放黑色劍氣彈追打闖入者 */
    if(KING.boltCd<=0&&bd>110&&bd<500){
      KING.boltCd=4.2;KING.swing=.44;KING.swingDur=.44;
      magicCircle(KING.x,KING.y,84,"#7a1020");burst(KING.x,KING.y,"#b01e24",14,180,{vz:170});
      addFloater(KING.x,KING.y,"👑 反王肯恩 技能·黑王斬擊！","#fca5a5",16,42);sfx("fire",KING.x,KING.y,1.2);
      fireProjectile(KING,best,Math.round(46*fieldDmgScale()),"magic",0);
    }
    /* 反王肯恩技能·王者威壓：身邊敵人被震退緩速 */
    if(KING.pressCd<=0&&bd<228){
      KING.pressCd=9;KING.swing=.48;KING.swingDur=.48;
      fx({type:"ring",x:KING.x,y:KING.y,r:230,life:.8,color:"#ffd75e"});
      magicCircle(KING.x,KING.y,205,"#b87714");burst(KING.x,KING.y,"#ffd75e",36,270,{vz:200});
      addFloater(KING.x,KING.y,"👑 反王肯恩 技能·王者威壓！","#ffe9a8",17,44);sfx("aoe",KING.x,KING.y,1.25);
      units.forEach(function(o){
        if(o.alive&&(dualActive()?dualSideOf(o.faction)===1:!(crownHolder>=0&&o.faction===crownHolder))&&dist(KING,o)<228){
          damage(KING,o,Math.round(40*fieldDmgScale()),"magic");o.slow=Math.max(o.slow||0,2.2);}});
    }
    /* 反王肯恩技能·黑王回復：血量低時回復自己守亞丁城 */
    if(KING.healCd<=0&&KING.hp<KING_MAX*.55){
      KING.healCd=12;KING.swing=.5;KING.swingDur=.5;
      var kHeal=Math.round(KING_MAX*.08);KING.hp=Math.min(KING_MAX,KING.hp+kHeal);
      magicCircle(KING.x,KING.y,125,"#b87714");fx({type:"ring",x:KING.x,y:KING.y,r:118,life:.8,color:"#ffd75e"});
      burst(KING.x,KING.y,"#ffd75e",24,175,{vz:195});
      addFloater(KING.x,KING.y-40,"👑 反王肯恩 技能·黑王回復 +"+kHeal,"#ffe9a8",15,38);sfx("buff",KING.x,KING.y,1.15);
    }
  }else{
    /* 無闖入者：回到王座下站崗，緩慢回血 */
    var hx=KING_HOME.x-KING.x,hy=KING_HOME.y-KING.y,hd2=Math.hypot(hx,hy);
    if(hd2>10){KING.x+=hx/hd2*105*dt;KING.y+=hy/hd2*105*dt;
      KING.dir=hx<0?-1:1;KING.face=Math.atan2(hy,hx);KING.walk+=dt*8;KING.moving=true;}
    else{KING.dir=1;KING.face=Math.PI/2;}
    KING.hp=Math.min(KING_MAX,KING.hp+dt*10);
    if(KING.hp>KING_MAX*.76)KING.warn75=false;
    if(KING.hp>KING_MAX*.51)KING.warn50=false;
    if(KING.hp>KING_MAX*.26)KING.warn25=false;
  }
}
/* 回村瞬間滿血：回到自己血盟村莊的瞬間（回村按鈕／H 鍵、死亡重生、電腦低血回村、走回自己村莊、奪冠後被傳送回村）
   生命與魔力立即補滿，並顯示滿血治療特效與提示，不用在村裡慢慢等回血 */
function inOwnVillage(u){var v=VILLAGES[u.faction];if(!v)return false;
  var dx=(u.x-v.x)/v.rx,dy=(u.y-v.y)/v.ry;return dx*dx+dy*dy<=1;}
function villageFullRestore(u,label,lite){
  var healed=Math.max(0,Math.round(u.maxHp-u.hp)),mpBack=Math.max(0,Math.round(u.maxMp-u.mp));
  u.hp=u.maxHp;u.mp=u.maxMp;u.healFx=0;u.wasInOwnVillage=true;u.poisonT=0;u.poisonDps=0;u.poisonSrc=null; /* 回村瞬間滿血並解毒 */
  burst(u.x,u.y,"#2e7a44",lite?14:34,lite?150:220,{vz:230,r:4.2});
  burst(u.x,u.y,"#bbf7d0",lite?6:16,130,{vz:260,r:3.4});
  fx({type:"ring",x:u.x,y:u.y,r:lite?52:78,life:.9,color:"#2e7a44"});
  fx({type:"pillar",x:u.x,y:u.y,life:1.25,color:"#2e7a44"});
  if(!lite)magicCircle(u.x,u.y,60,"#1e7a3c");
  addFloater(u.x,u.y,label||"💚 瞬間滿血滿魔","#2e7a44",lite?14:17,58);
  if(!lite&&(healed>0||mpBack>0))
    addFloater(u.x,u.y,"+"+healed+" HP"+(mpBack>0?" · +"+mpBack+" MP":""),"#bbf7d0",14,32);
  return{healed:healed,mpBack:mpBack};
}
/* ===== 回捲：買了盟屋回主村、沒盟屋回自己村莊；持冠後按回捲＝回城（王座大廳），全部瞬間滿血滿魔 =====
   真人玩家不讀秒、隨時可按；電腦低血自動用回捲仍有冷卻，避免頻繁傳送 */
var RECALL_CD=0; /* 真人玩家回捲不讀秒 */
var BOT_RECALL_CD=30; /* 電腦回捲冷卻，避免頻繁傳送 */
function canFlyToCastle(u){return !!(u&&crownHolder>=0&&crownHolder===u.faction);} /* 奪城持冠血盟 */
function castleFullRestore(u,label){ /* 回城瞬間滿血滿魔＋解毒（金色王座光效） */
  var r=villageFullRestore(u,label||"👑 回城 · 瞬間滿血滿魔");
  u.wasInOwnVillage=false;
  fx({type:"ring",x:u.x,y:u.y,r:92,life:1.05,color:"#ffd75e"});
  fx({type:"pillar",x:u.x,y:u.y,life:1.4,color:"#ffd75e"});
  burst(u.x,u.y,"#ffd75e",22,210,{vz:250,r:4});
  return r;
}
function flyToCastle(u){ /* 回城：傳送回亞丁城王座大廳守城，瞬間滿血滿魔（雙城對戰改回自己那邊城堡前） */
  if(dualActive())return recallToVillage(u,true);
  if(!u||!u.alive||!canFlyToCastle(u))return false;
  burst(u.x,u.y,"#ffd75e",26,190,{vz:200});
  fx({type:"ring",x:u.x,y:u.y,r:52,life:.7,color:"#ffd75e"});
  var cp=castleRespawnPos(u);
  u.x=cp.x+rand(-18,18);u.y=cp.y+rand(-12,12);u.vx=0;u.vy=0;u.lungeX=0;u.lungeY=0;
  u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;
  u.channel=0;u.retreat=false;
  u.recallCd=isHumanUnit(u)?0:BOT_RECALL_CD; /* 真人不讀秒；電腦回城冷卻 */
  var restored=castleFullRestore(u,"👑 回城 · 瞬間滿血滿魔");
  magicCircle(u.x,u.y,64,"#b87714");
  if(u.isPlayer){
    feed("👑 回城了 — 回捲直接傳送回亞丁城王座大廳，生命與魔力瞬間補滿（+"+restored.healed+" HP／+"+restored.mpBack+" MP）；守住持冠君主，敵人打破中庭守護塔掉皇冠即可奪冠，不需殺君主。回捲不讀秒，低血隨時再按回城滿血");
    
    var pp=iso(u.x,u.y);cam.x=pp.x;cam.y=pp.y;
  }else if(joined&&player&&u.faction===player.faction&&u.cls==="prince")
    feed("👑 "+FACTIONS[u.faction].name+" 君主「"+u.name+"」低血按回捲回城，瞬間滿血滿魔鎮守王座");
  updateHUD(true);
  return true;
}
function recallToVillage(u,manual){
  if(!u||!u.alive)return false;
  if(dualActive()){ /* 雙城對戰回捲：回自己那邊城堡前滿血滿魔，不回戰場中央的亞丁城鎮 */
    if(!isHumanUnit(u)&&(u.recallCd||0)>0)return false;
    var _side=dualSideOf(u.faction);
    if(DUAL.hp[_side]<=0){ /* 自己城已陷落：改回自己血盟村莊 */
      var _sp=FACTIONS[u.faction].spawn;u.x=_sp.x+((u.slot||0)-2)*26;u.y=_sp.y+((u.slot||0)%2?42:-10);
    }else{var _rp=dualRallyPos(u);u.x=_rp.x;u.y=_rp.y;}
    u.vx=0;u.vy=0;u.lungeX=0;u.lungeY=0;
    u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;u.channel=0;u.retreat=false;u.fleeing=false;
    u.recallCd=isHumanUnit(u)?0:BOT_RECALL_CD;
    var _restored=villageFullRestore(u,"🏰 回捲 · 回"+dualCastleName(_side)+"前瞬間滿血滿魔");
    if(u.isPlayer){feed("🏰 回捲回"+dualCastleName(_side)+"前了 — 生命與魔力瞬間補滿（+"+_restored.healed+" HP／+"+_restored.mpBack+" MP），跟盟友一起再攻對方城堡！");
      var _pp=iso(u.x,u.y);cam.x=_pp.x;cam.y=_pp.y;}
    updateHUD(true);return true;
  }
  if(canFlyToCastle(u)){ /* 奪城後：回捲不再回村，直接回城並瞬間滿血滿魔 */
    if(!isHumanUnit(u)&&(u.recallCd||0)>0)return false;
    return flyToCastle(u);
  }
  var housePlot=clanHousePlot(u.faction);
  if(housePlot?inMainVillage(u.x,u.y):inOwnVillage(u))return false; /* 買了盟屋：已在主村就不用傳送（recallPlayer 會直接滿血滿魔） */
  if(!isHumanUnit(u)&&(u.recallCd||0)>0)return false; /* 只有電腦有回捲冷卻，真人不讀秒 */
  burst(u.x,u.y,"#2e7a44",26,190,{vz:180});
  fx({type:"ring",x:u.x,y:u.y,r:52,life:.7,color:"#2e7a44"});
  var f=FACTIONS[u.faction];
  if(housePlot){u.x=MAIN_VILLAGE.x+((u.slot||0)-1)*44;u.y=MAIN_VILLAGE.y+110+((u.slot||0)%2?34:0);} /* 買了盟屋：按回捲直接回主村（亞丁城鎮中央） */
  else{u.x=f.spawn.x+((u.slot||0)-2)*26;u.y=f.spawn.y+((u.slot||0)%2?42:-10);}
  u.vx=0;u.vy=0;u.lungeX=0;u.lungeY=0;
  u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;
  u.recallCd=isHumanUnit(u)?0:BOT_RECALL_CD;u.channel=0;
  var restored=villageFullRestore(u,housePlot?"📜 回捲 · 直接回主村瞬間滿血滿魔":"📜 回捲 · 回村瞬間滿血滿魔");
  u.retreat=false;
  if(u.isPlayer){
    feed(housePlot?"📜 回捲直接回主村了 — 已買盟屋，按回捲直接傳送回主村亞丁城鎮，生命與魔力瞬間補滿（+"+restored.healed+" HP／+"+restored.mpBack+" MP，回捲不讀秒；奪城持有王冠後按回捲改為直接回城），馬上再出戰":
      "📜 回捲回村了 — 傳送回"+VILLAGES[u.faction].name+"，生命與魔力瞬間補滿（+"+restored.healed+" HP／+"+restored.mpBack+" MP，回捲不讀秒；買了盟屋後按回捲直接回主村，奪城持有王冠後改為直接回城），馬上再出戰");
    
    var pp=iso(u.x,u.y);cam.x=pp.x;cam.y=pp.y;
  }else if(manual!==true&&joined&&player&&u.faction===player.faction&&u.cls==="prince")
    feed("📜 "+FACTIONS[u.faction].name+" 君主「"+u.name+"」低血回捲"+(housePlot?"直接回主村":"回村")+"，瞬間滿血滿魔，馬上回戰場");
  updateHUD(true);
  return true;
}
function recallPlayer(){ /* 回捲按鈕／H 鍵：持冠回城、買了盟屋回主村、沒盟屋回村 */
  if(!joined||!player||matchState!=="playing")return;
  if(!player.alive){var rpp=respawnPlace(player);
    feed("📜 陣亡中 — 復活後會直接在"+(rpp==="castle"?"亞丁城王座大廳（你的血盟持有王冠）":rpp==="main"?"亞丁城鎮（已買盟屋）":"自己血盟村莊"+(phase===2?"（還沒買盟屋）":"")));return;}
  if(canFlyToCastle(player)){ /* 奪城後按回捲是回城 */
    if(netRole==="client")netSend({t:"recall"});
    if(zoneOf(player.x,player.y)===2){castleFullRestore(player,"👑 回城 · 瞬間滿血滿魔");
      feed("👑 你已經在亞丁城王座大廳 — 回捲讓生命與魔力瞬間補滿，繼續守住持冠君主（回捲不讀秒）");updateHUD(true);return;}
    flyToCastle(player);return;
  }
  if(hasClanHouse(player)&&inMainVillage(player.x,player.y)){if(netRole==="client")netSend({t:"recall"});
    villageFullRestore(player,"📜 回捲 · 主村瞬間滿血滿魔");
    feed("📜 你已經在主村 — 生命與魔力瞬間補滿（買了盟屋按回捲直接回主村、不讀秒；奪城持有皇冠後按回捲改為直接回城）");updateHUD(true);return;}
  if(!hasClanHouse(player)&&inOwnVillage(player)){if(netRole==="client")netSend({t:"recall"});
    villageFullRestore(player,"📜 回捲 · 瞬間滿血滿魔");
    feed("📜 你已經在自己血盟村莊 — 生命與魔力瞬間補滿（回捲不讀秒、隨時可按；買了盟屋後按回捲直接回主村，奪城持有王冠後改為直接回城）");updateHUD(true);return;}
  if(netRole==="client")netSend({t:"recall"});
  recallToVillage(player,true);
}
function flyPlayerToCastle(){ /* 回城按鈕／C 鍵（奪城後才顯示，與回捲同效） */
  if(!joined||!player||matchState!=="playing")return;
  if(!canFlyToCastle(player)){feed("👑 還沒奪城 — 回捲依盟屋回主村或自己村莊瞬間滿血滿魔；你的血盟拿到王冠後，按回捲（H）就改為直接回亞丁城王座大廳並瞬間滿血滿魔");return;}
  if(!player.alive){feed("👑 陣亡中 — 復活後會直接在亞丁城王座大廳（你的血盟持有王冠）");return;}
  if(netRole==="client")netSend({t:"castle"});
  if(zoneOf(player.x,player.y)===2){castleFullRestore(player,"👑 回城 · 瞬間滿血滿魔");
    feed("👑 你已經在亞丁城王座大廳守城 — 生命與魔力瞬間補滿，守住持冠君主（回捲不讀秒）");updateHUD(true);return;}
  flyToCastle(player);
}

/* ================= MMORPG（天堂W模型）：變身卡／任務追蹤／小地圖／世界地圖探索 ================= */
var DOLLS=[ /* 變身卡（原創造型）：翅膀展開＋光環，攻擊/防禦/加速/再生提升 */
 {name:"死亡騎士",icon:"💀",color:"#8a1420",hex:0x8a1420},
 {name:"巴風特",icon:"🐐",color:"#c9a227",hex:0xc9a227},
 {name:"克特",icon:"👹",color:"#3a4470",hex:0x3a4470},
 {name:"安塔瑞斯",icon:"🐉",color:"#a8894a",hex:0xa8894a},
 {name:"黑暗妖精女王",icon:"🗡️",color:"#5e4e7a",hex:0x5e4e7a}
];
function applyDoll(u,idx,quiet){ /* 變身 45 秒：BUFF 全開、翅膀與光環由 3D 造型呈現 */
  if(!u||!u.alive)return false;
  var now=performance.now();
  if(now<(u.dollCdUntil||0))return false;
  u.dollForm=((idx%DOLLS.length)+DOLLS.length)%DOLLS.length;
  u.dollUntil=now+45000;u.dollCdUntil=now+60000;
  BUFF_DEFS.forEach(function(d){applyBuffDef(u,d,45);}); /* 變身：十種BUFF全開45秒（只給自己） */
  var d=DOLLS[u.dollForm];
  burst(u.x,u.y,d.color,36,240,{vz:280,r:4.4});
  fx({type:"ring",x:u.x,y:u.y,r:86,life:1.1,color:d.color});
  fx({type:"pillar",x:u.x,y:u.y,life:1.3,color:d.color});
  magicCircle(u.x,u.y,66,d.color);
  addFloater(u.x,u.y,"🧸 變身 · "+d.name,d.color,17,64);
  if(u.isPlayer&&!quiet){
    feed("🧸 變身卡「"+d.name+"」登場 — 翅膀展開，攻擊／防禦／加速／再生提升 45 秒（冷卻 60 秒，再按變身換下一種造型）");
    
  }
  return true;
}
function transformPlayer(){
  if(!joined||!player||matchState!=="playing")return;
  if(!player.alive){feed("🧸 陣亡中 — 復活後再變身");return;}
  var left=Math.ceil(((player.dollCdUntil||0)-performance.now())/1000);
  if(left>0){feed("🧸 變身卡冷卻中 — 還要 "+left+" 秒（目前造型："+DOLLS[player.dollForm||0].name+"）");return;}
  if(netRole==="client")netSend({t:"doll"});
  applyDoll(player,(player.dollForm==null?-1:player.dollForm)+1);
  updateHUD(true);
}
function currentZoneInfo(u){ /* 開放世界區域判定：主城／村莊／獵場／荒原 */
  var z=zoneOf(u.x,u.y);
  if(z===2)return{name:"北城亞丁城 · 內城中庭",sub:crownHolder===u.faction?"👑 持冠血盟守城 · 回捲直接回城滿血":crownDropped?"👑 皇冠已從守護塔掉落 · 直接奪冠":"🗼 守護塔在中庭 · 打破中庭守護塔掉皇冠可奪，不需再殺君主"};
  if(z===1)return{name:"北城亞丁城庭院",sub:"🏰 外城牆與內城牆之間 · 外城左右兩門、內城一門 · 城牆八名弓手、城內八名城堡警衛"};
  if(inCastle(u.x,u.y))return{name:"北城 · 亞丁城",sub:"🏰 血盟攻城核心"};
  var z2=zoneOf2(u.x,u.y);
  if(z2===2)return{name:"南城艾爾摩城 · 內城",sub:dualActive()?"🏰 雙城對戰：南邊城主"+FACTIONS[DUAL.south].name+"入主南城艾爾摩城，魔女賽尼斯守王座放技能攻擊北邊軍":"🗼 艾爾摩城守護塔在中庭 · 打破守護塔掉王冠 · 賽尼斯與八名城堡警衛守城打人"};
  if(z2===1)return{name:"南城艾爾摩城庭院",sub:"🏰 艾爾摩城兩個外城門、一個內城門（城門要打破才能進）· 破內城門進內城打守護塔掉王冠 · 城牆八名弓手、城內八名城堡警衛會打人"};
  if(inCastle2(u.x,u.y))return{name:"南城 · 艾爾摩城",sub:"🏰 與北城亞丁城大小一樣、南北對望，兩城都會攻擊"};
  if(inMainVillage(u.x,u.y))return dualActive()
    ?{name:"亞丁城鎮 · 雙城戰場",sub:"⚔️ 地圖正中央主村 · 兩城之間交戰區 · 安全區暫停，兩軍在此互打"}
    :{name:"亞丁城鎮 · 主村",sub:"🏰 主村在地圖正中央 · 路線連著六村與南北兩城 · 🕊️ 中立安全區 · 商店 NPC · 盟屋"};
  for(var i=0;i<VILLAGES.length;i++){var v=VILLAGES[i];
    var dx=(u.x-v.x)/v.rx,dy=(u.y-v.y)/v.ry;
    if(dx*dx+dy*dy<=1)return{name:v.name,sub:(i===u.faction?"🏠 自己血盟村莊 · 安全區瞬間滿血":"🕊️ 安全區 · 村內不可 PK")};}
  var best=null,bd=1e12;
  HUNT_ZONES.forEach(function(hz){var d=Math.hypot(u.x-hz.x,u.y-hz.y);if(d<bd){bd=d;best=hz;}});
  if(best&&bd<best.r+90)return{name:best.name,sub:"🐺 野外練功區 · PK 區 · 怪掉裝備金幣"};
  return{name:"荒原野外",sub:"🌍 開放世界探索 · 野外 PK 區"};
}
var lastZoneName="",zoneBannerUntil=0;
function questInfo(){
  var recallTxt=(joined&&player&&canFlyToCastle(player))?"📜 回捲＝回城王座大廳滿血":(joined&&player&&hasClanHouse(player))?"📜 回捲＝直接回主村滿血":"📜 回捲＝回自己村莊滿血（買了盟屋後直接回主村、奪城後改回城）";
  if(phase===1){var b=getBoss();
    return{title:"野外練功（怪物 Lv.1～100）· 圍攻世界王（BOSS 會放技能）",
      sub:(b&&b.alive?"🌌 "+b.name+" 在"+(b.spotLabel||"野外")+" · 血量 "+Math.ceil(b.hp)+"/"+b.maxHp:"🌌 世界王 約 "+Math.max(0,Math.ceil(bossTimer))+" 秒後出現")+
        " · 攻城倒數 "+fmtTime(Math.max(0,timeLeft-SIEGE_TIME-POST_TIME))+"<br>"+recallTxt+" · 🧸 T 變身 · 🗺 M 地圖"};}
  if(postSiege&&DUAL){var _ms=player?dualSideOf(player.faction):0;
    return{title:"雙城對戰：攻打"+dualCastleName(1-_ms),
      sub:"🛡️ 你站"+(_ms===0?"北城":"南城")+"邊（盟友 "+dualSideNames(_ms)+"）對 "+dualSideNames(1-_ms)+
        " · 比分 北城 "+Math.floor(DUAL.score[0])+" : "+Math.floor(DUAL.score[1])+" 南城"+
        " · 守護塔 北城 "+Math.ceil(DUAL.hp[0]/DUAL.maxHp*100)+"%／南城 "+Math.ceil(DUAL.hp[1]/DUAL.maxHp*100)+"%（破外城門→內城門→打守護塔掉王冠，兩城各八弓手八警衛）"+
        " · 剩餘 "+fmtTime(timeLeft)+"<br>📜 回捲＝回自己城堡前滿血 · 🧸 T 變身 · 🗺 M 地圖"};}
  if(crownHolder>=0&&player&&crownHolder===player.faction)
    return{title:"守城：守住中庭守護塔",sub:"👑 敵人打破中庭守護塔掉皇冠即可奪冠，不需殺君主 · 剩餘 "+fmtTime(timeLeft)+"<br>"+recallTxt};
  if(crownHolder>=0){var hp2=princeOf(crownHolder);
    return{title:"奪冠：打破中庭守護塔掉皇冠",sub:"👑 "+FACTIONS[crownHolder].name+"持有王冠 · 破外城左／右門→內城一門→打中庭守護塔掉皇冠可奪，不需殺君主 · 剩餘 "+fmtTime(timeLeft)+"<br>"+recallTxt};}
  return{title:siegeScaleText()+"：攻城車分攻外城左門與右門",
    sub:("🏰 攻城車存活 "+SIEGE_CARS.filter(function(c){return c.alive;}).length+"/"+siegeCarTotal()+(isBigSiege()?"（左門兩台、右門兩台撞門）":"（左門一台、右門一台撞門；有三名玩家變大攻城5分鐘）")+" · 電腦會自己打怪打人 · ")+
      "🏰 外城左右兩門 "+gateText(false)+" → 🚪 內城一門 "+gateText(true)+
      " → 🗼 中庭守護塔 "+(crownDropped?"已打破，皇冠掉落可奪":Math.ceil(towerHp))+
      "（王座旁反王肯恩 "+(KING.alive?Math.ceil(KING.hp):"已倒下")+" 守塔干擾）<br>"+recallTxt};
}
var STORY_QUEST_LINE=""; /* 紅獅傳說目前章節目標（劇情模組即時更新，任務追蹤同步顯示） */
var _questInfoBase=questInfo;
questInfo=function(){var q=_questInfoBase();if(STORY_QUEST_LINE)q.sub+="<br>"+STORY_QUEST_LINE;return q;};
var _mapStaticCache={};
function drawMapBase(c,W,H,labels){ /* 世界地圖：靜態底圖快取（地形/村莊/城牆不變就不重畫），只重畫動態點（單位/BOSS/攻城車）— UI 更新優化 */
  var sx=W/WORLD.w,sy=H/WORLD.h;
  var gateBits=GATE_OBJS.concat(INNER_OBJS).concat(SOUTH_GATES).map(function(gt){return gt.broken?1:0;}).join("");
  var key=W+"x"+H+(labels?"L":"")+"|"+matchNo+"|"+gateBits; /* 村莊/獵場位置同一局固定，matchNo 已代表整張隨機地圖，不再每次拼字串 */
  var cached=_mapStaticCache[key];
  if(!cached){ /* 底圖只在地圖隨機/城門破損時重畫一次，其餘時間貼圖 */
    var off=document.createElement("canvas");off.width=W;off.height=H;
    drawMapStatic(off.getContext("2d"),W,H,labels);
    _mapStaticCache={};_mapStaticCache[key]=off;cached=off;}
  c.drawImage(cached,0,0);
  drawMapDynamic(c,W,H,labels);
}
function drawMapStatic(c,W,H,labels){ /* 靜態底圖：荒原、官道、獵場、村莊、主城、王城 */
  var sx=W/WORLD.w,sy=H/WORLD.h;
  var g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,"#1a2436");g.addColorStop(.45,"#16241c");g.addColorStop(1,"#241c14");
  c.fillStyle=g;c.fillRect(0,0,W,H);
  c.strokeStyle="rgba(216,178,90,.16)";c.lineWidth=1;
  for(var gx=0;gx<=WORLD.w;gx+=800){c.beginPath();c.moveTo(gx*sx,0);c.lineTo(gx*sx,H);c.stroke();}
  for(var gy=0;gy<=WORLD.h;gy+=800){c.beginPath();c.moveTo(0,gy*sy);c.lineTo(W,gy*sy);c.stroke();}
  HUNT_ZONES.forEach(function(hz){c.beginPath();c.arc(hz.x*sx,hz.y*sy,hz.r*sx,0,7);
    c.fillStyle="rgba(74,222,128,.10)";c.fill();c.strokeStyle="rgba(74,222,128,.35)";c.stroke();
    if(labels){c.fillStyle="rgba(187,247,208,.85)";c.font="700 13px sans-serif";c.textAlign="center";
      c.fillText("🐺"+hz.name,hz.x*sx,hz.y*sy+4);}});
  /* 路線以地圖正中央主村為樞紐：六村→主村、主村→北城、主村→南城（路線也連著主村） */
  roadSegments().forEach(function(s,si){
    c.strokeStyle=si<6?"rgba(232,220,192,.4)":(si===6?"rgba(255,215,94,.75)":"rgba(196,181,253,.75)");
    c.lineWidth=Math.max(1.5,W/420)*(si<6?1:1.5);
    c.beginPath();c.moveTo(s.ax*sx,s.ay*sy);c.lineTo(s.bx*sx,s.by*sy);c.stroke();});
  function town(x,y,rx,ry,col,name,icon){
    c.beginPath();c.ellipse(x*sx,y*sy,rx*sx,ry*sy,0,0,7);
    c.fillStyle=col+"33";c.fill();c.strokeStyle=col;c.lineWidth=2;c.stroke();
    c.fillStyle="#fff7dd";c.font="900 "+(labels?15:11)+"px sans-serif";c.textAlign="center";
    c.fillText(icon,x*sx,y*sy+5);
    if(labels){c.font="900 16px sans-serif";c.fillText(name,x*sx,y*sy+ry*sy+19);}
  }
  VILLAGES.forEach(function(v,i){town(v.x,v.y,v.rx,v.ry,FACTIONS[i].color,v.name,FACTIONS[i].icon);});
  town(MAIN_VILLAGE.x,MAIN_VILLAGE.y,MAIN_VILLAGE.rx,MAIN_VILLAGE.ry,"#ffd75e","亞丁城鎮·主村（地圖正中央）","🏰"); /* 主村在地圖正中央，八條路線在此匯集 */
  c.fillStyle="rgba(120,90,40,.55)";c.strokeStyle="#ffd75e";c.lineWidth=2.5;
  c.fillRect(CASTLE.x*sx,CASTLE.y*sy,CASTLE.w*sx,CASTLE.h*sy);
  c.strokeRect(CASTLE.x*sx,CASTLE.y*sy,CASTLE.w*sx,CASTLE.h*sy);
  c.fillStyle="#ffe9a8";c.font="900 "+(labels?16:12)+"px sans-serif";c.textAlign="center";
  c.fillStyle="rgba(90,60,110,.5)";c.strokeStyle="#c4b5fd";
  c.fillRect(INNER_CASTLE.x*sx,INNER_CASTLE.y*sy,INNER_CASTLE.w*sx,INNER_CASTLE.h*sy);
  c.strokeRect(INNER_CASTLE.x*sx,INNER_CASTLE.y*sy,INNER_CASTLE.w*sx,INNER_CASTLE.h*sy);
  GATE_OBJS.concat(INNER_OBJS).concat(SOUTH_GATES).forEach(function(gt){ /* 六城門：北城亞丁城三門＋南城艾爾摩城三門，破門變綠 */
    c.beginPath();c.arc(gt.x*sx,gt.y*sy,labels?6:4,0,7);
    c.fillStyle=gt.broken?"#4ade80":"#fbbf24";c.fill();c.strokeStyle="#000";c.lineWidth=1;c.stroke();});
  c.fillStyle="#ffe9a8";c.font="900 "+(labels?16:12)+"px sans-serif";c.textAlign="center";
  c.fillText("👑 北城·亞丁城",(CASTLE.x+CASTLE.w/2)*sx,(CASTLE.y+CASTLE.h/2)*sy+5);
  c.fillStyle="rgba(90,60,110,.55)";c.strokeStyle="#c4b5fd";c.lineWidth=2.5;
  c.fillRect(CASTLE2.x*sx,CASTLE2.y*sy,CASTLE2.w*sx,CASTLE2.h*sy);
  c.strokeRect(CASTLE2.x*sx,CASTLE2.y*sy,CASTLE2.w*sx,CASTLE2.h*sy);
  c.fillStyle="rgba(60,40,90,.5)";
  c.fillRect(CASTLE2_INNER.x*sx,CASTLE2_INNER.y*sy,CASTLE2_INNER.w*sx,CASTLE2_INNER.h*sy);
  c.strokeRect(CASTLE2_INNER.x*sx,CASTLE2_INNER.y*sy,CASTLE2_INNER.w*sx,CASTLE2_INNER.h*sy);
  c.fillStyle="#e9d5ff";c.font="900 "+(labels?16:12)+"px sans-serif";c.textAlign="center";
  c.fillText("🏰 南城·艾爾摩城",(CASTLE2.x+CASTLE2.w/2)*sx,(CASTLE2.y+CASTLE2.h/2)*sy+5);
  if(labels){c.font="700 11px sans-serif";c.fillStyle="rgba(233,213,255,.9)";
    c.fillText("艾爾摩城外城左門",CASTLE2_GATE_W.x*sx,(CASTLE2_GATE_W.y-64)*sy);
    c.fillText("艾爾摩城外城右門",CASTLE2_GATE_E.x*sx,(CASTLE2_GATE_E.y-64)*sy);
    c.fillText("艾爾摩城內城門",CASTLE2_INNER_GATE.x*sx,(CASTLE2_INNER_GATE.y-64)*sy);
    c.fillText("🗼艾爾摩城守護塔",CASTLE2_KEEP.x*sx,(CASTLE2_KEEP.y-64)*sy);}
  if(labels){c.font="700 11px sans-serif";c.fillStyle="rgba(255,233,168,.9)";
    c.fillText("外城左門",GATE_W.x*sx,(GATE_W.y-64)*sy);c.fillText("外城右門",GATE_E.x*sx,(GATE_E.y-64)*sy);c.fillText("內城一門",INNER_GATE.x*sx,(INNER_GATE.y+64)*sy);
    c.fillText("🗼中庭守護塔",GUARD_TOWER.x*sx,(GUARD_TOWER.y-64)*sy);c.fillText("王座",THRONE.x*sx,(THRONE.y-40)*sy);}
}
function drawMapDynamic(c,W,H,labels){ /* 動態層：世界王／攻城車／單位點／玩家光圈（每次只畫這些） */
  var sx=W/WORLD.w,sy=H/WORLD.h;
  var b=getBoss();
  if(b&&b.alive){c.font=(labels?20:15)+"px sans-serif";c.fillText("🌌",b.x*sx,b.y*sy+6);
    if(labels){c.font="900 12px sans-serif";c.fillStyle="#f5d0fe";c.fillText(b.name,b.x*sx,b.y*sy-16);}}
  SIEGE_CARS.forEach(function(car){if(!car.alive)return;
    c.font=(labels?20:14)+"px sans-serif";c.fillText("🏰",car.x*sx,car.y*sy+6);
    if(labels){c.font="900 11px sans-serif";c.fillStyle="#ffe9a8";c.fillText(car.name,car.x*sx,car.y*sy-14);}});
  units.forEach(function(u){if(!u.alive)return;
    var mine=player&&(u.faction===player.faction||dualAllyF(player.faction,u.faction)); /* 雙城同邊盟友也顯示綠點 */
    c.beginPath();c.arc(u.x*sx,u.y*sy,u.isPlayer?5:(mine?3.4:2.2),0,7);
    c.fillStyle=u.isPlayer?"#ffffff":mine?"#2e7a44":FACTIONS[u.faction].color;c.fill();
    if(u.cls==="prince"&&crownHolder===u.faction){c.font="19px sans-serif";c.fillText("👑",u.x*sx,u.y*sy-11);}});
  if(player&&player.alive){var px=player.x*sx,py=player.y*sy;
    c.beginPath();c.arc(px,py,9+Math.sin(performance.now()/220)*2,0,7);
    c.strokeStyle="#ffd75e";c.lineWidth=2;c.stroke();}
}
function drawMiniMap(){
  var cv=$("miniMap");if(!cv||!joined)return;
  var _t0=performance.now();
  var c=cv.getContext("2d");c.clearRect(0,0,176,176); /* 小地圖解析度降低：176px畫布放大顯示，地圖照常看、繪圖更省 */
  c.save();c.beginPath();c.arc(88,88,86,0,7);c.clip();
  drawMapBase(c,176,176,false);c.restore();
  perfPart("mini",performance.now()-_t0);
}
function drawWorldMap(){
  var cv=$("wmCanvas");if(!cv)return;
  drawMapBase(cv.getContext("2d"),960,712,true);
  var info=$("wmInfo");if(!info)return;
  var zi=player?currentZoneInfo(player):{name:"開放世界",sub:""};
  var infoHtml="📍 你在 <b>"+zi.name+"</b>（"+zi.sub+"）· "+(dualActive()&&player?("⚔️ 雙城對戰：你站"+(dualSideOf(player.faction)===0?"北城":"南城")+"邊（盟友 "+dualSideNames(dualSideOf(player.faction))+"），攻打"+dualCastleName(1-dualSideOf(player.faction))+"；比分 北城 "+Math.floor(DUAL.score[0])+" : "+Math.floor(DUAL.score[1])+" 南城，傳送只用回捲回自己城堡前"):phase===1?"野外練功階段：可傳送亞丁城鎮／獵場／世界王 探索":"攻城階段：傳送只用回捲——"+
    (player&&canFlyToCastle(player)?"你的血盟持有王冠，按回捲直接回城王座大廳並瞬間滿血滿魔":"買了盟屋按回捲直接回主村、沒盟屋回自己村莊，持冠後回捲改為回城"))+
    " · 白點是你、綠點是血盟成員、👑 是持冠君主、🌌 是世界王";
  if(info._h!==infoHtml){info._h=infoHtml;info.innerHTML=infoHtml;perfWrite(1);}
}
function openWorldMap(){var w=$("worldMap");if(!w)return;if(window.__closeOtherModals)window.__closeOtherModals("world");if(window.__modalReturnSave)window.__modalReturnSave();w.hidden=false;drawWorldMap();}
function closeWorldMap(){var w=$("worldMap");if(w&&!w.hidden){w.hidden=true;if(window.__modalReturnRestore)window.__modalReturnRestore();}}
function travelUnit(u,kind){ /* 世界地圖傳送：練功階段探索亞丁／獵場／BOSS，攻城不開放以免繞過城門 */
  if(!u||!u.alive)return false;
  if(kind==="village")return recallToVillage(u,true);
  if(dualActive()){if(u.isPlayer)feed("⚔️ 雙城對戰中不能傳送探索 — 按回捲回自己城堡前滿血，跟盟友一起攻打"+dualCastleName(1-dualSideOf(u.faction)));return false;}
  if(phase!==1&&!postSiege){if(u.isPlayer)feed("🗺 攻城階段不能傳送探索 — 用回捲："+(canFlyToCastle(u)?"按回捲直接回城王座大廳滿血守城":"買了盟屋按回捲直接回主村、沒盟屋回自己村莊，持冠後回捲改為回城"));return false;}
  var tx=null,ty=null,label="";
  if(kind==="main"){tx=MAIN_VILLAGE.x+rand(-90,90);ty=MAIN_VILLAGE.y+86+rand(-30,30);label="🏰 亞丁城鎮";}
  else if(kind==="hunt"){var best=null,bd=1e12;
    HUNT_ZONES.forEach(function(hz){var d=Math.hypot(u.x-hz.x,u.y-hz.y);if(d<bd&&d>hz.r){bd=d;best=hz;}});
    if(!best)best=HUNT_ZONES[9];
    tx=best.x+rand(-70,70);ty=best.y+best.r*.55;label="🐺 "+best.name;}
  else if(kind==="boss"){var b=getBoss();
    if(!b||!b.alive){if(u.isPlayer)feed("🌌 世界王 還沒出現 — 約 "+Math.max(0,Math.ceil(bossTimer))+" 秒後在野外登場");return false;}
    tx=b.x+rand(-260,260);ty=b.y+300;label="🌌 "+b.name;}
  else return false;
  burst(u.x,u.y,"#67e8f9",26,200,{vz:210});
  u.x=clamp(tx,40,WORLD.w-40);u.y=clamp(ty,40,WORLD.h-40);
  u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;u.retreat=false;
  burst(u.x,u.y,"#67e8f9",32,220,{vz:240,r:4});
  fx({type:"ring",x:u.x,y:u.y,r:78,life:.95,color:"#67e8f9"});
  fx({type:"pillar",x:u.x,y:u.y,life:1.2,color:"#67e8f9"});
  addFloater(u.x,u.y,"🗺 傳送 · "+label,"#a5f3fc",16,58);
  if(kind==="main")villageFullRestore(u,"🏰 亞丁城鎮 · 瞬間滿血滿魔");
  if(u.isPlayer){feed("🗺 你傳送到"+label+" — 開放世界探索，自動戰鬥繼續（回捲隨時可按）");
    var pp=iso(u.x,u.y);cam.x=pp.x;cam.y=pp.y;}
  updateHUD(true);return true;
}
function worldTravel(kind){
  closeWorldMap();
  if(!joined||!player||matchState!=="playing")return;
  if(kind==="village"){recallPlayer();return;}
  if(netRole==="client")netSend({t:"travel",kind:kind});
  travelUnit(player,kind);
}
function updatePhaseClock(){ /* 左上只顯示打怪／攻城／攻城結束時間：目前階段倒數亮起、未到顯示3:00、已過變淡 */
  var seg,huntT,siegeT,postT;
  if(matchState==="settlement"){seg="done";huntT=0;siegeT=0;postT=0;}
  else if(phase===1){seg="hunt";huntT=Math.max(0,timeLeft-SIEGE_TIME-POST_TIME);siegeT=siegeDuration();postT=POST_TIME;} /* 攻城段預覽：未滿三名玩家顯示3:00、滿三名顯示5:00 */
  else if(postSiege){seg="post";huntT=0;siegeT=0;postT=Math.max(0,timeLeft);}
  else{seg="siege";huntT=0;siegeT=Math.max(0,timeLeft-POST_TIME);postT=POST_TIME;}
  setTextCached("pcHuntT",fmtTime(huntT));setTextCached("pcSiegeT",fmtTime(siegeT));setTextCached("pcPostT",fmtTime(postT));
  if(typeof updateDualPick==="function")updateDualPick(); /* 雙城陣營鈕：人數/冷卻即時更新（簽名快取不重繪） */
  if(hudCache.pcSeg!==seg){hudCache.pcSeg=seg;
    [["pcHunt","hunt"],["pcSiege","siege"],["pcPost","post"]].forEach(function(pr){
      var el=$(pr[0]);if(!el)return;
      el.classList.toggle("on",seg===pr[1]);
      el.classList.toggle("done",seg==="done"||(seg==="siege"&&pr[1]==="hunt")||(seg==="post"&&pr[1]!=="post"));});}
}
function updateMmoHud(){ /* 任務追蹤＋區域橫幅＋小地圖＋變身按鈕（跟 HUD 同頻、降頻繪圖） */
  if(!joined||!player)return;
  var _t0=performance.now();
  var zi=currentZoneInfo(player);
  /* 以前的主線任務視窗還回來（2026-12-28）：依階段顯示目標，✕可關、◆任務小按鈕重開 */
  var _qt,_qs;
  if(matchState==="settlement"){_qt="🏁 結算中，下一輪即將開始";_qs="選職業下一輪再戰 · 目前在 "+zi.name;}
  else if(phase===1){_qt="🐺 野外打怪升級，累積金幣與裝備";
    _qs="攻城倒數 "+fmtTime(Math.max(0,timeLeft-SIEGE_TIME-POST_TIME))+" · 目前在 "+zi.name;}
  else if(postSiege&&DUAL){var _ms2=dualSideOf(player.faction);
    _qt="⚔️ 雙城對戰：攻打"+dualCastleName(1-_ms2);
    _qs="你站"+(_ms2===0?"北城":"南城")+"邊 · 比分 北 "+Math.floor(DUAL.score[0])+" : "+Math.floor(DUAL.score[1])+" 南 · 目前在 "+zi.name;}
  else{_qt="⚔️ "+siegeName()+"：破外門→內門→守護塔奪冠";
    _qs=(crownHolder>=0?"👑 "+FACTIONS[crownHolder].name+"守城中":"王冠還沒被奪下")+" · 目前在 "+zi.name;}
  setTextCached("questText",_qt);setTextCached("questSub",_qs);
  setTextCached("miniZone",zi.name);
  if(zi.name!==lastZoneName){lastZoneName=zi.name;zoneBannerUntil=performance.now()+2600;
    setTextCached("zoneName",zi.name);setTextCached("zoneSub",zi.sub);}
  var zb=$("zoneBanner"),zbShow=performance.now()<zoneBannerUntil;
  if(zb&&hudCache.zoneShow!==zbShow){hudCache.zoneShow=zbShow;zb.classList.toggle("show",zbShow);perfWrite(1);}
  var pt=$("portrait");
  if(pt){var pic=player.dollUntil>performance.now()?DOLLS[player.dollForm||0].icon:CLASSES[player.cls].icon;
    if(hudCache.portrait!==pic){hudCache.portrait=pic;pt.textContent=pic;
      pt.style.borderColor=FACTIONS[player.faction].color;}}
  var db=$("dollBtn");
  if(db){var cdLeft=Math.ceil(((player.dollCdUntil||0)-performance.now())/1000);
    var dtxt=player.dollUntil>performance.now()?"🧸 "+DOLLS[player.dollForm||0].name:cdLeft>0?"🧸 變身 "+cdLeft+"秒":"🧸 變身";
    if(hudCache.dollTxt!==dtxt){hudCache.dollTxt=dtxt;db.textContent=dtxt;
      db.classList.toggle("on",player.dollUntil>performance.now());}}
  if(hudTick%12===0)drawMiniMap(); /* 修卡片：小地圖降頻重畫 */
  var wm=$("worldMap");if(wm&&!wm.hidden&&hudTick%12===0)drawWorldMap();
  perfPart("mmo",performance.now()-_t0);
}
(function bindMmo(){
  var mb=$("mapBtn");if(mb)mb.addEventListener("click",openWorldMap);
  var mw=$("miniWrap");if(mw)mw.addEventListener("click",openWorldMap);
  var wc=$("wmClose");if(wc)wc.addEventListener("click",closeWorldMap);
  var cb=$("clanBtn");if(cb)cb.addEventListener("click",function(){if(joined&&matchState==="playing")openMenu();});
  var db=$("dollBtn");if(db)db.addEventListener("click",transformPlayer);
  var btns=document.querySelectorAll("[data-wm]");
  for(var i=0;i<btns.length;i++)(function(b){b.addEventListener("click",function(){worldTravel(b.getAttribute("data-wm"));});})(btns[i]);
  var wm=$("worldMap");if(wm)wm.addEventListener("click",function(e){if(e.target===wm)closeWorldMap();});
})();

var WALL_GUARDS=[];
function resetGate(){GATE_OBJS.forEach(function(o){o.hp=GATE_MAX;o.maxHp=GATE_MAX;o.broken=false;o.alive=true;o.warn={};});
  gateWarn={};syncGateState();} /* 外城左右兩門固定血量重置 */
function resetWallGuards(){ /* 兩城城防：城牆上各八名弓手＋城內各八名城堡警衛（會主動追打闖入者）
   弓手崗位：外城左門兩名、右門兩名、內城門兩名、正面城牆兩名（站塔樓/城牆上射擊）；
   城堡警衛崗位：外城左門內兩名、右門內兩名、內城門內兩名、守護塔旁兩名（地面近戰追打）。 */
  var posts=[];
  function archers(castle,gates,frontY,frontLabel){
    gates.forEach(function(gt){
      var vert=(gt.side==="e"||gt.side==="w");
      posts.push({castle:castle,kind:"archer",x:gt.x+(vert?32:-164),y:gt.y+(vert?-164:32),z:94,gate:gt.name,inner:gt.inner,side:-1,tier:1});
      posts.push({castle:castle,kind:"archer",x:gt.x+(vert?-16:138),y:gt.y+(vert?138:-16),z:176,gate:gt.name,inner:gt.inner,side:1,tier:2});
    });
    [-154,154].forEach(function(off,i){ /* 正面城牆弓手：北城南牆／南城北牆各兩名 */
      posts.push({castle:castle,kind:"archer",x:CX+off,y:frontY,z:94,gate:frontLabel,inner:false,side:i?1:-1,tier:1});
    });
  }
  function guards(castle,outerL,outerR,innerGate,innerDir,tower,towerDir){
    [[outerL.x+95,outerL.y-70],[outerL.x+95,outerL.y+70],
     [outerR.x-95,outerR.y-70],[outerR.x-95,outerR.y+70]].forEach(function(pt){
      posts.push({castle:castle,kind:"guard",x:pt[0],y:pt[1],z:0,gate:castle?"艾爾摩城外城門":"亞丁城外城門",inner:false,postZone:1,side:pt[0]<CX?-1:1,tier:0});});
    [[innerGate.x-80,innerGate.y+innerDir*95],[innerGate.x+80,innerGate.y+innerDir*95]].forEach(function(pt){
      posts.push({castle:castle,kind:"guard",x:pt[0],y:pt[1],z:0,gate:castle?"艾爾摩城內城門":"亞丁城內城門",inner:true,postZone:2,side:pt[0]<CX?-1:1,tier:0});});
    [[tower.x-150,tower.y+towerDir*40],[tower.x+150,tower.y+towerDir*40]].forEach(function(pt){
      posts.push({castle:castle,kind:"guard",x:pt[0],y:pt[1],z:0,gate:castle?"艾爾摩城守護塔":"亞丁城守護塔",inner:true,postZone:2,side:pt[0]<CX?-1:1,tier:0});});
  }
  archers(0,GATE_OBJS.concat(INNER_OBJS),CASTLE.y+CASTLE.h,"亞丁城南牆");
  guards(0,GATE_W,GATE_E,INNER_S,-1,GUARD_TOWER,1);
  archers(1,SOUTH_GATES,CASTLE2.y,"艾爾摩城北牆");
  guards(1,CASTLE2_GATE_W,CASTLE2_GATE_E,CASTLE2_INNER_GATE,1,CASTLE2_KEEP,-1);
  WALL_GUARDS=posts.map(function(pt,i){
    var isGuardKind=pt.kind==="guard",hp=isGuardKind?900:580; /* 城堡警衛900血、弓手580血，固定不變 */
    return{id:200+i,x:pt.x,y:pt.y,homeX:pt.x,homeY:pt.y,z:pt.z,castle:pt.castle,kind:pt.kind,
      cls:isGuardKind?"knight":"elf",gatePost:pt.gate,innerPost:pt.inner,postZone:pt.postZone||(pt.inner?2:1),
      side:pt.side,tier:pt.tier,isGuard:true,
      name:(pt.castle?"艾爾摩城":"亞丁城")+(isGuardKind?"城堡警衛":"弓手"),faction:-1,
      hp:hp,maxHp:hp,alive:true,respawn:0,atkTimer:rand(.2,1.2),atkMul:isGuardKind?1.7:1,
      flash:0,poisonT:0,poisonDps:0,poisonSrc:null,stun:0,slow:0,stealth:0,speedBuff:0,buffAtk:0,
      vx:0,vy:0,moving:false,retreat:false,target:null,
      dir:pt.side<0?1:-1,walk:rand(0,6),face:pt.castle?-Math.PI/2:Math.PI/2,swing:0,swingDur:.36,swingCombo:0};
  });
}
function castleZone(castle,x,y){return castle?zoneOf2(x,y):zoneOf(x,y);}
function guardOwnerFaction(g){ /* 弓手/警衛所屬守方：雙城為該城城主血盟，攻城北城為持冠血盟、南城為賽尼斯 */
  if(dualActive())return dualOwner(g.castle);
  return g.castle?-95:crownHolder;}
function guardEnemyOf(g,faction){ /* 誰是這名弓手/警衛的敵人：雙城只打敵邊；攻城南城守軍打所有血盟、北城守軍不打持冠血盟 */
  if(faction===undefined||faction===null)return false;
  if(dualActive())return dualSideOf(faction)===1-g.castle;
  if(g.castle)return faction>=0;
  return faction!==crownHolder;}
function guardReachable(u,g){ /* 弓手/警衛與目標之間城門是否已破（不隔著未破城門互打） */
  if(!u||!g)return false;var z=castleZone(g.castle,u.x,u.y);
  if(g.kind!=="guard")return g.innerPost?z>=1:z<=1; /* 弓手：外門/正面牆守城外與庭院，內門守庭院與內城 */
  if(z>=g.postZone)return true; /* 闖入者已進到警衛崗位層或更深 */
  var outerBroken=g.castle?southOuterBroken():gateBroken;
  var innerIsBroken=g.castle?SOUTH_INNER_OBJ.broken:innerBroken;
  if(g.postZone===1)return outerBroken; /* 外城門警衛：門破了才追出城外 */
  return z===1?innerIsBroken:(innerIsBroken&&outerBroken); /* 內城警衛：內門破了才追到庭院 */
}
function canAttackGuard(u,g){return phase===2&&!!g&&g.alive&&guardEnemyOf(g,u.faction)&&guardReachable(u,g);}
resetWallGuards();
/* ===== 一般攻城／大攻城（2026-12-28 更正）：
   一般攻城時間三分鐘（兩台攻城車：左門一台、右門一台）；
   有三名玩家（真人滿三名）變大攻城五分鐘（四台攻城車：左門兩台、右門兩台）。
   判定時點：攻城開始時依當下真人數決定；攻城中重連補滿三名也會升級大攻城，
   剩餘攻城時間補足到總共五分鐘、再補兩台攻城車。升級後不因有人離開降回一般攻城。
   有新玩家加入就從打怪時間重新開始（整輪重開、全員回村、Lv.1重升、只留金幣與永久神武），
   斷線重連／主機接管重連不算新加入、不重開。電腦會自己打怪打人（見 huntThink／aiThink 主動索敵）。 ===== */
var SIEGE_CARS=[],bigSiegeTriggered=false,bigSiegeAnnounced=false,bigSiegePendingAnnounced=false;
var siegeCarsSpawned=false,bigSiegePendingBig=null; /* siegeCarsSpawned=本輪攻城車已出車；bigSiegeTriggered=本輪已是大攻城 */
function siegeHumanCount(){var n=0;for(var i=0;i<units.length;i++)if(units[i].isPlayer||units[i].human)n++;return n;} /* 本機玩家＋遠端真人總數（setupGame後本機玩家human旗標也要算） */
function isBigSiege(n){return bigSiegeTriggered||(n==null?siegeHumanCount():n)>=BIG_SIEGE_HUMANS;} /* 已升級大攻城，或真人滿三名 */
function siegeDuration(n){return isBigSiege(n)?BIG_SIEGE_TIME:SIEGE_TIME;} /* 一般攻城3分鐘、大攻城5分鐘 */
function siegeCarTotal(n){return isBigSiege(n)?4:2;} /* 一般攻城兩台、大攻城四台 */
function siegeName(n){return isBigSiege(n)?"大攻城":"一般攻城";}
function siegeScaleText(n){return isBigSiege(n)?"大攻城（5分鐘、四台攻城車）":"一般攻城（3分鐘、兩台攻城車）";}
function siegeRuleText(){return "一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人";}
function restartRoundForJoin(who){ /* 有新玩家加入：從打怪時間重新開始。房主／單機權威執行，客戶端由房主同步新一輪（mid變更自動重置） */
  if(typeof netRole!=="undefined"&&netRole==="client")return false;
  var goldBySlot={}; /* 只留金幣：本機與所有遠端真人的金幣先記下，重開後逐位還原（永久神武/VIP由setupGame帶回） */
  units.forEach(function(u){if(u.isPlayer||u.human)goldBySlot[u.id]=u.gold||0;});
  matchNo++;matchState="playing";settleLeft=0;lastWinner=-1;pendingClass=null;
  setupGame();running=true;paused=false; /* phase=1打怪3:00、全員回村Lv.1、城門守護塔王冠攻城車全重置、怪物重生 */
  units.forEach(function(u){if((u.isPlayer||u.human)&&goldBySlot[u.id]!=null)u.gold=goldBySlot[u.id];});
  if(player&&playerSave)playerSave.gold=player.gold||0;
  var n=siegeHumanCount();
  bigSiegePendingAnnounced=true;bigSiegePendingBig=isBigSiege(n); /* 已在下方公告攻城規模，不重複跳checkBigSiegePending */
  if(joined){try{hideWin();$("hud").style.display="block";}catch(e){}}
  try{syncPhaseMusic();}catch(e){} /* 回野外田野風 */
  announce("🐺 玩家加入，從打怪時間開始！",
    (who?"「"+who+"」加入 — ":"")+"目前真人玩家 "+n+" 人，全員回自己血盟村莊、Lv.1重新打怪升級3分鐘（只留金幣與永久神武）；打怪時間到接"+siegeScaleText(n)+"（"+siegeRuleText()+"），攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）",true);
  feed("🐺 有玩家加入就從打怪時間開始：真人 "+n+" 人，打怪3分鐘→"+siegeScaleText(n)+"→攻城結束後雙城對戰3分鐘（"+siegeRuleText()+"；新玩家再加入會再從打怪重新開始）");
  try{playTransition("hunt","🐺 打怪時間開始","玩家加入 — 真人 "+n+" 人，出村打怪升級＋PK 3分鐘後接"+siegeScaleText(n),"🐺");}catch(e){}
  try{updateHUD(true);updateLiveStatus();}catch(e){}
  if(typeof netRole!=="undefined"&&netRole==="host"&&typeof netBroadcast==="function")netBroadcast(); /* 立即同步所有真人回打怪時間 */
  return true;
}
function spawnSiegeCars(count){ /* 攻城車：一般攻城2台（左門一台、右門一台）、大攻城4台（左門兩台、右門兩台）；已有的車保留不重置，只補新車 */
  var total=count||2;
  for(var i=SIEGE_CARS.length;i<total;i++){
    var gate=GATE_OBJS[i%2]; /* 左門右門輪流出車：一般攻城左右各一台，大攻城左右各兩台 */
    var ap=gateApproach(gate,760); /* 大地圖攻城車從更遠推進 */
    SIEGE_CARS.push({id:i,isSiegeCar:true,name:gate.name+"攻城車"+(i<2?"一":"二"),faction:-98,side:i,outerIdx:i%2,innerIdx:0,lane:i%2?1:-1,
      x:ap.x,y:ap.y+(i<2?-138:138),
      hp:2600,maxHp:2600,alive:true,
      face:Math.atan2(gate.y-ap.y,gate.x-ap.x),dir:1,walk:0,moving:false,ramCd:1.2+i*.35,flash:0,swing:0});
  }
  if(total>0)siegeCarsSpawned=true;
}
function checkBigSiegePending(){ /* 打怪階段先預告本輪攻城規模；真人數跨過三名門檻時再預告一次 */
  if(phase!==1||matchState!=="playing")return;
  var big=isBigSiege();
  if(bigSiegePendingAnnounced&&bigSiegePendingBig===big)return;
  bigSiegePendingAnnounced=true;bigSiegePendingBig=big;
  feed(big?"🏰 本輪有三名玩家（真人 "+siegeHumanCount()+" 名）：等打怪時間到變大攻城 5 分鐘（四台攻城車），結束銜接攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）；電腦會自己打怪打人！"
          :"🏰 本輪一般攻城：等打怪時間到，一般攻城 3 分鐘（兩台攻城車）；有三名玩家就變大攻城 5 分鐘（四台攻城車），結束銜接攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）；電腦會自己打怪打人！"); /* 只送公頻預告，不跳大橫幅擋打怪開場 */
}
function announceBigSiege(midSiege){
  announce("🔥 大攻城開始！敢來的都是勇者！",
    (midSiege?"有三名玩家，變大攻城 — 攻城時間補足到五分鐘（攻城剩餘 "+fmtTime(Math.max(0,timeLeft-POST_TIME))+"），再補兩台攻城車共四台（左門兩台、右門兩台）推進撞門"
             :"有三名玩家，變大攻城五分鐘 — 左門兩台、右門兩台共四台攻城車正推進撞擊外城左門與右門，破外門後繼續撞內門")
    +"；結束銜接攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）；電腦會自己打怪打人，全軍掩護攻城車、跟著衝進城奪皇冠！",true);
  feed("🏰 大攻城開始（5 分鐘、四台攻城車）：左門兩台、右門兩台撞門中，警衛弓箭手會集火攻城車，電腦會自己打怪打人；結束銜接攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）！");
  try{addBlock("大攻城","有三名玩家變大攻城5分鐘：四台攻城車左門兩台、右門兩台撞門（剩餘 "+fmtTime(timeLeft)+"）",false);}catch(e){}
  SIEGE_CARS.forEach(function(car){burst(car.x,car.y,"#ffd75e",22,190,{vz:150});smoke(car.x,car.y,5);});
  sfx("gateBreak",GATE.x,GATE.y,1.2);
}
function upgradeToBigSiege(midSiege,alreadyExtended){ /* 變大攻城：攻城總時間補足到五分鐘（alreadyExtended=還原/追趕時時間已含延長，不重複補） */
  if(bigSiegeTriggered&&!alreadyExtended)return false;
  bigSiegeTriggered=true;
  if(!alreadyExtended)timeLeft+=BIG_SIEGE_TIME-SIEGE_TIME;
  spawnSiegeCars(4); /* 大攻城四台攻城車：左門兩台、右門兩台 */
  announceBigSiege(midSiege);
  return true;
}
function maybeStartOrUpgradeSiege(){ /* 攻城開始依真人數出車：未滿三名一般攻城3分鐘兩台車、滿三名大攻城5分鐘四台車；攻城中補滿三名升級大攻城（房主/單機判定，客戶端由房主同步攻城車） */
  if(phase!==2||postSiege||matchState!=="playing")return;
  if(typeof netRole!=="undefined"&&netRole==="client")return;
  if(!siegeCarsSpawned){
    siegeCarsSpawned=true;bigSiegeAnnounced=true;
    if(bigSiegeTriggered){upgradeToBigSiege(false,true);return;} /* 還原/離線追趕已是大攻城且時間已延長：只補齊四台車 */
    if(siegeHumanCount()>=BIG_SIEGE_HUMANS){upgradeToBigSiege(false,false);return;}
    spawnSiegeCars(2); /* 一般攻城兩台攻城車：左門一台、右門一台 */
    announce("⚔️ 一般攻城開始！敢來的都是勇者！","一般攻城時間三分鐘 — 左門一台、右門一台共兩台攻城車正推進撞擊外城左門與右門，破外門後繼續撞內門；有三名玩家就變大攻城五分鐘（四台攻城車）；結束銜接攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）；電腦會自己打怪打人，全軍掩護攻城車、跟著衝進城奪皇冠！",true);
    feed("🏰 一般攻城開始（3 分鐘、兩台攻城車）：左門一台、右門一台撞門中，警衛弓箭手會集火攻城車；有三名玩家變大攻城 5 分鐘（四台攻城車）；電腦會自己打怪打人；結束銜接攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）！");
    try{addBlock("一般攻城","一般攻城3分鐘：兩台攻城車左門一台、右門一台撞門（剩餘 "+fmtTime(timeLeft)+"）",false);}catch(e){}
    SIEGE_CARS.forEach(function(car){burst(car.x,car.y,"#ffd75e",22,190,{vz:150});smoke(car.x,car.y,5);});
    sfx("gateBreak",GATE.x,GATE.y,1.2);
    return;
  }
  if(!bigSiegeTriggered&&siegeHumanCount()>=BIG_SIEGE_HUMANS)upgradeToBigSiege(true,false); /* 攻城中重連補滿三名：變大攻城五分鐘 */
}
function damageSiegeCar(src,car,amount){
  if(!car||!car.alive||phase===1)return;
  car.hp-=amount;car.flash=.12;
  addFloater(car.x+rand(-20,20),car.y-30,Math.round(amount),"#fca5a5",13);
  burst(car.x,car.y-24,"#d8b25a",4,95,{vz:80});
  if(car.hp<=0){
    car.hp=0;car.alive=false;car.moving=false;
    battleBlast(car.x,car.y,1.45); /* 攻城車被擊毀：火球黑煙焦土 */
    fx({type:"ring",x:car.x,y:car.y,r:120,life:.8,color:"#fbbf24"});
    sfx("gateBreak",car.x,car.y,1.3);
    feed("💥 "+car.name+"被城堡警衛擊毀！其餘攻城車繼續撞門，全軍掩護！");
  }
}
function updateSiegeCars(dt){
  if(phase!==2||postSiege)return;
  maybeStartOrUpgradeSiege();
  SIEGE_CARS.forEach(function(car){
    if(car.flash>0)car.flash-=dt;
    if(!car.alive){car.moving=false;return;}
    if(typeof netRole!=="undefined"&&netRole==="client"){ /* 客戶端：跟隨房主同步位置，不自行撞門 */
      if(car.netX!=null){var cdx=car.netX-car.x,cdy=car.netY-car.y,cd=Math.hypot(cdx,cdy);
        car.moving=cd>6;
        if(car.moving){var cs=Math.min(cd,150*dt);car.x+=cdx/cd*cs;car.y+=cdy/cd*cs;
          car.face=Math.atan2(cdy,cdx);car.walk+=dt*7;}}
      return;
    }
    /* 已奪冠後城門修復、守護塔重建：攻城車繼續撞外城左／右門與內城門，助再打守護塔奪冠（不需殺君主） */
    var outer=GATE_OBJS[car.outerIdx||0],inner=INNER_OBJS[car.innerIdx||0];
    var target=!outer.broken?outer:(!inner.broken?inner:null);
    if(!target){car.moving=false;return;} /* 外門內門都破：攻城車停在庭院 */
    var ram=gateApproach(target,122),tx=ram.x,ty=ram.y;
    if(target===inner&&zoneOf(car.x,car.y)===0){var thru=gateInside(outer,150);tx=thru.x;ty=thru.y;} /* 先穿已破外門進庭院，再撞內門 */
    else if(target===inner){tx+= (target.side==="s"||target.side==="n")?car.lane*52:0;ty+=(target.side==="e"||target.side==="w")?car.lane*52:0;}
    var dx=tx-car.x,dy=ty-car.y,d=Math.hypot(dx,dy);
    car.ramCd-=dt;
    if(d>26){
      var sp=Math.min(d,60*dt); /* 攻城車緩慢推進 */
      car.x+=dx/d*sp;car.y+=dy/d*sp;car.moving=true;car.walk+=dt*6;
      car.face=Math.atan2(dy,dx);
    }else{
      car.moving=false;car.face=Math.atan2(target.y-car.y,target.x-car.x);
      if(car.ramCd<=0){
        car.ramCd=2.4;car.swing=.5;
        burst(target.x+rand(-40,40),target.y+14,"#d6a35c",12,170,{vz:130});
        smoke(target.x+rand(-40,40),target.y,3);
        fx({type:"ring",x:target.x,y:target.y+30,r:120,life:.6,color:"#d8b98a"}); /* 撞門沙塵衝擊環 */
        addFloater(car.x,car.y-44,"🏰 撞門！","#ffd75e",15,30);
        if(target.isGate)damageGate(car,60,target);
        else damageInnerGate(car,50,target);
      }
    }
    if(car.swing>0)car.swing-=dt;
  });
}
var keys={},joyVec={x:0,y:0},mouseMove=null;
var uid=0;
function $(id){return document.getElementById(id);}
var LIB_PROMISES={};
function lazyScript(src){ /* 延遲載入重型函式庫：首屏不載、用到才載、只載一次 */
  if(!LIB_PROMISES[src])LIB_PROMISES[src]=new Promise(function(res,rej){
    var sc=document.createElement("script");sc.src=src;sc.async=true;
    sc.onload=function(){res(true);};sc.onerror=function(){delete LIB_PROMISES[src];rej(new Error(src));};
    document.head.appendChild(sc);});
  return LIB_PROMISES[src];}
function dist(a,b){var dx=a.x-b.x,dy=a.y-b.y;return Math.sqrt(dx*dx+dy*dy);}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function rand(a,b){return a+fixed01()*(b-a);}
function inCastle(x,y){return x>CASTLE.x+18&&x<CASTLE.x+CASTLE.w-18&&y>CASTLE.y+18&&y<CASTLE.y+CASTLE.h-18;}
function zoneOf(x,y){ /* 0=城外 1=外城庭院（外城牆與內城牆之間） 2=內城（守護塔與王座所在） */
  if(!inCastle(x,y))return 0;
  return (x>INNER_CASTLE.x+18&&x<INNER_CASTLE.x+INNER_CASTLE.w-18&&
          y>INNER_CASTLE.y+18&&y<INNER_CASTLE.y+INNER_CASTLE.h-18)?2:1;
}
function canPassInnerGate(u){ /* 北城內城門通行：已攻破人人可過；未攻破時持冠血盟（攻城）或北邊守方（雙城）自由進出，攻方要打破才能進 */
  return innerBroken||!!(u&&((dualActive()&&dualSideOf(u.faction)===0)||(!dualActive()&&crownHolder>=0&&u.faction===crownHolder)));
}
function canPassCastleGate(u,castle){ /* 守方自由進出自己城門，攻方城門要打破才能進（兩城一致） */
  if(!u)return false;
  if(dualActive())return dualSideOf(u.faction)===castle;
  return castle===0&&crownHolder>=0&&u.faction===crownHolder;}
function zonesOpen(za,zb,u){ /* 北城兩區之間城門是否可互相攻擊／通行（u=行動者，守方自由進出） */
  if(dualActive()&&u&&dualSideOf(u.faction)===0)return true; /* 北邊守方自由進出北城，南邊攻方要破門 */
  if(za===zb)return true;
  var lo=Math.min(za,zb),hi=Math.max(za,zb);
  if(lo===0&&hi===1)return gateBroken;
  if(lo===1&&hi===2)return canPassInnerGate(u);
  return gateBroken&&canPassInnerGate(u);
}
function villageOf(f){return VILLAGES[f];}
function inMainVillage(x,y){var dx=(x-MAIN_VILLAGE.x)/MAIN_VILLAGE.rx,dy=(y-MAIN_VILLAGE.y)/MAIN_VILLAGE.ry;
  return dx*dx+dy*dy<=1;}
function safeOf(o){return o._safe!==undefined?o._safe:inSafe(o.x,o.y);} /* 本幀安全區快取（step開頭更新） */
function inSafe(x,y){ /* 任一村莊內都是安全區（含亞丁城鎮）：回血回魔、不可 PK（先用外框預檢，省橢圓運算） */
  for(var i=0;i<ALL_SAFE.length;i++){var v=ALL_SAFE[i];
    if(v.main&&dualActive())continue; /* 雙城對戰：亞丁城鎮在兩城之間變戰場，安全區暫停（六血盟村莊仍安全） */
    if(x<v.x-v.rx||x>v.x+v.rx||y<v.y-v.ry||y>v.y+v.ry)continue;
    var dx=(x-v.x)/v.rx,dy=(y-v.y)/v.ry;
    if(dx*dx+dy*dy<=1)return true;}
  return false;
}
function onRoad(x,y,pad){ /* 是否在任一條連著主村的路線上（六村→主村正中央、主村→北城、主村→南城；疾行範圍） */
  var lim=pad||88,segs=roadSegments();
  for(var i=0;i<segs.length;i++){var s=segs[i];
    var dx=s.bx-s.ax,dy=s.by-s.ay,len2=dx*dx+dy*dy;
    var t=len2?((x-s.ax)*dx+(y-s.ay)*dy)/len2:0;t=t<0?0:t>1?1:t;
    if(Math.hypot(x-(s.ax+dx*t),y-(s.ay+dy*t))<lim)return true;}
  return false;
}
function getPlayerName(){var v=($("playerName").value||"").replace(/[<>&"'`]/g,"").trim().slice(0,8);return v||"荊浪子荊";}
/* 等角投影 */
function iso(x,y){return{x:(x-y)*0.86,y:(x+y)*0.5};}
function isoInv(ix,iy){var u=ix/0.86,v=iy*2;return{x:(u+v)/2,y:(v-u)/2};}
/* 等角俯視：鏡頭拉遠涵蓋城門瓶頸與周邊大混戰全貌，像攻城影片一樣看全場 */
function zoomF(){return clamp(Math.min((VIEW.w||innerWidth)/2650,(VIEW.h||innerHeight)/1720),0.25,0.54);} /* 穩定尺寸：鏡頭不隨網址列跳動 */ /* 角色遠景：鏡頭大幅拉遠，人物更小、距離更遠，一眼看村莊/野外/城牆城門/內城與六組混戰全貌 */
function labelScale(){return clamp(.62/zoomF(),1.2,2.35);} /* 遠景下名牌/血條等比補償放大，保持可讀 */

/* ================= 階段過場動畫：攻城開始／奪冠／結算／下一輪（電影式黑邊＋徽章＋標題＋音樂標示，不擋操作） =================
   有人聲：四段真實樂器音樂＋錄音感音效＋合唱吶喊與中文播報（下方 sfx 引擎）。 */
var ptQueue=[],ptBusy=false,ptLastKind="",ptLastAt=0;
var PT_MUSIC={hunt:"♪ 野外音樂田野風《亞丁原野》（固定一首，不再改變）",next:"♪ 野外音樂田野風《亞丁原野》（固定一首，不再改變）",
 siege:"♪ 攻城音樂重金屬《中世紀重金屬》（固定一首，不再改變）",crown:"♪ 奪冠隊伍音樂史詩風《王冠凱旋》（固定一首，只有奪冠隊伍聽得到）",post:"♪ 攻城結束音樂榮耀風《城牆凱旋》（固定一首）",settle:"♪ 攻城結束音樂榮耀風《城牆凱旋》（固定一首，結算）"};
function ptMusicLabel(kind){ /* 顯示隨機選到的實際曲目 */
  if(kind==="crown"&&typeof isChampionTeam==="function"&&!isChampionTeam())
    return (typeof postSiege!=="undefined"&&postSiege)?"♪ 野外音樂田野風《亞丁原野》（攻城結束雙城對戰；榮耀風《城牆凱旋》只有奪冠隊伍聽得到）":"♪ 攻城音樂重金屬《中世紀重金屬》（奪冠史詩風只有奪冠隊伍聽得到）";
  return "♪ "+(MUSIC_LABEL[musicMode]||PT_MUSIC[kind]||"音樂播放中");
}
function playTransition(kind,title,sub,icon){window.__ptSince=Date.now();
  if(!joined)return; /* 觀戰選單不打擾；加入後階段切換才播過場 */
  var now=performance.now();
  if(kind===ptLastKind&&now-ptLastAt<1800)return; /* 同階段短時間不重播（房主/同步雙觸發防重） */
  ptLastKind=kind;ptLastAt=now;
  var item={kind:kind,title:title,sub:sub||"",icon:icon||"✨"};
  if(ptBusy){ptQueue=[item];return;} /* 只保留最新一個過場，不排隊拖太久 */
  showTransition(item);
}
function showTransition(item){
  var el=$("phaseTransition");if(!el)return;
  if(typeof voiceSay==="function"){ /* 人聲播報重要階段 */
    var say={siege:"攻城開始！破城門，奪王冠！",crown:"王冠已被奪取！城內的非奪冠血盟，全部傳回村莊或盟屋！",
      settle:"本輪結算，下一輪即將開始。",next:"下一輪開始！先打怪三分鐘，再一般攻城三分鐘，有三名玩家變大攻城五分鐘，攻城結束後雙城對戰三分鐘！電腦會自己打怪打人！"}[item.kind];
    if(/雙城對戰/.test(item.title))say="攻城結束！雙城對戰三分鐘，北城亞丁城對南城艾爾摩城，其他血盟自由加入北城或南城陣營，兩城互相打！";
    if(say)voiceSay(say,item.kind==="siege"||item.kind==="crown");
  }
  ptBusy=true;
  el.dataset.kind=item.kind;
  $("ptIcon").textContent=item.icon;
  $("ptMusic").textContent=ptMusicLabel(item.kind);
  $("ptTitle").textContent=item.title;
  $("ptSub").textContent=item.sub;
  el.classList.remove("show");void el.offsetWidth;el.classList.add("show"); /* 重啟 CSS 動畫 */
  var dur=(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)?1500:2600;
  setTimeout(function(){
    el.classList.remove("show");
    setTimeout(function(){ptBusy=false;if(ptQueue.length)showTransition(ptQueue.shift());},480);
  },dur);
}
function hideTransition(){
  ptQueue=[];ptBusy=false;ptLastKind="";
  var el=$("phaseTransition");if(el)el.classList.remove("show");
}
/* ===== 四段音樂固定後不再改變（2026-12-28 玩家定版）：每段固定一首、不輪替、不隨機 =====
   🌿 野外音樂＝田野風《亞丁原野》：Alexander Nakarada《Adventure (remaster)》豎琴＋弦樂田園管弦；
   ⚔️ 攻城音樂＝重金屬《中世紀重金屬》：Alexander Nakarada《Medieval Metal》重金屬錄音；
   👑 奪冠隊伍音樂＝史詩風《王冠凱旋》：Alexander Nakarada《Monumentalism》史詩管弦＋人聲合唱層，
      只有奪冠的隊伍聽得到（其他隊伍攻城聽重金屬繼續搶城）；
   🏰 攻城結束音樂＝榮耀風《城牆凱旋》：原創管弦合唱（攻城結束雙城對戰奪冠隊伍聽、結算全員收尾）。
   皆 CC BY 4.0（creatorchords.com，遊戲內素材清單完整標示），assets/ 真實樂器錄音檔，
   交叉淡入淡出切換、播完循環同一首；載入失敗只重試同一首，永遠不換成別首。 */
var musicOn=GAME_SETTINGS.musicOn!==false; /* 自動存檔的音樂設定，下次開啟自動套用 */
var musicUnlocked=false; /* 手動關閉開場（使用者手勢）後解鎖：未加入前登入畫面也依階段播野外/攻城/奪冠/奪冠後音樂 */
var musicMode="hunt"; /* hunt=野外田野風 siege2=攻城重金屬 crown=奪冠史詩風 victory=攻城結束榮耀風 */
var MUSIC_VOL={hunt:.66,siege2:.70,crown:.82,victory:.68}; /* 奪冠史詩風最大聲 */ /* 音樂音量大於音效（音效上限.30、預設.20） */
var MUSIC_LABEL={hunt:"🌿🎻 野外音樂田野風《亞丁原野》（固定一首・真實樂器錄音）",siege2:"⚔️🎸 攻城音樂重金屬《中世紀重金屬》Medieval Metal（固定一首・重金屬錄音）",crown:"👑🎻 奪冠隊伍音樂史詩風《王冠凱旋》史詩管弦＋人聲合唱（固定一首・只有奪冠血盟聽得到）",victory:"🏰🎻 攻城結束音樂榮耀風《城牆凱旋》原創管弦合唱（固定一首・攻城結束雙城對戰＋結算）"};
var MUSIC_SRC={hunt:"assets/music-hunt.mp3",siege2:"assets/music-siege2.mp3",crown:"assets/music-crown.mp3",victory:"assets/music-victory.mp3"};
var MUSIC_FIXED={hunt:"hunt",siege:"siege2",crown:"crown",post:"victory",victory:"victory"};
 /* 🎵 四段固定後不再改變：野外田野風／攻城重金屬／奪冠隊伍史詩風／攻城結束榮耀風，每段就這一首；
    奪冠史詩風與攻城結束榮耀風（雙城對戰時）只有奪冠血盟聽得到，其他血盟攻城聽重金屬、攻城結束聽田野風。
    只串流正在播的那首，不預載其他首搶頻寬。 */
var lastFieldMusicMatch=0;
var musicKind="hunt"; /* 目前階段：hunt野外／siege攻城／crown奪冠／post攻城結束，依階段切固定曲 */
var MUS={tracks:{},fadeTimer:null,playing:false,wanted:false,mode:"hunt",choirTimer:null,failed:{},retryTimer:0};
function musFail(mode){ /* 固定曲載不到/卡住：不換別首，稍等自動重試同一首（網路恢復就響），不永久靜音 */
  MUS.failed[mode]=Date.now();
  if(!MUS.wanted||MUS.mode!==mode||!musicOn)return;
  if(MUS.retryTimer)return;
  MUS.retryTimer=setTimeout(function(){MUS.retryTimer=0;
    if(MUS.wanted&&musicOn&&!paused){var a=MUS.tracks[MUS.mode];
      if(a&&a.paused){try{a.load();}catch(e){}startMusic();}}},8000);
}
function musTrack(mode){
  if(MUS.tracks[mode])return MUS.tracks[mode];
  /* 網頁版音樂就用卡片的：同一套固定四段曲、同一支播放器。登入手勢先響的攻城曲
     先登記進播放器，階段不是攻城時交叉淡出到卡片該階段的曲，不會兩首一起播。 */
  if(mode!=="siege2"&&window.__introMusicEl&&!MUS.tracks.siege2)musTrack("siege2");
  try{
    var adopted=(mode==="siege2"&&window.__introMusicEl);
    var a=adopted?window.__introMusicEl:(function(){var _a=new Audio();if(window.__loadMusicData)window.__loadMusicData(mode,_a,function(){return MUS.wanted&&MUS.mode===mode&&musicOn;});else _a.src=MUSIC_SRC[mode];return _a;})();
    if(adopted&&!a.src&&window.__loadMusicData)window.__loadMusicData(mode,a,function(){return MUS.wanted&&MUS.mode===mode&&musicOn;}); /* 接手點「進入遊戲」手勢當下就開始播的那首，不中斷、不重播 */
    a.loop=false;a.preload="none";if(!adopted)a.volume=0; /* 串流播放：只載正在播的那首、不預載其他首搶頻寬，慢網路也不LAG */
    a.addEventListener("ended",function(){ /* 四段固定一首：播完循環同一首，永遠不換曲 */
      if(!MUS.wanted||MUS.mode!==mode)return;
      try{a.currentTime=0;}catch(e){}startMusic();});
    a.addEventListener("error",function(){musFail(mode);});
    ["waiting","stalled"].forEach(function(ev){a.addEventListener(ev,function(){ /* 慢網路卡住：7秒沒進展自動換最小首續播 */
      var t0=a.currentTime;
      setTimeout(function(){
        if(MUS.wanted&&MUS.mode===mode&&musicOn&&!a.paused&&a.readyState<3&&Math.abs(a.currentTime-t0)<.05)musFail(mode); /* 卡住重試同一首 */
      },7000);});});
    a.setAttribute("playsinline","");
    MUS.tracks[mode]=a;return a;
  }catch(e){return null;}
}
function musFadeTick(){
  var done=true;
  Object.keys(MUSIC_SRC).forEach(function(m){
    var a=MUS.tracks[m];if(!a)return;
    var target=(MUS.wanted&&m===MUS.mode)?(MUSIC_VOL[m]||.5):0;
    var v=a.volume,diff=target-v;
    if(Math.abs(diff)>.012){done=false;a.volume=Math.max(0,Math.min(1,v+diff*.16));}
    else{a.volume=target;if(target===0&&!a.paused)a.pause();}
  });
  if(done&&MUS.fadeTimer){clearInterval(MUS.fadeTimer);MUS.fadeTimer=null;}
}
function musFade(){if(!MUS.fadeTimer)MUS.fadeTimer=setInterval(musFadeTick,60);musFadeTick();}
function musChoirTick(){ /* 奪冠人聲合唱層：錄音管弦之上疊真人聲感合唱「啊——」（表單共振人聲取樣式合成） */
  if(MUS.wanted&&MUS.mode==="crown"&&typeof sfxChoir==="function")sfxChoir();
}
function startMusic(){ /* 網頁版音樂就用卡片的：同一套固定四段曲依階段播放，簡約版也串流正在播的那一首（只載一首、不拖遊戲） */
  if(!musicOn||paused||(!joined&&!musicUnlocked&&!window.__introOpen))return; /* 開場動畫期間播攻城音樂；關閉後未加入也依階段播 */
  MUS.wanted=true;MUS.playing=true;MUS.mode=musicMode;
  var a=musTrack(musicMode);if(!a)return;
  a.preload="auto"; /* 只預載正在播的這一首，任何網路都最快出聲 */
  /* 不跳隨機段落：慢網路跳段要等中段資料、音樂遲遲不響；從頭串流最快出聲、不卡遊戲 */
  try{var pr=a.play();if(pr&&pr.catch)pr.catch(function(err){
    if(err&&err.name==="NotSupportedError")musFail(musicMode); /* 檔案載不到就換曲 */
    /* NotAllowedError＝自動播放被擋：第一次觸碰畫面即播放（pointerdown/看門狗會再呼叫） */});}catch(e){}
  musFade();
  if(musicMode==="crown"){musChoirTick();
    if(!MUS.choirTimer)MUS.choirTimer=setInterval(musChoirTick,5200);}
  else if(MUS.choirTimer){clearInterval(MUS.choirTimer);MUS.choirTimer=null;}
}
function stopMusic(){
  MUS.wanted=false;MUS.playing=false;
  if(MUS.choirTimer){clearInterval(MUS.choirTimer);MUS.choirTimer=null;}
  musFade(); /* 淡出後自動暫停錄音 */
}
function updateMusicLabel(){renderMenuStandings();} /* 音樂狀態收進中間視窗的戰況選單 */
function setMusicMode(kind){ /* 四段固定後不再改變：野外田野風／攻城重金屬／奪冠史詩風／攻城結束榮耀風 */
  musicKind=kind;
  musicMode=MUSIC_FIXED[kind]||"hunt";
  updateMusicLabel();
  if(musicOn&&!paused&&(MUS.wanted||musicUnlocked||joined||window.__introOpen))startMusic(); /* 真實錄音交叉淡入淡出切到該段固定曲 */
}
function isChampionTeam(){ /* 奪冠的隊伍：持冠血盟，或結算時的獲勝血盟（必須是自己加入的隊伍） */
  if(!joined||!player)return false;
  if(matchState==="settlement")return lastWinner>=0&&player.faction===lastWinner;
  return crownHolder>=0&&player.faction===crownHolder;
}
function phaseMusicMode(){ /* 🎵 固定四段判定：野外打怪=田野風、攻城=重金屬、奪冠持冠守城=史詩風（只有奪冠隊伍）、
   攻城結束（雙城對戰＋結算）=榮耀風《城牆凱旋》（雙城對戰時只有奪冠隊伍，結算全員） */
  if(matchState==="settlement")return isChampionTeam()?"post":"victory"; /* 結算：全員榮耀風《城牆凱旋》收尾 */
  if(postSiege)return isChampionTeam()?"post":"hunt"; /* 攻城結束雙城對戰：奪冠血盟榮耀風，其他血盟野外田野風 */
  if(crownHolder>=0)return isChampionTeam()?"crown":"siege";
  return phase===1?"hunt":"siege";
}
function syncPhaseMusic(){setMusicMode(phaseMusicMode());} /* 所有階段切換都呼叫：自動切對音樂 */
setInterval(function(){ /* 音樂看門狗（哪個網路開啟都有音樂）：被自動播放擋下、載入卡住、切窗回來停掉，自動恢復同一首固定曲，不用重開頁面 */
  if(!musicOn||paused||document.hidden||(!joined&&!musicUnlocked&&!window.__introOpen))return;
  if(!MUS.wanted){syncPhaseMusic();return;}
  var a=MUS.tracks[MUS.mode];
  if(!a||a.paused){startMusic();return;}
  var now=Date.now();
  if(a._wdT===undefined||Math.abs(a.currentTime-a._wdT)>.05){a._wdT=a.currentTime;a._wdAt=now;}
    else if(now-(a._wdAt||now)>8000&&a.readyState<3)musFail(MUS.mode); /* 8秒沒進展：重試同一首固定曲續播 */
},2500);
window.addEventListener("online",function(){MUS.failed={};if(musicOn&&(joined||musicUnlocked))syncPhaseMusic();}); /* 斷線恢復：音樂自動續播 */
document.addEventListener("visibilitychange",function(){if(!document.hidden&&musicOn&&(joined||musicUnlocked))syncPhaseMusic();}); /* 切回來音樂自動恢復 */
function playCrownMusic(){
  if(isChampionTeam()){ /* 成功奪冠：史詩音樂《王冠凱旋》立刻從頭響起（銅管＋管弦＋人聲合唱），只有奪冠隊伍聽得到 */
    musicKind="crown";musicMode="crown"; /* 奪冠瞬間固定最史詩的一首，不隨機到抒情曲 */
    var _ct=MUS.tracks.crown;
    if(_ct){try{_ct.currentTime=0;}catch(e){}}
    if(musicOn&&!paused)startMusic();
    musChoirTick(); /* 人聲合唱層同步進場 */
    try{if(typeof sfx==="function"&&player)sfx("crown",player.x,player.y,2);}catch(e){} /* 外部 CC0 小號凱旋號角＋鐘＋合唱 */
  }else syncPhaseMusic(); /* 其他隊伍聽激烈攻城樂繼續搶城 */
  if(joined)feed(isChampionTeam()
    ?"👑🎵 你的血盟成功奪冠！奪冠隊伍音樂史詩風《王冠凱旋》＋小號凱旋號角＋人聲合唱響起（只有奪冠的隊伍聽得到）— 持冠守城播史詩風，攻城結束切榮耀風《城牆凱旋》，下一輪切回野外田野風《亞丁原野》"
    :"⚔️🎵 對方奪冠，奪冠史詩風只有奪冠的隊伍聽得到 — 你聽攻城音樂重金屬《中世紀重金屬》，打破中庭守護塔把皇冠搶回來！");
}
/* ===== 攻擊與魔法音效：CC0 真實錄音為主＋人聲/號角/豎琴層（不用電子嗶嗶音）=====
   刀劍金屬共振、木門敲擊、弓弦撥弦、豎琴撥弦、銅管號角、鐘聲、火焰/雷聲噪聲，
   以及人聲：戰吼吶喊、受傷悶哼、陣亡人聲、奪冠/治癒合唱「啊——」，
   另有中文人聲播報（voiceSay：攻城開始/破門/奪冠/結算）。
   與四段真實樂器錄音音樂共存，音量可調、距離衰減＋左右聲道＋節流防爆音。 */
var sfxOn=true,sfxVol=.20, /* 柔和音效預設音量（不吵） */sfxCtx=null,sfxMaster=null,sfxVerbSend=null,sfxNoiseBuf=null,sfxLast={},sfxVoiceExp=[];
try{var _sv=parseFloat(localStorage.getItem("lineage-siege-sfx-vol"));if(!isNaN(_sv))sfxVol=clamp(_sv,0,.30);
  else if(typeof GAME_SETTINGS.sfxVol==="number")sfxVol=clamp(GAME_SETTINGS.sfxVol,0,.30); /* 音效永遠小於音樂聲（音樂.66~.74、音效上限.30） */
  sfxOn=localStorage.getItem("lineage-siege-sfx-on")!=="0"&&GAME_SETTINGS.sfxOn!==false;}catch(e){}
/* 真實錄音音效包（CC0，見素材清單）：一支 sprite 檔含 27 段刀劍/木門/弓箭/魔法/金幣/怪物錄音，
   首次解鎖時背景載入解碼；載入前或失敗時自動用下方取樣式合成備援，永遠有聲音、不卡頓。 */
var SFX_REC=null,SFX_REC_LOADING=false,SFX_FANFARE=null; /* SFX_FANFARE=外部 CC0 小號凱旋號角錄音（Trumpet Fanfare, gchoc） */
var SFX_SPRITE={swing1:[0,.21],swing2:[.33,.138],swing3:[.588,.29],dagger:[.998,.438],clash1:[1.557,.684],
 clash2:[2.361,.777],clash3:[3.258,.874],chop:[4.252,.24],wood:[4.612,.239],gate:[4.971,.675],door:[5.766,.885],
 arrow:[6.771,.521],coin:[7.412,.403],gem:[7.935,.247],ring:[8.302,.511],magic1:[8.933,1.385],magic2:[10.438,1.4],
 spell:[11.958,.633],fire1:[12.711,1.057],fire2:[13.888,1.199],ice:[15.207,1.309],thunder:[16.636,1.275],
 heal:[18.032,1.504],hurt:[19.655,.587],die:[20.362,.982],roar:[21.464,.64],draw:[22.223,.327]};
function sfxLoadRec(){
  if(SFX_REC||SFX_REC_LOADING||!sfxCtx||typeof fetch!=="function")return;
  if(typeof slowNet==="function"&&slowNet()&&!sfxLoadRec._deferred){ /* 慢網路：音效包延後載，音樂與遊戲先跑；載入前用合成備援音效 */
    sfxLoadRec._deferred=true;setTimeout(sfxLoadRec,15000);return;}
  SFX_REC_LOADING=true;
  try{fetch("assets/sfx-sprite.mp3").then(function(r){return r.arrayBuffer();})
    .then(function(ab){return sfxCtx.decodeAudioData(ab);})
    .then(function(buf){SFX_REC=buf;}).catch(function(){SFX_REC_LOADING=false;});
    fetch("assets/sfx-fanfare.mp3").then(function(r){return r.arrayBuffer();}) /* 外部音效：CC0 小號凱旋號角（奪冠瞬間） */
    .then(function(ab){return sfxCtx.decodeAudioData(ab);})
    .then(function(buf){SFX_FANFARE=buf;}).catch(function(){});}catch(e){SFX_REC_LOADING=false;}
}
function sfxInit(){ /* 使用者手勢後建立/喚醒 AudioContext（關閉開場、加入遊戲、調整音量時） */
  if(window.__SIMPLE_MODE)return false; /* 簡約版：不建音效、不下載音效包與人聲，先能玩 */
  if(sfxCtx){if(sfxCtx.state==="suspended")sfxCtx.resume();return true;}
  try{
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
    sfxCtx=new AC();
    sfxMaster=sfxCtx.createGain();sfxMaster.gain.value=sfxOn?sfxVol*.55:0; /* 柔和不吵：主增益降低 */
    var comp=sfxCtx.createDynamicsCompressor();
    comp.threshold.value=-26;comp.knee.value=30;comp.ratio.value=12;comp.attack.value=.004;comp.release.value=.24;
    var soft=sfxCtx.createBiquadFilter();soft.type="lowpass";soft.frequency.value=5200;soft.Q.value=.4; /* 去掉刺耳高頻，刀劍魔法更柔和 */
    sfxMaster.connect(soft);soft.connect(comp);comp.connect(sfxCtx.destination);
    /* 天堂W大廳殘響：音效送入程式合成殘響，刀劍魔法更有空間感 */
    try{var _vl=Math.floor(sfxCtx.sampleRate*.9) /* 音效殘響縮短省 CPU 不卡頓 */,_vir=sfxCtx.createBuffer(2,_vl,sfxCtx.sampleRate);
      for(var _ch=0;_ch<2;_ch++){var _vd=_vir.getChannelData(_ch);
        for(var _vi=0;_vi<_vl;_vi++)_vd[_vi]=(fixed01()*2-1)*Math.pow(1-_vi/_vl,2.8);}
      var _verb=sfxCtx.createConvolver();_verb.buffer=_vir;
      var _vg=sfxCtx.createGain();_vg.gain.value=.5;
      sfxVerbSend=sfxCtx.createGain();sfxVerbSend.gain.value=.18;
      sfxVerbSend.connect(_verb);_verb.connect(_vg);_vg.connect(sfxMaster);}catch(e2){}
    var len=sfxCtx.sampleRate;sfxNoiseBuf=sfxCtx.createBuffer(1,len,sfxCtx.sampleRate);
    var d=sfxNoiseBuf.getChannelData(0);
    for(var i=0;i<len;i++)d[i]=fixed01()*2-1;
    window.__idleRun(function(){try{sfxBuildSamples();}catch(e){}},6000,0,"sfx-samples"); /* 取樣緩衝空閒時分片渲染：點進入遊戲當下不卡住畫面，之後播放零運算 */
    window.__idleRun(function(){try{sfxLoadRec();}catch(e){}},8000,0,"sfx-rec"); /* 修進場卡住：錄音音效包空閒才下載解碼，不跟進場/音樂搶頻寬 */
    return true;
  }catch(e){return false;}
}
function sfxPersist(){try{localStorage.setItem("lineage-siege-sfx-vol",String(sfxVol));
  localStorage.setItem("lineage-siege-sfx-on",sfxOn?"1":"0");}catch(e){}
  if(typeof saveSettings==="function")saveSettings();} /* 音效設定自動存檔 */
function sfxApplyGain(){if(sfxMaster)sfxMaster.gain.value=sfxOn?sfxVol*.55:0;} /* 柔和不吵 */
function sfxSetVol(v){sfxVol=clamp(v,0,.30); /* 音效小於音樂聲 */if(sfxVol>0)sfxOn=true;sfxPersist();sfxInit();sfxApplyGain();
  if(typeof syncSfxUI==="function")syncSfxUI();}
function sfxToggle(){sfxOn=!sfxOn;sfxPersist();if(sfxOn)sfxInit();else{voiceClipStop();try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(e){}}sfxApplyGain();
  if(typeof syncSfxUI==="function")syncSfxUI();
  feed(sfxOn?"🔊 真實錄音音效開啟（刀劍交擊／木門／弓箭／魔法火焰冰雷／金幣＋豎琴號角合唱吶喊人聲＋中文播報，與真實樂器音樂共存，音量可調）":"🔇 音效與人聲播報已關閉（音樂照常播放）");}
document.addEventListener("pointerdown",function(){ /* 自動允許：首次觸碰即解鎖音樂/音效＋防熄屏，不用另外確認（開場動畫仍須手動按關閉） */
  musicUnlocked=true;sfxInit();voicePreload();if(musicOn&&!paused)startMusic();autoAllowWakeLock();});
document.addEventListener("keydown",function(){musicUnlocked=true;sfxInit();if(musicOn&&!paused)startMusic();});
/* 開場動畫音樂：攻城音樂重金屬《中世紀重金屬》（固定曲）；開啟頁面先試播（瀏覽器允許就直接響），
   被自動播放政策擋下時，點一下開場畫面立刻開始（不關閉開場）。關閉開場後切回階段音樂。 */
window.__startIntroMusic=function(){
  if(!musicOn||!window.__introOpen)return;
  musicUnlocked=true;setMusicMode("siege");
  try{ /* 錄音開始播放後把提示換成播放中；被瀏覽器擋下時維持「點一下畫面播放」 */
    var upd=function(){var h=document.getElementById("introHint"),tr=MUS.tracks&&MUS.tracks.siege2;
      if(h&&tr&&!tr.paused)h.textContent="🎬 登入畫面 ♪ 音樂播放中 · 點「進入遊戲」進選角";};
    setTimeout(upd,350);setTimeout(upd,1200);
  }catch(e){}
};
/* 修登入卡住：開頁不先載音樂檔搶頻寬（自動播放會被擋）；第一次觸碰/按進入遊戲即播放 */
var SFX_THROTTLE={swing:175,dagger:165,hit:140,crit:240,bow:175,arrowHit:165,boltCast:240,magicHit:210, /* 攻速兩倍：同類音效節流拉長一點，30人混戰音效不疊爆不吃效能 */
  fire:420,ice:420,thunder:520,heal:650,buff:800,hurt:800,death:420,gateHit:280,gateBreak:1400,
  crown:1500,levelup:900,loot:500,stealth:650,poison:650,shield:360,warcry:1000,aoe:520}; /* 柔和不吵：同類音效間隔拉長，30人混戰不疊爆 */
/* ---- 取樣式合成引擎：物理建模渲染成緩衝（金屬模態共振／撥弦／木頭／號角／人聲共振峰），
   聽感接近真實錄音，沒有電子振盪器嗶嗶音；只在首次解鎖時渲染一次，播放零運算 ---- */
var SFX_BUF={};
function sfxRender(dur,gen,rate){
  var sr=Math.min(sfxCtx.sampleRate,rate||sfxCtx.sampleRate),n=Math.floor(sr*dur),buf=sfxCtx.createBuffer(1,n,sr),d=buf.getChannelData(0); /* 合成取樣22.05kHz渲染：運算減半、播放自動重採樣，聽感不變 */
  for(var i=0;i<n;i++){var v=gen(i/sr,i,sr);d[i]=Math.tanh(v*1.15)*.92;}
  return buf;
}
function sfxModal(partials,dur,noiseAmp,noiseDecay){ /* 金屬/鐘/冰晶：非諧和泛音模態衰減＋敲擊噪聲 */
  return sfxRender(dur,function(t,i,sr){
    var v=0;
    for(var k=0;k<partials.length;k++){var P=partials[k];
      v+=P[1]*Math.sin(2*Math.PI*P[0]*t+P[3])*Math.exp(-t*P[2]);}
    if(noiseAmp)v+=(fixed01()*2-1)*noiseAmp*Math.exp(-t*noiseDecay);
    return v*Math.min(1,t*400);
  });
}
function sfxPluck(freq,dur){ /* 撥弦（豎琴/弓弦）：Karplus-Strong 弦振動建模 */
  var sr=sfxCtx.sampleRate,n=Math.floor(sr*dur),buf=sfxCtx.createBuffer(1,n,sr),d=buf.getChannelData(0);
  var period=Math.max(2,Math.round(sr/freq)),ring=new Float32Array(period),idx=0;
  for(var j=0;j<period;j++)ring[j]=(fixed01()*2-1)*(1-j/period*.4);
  for(var i=0;i<n;i++){
    var cur=ring[idx],nxt=ring[(idx+1)%period];
    ring[idx]=(cur+nxt)*.5*.996;
    d[i]=Math.tanh(cur*1.2)*.9;
    idx=(idx+1)%period;
  }
  return buf;
}
function sfxVoiceBuf(f0,f1,dur,vowel,voices,shout){ /* 人聲：聲門脈衝諧波＋共振峰（啊/喔）＋顫音＋氣息，多人合唱微失諧 */
  var formants=vowel==="o"?[[570,90,1],[840,110,.7],[2410,160,.25]]
                          :[[730,90,1],[1090,120,.75],[2440,180,.3]]; /* "啊" */
  var phases=[],detunes=[],weights=[];
  var hMax=(typeof QUALITY!=="undefined"&&QUALITY.tier>=2)?20:28; /* 低畫質諧波收斂：人聲層運算再降，錄音包與公告男聲不受影響 */
  for(var vc=0;vc<voices;vc++){phases.push(fixed01());detunes.push(1+(vc-(voices-1)/2)*.0035+(fixed01()-.5)*.002);
    var wv=[];for(var hh=1;hh<=hMax;hh++){var hf0=hh*f0*detunes[vc],w0=0;
      for(var fm0=0;fm0<formants.length;fm0++){var F0=formants[fm0],dd0=(hf0-F0[0])/F0[1];w0+=F0[2]*Math.exp(-dd0*dd0);}
      wv.push(w0*(.16+.84/(1+hh*.32))/hh*.9);}weights.push(wv);} /* 共振峰權重預算：逐取樣不再算指數 */
  var lp=0;
  return sfxRender(dur,function(t,i,sr){
    var env=Math.min(1,t/(shout?.05:.22))*Math.min(1,Math.max(0,(dur-t)/(shout?.14:.4)));
    env=Math.pow(env,shout?.8:1.1);
    var f=f0+(f1-f0)*Math.min(1,t/dur*1.15);
    f*=1+.006*Math.sin(2*Math.PI*5.2*t+1.3)*Math.min(1,t*3); /* 顫音 */
    var v=0;
    for(var vc2=0;vc2<voices;vc2++){
      phases[vc2]+=f*detunes[vc2]/sr;
      var ph=phases[vc2];
      for(var h=1;h<=hMax;h++){
        if(h*f*detunes[vc2]>5200)break;
        v+=weights[vc2][h-1]*Math.sin(2*Math.PI*h*ph);
      }
    }
    v/=Math.max(1,voices*.72);
    var breath=(fixed01()*2-1)*.035;
    lp+=((v+breath)-lp)*.62; /* 聲道低通，去除電子感 */
    return lp*env*(shout?1.25:.95);
  },22050);
}
function sfxHornBuf(freq,dur){ /* 銅管號角：諧波＋氣息噪聲＋吹奏起音膨脹 */
  var phase=0,lp=0;
  return sfxRender(dur,function(t,i,sr){
    var env=Math.min(1,t/.09)*Math.min(1,Math.max(0,(dur-t)/.16));
    var f=freq*(1+.004*Math.sin(2*Math.PI*4.6*t)*Math.min(1,t*4));
    phase+=f/sr;
    var v=0;
    for(var h=1;h<=18;h++)v+=Math.sin(2*Math.PI*h*phase)/(h*h*.55+h*.45);
    v+=(fixed01()*2-1)*.05*Math.min(1,t*8); /* 吹氣聲 */
    var cut=.25+.55*Math.min(1,t/.18); /* 起音時音色打開 */
    lp+=(v-lp)*cut;
    return lp*env*1.15;
  });
}
function sfxWoodBuf(dur,base){ /* 木門/木盾：低頻木共振＋敲擊噪聲（移動平均低通） */
  var lp=0,lp2=0;
  return sfxRender(dur,function(t){
    var v=.9*Math.sin(2*Math.PI*base*t)*Math.exp(-t*16)
         +.55*Math.sin(2*Math.PI*base*1.83*t+1.2)*Math.exp(-t*24)
         +.3*Math.sin(2*Math.PI*base*2.94*t+2.1)*Math.exp(-t*36)
         +(fixed01()*2-1)*.8*Math.exp(-t*55);
    lp+=(v-lp)*.34;lp2+=(lp-lp2)*.5;
    return lp2*1.7*Math.min(1,t*500);
  });
}
function sfxBuildSamples(){ /* 🛠 後臺慢慢修：取樣緩衝逐個排空閒時段渲染（合唱人聲最吃CPU），
   不再首次觸碰/首戰當下同步渲染全部造成一頓；還沒渲染好的音效先用錄音包/跳過，播到時多半已就緒 */
  if(SFX_BUF._done||!sfxCtx)return;
  if(SFX_BUF._building&&performance.now()-(SFX_BUF._buildAt||0)<25000)return;
  SFX_BUF._building=true;SFX_BUF._buildAt=performance.now(); /* 看門狗：空閒工作被丟棄也不會永遠卡在building */
  var jobs=[
    ["clang",function(){return sfxModal([[1244,.5,14,0],[1866,.34,19,1.1],[2637,.26,26,2.2],[3520,.16,34,.6],[4978,.09,46,1.7]],.5,.5,90);}],
    ["shout",function(){return sfxVoiceBuf(165,262,.62,"a",5,true);}],
    ["horn",function(){return sfxHornBuf(196,.85);}],
    ["choir",function(){return sfxVoiceBuf(220,220,2.6,"a",7,false);}],
    ["clangHi",function(){return sfxModal([[2093,.42,11,0],[3136,.3,17,1.4],[4186,.2,24,.8],[5919,.1,38,2.0]],.55,.35,110);}],
    ["wood",function(){return sfxWoodBuf(.4,168);}],
    ["gateWood",function(){return sfxWoodBuf(.8,92);}],
    ["pluck",function(){return sfxPluck(261.6,1.1);}],
    ["bowString",function(){return sfxPluck(98,.5);}],
    ["hornHi",function(){return sfxHornBuf(392,.9);}],
    ["bell",function(){return sfxModal([[659,.55,2.6,0],[1319,.4,3.4,1.0],[1976,.26,4.6,2.0],[2637,.15,6.2,.5],[3520,.07,9,1.5]],1.6,.12,60);}],
    ["ice",function(){return sfxModal([[1568,.3,9,0],[2349,.24,12,1.2],[3136,.2,16,2.1],[4699,.13,22,.7],[6272,.07,30,1.6]],.6,.22,70);}],
    ["choirHi",function(){return sfxVoiceBuf(330,349,2.4,"a",6,false);}],
    ["grunt",function(){return sfxVoiceBuf(138,104,.3,"o",2,true);}],
    ["deathVoice",function(){return sfxVoiceBuf(196,82,.8,"a",3,true);}],
    ["healVoice",function(){return sfxVoiceBuf(262,330,1.5,"o",4,false);}]
  ];
  if((typeof QUALITY!=="undefined"&&QUALITY.tier>=2)||(typeof SYS!=="undefined"&&SYS.software))
    jobs=jobs.filter(function(j){return j[0]!=="choir"&&j[0]!=="choirHi"&&j[0]!=="healVoice";}); /* 修進場卡住：弱裝置跳過最吃CPU的合唱合成層，錄音包/號角/公告男聲照常 */
  var i=0;
  function step(deadline){
    if(!sfxCtx){SFX_BUF._building=false;return;}
    /* 一次只渲染一個；空閒時間快用完或遊戲正卡就讓路，下一輪空閒繼續 */
    var slice=0;
    while(i<jobs.length&&slice<1){ /* 一次只渲染一個取樣，單片不凍幀 */
      var job=jobs[i++];slice++;
      try{if(!SFX_BUF[job[0]])SFX_BUF[job[0]]=job[1]();}catch(e){}
      if(deadline&&deadline.timeRemaining&&deadline.timeRemaining()<6)break;
      if(typeof window.__bgBusy==="function"&&window.__bgBusy())break; /* 遊戲正卡：後臺讓路 */
    }
    SFX_BUF._buildAt=performance.now();
    if(i<jobs.length){window.__idleRun(step,6000,0,"sfx-samples");return;}
    SFX_BUF._building=false;SFX_BUF._done=true;
  };
  window.__idleRun(step,6000,0,"sfx-samples"); /* 第一片也等空閒，不在觸碰/戰鬥當下渲染 */
}
function sfxChoir(){ /* 奪冠合唱層（音樂引擎定時呼叫）：只在奪冠隊伍聽得到，由 musicMode 控制 */
  if(!sfxOn||sfxVol<=0||!sfxCtx||document.hidden)return;
  sfxBuildSamples();
  var _chord=[1,.89,1.12,.75][(sfxChoir._n=(sfxChoir._n||0)+1)%4]; /* 和聲進行輪替，不單調 */
  [["choir",.22,0,_chord],["choirHi",.13,.12,_chord]].forEach(function(it){
    var b=SFX_BUF[it[0]];if(!b)return;
    var src=sfxCtx.createBufferSource();src.buffer=b;src.playbackRate.value=it[3];
    var gn=sfxCtx.createGain();gn.gain.value=it[1];
    src.connect(gn);gn.connect(sfxMaster);if(sfxVerbSend)gn.connect(sfxVerbSend);
    src.start(sfxCtx.currentTime+it[2]);
  });
}
/* ---- 📢 公告真人男聲播報：所有系統公告都用真人男聲唸出來（攻城開始／破門／奪冠／結算／維修…） ----
   挑聲原則：優先台灣中文男聲（雲哲 YunJhe 等真人錄音神經語音 Natural/Neural 最像真人），
   其次中文男聲（雲揚/雲希/雲健/康康/志偉），避開女聲（雅婷/曉臻/曉雨/曉曉…）；裝置只有女聲時壓低音調成沉穩男聲播報。 */
var voiceLastAt=0,voiceZh=null,voiceIsMale=false;
function voicePick(){
  try{
    var vs=(speechSynthesis.getVoices()||[]).filter(function(v){return /^zh/i.test(v.lang);});
    if(!vs.length){voiceZh=null;return;}
    var MALE=/yunjhe|yunyang|yunxi|yunjian|kangkang|zhiwei|yunfeng|yunting|male|\u7537|\u96f2\u54f2|\u96f2\u63da|\u96f2\u5e0c|\u96f2\u5065|\u5eb7\u5eb7|\u5fd7\u5049/i;
    var FEMALE=/yating|hanhan|xiaoxiao|xiaoyi|xiaoxuan|xiaorui|xiaomo|xiaohan|hsiaochen|hsiaoyu|tingting|meijia|sinji|female|\u5973|\u96c5\u5a77|\u66c9\u81fb|\u66c9\u96e8|\u66c9\u66c9|\u5a1c\u5a1c|\u6f22\u6f22/i;
    var best=null,bestScore=-1e9;
    vs.forEach(function(v){
      var name=v.name||"",score=0;
      if(/zh[-_]TW/i.test(v.lang))score+=40; else if(/zh[-_]HK/i.test(v.lang))score+=6; else score+=18;
      if(MALE.test(name)){score+=100;} /* 男聲最優先 */
      if(FEMALE.test(name)){score-=100;} /* 避開女聲 */
      if(/natural|neural|online|premium|enhanced/i.test(name))score+=35; /* 真人錄音神經語音最像真人 */
      if(v.localService)score+=4; /* 本機語音不吃網路、不LAG */
      if(score>bestScore){bestScore=score;best=v;}
    });
    voiceZh=best;voiceIsMale=!!(best&&MALE.test(best.name||""));
  }catch(e){}
}
try{if(window.speechSynthesis){voicePick();speechSynthesis.onvoiceschanged=voicePick;}}catch(e){}
/* 📢 公告人聲錄音檔（預錄男聲短句，assets/voice-*.mp3）：重要公告直接播錄音，
   不依賴裝置語音；沒有對應錄音的動態公告（血盟名等）才用下方裝置中文男聲唸（優先台灣男聲、無男聲壓低音調）。 */
var VOICE_CLIPS={siege:"assets/voice-siege.mp3",crown:"assets/voice-crown.mp3",gate:"assets/voice-gate.mp3",
  settle:"assets/voice-settle.mp3",next:"assets/voice-next.mp3",post:"assets/voice-post.mp3"};
var voiceClipEls={},voiceClipNow=null;
function voiceClipKey(text){
  text=String(text||"");
  if(/雙城對戰/.test(text))return null; /* 雙城公告不用舊預錄男聲，改裝置男聲唸正確內容 */
  if(/攻城結束|僱傭兵六名/.test(text))return "post"; /* 奪冠後先判：標題常同時提到奪城 */
  if(/結算/.test(text))return "settle";
  if(/王冠已被奪取|奪得皇冠|奪得王冠|傳說級奪|奪冠/.test(text))return "crown";
  if(/攻城開始|大攻城/.test(text))return "siege";
  if(/城門攻破|被攻破|衝進去/.test(text))return "gate";
  if(/場開始|下一輪開始|下一輪循環|野外打怪/.test(text))return "next";
  return null;
}
function voicePreload(onlyKey){ /* 公告人聲：快網路首次觸碰後臺空閒預載六句；慢網路不預載搶頻寬，播哪句才載哪句（不管什麼網路都不LAG） */
  if(!onlyKey&&!voicePreload._queued){voicePreload._queued=true;
    window.__idleRun(function(){voicePreload._queued=false;voicePreload._now=true;voicePreload();voicePreload._now=false;},8000,0,"voice-preload");return;}
  try{Object.keys(VOICE_CLIPS).forEach(function(k){
    if(onlyKey&&k!==onlyKey)return;
    if(!onlyKey&&((typeof slowNet==="function"&&slowNet())||(typeof LAGGOV!=="undefined"&&LAGGOV.level>=1)))return; /* 🚦防LAG：暫停人聲預載網路 */
    if(voiceClipEls[k])return;
    var a=new Audio(VOICE_CLIPS[k]);a.preload=onlyKey?"none":"auto";a.setAttribute("playsinline","");
    voiceClipEls[k]=a;});}catch(e){}
}
function voiceClipStop(){try{if(voiceClipNow){voiceClipNow.pause();voiceClipNow.currentTime=0;}}catch(e){}voiceClipNow=null;}
function voicePlayClip(key,fallbackText){
  try{
    voicePreload(key);
    var a=voiceClipEls[key];if(!a)return false;
    voiceClipStop();
    try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(e){}
    a.volume=Math.min(.42,.16+sfxVol); /* 公告男聲清楚、仍小於音樂聲 */
    a.currentTime=0;voiceClipNow=a;
    var pr=a.play();
    if(pr&&pr.catch)pr.catch(function(){ /* 錄音載不到（慢/斷網路）：立刻改真人男聲唸，公告不漏聽 */
      if(voiceClipNow===a)voiceClipNow=null;
      if(fallbackText)voiceSpeakTTS(fallbackText,true);});
    return true;
  }catch(e){return false;}
}
function voiceSpeakTTS(text,force){ /* 裝置中文男聲：優先台灣中文男聲，裝置只有女聲就壓低音調成沉穩男聲 */
  try{
    if(!window.speechSynthesis)return;
    if(!voiceZh)voicePick(); /* 語音清單晚到：唸之前再挑一次男聲 */
    if(speechSynthesis.speaking&&!force)return;
    if(force)speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(text);
    u.lang="zh-TW";if(voiceZh)u.voice=voiceZh;
    u.rate=.96;u.pitch=voiceIsMale?.82:.62;u.volume=Math.min(.32,sfxVol*1.25); /* 公告男聲清楚但仍小於音樂聲 */
    speechSynthesis.speak(u);
  }catch(e){}
}
function voiceSay(text,force){
  if(window.__SIMPLE_MODE)return; /* 簡約版：不播公告人聲、不下載人聲檔 */
  if(!sfxOn||sfxVol<=0||document.hidden)return;
  var now=performance.now(),_clip=voiceClipKey(text);
  /* 同一事件公告橫幅＋過場動畫會各觸發一次：同句錄音/同文案4秒內只唸一次，不重複不打斷自己 */
  var dedupeKey=_clip||String(text||"").slice(0,24);
  if(dedupeKey&&voiceSay._lastKey===dedupeKey&&now-(voiceSay._lastAt||0)<4000)return;
  if(!force&&now-voiceLastAt<2600)return; /* 不連珠炮播報 */
  voiceLastAt=now;voiceSay._lastKey=dedupeKey;voiceSay._lastAt=now;
  if(_clip&&voicePlayClip(_clip,text))return; /* 有預錄公告男聲就播錄音檔，載不到自動改男聲唸 */
  voiceSpeakTTS(text,force);
}
function sfx(kind,x,y,boost){
  if(!sfxOn||sfxVol<=0||!sfxCtx||document.hidden)return;
  var now=performance.now(),th=SFX_THROTTLE[kind]||120;
  if(now-(sfxLast[kind]||0)<th)return; /* 同類節流：混戰不疊爆 */
  var g,pan=0;
  if(boost>=2)g=.55; /* 奪冠/轉生等全場事件：全圖都聽得到但柔和不大聲 */
  else{
    if(!joined||!player)return;
    var dx=x-player.x,dy=y-player.y,d=Math.sqrt(dx*dx+dy*dy);
    if(d>((typeof LAGGOV!=="undefined"&&LAGGOV.level>=3)?420:760))return; /* 距離衰減：只聽附近戰鬥，防LAG L3半徑再收斂省音訊運算 */
    g=Math.pow(1-d/760,1.5)*(boost||1)*.72; /* 整體柔化係數 */
    if(g<.03)return;
    if(g>.8)g=.8;
    pan=Math.max(-.8,Math.min(.8,dx/750)); /* 左右聲道定位 */
  }
  while(sfxVoiceExp.length&&sfxVoiceExp[0]<=now)sfxVoiceExp.shift(); /* 發聲到期原地清理，不用 setTimeout 堆計時器 */
  if(sfxVoiceExp.length>=Math.max(2,5-(typeof LAGGOV!=="undefined"?LAGGOV.level:0)))return; /* 🚦防LAG：音效同時發聲上限降低 */ /* 同時發聲上限6：30人混戰也不吵、不吃效能 */
  sfxLast[kind]=now;sfxVoiceExp.push(now+520);
  if(!SFX_BUF._done)sfxBuildSamples(); /* 後臺空閒分片渲染，不在戰鬥當下同步渲染取樣 */
  if(!SFX_REC&&!SFX_REC_LOADING)window.__idleRun(function(){try{sfxLoadRec();}catch(e){}},8000,0,"sfx-rec");
  var t0=sfxCtx.currentTime;
  function out(node){ /* 接主音量＋殘響＋左右定位 */
    if(sfxCtx.createStereoPanner&&pan){var pn=sfxCtx.createStereoPanner();pn.pan.value=pan;
      node.connect(pn);pn.connect(sfxMaster);if(sfxVerbSend)pn.connect(sfxVerbSend);}
    else{node.connect(sfxMaster);if(sfxVerbSend)node.connect(sfxVerbSend);}
  }
  function buf(name,vol,delay,rate){ /* 播放取樣緩衝（金屬/木頭/撥弦/號角/人聲） */
    var b=SFX_BUF[name];if(!b)return;
    var src=sfxCtx.createBufferSource();src.buffer=b;
    src.playbackRate.value=(rate||1); /* 音高固定 */ /* 每次微差，像真實演奏不重複 */
    var gn=sfxCtx.createGain();gn.gain.value=vol*g;
    src.connect(gn);out(gn);src.start(t0+(delay||0));
  }
  function noise(dur,type,f0,f1,vol,delay,q){ /* 風聲/火焰/雷聲/揮砍破風：真實噪聲質感 */
    var src=sfxCtx.createBufferSource();src.buffer=sfxNoiseBuf;src.loop=true;
    src.playbackRate.value=1.02; /* 噪聲音高固定 */
    var fl=sfxCtx.createBiquadFilter();fl.type=type;fl.Q.value=q||.8;
    var gn=sfxCtx.createGain(),st=t0+(delay||0);
    fl.frequency.setValueAtTime(f0,st);
    fl.frequency.exponentialRampToValueAtTime(Math.max(30,f1),st+dur);
    gn.gain.setValueAtTime(Math.max(.0001,vol*g*.25),st);
    gn.gain.exponentialRampToValueAtTime(Math.max(.0001,vol*g),st+Math.min(.03,dur*.3));
    gn.gain.exponentialRampToValueAtTime(.0001,st+dur);
    src.connect(fl);fl.connect(gn);out(gn);
    src.start(st);src.stop(st+dur+.02);
  }
  function harp(notes,vol,step){notes.forEach(function(r,i){buf("pluck",vol,i*(step||.09),r);});} /* 豎琴琶音 */
  function rec(name,vol,delay,rate){ /* CC0 真實錄音片段；未載入回傳 false 改用合成備援 */
    if(!SFX_REC)return false;var m=SFX_SPRITE[name];if(!m)return false;
    var src=sfxCtx.createBufferSource();src.buffer=SFX_REC;
    src.playbackRate.value=(rate||1); /* 音高固定 */ /* 每次微差，像真實演奏不重複 */
    var gn=sfxCtx.createGain();gn.gain.value=vol*g;
    src.connect(gn);out(gn);
    src.start(t0+(delay||0),Math.max(0,m[0]-.03),m[1]+.06);return true;
  }
  function pick(a){return fixedCyclePick(a,"sfx:"+a.join(","));} /* 音效固定輪替 */
  switch(kind){
    case "swing":if(!rec(pick(["swing1","swing2","swing3"]),.85))noise(.16,"bandpass",480,2400,.5,0,1.1);break; /* 真實刀劍破風（3 種輪替） */
    case "dagger":if(!rec("dagger",.75)){noise(.09,"bandpass",1100,3200,.4,0,1.3);buf("clangHi",.1,.03,1.5);}rec("swing2",.3,0,1.45);break;
    case "hit":if(rec(pick(["clash1","clash2"]),.8))rec("chop",.45);
      else{buf("clang",.62);buf("wood",.4,0,1.15);noise(.09,"lowpass",1000,260,.4);}break; /* 真實刀劍交擊＋斬擊 */
    case "crit":if(rec("clash3",.9,0,1.12))rec("ring",.5,.02,1.2);
      else{buf("clangHi",.7);buf("clang",.45,.03,1.3);}break; /* 重擊交擊＋金屬鳴響 */
    case "bow":rec("arrow",.85);buf("bowString",.32,0,1.6);break; /* 箭羽破風＋弓弦 */
    case "arrowHit":if(!rec("wood",.75,0,1.3))buf("wood",.6,0,1.5);rec("chop",.3,.01,1.2);break;
    case "boltCast":if(!rec("spell",.7))noise(.22,"bandpass",700,2900,.34,0,2.0);harp([2,3],.13,.06);break;
    case "magicHit":if(!rec(pick(["magic1","magic2"]),.6,0,1.25)){noise(.22,"lowpass",1500,300,.55);buf("ice",.22,.02,.8);}rec("wood",.35,0,.9);break;
    case "fire":if(!rec(pick(["fire1","fire2"]),.9)){noise(.6,"lowpass",1800,210,.8);noise(.5,"bandpass",420,180,.4,.08,1.4);}break; /* 真實火焰法術 */
    case "ice":if(!rec("ice",.85)){buf("ice",.65);buf("ice",.4,.09,1.34);}break; /* 真實冰凍碎裂 */
    case "thunder":rec("thunder",.95);noise(.7,"lowpass",420,70,.5,.04);break; /* 真實電弧＋雷聲轟隆 */
    case "heal":rec("heal",.75);harp([1.5,2,2.5,3],.24,.1);buf("healVoice",.26,.05);break; /* 治癒鈴音＋豎琴＋吟唱人聲 */
    case "buff":rec("ring",.55);rec("gem",.45,.05);buf("horn",.3,.02);harp([1,1.5,2],.18,.08);break; /* 外部錄音鈴鳴＋寶石＋號角 */
    case "hurt":if(!rec("hurt",.8))buf("grunt",.58);rec("chop",.22,0,.85);break; /* 外部錄音受傷聲＋悶擊 */
    case "death":buf("deathVoice",.6);rec("die",.45,.05,.95);rec("wood",.4,.22,.75);break; /* 陣亡人聲＋怪物倒下＋落地 */
    case "gateHit":if(rec("gate",.95,0,.82))rec("wood",.5,.01,.8);
      else{buf("gateWood",.85);buf("clang",.3,.01,.62);}break; /* 真實撞木城門 */
    case "gateBreak":rec("door",.95,0,.78);rec("gate",.85,.16,.66);rec("wood",.7,.36,.7);
      noise(.9,"lowpass",1400,90,.7);buf("shout",.5,.25);voiceSay("城門攻破！衝進去！");break; /* 破門＋吶喊＋人聲播報 */
    case "crown":if(SFX_FANFARE){var _fs=sfxCtx.createBufferSource();_fs.buffer=SFX_FANFARE; /* 外部 CC0 小號凱旋號角錄音 */
        var _fg=sfxCtx.createGain();_fg.gain.value=.95*g;_fs.connect(_fg);out(_fg);_fs.start(t0);}
      buf("bell",.6,.05);buf("choir",.42,.15);buf("choirHi",.28,.3);
      harp([1,1.5,2,3],.26,.11);rec("coin",.35,.35);rec("ring",.45,.5,1.1);buf("shout",.4,.4,1.12);break; /* 小號號角＋鐘＋合唱人聲＋金幣 */
    case "levelup":rec("ring",.6);buf("bell",.45,.03);buf("horn",.3,.1);harp([1,1.25,1.5,2,2.5,3],.24,.11);buf("choir",.3,.18);buf("choirHi",.2,.34);rec("gem",.4,.42);break; /* 新升級音效：教堂鐘＋號角＋豎琴上行＋合唱（柔和、小於音樂） */
    case "stealth":rec("draw",.3,0,.85);noise(.3,"bandpass",1600,480,.22,0,1.4);break;
    case "poison":if(!rec("spell",.5,0,.55))buf("pluck",.4,0,.5);noise(.24,"lowpass",700,240,.3,.05);break; /* 外部錄音低沉法術＋毒霧 */
    case "shield":if(rec(pick(["clash1","clash2"]),.75,0,1.28))rec("ring",.35,.02,1.3);else buf("clangHi",.66);break;
    case "warcry":buf("shout",.82);rec("roar",.38,.03,.92);buf("horn",.4,.06);break; /* 戰吼人聲吶喊＋獸吼＋號角 */
    case "aoe":rec("fire2",.5,0,.82);noise(.55,"lowpass",1250,125,.65);buf("gateWood",.5,0,.8);break;
    case "ui":if(!rec("gem",.65))rec("coin",.5);break; /* 圖示切換點擊：外部錄音寶石清鳴 */
    case "loot":rec("coin",.8);rec("gem",.6,.07);rec("ring",.45,.16,1.15);break; /* 掉寶：CC0 金幣＋寶石＋鈴鳴錄音 */
  }
}


/* ================= 特效 ================= */
function burst(x,y,color,n,spd,opts){
  opts=opts||{};
  if(particles.length>qParticleCap())return; /* 粒子總量上限：混戰也不爆量卡頓 */
  n=Math.max(1,Math.round(n*qBurstScale()));
  for(var i=0;i<n;i++){var a=rand(0,Math.PI*2),s=rand(spd*.25,spd);
    particles.push({x:x,y:y,z:opts.z||rand(4,26),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rand(10,opts.vz||70),
      life:rand(.35,.85),t:0,color:color,r:rand(2,opts.r||4.6),smoke:!!opts.smoke,glow:opts.glow!==false});}
}
function smoke(x,y,n){if(particles.length>qParticleCap())return;n=Math.max(1,Math.round(n*qBurstScale()));
  for(var i=0;i<n;i++)particles.push({x:x+rand(-26,26),y:y+rand(-16,16),z:rand(6,30),
  vx:rand(-16,16),vy:rand(-22,-4),vz:rand(40,95),life:rand(1.1,2.2),t:0,color:fixed01()<.72?"rgba(44,40,38,.92)":"rgba(110,98,86,.9)",r:rand(11,22),smoke:true,glow:false,rise:true,ox:x,oy:y});}
/* ===== 俯視戰場爆炸（原創繪製：借鑑熱門俯視戰爭遊戲的大火球／黑煙蘑菇柱／白色衝擊波／沙塵／焦土彈坑表現，
   不用任何他人素材；角色與建築仍是天堂經典版。粒子依畫質分級封頂，不LAG）===== */
var scorchMarks=[],shells=[],shellTimer=2.4;
function addScorch(x,y,r){if(scorchMarks.length>=26)scorchMarks.shift();
  scorchMarks.push({x:x,y:y,r:r,t:0,life:32,seed:fixed01()*6.283});}
function battleBlast(x,y,scale){
  scale=scale||1;
  var q=[1,.55,.3,.15][QUALITY.tier];
  fx({type:"flash",x:x,y:y,r:340*scale,life:.42,color:"#ffb35c"});      /* 爆炸閃光照亮地面 */
  fx({type:"fireball",x:x,y:y,r:410*scale,life:.62,color:"#ff7a26"});   /* 大火球＋白熱核心 */
  fx({type:"ring",x:x,y:y,r:310*scale,life:.55,color:"#ffffff"});       /* 白色衝擊波 */
  fx({type:"ring",x:x,y:y,r:220*scale,life:.95,color:"#d8b98a"});       /* 沙塵環 */
  addScorch(x,y,125*scale);                                              /* 焦土彈坑留痕 */
  if(particles.length>qParticleCap()+34)return;                          /* 粒子封頂：火球/衝擊波照常，粒子讓路不卡頓 */
  var i,a,sp;
  var nFire=Math.max(2,Math.round(11*q*scale));
  for(i=0;i<nFire;i++){a=rand(0,6.283);sp=rand(30,240)*scale;
    particles.push({x:x+rand(-26,26)*scale,y:y+rand(-18,18)*scale,z:rand(6,64)*scale,
      vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.7,vz:rand(90,270)*scale,life:rand(.35,.85),t:0,
      color:i%3?"#ff8a2a":"#ffe9a8",r:rand(4,8.5),smoke:false,glow:true});}
  var nSmoke=Math.max(2,Math.round(13*q*scale));
  for(i=0;i<nSmoke;i++){a=rand(0,6.283);sp=rand(6,56)*scale;
    particles.push({x:x+Math.cos(a)*rand(0,44)*scale,y:y+Math.sin(a)*rand(0,32)*scale,z:rand(16,96)*scale,
      vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.7,vz:rand(160,265)*scale,life:rand(2.3,4),t:0,
      color:i%4?"rgba(38,34,32,.94)":"rgba(100,86,72,.92)",r:rand(16,28)*scale,smoke:true,glow:false,rise:true,ox:x,oy:y});}
  var nDust=Math.max(2,Math.round(8*q*scale));
  for(i=0;i<nDust;i++){a=rand(0,6.283);sp=rand(130,310)*scale;
    particles.push({x:x,y:y,z:rand(2,22),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.72,vz:rand(16,64),
      life:rand(.8,1.6),t:0,color:"rgba(216,185,138,.88)",r:rand(11,19)*scale,smoke:true,glow:false});}
  var nDeb=Math.max(1,Math.round(7*q*scale));
  for(i=0;i<nDeb;i++){a=rand(0,6.283);sp=rand(90,330)*scale;
    particles.push({x:x,y:y,z:rand(10,54),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.72,vz:rand(210,390)*scale,
      life:rand(.7,1.35),t:0,color:"#3a2c20",r:rand(2.5,5.2),smoke:true,glow:false});}
}
/* 投石火球：攻城階段雙方互擲，弧線飛行拖黑煙、落地大爆炸（純戰場氛圍，不改傷害平衡） */
function launchShell(){
  if(shells.length>=4||QUALITY.tier>=3)return;
  var gates=GATE_OBJS.concat(INNER_OBJS).filter(function(g){return !g.broken;});
  var g=gates.length?gates[Math.floor(fixed01()*gates.length)]:GUARD_TOWER;
  var sx,sy,tx,ty;
  if(fixed01()<.55){ /* 攻城方：投石火球砸城門／城牆前 */
    tx=g.x+rand(-170,170);ty=g.y+rand(-30,200);
    var car=null;SIEGE_CARS.forEach(function(c){if(c.alive&&!car)car=c;});
    if(car&&fixed01()<.6){sx=car.x;sy=car.y+40;}
    else{sx=tx+rand(-720,720);sy=ty+rand(680,980);}
  }else{                 /* 守城方：城上火球砸城外攻城人群 */
    sx=g.x+rand(-240,240);sy=g.y-70;
    tx=g.x+rand(-440,440);ty=g.y+rand(280,640);
  }
  shells.push({sx:sx,sy:sy,tx:tx,ty:ty,x:sx,y:sy,z:70,t:0,life:rand(1.5,2.1)});
}
function updateShells(dt){
  if(phase===2&&!postSiege){shellTimer-=dt;
    if(shellTimer<=0){shellTimer=rand(1.8,3.2)*[1,1.5,2.4,4][QUALITY.tier];launchShell();}}
  for(var i=shells.length-1;i>=0;i--){var sh=shells[i];sh.t+=dt;var pr=sh.t/sh.life;
    if(pr>=1){shells.splice(i,1);battleBlast(sh.tx,sh.ty,rand(.9,1.3));
      if(typeof sfx==="function")sfx("aoe",sh.tx,sh.ty,1.15);continue;}
    sh.x=sh.sx+(sh.tx-sh.sx)*pr;sh.y=sh.sy+(sh.ty-sh.sy)*pr;sh.z=70+Math.sin(pr*Math.PI)*340;
    if(particles.length<qParticleCap()&&fixed01()<.8){
      var smk=fixed01()<.58;
      particles.push({x:sh.x+rand(-8,8),y:sh.y+rand(-8,8),z:sh.z+rand(-8,8),
        vx:rand(-14,14),vy:rand(-14,14),vz:rand(4,34),life:rand(.8,1.5),t:0,
        color:smk?"rgba(50,44,40,.92)":"#ff9a3c",r:rand(7,13),smoke:smk,glow:!smk,rise:true,ox:sh.x,oy:sh.y});}
  }
  for(var j=scorchMarks.length-1;j>=0;j--){scorchMarks[j].t+=dt;
    if(scorchMarks[j].t>scorchMarks[j].life)scorchMarks.splice(j,1);}
}
function addFloater(x,y,text,color,size,dy){if(floaters.length>(QUALITY.tier>=2?10:16))floaters.shift(); /* 攻速兩倍傷害飄字上限收斂，不LAG */ /* 低畫質飄字上限更低 */floaters.push({x:x,y:y,text:text,color:color,size:size||13,t:0,dy:dy||0});}
function fx(e){if(effects.length>(QUALITY.tier>=2?22:40))effects.shift(); /* 低畫質特效上限更低 */e.t=0;effects.push(e);}
function lightning(x1,y1,x2,y2,color){ /* 華麗雷電：主閃電＋分叉＋命中火花（依畫質分級） */
  var pts=[],n=8;
  for(var i=0;i<=n;i++){var t=i/n;
    pts.push({x:x1+(x2-x1)*t+(i&&i<n?rand(-19,19):0),y:y1+(y2-y1)*t+(i&&i<n?rand(-15,15):0),z:58+Math.sin(t*Math.PI)*22});}
  fx({type:"bolt",pts:pts,life:.26,color:color||"#a5f3fc"});
  if(QUALITY.tier<=1){var bp=pts[4],bpts=[bp];
    for(var j=1;j<=4;j++)bpts.push({x:bp.x+rand(-14,34)*j*.7,y:bp.y+rand(8,30)*j*.7,z:58-j*9});
    fx({type:"bolt",pts:bpts,life:.18,color:"#e0f2fe"});}
  burst(x2,y2,color||"#a5f3fc",10,190,{vz:150,r:3.6});
}
function magicCircle(x,y,r,color){ /* 華麗魔法陣：外陣＋內陣反轉＋擴散環＋升起火花 */
  color=color||"#b01e24";
  fx({type:"circle",x:x,y:y,r:r,life:1.15,color:color,spin:1});
  if(QUALITY.tier<=1)fx({type:"circle",x:x,y:y,r:r*.64,life:.9,color:"#ffd75e",spin:-1.7});
  fx({type:"ring",x:x,y:y,r:r*.92,life:.75,color:color});
  burst(x,y,color,12,120,{vz:190,r:3.4});
}
function slashFx(u){ /* 華麗刀光殘像：多層拖尾＋火花（層數依畫質，低畫質自動減少不LAG） */
  if(typeof LAGGOV!=="undefined"&&LAGGOV.level>=3&&!u.isPlayer&&player&&dist(u,player)>700)return; /* 防LAG L3：遠處刀光暫停 */
  var layers=[5,4,3,2][QUALITY.tier];
  var col=u.cls==="prince"?"#ffd75e":u.cls==="rogue"?"#c084fc":u.cls==="knight"?"#fca5a5":"#cfe6ff";
  for(var i=0;i<layers;i++)fx({type:"slash",x:u.x,y:u.y,face:u.face,life:.18+i*.09,trail:i,color:i===0?"#ffffff":col});
  burst(u.x+Math.cos(u.face)*46,u.y+Math.sin(u.face)*46,col,6,170,{vz:130,r:3.2});
}
function mythBurst(x,y){ /* 🌌 傳說級特效：紫金光柱＋雙環＋魔法陣＋星塵爆發＋螢幕邊緣光暈 */
if(typeof edgePulse==="function")edgePulse("rgba(240,171,252,.6)",.75);
fx({type:"pillar",x:x,y:y,life:2.2,color:"#7a3a8a"});
fx({type:"ring",x:x,y:y,r:150,life:1.05,color:"#e879f9"});
fx({type:"ring",x:x,y:y,r:215,life:1.3,color:"#ffd75e"});
magicCircle(x,y,130,"#a21caf");
burst(x,y,"#7a3a8a",44,290,{vz:240,r:5.4});
burst(x,y,"#ffd75e",36,250,{vz:230,r:4.8});
burst(x,y,"#ffffff",20,210,{vz:210,r:4.2});
}

/* ================= 建立單位 ================= */
function makeUnit(fIdx,cls,isPlayer,nameIdx){
  var c=CLASSES[cls],f=FACTIONS[fIdx];
  return{id:uid++,faction:fIdx,cls:cls,isPlayer:!!isPlayer,
    name:NAMES[nameIdx%NAMES.length],x:f.spawn.x,y:f.spawn.y,
    hp:c.hp,maxHp:c.hp,mp:c.mp,maxMp:c.mp,alive:true,respawn:0,
    atkTimer:rand(0,.4),s1Cd:0,s2Cd:0,s3Cd:0,s4Cd:0,s5Cd:0,s6Cd:0,s7Cd:0,s8Cd:0,dir:1,face:-Math.PI/2,walk:rand(0,6),moving:false,
    stun:0,slow:0,buffAtk:0,buffDef:0,speedBuff:0,buffRegen:0,stealth:0,poisonBlade:0,poisonT:0,poisonDps:0,poisonSrc:null,potCd:0,channel:0,target:null,guardTarget:null,objTarget:null,swing:0,swingDur:0,swingKind:"atk",swingCombo:0,combo:0,castT:0,castDur:0,vx:0,vy:0,lungeX:0,lungeY:0,bubble:"",bubbleT:0,bubbleKind:"",retreat:false,fleeing:false,recallCd:0,healFx:0,human:false,netId:null,netIdle:0,vip:false,vipLv:0,vvip:false,
    level:1,xp:0,rebirth:0,loop:0,gold:0,skills:[],skillCds:{},shopCd:rand(2,9),atkMul:1,def:0,baseHp:c.hp,mobKills:0,kills:0,equip:{weapon:null,armor:null,offhand:null,accessory:null},lootTarget:null,sharedXpTotal:0,equipAtk:0,equipDef:0,equipHp:0,equipScore:0,
    tx:f.spawn.x,ty:f.spawn.y,think:(nameIdx%12)*.025+rand(0,.04),slot:0,flash:0}; /* AI思考錯峰，不同一幀全員思考 */
}
function setupGame(){ /* 開下一輪循環：每輪電腦金幣歸0、等級歸1、其它也歸0（裝備/技能/盟屋/設施全歸0）；真人玩家金幣保留（同場快照/房主狀態會在之後還原當場進度） */
  collectSaves(); /* 先收集上一輪狀態，真人金幣保留、電腦下一行全歸0 */
  var keepPlayerGold=(playerSave&&playerSave.gold)||0;
  playerSave={level:1,xp:0,rebirth:0,loop:0,gold:keepPlayerGold,skills:[],equip:null};playerSaveMatch=matchNo; /* 下一輪循環：玩家等級裝備消失重打，只保留金幣 */
  botSaves=botSaves.map(function(){return{level:1,xp:0,rebirth:0,loop:0,gold:0,skills:[],equip:null};}); /* 每輪電腦金幣歸0、等級歸1、其它歸0 */
  postSiege=false;DUAL=null;clearMercenaries(); /* 下一輪循環：傭兵解散、雙城陣營清空、下一輪重新自由加入 */
  clanHouses=FACTIONS.map(function(){return{village:false,main:false};}); /* 盟屋每輪歸0，要用保留的金幣重買 */
  window.__facilitiesResetMatch=matchNo;
  computeWorldPower(); /* 真人跨輪進度對戰場強度的溫和影響 */
  FIELD_T=0;FIELD_APPLIED_T=0;fieldTimer=0;matchFirst100=false; /* 下一輪循環：電腦歸1級，全場平均等級從頭爬升、怪物城防固定不變 */
  var prevCls=units.map(function(u){return u.cls;});
  var prevPlayerSlot=(player&&joined)?player.id:-1;
  units=[];projectiles=[];particles=[];floaters=[];effects=[];shells=[];scorchMarks=[];shellTimer=2.4;uid=0;drops=[];dropUid=0;coinDrops=[];sharedXpPending=0;sharedXpMobs=0;sharedXpKills=0;
  if(window.LW_SYNC&&window.LW_SYNC.reset)window.LW_SYNC.reset(matchNo); /* 舊單位已清除後才重置天堂W設施，避免自動存檔把舊裝備/技能寫回下一輪 */
  crownHolder=-1;holdTime=FACTIONS.map(function(){return 0;});kills=FACTIONS.map(function(){return 0;});captures=FACTIONS.map(function(){return 0;});
  castleTaxRate=.10;castleTreasury=0;castleTaxTimer=30;castleTaxTotal=FACTIONS.map(function(){return 0;}); /* 下一輪循環：城堡稅收歸0、稅率回預設10%，奪城後開始收稅 */
  phase=1;SIEGE_CARS=[];bigSiegeTriggered=false;bigSiegeAnnounced=false;bigSiegePendingAnnounced=false;siegeCarsSpawned=false;bigSiegePendingBig=null;mobKills=FACTIONS.map(function(){return 0;});randomizeMap();spawnMonsters(); /* 🎲 每輪隨機經典地圖：獵場/世界王/樹林/天氣每輪不同 */
  KING.deadThisMatch=false; /* 下一輪循環：反王肯恩重新出現守護王座（上一輪死後不復活的狀態清除） */
  resetCastleDefenses();resetWallGuards();
timeLeft=GAME_TIME;elapsed=0;potions=potionStartCount();matchState="playing"; /* 每輪開始藥水 100 瓶＋VIP/VVIP專屬加瓶 */settleLeft=0;syncAutoBtn();syncSettingBtns();
  /* 電腦每輪重新分配職業組成（每血盟君主1、騎士1、魔法師1、妖精1、黑暗妖精1隨機分配）；
     真人保留原位置與職業，結算時重選的職業在此生效 */
  var desired={};
  var playerSlot=(prevPlayerSlot>=0&&factionOfSlot(prevPlayerSlot)===selectedFaction)?prevPlayerSlot:teamOffset(selectedFaction)+playerSlotIndex();
  desired[playerSlot]=selectedClass;
  if(netRole==="host"){ /* 結算自選血盟換盟：真人下一輪移到所選血盟的空位（該盟真人已滿才留在原盟） */
    var claimedSlots={};if(joined)claimedSlots[playerSlot]=true;
    Object.keys(netPeers).forEach(function(pid){claimedSlots[netPeers[pid].slot]=true;});
    Object.keys(netPeers).forEach(function(pid){
      var rec=netPeers[pid];
      if(rec.pendingFaction>=0&&rec.pendingFaction<FACTIONS.length&&rec.pendingFaction!==factionOfSlot(rec.slot)){
        delete claimedSlots[rec.slot];
        var wantCls=rec.pendingCls||prevCls[rec.slot],cand=-1;
        for(var ci=0;ci<teamSize(rec.pendingFaction);ci++){var cs=teamOffset(rec.pendingFaction)+ci;
          if(!claimedSlots[cs]&&teamComp(rec.pendingFaction)[ci]===wantCls){cand=cs;break;}}
        if(cand<0)for(var cj=0;cj<teamSize(rec.pendingFaction);cj++){var cs2=teamOffset(rec.pendingFaction)+cj;
          if(!claimedSlots[cs2]){cand=cs2;break;}}
        if(cand>=0){rec.slot=cand;rec.faction=rec.pendingFaction;}
        claimedSlots[rec.slot]=true;
      }
      rec.pendingFaction=null;
    });
    Object.keys(netPeers).forEach(function(pid){
      var rec=netPeers[pid];
      desired[rec.slot]=rec.pendingCls||prevCls[rec.slot]||teamComp(factionOfSlot(rec.slot))[rec.slot-teamOffset(factionOfSlot(rec.slot))];
    });
  }
  var humanSlots={}; /* 真人保留位置與職業；全員下一輪歸1級、只有金幣保留 */
  if(joined)humanSlots[playerSlot]=true;
  if(netRole==="host")Object.keys(netPeers).forEach(function(pid){humanSlots[netPeers[pid].slot]=true;});
  var nameIdx=0;
  var namePool=shuffledBotNames(); /* 電腦英文名每輪固定分配、不重複 */
  for(var f=0;f<FACTIONS.length;f++){
    var counts={prince:0,knight:0,mage:0,elf:0,rogue:0},comp=new Array(teamSize(f));
    teamComp(f).forEach(function(k){counts[k]++;}); /* 每組君主＋五職業齊全 */
    var reserved=[];
    for(var ri=0;ri<teamSize(f);ri++)if(desired[teamOffset(f)+ri])reserved.push(ri);
    reserved.sort(function(a,b){return (teamOffset(f)+b===playerSlot?1:0)-(teamOffset(f)+a===playerSlot?1:0);});
    reserved.forEach(function(i){
      var want=desired[teamOffset(f)+i];
      comp[i]=want; /* 真人選什麼職業就是什麼職業，配額用完也照給（可重複），絕不換成別的職業 */
      if(counts[want]>0)counts[want]--;
    });
    var rest=[];
    Object.keys(counts).forEach(function(k){for(var n=0;n<counts[k];n++)rest.push(k);});
    /* 職業分配固定：照團隊組成順序，不洗牌 */
    for(var i=0;i<teamSize(f);i++){
      if(!comp[i])comp[i]=rest.pop();
      var slotId=teamOffset(f)+i;
      var u=makeUnit(f,comp[i],slotId===playerSlot,nameIdx++);
      u.slot=i;
      u.name=namePool[u.id];
      var prog=(slotId===playerSlot&&joined)?playerSave:botSaves[slotId];
      u.level=1;u.xp=0;u.rebirth=0;u.loop=0; /* 全部一級開始：只有金幣保留，裝備與技能已歸0 */
      u.gold=prog.gold||0;u.skills=(prog.skills||[]).slice();
      if(prog.equip)u.equip=decodeEquip(prog.equip); /* 只有同場快照還原時才有裝備；下一輪已歸0 */
      recalcStats(u);u.hp=u.maxHp;u.mp=u.maxMp;
      var ang=(i/teamSize(f))*Math.PI*2;
      u.x=FACTIONS[f].spawn.x+Math.cos(ang)*112;
u.y=FACTIONS[f].spawn.y+Math.sin(ang)*74;
      units.push(u);if(slotId===playerSlot)player=u;
    }
  }
  if(joined){player.name=getPlayerName();applyMyTitles(player);recalcStats(player);player.hp=player.maxHp;player.mp=player.maxMp; /* 🎁 VIP/VVIP能力加成開場套用、滿血滿魔 */
    if(restorePermWeapon(player))feed("🌌 下一輪循環：一般裝備已消失重打，現金購買的【永久神武】自動穿回（"+player.equip.weapon.name+" +"+(player.equip.weapon.enhance||0)+"）");} /* 真人名字維持原樣；觀戰時該位置是電腦，用英文名 */
  if(!joined)player.isPlayer=false; /* 還沒加入不標真人：三十人全是電腦，24H自動對戰中，玩家加入換掉一個電腦位並從打怪時間重新開始 */
  else player.human=true; /* 已加入：本機玩家也是真人，真人人數顯示算得到（滿三名玩家變大攻城五分鐘） */
  if(netRole==="host"){ /* 下一輪：真人保留原位置繼續取代電腦，重選職業已生效 */
    netMatchId++;
    Object.keys(netPeers).forEach(function(pid){
      var rec=netPeers[pid],u=units[rec.slot];rec.pendingCls=null;
      if(u&&!u.isPlayer){u.human=true;u.netId=pid;u.name=rec.name;u.vipLv=rec.vipLv||(rec.vip?1:0);u.vvip=!!rec.vvip;u.vip=u.vipLv>0;
        restorePermWeapon(u,rec.permWeapon);} /* 下一輪裝備消失，遠端真人永久神武/VVIP/VIP等級帶回 */
    });
  }
  FIELD_T=computeFieldT();applyFieldScale(); /* 本輪全場平均等級基準：怪物/BOSS/城門/反王肯恩固定不變 */
  /* 盟屋已歸0：開場不立刻扣金幣買回，戰鬥賺金幣後才依總金幣自動集資或手動重買 */
  if(typeof setMusicMode==="function"&&!window.__introOpen&&typeof lastFieldMusicMatch!=="undefined"&&lastFieldMusicMatch!==matchNo){
    lastFieldMusicMatch=matchNo;setMusicMode("hunt"); /* 野外音樂田野風固定一首，每輪都同一首不再改變 */}
  var p=iso(player.x,player.y);cam.x=p.x;cam.y=p.y;
  saveProgress(true); /* 下一輪記錄：只有金幣保留，裝備/技能/盟屋已歸0 */
  refreshPlayerUI();
  var tk=$("ticker");if(tk){tk.textContent="";tk.style.opacity=0;}
  updateHUD(true);
}

/* ================= 戰鬥 ================= */
function princeOf(f){for(var i=0;i<units.length;i++)if(units[i].faction===f&&units[i].cls==="prince")return units[i];return null;}
function crownPrinceTarget(u,maxD){ /* 不需再殺君主：奪冠只靠打破中庭守護塔掉皇冠，不再優先獵殺持冠君主 */
  if(dualActive())return null; /* 雙城對戰：不獵殺持冠君主，兩軍照陣營互打 */
  return null;
}
/* 等級上限 200 級、轉生上限 100 轉與經驗曲線見上方轉生系統 */

/* ===== 怪掉武器裝備會自動穿＋重覆裝備強化+1到+100＋血盟經驗共享 =====
掉落：劍/弓/法杖/黑暗妖精雙刀（依擊殺者職業）/盔甲/盾等副手/飾品，普通~傳說~神話六品質（神話最高、紫金光效、機率低能力最強），地上發光；
角色自動跑去撿起並穿上更好的（攻擊/防禦/生命提升），舊裝備自動回收成經驗。
重覆裝備：撿到與身上相同的裝備（同部位、同名稱）自動強化該裝備 +1，一直升到 +100，
每次強化攻擊/防禦/生命再提升並發光，強化等級顯示在裝備欄（如 +7）。
共享：打怪與殺人經驗擊殺者得全額，同血盟其他隊友無論距離平分 30% 共享池，全血盟一起升級。 */
var EQUIP_SLOTS=[{key:"weapon",label:"武器",icon:"⚔️"},{key:"armor",label:"盔甲",icon:"🛡️"},
{key:"offhand",label:"副手",icon:"🔰"},{key:"accessory",label:"飾品",icon:"💍"}];
var QUALITIES=[{name:"普通",color:"#cbd5e1",prefix:"粗製"},{name:"優秀",color:"#2e7a44",prefix:"精良"},
{name:"稀有",color:"#2e5e8a",prefix:"稀有"},{name:"史詩",color:"#c084fc",prefix:"史詩"},
{name:"傳說",color:"#9a5a24",prefix:"傳說"},{name:"神話",color:"#7a3a8a",prefix:"神話"}]; /* 🐉世界王在傳說之上：最高品質、紫金專屬光效 */
var ITEM_NAMES={
weapon:{prince:["君主之劍","紅色騎士之劍","武士刀","克特之劍","死亡騎士之劍","巴風特之劍"],
knight:["騎士之劍","鋼鐵長劍","紅色騎士之劍","武士刀","死亡騎士之劍","安塔瑞斯之劍"],
mage:["學徒魔杖","瑪那魔杖","水晶魔杖","巴風特魔杖","死亡騎士魔杖","安塔瑞斯魔杖"],
elf:["獵人之弓","沙哈之弓","十字弓","艾爾摩之弓","死亡騎士之弓","安塔瑞斯之弓"],
rogue:["黑暗妖精雙刀","影刃雙刀","毒牙雙刀","夜幕雙刀","死亡騎士雙刀","安塔瑞斯雙刀"]}, /* 黑暗妖精專屬雙刀 */
armor:["皮甲","鎖子甲","鋼鐵鎧甲","紅色騎士鎧甲","死亡騎士鎧甲","安塔瑞斯鎧甲"],
offhand:{prince:["木盾","鋼鐵盾牌","獅紋盾","龍紋盾","君主之盾","巴風特之盾"],
knight:["木盾","鋼鐵盾牌","塔盾","龍紋盾","死亡騎士之盾","安塔瑞斯之盾"],
mage:["咒文書","奧術典籍","火牢魔導書","極道落雷法典","禁咒之書","殷海薩之書"],
elf:["皮箭袋","疾風箭袋","沙哈箭袋","艾爾摩箭袋","死亡騎士箭袋","安塔瑞斯箭袋"],
rogue:["皮手套","力量手套","毒刃鞘","夜行者護腕","暗影之握","虛空之握"]}, /* 黑暗妖精專屬副手 */
accessory:["力量戒指","守護項鍊","疾風耳環","生命寶石","君主徽章","命運寶石"]};
var ITEM_ICONS={weapon:{prince:"⚔️",knight:"🗡️",mage:"🪄",elf:"🏹",rogue:"🗡️"},armor:"🛡️",
offhand:{prince:"🛡️",knight:"🛡️",mage:"📖",elf:"🎯",rogue:"🧤"},accessory:"💍"};
var BONUS_DEFS={crit:{label:"暴擊率",pct:true},dodge:{label:"閃避",pct:true},spd:{label:"移動速度",pct:true},aspd:{label:"攻擊速度",pct:true},mp:{label:"魔力上限",pct:false}}; /* 武器裝備附加能力值（固定，不隨機） */
/* 固定附加表：同部位＋同品質永遠相同種類與數值，不再隨機抽。
   武器=暴擊率/攻擊速度/移動速度、盔甲=閃避/魔力上限/移動速度、
   副手=閃避/暴擊率/魔力上限、飾品=魔力上限/暴擊率/攻擊速度。
   條數：普通~優秀1條、稀有~史詩2條、傳說~神話3條（依上列順序取）。
   數值依品質固定：百分比 2%/3%/5%/6%/7%/9%，魔力上限 +20/+40/+60/+80/+95/+115。 */
var FIXED_BONUS_KEYS={weapon:["crit","aspd","spd"],armor:["dodge","mp","spd"],offhand:["dodge","crit","mp"],accessory:["mp","crit","aspd"]};
var FIXED_BONUS_PCT=[.02,.03,.05,.06,.07,.09];
var FIXED_BONUS_MP=[20,40,60,80,95,115];
function applyFixedItemBonus(item){ /* 武器/裝備附加固定能力值：依部位與品質查固定表，舊存檔的隨機附加也一律換成固定 */
  if(!item)return item;
  var hadBonus=Array.isArray(item.bonus)&&item.bonus.length>0;
  var q=Math.max(0,Math.min(5,Math.floor(item.quality||0))),lines=q>=4?3:q>=2?2:1;
  var keys=FIXED_BONUS_KEYS[item.slot]||["crit","aspd","mp"];
  item.bonus=keys.slice(0,lines).map(function(k){
    return[k,k==="mp"?FIXED_BONUS_MP[q]:FIXED_BONUS_PCT[q]];});
  if(!hadBonus)item.score=(item.score||0)+lines*(4+q*2); /* 附加能力計入分數（只加一次，舊裝備換固定不重覆加分） */
  return item;}
function bonusText(item){if(!item||!Array.isArray(item.bonus)||!item.bonus.length)return"";
  return item.bonus.map(function(b){var d=BONUS_DEFS[b[0]];if(!d)return"";
    return"✨"+d.label+"+"+(d.pct?Math.round(b[1]*100)+"%":b[1]);}).filter(Boolean).join(" ");}
function recalcStats(u){ /* 等級＋裝備統一重算攻擊/防禦/生命/魔力上限（含附加固定能力值）。
   成長曲線以「總進度」為準：玩家50級後、電腦50級後經驗需求明顯提高；
   前期成長快、後期漸緩，100級與高轉數都不會失控爆表。 */
  var c=CLASSES[u.cls],atk=0,def=0,hp=0,score=0,bCrit=0,bDodge=0,bSpd=0,bAspd=0,bMp=0;
  EQUIP_SLOTS.forEach(function(sl){var it=u.equip&&u.equip[sl.key];
    if(it){atk+=it.atk||0;def+=it.def||0;hp+=it.hp||0;score+=it.score||0;
      if(Array.isArray(it.bonus))it.bonus.forEach(function(b){ /* 附加固定能力值累計（有上限不失控） */
        if(b[0]==="crit")bCrit+=b[1]||0;else if(b[0]==="dodge")bDodge+=b[1]||0;
        else if(b[0]==="spd")bSpd+=b[1]||0;else if(b[0]==="aspd")bAspd+=b[1]||0;
        else if(b[0]==="mp")bMp+=b[1]||0;});}});
  u.equipAtk=atk;u.equipDef=def;u.equipHp=hp;u.equipScore=score;
  u.bonusCrit=Math.min(.25,bCrit);u.bonusDodge=Math.min(.20,bDodge);
  u.bonusSpd=Math.min(.30,bSpd);u.bonusAspd=Math.min(.35,bAspd);u.bonusMp=Math.min(400,Math.round(bMp));
  var sq=Math.sqrt(progTotal(u));
  var houses=clanHouseCount(u.faction); /* 盟屋加成：每間盟屋全血盟攻擊+5%／生命+5%／防禦+1% */
  var lwB=(u.isPlayer&&window.LW_BONUS)?window.LW_BONUS:0; /* 天堂W系統：變身卡/娃娃/收藏/強化加成 */
  var vipStat=1+vipRewards(u).statPct/100; /* 🎁 VIP/VVIP專屬獎勵：攻擊與生命加成（電腦無VIP不加） */
  u.maxHp=Math.round(c.hp*(1+sq*.20+houses*.05)*(1+lwB*.5)*vipStat)+hp;
  u.maxMp=c.mp+Math.round(14*sq)+(u.bonusMp||0); /* 附加魔力上限生效 */
  u.atkMul=(1+sq*.16)*(1+houses*.05)*(1+atk)*(1+lwB)*vipStat; /* 總進度＋盟屋＋裝備＋VIP獎勵攻擊疊加 */
  u.def=Math.min(.62,sq*.013+houses*.01+def); /* 總進度＋盟屋＋裝備防禦為減傷比例（上限62%） */
  if(u.hp>u.maxHp)u.hp=u.maxHp;
}
function bestEquipQuality(u){var q=-1;
  EQUIP_SLOTS.forEach(function(sl){var it=u.equip&&u.equip[sl.key];if(it&&it.quality>q)q=it.quality;});
  return q;}
function isBetterItem(u,item){
if(!u||!item)return false;
if(item.clsReq&&item.clsReq!==u.cls)return false; /* 武器/副手依職業，別的職業穿不了 */
var cur=u.equip[item.slot];
if(cur&&cur.perm&&!item.perm)return false; /* 永久現金神武不被掉落武器換掉 */
return!cur||item.score>cur.score+2;
}
var MAX_ENHANCE=100; /* 武器/裝備強化到 +100 */
function enhanceRate(cur){return Math.max(.18,.985-(cur||0)*.0075);} /* 每升1級固定成功間隔變長：+6約94%、+7約93%、+50約61%、+99約24%，最高+100 */
function explodeRate(cur){return (cur||0)>=7?Math.min(.75,.25+((cur||0)-7)*.012):0;} /* 武器裝備+7後強化失敗固定累積會爆掉：+7失敗時25%爆、越高等爆率越高（上限75%）；+7以前+7後失敗固定累積會爆掉 */
function rollExplode(cur,u,slot){return fixedChance(u,"explode:"+(slot||""),explodeRate(cur));} /* 爆掉固定累積觸發 */
function explodeEquip(u,slot){ /* 爆掉：裝備銷毀消失；永久現金神武永遠不會爆掉 */
  var cur=u.equip[slot];if(!cur)return null;
  if(cur.perm){addFloater(u.x,u.y,"🌌 永久神武不會爆掉！","#ffd75e",16,48);
    if(u.isPlayer)feed("🌌 現金購買的神武是永久的：強化失敗也不會爆掉消失");return null;}
  u.equip[slot]=null;recalcStats(u);
  burst(u.x,u.y,"#f97316",44,260,{vz:230,r:5});smoke(u.x,u.y,8);
  fx({type:"ring",x:u.x,y:u.y,r:84,life:.8,color:"#f97316"});
  sfx("gateBreak",u.x,u.y,1.1);
  addFloater(u.x,u.y,"💥 爆掉了！+"+(cur.enhance||0)+" "+cur.name,"#fca5a5",18,52);
  if(u.isPlayer)feed("💥 強化爆掉！你的 +"+(cur.enhance||0)+" "+cur.icon+cur.name+" 在強化失敗時爆掉消失了（+7後強化失敗固定累積會爆掉，+"+(cur.enhance||0)+" 固定爆掉比例 "+Math.round(explodeRate(cur.enhance)*100)+"%）— 打怪掉新裝備會自動穿上");
  else feed("💥 "+FACTIONS[u.faction].name+"「"+u.name+"」的 +"+(cur.enhance||0)+" "+cur.name+" 強化爆掉了！（+7後固定累積會爆掉）");
  updateHUD(true);return cur;}
 /* 每升1級固定成功間隔變長：+0~9必成、+10~19 92%、+20~29 84% … +90~99 28%，+7後失敗固定累積會爆掉、等級不掉 */
function itemBaseName(item){ /* 裝備本名（不含品質前綴）：同部位同本名＝重覆裝備 */
if(!item)return "";
return item.baseName||String(item.name||"").replace(/^(粗製|精良|稀有|史詩|傳說|神話)/,"");
}
function isDuplicateItem(u,item){ /* 與身上裝備相同（同部位、同名稱） */
if(!u||!item)return false;
if(item.clsReq&&item.clsReq!==u.cls)return false;
var cur=u.equip[item.slot];
return!!cur&&itemBaseName(cur)===itemBaseName(item);
}
function canEnhanceItem(u,item){ /* 重覆裝備且未滿 +10：撿起自動強化 +1 */
return isDuplicateItem(u,item)&&(u.equip[item.slot].enhance||0)<MAX_ENHANCE;
}
function canUseItem(u,item){return canEnhanceItem(u,item)||isBetterItem(u,item);}
function bestEnhance(u){var e=0;
EQUIP_SLOTS.forEach(function(sl){var it=u.equip&&u.equip[sl.key];
if(it&&(it.enhance||0)>e)e=it.enhance;});
return e;}
function enhanceItem(u,item){ /* 重覆裝備強化 +1（最高 +100，每升1級固定成功間隔變長；+7後失敗固定累積會爆掉） */
var cur=u.equip[item.slot];
if(!cur||(cur.enhance||0)>=MAX_ENHANCE)return false;
if(!fixedChance(u,"enhance:"+item.slot,enhanceRate(cur.enhance||0))){ /* 重覆裝備強化固定累積觸發 */
  if(rollExplode(cur.enhance||0,u,item.slot)){explodeEquip(u,item.slot);u.lootTarget=null;return true;}
  addFloater(u.x,u.y,"🔨 強化失敗 +"+(cur.enhance||0),"#fca5a5",14,42);
  if(u.isPlayer)feed("🔨 重覆裝備強化失敗："+cur.name+" 維持 +"+(cur.enhance||0)+"（固定成功比例 "+Math.round(enhanceRate(cur.enhance||0)*100)+"%"+((cur.enhance||0)>=7?"，+7後失敗固定累積會爆掉，這次沒爆":"，+7以前+7後失敗固定累積會爆掉")+"）");
  u.lootTarget=null;return true;}
cur.enhance=(cur.enhance||0)+1;
var oldMax=u.maxHp;
var atkUp=item.slot==="weapon"?.012:item.slot==="accessory"?.008:item.slot==="offhand"?.006:.004;
var defUp=item.slot==="armor"?.008:item.slot==="offhand"?.006:item.slot==="accessory"?.005:.003;
var hpUp=item.slot==="armor"?18:item.slot==="accessory"?12:item.slot==="offhand"?10:6;
cur.atk=(cur.atk||0)+atkUp;
cur.def=(cur.def||0)+defUp;
cur.hp=Math.round((cur.hp||0)+hpUp);
cur.score=(cur.score||0)+3;
recalcStats(u);
if(u.maxHp>oldMax)u.hp=Math.min(u.maxHp,u.hp+(u.maxHp-oldMax));
u.lootTarget=null;
var q=QUALITIES[cur.quality];
addFloater(u.x,u.y,"🔨 強化 +"+cur.enhance+" "+cur.name,"#ffd75e",17,42);
burst(u.x,u.y,"#ffd75e",34,220,{vz:210});
burst(u.x,u.y,"#b87714",20,170,{vz:170});
fx({type:"ring",x:u.x,y:u.y,r:62,life:.9,color:"#ffd75e"});
fx({type:"pillar",x:u.x,y:u.y,life:1.2,color:"#b87714"});
if(u.isPlayer){
feed("🔨 重覆裝備強化！你撿到相同的「"+item.name+"」，"+cur.icon+cur.name+
" 升到 +"+cur.enhance+" / +"+MAX_ENHANCE+"（"+itemStatText(cur)+"）— 繼續撿重覆裝備可一直升到 +100");


}else if(cur.enhance>=5||cur.quality>=3)
feed("🔨 "+FACTIONS[u.faction].name+"「"+u.name+"」重覆裝備強化："+cur.icon+cur.name+" 升到 +"+cur.enhance+" / +100");
updateHUD(true);
return true;
}
function itemStatText(item){
  var parts=[];
  if(item.atk)parts.push("攻擊+"+Math.round(item.atk*100)+"%");
  if(item.def)parts.push("防禦+"+Math.round(item.def*100)+"%");
  if(item.hp)parts.push("生命+"+item.hp);
  var bt=bonusText(item);if(bt)parts.push(bt); /* 附加固定能力值顯示 */
  return parts.join(" ");
}
function equipDetailText(u){
  if(!u)return "—";
   return EQUIP_SLOTS.map(function(sl){var it=u.equip&&u.equip[sl.key];
return sl.label+"："+(it?it.icon+QUALITIES[it.quality].name+"·"+it.name+
((it.enhance||0)>0?" +"+it.enhance:"")+"（"+itemStatText(it)+"）":"空");}).join(" · ");
}
function equipSig(u){
  if(!u||!u.equip)return "";
   return EQUIP_SLOTS.map(function(sl){var it=u.equip[sl.key];
return it?it.quality+":"+it.score+":"+it.name+":+"+(it.enhance||0)+(Array.isArray(it.bonus)?":"+it.bonus.map(function(b){return b[0]+b[1];}).join(","):""):"-";}).join("|");
}
function equipItem(u,item){ /* 自動穿上更好的裝備，換下的舊裝備自動回收成經驗 */
  applyStartEnhance(item); /* 武器+7／防具+6起步 */
  var old=u.equip[item.slot],oldMax=u.maxHp;
  u.equip[item.slot]=item;
  recalcStats(u);
  if(u.maxHp>oldMax)u.hp=Math.min(u.maxHp,u.hp+(u.maxHp-oldMax));
  u.lootTarget=null;
  var q=QUALITIES[item.quality];
addFloater(u.x,u.y,(item.quality>=5?"🌌 神話裝備！":"🎁 自動穿上 ")+q.name+"·"+item.name,q.color,item.quality>=5?19:15,26);
burst(u.x,u.y,q.color,item.quality>=5?52:22,item.quality>=5?260:170,{vz:170});
fx({type:"ring",x:u.x,y:u.y,r:item.quality>=5?86:46,life:.75,color:q.color});
if(item.quality>=5){mythBurst(u.x,u.y);
announce("🌌 神話裝備誕生！",FACTIONS[u.faction].name+"「"+u.name+"」穿上【神話】"+item.name+"（"+itemStatText(item)+"）— 最高品質紫金光效、能力最強！",true);
addBlock("神話裝備",FACTIONS[u.faction].name+"「"+u.name+"」獲得神話裝備【"+item.name+"】（剩餘 "+fmtTime(timeLeft)+"）",false);}
  var recycleXp=0;
  if(old){recycleXp=8+old.quality*8+Math.floor(old.score/14);recycleXp=gainXp(u,recycleXp,true);}
  if(u.isPlayer){
    feed("🎁 你自動撿起並穿上【"+q.name+"】"+item.icon+item.name+"（"+itemStatText(item)+"）"+
    (old?" — 換下的舊裝備「"+old.name+"」已自動回收 +"+recycleXp+" 經驗":"")+
    "，目前裝備攻擊+"+Math.round(u.equipAtk*100)+"%／防禦+"+Math.round(u.equipDef*100)+"%／生命+"+u.equipHp);
    
  }else if(item.quality>=3)
  feed("🎁 "+FACTIONS[u.faction].name+"「"+u.name+"」自動穿上【"+q.name+"】"+item.icon+item.name+"（"+itemStatText(item)+"）");
  updateHUD(true);
}
function rollDrop(src,m,minQuality,force){ /* 打死怪物固定累積掉落武器裝備，高等怪掉率與品質更好；minQuality=BOSS 保證稀有以上；force=打電腦必掉一件 */
  if(netRole==="client")return; /* 連線時由房主決定掉落並同步 */
  var chance=(force||minQuality!=null)?1:.36+Math.min(m.lv,30)*.012+(src&&src.bLuck>0?.15:0); /* 怪物1～100級：掉寶率以Lv.30封頂，高等怪仍更好但不爆裝 */ /* 🍀幸運星：掉寶率+15% */
  if(!fixedChance(src,"drop",chance))return; /* 掉落固定累積觸發 */
  var sr=fixedSeq("dropSlot"+(src.id!=null?src.id:src.name)),slot=sr<.34?"weapon":sr<.62?"armor":sr<.8?"offhand":"accessory"; /* 掉落部位固定序列 */
  var qr=fixedSeq("dropQuality"+(src.id!=null?src.id:src.name))-(src&&src.bLuck>0?.03:0),quality=0; /* 掉落品質固定序列，比例照原機率 */ /* 🍀幸運星：品質判定更有利 */
var pMyth=.0006+Math.min(m.lv,30)*.00035; /* 🐉世界王固定間隔較長才掉（高等怪略高） */
var pLegend=pMyth+.004+Math.min(m.lv,30)*.002,pEpic=pLegend+.025+Math.min(m.lv,30)*.005,pRare=pEpic+.12+Math.min(m.lv,30)*.008,pGood=pRare+.32;
if(qr<pMyth)quality=5;else if(qr<pLegend)quality=4;else if(qr<pEpic)quality=3;else if(qr<pRare)quality=2;else if(qr<pGood)quality=1;
if(minQuality!=null){quality=Math.max(quality,minQuality);
if(fixedChance(src,"dropUp",quality>=4?.16:.3))quality=Math.min(5,quality+1);} /* 世界王保證史詩/傳說以上，神話仍低機率 */
var score=Math.round(m.lv*10+quality*12+(quality>=5?55:0)+6); /* 掉落裝備分數固定 */
var tier=quality>=5?5:clamp(Math.floor((m.lv-2)/2)+Math.floor(quality/2),0,4);
  var base=(slot==="weapon"||slot==="offhand")?ITEM_NAMES[slot][src.cls][tier]:ITEM_NAMES[slot][tier];
   var item={slot:slot,quality:quality,score:score,enhance:startEnhanceFor(slot),baseName:base,
name:QUALITIES[quality].prefix+base,
    icon:(slot==="weapon"||slot==="offhand")?ITEM_ICONS[slot][src.cls]:ITEM_ICONS[slot],
    clsReq:(slot==="weapon"||slot==="offhand")?src.cls:null,atk:0,def:0,hp:0};
  if(slot==="weapon")item.atk=score*.0012;
  else if(slot==="armor"){item.def=score*.0009;item.hp=Math.round(score*1.2);}
  else if(slot==="offhand"){item.def=score*.0006;item.hp=Math.round(score*.6);item.atk=score*.0004;}
  else{item.atk=score*.0006;item.def=score*.0004;item.hp=Math.round(score*.8);}
if(quality>=5){item.atk*=1.45;item.def*=1.45;item.hp=Math.round(item.hp*1.45);} /* 🐉世界王能力最強 */
applyStartEnhance(applyFixedItemBonus(item)); /* 掉落武器裝備附加固定能力值＋武器+7／防具+6起步 */
var drop={id:dropUid++,x:m.x+rand(-26,26),y:m.y+rand(-18,18),item:item,
    ownerFaction:src.faction,t:0,life:45,claimedBy:null,claimT:0};
   /* 自動撿取指派：擊殺者優先，其次同血盟中能穿上更好的、或能用重覆裝備強化+1的最近隊友 */
var claimer=null;
if(canUseItem(src,item))claimer=src;
else{
var bd=900;
units.forEach(function(o){
if(o.alive&&o.faction===src.faction&&canUseItem(o,item)){
var d=dist(o,drop);if(d<bd){bd=d;claimer=o;}}
});
}
var dropValue=item.score+(claimer&&canEnhanceItem(claimer,item)?70:0); /* 重覆強化價值高，優先去撿 */
if(claimer&&(!claimer.lootTarget||dropValue>claimer.lootTarget.item.score)){drop.claimedBy=claimer.id;claimer.lootTarget=drop;} /* 已在撿更好的裝備就不搶目標，這件留給其他隊友 */
  if(drops.length>=70){var oldDrop=drops.shift();
    units.forEach(function(o){if(o.lootTarget===oldDrop)o.lootTarget=null;});}
  drops.push(drop);
  var q=QUALITIES[quality];
addFloater(drop.x,drop.y,(quality>=5?"🌌 神話掉落【":"🎁 掉落【")+q.name+"】"+item.name,q.color,quality>=5?18:14,18);
burst(drop.x,drop.y,q.color,quality>=5?46:18,quality>=5?240:150,{vz:150});
fx({type:"ring",x:drop.x,y:drop.y,r:quality>=5?78:38,life:.7,color:q.color});
if(quality>=5){mythBurst(drop.x,drop.y);
announce("🌌 神話裝備掉落！",m.name+" 掉落【神話】"+item.name+"（"+itemStatText(item)+"）— 紫金光柱沖天，"+FACTIONS[src.faction].name+"快自動撿起穿上！",true);}
  if(src.isPlayer||quality>=3||(joined&&player&&src.faction===player.faction&&quality>=2))
  feed("🎁 "+m.name+" 掉落【"+q.name+"】"+item.icon+item.name+"（"+itemStatText(item)+"）— 在地上發光，"+
   (claimer?(canEnhanceItem(claimer,item)
?(claimer.isPlayer?"與你身上裝備相同，正自動跑去撿起強化 +1":"與「"+claimer.name+"」身上裝備相同，正自動跑去撿起強化 +1")
:(claimer.isPlayer?"你正自動跑去撿起穿上":"「"+claimer.name+"」正自動跑去撿起穿上"))
:"同血盟走過去會自動撿起強化／穿上／回收"));
}
function recycleDrop(u,drop){ /* 撿到不比身上好的裝備：自動回收成經驗，不佔背包 */
  var xp=10+drop.item.quality*10+Math.floor(drop.item.score/12);
  xp=gainXp(u,xp,true); /* 真人經驗 2 倍，顯示實際獲得 */
  addFloater(u.x,u.y,"♻️ 回收「"+drop.item.name+"」+"+xp+" 經驗","#a3e635",13,22);
  burst(u.x,u.y,"#a3e635",12,110,{vz:120});
   if(u.isPlayer)feed(isDuplicateItem(u,drop.item)
?"♻️ 你撿起相同的「"+drop.item.name+"」，但身上已強化到 +100 滿級，已自動回收 +"+xp+" 經驗"
:"♻️ 你撿起「"+drop.item.name+"」但不比身上裝備好，已自動回收 +"+xp+" 經驗");
  if(u.lootTarget===drop)u.lootTarget=null;
}
function dropUnitLoot(src,tgt){ /* 🎁 打電腦會掉金幣和裝備；玩家之間死亡低機率掉裝備（8%）和金幣（15%掉5%）；VVIP陣亡不掉、VIP掉金幣減免 */
  if(!src||!tgt||!src.cls||src.faction===tgt.faction||netRole==="client")return; /* 連線時由房主決定並同步 */
  var victimHuman=isHumanUnit(tgt);
  if(victimHuman&&unitVvip(tgt)){ /* 👑 VVIP專屬獎勵：陣亡不掉金幣也不掉裝備 */
    if(tgt.isPlayer)feed("👑 VVIP專屬獎勵：你陣亡不掉金幣也不掉裝備，身上東西全保留！");
    return;}
  if(fixedChance(src,"pvpGold",victimHuman?.15:1)&&(tgt.gold||0)>0){ /* 死亡掉金幣固定累積 */ /* 金幣從死者身上掉出，地上金幣自動飛向擊殺者 */
    var amt=victimHuman?Math.min(500,Math.max(1,Math.round(tgt.gold*.05*(1-vipRewards(tgt).deathGoldCutPct/100)))) /* 🎁 VIP專屬獎勵：陣亡掉金幣-5%/級 */
      :Math.min(tgt.gold,Math.round(30+tgt.level*3+tgt.gold*.08));
    if(amt>0){tgt.gold-=amt;
      dropCoins(src,tgt.x,tgt.y,amt,(victimHuman?"玩家":"電腦")+"「"+tgt.name+"」掉落金幣");
      sfx("loot",tgt.x,tgt.y,src.isPlayer||tgt.isPlayer?1.25:1);
      if(tgt.isPlayer)feed("💀 你陣亡掉落 "+amt+" 金幣（玩家死亡固定累積掉金幣），剩 "+tgt.gold+" 金幣");
      else if(src.isPlayer)feed("🪙 打倒"+(victimHuman?"玩家":"電腦")+"「"+tgt.name+"」掉落 "+amt+" 金幣，自動飛向你撿起！");
      if(tgt.isPlayer||src.isPlayer)saveProgress(true);}
  }
  if(!fixedChance(src,"pvpEquip",victimHuman?.08:.42))return; /* 死亡掉裝備固定累積 */ /* 裝備掉率：電腦42%、真人玩家8% */
  var slots=EQUIP_SLOTS.map(function(sl){return sl.key;}).filter(function(k){return tgt.equip&&tgt.equip[k]&&!tgt.equip[k].perm;}); /* 永久現金神武死亡不掉落 */
  if(!slots.length){
    if(!victimHuman)rollDrop(src,{lv:Math.max(1,tgt.level),name:tgt.name,x:tgt.x,y:tgt.y},null,true); /* 電腦還沒裝備：掉一件依擊殺者職業裝備 */
    return;
  }
  var usable=slots.filter(function(k){return canUseItem(src,tgt.equip[k]);});
  var pool=(usable.length&&fixedChance(src,"pvpPool",.75))?usable:slots;
  var slot=fixedCyclePick(pool,"pvpSlot"+(src.id!=null?src.id:src.name)),item=tgt.equip[slot];
  tgt.equip[slot]=null;recalcStats(tgt); /* 掉出的裝備從死者身上消失 */
  var drop={id:dropUid++,x:tgt.x+rand(-26,26),y:tgt.y+rand(-18,18),item:item,
    ownerFaction:src.faction,t:0,life:60,claimedBy:canUseItem(src,item)?src.id:null,claimT:0};
  if(drop.claimedBy!==null)src.lootTarget=drop;
  if(drops.length>=70){var oldDrop=drops.shift();
    units.forEach(function(o){if(o.lootTarget===oldDrop)o.lootTarget=null;});}
  drops.push(drop);
  var q=QUALITIES[item.quality];
  addFloater(drop.x,drop.y,"🎁 掉落【"+q.name+"】"+item.name,q.color,15,20);
  burst(drop.x,drop.y,q.color,item.quality>=5?46:20,item.quality>=5?240:160,{vz:160});
  fx({type:"ring",x:drop.x,y:drop.y,r:item.quality>=5?78:42,life:.75,color:q.color});
  sfx("loot",tgt.x,tgt.y,src.isPlayer||tgt.isPlayer?1.35:1);
  feed("🎁 "+(victimHuman?"玩家":"電腦")+"「"+tgt.name+"」陣亡掉落【"+q.name+"】"+item.icon+item.name+
    " +"+(item.enhance||0)+"（"+itemStatText(item)+"）— "+
    (tgt.isPlayer?"你的裝備掉在地上，擊殺方血盟走過去會自動撿起":
     src.isPlayer?"在地上發光，走過去自動撿起穿上／重覆強化":
     FACTIONS[src.faction].name+"走過去自動撿起穿上／強化"));
  if(tgt.isPlayer||src.isPlayer)saveProgress(true);
  updateHUD(true);
}
function findLootFor(u){ /* 附近同血盟掉落、比身上更好或可重覆強化+1的裝備，自動跑去撿 */
  if(!isHuntPhase()||!u.alive||u.retreat)return null;
  var best=null,bd=u.isPlayer?760:620;
  drops.forEach(function(d){
    if(d.ownerFaction!==u.faction)return;
    if(d.claimedBy!==null&&d.claimedBy!==undefined&&d.claimedBy!==u.id)return;
     if(!canUseItem(u,d.item))return;
    var dd=dist(u,d);if(dd<bd){bd=dd;best=d;}
  });
  return best;
}
function updateDrops(dt){
  if(netRole==="client"){ /* 掉落由房主同步，本地只讓發光動畫計時 */
    drops.forEach(function(d){d.t+=dt;});
    return;
  }
  for(var i=drops.length-1;i>=0;i--){
    var d=drops[i];d.t+=dt;
    if(d.claimedBy!==null&&d.claimedBy!==undefined){
      d.claimT+=dt;
      var claimer=units[d.claimedBy];
      if(!claimer||!claimer.alive||claimer.retreat||!isHuntPhase()||d.claimT>14){
        if(claimer&&claimer.lootTarget===d)claimer.lootTarget=null;
        d.claimedBy=null;d.claimT=0;
      }
    }
    if(d.t>=d.life){ /* 太久沒撿就消失 */
      units.forEach(function(o){if(o.lootTarget===d)o.lootTarget=null;});
      drops.splice(i,1);continue;
    }
     /* 自動撿起：走近就撿；重覆裝備自動強化+1（最高+10），更好的自動穿上，不更好的同血盟自動回收，敵人走過可搶 */
    var cands=units.filter(function(o){return o.alive&&dist(o,d)<50;})
    .sort(function(a,b){return dist(a,d)-dist(b,d);});
    for(var ci=0;ci<cands.length;ci++){
      var u=cands[ci];
       if(canEnhanceItem(u,d.item)){enhanceItem(u,d.item);drops.splice(i,1);break;}
if(isBetterItem(u,d.item)){equipItem(u,d.item);drops.splice(i,1);break;}
      if(u.faction===d.ownerFaction){
        /* 已指派隊友來撿、或附近有隊友穿得上更好的，就不回收掉別人的裝備 */
         var reserved=(d.claimedBy!==null&&d.claimedBy!==undefined&&d.claimedBy!==u.id)||
units.some(function(o){return o.alive&&o.id!==u.id&&o.faction===d.ownerFaction&&
canUseItem(o,d.item)&&dist(o,d)<900;});
        if(!reserved){recycleDrop(u,d);drops.splice(i,1);break;}
      }
    }
  }
}
function shareXp(src,amount,raw,kind){ /* 血盟經驗共享：30% 共享池由其他隊友平分（無論距離、含重生中，一起升級） */
  var per=Math.max(1,Math.round(amount*.30/Math.max(1,teamSize(src.faction)-1)));
  units.forEach(function(o){
    if(o.faction===src.faction&&o.id!==src.id)gainXp(o,per,raw,{shared:true,kind:kind});
  });
  return per;
}
function flushSharedXp(){
  if(sharedXpPending<=0||!player||!joined)return;
  var n=sharedXpPending,mobs=sharedXpMobs,killsN=sharedXpKills;
  sharedXpPending=0;sharedXpMobs=0;sharedXpKills=0;sharedXpLastFlush=performance.now();
  addFloater(player.x,player.y,"🤝 共享經驗 +"+n,"#2e5e8a",16,38);
  burst(player.x,player.y,"#2e5e8a",10,90,{vz:130});
  feed("🤝 血盟共享經驗 +"+n+"（隊友在遠處"+(mobs&&killsN?"打怪／殺人":killsN?"殺人":"打怪")+"，你在遠處也分得到 — 全血盟一起升級，累計共享 "+(player.sharedXpTotal||0)+"）");
}
function encodeItem(item){
return item?[item.slot,item.quality,item.score,Math.round((item.atk||0)*1000),
Math.round((item.def||0)*1000),item.hp||0,item.name,item.icon,item.clsReq||"",
item.enhance||0,itemBaseName(item),item.perm?1:0,item.god?1:0,
Array.isArray(item.bonus)?item.bonus.map(function(b){return[b[0],b[0]==="mp"?Math.round(b[1]||0):Math.round((b[1]||0)*1000)];}):null]:null; /* 含強化/本名/永久神武旗標/附加固定能力值 */
}
function decodeItem(a){
  if(!a||!EQUIP_SLOTS.some(function(sl){return sl.key===a[0];}))return null;
   var _it={slot:a[0],quality:clamp(Math.floor(Number(a[1])||0),0,5),
score:clamp(Math.floor(Number(a[2])||0),0,1600), /* 神武/神裝/神副手/神飾品連買分數保留 */
atk:clamp((Number(a[3])||0)/1000,0,1.4),def:clamp((Number(a[4])||0)/1000,0,.8),
hp:clamp(Math.floor(Number(a[5])||0),0,2200),
name:String(a[6]||"裝備").replace(/[<>&"']/g,"").slice(0,14),
icon:String(a[7]||"🎁").slice(0,4),
clsReq:CLASSES[a[8]]?a[8]:null,
enhance:clamp(Math.floor(Number(a[9])||0),0,MAX_ENHANCE),
baseName:String(a[10]||"").replace(/[<>&"']/g,"").slice(0,14)||undefined,
perm:!!a[11],cash:!!a[11],god:!!a[12],
bonus:Array.isArray(a[13])?a[13].filter(function(b){return Array.isArray(b)&&BONUS_DEFS[b[0]];}).slice(0,3)
  .map(function(b){return[b[0],b[0]==="mp"?clamp(Math.floor(Number(b[1])||0),0,200):clamp((Number(b[1])||0)/1000,0,.15)];}):null};
  applyFixedItemBonus(_it); /* 舊存檔/同步來的隨機附加一律換成固定附加 */
  return _it;
}
function encodeEquip(u){return EQUIP_SLOTS.map(function(sl){return encodeItem(u.equip[sl.key]);});}
function decodeEquip(arr){
  var eq={weapon:null,armor:null,offhand:null,accessory:null};
  if(Array.isArray(arr))arr.forEach(function(a){var it=decodeItem(a);if(it)eq[it.slot]=applyStartEnhance(it);}); /* 舊裝備武器至少+7、防具至少+6 */
  return eq;
}

function xpNeed(u){return isHumanUnit(u)?xpNext(u.level):xpNextBot(u.level);} /* 玩家100級曲線（50級後難練）／電腦100級曲線（50級後難練） */
function botMilestone(u,fromLv){ /* 電腦里程碑：50/75/90/100級提示，本輪第一個電腦100級全場公告（不洗版） */
  var marks=[50,75,90,100];
  for(var i=0;i<marks.length;i++){var m=marks[i];
    if(fromLv<m&&u.level>=m){
      if(m===100){
        mythBurst(u.x,u.y);
        if(!matchFirst100){matchFirst100=true;
          announce("⬆️🌌 本輪第一個電腦100級！",FACTIONS[u.faction].name+"「"+u.name+"」（"+CLASSES[u.cls].name+"）衝到100級 — 電腦最高100級、50級開始難練，下一輪歸1級重新衝刺！",true);
          addBlock("電腦100級紀錄",FACTIONS[u.faction].name+"「"+u.name+"」本輪第一個電腦升到100級（唯一一局，剩餘 "+fmtTime(timeLeft)+"）",false);
        }else feed("⬆️🌌 "+FACTIONS[u.faction].name+"「"+u.name+"」也升到電腦滿級100級！下一輪歸1級重新衝刺");
      }else if(u.cls==="prince")
        feed("⬆️ "+FACTIONS[u.faction].name+" 君主「"+u.name+"」升到 Lv."+u.level+"（電腦最高100級、50級開始難練·全場平均Lv"+Math.round(FIELD_T+1)+"）");
    }}
}
function gainXp(u,amount,raw,opts){ /* raw=true 不吃打怪階段經驗加速（殺人/回收經驗用）；opts.shared=血盟共享經驗；
   真人經驗2倍、最高100級且50級開始難練；電腦經驗1.38倍＋落後追趕、最高100級且50級開始難練；全員每輪歸1級、不轉生不循環。
   批次升級：一次經驗跳多級只重算一次能力、只放一次特效（100級衝刺不卡頓）。 */
  opts=opts||{};
  if(!u||!u.cls)return 0;
  if(!u.alive&&!opts.shared)return 0; /* 共享經驗重生中也分得到，血盟一起升級不落隊 */
  var human=isHumanUnit(u);
  if(human)amount=Math.round(amount*2*(1+vipRewards(u).xpPct/100)); /* 真人經驗2倍＋🎁 VIP/VVIP專屬獎勵經驗加成（擊殺、共享、回收、經驗藥水都算） */
  else{ /* 電腦：1.38倍衝刺100級，落後全場平均越多追趕加成越高（最高+60%），全場一起衝高不掉隊 */
    var behind=FIELD_T-(u.level-1);
    var catchUp=behind>12?Math.min(.6,(behind-12)/70):0;
    amount=Math.round(amount*1.38*(1+catchUp));
  }
  if(isHuntPhase()&&!raw)amount=Math.round(amount*1.7); /* 三分鐘練功加速；已計入全血盟共享，避免等級爆表 */
  if(u.bXp>0)amount=Math.round(amount*1.3); /* 📚智慧祝福：經驗+30% */
  amount=Math.max(1,Math.round(amount));
  u.xp+=amount;
  if(opts.shared&&netRole!=="client"){ /* 連線客戶端以房主同步的累計值顯示共享提示 */
    u.sharedXpTotal=(u.sharedXpTotal||0)+amount;
    if(u.isPlayer&&joined){sharedXpPending+=amount;
      if(opts.kind==="kill")sharedXpKills++;else sharedXpMobs++;}
  }
  var startLevel=u.level,gained=0,guard=0;
  u.rebirth=0;u.loop=0; /* 不再有1轉和循環：任何舊狀態進來先歸零 */
  var cap=levelCap(u);
  while(u.xp>=xpNeed(u)&&guard++<300){
    if(u.level>=cap){u.xp=xpNeed(u)-1;break;} /* 玩家100級／電腦100級封頂：不再轉生、不再循環，經驗停在滿格前 */
    u.xp-=xpNeed(u);gained++;u.level++;
  }
  if(gained>0){
    if(u.isPlayer)sfx(u.level>=MAX_LEVEL?"crown":"levelup",u.x,u.y,u.level>=MAX_LEVEL?2:1.2); /* 升級音效，滿100級用凱旋音 */
    var oldMax=u.maxHp;
    recalcStats(u); /* 批次升級只重算一次 */
    if(u.level>=MAX_LEVEL&&startLevel<MAX_LEVEL){u.hp=u.maxHp;u.mp=u.maxMp;} /* 滿100級瞬間滿血滿魔 */
    else{u.hp=Math.min(u.maxHp,u.hp+(u.maxHp-oldMax)+u.maxHp*.22);u.mp=u.maxMp;}
    if(u.alive){shareAllyBuff(u,"buffAtk",6);shareAllyBuff(u,"buffDef",6);
      shareAllyBuff(u,"buffRegen",8);} /* 升級觸發BUFF全隊共享 */
      addFloater(u.x,u.y,"⬆ "+progLabel(u)+(gained>1?"（+"+gained+"級）":"")+" 升級！","#ffd75e",17);
      fx({type:"ring",x:u.x,y:u.y,r:52,life:.8,color:"#ffd75e"});
      burst(u.x,u.y,"#ffd75e",Math.min(34,14+gained*2),150,{vz:170});
      if(u.isPlayer){
        feed("⬆ 你升到 "+progLabel(u)+"！血量、攻擊、防禦提升（攻擊 ×"+u.atkMul.toFixed(2)+"，含裝備+"+Math.round(u.equipAtk*100)+"%）— 最高100級封頂、不再轉生也不再循環；全場平均Lv"+Math.round(FIELD_T+1)+(u.level>=MAX_LEVEL?"，你已滿級100級！":""));if(u.level>=MAX_LEVEL&&startLevel<MAX_LEVEL){announce("⬆️👑 滿級100級！","你已升到最高100級 — 不再轉生、不再循環，靠裝備強化+100與血盟戰術決勝負！",true);mythBurst(u.x,u.y);}}
      else botMilestone(u,startLevel);
    saveProgress(!!(u.isPlayer&&joined&&!(typeof LAGGOV!=="undefined"&&LAGGOV.level>=2))); /* 升級存檔（玩家立即、正卡節流合併、電腦節流） */
  }
  return amount;
}
function spawnMonsters(){
  monsters=[];
  HUNT_ZONES.forEach(function(z,zi){
    z.types.forEach(function(type,ti){
      var t=MONSTER_TYPES[type],ang=rand(0,Math.PI*2),rr=rand(.12,.8)*z.r;
      var mlv=(MON_LEVELS[zi]||[1,10])[ti]||t.lv,mst=monStats(mlv); /* 怪物1～100級：依獵場固定分級 */
      var hx=z.x+Math.cos(ang)*rr,hy=z.y+Math.sin(ang)*rr*.8;
      /* 野怪散佈在自己的獵場巡邏徘徊，不往村莊走、不進任何安全區，玩家要出村打怪 */
      monsters.push({isMonster:true,type:type,name:t.name,lv:mlv,faction:-2,zone:zi,
        x:hx,y:hy,homeX:hx,homeY:hy,zx:z.x,zy:z.y,zr:z.r,
        patrolX:hx,patrolY:hy,patrolT:rand(0,3),
        baseHp:mst.hp,baseDmg:mst.dmg,baseXp:mst.xp, /* 基準值：依怪物等級（1～100）固定，隨全場平均等級不變（applyFieldScale） */
        hp:Math.round(mst.hp*fieldHpScale()*WORLD_POWER),maxHp:Math.round(mst.hp*fieldHpScale()*WORLD_POWER),
        dmg:Math.round(mst.dmg*fieldDmgScale()*(1+(WORLD_POWER-1)*.85)),xp:Math.round(mst.xp*fieldXpScale()*xpScale()),
        speed:t.speed,range:t.range,cd:t.cd,alive:true,respawnT:0,atkTimer:rand(0,.6),
        dir:hx<CX?1:-1,walk:rand(0,6),moving:false,flash:0,aggro:null,swing:0,scanT:rand(0,.18),poisonT:0,poisonDps:0,poisonSrc:null});
    });
  });
  /* 怪物 BOSS 佔位：定時在野外出現（先隱藏，時間到才登場）；連線同步靠同一位置對齊 */
  var bt=BOSS_TYPES[bossSpawnCount%BOSS_TYPES.length],bsp=BOSS_SPOTS[0];
  bossIdx=bossSpawnCount%BOSS_TYPES.length;
  bossRef={isMonster:true,isBoss:true,type:bt.type,name:bt.name,lv:bt.lv,faction:-2,zone:-1,
    x:bsp.x,y:bsp.y,homeX:bsp.x,homeY:bsp.y,zx:bsp.x,zy:bsp.y,zr:430,spotLabel:bsp.label,
    patrolX:bsp.x,patrolY:bsp.y,patrolT:0,
    baseHp:bt.hp,baseDmg:bt.dmg,baseXp:bt.xp,
    hp:Math.round(bt.hp*fieldHpScale()*WORLD_POWER),maxHp:Math.round(bt.hp*fieldHpScale()*WORLD_POWER),
    dmg:Math.round(bt.dmg*fieldDmgScale()*(1+(WORLD_POWER-1)*.85)),xp:Math.round(bt.xp*fieldXpScale()*xpScale()),scale:bt.scale,
    speed:bt.speed,range:bt.range,cd:bt.cd,alive:false,respawnT:0,atkTimer:0,slamCd:5,skillCd:4,skillIdx:0,
    dir:1,walk:0,moving:false,flash:0,aggro:null,swing:0,scanT:0,warn50:false,warn25:false,isMyth:true,poisonT:0,poisonDps:0,poisonSrc:null};
  monsters.push(bossRef);
  bossTimer=30; /* 開場 30 秒後第一隻 BOSS 出現 */
}
function getBoss(){return bossRef;}
function spawnBoss(){ /* 🌌 世界王 定時在野外出現：各血盟自動組隊圍攻 */
  if(!isHuntPhase()||dualActive()||!bossRef||bossRef.alive)return; /* 雙城不出世界王 */
  var bt=BOSS_TYPES[bossSpawnCount%BOSS_TYPES.length];
  var sp=BOSS_SPOTS[bossSpawnCount%BOSS_SPOTS.length];
  bossIdx=bossSpawnCount%BOSS_TYPES.length;bossSpawnCount++;
  var m=bossRef;
  m.type=bt.type;m.name=bt.name;m.lv=bt.lv;
  m.baseHp=bt.hp;m.baseDmg=bt.dmg;m.baseXp=bt.xp;
  m.maxHp=Math.round(bt.hp*fieldHpScale()*WORLD_POWER);m.hp=m.maxHp; /* 世界王隨全場平均等級固定不變 */
  m.dmg=Math.round(bt.dmg*fieldDmgScale()*(1+(WORLD_POWER-1)*.85));m.xp=Math.round(bt.xp*fieldXpScale()*xpScale());
  m.speed=bt.speed;m.range=bt.range;m.cd=bt.cd;m.scale=bt.scale;
  m.x=sp.x;m.y=sp.y;m.homeX=sp.x;m.homeY=sp.y;m.zx=sp.x;m.zy=sp.y;m.spotLabel=sp.label;
  m.patrolX=sp.x;m.patrolY=sp.y;m.alive=true;m.aggro=null;m.slamCd=5;m.skillCd=4;m.skillIdx=0;m.warn50=false;m.warn25=false;m.flash=0;
  m.isMyth=true;m.poisonT=0;m.poisonDps=0;m.poisonSrc=null;
  mythBurst(m.x,m.y); /* 🌌 傳說級登場特效：紫金光柱沖天 */
  fx({type:"ring",x:m.x,y:m.y,r:260,life:1.2,color:"#e879f9"});
  magicCircle(m.x,m.y,205,"#a21caf");
  burst(m.x,m.y,"#e879f9",60,310,{vz:240,r:6});
  smoke(m.x,m.y,14);
  announce("🌌 世界王 出現！","「"+bt.name+"」（Lv."+bt.lv+"）降臨"+sp.label+" — 戰爭進化傳說級：體型巨大、血厚攻高、會輪流放技能（震地重擊／暗影新星／烈焰吐息），各血盟組隊圍攻，打死掉史詩～傳說裝備（低機率神話）＋大量經驗共享！",true);
  feed("🌌 世界王「"+bt.name+"」出現在"+sp.label+"（血量 "+m.maxHp+"）— 各血盟正趕去圍攻，打死掉史詩～傳說裝備（神話固定長間隔）與大量經驗（血盟共享）！");
   /* 世界王咆哮 */
  addBlock("世界王出現","世界王「"+bt.name+"」出現在"+sp.label+"（剩餘 "+fmtTime(timeLeft)+"），各血盟組隊圍攻",false);
  
  
  updateHUD(true);
}
function updateBoss(dt){ /* BOSS 定時出現＋會放技能：震地重擊／暗影新星／烈焰吐息輪流施放（房主/單機決定，連線客戶端靠同步） */
  if(!isHuntPhase()||dualActive()||netRole==="client")return; /* 雙城不出世界王 */
  var m=bossRef;if(!m)return;
  if(!m.alive){
    bossTimer-=dt;
    if(bossTimer<=0)spawnBoss();
    return;
  }
  /* BOSS 會放技能（2026-12-29）：三招固定輪流施放——震地重擊／暗影新星／烈焰吐息，約每4.6秒一招 */
  m.slamCd-=dt;m.skillCd=(m.skillCd==null?4:m.skillCd)-dt;
  if(m.skillCd<=0){
    var near620=units.filter(function(o){return o.alive&&!inSafe(o.x,o.y)&&dist(m,o)<620;});
    if(near620.length>=1){
      var sk=(m.skillIdx||0)%3;m.skillIdx=(m.skillIdx||0)+1;m.skillCd=4.6;m.swing=.45;m.swingDur=.45;
      if(sk===0){ /* 技能一：震地重擊（近身範圍＋暈眩） */
        fx({type:"ring",x:m.x,y:m.y,r:252,life:.8,color:"#e879f9"});
        fx({type:"ring",x:m.x,y:m.y,r:186,life:.65,color:"#ffd75e"});
        burst(m.x,m.y,"#e879f9",44,295,{vz:215});burst(m.x,m.y,"#f97316",30,260,{vz:200});smoke(m.x,m.y,8);
        addFloater(m.x,m.y,"🌌 "+m.name+" 技能·震地重擊！","#f5d0fe",19,56);sfx("aoe",m.x,m.y,1.35);
        units.forEach(function(o){if(o.alive&&!inSafe(o.x,o.y)&&dist(m,o)<252){
          damage(m,o,Math.round(82*fieldDmgScale()),"melee");
          if(fixedChance(o,"bossStun",.42))o.stun=Math.max(o.stun||0,.8);}}); /* 震地暈眩固定累積 */
      }else if(sk===1){ /* 技能二：暗影新星（大範圍黑魔法＋緩速） */
        magicCircle(m.x,m.y,300,"#7a3a8a");
        fx({type:"ring",x:m.x,y:m.y,r:342,life:.85,color:"#a21caf"});
        fx({type:"ring",x:m.x,y:m.y,r:250,life:.7,color:"#c084fc"});
        burst(m.x,m.y,"#c084fc",52,320,{vz:230});smoke(m.x,m.y,10);
        addFloater(m.x,m.y,"🌌 "+m.name+" 技能·暗影新星！","#e9d5ff",19,56);sfx("aoe",m.x,m.y,1.25);
        units.forEach(function(o){if(o.alive&&!inSafe(o.x,o.y)&&dist(m,o)<342){
          damage(m,o,Math.round(58*fieldDmgScale()),"magic");o.slow=Math.max(o.slow||0,2);}});
      }else{ /* 技能三：烈焰吐息（朝最近敵人位置噴火爆炸） */
        var btgt=near620[0];near620.forEach(function(o){if(dist(m,o)<dist(m,btgt))btgt=o;});
        m.dir=btgt.x<m.x?-1:1;
        magicCircle(btgt.x,btgt.y,190,"#b01e24");
        fx({type:"ring",x:btgt.x,y:btgt.y,r:192,life:.75,color:"#f97316"});
        fx({type:"pillar",x:btgt.x,y:btgt.y,life:.85,color:"#f97316"});
        burst(btgt.x,btgt.y,"#f97316",46,300,{vz:240});burst(m.x,m.y,"#fbbf24",22,220,{vz:180});smoke(btgt.x,btgt.y,8);
        addFloater(m.x,m.y,"🌌 "+m.name+" 技能·烈焰吐息！","#fdba74",19,56);sfx("fire",m.x,m.y,1.35);
        units.forEach(function(o){if(o.alive&&!inSafe(o.x,o.y)&&Math.hypot(o.x-btgt.x,o.y-btgt.y)<192)
          damage(m,o,Math.round(96*fieldDmgScale()),"magic");});
      }
    }else m.skillCd=.7;
  }
}
function damageMonster(src,m,amount,kind){
  if(!m.alive)return;
  if(src&&src.cls&&inSafe(src.x,src.y))return;
  var critHitM=null;
  if(kind!=="poison"){
    critHitM=critRoll(src,m,kind);amount*=critHitM.mul;
    if(kind==="melee")applyPoison(src,m);
    if(src&&src.cls)breakStealth(src);
  }
  if(src&&src.cls&&kind!=="poison"){if(src.bDmg>0)amount*=1.2;if(kind==="magic"&&src.bMagic>0)amount*=1.3;} /* 🔥全傷害+20%／🔯魔法傷害+30% */
  /* 固定傷害：不浮動 */
  m.hp-=amount;m.flash=.12;if(src&&src.cls)m.aggro=src;
  if(src&&src.cls&&src.alive&&kind!=="poison"&&src.bLifesteal>0)src.hp=Math.min(src.maxHp,src.hp+amount*.08); /* 🩸吸血8% */
  if(kind!=="poison")sfx(critHitM&&(critHitM.crit||critHitM.backstab)?"crit":kind==="arrow"?"arrowHit":(kind==="magic"||kind==="bolt")?"magicHit":"hit",m.x,m.y,m.isBoss?1.3:.9); /* 打怪命中音效 */
  if(m.hp>0)applyCC(src,m,kind,critHitM); /* 怪物也會被擊倒/浮空/擊退 */
  if(kind!=="poison"){
    addFloater(m.x+rand(-9,9),m.y,
      critHitM&&critHitM.backstab?"🗡️背刺 "+Math.round(amount):critHitM&&critHitM.crit?"💥暴擊 "+Math.round(amount):Math.round(amount),
      critHitM&&critHitM.backstab?"#7a3a8a":critHitM&&critHitM.crit?"#fde68a":kind==="magic"?"#fdba74":"#ffffff",
      critHitM&&critHitM.crit?17:m.isBoss?16:13,m.isBoss?52:0);
    burst(m.x,m.y,critHitM&&critHitM.backstab?"#c084fc":kind==="magic"?"#9a5a24":"#fca5a5",m.isBoss?9:4,m.isBoss?150:95);
  }
  if(m.isBoss&&m.hp>0){ /* BOSS 血量警告 */
    var bpct=m.hp/m.maxHp;
    if(bpct<=.5&&!m.warn50){m.warn50=true;feed("🌌 世界王「"+m.name+"」血量剩一半（"+Math.ceil(m.hp)+" / "+m.maxHp+"）— 加緊圍攻，史詩～傳說（低機率神話）裝備快掉了！");}
    if(bpct<=.25&&!m.warn25){m.warn25=true;feed("🌌 世界王「"+m.name+"」血量剩 25%（"+Math.ceil(m.hp)+"）— 最後一擊搶神話裝備機會與大量經驗！");}
  }
  if(m.hp>0)return;
  m.hp=0;m.alive=false;m.respawnT=m.isBoss?9999:9;m.aggro=null;
  burst(m.x,m.y,m.isBoss?"#ffd75e":"#a3e635",m.isBoss?70:24,m.isBoss?330:190,{vz:m.isBoss?250:120});
  smoke(m.x,m.y,m.isBoss?16:3);
  if(m.isBoss){
    mythBurst(m.x,m.y); /* 🌌 世界王 殞落紫金爆發 */
    fx({type:"ring",x:m.x,y:m.y,r:285,life:1.2,color:"#e879f9"});
    bossTimer=65; /* 下一隻世界王 約 65 秒後在野外出現 */
  }
  if(src&&src.cls){
    mobKills[src.faction]++;src.mobKills++;
    if(m.isBoss){ /* BOSS 擊殺：大量經驗全血盟共享＋稀有裝備＋全血盟祝福 BUFF */
      addFloater(m.x,m.y,"🌌 擊殺世界王 +"+m.xp+" 經驗","#f5d0fe",20,44);
      var bossXp=gainXp(src,m.xp);
      var bossShare=shareXp(src,m.xp,false,"mob");
      dropCoins(src,m.x,m.y,Math.round((680+m.lv*42)*1.075*(1+WORLD_POWER*.12)) /* 世界王金幣固定 */,"擊殺世界王「"+m.name+"」"); /* 世界王 掉大量金幣自動撿起 */
      units.forEach(function(o){if(o.faction===src.faction&&o.id!==src.id)gainGold(o,Math.round(90+m.lv*6));}); /* BOSS 金幣隊友也分一份 */
      rollDrop(src,m,3); /* 保證史詩以上裝備 */
      rollDrop(src,m,4); /* 再掉一件傳說以上裝備（低機率神話） */
      units.forEach(function(o){ /* BOSS 祝福：擊殺血盟全員 BUFF */
        if(o.faction===src.faction&&o.alive){
          BUFF_DEFS.forEach(function(d){applyBuffDef(o,d,20);}); /* 世界王祝福：十種BUFF全開20秒 */
          burst(o.x,o.y,"#ffd75e",10,110,{vz:150});
        }
      });
      announce("🌌 世界王 被擊殺！","「"+m.name+"」被"+FACTIONS[src.faction].name+"「"+src.name+"」擊殺 — 史詩～傳說裝備掉落（神話固定長間隔）、大量經驗全血盟共享、全血盟獲得祝福 BUFF！",true);
      feed("🌌 "+FACTIONS[src.faction].name+"「"+src.name+"」擊殺世界王「"+m.name+"」，獲得 "+bossXp+" 經驗（血盟共享隊友各 +"+Math.round(bossShare*1.7)+"），掉落史詩～傳說裝備（神話固定長間隔）、全血盟祝福 BUFF 20 秒！下一隻世界王 約 65 秒後出現");
      addBlock("世界王擊殺",FACTIONS[src.faction].name+"「"+src.name+"」擊殺世界王「"+m.name+"」（剩餘 "+fmtTime(timeLeft)+"），史詩～傳說（低機率神話）裝備與大量經驗共享",false);
      
      
      updateHUD(true);
      return;
    }
    addFloater(m.x,m.y,"+"+m.xp+" 經驗","#a3e635",14);
    dropCoins(src,m.x,m.y,(9+m.lv*4)*1.125*(1+WORLD_POWER*.14) /* 打怪金幣固定 */,"擊殺 "+m.name); /* 打怪掉金幣自動撿起，跨輪保留 */
    var gainedXp=gainXp(src,m.xp);
    var perShare=shareXp(src,m.xp,false,"mob"); /* 血盟經驗共享：隊友在遠處也分得到 */
    rollDrop(src,m); /* 怪會掉武器裝備：地上發光，自動撿起穿上 */
    if(fixedChance(src,"buffTrig",.12))grantRandomBuff(src,8); /* 打怪觸發BUFF固定累積（約每8隻一隻） */ /* 打怪觸發 BUFF */
    if(src.isPlayer)feed("🐺 擊殺 "+m.name+"（Lv."+m.lv+"），獲得 "+gainedXp+" 經驗（血盟共享：同血盟隊友無論多遠各 +"+(isHuntPhase()?Math.round(perShare*1.7):perShare)+"，一起升級）");
    else if(m.type==="wraith"||m.type==="troll"||m.type==="darkelf"||m.type==="gargoyle")
      feed("🐺 "+FACTIONS[src.faction].name+"「"+src.name+"」擊殺 "+m.name+"（Lv."+m.lv+"）");
  }
}
var MWALLS=null,mobSepParity=false,mobParity=0;
function updateMonsters(dt){ /* 無仇恨野怪每4幀更新一次（時間累積補償，巡邏/重生/中毒不變），有仇恨/BOSS每幀更新不卡頓 */
  mobParity=(mobParity+1)&3;
  if(!isHuntPhase())return;
  monsters.forEach(function(m,mi){
    if(!m.isBoss&&!m.aggro&&((mi&3)!==mobParity)){m._skipDt=(m._skipDt||0)+dt;return;}
    var mdt=dt+(m._skipDt||0);m._skipDt=0;
    m.flash-=mdt;m.atkTimer-=mdt;if(m.swing>0)m.swing-=mdt;
    if(m.alive&&tickCC(m,mdt)){m.moving=false;return;} /* 怪物擊倒/浮空中不能動 */
    if(m.alive)tickPoison(m,mdt); /* 毒刃中毒持續掉血 */
    if(!m.alive){
      if(m.isBoss)return; /* BOSS 死後不原地復活，下一隻定時在野外出現 */
      m.respawnT-=mdt;
      if(m.respawnT<=0){m.alive=true;m.hp=m.maxHp; /* 怪物重生位置固定序列：獵場內固定輪替落點 */
        var _ra=rand(0,Math.PI*2),_rr=rand(.12,.8)*(m.zr||275);
        m.x=m.zx+Math.cos(_ra)*_rr;m.y=m.zy+Math.sin(_ra)*_rr*.8;m.homeX=m.x;m.homeY=m.y;
        m.patrolX=m.x;m.patrolY=m.y;m.aggro=null;m.poisonT=0;m.poisonDps=0;m.poisonSrc=null;
        burst(m.x,m.y,"#a3e635",12,110,{vz:110});}
      return;
    }
    /* 只打最近的敵人：定期重掃，永遠鎖定距離最近的玩家（安全區內不打），離開範圍就放棄、回巡邏 */
    m.scanT-=mdt; /* 找目標降頻掃描，不每幀掃全部單位 */
    if(m.scanT<=0){
      m.scanT=(.38+((mi||0)%5)*.035)*(typeof lagThinkMul==="function"?lagThinkMul():1); /* 🚦防LAG：怪物索敵降頻（CPU軟體加速） */ /* 索敵降頻錯峰：130隻怪不每幀掃30人 */
      var bd2=(m.isBoss?640:380);bd2*=bd2;var near=null; /* BOSS 索敵範圍更大（平方距離） */
      for(var si2=0;si2<units.length;si2++){var o=units[si2];
        if(!o.alive||safeOf(o)||!canSeeUnit(m,o))continue; /* 暗影隱身黑暗妖精不被怪索敵 */
        var sdx=o.x-m.x,sdy=o.y-m.y,sd2=sdx*sdx+sdy*sdy;
        if(sd2<bd2){bd2=sd2;near=o;}}
      m.aggro=near;
    }
    var tgt=(m.aggro&&m.aggro.alive&&!inSafe(m.aggro.x,m.aggro.y)&&canSeeUnit(m,m.aggro)&&dist(m,m.aggro)<(m.isBoss?860:460))?m.aggro:null;
    if(!tgt)m.aggro=null;
    m.moving=false;
    if(tgt){
      var d=dist(m,tgt);
      m.dir=tgt.x<m.x?-1:1;
      if(d>m.range*.85){
        var dx=tgt.x-m.x,dy=tgt.y-m.y;
        var mk2=1-Math.exp(-7*mdt); /* 怪物追擊同樣平滑加速轉向 */
        m.vx=(m.vx||0)+(dx/d*m.speed-(m.vx||0))*mk2;
        m.vy=(m.vy||0)+(dy/d*m.speed-(m.vy||0))*mk2;
        m.x+=m.vx*mdt;m.y+=m.vy*mdt;
        m.walk+=mdt*(4+Math.hypot(m.vx,m.vy)*.05);m.moving=true;
      }else if(m.atkTimer<=0){
        m.atkTimer=m.cd;m.swing=.32;m.swingDur=.32;
        damage(m,tgt,m.dmg,"melee");
      }
    }else{
      /* 沒有目標：在自己的野外區域巡邏徘徊（走走停停），絕不往村莊走 */
      m.patrolT-=mdt;
      var hx=m.patrolX-m.x,hy=m.patrolY-m.y,hd=Math.hypot(hx,hy);
      if(hd<24||m.patrolT<=0){
        if(m.patrolT<=-rand(1.2,3.2)||hd>=24){ /* 停留一會兒再換巡邏點 */
          var pa=rand(0,Math.PI*2),pr=rand(0,m.zr*.82);
          m.patrolX=m.zx+Math.cos(pa)*pr;m.patrolY=m.zy+Math.sin(pa)*pr*.8;
          m.patrolT=rand(4,8);
        }
        m.hp=Math.min(m.maxHp,m.hp+mdt*5);
      }else{
        var ms=m.speed*.46;
        var mk3=1-Math.exp(-6*mdt);
        m.vx=(m.vx||0)+(hx/hd*ms-(m.vx||0))*mk3;
        m.vy=(m.vy||0)+(hy/hd*ms-(m.vy||0))*mk3;
        m.x+=m.vx*mdt;m.y+=m.vy*mdt;
        m.dir=hx<0?-1:1;m.walk+=mdt*(3.5+Math.hypot(m.vx,m.vy)*.05);m.moving=true;
      }
    }
    /* 保險：野怪絕不進任何村莊，靠近任一村莊邊界就推回野外並放棄追擊 */
    for(var vzi=0;vzi<ALL_SAFE.length;vzi++){var vz=ALL_SAFE[vzi];
      if(m.x<vz.x-vz.rx*1.3||m.x>vz.x+vz.rx*1.3||m.y<vz.y-vz.ry*1.3||m.y>vz.y+vz.ry*1.3)continue; /* 外框預檢 */
      var evx=(m.x-vz.x)/(vz.rx*1.18),evy=(m.y-vz.y)/(vz.ry*1.18);
      if(evx*evx+evy*evy<1){
        var ex=(m.x-vz.x)/vz.rx,ey=(m.y-vz.y)/vz.ry;
        var es=Math.sqrt(ex*ex+ey*ey)||.01;
        m.x=vz.x+ex/es*vz.rx*1.22;
        m.y=vz.y+ey/es*vz.ry*1.22;
        m.aggro=null;m.patrolX=m.homeX;m.patrolY=m.homeY;
      }
    }
    /* 不穿城牆與城門（清單只建一次，不每隻怪每幀重建陣列） */
    var _mwk=Math.round(GATE_W.x)+","+Math.round(GATE_E.x)+","+Math.round(INNER_GATE.x);
    if(!MWALLS||MWALLS._k!==_mwk){MWALLS=WALLS.concat([{x:GATE_W.x-15,y:GATE_W.y-56,w:30,h:112},{x:GATE_E.x-15,y:GATE_E.y-56,w:30,h:112},{x:INNER_GATE.x-56,y:INNER_GATE.y-15,w:112,h:30},{x:CASTLE2_GATE_W.x-15,y:CASTLE2_GATE_W.y-56,w:30,h:112},{x:CASTLE2_GATE_E.x-15,y:CASTLE2_GATE_E.y-56,w:30,h:112},{x:CASTLE2_INNER_GATE.x-56,y:CASTLE2_INNER_GATE.y-15,w:112,h:30}]); /* 野怪不進北城亞丁城、也不進南城艾爾摩城三門 */MWALLS._k=_mwk;} /* 城堡每輪搬移後重建，不用舊位置擋怪 */
    var mwalls=MWALLS;
    for(var wi=0;wi<mwalls.length;wi++){var w=mwalls[wi];
      if(m.x<w.x-20||m.x>w.x+w.w+20||m.y<w.y-20||m.y>w.y+w.h+20)continue; /* 外框預檢 */
      var nx=clamp(m.x,w.x,w.x+w.w),ny=clamp(m.y,w.y,w.y+w.h);
      var ddx=m.x-nx,ddy=m.y-ny,dd=Math.hypot(ddx,ddy);
      if(dd<20&&dd>.01){m.x=nx+ddx/dd*20;m.y=ny+ddy/dd*20;}
    }
    m.x=clamp(m.x,30,WORLD.w-30);m.y=clamp(m.y,30,WORLD.h-30);
  });
  /* 野怪彼此推開（隔幀執行，推力補償）：避免疊成一團，又不每幀跑180²配對 */
  mobSepParity=!mobSepParity;if(!mobSepParity)return;
  for(var i=0;i<monsters.length;i++){var a=monsters[i];if(!a.alive)continue;
    for(var j=i+1;j<monsters.length;j++){var b=monsters[j];if(!b.alive)continue;
      var dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
      var rr=(a.isBoss||b.isBoss)?96:42;
      if(d2<rr*rr&&d2>.01){var d=Math.sqrt(d2),push=(rr-d)/d*.55; /* 隔幀推力補償 */
        a.x-=dx*push*.5;a.y-=dy*push*.5;b.x+=dx*push*.5;b.y+=dy*push*.5;}
    }
  }
}

/* ===== 🗡️ 黑暗妖精：暗影隱身／毒刃／背刺／暴擊／閃避 ===== */
function canSeeUnit(viewer,o){return !o||!(o.stealth>0)||!viewer||dist(viewer,o)<95;} /* 暗影隱身黑暗妖精：敵人難以索敵，貼近 95 內才被發現 */
function isBehind(src,tgt){
  if(!src||!tgt)return false;
  if(tgt.cls&&tgt.face!==undefined){
    var a=Math.atan2(src.y-tgt.y,src.x-tgt.x);
    var d=Math.abs(((a-tgt.face+Math.PI*3)%(Math.PI*2))-Math.PI);
    return d>2.15; /* 在目標背後 */
  }
  return (src.x-tgt.x)*(tgt.dir||1)<-12;
}
function critRoll(src,tgt,kind){ /* 暴擊判定：黑暗妖精暗影隱身／背後攻擊＝背刺必暴擊且傷害更高 */
  if(!src||!src.cls||kind==="poison")return{mul:1,crit:false,backstab:false};
  var c=CLASSES[src.cls];
  var back=src.cls==="rogue"&&(src.stealth>0||src._forceBackstab||isBehind(src,tgt));
  src._forceBackstab=false;
  var _cdMul=src.bCritDmg>0?1.5:1; /* 🎯弱點洞悉：暴擊傷害+50% */
  if(back)return{mul:(c.critMul||2.1)*1.35*_cdMul,crit:true,backstab:true};
  if(fixedChance(src,"crit",(c.crit||.08)+(src.bonusCrit||0)+(src.bCrit>0?.15:0)))return{mul:(c.critMul||1.8)*_cdMul,crit:true,backstab:false}; /* 暴擊固定累積觸發 */ /* 附加暴擊率＋💥暴擊祝福+15% */
  return{mul:1,crit:false,backstab:false};
}
function breakStealth(u){ /* 黑暗妖精出手攻擊後現身 */
  if(u&&u.stealth>0){u.stealth=0;burst(u.x,u.y,"#c084fc",16,140,{vz:130});
    fx({type:"ring",x:u.x,y:u.y,r:44,life:.55,color:"#c084fc"});}
}
function applyPoison(src,tgt){ /* ☠️ 毒刃：命中使敵人中毒持續掉血（BOSS/反王肯恩抗性減半） */
  if(!src||src.cls!=="rogue"||!(src.poisonBlade>0)||!tgt||tgt.isGate||tgt.isInnerGate||tgt.isGuardTower||tgt.isSouthGuardTower)return;
  var dps=(10+CLASSES.rogue.dmg*.38)*(src.atkMul||1)*(tgt.isBoss||tgt.isKing||tgt.isWitch?.5:1); /* 魔女賽尼斯毒抗減半 */
  var fresh=!(tgt.poisonT>0);
  tgt.poisonT=5;tgt.poisonDps=Math.max(tgt.poisonDps||0,dps);tgt.poisonSrc=src;
  if(fresh){addFloater(tgt.x,tgt.y,"☠️ 中毒！","#a3e635",15,30);burst(tgt.x,tgt.y,"#a3e635",12,105,{vz:120});}
}
function tickPoison(o,dt){ /* 中毒持續掉血，擊殺經驗/金幣歸毒刃黑暗妖精 */
  if(!o||!o.alive||!(o.poisonT>0))return;
  o.poisonT-=dt;
  var amt=(o.poisonDps||0)*dt,src=o.poisonSrc;
  if(amt>0){
    if(o.isMonster)damageMonster(src,o,amt,"poison");
    else if(o.isKing)damageKing(src,amt,"poison");
    else if(o.isGuard)damageGuard(src,o,amt,"poison");
    else damage(src,o,amt,"poison");
  }
  if(o.alive&&fixed01()<dt*3)burst(o.x,o.y,"#a3e635",3,55,{vz:95,r:3});
  if(o.poisonT<=0){o.poisonDps=0;o.poisonSrc=null;}
}
/* ===== 擊倒 / 浮空 / 擊退：技能與暴擊觸發的短暫控制效果 ===== */
function applyCC(src,tgt,kind,critHit){
if(!src||!tgt||!tgt.alive||kind==="poison")return;
if(tgt.isGate||tgt.isInnerGate||tgt.isGuardTower||tgt.isSouthGuardTower||tgt.isKing||tgt.isGuard)return;
var now=performance.now();
if(tgt._ccAt&&now-tgt._ccAt<2400)return; /* 觸發後短暫免疫，不會被無限連控 */
var skill=kind==="magic"||(src._skillT&&now-src._skillT<160);
var crit=critHit&&(critHit.crit||critHit.backstab);
if(!crit&&!skill)return; /* 只有暴擊或技能觸發 */
var chance=critHit&&critHit.backstab?.62:crit?(kind==="melee"?.5:kind==="arrow"?.36:.56):.46;
if(tgt.isBoss)chance*=.25; /* BOSS 抗性高 */
if(tgt.bTenacity>0)chance*=.5; /* 🗿不屈意志：被控機率減半 */
if(tgt.cls==="prince"&&crownHolder===tgt.faction)chance*=.5; /* 持冠君主抗性 */
if(!fixedChance(tgt,"cc",chance))return; /* 控場固定累積觸發 */
var type;
if(tgt.isBoss)type="kb";
else if(kind==="melee")type=fixedSeq("ccType"+(tgt.id!=null?tgt.id:tgt.name))<.42?"kd":"kb";
else if(kind==="arrow")type=fixedSeq("ccType"+(tgt.id!=null?tgt.id:tgt.name))<.2?"kd":"kb";
else type=fixedSeq("ccType"+(tgt.id!=null?tgt.id:tgt.name))<.55?"air":"kb"; /* 魔法/雷電多浮空 */
var dx=tgt.x-src.x,dy=tgt.y-src.y,d=Math.hypot(dx,dy)||1;
var power=type==="kb"?350:type==="air"?255:215;
if(tgt.isBoss)power*=.3;
tgt.kbx=dx/d*power;tgt.kby=dy/d*power;
tgt._ccAt=now;
var _ten=tgt.bTenacity>0?.5:1; /* 🗿不屈意志：倒地/浮空時間減半 */
if(type==="kd"){tgt.kd=Math.max(tgt.kd||0,(tgt.cls==="prince"?.6:.95)*_ten);tgt.air=0;tgt.airH=0;}
else if(type==="air"){tgt.air=.78*_ten;tgt.airMax=.78;tgt.kd=0;}
var label=type==="kd"?"💫 擊倒！":type==="air"?"🚀 浮空！":"💨 擊退！";
addFloater(tgt.x,tgt.y-14,label,type==="air"?"#a5f3fc":type==="kd"?"#7a3a8a":"#fde68a",16,34);
fx({type:"ring",x:tgt.x,y:tgt.y,r:type==="air"?66:54,life:.45,color:type==="air"?"#67e8f9":"#fbbf24"});
burst(tgt.x,tgt.y,type==="air"?"#a5f3fc":"#fde68a",10,170,{vz:type==="air"?260:130,r:3.6});
if(type==="kd")smoke(tgt.x,tgt.y,4);
}
function tickCC(u,dt){ /* 回傳 true=倒地/浮空中不能行動；擊退速度衰減推動 */
var acted=false;
if(u.kbx||u.kby){
u.x+=u.kbx*dt;u.y+=u.kby*dt;
var decay=Math.exp(-6.5*dt);u.kbx*=decay;u.kby*=decay;
if(Math.abs(u.kbx)<6&&Math.abs(u.kby)<6){u.kbx=0;u.kby=0;}
if(u.cls)resolveWalls(u);
}
if(u.air>0){u.air-=dt;acted=true;
var pr=1-Math.max(0,u.air)/(u.airMax||.78);
u.airH=Math.sin(pr*Math.PI)*98; /* 拋物線浮空高度 */
if(u.air<=0){u.airH=0;u.kd=Math.max(u.kd||0,.38); /* 落地倒地一下 */
smoke(u.x,u.y,5);fx({type:"ring",x:u.x,y:u.y,r:58,life:.4,color:"#d6c9a8"});}}
else if(u.kd>0){u.kd-=dt;acted=true;u.airH=0;}
return acted;
}
function damage(src,tgt,amount,kind){
  if(tgt&&tgt.isDualCastle){damageDualCastle(src,amount,tgt);return;} /* 雙城對戰：打對方城堡扣守護塔血量 */
  if(src&&tgt&&dualAllyF(src.faction,tgt.faction))return; /* 雙城對戰：同邊盟友不互打（普攻/技能/投射物/AoE/毒全擋） */
  if(tgt&&tgt.isSouthGate){damageSouthGate(src,amount,tgt);return;} /* 南城艾爾摩城三門 */
  if(tgt&&tgt.isGate){damageGate(src,amount,tgt);return;}
if(tgt&&tgt.isInnerGate){damageInnerGate(src,amount,tgt);return;}
if(tgt&&tgt.isSouthGuardTower){damageSouthGuardTower(src,amount,kind);return;} /* 南城守護塔打破掉王冠 */
if(tgt&&tgt.isGuardTower){damageGuardTower(src,amount,kind);return;}
if(tgt&&tgt.isKing){damageKing(src,amount,kind);return;}
  if(tgt&&tgt.isWitch){damageWitch(src,amount,kind);return;}
  if(tgt&&tgt.isGuard){damageGuard(src,tgt,amount,kind);return;}
  if(tgt&&tgt.isMerc){damageMerc(src,tgt,amount,kind);return;} /* 奪城血盟傭兵可被攻擊，陣亡重新僱傭 */
  if(tgt&&tgt.isSiegeCar){damageSiegeCar(src,tgt,amount);return;}
  if(tgt&&tgt.isMonster){damageMonster(src,tgt,amount,kind);return;}
  if(!tgt.alive)return;
  tgt._lastHurtAt=performance.now(); /* 半血撤退判定：剛被打過就跑 */
  /* 野外打怪階段同時是 PK 狀態：不同血盟可互相攻擊（安全區村莊內仍不可 PK，見下方檢查） */
  if(inSafe(tgt.x,tgt.y))return;              /* 安全區內不可被攻擊 */
  if(src&&src.cls&&inSafe(src.x,src.y))return; /* 安全區內不可攻擊 */
  var critHit=null;
  if(kind!=="poison"){
    var dodgeCh=((CLASSES[tgt.cls]&&CLASSES[tgt.cls].dodge)||0)+(tgt.bonusDodge||0)+(tgt.bDodge>0?.15:0); /* 閃避：職業＋裝備附加＋🌀幻影步+15%，暗影隱身再加 */
    if(tgt.stealth>0)dodgeCh+=.25;
    dodgeCh=Math.min(.6,dodgeCh);
    if(src&&src.stealth>0)dodgeCh*=.4; /* 暗影隱身背刺難以閃避 */
    if(dodgeCh>0&&fixedChance(tgt,"dodge",dodgeCh)){ /* 閃避固定累積觸發 */
      addFloater(tgt.x,tgt.y,"💨 閃避！","#a7f3d0",14,24);
      burst(tgt.x,tgt.y,"#a7f3d0",8,95,{vz:105});
      if(src&&src.cls)breakStealth(src);
      return;
    }
    critHit=critRoll(src,tgt,kind);amount*=critHit.mul;
    if(kind==="melee")applyPoison(src,tgt);
    if(src&&src.cls)breakStealth(src);
    if(tgt.stealth>0)breakStealth(tgt); /* 被打中現身 */
  }
  if(src&&src.cls&&kind!=="poison"){if(src.bDmg>0)amount*=1.2; /* 🔥烈焰戰意：全傷害+20% */
    if(kind==="magic"&&src.bMagic>0)amount*=1.3;} /* 🔯奧術增幅：魔法傷害+30% */
  if(tgt.buffDef>0)amount*=.45;
  if(tgt.bShield>0)amount*=.85; /* 🧱大地護盾：減傷15% */
  amount*=(1-(tgt.def||0)); /* 升級防禦減傷 */
  /* 固定傷害：不浮動 */
  if(tgt.bManaShield>0&&tgt.mp>0&&kind!=="poison"){var _abs=Math.min(tgt.mp,amount*.3);tgt.mp-=_abs;amount-=_abs;} /* 💠魔力屏障：30%傷害改扣魔力 */
  tgt.hp-=amount;tgt.flash=.12;
  if(src&&src.cls&&src.alive&&kind!=="poison"&&src.bLifesteal>0)src.hp=Math.min(src.maxHp,src.hp+amount*.08); /* 🩸血之契約：吸血8% */
  if(tgt.bReflect>0&&src&&src.cls&&src.alive&&kind!=="poison"){src.hp-=amount*.15; /* 🌵荊棘甲：反傷15% */
    if(src.hp<=0&&tgt.alive)kill(tgt,src);}
  if(kind!=="poison"){sfx(critHit&&(critHit.crit||critHit.backstab)?"crit":kind==="arrow"?"arrowHit":(kind==="magic"||kind==="bolt")?"magicHit":"hit",tgt.x,tgt.y,(tgt.isPlayer||(src&&src.isPlayer))?1.15:.9);
    if(tgt.isPlayer)sfx("hurt",tgt.x,tgt.y,1.2);} /* 命中/暴擊/受傷音效 */
  if(kind!=="poison"){
    addFloater(tgt.x+rand(-9,9),tgt.y,
      critHit&&critHit.backstab?"🗡️背刺 "+Math.round(amount):critHit&&critHit.crit?"💥暴擊 "+Math.round(amount):Math.round(amount),
      critHit&&critHit.backstab?"#7a3a8a":critHit&&critHit.crit?"#fde68a":tgt.isPlayer?"#ff8a7a":kind==="magic"?"#fdba74":"#ffffff",
      critHit&&critHit.crit?17:kind==="magic"?15:13);
    burst(tgt.x,tgt.y,critHit&&critHit.backstab?"#c084fc":kind==="magic"?"#9a5a24":kind==="bolt"?"#a5f3fc":kind==="arrow"?"#fde68a":"#fca5a5",critHit&&critHit.crit?13:7,120);
    if(fixed01()<.2)smoke(tgt.x,tgt.y,2); /* 白色煙霧 */
  }
  if(kind==="magic"&&fixed01()<.3)fx({type:"ring",x:tgt.x,y:tgt.y,r:56,life:.5,color:"#f97316"});
   /* 受擊提示音（畫面不震動） */
  if(tgt.hp>0){applyCC(src,tgt,kind,critHit);} /* 擊倒/浮空/擊退 */
  if(tgt.hp<=0)kill(src,tgt);
}
function kill(src,tgt){
  sfx("death",tgt.x,tgt.y,tgt.isPlayer?1.4:1); /* 陣亡音效 */
  tgt.kd=0;tgt.air=0;tgt.airH=0;tgt.kbx=0;tgt.kby=0;
  tgt.hp=0;tgt.alive=false;tgt.respawn=8;tgt.channel=0;
  BUFF_ALL_FIELDS.forEach(function(f){tgt[f]=0;});tgt.stealth=0; /* 陣亡十種BUFF全消失 */tgt.poisonBlade=0;tgt.poisonT=0;tgt.poisonDps=0;tgt.poisonSrc=null; /* 陣亡 BUFF/暗影隱身/毒刃/中毒消失 */
  burst(tgt.x,tgt.y,FACTIONS[tgt.faction].color,24,190,{vz:120});
  burst(tgt.x,tgt.y,"#ffffff",22,210,{vz:170,r:5}); /* 白色光爆 */
  smoke(tgt.x,tgt.y,9);
  fx({type:"ring",x:tgt.x,y:tgt.y,r:74,life:.6,color:FACTIONS[tgt.faction].color});
  if(src&&src.faction!==undefined&&src.faction>=0&&src.faction!==tgt.faction){
    kills[src.faction]++;if(src.cls)src.kills=(src.kills||0)+1;
    if(dualActive()&&dualEnemyF(src.faction,tgt.faction))DUAL.score[dualSideOf(src.faction)]+=10; /* 雙城擊殺敵邊 +10 分 */
    if(src.cls&&src.alive){ /* 殺死敵對血盟玩家（真人或電腦）獲得經驗：被殺者等級越高給越多，君主再加成 */
      var killXp=Math.round((55+40*Math.sqrt(progTotal(tgt)))*(tgt.cls==="prince"?1.5:1)); /* 殺人經驗：被殺者總進度越高給越多（電腦100級/真人轉生同一曲線） */
      addFloater(src.x,src.y,"⚔️ 擊殺 +"+(killXp*(isHumanUnit(src)?2:1))+" 經驗","#fde68a",16,30);
      burst(src.x,src.y,"#ffd75e",16,150,{vz:180});
      dropCoins(src,tgt.x,tgt.y,42+tgt.level*2.2+(tgt.rebirth||0)*6+(tgt.loop||0)*30,"擊殺 "+tgt.name); /* 殺人也掉金幣自動撿起 */
      dropUnitLoot(src,tgt); /* 打電腦掉金幣裝備；真人玩家死亡固定累積掉裝備金幣 */
      gainXp(src,killXp,true); /* 升級時頭上顯示升級飄字與光圈特效 */
var perShareK=shareXp(src,killXp,true,"kill"); /* 殺人經驗也全血盟共享 */
if(src.isPlayer)feed("⚔️ 你擊殺 "+FACTIONS[tgt.faction].name+" "+progLabel(tgt)+" "+CLASSES[tgt.cls].name+"「"+tgt.name+"」，獲得 "+(killXp*2)+" 經驗（真人 2 倍，殺人有經驗，等級越高給越多；血盟共享：隊友各 +"+perShareK+"）");
    }
    if(kills[src.faction]%10===0)addBlock("戰績紀錄",FACTIONS[src.faction].name+" 累計擊殺達 "+kills[src.faction]+"（剩餘 "+fmtTime(timeLeft)+"）",false);
    if(fixed01()<.16&&src.name)aiShout(src,pickLine(SHOUT_KILL),src.faction===(player?player.faction:-1)?"clan":"all");
  }
  feed((phase===1&&src&&src.cls?"⚔️ 野外 PK：":"💀 ")+FACTIONS[tgt.faction].name+" "+CLASSES[tgt.cls].name+"「"+tgt.name+"」被 "+(src&&src.name?src.name:"箭塔")+" 擊倒"+(phase===1?" — 回自己血盟村莊重生":""));
  if(tgt.cls==="prince"&&crownHolder===tgt.faction){
/* 不需再殺君主：持冠君主陣亡皇冠不轉移、仍屬原血盟，君主在城裡重生；
   其他血盟要奪冠，須再破外城左／右門、內城門，打破中庭守護塔掉皇冠可奪 */
announce("👑 王冠仍在"+FACTIONS[tgt.faction].name+"！",
  "君主「"+tgt.name+"」陣亡，皇冠不轉移 — 不需殺君主奪冠：再打破中庭守護塔，皇冠掉落即可奪冠！");
feed("👑 "+FACTIONS[tgt.faction].name+" 君主陣亡，皇冠仍屬原血盟 — 奪冠不需殺君主，再破城門打中庭守護塔掉皇冠可奪！");
addBlock("王冠未轉移",FACTIONS[tgt.faction].name+" 君主「"+tgt.name+"」陣亡，皇冠不轉移（不需殺君主，再打中庭守護塔掉皇冠可奪）",false);
fx({type:"pillar",x:THRONE.x,y:THRONE.y,life:1.6,color:"#ffd75e"});
updateHUD(true);
aiShout(tgt,pickLine(SHOUT_HELP),"all");
}
if(tgt.isPlayer){var rp=respawnPlace(tgt);
    announce("你陣亡了",phase===1?"野外 PK 陣亡 — 8 秒後在自己血盟村莊復活，再出村打怪升級":
      rp==="castle"?"8 秒後在亞丁城王座大廳重生（你的血盟持有王冠）— 守住君主，敵人打破中庭守護塔掉皇冠即可奪冠，不需殺君主！":
      rp==="dual"?"8 秒後在"+dualCastleName(dualSideOf(tgt.faction))+"前重生 — 跟盟友一起再攻對方城堡！":
      rp==="main"?"8 秒後在地圖正中央主村亞丁城鎮復活（已買盟屋）— 再沿路線衝兩層城門":
      "8 秒後在自己血盟村莊復活（還沒買盟屋）— 血盟總金幣達8000會自動買盟屋，之後攻城改在亞丁城鎮復活");
    
    var mate=units.filter(function(o){return o.alive&&!o.isPlayer&&o.faction===tgt.faction;})[0];
    if(mate)setTimeout(function(){aiShout(mate,respawnPlace(tgt)==="castle"?"撐住！你在亞丁城裡重生後守住王座大廳，我們掩護君主！":
      phase===2&&canMainRespawn(tgt.faction)?"撐住！你在亞丁城鎮復活後直接衝城門，我們掩護你！":"撐住！你在村莊復活後直接衝城門，我們掩護你！","clan");},900);}
}
function heal(u,amount){
  if(!u.alive)return;
  if(u.bHeal>0)amount*=1.4; /* 💚生命祝福：受到治療+40% */
  if(u.isPlayer)sfx("heal",u.x,u.y,1.1); /* 治癒音效（只提示玩家自己，不吵） */
  u.hp=Math.min(u.maxHp,u.hp+amount);
  addFloater(u.x,u.y,"+"+Math.round(amount),"#2e7a44",14);
  burst(u.x,u.y,"#2e7a44",9,60,{vz:110});
  fx({type:"ring",x:u.x,y:u.y,r:30,life:.55,color:"#2e7a44"});
}
function damageGate(src,amount,obj){
  obj=obj&&obj.isGate?obj:(src?nearestGateObj(src,false):GATE_OBJS[0]);
  if(phase!==2||!obj||obj.broken)return; /* 打怪階段城門關閉；攻城與雙城對戰都要打破外城門才能進庭院 */
  if(dualActive()){if(!src||dualSideOf(src.faction)!==1)return;} /* 雙城：只有南邊軍能打北城外城門 */
  else if(crownHolder>=0&&src&&src.faction===crownHolder)return; /* 持冠血盟不打自己的外城左／右門 */
  if(src&&src.cls&&dist(src,obj)>360)return; /* 靠近城門才會主動打：遠處不打門、不一直打城門 */
  if(src&&src.cls&&inSafe(src.x,src.y))return;
  var crGate=critRoll(src,obj,"melee");amount*=crGate.mul;
  if(src&&src.cls)breakStealth(src);
  /* 固定傷害：不浮動 */
  obj.hp-=amount;syncGateState();
  addFloater(obj.x+rand(-46,46),obj.y+18,(crGate.crit?"💥暴擊 ":"")+Math.round(amount),crGate.crit?"#fde68a":"#fbbf24",crGate.crit?16:14);
  burst(obj.x+rand(-52,52),obj.y+10,"#d6a35c",5,120,{vz:90});
  sfx("gateHit",obj.x,obj.y,1.25);
  if(fixed01()<.35)smoke(obj.x+rand(-50,50),obj.y,1);
  
  var pct=obj.hp/GATE_MAX;obj.warn=obj.warn||{};
  [75,50,25].forEach(function(th){
    if(pct*100<=th&&!obj.warn[th]&&obj.hp>0){
      obj.warn[th]=true;
      feed("🏰 "+obj.name+"血量剩 "+th+"%（"+Math.ceil(obj.hp)+" / "+GATE_MAX+"）— 靠近城門繼續攻擊！");
      
    }
  });
  if(obj.hp<=0){
    obj.hp=0;obj.broken=true;obj.alive=false;syncGateState();
    battleBlast(obj.x,obj.y,1.7); /* 破外城門：大火球黑煙柱衝擊波 */
    fx({type:"ring",x:obj.x,y:obj.y,r:170,life:.9,color:"#fbbf24"});
    mythBurst(obj.x,obj.y);
    sfx("gateBreak",obj.x,obj.y,1.7);
    if(src&&src.cls)dropCoins(src,obj.x,obj.y+60,170,"攻破"+obj.name);
    announce("🌌 "+obj.name+"被攻破了！","全軍衝進外城庭院，再打破內城唯一城門，進中庭打守護塔掉皇冠可奪，不需再殺君主！",true);
    feed("💥 "+obj.name+"被攻破！衝進去打破內城門，守護塔就在中庭，打破守護塔掉王冠！");
    addBlock("破外城門",obj.name+"被攻破（剩餘 "+fmtTime(timeLeft)+"），攻城方衝入外城庭院進攻內城門",false);
    
    
  }
  updateHUD(true);
}
function damageSouthGate(src,amount,obj){ /* 攻打南城艾爾摩城城門：兩個外城門任破一門進庭院，再破一個內城門進內城打守護塔掉王冠 */
  if(phase!==2||!obj||obj.broken)return; /* 打怪階段關閉；攻城與雙城對戰南城城門都要打破才能進 */
  if(dualActive()&&(!src||dualSideOf(src.faction)!==0))return; /* 雙城：只有北邊軍能打南城城門，南邊守方不打自己城門 */
  if(src&&src.cls&&dist(src,obj)>360)return; /* 靠近城門才打 */
  if(src&&src.cls&&inSafe(src.x,src.y))return;
  if(obj.inner&&src&&src.cls&&zoneOf2(src.x,src.y)!==1)return; /* 內城門要在艾爾摩城庭院裡打 */
  var crS=critRoll(src,obj,"melee");amount*=crS.mul;
  if(src&&src.cls)breakStealth(src);
  obj.hp-=amount;
  addFloater(obj.x+rand(-46,46),obj.y+18,(crS.crit?"💥暴擊 ":"")+Math.round(amount),crS.crit?"#e9d5ff":"#c4b5fd",crS.crit?16:14);
  burst(obj.x+rand(-52,52),obj.y+10,"#c084fc",5,120,{vz:90});
  sfx("gateHit",obj.x,obj.y,1.25);
  if(fixed01()<.35)smoke(obj.x+rand(-50,50),obj.y,1);
  var pctS=obj.hp/obj.maxHp;obj.warn=obj.warn||{};
  [75,50,25].forEach(function(th){
    if(pctS*100<=th&&!obj.warn[th]&&obj.hp>0){obj.warn[th]=true;
      feed("🏰 "+obj.name+"血量剩 "+th+"%（"+Math.ceil(obj.hp)+" / "+obj.maxHp+"）— "+(obj.inner?"打破艾爾摩城內城門就能進內城打守護塔掉王冠！":"南城城門要打破才能進，靠近外城門繼續攻擊！"));}});
  if(obj.hp<=0){
    obj.hp=0;obj.broken=true;obj.alive=false;
    battleBlast(obj.x,obj.y,1.7);
    fx({type:"ring",x:obj.x,y:obj.y,r:175,life:.95,color:"#c084fc"});mythBurst(obj.x,obj.y);
    sfx("gateBreak",obj.x,obj.y,1.7);
    if(src&&src.cls)dropCoins(src,obj.x,obj.y+60,obj.inner?220:170,"攻破"+obj.name);
    if(obj.inner){
      announce("🌌🚪 艾爾摩城內城門被攻破了！","衝進艾爾摩城內城 — 打破南城守護塔掉王冠！魔女賽尼斯與八名城堡警衛守在中庭會打人！",true);
      feed("💥 艾爾摩城內城門被攻破！衝進內城打破守護塔掉王冠，賽尼斯與城堡警衛守城打人！");
      addBlock("破艾爾摩城內城門","艾爾摩城內城門被攻破（剩餘 "+fmtTime(timeLeft)+"），攻城方衝入內城挑戰賽尼斯",false);
    }else{
      announce("🌌 "+obj.name+"被攻破了！","衝進艾爾摩城庭院，再打破艾爾摩城內城門，進內城打破守護塔掉王冠！",true);
      feed("💥 "+obj.name+"被攻破！衝進艾爾摩城庭院打破內城門！");
      addBlock("破艾爾摩城外城門",obj.name+"被攻破（剩餘 "+fmtTime(timeLeft)+"），攻城方衝入艾爾摩城庭院進攻內城門",false);
    }
  }
  updateHUD(true);
}
function damageGuard(src,g,amount,kind){
  if(phase!==2||!g.alive)return;
  if(src&&src.cls&&inSafe(src.x,src.y))return;
  if(src&&src.faction!==undefined&&!guardEnemyOf(g,src.faction))return; /* 守方不打自己城的弓手與城堡警衛 */
  var crGuard=null;
  if(kind!=="poison"){crGuard=critRoll(src,g,kind);amount*=crGuard.mul;
    if(kind==="melee")applyPoison(src,g);
    if(src&&src.cls)breakStealth(src);}
  /* 固定傷害：不浮動 */
  g.hp-=amount;g.flash=.12;
  if(kind!=="poison"){
    addFloater(g.x+rand(-9,9),g.y-40,(crGuard&&crGuard.backstab?"🗡️背刺 ":crGuard&&crGuard.crit?"💥暴擊 ":"")+Math.round(amount),crGuard&&crGuard.backstab?"#7a3a8a":"#fde68a",crGuard&&crGuard.crit?16:13);
    burst(g.x,g.y-30,kind==="magic"?"#9a5a24":"#fca5a5",4,95);
  }
  if(g.hp<=0){
    g.hp=0;g.alive=false;g.respawn=20;
    burst(g.x,g.y-30,"#ffd75e",26,200,{vz:140});
    smoke(g.x,g.y,4);
    feed((g.kind==="guard"?"🛡️ ":"🏹 ")+g.name+"（"+g.gatePost+"）被 "+(src&&src.name?src.name:"攻城軍")+" 擊殺 — 20 秒後回崗位重生");
    
  }
}
function fireProjectile(src,tgt,dmg,kind,aoe,delay){
  var dx=tgt.x-src.x,dy=tgt.y-src.y,d=Math.sqrt(dx*dx+dy*dy)||1;
  var spd=kind==="arrow"?1120:kind==="bolt"?1380:kind==="tower"?720:680; /* 攻速兩倍彈道同步加速：出手即飛、下一發前命中，不拖沓不堆積投射物（不LAG） */
  projectiles.push({x:src.x+dx/d*20,y:src.y+dy/d*20,vx:dx/d*spd,vy:dy/d*spd,src:src,tgt:tgt,
    dmg:dmg,kind:kind,aoe:aoe||0,life:1.7,delay:delay||0,faction:src.faction,tx:tgt.x,ty:tgt.y});
}
/* ===== 流暢戰鬥風格：三段連招＋技能銜接＋施法移動不卡頓 =====
   普攻／技能／施法共用連招計數（0→1→2 循環，太久沒出手歸零）：第一段右劈、第二段左掃、第三段旋身重擊；
   動作時長配合職業攻速，起手與後搖平滑漸入漸出（見 animCharRig 混合），下一招直接取消後搖銜接；
   出手帶小踏步前衝（速度衰減推動，不瞬移）；施法有專屬抬手姿勢，移動與腿部步伐不中斷。 */
function flowSwing(u,kind,remoteCombo){
  if(!u||!u.cls)return;
  var now=performance.now();
  if(remoteCombo!==undefined)u.combo=remoteCombo;
  else if(now-(u._flowAt||0)>Math.max(620,CLASSES[u.cls].atkCd*1600))u.combo=0; /* 攻速兩倍：連招窗跟著縮短，三段連招不停頓 */
  else u.combo=((u.combo||0)+1)%3;
  u._flowAt=now;
  var base=u.cls==="rogue"?.30:u.cls==="elf"?.34:u.cls==="mage"?.44:.40;
  if(kind==="atk")base=Math.min(base,CLASSES[u.cls].atkCd*.95); /* 攻速兩倍：揮擊動作壓進普攻間隔內，下一刀直接取消後搖不拖泥帶水 */
  if(kind==="cast")base+=.16;else if(kind==="skill")base+=.08;
  u.swingDur=base;u.swing=base;u.swingKind=kind;u.swingCombo=u.combo;
  if(remoteCombo===undefined&&(isMelee(u)||kind!=="atk")){
    var lunge=kind==="atk"?52:34;
    u.lungeX=Math.cos(u.face)*lunge;u.lungeY=Math.sin(u.face)*lunge;
  }
}
function flowCast(u){flowSwing(u,"cast");u.castT=u.castDur=.5;}
function flowAim(u,x,y,dt){ /* 瞄準轉向滑順趨近，不瞬間翻面 */
  var target=Math.atan2(y-u.y,x-u.x),df=target-u.face;
  while(df>Math.PI)df-=Math.PI*2;while(df<-Math.PI)df+=Math.PI*2;
  u.face+=df*Math.min(1,(dt||.016)*13);
  if(Math.cos(u.face)<-.08)u.dir=-1;else if(Math.cos(u.face)>.08)u.dir=1;
}
function combatStrafe(u,tx,ty,dt){ /* 邊打邊走：遠程繞目標緩慢橫移保持射程，近戰小碎步調整站位，不站樁卡頓 */
  var dx=u.x-tx,dy=u.y-ty,d=Math.hypot(dx,dy)||1;
  var dirn=(u.id%2===0)?1:-1,melee=isMelee(u);
  var px=-dy/d*dirn,py=dx/d*dirn;
  moveToward(u,u.x+px*(melee?20:46)-dx/d*(melee?12:0),u.y+py*(melee?20:46)-dy/d*(melee?12:0),dt,melee?.34:.44);
  flowAim(u,tx,ty,dt); /* 身體橫移、臉與武器仍對著目標 */
}
var castFlash={atk:0,s1:0,s2:0,s3:0,s4:0,s5:0,s6:0,s7:0,s8:0,pot:0,learned:{}}; /* 二二十格魔法欄施放亮起時間（11~20格為已學魔法） */
function basicAttack(u,tgt){
  if(u.isPlayer){castFlash.atk=performance.now();}
  if(u.isPlayer&&netRole==="client")netSend({t:"atk"});
  var c=CLASSES[u.cls];
  u.atkTimer=c.atkCd/((1+(u.bonusAspd||0))*(u.bAtkSpd>0?1.3:1)); /* ⚡疾攻：攻擊速度+30% */u.face=Math.atan2(tgt.y-u.y,tgt.x-u.x); /* 附加攻擊速度生效 */u.dir=tgt.x<u.x?-1:1;
  flowSwing(u,"atk"); /* 流暢普攻：三段連招動作＋踏步前衝，魔法師/妖精也有出手動作 */
  sfx(u.cls==="mage"?"boltCast":u.cls==="elf"?"bow":u.cls==="rogue"?"dagger":"swing",u.x,u.y,u.isPlayer?1.15:1); /* 普攻音效：魔彈/弓箭/匕首/刀劍 */
  var dmg=c.dmg*(u.atkMul||1)*(u.buffAtk>0?1.35:1);
  if(u.cls==="mage"){fireProjectile(u,tgt,dmg,"bolt",0);magicCircle(u.x,u.y,62,"#2e5e8a");if(fixed01()<.6)magicCircle(tgt.x,tgt.y,86,"#b01e24");burst(u.x,u.y,"#67e8f9",7,130,{vz:170,r:3.4});}
  else if(u.cls==="elf"){fireProjectile(u,tgt,dmg,"arrow",0);burst(u.x,u.y,"#fde68a",8,150,{vz:150,r:3.2});fx({type:"ring",x:u.x,y:u.y,r:52,life:.45,color:"#fde68a"});}
  else if(u.cls==="rogue"){ /* 🗡️ 雙刀兩段攻擊：攻速快、每段可暴擊/背刺/上毒 */
    slashFx(u);
    damage(u,tgt,dmg*.62,"melee");
    if(tgt.alive!==false){damage(u,tgt,dmg*.62,"melee");slashFx(u);} /* 雙刀兩段刀光連貫 */
    
  }
  else{damage(u,tgt,dmg,"melee");slashFx(u);}
}
function castSkill(u,which){
  var c=CLASSES[u.cls],sk=which===1?c.s1:c.s2;
  if(!u||!u.alive||u.stun>0)return false;
  var damaging=(u.cls==="knight"||u.cls==="mage"||u.cls==="elf")&&which===1;
  if(damaging&&inSafe(u.x,u.y))return false;
  if((which===1?u.s1Cd:u.s2Cd)>0||u.mp<sk.mp)return false;
  var foes=units.filter(function(o){return o.alive&&dualEnemyF(u.faction,o.faction)&&!inSafe(o.x,o.y)&&canSeeUnit(u,o);}); /* 暗影隱身黑暗妖精難以被技能索敵 */
  if(isHuntPhase()&&!dualActive())foes=monsters.filter(function(o){return o.alive;}).concat(foes); /* 野外 PK：技能可打怪也可打敵對血盟 */
  else if(phase===2){ /* 技能也可打城門／守護塔／城主／弓手警衛（攻城與雙城一致，守方不打自己城防） */
if(gateBroken&&zoneOf(u.x,u.y)===1)foes=foes.concat(INNER_OBJS.filter(function(o){return !o.broken&&dist(u,o)<=340;}));
else if(innerBroken&&zoneOf(u.x,u.y)===2)foes=foes.concat([TOWER_OBJ,KING].filter(function(o){return o.alive;})); /* 技能可打北城守護塔掉王冠 */
if(zoneOf(u.x,u.y)===0)foes=foes.concat(GATE_OBJS.filter(function(o){return !o.broken&&dist(u,o)<=340;}));
if(zoneOf2(u.x,u.y)===2)foes=foes.concat([SOUTH_TOWER_OBJ,WITCH].filter(function(o){return o.alive;})); /* 技能可打南城守護塔掉王冠與賽尼斯 */
if(zoneOf2(u.x,u.y)===0)foes=foes.concat(SOUTH_GATE_OBJS.filter(function(o){return !o.broken&&dist(u,o)<=340;})); /* 技能也可打艾爾摩城兩個外城門 */
if(zoneOf2(u.x,u.y)===1&&!SOUTH_INNER_OBJ.broken&&dist(u,SOUTH_INNER_OBJ)<=340)foes=foes.concat([SOUTH_INNER_OBJ]); /* 技能也可打艾爾摩城內城門 */
foes=foes.concat(WALL_GUARDS.filter(function(g){return canAttackGuard(u,g)&&dist(u,g)<=360;}));
}
  var allies=units.filter(function(o){return o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction));}); /* 雙城同邊盟友也算盟友：治療/光環一起吃 */
  function nearest(list,maxD){var best=null,bd=maxD;list.forEach(function(o){var d=dist(u,o);if(d<bd){bd=d;best=o;}});return best;}
  /* 先驗證目標，避免空放扣魔 */
  var t=null;
  if(u.cls==="knight"&&which===1){t=nearest(foes.filter(function(o){return isHuntPhase()||zonesOpen(zoneOf(u.x,u.y),zoneOf(o.x,o.y),u);}),skillReach(u,310));if(!t)return false;} /* 騎士近戰：移到敵人旁邊才衝擊之暈，不主動衝向遠處敵人 */
  if(u.cls==="mage"&&which===1){t=nearest(foes.filter(function(o){return isHuntPhase()||zonesOpen(zoneOf(u.x,u.y),zoneOf(o.x,o.y),u);}),skillReach(u,345));if(!t)return false;} /* 魔法師火牢射程1.5倍 */
  if(u.cls==="elf"&&which===1){t=nearest(foes.filter(function(o){return isHuntPhase()||zonesOpen(zoneOf(u.x,u.y),zoneOf(o.x,o.y),u);}),skillReach(u,350));if(!t)return false;} /* 妖精三重矢射程2倍 */
  if(u.cls==="rogue"&&which===1&&u.stealth>0)return false; /* 已暗影隱身不重複施放 */
  if(u.cls==="rogue"&&which===2){t=nearest(foes,skillReach(u,430)); /* 黑暗妖精近戰：移到敵人旁邊才開毒刃 */
    if(!t&&!u.objTarget&&!gateInRange(u)&&!innerInRange(u))return false;} /* 毒刃接近敵人才開 */
  u._skillT=performance.now();flowCast(u); /* 流暢施法：施法動作與移動同時進行不卡頓；技能觸發擊倒浮空擊退標記 */
  var crownSkillT=crownPrinceTarget(u,skillReach(u,350)); /* 近戰貼身才打持冠君主、魔法師1.5倍/妖精2倍射程 */ /* 技能優先打持冠君主：只有殺死他才能奪冠 */
  if(crownSkillT&&foes.indexOf(crownSkillT)>=0)t=crownSkillT;
  u.mp-=sk.mp;
  if(which===1)u.s1Cd=sk.cd;else u.s2Cd=sk.cd;
  sfx({prince1:"buff",prince2:"heal",knight1:"shield",knight2:"buff",mage1:"fire",mage2:"heal",
    elf1:"bow",elf2:"buff",rogue1:"stealth",rogue2:"poison"}[u.cls+which]||"buff",u.x,u.y,u.isPlayer?1.2:1); /* 職業技能音效 */
  if(u.isPlayer){castFlash[which===1?"s1":"s2"]=performance.now();} /* 魔法欄對應格子亮起＋施法 */
  if(u.cls==="prince"&&which===1){
    shareAllyBuff(u,"buffAtk",8,0,true);shareAllyBuff(u,"buffDef",6,0,true);allies.forEach(function(o){burst(o.x,o.y,"#ffd75e",6,70,{vz:110});}); /* 君主光環BUFF全隊共享（不限距離） */
    fx({type:"ring",x:u.x,y:u.y,r:150,life:.8,color:"#ffd75e"});
    addFloater(u.x,u.y,"君主光環！","#ffd75e",16);
  }else if(u.cls==="prince"&&which===2){
    allies.forEach(function(o){if(dist(u,o)<210)heal(o,155*u.atkMul);}); /* 治癒隨等級/轉數放大 */
    addFloater(u.x,u.y,"君主治癒","#2e7a44",16);
  }else if(u.cls==="knight"&&which===1){
    var a=Math.atan2(t.y-u.y,t.x-u.x);
    burst(u.x,u.y,"#e0f2fe",10,120);
    u.x=t.x-Math.cos(a)*40;u.y=t.y-Math.sin(a)*40;resolveWalls(u);
    damage(u,t,58*(u.atkMul||1),"melee");if(!t.isGate&&!t.isInnerGate&&!t.isGuardTower)t.stun=t.isKing?.7:1.4;slashFx(u);
    addFloater(t.x,t.y,"暈眩！","#fde68a",15);burst(t.x,t.y,"#fde68a",14,150);
    
  }else if(u.cls==="knight"&&which===2){
    shareAllyBuff(u,"buffDef",6,300);heal(u,125*u.atkMul);
    var hurtK=allies.filter(function(o){return o!==u&&o.hp<o.maxHp*.85&&dist(u,o)<300;}).sort(function(p,q){return p.hp/p.maxHp-q.hp/q.maxHp;})[0];
    if(hurtK)heal(hurtK,110*u.atkMul); /* 騎士也幫受傷盟友補血 */
    addFloater(u.x,u.y,"鋼鐵防禦（全隊共享）","#93c5fd",16);
  }else if(u.cls==="mage"&&which===1){
    magicCircle(t.x,t.y,152,"#b01e24");
    fireProjectile(u,t,98*(u.atkMul||1),"bigfire",98);
    addFloater(u.x,u.y,"火牢！","#9a5a24",15);
  }else if(u.cls==="mage"&&which===2){
    var hurt=allies.filter(function(o){return o.hp<o.maxHp*.92;})
      .sort(function(p,q){return p.hp/p.maxHp-q.hp/q.maxHp;})[0]||u;
    heal(hurt,235);addFloater(u.x,u.y,"治癒術","#2e7a44",16);
  }else if(u.cls==="elf"&&which===1){
    for(var ai2=0;ai2<3;ai2++){fireProjectile(u,t,36*(u.atkMul||1),"arrow",0,ai2*.09);var pp3=projectiles[projectiles.length-1];if(pp3){pp3.x+=Math.cos(u.face+Math.PI/2)*(ai2-1)*13;pp3.y+=Math.sin(u.face+Math.PI/2)*(ai2-1)*13;}} /* 三重矢依序連射扇形展開，動作流暢不重疊 */
    addFloater(u.x,u.y,"三重矢！","#fde68a",16);
  }else if(u.cls==="elf"&&which===2){
    shareAllyBuff(u,"speedBuff",4,300);burst(u.x,u.y,"#a7f3d0",16,130);
    addFloater(u.x,u.y,"疾風步（全隊共享）","#a7f3d0",16);
  }else if(u.cls==="rogue"&&which===1){ /* 👤 暗影隱身：半透明、加速、敵人難以索敵，現身背刺必暴擊 */
    u.stealth=6;applyBuffDef(u,buffDefOf("speedBuff"),2.5);
    burst(u.x,u.y,"#c084fc",20,130,{vz:130});smoke(u.x,u.y,6);
    fx({type:"ring",x:u.x,y:u.y,r:52,life:.7,color:"#c084fc"});
    addFloater(u.x,u.y,"👤 暗影隱身！","#c4b5fd",16,26);
    if(u.isPlayer)feed("👤 你暗影隱身了（6 秒）：移動加速、敵人難以索敵，接近敵人雙刀背刺必暴擊！");
  }else if(u.cls==="rogue"&&which===2){ /* ☠️ 毒刃：8 秒內攻擊使敵人中毒持續掉血 */
    u.poisonBlade=8;
    burst(u.x,u.y,"#a3e635",20,130,{vz:130});
    fx({type:"ring",x:u.x,y:u.y,r:50,life:.65,color:"#a3e635"});
    addFloater(u.x,u.y,"☠️ 毒刃！","#a3e635",16,26);
    if(u.isPlayer)feed("☠️ 毒刃開啟（8 秒）：雙刀命中使敵人中毒持續掉血！");
  }
  if(u.isPlayer&&netRole==="client")netSend({t:"skill",which:which});
  return true;
}
/* ===== BUFF 狀態系統共十種：核心4種＋後6種，施放魔法、打怪、升級、BOSS 祝福觸發 ===== */
function shareAllyBuff(u,field,dur,radius,quiet){ /* BUFF共享：同血盟全隊共享、不限距離；合併效果一起給（radius保留相容舊呼叫） */
  var d=buffDefOf(field);if(!d)return;
  units.forEach(function(o){if(o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction))){
    var was=applyBuffDef(o,d,dur);
    if(!quiet&&o!==u&&!was)burst(o.x,o.y,d.color,6,70,{vz:110});}});}
function allyMissingBuff(u,field){var d=buffDefOf(field);if(!d)return false;
  return units.some(function(o){return o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction))&&!(o[d.field]>0);});} /* 全隊任一人缺BUFF就補放 */
function grantBuff(u,kind,dur,quiet){
  if(!u||!u.alive)return;
  var field={atk:"buffAtk",def:"buffDef",speed:"speedBuff",regen:"buffRegen"}[kind];
  var def=field?buffDefOf(field):null;
  if(def)shareAllyBuff(u,field,dur,0,true); /* BUFF共享：打怪觸發/增益魔法一律全隊共享 */
  if(def){burst(u.x,u.y,def.color,12,105,{vz:150});
    if(!quiet&&u.isPlayer)addFloater(u.x,u.y,def.ic+" "+def.label+" BUFF "+dur+"秒",def.color,14,30);} /* 電腦只顯示名字：BUFF飄字只給玩家 */
}
function grantRandomBuff(u,dur){ /* 打怪觸發BUFF：十種固定依序輪替、全隊共享 */
  u._buffRot=(u._buffRot||0)+1;var d=BUFF_DEFS[(u._buffRot-1)%BUFF_DEFS.length];
  shareAllyBuff(u,d.field,dur,0,true);
  burst(u.x,u.y,d.color,12,105,{vz:150});
  if(u.isPlayer)addFloater(u.x,u.y,d.ic+" "+d.label+" BUFF "+dur+"秒",d.color,14,30); /* 電腦只顯示名字不顯示BUFF */
  if(u.isPlayer)feed("✨ 打怪觸發 BUFF（十種）！魔法欄上方顯示增益圖示與剩餘秒數（頭上只顯示名字、血條只在左上）");
}
function castBuff10(u,def){ /* 後六種BUFF施放：全隊共享不限距離、耗少量魔力 */
  if(!u||!u.alive||u.stun>0||u.mp<6)return false;
  u.mp-=6;
  shareAllyBuff(u,def.field,def.dur,0,true);
  if(u.isPlayer){addFloater(u.x,u.y,def.ic+" "+def.full+"BUFF（全隊共享）",def.color,14,26);
    fx({type:"ring",x:u.x,y:u.y,r:105,life:.55,color:def.color});sfx("buff",u.x,u.y,.9);
    if(netRole==="client")netSend({t:"buff10",f:def.field});}
  else if(fixed01()<.35)burst(u.x,u.y,def.color,7,80,{vz:110});
  return true;
}
function autoBuff10(u){ /* 自動輪流補齊後六種BUFF：每3秒補一種全隊缺的，少掃描少特效不LAG */
  if(!u||!u.alive||u.stun>0||u.buffCastT>0)return;
  u.buffCastT=3;
  var start=u.buffIdx||0;
  for(var i=0;i<BUFF_EXTRA_DEFS.length;i++){
    var d=BUFF_EXTRA_DEFS[(start+i)%BUFF_EXTRA_DEFS.length];
    if(allyMissingBuff(u,d.field)){u.buffIdx=(start+i+1)%BUFF_EXTRA_DEFS.length;castBuff10(u,d);return;}
  }
}
function skillDefOf(u,which){return which<=4?CLASSES[u.cls]["s"+which]:BUFF_SKILLS[which];}
function nearestFoe(u,maxD){ /* 只打最近的敵人：怪物/BOSS、敵對血盟、警衛、城門、反王肯恩一起比距離（平方距離免開根號）；
   王冠已被拿走後優先鎖定持冠君主（只有殺死他才能奪冠）；近戰不主動攻擊，只鎖定旁邊（近戰距離內）的敵人 */
  if(isMelee(u))maxD=Math.min(maxD,CLASSES[u.cls].range);
  var crownT=crownPrinceTarget(u,maxD);
  if(crownT)return crownT;
  var best=null,bd2=maxD*maxD,uz=phase===2?zoneOf(u.x,u.y):0;
  function consider(o){if(!o||!o.alive)return;
    var dx=o.x-u.x,dy=o.y-u.y,d2=dx*dx+dy*dy;
    if(d2<bd2){bd2=d2;best=o;}}
  if(isHuntPhase()&&!dualActive())for(var mi=0;mi<monsters.length;mi++)consider(monsters[mi]);
  for(var ui=0;ui<units.length;ui++){var o=units[ui];
    if(!dualEnemyF(u.faction,o.faction)||safeOf(o)||!canSeeUnit(u,o))continue;
    if(phase===2&&!zonesOpen(uz,zoneOf(o.x,o.y),u))continue;
    consider(o);}
  if(phase===2){ /* 兩城城防：弓手警衛、城門、守護塔、城主（守方不打自己城防，damage 內再驗證） */
    for(var gi=0;gi<WALL_GUARDS.length;gi++)if(canAttackGuard(u,WALL_GUARDS[gi]))consider(WALL_GUARDS[gi]);
    if(uz===0)GATE_OBJS.forEach(function(o){if(!o.broken&&dist(u,o)<=340)consider(o);});
    if(gateBroken&&uz===1)INNER_OBJS.forEach(function(o){if(!o.broken&&dist(u,o)<=340)consider(o);});
    if(innerBroken&&KING.alive&&uz===2)consider(KING);
    if(innerBroken&&!crownDropped&&uz===2)consider(TOWER_OBJ); /* 直接打北城守護塔掉王冠 */
    var uz2=zoneOf2(u.x,u.y);
    if(uz2===0)SOUTH_GATE_OBJS.forEach(function(o){if(!o.broken&&dist(u,o)<=340)consider(o);});
    if(uz2===1&&!SOUTH_INNER_OBJ.broken&&dist(u,SOUTH_INNER_OBJ)<=340)consider(SOUTH_INNER_OBJ);
    if(uz2===2&&WITCH.alive)consider(WITCH);
    if(SOUTH_INNER_OBJ.broken&&!southCrownDropped&&uz2===2)consider(SOUTH_TOWER_OBJ); /* 直接打南城守護塔掉王冠 */
  }
  return best;
}
/* ===== 魔法欄第 3~8 格：強襲、範圍魔法、核心BUFF（共十種），全部自動施放不用按 ===== */
function castExtra(u,which){
  if(!u||!u.alive||u.stun>0)return false;
  var def=skillDefOf(u,which),cdField="s"+which+"Cd";
  if(!def||u[cdField]>0||u.mp<def.mp)return false;
  var damaging=which<=4,t=null;
  if(damaging){
    if(inSafe(u.x,u.y))return false;
    t=nearestFoe(u,skillReach(u,which===3?370:390)); /* 強襲/範圍：近戰貼身才打（黑暗妖精背刺不再瞬移追遠敵）、魔法師1.5倍/妖精2倍射程 */
    if(!t)return false;
  }
  u.mp-=def.mp;u[cdField]=def.cd*(u.bCdr>0?.8:1); /* ⏱️時光加速：冷卻-20% */
  if(damaging&&t){u.face=Math.atan2(t.y-u.y,t.x-u.x);u.dir=t.x<u.x?-1:1;}
  flowSwing(u,which<=4?"skill":"cast");if(which>4)u.castT=u.castDur=.5; /* 流暢技能/BUFF：出手動作銜接連招，施法移動不中斷 */
  sfx(which===3?(u.cls==="mage"?"fire":u.cls==="elf"?"bow":u.cls==="rogue"?"dagger":"swing"):
      which===4?(u.cls==="mage"?"ice":u.cls==="rogue"?"dagger":"aoe"):"buff",u.x,u.y,u.isPlayer?1.2:1); /* 強襲/範圍魔法/BUFF 音效 */
  if(u.isPlayer){castFlash["s"+which]=performance.now();} /* 魔法欄對應格子亮起＋魔法 */
  var c=CLASSES[u.cls];
  if(which===3){ /* 強襲：單體大傷害（打 BOSS/城門/反王肯恩也有效） */
    var dmg3=c.dmg*(u.cls==="rogue"?1.9:2.35)*(u.atkMul||1)*(u.buffAtk>0?1.35:1); /* 黑暗妖精強襲＝背刺，必暴擊補償 */
    addFloater(u.x,u.y,def.ic+" "+def.name+"！","#fde68a",15,26);
    if(u.cls==="mage"){magicCircle(t.x,t.y,110,"#f97316");fireProjectile(u,t,dmg3,"bigfire",0);}
    else if(u.cls==="elf")fireProjectile(u,t,dmg3,"arrow",0);
    else{
      if(u.cls==="rogue"&&!t.isGate&&!t.isInnerGate&&!t.isSouthGate&&!t.isGuardTower&&!t.isSouthGuardTower){ /* 🗡️ 背刺：瞬移到目標背後必暴擊 */
        var ba=(t.cls&&t.face!==undefined)?t.face:(t.dir<0?Math.PI:0);
        burst(u.x,u.y,"#c084fc",14,120,{vz:120});
        u.x=t.x-Math.cos(ba)*46;u.y=t.y-Math.sin(ba)*46;resolveWalls(u);
        u.face=Math.atan2(t.y-u.y,t.x-u.x);u.dir=t.x<u.x?-1:1;
        u._forceBackstab=true;
        burst(u.x,u.y,"#c084fc",14,120,{vz:120});
      }
      damage(u,t,dmg3,"melee");slashFx(u);fx({type:"ring",x:t.x,y:t.y,r:64,life:.55,color:u.cls==="rogue"?"#c084fc":"#fde68a"});}
    
  }else if(which===4){ /* 範圍魔法：君主/騎士以自身為中心，魔法師/妖精以目標為中心 */
    var cx4=(u.cls==="prince"||u.cls==="knight")?u.x:t.x;
    var cy4=(u.cls==="prince"||u.cls==="knight")?u.y:t.y;
    var dmg4=c.dmg*1.55*(u.atkMul||1)*(u.buffAtk>0?1.35:1);
    var col4=u.cls==="mage"?"#2e5e8a":u.cls==="elf"?"#fde68a":u.cls==="prince"?"#ffd75e":u.cls==="rogue"?"#c084fc":"#e0f2fe";
    addFloater(u.x,u.y,def.ic+" "+def.name+"！",col4,15,26);
    magicCircle(cx4,cy4,175,u.cls==="mage"?"#2e5e8a":u.cls==="rogue"?"#a21caf":"#b01e24"); /* 黑暗妖精暗影連斬紫陣 */
    fx({type:"ring",x:cx4,y:cy4,r:185,life:.7,color:col4});
    burst(cx4,cy4,col4,36,260,{vz:200});
    var center={x:cx4,y:cy4},hit=[];
    if(isHuntPhase()&&!dualActive())monsters.forEach(function(o){if(o.alive&&dist(center,o)<185)hit.push(o);});
    units.forEach(function(o){
      if(o.alive&&dualEnemyF(u.faction,o.faction)&&!inSafe(o.x,o.y)&&dist(center,o)<185&&
        (isHuntPhase()||zonesOpen(zoneOf(u.x,u.y),zoneOf(o.x,o.y),u)))hit.push(o);
    });
    if(phase===2){
      WALL_GUARDS.forEach(function(g){if(canAttackGuard(u,g)&&dist(center,g)<185)hit.push(g);});
      GATE_OBJS.forEach(function(o){if(!o.broken&&dist(center,o)<225)hit.push(o);});
      if(gateBroken)INNER_OBJS.forEach(function(o){if(!o.broken&&dist(center,o)<225)hit.push(o);});
      SOUTH_GATES.forEach(function(o){if(!o.broken&&dist(center,o)<225)hit.push(o);}); /* 範圍魔法也可打艾爾摩城三門 */
      if(innerBroken&&KING.alive&&dist(center,KING)<215)hit.push(KING);
    if(SOUTH_INNER_OBJ.broken&&WITCH.alive&&dist(center,WITCH)<215)hit.push(WITCH);
    if(innerBroken&&!crownDropped&&dist(center,TOWER_OBJ)<285)hit.push(TOWER_OBJ);
    if(SOUTH_INNER_OBJ.broken&&!southCrownDropped&&dist(center,SOUTH_TOWER_OBJ)<285)hit.push(SOUTH_TOWER_OBJ);
    }
    fx({type:"pillar",x:cx4,y:cy4,life:.9,color:col4}); /* 範圍魔法光柱 */
    if(u.isPlayer&&typeof edgePulse==="function")edgePulse("rgba(255,190,80,.5)",.5);
    hit.forEach(function(o){
      damage(u,o,dmg4,u.cls==="rogue"?"melee":"magic"); /* 暗影連斬可上毒/暴擊 */
      if(o.cls&&(u.cls==="prince"||u.cls==="mage"))o.slow=Math.max(o.slow,2); /* 威壓/冰霜緩速 */
    });
    
  }else{ /* BUFF 增益魔法 */
    fx({type:"pillar",x:u.x,y:u.y,life:.8,color:def.color});
    grantBuff(u,def.kind,def.dur); /* grantBuff 已全隊共享，不重複分享刷特效 */
    addFloater(u.x,u.y,def.ic+" "+def.full+"（全隊共享）",def.color,15,26);
    fx({type:"ring",x:u.x,y:u.y,r:120,life:.65,color:def.color});
    if(which===8)units.forEach(function(o){if(o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction)))heal(o,80*u.atkMul);}); /* 再生BUFF全隊共享＋全隊補血 */
    
  }
  if(u.isPlayer&&netRole==="client")netSend({t:"skill",which:which});
  return true;
}
function autoExtraSkills(u,foeNear){ /* 自動施放二十格魔法欄的強襲/範圍/BUFF，不用按 */
  if(!u||!u.alive||u.stun>0)return;
  var inCombat=foeNear||!!u.objTarget||(u.target&&u.target.alive&&dist(u,u.target)<skillReach(u,390));
  if(inCombat){
    castExtra(u,3);
    castExtra(u,4);
    if(allyMissingBuff(u,"buffAtk"))castExtra(u,5); /* 戰意 BUFF 全隊共享 */
  }
  if(u.hp<u.maxHp*.85&&allyMissingBuff(u,"buffDef"))castExtra(u,6); /* 守護 BUFF 全隊共享 */
  if((u.hp<u.maxHp*.8||units.some(function(o){return o.alive&&(o.faction===u.faction||dualAllyF(u.faction,o.faction))&&o.hp<o.maxHp*.7;}))&&allyMissingBuff(u,"buffRegen"))castExtra(u,8); /* 再生 BUFF＋幫盟友補血 */
  var travel=Math.hypot(u.tx-u.x,u.ty-u.y);
  if((travel>430||u.hp<u.maxHp*.32)&&allyMissingBuff(u,"speedBuff"))castExtra(u,7); /* 疾風 BUFF 全隊共享 */
  autoBuff10(u); /* 後六種BUFF自動輪流補齊（共十種） */
}
function usePotion(){ /* 低血自動喝藥：開場 100 瓶，冷卻 2.5 秒，魔法欄顯示剩餘數量 */
  if(!player||!player.alive||potions<=0||player.hp>=player.maxHp||(player.potCd||0)>0)return;
  potions--;player.potCd=POT_CD;castFlash.pot=performance.now();
  heal(player,Math.max(320,player.maxHp*.32)); /* 藥水回復隨生命上限放大，滿級也補得動 */updateHUD(true);
  if(potions===20||potions===5)feed("🧪 藥水剩 "+potions+" 瓶（開場 100 瓶，本輪不補充，下一輪回到 100 瓶）");
  if(netRole==="client")netSend({t:"potion"});
}

/* ================= 移動與碰撞（外城門→內城門→王座大廳路徑） ================= */
var GATE_WALL=null,INNER_WALL=null;
var _gateRectCache={key:"",rects:[]};
function resolveWalls(u){ /* 碰撞：牆＋三城門（未破的門擋路，破了的門可通行） */
var r=15,i,w,nx,ny,dx,dy,d2,d;
/* 城門矩形快取：門破狀態/階段/通行權沒變就重用，不再每人每幀建陣列與矩形物件（GC頓挫主因） */
var _gk=(dualActive()?dualSideOf(u.faction):-1)+"|"+(canPassInnerGate(u)?1:0)+"|s"+zoneOf2(u.x,u.y);
for(var gi2=0;gi2<GATE_OBJS.length;gi2++)_gk+=GATE_OBJS[gi2].broken?1:0;
for(var gi3=0;gi3<INNER_OBJS.length;gi3++)_gk+=INNER_OBJS[gi3].broken?1:0;
for(var gi4=0;gi4<SOUTH_GATES.length;gi4++)_gk+=SOUTH_GATES[gi4].broken?1:0;
_gk+="|"+Math.round(GATE_OBJS[0].x)+","+Math.round(INNER_OBJS[0].x);
if(_gateRectCache.key!==_gk){_gateRectCache.key=_gk;var gr=[];
if(!canPassCastleGate(u,0))GATE_OBJS.forEach(function(o){if(!o.broken)gr.push((o.side==="e"||o.side==="w")?{x:o.x-15,y:o.y-56,w:30,h:112}:{x:o.x-56,y:o.y-15,w:112,h:30});}); /* 北城外城門擋攻方，守方自由進出 */
if(!canPassInnerGate(u))INNER_OBJS.forEach(function(o){if(!o.broken)gr.push((o.side==="e"||o.side==="w")?{x:o.x-15,y:o.y-56,w:30,h:112}:{x:o.x-56,y:o.y-15,w:112,h:30});});
{ /* 南城艾爾摩城三門擋路：城門要打破才能進——兩個外城門未破不能進庭院、一個內城門未破不能進內城；南邊守方自由進出，已在城內的人可由內側開門出去 */
  var _z2=zoneOf2(u.x,u.y),_southOwn=canPassCastleGate(u,1);
  SOUTH_GATE_OBJS.forEach(function(o){if(!o.broken&&_z2===0&&!_southOwn)gr.push({x:o.x-15,y:o.y-56,w:30,h:112});});
  if(!SOUTH_INNER_OBJ.broken&&_z2!==2&&!_southOwn)gr.push({x:SOUTH_INNER_OBJ.x-56,y:SOUTH_INNER_OBJ.y-15,w:112,h:30});}
_gateRectCache.rects=gr;}
var gateRects=_gateRectCache.rects;
for(var pass=0;pass<2;pass++){
  var list=pass===0?WALLS:gateRects;
  var count=list.length;
  for(i=0;i<count;i++){w=list[i];
    if(u.x<w.x-r||u.x>w.x+w.w+r||u.y<w.y-r||u.y>w.y+w.h+r)continue;
    nx=clamp(u.x,w.x,w.x+w.w);ny=clamp(u.y,w.y,w.y+w.h);
    dx=u.x-nx;dy=u.y-ny;d2=dx*dx+dy*dy;
    if(d2<r*r){
      if(d2<.01){u.y=w.y+w.h+r;continue;}
      d=Math.sqrt(d2);u.x=nx+dx/d*r;u.y=ny+dy/d*r;
    }
  }
}
var _cell=OBSTACLE_GRID[Math.floor(u.x/OBSTACLE_CELL)+Math.floor(u.y/OBSTACLE_CELL)*64];
if(_cell)for(i=0;i<_cell.length;i++){var o=_cell[i];
  dx=u.x-o.x;if(dx>o.r||dx<-o.r)continue;
  dy=u.y-o.y;if(dy>o.r||dy<-o.r)continue;
  d2=dx*dx+dy*dy;
  if(d2<o.r*o.r&&d2>.0001){d=Math.sqrt(d2);u.x=o.x+dx/d*o.r;u.y=o.y+dy/d*o.r;}
}
u.x=clamp(u.x,26,WORLD.w-26);u.y=clamp(u.y,26,WORLD.h-26);
}
function waypoint(u,tx,ty){ /* 三區通行：城外(0)→外城庭院(1)→內城(2)，外城左右兩門、內城一門任一面進出；
   拿到王冠的血盟內城門自由進出（不用打破），其他血盟內城門未破只能到門前攻擊 */
var zu=zoneOf(u.x,u.y),zt=zoneOf(tx,ty),innerOpen=canPassInnerGate(u);
var zu2=zoneOf2(u.x,u.y),zt2=zoneOf2(tx,ty);
if(zu2!==zt2){ /* 南城艾爾摩城進出（與北城鏡像）：兩個外城門、一個內城門，先對齊門洞再穿門，不穿牆 */
  if(!canPassCastleGate(u,1)&&zt2>zu2){ /* 南城城門要打破才能進：門未破先到門前攻擊（自動索敵會打門），破門後再穿門；南邊守方自由進出 */
    if(zu2===0&&!southOuterBroken()){var _sg0=u.x<CX?SOUTH_GATE_OBJS[0]:SOUTH_GATE_OBJS[1];
      return{x:_sg0.x+(u.x<CX?-95:95),y:_sg0.y};}
    if(zu2===1&&zt2===2&&!SOUTH_INNER_OBJ.broken)return{x:CX,y:SOUTH_INNER_OBJ.y-95};}
  var _sg=u.x<CX?CASTLE2_GATE_W:CASTLE2_GATE_E,_sIn=_sg.x+(u.x<CX?130:-130),_sOut=_sg.x+(u.x<CX?-145:145);
  if(zu2===2){if(Math.abs(u.x-CX)>60)return{x:CX,y:4145};return{x:CX,y:3935};} /* 出內城北門到庭院 */
  if(zu2===1&&zt2===2){if(Math.abs(u.x-CX)>60)return{x:CX,y:3935};return{x:CX,y:4145};} /* 庭院進內城北門 */
  if(zu2===1&&zt2===0){if(Math.abs(u.y-CASTLE2_GATE_W.y)>60)return{x:_sIn,y:CASTLE2_GATE_W.y};return{x:_sOut,y:CASTLE2_GATE_W.y};} /* 庭院出外城左/右門 */
  if(zu2===0){if(Math.abs(u.y-CASTLE2_GATE_W.y)>60||Math.abs(u.x-_sOut)>60)return{x:_sOut,y:CASTLE2_GATE_W.y};return{x:_sIn,y:CASTLE2_GATE_W.y};} /* 城外進外城左/右門 */
}
if(zu===zt)return{x:tx,y:ty};
function passGate(inner,distOut,distIn,attacking){
  var broken=brokenGateObj(inner)||(canPassCastleGate(u,0)?(preferredGateObj(u,inner)||(inner?INNER_OBJ:GATE_OBJ)):null); /* 北邊守方自由進出，南邊攻方要破門 */
  var gt=broken||preferredGateObj(u,inner)||(inner?INNER_OBJ:GATE_OBJ);
  var ap=gateApproach(gt,distOut),front=gateApproach(gt,56),inside=gateInside(gt,distIn);
  if(attacking&&!broken){ /* 門未破：到自己那一面門前攻擊 */
    if(dist(u,ap)>110)return ap;
    var d=GATE_DIRS[gt.side],lat=clamp((u.x-gt.x)*Math.abs(d.y)+(u.y-gt.y)*Math.abs(d.x),-78,78);
    return{x:front.x+Math.abs(d.y)*lat,y:front.y+Math.abs(d.x)*lat};}
  if(dist(u,ap)>58&&dist(u,gt)>distOut-30)return ap; /* 先到門外接近點對齊門洞 */
  return inside; /* 穿過門洞進下一區 */
}
function exitGate(inner,distOut,distIn){
  var broken=brokenGateObj(inner)||(canPassCastleGate(u,0)?(preferredGateObj(u,inner)||(inner?INNER_OBJ:GATE_OBJ)):null); /* 北邊守方自由進出 */
  var gt=broken||preferredGateObj(u,inner)||(inner?INNER_OBJ:GATE_OBJ);
  if(!broken&&inner&&!innerOpen){var fr=gateInside(gt,56);return fr;} /* 內門未破退到門內側 */
  if(!broken&&!inner)return gateInside(gt,56);
  var inside=gateInside(gt,distIn),ap=gateApproach(gt,distOut);
  if(dist(u,inside)>58&&dist(u,gt)>distIn-30)return inside;
  return ap;
}
if(zu<zt){ /* 進攻：拼命往城裡衝 */
  if(zu===0)return passGate(false,145,130,!gateBroken);
  if(zu===1&&zt===2)return passGate(true,120,115,!innerOpen);
  return{x:tx,y:ty};
}
/* 撤出／回防：依序穿內城門、外城門 */
if(zu===2&&zt<2)return exitGate(true,120,115);
if(zu===1&&zt===0)return exitGate(false,145,130);
return{x:tx,y:ty};
}
function separate(u,dt,spd){ /* 電腦分散走位：與隊友保持距離不重疊擠在一起，敵人太貼也拉開一點（30人平方檢查極輕量） */
if(u.isPlayer)return;
var px=0,py=0;
for(var i=0;i<units.length;i++){var o=units[i];
if(o===u||!o.alive)continue;
var dx=u.x-o.x,dy=u.y-o.y,R=o.faction===u.faction?60:38,d2=dx*dx+dy*dy;
if(d2>R*R||d2<.01)continue;
var d=Math.sqrt(d2),w=(1-d/R)*(o.faction===u.faction?1:.55);
px+=dx/d*w;py+=dy/d*w;}
if(px||py){var pl=Math.hypot(px,py),push=Math.min(1,pl)*spd*.95;
u.x+=px/pl*push*dt;u.y+=py/pl*push*dt;u.moving=true;resolveWalls(u);}
}
function integrateMove(u,dt){ /* 移速兩倍防穿牆：單幀位移切成≤24px子步進逐段碰撞，低幀率也不穿城門城牆；位移小就一步到位不浪費效能 */
  var stepX=u.vx*dt,stepY=u.vy*dt,dist=Math.hypot(stepX,stepY);
  if(dist<=24){u.x+=stepX;u.y+=stepY;resolveWalls(u);return;}
  var n=Math.min(6,Math.ceil(dist/24));
  for(var i=0;i<n;i++){u.x+=stepX/n;u.y+=stepY/n;resolveWalls(u);}
}
function moveToward(u,tx,ty,dt,spdMul){
  var wp=waypoint(u,tx,ty);
  var dx=wp.x-u.x,dy=wp.y-u.y,d=Math.hypot(dx,dy);
  u.moving=false;
  var spd=CLASSES[u.cls].speed*(1+(u.bonusSpd||0))*(u.speedBuff>0?1.55:1)*(u.slow>0?.55:1)*(u.stealth>0?1.35:1)*(spdMul||1); /* 附加移動速度＋暗影隱身加速 */
  if(d<7){u._mvPrev=false; /* 到定點：速度平滑收停不急煞抖動，也分散站位不擠 */
    var dec=Math.exp(-8*dt);u.vx=(u.vx||0)*dec;u.vy=(u.vy||0)*dec;
    if(Math.abs(u.vx)>5||Math.abs(u.vy)>5){u.x+=u.vx*dt;u.y+=u.vy*dt;u.moving=true;resolveWalls(u);}
    separate(u,dt,spd);return Math.hypot(tx-u.x,ty-u.y)<16;}
u._roadCd=(u._roadCd||0)-dt;if(u._roadCd<=0){u._roadCd=.25;u._road=onRoad(u.x,u.y);}
if(u._road)spd*=1.5; /* 官道疾行（0.25秒快取，不每幀算八條路） */
if(phase===2&&!postSiege&&!u.retreat)spd*=1.18; /* 攻城階段各方拼命搶城：全軍加速衝城 */
if(phase===2&&!postSiege&&!u.retreat&&performance.now()<braveChargeUntil)spd*=1.28; /* 🔥 勇者衝鋒：集結後全軍再加速衝城 */
  /* 流暢走位：速度向量平滑加速/轉向，接近目標自動減速不 overshoot；轉向滑順、步頻跟實際速度連動不滑步 */
  var arrive=clamp(d/60,.55,1);
  var tvx=dx/d*spd*arrive,tvy=dy/d*spd*arrive;
  var vk=1-Math.exp(-9*dt);
  u.vx=(u.vx||0)+(tvx-(u.vx||0))*vk;
  u.vy=(u.vy||0)+(tvy-(u.vy||0))*vk;
  integrateMove(u,dt); /* 移速兩倍：子步進碰撞防穿牆 */
  u._mvPrev=true;
  var vsp=Math.hypot(u.vx,u.vy);
  flowAim(u,u.x+u.vx,u.y+u.vy,dt);
  u.walk+=dt*(4.5+vsp*.038);u.moving=vsp>14;
  separate(u,dt,spd); /* 移動中分散，不跟隊友擠成一團 */
  return Math.hypot(tx-u.x,ty-u.y)<16;
}
function lineBlocked(x1,y1,x2,y2,u){ /* u=攻擊者：王冠血盟可隔著未破的內城門攻擊（自由進出），其他血盟不行 */
  var d=Math.hypot(x2-x1,y2-y1),n=Math.max(2,Math.floor(d/18));
  for(var i=1;i<n;i++){
    var px=x1+(x2-x1)*i/n,py=y1+(y2-y1)*i/n;
    for(var j=0;j<WALLS.length;j++){var w=WALLS[j];
      if(px>w.x+2&&px<w.x+w.w-2&&py>w.y+2&&py<w.y+w.h-2)return true;}
    for(var gi=0;gi<GATE_OBJS.length;gi++){var go3=GATE_OBJS[gi],gv=(go3.side==="e"||go3.side==="w");
      if(!go3.broken&&px>go3.x-(gv?14:54)&&px<go3.x+(gv?14:54)&&py>go3.y-(gv?54:14)&&py<go3.y+(gv?54:14))return true;}
    if(!canPassInnerGate(u))for(var ii=0;ii<INNER_OBJS.length;ii++){var io3=INNER_OBJS[ii],iv=(io3.side==="e"||io3.side==="w");
      if(!io3.broken&&px>io3.x-(iv?14:54)&&px<io3.x+(iv?14:54)&&py>io3.y-(iv?54:14)&&py<io3.y+(iv?54:14))return true;}
    if(!canPassCastleGate(u,1))for(var si3=0;si3<SOUTH_GATES.length;si3++){var so3=SOUTH_GATES[si3],sv=(so3.side==="e"||so3.side==="w");
      if(!so3.broken&&px>so3.x-(sv?14:54)&&px<so3.x+(sv?14:54)&&py>so3.y-(sv?54:14)&&py<so3.y+(sv?54:14))return true;} /* 南城城門未破擋射線 */
  }
  return false;
}

/* ================= AI ================= */
function huntThink(u){
  /* 自動打怪殺人（2026-12-29）：電腦與「自動模式的玩家」都主動索敵——
     怪物與敵對血盟一起比距離、鎖定最近的一個並主動追上去打（含近戰君主/騎士/黑暗妖精），
     不再只打貼身的；索敵範圍內沒目標時，前往最近還有怪的獵場找怪打。
     手動模式玩家維持原本方式：自己走位、敵人到旁邊才開打。 */
  var botH=isBotUnit(u)||(u.isPlayer&&autoMode); /* 自動功能：玩家跟電腦一樣自己打怪殺人 */
  var meleeH=isMelee(u),searchR=botH?1150:(meleeH?CLASSES[u.cls].range:360); /* 自動主動索敵1150：看到怪/敵人就自己追上去打 */
  var best=null,bd=searchR,bd2=searchR*searchR;
  for(var mi2=0;mi2<monsters.length;mi2++){var m2=monsters[mi2];
    if(!m2.alive)continue;
    var dx2=m2.x-u.x,dy2=m2.y-u.y,d22=dx2*dx2+dy2*dy2;
    if(!m2.isBoss&&m2.lv>(u.level||1)+30&&d22>380*380)continue; /* 怪物1～100級：不主動遠追高自己30級以上的怪，貼身照打 */
    if(d22<bd2){bd2=d22;best=m2;}}
  if(best)bd=Math.sqrt(bd2);
  if(!safeOf(u))for(var ui2=0;ui2<units.length;ui2++){var o2=units[ui2];
    if(!o2.alive||!dualEnemyF(u.faction,o2.faction)||safeOf(o2)||!canSeeUnit(u,o2))continue;
    var dx3=o2.x-u.x,dy3=o2.y-u.y,d23=dx3*dx3+dy3*dy3;
    if(d23<bd2){bd2=d23;bd=Math.sqrt(d23);best=o2;}}
  var boss=getBoss(); /* BOSS 出現：各血盟組隊圍攻（血太低先不去送頭） */
  if((botH||!meleeH)&&boss&&boss.alive&&!u.retreat&&u.hp>u.maxHp*.3){ /* 電腦近戰也主動圍攻BOSS；玩家近戰移到旁邊才打 */
    var bdBoss=dist(u,boss);
    if(bdBoss<900){best=boss;bd=bdBoss;u.lootTarget=null;} /* 靠近BOSS才圍攻 */
  }
  u.target=best;u.guardTarget=null;u.objTarget=null;
if(best&&(botH||!meleeH)){u.tx=best.x;u.ty=best.y;} /* 電腦鎖定就主動追上去打怪/打人；玩家近戰照常前往獵場、敵人到旁邊才開打 */
  else{
    /* 沒鎖到目標：前往最近「還有活怪」的獵場找怪打（怪死光的獵場不站著發呆），都沒怪才去最近獵場等重生 */
    var z=null,zd=1e18,zAny=null,zdAny=1e18;
    for(var hzi=0;hzi<HUNT_ZONES.length;hzi++){var hz=HUNT_ZONES[hzi];
      var hdx=u.x-hz.x,hdy=u.y-hz.y,hd2=hdx*hdx+hdy*hdy;
      if(hd2<zdAny){zdAny=hd2;zAny=hz;}
      if(hd2<zd){var hasMob=false,hr=(hz.r||300)+170;
        for(var hmi=0;hmi<monsters.length;hmi++){var hm=monsters[hmi];
          if(!hm.alive)continue;var mdx=hm.x-hz.x,mdy=hm.y-hz.y;
          if(mdx*mdx+mdy*mdy<hr*hr){hasMob=true;break;}}
        if(hasMob){zd=hd2;z=hz;}}}
    if(!z)z=zAny;
    u.tx=z.x+Math.cos(u.slot*2.4+u.faction)*178; /* 練功分散站位：獵場內各自散開不擠 */
u.ty=z.y+Math.sin(u.slot*2.4+u.faction)*138;
}
/* 自動撿裝備：附近有比身上更好的同血盟掉落，先跑去撿起穿上（移動途中敵人進射程照樣自動攻擊） */
if(!u.retreat&&!(best&&best.isBoss)&&!(botH&&best&&bd<460)){ /* 圍攻 BOSS／電腦正在打怪打人時不分心撿裝備，打完再撿 */
if(u.lootTarget&&drops.indexOf(u.lootTarget)<0)u.lootTarget=null;
if(!u.lootTarget)u.lootTarget=findLootFor(u);
if(u.lootTarget){u.tx=u.lootTarget.x;u.ty=u.lootTarget.y;}
}
var allyHurt=units.some(function(o){if(!o.alive||(o.faction!==u.faction&&!dualAllyF(u.faction,o.faction))||o.hp>=o.maxHp*.72)return false;var dx=o.x-u.x,dy=o.y-u.y;return dx*dx+dy*dy<96100;}); /* 盟友受傷就觸發補血技能 */
if(best&&bd<skillReach(u,360))castSkill(u,1); /* 黑暗妖精接近敵人自動暗影隱身 */
  if(u.cls==="rogue"){if(best&&bd<skillReach(u,400))castSkill(u,2);} /* 黑暗妖精自動開毒刃 */
  else if((allyHurt||u.hp<u.maxHp*.45))castSkill(u,2);
  if(u.cls==="elf"&&u.hp<u.maxHp*.35)castSkill(u,2);
  autoExtraSkills(u,!!(best&&bd<skillReach(u,400))); /* 二十格魔法欄：強襲/範圍/BUFF 自動施放 */
  autoLearnedSkills(u,!!(best&&bd<skillReach(u,430))); /* 商店學的新技能自動施放 */
}

/* ===== 💨 殘血會跑：電腦血剩三分之一（≤33%）才逃跑，玩家半血（50%）撤退 =====
   電腦不再半血就跑，打到剩三分之一才逃：不戀戰、不打城門、不撿裝備，
   加速往自己村莊／主村／王座方向跑、邊跑邊補血（治癒技能＋撤退回血），
   血量回到 72% 才回頭再戰（遲滯不來回抖）；極低血（<16%）直接回捲滿血。
   玩家維持半血自動撤退＋自動喝藥，手動移動（搖桿/WASD/點地）隨時接管；君主摸王冠中不跑。 */
var FLEE_HP=.5,FLEE_HP_AI=1/3,FLEE_EXIT=.72;
function nearestThreat(u){
  var best=null,bd=950,bd2=950*950;
  function consider(o){if(!o||!o.alive)return;var dx=o.x-u.x,dy=o.y-u.y,d2=dx*dx+dy*dy;
    if(d2<bd2){bd2=d2;best=o;}}
  for(var i=0;i<units.length;i++){var o=units[i];
    if(o.alive&&dualEnemyF(u.faction,o.faction)&&!safeOf(o)&&canSeeUnit(u,o))consider(o);}
  if(isHuntPhase()&&!dualActive())for(var j=0;j<monsters.length;j++)consider(monsters[j]);
  else if(!dualActive()){
    if(crownHolder!==u.faction){consider(KING);consider(WITCH);
      for(var g=0;g<WALL_GUARDS.length;g++)consider(WALL_GUARDS[g]);}
  }
  if(best)bd=Math.sqrt(bd2);
  return best?{o:best,d:bd}:null;
}
function fleeSafePoint(u){
  if(dualActive())return dualRallyPos(u); /* 雙城殘血退回自己城堡前回復（城前回復光環） */
  if(crownHolder===u.faction)return{x:THRONE.x+(u.slot-2)*46,y:KING_HOME.y+64}; /* 守城方退回王座大廳 */
  if(canMainRespawn(u.faction)){var _hp=clanHousePlot(u.faction);return{x:(_hp?_hp.x:MAIN_VILLAGE.x)+(u.slot-1)*40,y:(_hp?_hp.y+96:MAIN_VILLAGE.y+86)};}
  var sp=FACTIONS[u.faction].spawn;
  return{x:sp.x+(u.slot-2)*44,y:sp.y+(u.slot%2?42:-10)};
}
function fleeThink(u){ /* 回傳 true=本輪 AI 由撤退接管 */
  if(!u.alive){u.fleeing=false;return false;}
  if(u.isPlayer&&(u._manualPrev||!autoMode)){u.fleeing=false;return false;} /* 手動接管/手動模式：不強制跑 */
  var frac=u.maxHp>0?u.hp/u.maxHp:1;
  if(u.fleeing){
    if(frac>=FLEE_EXIT||inSafe(u.x,u.y)){u.fleeing=false;
      if(u.isPlayer&&joined)feed("💚 血量回到 "+Math.round(frac*100)+"% — 撤退結束，回頭再戰！");
      return false;}
  }else{
    var fleeHp=(u.isPlayer||u.human)?FLEE_HP:FLEE_HP_AI; /* 電腦血剩三分之一才逃跑，玩家半血撤退 */
    if(frac>fleeHp||inSafe(u.x,u.y))return false;
    if(u.channel>0)return false; /* 摸王冠中不跑 */
    if(u.cls==="prince"&&crownDropped&&crownHolder<0&&dist(u,CROWN)<280)return false; /* 君主快摸到王冠不跑 */
    u.fleeing=true;u.retreat=false;
    addFloater(u.x,u.y,u.isPlayer?"💨 半血撤退！":"💨 血剩三分之一，逃跑！","#a7f3d0",15,40);
    if(u.bubbleT<=0){u.bubble=u.isPlayer?"半血了，先撤退回血！":"血剩三分之一了，先逃跑回血！";u.bubbleT=3.2;u.bubbleKind="general";}
    if(u.isPlayer&&joined)feed("💨 半血撤退：血量剩 "+Math.round(frac*100)+"% — 自動往安全區跑、邊跑邊喝藥補血，回到 72% 再回頭打（手動移動可隨時接管）");
  }
  /* 極低血：電腦直接回捲瞬間滿血，玩家提示按回捲 */
  if(frac<.16&&!u.isPlayer&&(u.recallCd||0)<=0){u.fleeing=false;recallToVillage(u);return true;}
  u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;
  var th=nearestThreat(u),safe=fleeSafePoint(u);
  var ax=0,ay=0;
  if(th&&th.d>1){ax+=(u.x-th.o.x)/th.d*1.3;ay+=(u.y-th.o.y)/th.d*1.3;} /* 先遠離威脅 */
  var sx=safe.x-u.x,sy=safe.y-u.y,sd=Math.hypot(sx,sy)||1;
  ax+=sx/sd;ay+=sy/sd; /* 再往安全區 */
  var al=Math.hypot(ax,ay)||1;
  u.tx=clamp(u.x+ax/al*480,50,WORLD.w-50);
  u.ty=clamp(u.y+ay/al*480,50,WORLD.h-50);
  if(sd<170){u.tx=safe.x;u.ty=safe.y;} /* 快到安全區就直奔進去補滿 */
  /* 邊跑邊補：治癒技能＋再生/疾風 BUFF（不攻擊） */
  if(u.cls!=="rogue")castSkill(u,2);
  autoExtraSkills(u,false);
  return true;
}
function aiThink(u){
if(fleeThink(u))return;
if(dualActive()){dualThink(u);return;} /* 雙城對戰：照陣營互打，不走打怪/攻城 AI */ /* 💨 殘血會跑：電腦剩三分之一逃跑、玩家半血撤退 */
if(!u.isPlayer&&phase===2&&u.hp<u.maxHp*.55&&performance.now()>(u.dollCdUntil||0)&&fixedChance(u,"doll",.008))applyDoll(u,(u.dollForm==null?-1:u.dollForm)+1,true); /* 電腦攻城也會變身卡 */
/* 回村瞬間滿血：電腦低血自動回村（傳送回自己血盟村莊），補好短暫停留就再出戰；
   攻城拼命搶城，只在很低血才回村；守城方與 反王肯恩已倒下衝王冠的君主不退 */
if(u.retreat){
var exitHp=(phase===2&&!postSiege)?(u.cls==="prince"?.55:.62):(u.cls==="prince"?.68:.80);
if(u.hp>u.maxHp*exitHp)u.retreat=false;
else if(crownHolder===u.faction&&(u.recallCd||0)<=0&&u.hp<u.maxHp*.3){u.retreat=false;recallToVillage(u);return;} /* 守城方退回王座等回捲冷卻好，立刻回城滿血 */
else{u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;
if(crownHolder===u.faction){u.tx=THRONE.x+(u.slot-2)*46;u.ty=KING_HOME.y+40;} /* 守城方低血退回王座大廳 */
else if(canMainRespawn(u.faction)){var _hp2=clanHousePlot(u.faction);u.tx=(_hp2?_hp2.x:MAIN_VILLAGE.x)+(u.slot-1)*40;u.ty=(_hp2?_hp2.y+96:MAIN_VILLAGE.y+86)+(u.slot%2?40:-8);} /* 有盟屋低血退回主村回血 */
else{var rsp=FACTIONS[u.faction].spawn;
u.tx=rsp.x+(u.slot-2)*44;u.ty=rsp.y+(u.slot%2?42:-10);}return;}
}else if(!u.isPlayer&&!inSafe(u.x,u.y)&&
!(u.cls==="prince"&&phase===2&&innerBroken&&!KING.alive)){
var lowHp=((phase===2&&!postSiege)?(innerBroken&&KING.alive&&zoneOf(u.x,u.y)===2?.10:u.cls==="prince"?.13:.19):(u.cls==="prince"?.15:.22))+(u.cls==="rogue"?.05:0); /* 黑暗妖精血低，提早回村 */ /* 王座大廳拼命打王，極低血才回村 */
if(u.hp<u.maxHp*lowHp){
if((u.recallCd||0)<=0){recallToVillage(u);return;} /* 低血回村選項：電腦也會用 */
if(isHuntPhase()||u.hp<u.maxHp*.08){ /* 回捲冷卻中：走回村莊（買盟屋後攻城走回亞丁城鎮；守城方退回王座大廳） */
u.retreat=true;u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;
if(crownHolder===u.faction){u.tx=THRONE.x;u.ty=KING_HOME.y+40;}
else if(canMainRespawn(u.faction)){var _hp3=clanHousePlot(u.faction);u.tx=_hp3?_hp3.x:MAIN_VILLAGE.x;u.ty=_hp3?_hp3.y+96:MAIN_VILLAGE.y+86;}
else{var rsp2=FACTIONS[u.faction].spawn;u.tx=rsp2.x;u.ty=rsp2.y;}return;}
}
}
if(isHuntPhase()){huntThink(u);return;}
u.lootTarget=null; /* 攻城階段拼命搶城：不打怪、不閒逛、不分心撿裝備（走過掉落仍會自動撿穿／強化） */
var myPrince=princeOf(u.faction);
var defending=crownHolder===u.faction;
var botS=isBotUnit(u)||(u.isPlayer&&autoMode); /* 自動功能：玩家攻城也自己打人 */
var best=null,bd=botS?(defending?780:600):(isMelee(u)?CLASSES[u.cls].range:Math.max(defending?640:(innerBroken&&KING.alive?280:420),CLASSES[u.cls].range)),bd2=bd*bd,uz2=zoneOf(u.x,u.y); /* 電腦與自動模式玩家會自己打人：攻城時主動索敵600內敵人追上去打、守城780反撲；手動玩家近戰只打旁邊的敵人 */
for(var ai=0;ai<units.length;ai++){var o=units[ai];
if(!o.alive||!dualEnemyF(u.faction,o.faction))continue;
var adx=o.x-u.x,ady=o.y-u.y,ad2=adx*adx+ady*ady;
if(ad2>=bd2)continue;
if(safeOf(o)||!canSeeUnit(u,o))continue;
if(defending&&!inCastle(o.x,o.y)&&dist(o,GATE)>240)continue; /* 守城反撲到城門前，不追太遠 */
if(!zonesOpen(uz2,zoneOf(o.x,o.y),u))continue; /* 城門未破不能隔門打內外 */
if(ad2>CLASSES[u.cls].range*CLASSES[u.cls].range&&lineBlocked(u.x,u.y,o.x,o.y,u))continue;
bd2=ad2;best=o;
}
var crownT2=crownPrinceTarget(u,(botS||!isMelee(u))?760:CLASSES[u.cls].range); /* 電腦主動追擊持冠君主；玩家近戰移到旁邊才鎖定 */ /* 打破中庭守護塔掉皇冠即可奪冠，不需殺君主：攻擊方優先獵殺他，不戀戰其他成員 */
if(crownT2)best=crownT2;
u.target=best;
/* 兩城弓手與城堡警衛：在射程附近時列入攻擊目標（守方不打自己城守軍） */
u.guardTarget=null;
{
var bg=null,bd2=CLASSES[u.cls].range+70;
WALL_GUARDS.forEach(function(g){
if(!canAttackGuard(u,g))return;
var d=dist(u,g);
if(d<bd2&&(!best||d<dist(u,best))){bd2=d;bg=g;}
});
u.guardTarget=bg;
}
/* 攻城目標依序：外城門→內城門→反王肯恩→守護塔（王冠掉落）→王座王冠（守城方不打自己城防） */
u.objTarget=null;
if(!defending){
if(gateBroken&&zoneOf(u.x,u.y)===1&&nearestGateObj(u,true)&&
dist(u,nearestGateObj(u,true))<=Math.min(CLASSES[u.cls].range+190,340))u.objTarget=nearestGateObj(u,true);
else if(gateBroken&&innerBroken&&!crownDropped&&zoneOf(u.x,u.y)===2&&
dist(u,TOWER_OBJ)<=CLASSES[u.cls].range+260)u.objTarget=TOWER_OBJ; /* 進中庭全軍打守護塔，打破掉皇冠可奪，不需再殺君主 */
else if(SOUTH_INNER_OBJ.broken&&!southCrownDropped&&zoneOf2(u.x,u.y)===2&&
dist(u,SOUTH_TOWER_OBJ)<=CLASSES[u.cls].range+260)u.objTarget=SOUTH_TOWER_OBJ; /* 闖入南城內城打守護塔掉王冠 */
else if(WITCH.alive&&(u.cls==="mage"||u.cls==="elf")&&
zoneOf2(u.x,u.y)===2&&dist(u,WITCH)<=CLASSES[u.cls].range+210)u.objTarget=WITCH; /* 闖入南城內城的遠程集火魔女賽尼斯 */
else if(gateBroken&&innerBroken&&KING.alive&&(zoneOf(u.x,u.y)===2||dist(u,KING)<400)&&
dist(u,KING)<=CLASSES[u.cls].range+210)u.objTarget=KING;
}
var ang=(u.slot/teamSize(u.faction))*Math.PI*2;
var holderPrince=crownHolder>=0?princeOf(crownHolder):null;
if(u.cls==="prince"){
if(defending){u.tx=THRONE.x+Math.cos(ang)*52;u.ty=KING_HOME.y+26;} /* 持冠君主鎮守王座下，成員在亞丁城裡重生、內城門自由進出 */
else if(!gateBroken){var pg=preferredGateObj(u,false)||GATE_OBJ,pap=gateApproach(pg,72);u.tx=pap.x;u.ty=pap.y;} /* 君主分攻外城左右城門 */
else if(!innerBroken){var pig=preferredGateObj(u,true)||INNER_OBJ,piap=gateApproach(pig,72);u.tx=piap.x;u.ty=piap.y;} /* 再分攻內城左右城門 */
else if(!crownDropped){var pa2=(u.faction-4.5)*.42;u.tx=GUARD_TOWER.x+Math.sin(pa2)*128;u.ty=GUARD_TOWER.y+Math.cos(pa2)*128;} /* 君主圍攻中庭守護塔，打破掉皇冠直接奪冠 */
else{u.tx=CROWN.x+(u.faction%5-2)*36;u.ty=CROWN.y+118;} /* 皇冠掉在正中央：直衝摸皇冠 */
}else if(defending){
/* 守城佈防：外城門內、內城門兩側、庭院反撲、王座兩側，敵人進來就拼命防守 */
var spots=GATE_OBJS.map(function(gt){return gateInside(gt,128);})
.concat(INNER_OBJS.map(function(gt){return gateInside(gt,108);}))
.concat([{x:THRONE.x-212,y:THRONE.y+60},{x:THRONE.x+212,y:THRONE.y+60}]); /* 守城分散佈防外城左右兩門、內城一門與王座 */
var sp2=spots[(u.slot-1+spots.length)%spots.length];u.tx=sp2.x;u.ty=sp2.y;
}else{
/* 進攻方全軍壓向當前目標，不等君主、不閒逛；騎士在前、魔法師妖精在後；
   王冠已被拿走時全軍壓向持冠君主（只有殺死他才能奪冠，城門未破先破門） */
var objPt=!gateBroken?gateApproach(preferredGateObj(u,false)||GATE_OBJ,78): /* 不需殺君主：已奪冠也照外城左／右門→內城門→中庭守護塔順序再奪冠 */
!innerBroken?gateApproach(preferredGateObj(u,true)||INNER_OBJ,78):
!crownDropped?{x:GUARD_TOWER.x,y:GUARD_TOWER.y+150}:{x:CROWN.x,y:CROWN.y+118};
if(innerBroken&&!crownDropped){ /* 全軍分散包圍中庭守護塔，打破掉皇冠直接奪冠（塔身半徑大，站位拉開） */
u.tx=GUARD_TOWER.x+Math.cos(ang)*(u.cls==="knight"?132:u.cls==="rogue"?128:292);
u.ty=GUARD_TOWER.y+Math.sin(ang)*(u.cls==="knight"?132:u.cls==="rogue"?128:252);
}else if(myPrince&&myPrince.alive&&dist(myPrince,objPt)<760){
var front=u.cls==="knight"?108:u.cls==="rogue"?22:-88; /* 黑暗妖精側翼切入 */
var pa=Math.atan2(objPt.y-myPrince.y,objPt.x-myPrince.x);
var side=(u.slot-2)*48; /* 護衛君主橫向分散隊形不擠 */
u.tx=myPrince.x+Math.cos(pa)*front-Math.sin(pa)*side;
u.ty=myPrince.y+Math.sin(pa)*front+Math.cos(pa)*side;
}else{
u.tx=objPt.x+Math.cos(ang)*(u.cls==="knight"?132:222); /* 攻城分散包圍目標 */
u.ty=objPt.y+Math.sin(ang)*108+(u.cls==="knight"?0:58);
}
}
var foeR=skillReach(u,340); /* 近戰旁邊有敵人才算交戰；魔法師1.5倍/妖精2倍射程內算交戰 */
var foesNear=units.some(function(o){if(!o.alive||!dualEnemyF(u.faction,o.faction)||safeOf(o)||!canSeeUnit(u,o))return false;var dx=o.x-u.x,dy=o.y-u.y;return dx*dx+dy*dy<foeR*foeR;});
var allyHurt=units.some(function(o){if(!o.alive||(o.faction!==u.faction&&!dualAllyF(u.faction,o.faction))||o.hp>=o.maxHp*.72)return false;var dx=o.x-u.x,dy=o.y-u.y;return dx*dx+dy*dy<96100;}); /* 盟友受傷就觸發補血技能 */
if((foesNear||u.objTarget))castSkill(u,1); /* 黑暗妖精攻城自動暗影隱身切入 */
if(u.cls==="rogue"){if((foesNear||u.objTarget))castSkill(u,2);} /* 黑暗妖精自動毒刃 */
else if((allyHurt||u.hp<u.maxHp*.45))castSkill(u,2);
if(u.cls==="elf"&&u.hp<u.maxHp*.35)castSkill(u,2);
autoExtraSkills(u,foesNear||!!u.objTarget); /* 二十格魔法欄：強襲/範圍/BUFF 自動施放 */
autoLearnedSkills(u,foesNear||!!u.objTarget); /* 商店學的新技能自動施放 */
}
function gateInRange(u){ /* 靠近外城門才主動打：最近未破外門在340內才鎖定（雙城南邊軍打北城外城門） */
  if(phase!==2||zoneOf(u.x,u.y)!==0||inSafe(u.x,u.y))return false;
  if(dualActive()?dualSideOf(u.faction)!==1:crownHolder===u.faction)return false;
  var o=nearestGateObj(u,false);u._gateObj=o;
  return !!o&&dist(u,o)<=Math.min(CLASSES[u.cls].range+30,340);
}
function innerInRange(u){
  if(phase!==2||!gateBroken||zoneOf(u.x,u.y)!==1||inSafe(u.x,u.y))return false;
  if(dualActive()?dualSideOf(u.faction)!==1:crownHolder===u.faction)return false;
  var o=nearestGateObj(u,true);u._innerObj=o;
  return !!o&&dist(u,o)<=Math.min(CLASSES[u.cls].range+30,340);
}
function southGateInRange(u){ /* 南城城門要打破才能進：靠近未破外城門/內城門自動攻擊（雙城只有北邊軍） */
  if(phase!==2||inSafe(u.x,u.y))return false;
  if(dualActive()&&dualSideOf(u.faction)!==0)return false;
  var z2=zoneOf2(u.x,u.y),list=z2===0?SOUTH_GATE_OBJS:z2===1?[SOUTH_INNER_OBJ]:[];
  var best=null,bd=1e18;
  list.forEach(function(o){if(!o.broken){var d=dist(u,o);if(d<bd){bd=d;best=o;}}});
  u._southGateObj=best;
  return !!best&&bd<=Math.min(CLASSES[u.cls].range+30,340);
}
function attackObjective(u,obj){ /* 自動攻擊外城門／內城門／反王肯恩／守護塔 */
if(u.isPlayer&&netRole==="client")netSend({t:"atk"});
var c=CLASSES[u.cls];
u.face=Math.atan2(obj.y-u.y,obj.x-u.x);u.dir=obj.x<u.x?-1:1;
if(u.atkTimer>0)return;
if(obj.isKing||obj.isWitch){basicAttack(u,obj);return;}
u.atkTimer=c.atkCd/((1+(u.bonusAspd||0))*(u.bAtkSpd>0?1.3:1)); /* ⚡疾攻：攻擊速度+30% */flowSwing(u,"atk"); /* 附加攻擊速度生效，破門也三段連招 */
if(u.isPlayer)castFlash.atk=performance.now();
var dmg=c.dmg*(u.atkMul||1)*(u.buffAtk>0?1.35:1)*1.35; /* 拼命破門：對城門傷害加成 */
if(u.cls==="mage")fireProjectile(u,obj,dmg,"bolt",0);
else if(u.cls==="elf")fireProjectile(u,obj,dmg,"arrow",0);
  else if(u.cls==="rogue"){slashFx(u);damage(u,obj,dmg*.62,"melee");damage(u,obj,dmg*.62,"melee");slashFx(u);} /* 雙刀破門連斬 */
  else{damage(u,obj,dmg,"melee");slashFx(u);}
}
function attackGate(u){var o=u._gateObj||nearestGateObj(u,false);if(o)attackObjective(u,o);}
function updateWallGuards(dt){ /* 兩城弓手射擊＋城堡警衛追打：攻城與雙城對戰都守城，打怪階段站崗不攻擊 */
  if(phase!==2)return;
  var clientOnly=(typeof netRole!=="undefined"&&netRole==="client"); /* 連線客戶端只顯示房主同步的警衛位置/血量，不自己模擬攻擊 */
  WALL_GUARDS.forEach(function(g){
    g.flash-=dt;g.atkTimer-=dt;if(g.swing>0)g.swing-=dt;
    g.faction=guardOwnerFaction(g);
    if(g.alive)tickPoison(g,dt);
    if(!g.alive){
      g.moving=false;
      if(!clientOnly){g.respawn-=dt;
        if(g.respawn<=0){
          g.alive=true;g.hp=g.maxHp;g.x=g.homeX;g.y=g.homeY;g.vx=0;g.vy=0;g.target=null;
          burst(g.x,g.y-40,"#ffd75e",18,140,{vz:130});
          feed((g.kind==="guard"?"🛡️ ":"🏹 ")+g.name+"已回崗位重生（"+(g.castle?"南城艾爾摩城":"北城亞丁城")+"城牆八名弓手、城內八名城堡警衛）");
        }}
      return;
    }
    if(clientOnly)return;
    var isMeleeGuard=g.kind==="guard";
    var best=null,bd=isMeleeGuard?560:355;
    units.forEach(function(o){
      if(!o.alive||safeOf(o)||!canSeeUnit(g,o))return;
      if(!guardEnemyOf(g,o.faction))return; /* 只打敵邊/闖入者，不打守方 */
      if(!guardReachable(o,g))return; /* 城門未破不隔門打 */
      var d=dist(g,o);
      if(isMeleeGuard&&Math.hypot(o.x-g.homeX,o.y-g.homeY)>680)return; /* 警衛守崗位附近，不追太遠離城 */
      if(d<bd){bd=d;best=o;}
    });
    if(!isMeleeGuard)SIEGE_CARS.forEach(function(car){ /* 北城弓手集火攻城車：車比人近就先射車 */
      if(!car.alive||g.castle||crownHolder>=0)return;
      if(!guardReachable(car,g))return;
      var d2=dist(g,car);
      if(d2<bd){bd=d2;best=car;}
    });
    g.target=best;
    if(best){
      g.dir=best.x<g.x?-1:1;g.face=Math.atan2(best.y-g.y,best.x-g.x);
      if(isMeleeGuard){
        if(bd>88){moveToward(g,best.x,best.y,dt,1.05);} /* 城堡警衛主動追上去打人 */
        else{g.moving=false;
          if(g.atkTimer<=0){g.atkTimer=.62;g.swing=.36;g.swingDur=.36;g.swingCombo=((g.swingCombo||0)+1)%3;
            flowSwing(g,"atk");slashFx(g);
            damage(g,best,Math.round(30*fieldDmgScale()*(1+(WORLD_POWER-1)*.85)),"melee");}}
      }else if(g.atkTimer<=0){
        g.atkTimer=1.15;g.swing=.36;g.swingDur=.36;g.swingCombo=((g.swingCombo||0)+1)%3;
        fireProjectile({x:g.x,y:g.y,faction:g.faction,name:g.name},best,Math.round(14*fieldDmgScale()*(1+(WORLD_POWER-1)*.85)),"arrow",0); /* 弓手射擊闖入者與攻城車 */
      }
    }else if(isMeleeGuard){
      if(Math.hypot(g.homeX-g.x,g.homeY-g.y)>26)moveToward(g,g.homeX,g.homeY,dt,.95); /* 無敵人回崗位 */
      else{g.moving=false;g.face=g.castle?-Math.PI/2:Math.PI/2;}
    }
  });
}
function updateUnit(u,dt){
  u.moving=false;
  if(!u.alive){
    u.respawn-=dt;
    if(u.respawn<=0){
      var f=FACTIONS[u.faction];
      u.alive=true;u.stun=0;u.retreat=false;u.fleeing=false;u.vx=0;u.vy=0;u.lungeX=0;u.lungeY=0;u.swing=0;u.castT=0;
      var rp2=respawnPlace(u); /* 拿到王冠的血盟在亞丁城裡重生；買盟屋攻城在亞丁城鎮；其餘回自己村莊 */
      if(rp2==="castle"){
        var cp2=castleRespawnPos(u);u.x=cp2.x+rand(-18,18);u.y=cp2.y+rand(-12,12);
        villageFullRestore(u,"👑 亞丁城王座大廳重生 · 瞬間滿血滿魔");
      }else if(rp2==="dual"){ /* 雙城對戰：回自己那邊城堡前重生再戰 */
        var drp=dualRallyPos(u);u.x=drp.x;u.y=drp.y;
        villageFullRestore(u,"🏰 "+dualCastleName(dualSideOf(u.faction))+"前重生 · 瞬間滿血滿魔");
      }else if(rp2==="main"){ /* 買盟屋後攻城死亡在地圖正中央主村亞丁城鎮復活（中立安全區，有商店NPC與盟屋） */
        u.x=MAIN_VILLAGE.x+rand(-120,120);u.y=MAIN_VILLAGE.y+86+rand(-40,40);
        villageFullRestore(u,"✨ 亞丁城鎮復活 · 瞬間滿血滿魔");
      }else{ /* 打怪階段、或攻城但血盟還沒買盟屋：回自己血盟村莊復活 */
        u.x=f.spawn.x+rand(-76,76);u.y=f.spawn.y+rand(-46,46);
        villageFullRestore(u,"✨ 村莊復活 · 瞬間滿血滿魔");
      }
      if(u.isPlayer){feed((phase===1?"✨ 你在"+VILLAGES[u.faction].name+"（自己血盟村莊）復活 — 出村打怪升級、圍攻 BOSS（野外 PK 區，小心敵人）！"
        :rp2==="castle"?"👑 你在亞丁城王座大廳重生（你的血盟持有王冠）— 內城門自由進出，守住持冠君主，敵人打破中庭守護塔掉皇冠即可奪冠，不需殺君主！"
        :rp2==="dual"?"🏰 你在"+dualCastleName(dualSideOf(u.faction))+"前重生 — 跟盟友一起再攻"+dualCastleName(1-dualSideOf(u.faction))+"！"
        :rp2==="main"?"✨ 你在地圖正中央主村亞丁城鎮復活（血盟已買盟屋）— 村裡商店只有抽獎箱，出村往北拼命搶城：破外城門、破內城門、打破中庭守護塔掉皇冠奪冠！"
        :"✨ 你在"+VILLAGES[u.faction].name+"（自己血盟村莊）復活 — 血盟還沒買盟屋，攻城死亡仍回自己村莊；全盟總金幣達8000會自動買盟屋，之後攻城改在亞丁城鎮復活，沿官道拼命搶城！")+"生命與魔力已瞬間補滿，🧪藥水剩 "+potions+" 瓶，🪙金幣 "+(u.gold||0));
}
      else if(running&&fixed01()<.3)aiShout(u,pickLine(SHOUT_RESPAWN),u.faction===(player?player.faction:-1)?"clan":"all");
    }
    return;
  }
  u.atkTimer-=dt;u.s1Cd-=dt;u.s2Cd-=dt;u.s3Cd-=dt;u.s4Cd-=dt;u.s5Cd-=dt;u.s6Cd-=dt;u.s7Cd-=dt;u.s8Cd-=dt;
  u.stun-=dt;u.slow-=dt;u.recallCd=Math.max(0,(u.recallCd||0)-dt);u.potCd=Math.max(0,(u.potCd||0)-dt);
  u.flash-=dt;
  for(var _bi=0;_bi<BUFF_ALL_FIELDS.length;_bi++){var _bf2=BUFF_ALL_FIELDS[_bi];if(u[_bf2]>0)u[_bf2]-=dt;} /* 十種BUFF合併效果倒數 */
  if(u.buffCastT>0)u.buffCastT-=dt;
  u.stealth=Math.max(0,(u.stealth||0)-dt);u.poisonBlade=Math.max(0,(u.poisonBlade||0)-dt);
  tickPoison(u,dt);if(!u.alive)return; /* 中毒掉血可能陣亡 */
  if(u.skillCds)for(var skId in u.skillCds)u.skillCds[skId]-=dt; /* 已學技能冷卻 */
  if(u.learnedGcd>0)u.learnedGcd-=dt; /* 已學魔法全域冷卻（防30人同放卡頓/吵） */
  /* 盟屋範圍：成員在自己盟屋附近回血回魔更快 */
  if(clanHouseCount(u.faction)>0&&(u.hp<u.maxHp||u.mp<u.maxMp)){
    for(var pli=0;pli<CLAN_PLOTS.length;pli++){var pl2=CLAN_PLOTS[pli];
      if(pl2.faction===u.faction&&plotOwned(pl2)&&dist(u,pl2)<195){
        u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.09*dt);
        u.mp=Math.min(u.maxMp,u.mp+u.maxMp*.14*dt);
        if(u.isPlayer&&fixed01()<dt*1.6){burst(u.x,u.y,"#ffd75e",4,50,{vz:110,r:3.4});
          addFloater(u.x,u.y,"🏠 盟屋快速回復","#ffd75e",13);}
        break;
      }
    }
  }
  if(u.buffRegen>0&&u.hp<u.maxHp){u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.022*dt); /* 再生 BUFF 持續回血 */
    if(u.isPlayer&&fixed01()<dt*2.2)burst(u.x,u.y,"#2e7a44",3,44,{vz:105,r:3.2});}
  if(u.swing>0)u.swing-=dt;
  if(u.castT>0)u.castT-=dt;
  if(u.lungeX||u.lungeY){ /* 踏步前衝：速度衰減推動，動作與位移連貫不瞬移 */
    u.x+=u.lungeX*dt;u.y+=u.lungeY*dt;
    var ldec=Math.exp(-7*dt);u.lungeX*=ldec;u.lungeY*=ldec;
    if(Math.abs(u.lungeX)<2)u.lungeX=0;if(Math.abs(u.lungeY)<2)u.lungeY=0;
    resolveWalls(u);}
  u.mp=Math.min(u.maxMp,u.mp+dt*(4.6+(u.bMpRegen>0?9+u.maxMp*.02:0))); /* 🔮魔力湧泉：回魔加速 */
  u.hp=Math.min(u.maxHp,u.hp+dt*1.7);
  if(u.fleeing&&u.alive)u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.016*dt); /* 💨 撤退回血：邊跑邊補，回到72%再戰，不會永遠回不來 */
  if(u.bubbleT>0)u.bubbleT-=dt;
  /* 回村瞬間滿血：走進自己血盟村莊的那一刻生命與魔力立即補滿（電腦回村冷卻中走回村也算） */
  var ownVillage=inOwnVillage(u);
  if(ownVillage&&!u.wasInOwnVillage&&(u.hp<u.maxHp||u.mp<u.maxMp)){
    villageFullRestore(u);u.retreat=false;
    if(u.isPlayer)feed("🏠 你回到"+VILLAGES[u.faction].name+" — 生命與魔力瞬間補滿，馬上再出戰");
  }
  u.wasInOwnVillage=ownVillage;
  /* 其他村莊安全區：在任一村莊內持續回復血量與魔力，顯示回血效果（自己村莊已瞬間補滿） */
  if(safeOf(u)&&(u.hp<u.maxHp||u.mp<u.maxMp)){
    u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.055*dt);
    u.mp=Math.min(u.maxMp,u.mp+u.maxMp*.1*dt);
    u.healFx-=dt;
    if(u.healFx<=0){u.healFx=.55;
      burst(u.x,u.y,"#2e7a44",5,44,{vz:100,r:3.4});
      if(u.isPlayer)addFloater(u.x,u.y,"💚 回血中","#2e7a44",13);
    }
  }
  if(dualActive()&&(u.hp<u.maxHp||u.mp<u.maxMp)){ /* 城前回復：退回自己城堡前快速回血回魔再戰 */
    var _fc=dualFront(dualSideOf(u.faction));
    if(Math.hypot(u.x-_fc.x,u.y-_fc.y)<320){
      u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.045*dt);
      u.mp=Math.min(u.maxMp,u.mp+u.maxMp*.07*dt);
      if(u.isPlayer&&fixed01()<dt*1.6){burst(u.x,u.y,"#ffd75e",4,50,{vz:110,r:3.4});
        addFloater(u.x,u.y,"🏰 城前回復","#ffd75e",13);}
    }
  }
  if(tickCC(u,dt)){u.moving=false;u.vx=(u.vx||0)*Math.exp(-6*dt);u.vy=(u.vy||0)*Math.exp(-6*dt);return;} /* 擊倒倒地/浮空中短暫不能動，擊退推動中 */
  if(u.stun>0){u.vx=(u.vx||0)*Math.exp(-6*dt);u.vy=(u.vy||0)*Math.exp(-6*dt);return;}
  if(u.human&&!u.isPlayer){ /* 真人玩家（遠端）：不由電腦控制，位置/攻擊由連線同步 */
    u.netIdle+=dt;if(u.netIdle>.32)u.moving=false;
    return;
  }
  if(u.isPlayer){updatePlayer(u,dt);return;}
  if(safeOf(u)){ /* 在村莊安全區：不出手，先出發前往城門/目標 */
    u.think-=dt;if(u.think<=0){u.think=qThinkInterval()*(0.85+((u.id||0)%5)*.075);aiThink(u); /* AI思考錯峰＋低畫質降頻 */}
    moveToward(u,u.tx,u.ty,dt);return;
  }
  u.think-=dt;
  if(u.think<=0){u.think=qThinkInterval()*(0.85+((u.id||0)%5)*.075);aiThink(u); /* AI思考錯峰＋低畫質降頻 */}
  if(u.fleeing){moveToward(u,u.tx,u.ty,dt,1.38);return;} /* 💨 半血撤退：加速跑，不破門不戀戰 */
  var c=CLASSES[u.cls],t=u.target;
  /* 攻城目標優先：外城門／內城門在射程內且身邊沒有貼身敵人時，全力破門 */
if(gateInRange(u)&&(!t||!t.alive||dist(u,t)>105)){ /* 拼命破門：貼身敵人才打斷；邊打邊走不站樁 */
combatStrafe(u,(u._gateObj||GATE).x,(u._gateObj||GATE).y,dt);attackGate(u);return;
}
if(innerInRange(u)&&(!t||!t.alive||dist(u,t)>105)){
combatStrafe(u,(u._innerObj||INNER_GATE).x,(u._innerObj||INNER_GATE).y,dt);attackObjective(u,u._innerObj||nearestGateObj(u,true)||INNER_OBJ);return;
}
if(southGateInRange(u)&&(!t||!t.alive||dist(u,t)>105)){
combatStrafe(u,u._southGateObj.x,u._southGateObj.y,dt);attackObjective(u,u._southGateObj);return;
}
  if(u.guardTarget&&u.guardTarget.alive&&dist(u,u.guardTarget)<=c.range+24&&(!t||!t.alive||dist(u,t)>150)){
    combatStrafe(u,u.guardTarget.x,u.guardTarget.y,dt);
    if(u.atkTimer<=0)basicAttack(u,u.guardTarget);
    return;
  }
  if(u.objTarget&&u.objTarget.alive&&dist(u,u.objTarget)<=c.range+64&&(!t||!t.alive||dist(u,t)>105)){
combatStrafe(u,u.objTarget.x,u.objTarget.y,dt);attackObjective(u,u.objTarget);
return;
}
  if(isHuntPhase()&&u.lootTarget&&drops.indexOf(u.lootTarget)>=0){
moveToward(u,u.lootTarget.x,u.lootTarget.y,dt); /* 自動跑去撿裝備 */
if(t&&t.alive&&dist(u,t)<=c.range&&u.atkTimer<=0)basicAttack(u,t);
return;
}
if(u.cls==="prince"&&phase===2&&!postSiege){
if(crownHolder===u.faction)moveToward(u,u.tx,u.ty,dt); /* 守城君主鎮守王座 */
else if(crownHolder<0&&innerBroken&&crownDropped)moveToward(u,CROWN.x,CROWN.y+118,dt); /* 皇冠在城堡正中央 */ /* 王冠已從守護塔掉落：直衝王座摸王冠；守護塔未破依 tx 去打塔，王冠已被拿走依 tx 追殺持冠君主 */
else if(t&&t.alive&&dist(u,t)<=(isBotUnit(u)?560:c.range)&&zoneOf(u.x,u.y)===0){
/* 電腦君主會自己打人：560內有敵人主動追上去打（城門在射程內仍優先破門）；玩家君主敵人到旁邊才參戰 */
if(dist(u,t)>c.range*.85)moveToward(u,t.x,t.y,dt);
else combatStrafe(u,t.x,t.y,dt);
}
else moveToward(u,u.tx,u.ty,dt); /* 依序衝外城門→內城門→反王肯恩 */
if(t&&t.alive&&dist(u,t)<=c.range&&u.atkTimer<=0)basicAttack(u,t);
else if(u.objTarget&&u.objTarget.alive&&dist(u,u.objTarget)<=c.range+40&&u.atkTimer<=0)attackObjective(u,u.objTarget);
return;
}
if(t&&t.alive){
var d=dist(u,t),want=c.range*.82;
if(isMelee(u)&&d>c.range&&!isBotUnit(u)){moveToward(u,u.tx,u.ty,dt);} /* 玩家近戰不追擊；電腦近戰主動追上去打怪打人（下方依距離分支移動到目標身邊） */
else if(phase===2&&!postSiege&&crownHolder!==u.faction&&d>(isBotUnit(u)?600:(innerBroken&&KING.alive?235:370))){ /* 拼命搶城：電腦追600內敵人打、更遠回攻城目標不追，王座大廳優先打反王肯恩 */
moveToward(u,u.tx,u.ty,dt);
if(d<=c.range&&u.atkTimer<=0)basicAttack(u,t);
}
else if(d>want){ /* 遠程依編號角度分散包圍目標射擊，不擠在同一點 */
if(u.cls==="mage"||u.cls==="elf"){var oa=(u.slot/teamSize(u.faction))*Math.PI*2+u.faction*1.26;
moveToward(u,t.x+Math.cos(oa)*want*.96,t.y+Math.sin(oa)*want*.8,dt);}
else moveToward(u,t.x,t.y,dt);}
    else if((u.cls==="mage"||u.cls==="elf")&&d<c.range*.4){
      var a=Math.atan2(u.y-t.y,u.x-t.x);
      moveToward(u,u.x+Math.cos(a)*95,u.y+Math.sin(a)*95,dt);
    }else{combatStrafe(u,t.x,t.y,dt);separate(u,dt,c.speed);} /* 邊打邊走保持間距，攻擊移動不卡頓 */
    if(d<=c.range&&u.atkTimer<=0)basicAttack(u,t);
  }else moveToward(u,u.tx,u.ty,dt);
}
function updatePlayer(u,dt){
  var mx=0,my=0;
  /* 螢幕方向 → 世界方向（等角逆轉換） */
  var sx=0,sy=0;
  if(keys["a"]||keys["arrowleft"])sx-=1;
  if(keys["d"]||keys["arrowright"])sx+=1;
  if(keys["w"]||keys["arrowup"])sy-=1;
  if(keys["s"]||keys["arrowdown"])sy+=1;
  sx+=joyVec.x;sy+=joyVec.y;
  if(sx||sy){ /* 螢幕方向 -> 世界方向（跟隨 3D 鏡頭角度，拖動旋轉後移動方向正確） */
    var cyaw=(typeof camYaw!=="undefined")?camYaw:0.72;
    mx=Math.cos(cyaw)*sx+Math.sin(cyaw)*sy;
    my=-Math.sin(cyaw)*sx+Math.cos(cyaw)*sy;}
  else if(mouseMove){
    var dx=mouseMove.x-u.x,dy=mouseMove.y-u.y;
    if(Math.hypot(dx,dy)>18){mx=dx;my=dy;}
  }
  var len0=Math.hypot(mx,my);
var manual=len0>.1;
u._manualPrev=manual;
if(manual){u.retreat=false;u.fleeing=false;} /* 手動移動接管，取消回村/半血撤退 */
if(manual){
    var len=Math.hypot(mx,my);mx/=len;my/=len;
    var tilt=clamp(Math.hypot(sx,sy),0,1); /* 浮動滾輪傾斜量：輕推慢走、推滿全速，方向自由360度不吸附八方向 */
    var spd=CLASSES[u.cls].speed*(1+(u.bonusSpd||0))*(u.speedBuff>0?1.55:1)*(u.slow>0?.55:1)*(u.stealth>0?1.35:1)*(.38+.62*tilt); /* 附加移動速度＋暗影隱身加速 */
    if(onRoad(u.x,u.y))spd*=1.5; /* 手動走官道也疾行 */
if(phase===2&&!postSiege)spd*=1.18; /* 攻城拼命搶城加速 */
    if(phase===2&&!postSiege&&performance.now()<braveChargeUntil)spd*=1.28; /* 🔥 勇者衝鋒加速（手動也一樣） */
    var mk=1-Math.exp(-12*dt); /* 手動移動同樣平滑加速/轉向，放開接回全自動不頓挫 */
    u.vx=(u.vx||0)+(mx*spd-(u.vx||0))*mk;
    u.vy=(u.vy||0)+(my*spd-(u.vy||0))*mk;
    integrateMove(u,dt); /* 移速兩倍：手動移動同樣子步進防穿牆 */
    var mvsp=Math.hypot(u.vx,u.vy);
    flowAim(u,u.x+u.vx,u.y+u.vy,dt);
    u.walk+=dt*(4.5+mvsp*.038);u.moving=mvsp>14;
  }
  var c=CLASSES[u.cls];
  autoBattle=autoMode;autoMagic=true;
  {
    /* 自動練功：與電腦補位共用 AI 腦——只鎖定最近的敵人、自動移動靠近、自動施放魔法、自動推進目標，完全不用按鍵。
       手動練功：不跑 AI 腦（不自動跑圖/攻城/撤退/撿裝），自己走位；下方靠近敵人仍自動普通攻擊，技能與喝藥照常自動。 */
    u.think-=dt;
    if(autoMode&&u.think<=0){u.think=qThinkInterval()*.9*(0.85+((u.id||0)%5)*.075);aiThink(u);}
    if(!autoMode&&u.think<=0){u.think=.35;
      var _mt=u.target;
      if(_mt&&_mt.alive&&dist(u,_mt)<=skillReach(u,390)&&!inSafe(u.x,u.y)){
        castSkill(u,1);
        if(u.cls==="rogue"){castSkill(u,2);}
        else if((u.hp<u.maxHp*.45))castSkill(u,2);
        autoExtraSkills(u,true);
      }else if(u.hp<u.maxHp*.8)autoExtraSkills(u,false); /* 手動站定也補 BUFF/再生 */
    }
    if(u.hp<u.maxHp*.62&&potions>0&&(u.potCd||0)<=0&&!inSafe(u.x,u.y))usePotion(); /* 低血自動喝藥（開場 100 瓶） */
    if(autoMode&&!manual){ /* 手動移動時不搶控制；手動模式完全自己走位 */
      var at=u.target;
      if(u.fleeing){moveToward(u,u.tx,u.ty,dt,1.38);} /* 💨 玩家半血也會跑 */
      else
      if(gateInRange(u)&&(!at||!at.alive||dist(u,at)>105)){
combatStrafe(u,(u._gateObj||GATE).x,(u._gateObj||GATE).y,dt);attackGate(u);
}else if(innerInRange(u)&&(!at||!at.alive||dist(u,at)>105)){
combatStrafe(u,(u._innerObj||INNER_GATE).x,(u._innerObj||INNER_GATE).y,dt);attackObjective(u,u._innerObj||nearestGateObj(u,true)||INNER_OBJ);
}else if(southGateInRange(u)&&(!at||!at.alive||dist(u,at)>105)){
combatStrafe(u,u._southGateObj.x,u._southGateObj.y,dt);attackObjective(u,u._southGateObj);
}else if(u.guardTarget&&u.guardTarget.alive&&dist(u,u.guardTarget)<=c.range+24&&(!at||!at.alive||dist(u,at)>150)){
        combatStrafe(u,u.guardTarget.x,u.guardTarget.y,dt);
        if(u.atkTimer<=0)basicAttack(u,u.guardTarget);
      }else if(u.objTarget&&u.objTarget.alive&&dist(u,u.objTarget)<=c.range+64&&(!at||!at.alive||dist(u,at)>105)){
combatStrafe(u,u.objTarget.x,u.objTarget.y,dt);attackObjective(u,u.objTarget);
      }else if(isHuntPhase()&&u.lootTarget&&drops.indexOf(u.lootTarget)>=0&&!(at&&at.alive&&dist(u,at)<460)){
moveToward(u,u.lootTarget.x,u.lootTarget.y,dt); /* 自動跑去撿裝備穿上／重覆強化+1（身邊有怪/敵人先打） */
}else if(at&&at.alive&&!inSafe(at.x,at.y)){
/* 🤖 自動打怪殺人：自動模式鎖定最近的怪物或敵人就主動追上去打（含近戰），
   打怪階段追怪＋敵對血盟、攻城追敵人、雙城追敵陣營；城門/守護塔/敵城在射程內仍優先（上方分支） */
if(dist(u,at)>c.range*.85)moveToward(u,at.x,at.y,dt);
        else combatStrafe(u,at.x,at.y,dt);
      }else moveToward(u,u.tx,u.ty,dt);
    }
  }
  var best=null,bd=c.range;
  if(!inSafe(u.x,u.y)){
    var bd2p=bd*bd;
    function considerP(o){var dx=o.x-u.x,dy=o.y-u.y,d2=dx*dx+dy*dy;
      if(d2<bd2p){bd2p=d2;bd=Math.sqrt(d2);best=o;}}
    if(isHuntPhase()){ /* 只打最近的敵人：怪物與敵對血盟一起比距離（平方距離；雙城只打敵邊） */
      if(!dualActive())for(var pi2=0;pi2<monsters.length;pi2++)if(monsters[pi2].alive)considerP(monsters[pi2]);
      for(var pj2=0;pj2<units.length;pj2++){var po=units[pj2];
        if(po.alive&&dualEnemyF(u.faction,po.faction)&&!safeOf(po)&&canSeeUnit(u,po))considerP(po);}
    }else{var puz=zoneOf(u.x,u.y);
      for(var pk2=0;pk2<units.length;pk2++){var po2=units[pk2];
        if(po2.alive&&dualEnemyF(u.faction,po2.faction)&&!safeOf(po2)&&canSeeUnit(u,po2)&&zonesOpen(puz,zoneOf(po2.x,po2.y),u))considerP(po2);}
      if(innerBroken&&WITCH.alive&&puz===2)considerP(WITCH); /* 玩家自動攻擊也會打身邊的魔女賽尼斯 */}
  }
  var crownPlayerT=crownPrinceTarget(u,autoMode?760:c.range); /* 自動模式主動追擊持冠君主；手動只打旁邊的 */
  if(crownPlayerT&&dist(u,crownPlayerT)<=c.range)best=crownPlayerT;
  /* 🤖 自動打怪殺人：自動模式保留 AI 鎖定的怪/敵人目標追上去打，不因離開攻擊距離就解除；
     手動模式近戰敵人離開旁邊就解除鎖定、不追擊 */
  var keepT=u.target;
  if(!(autoMode&&keepT&&keepT.alive&&!inSafe(keepT.x,keepT.y)&&dist(u,keepT)<1350&&
       (keepT.isMonster||dualEnemyF(u.faction,keepT.faction))))keepT=null;
  u.target=best||keepT||(isMelee(u)?null:u.target);
  /* 全自動普通攻擊：敵人/野怪進入攻擊距離就自動打，完全不用按攻擊鍵 */
  if(u.fleeing)best=null; /* 撤退中不回頭打 */
  if(u.atkTimer<=0&&!u.fleeing&&!inSafe(u.x,u.y)){
    if(gateInRange(u)&&(!best||dist(u,GATE)<dist(u,best)+60))attackGate(u);
else if(innerInRange(u)&&(!best||dist(u,u._innerObj||INNER_GATE)<dist(u,best)+60))attackObjective(u,u._innerObj||INNER_OBJ);
else if(southGateInRange(u)&&(!best||dist(u,u._southGateObj)<dist(u,best)+60))attackObjective(u,u._southGateObj);
else if(best){u.face=Math.atan2(best.y-u.y,best.x-u.x);u.dir=best.x<u.x?-1:1;basicAttack(u,best);}
else if(phase===2&&u.objTarget&&u.objTarget.alive&&dist(u,u.objTarget)<=c.range+64)attackObjective(u,u.objTarget); /* 攻城打城門/守護塔、雙城打敵城 */
    else if(phase===2){
      var bg2=null,bgd2=c.range+24;
      WALL_GUARDS.forEach(function(g){if(canAttackGuard(u,g)){var d=dist(u,g);if(d<bgd2){bgd2=d;bg2=g;}}});
      if(bg2)basicAttack(u,bg2);
    }
  }
}

/* ================= 王冠 / 奪冠（王座＋反王肯恩） ================= */

/* ===== 🛡️ 奪冠後六名警衛＋🏰 攻城結束後3分鐘 =====
   打怪3分鐘（野外音樂）→一般攻城3分鐘／大攻城5分鐘（攻城音樂、三個門各兩名弓箭手）→攻城結束後3分鐘：
   攻城結束後兩城互相打、其他血盟自由加入北城／南城陣營，奪城血盟兩城各八名弓手、八名城堡警衛守城
   （騎士/妖精/魔法師各二名，自動打靠近的怪物與敵人，陣亡12秒後重新僱傭歸隊維持六名），皇冠鎖定不再易主。
   奪冠後音樂只有奪冠血盟聽得到、其他血盟聽野外音樂（phaseMusicMode 已判定）。
   不LAG：傭兵索敵0.25秒錯峰降頻、只掃20名單位、特效走既有粒子上限，不每幀重建陣列。 */
var MERC_CLASSES=["knight","knight","elf","elf","mage","mage"];
var MERC_NAMES=["警衛·鐵盾","警衛·重劍","警衛·長弓","警衛·疾風","警衛·烈焰","警衛·寒霜"]; /* 奪冠後六名警衛 */
function mercLeader(f){ /* 跟隨目標：奪冠血盟有真人玩家就跟隨玩家打怪，否則跟隨君主 */
  if(typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player&&player.faction===f)return player;
  return princeOf(f);}
function clearMercenaries(){MERCENARIES=[];mercFaction=-1;}
function hireMercenaries(f,announceIt){
  if(f<0||f>=FACTIONS.length)return;
  var prince=mercLeader(f);if(!prince)return; /* 奪冠後六名警衛跟隨玩家（無真人時跟隨君主） */
  mercFaction=f;MERCENARIES=[];
  for(var i=0;i<6;i++){
    var cls=MERC_CLASSES[i],c=CLASSES[cls];
    var ang=i/6*Math.PI*2,hp=Math.round(c.hp*3);
    MERCENARIES.push({id:900+i,isMerc:true,cls:cls,faction:f,isPlayer:false,human:false,
      name:MERC_NAMES[i],slot:i,level:50,xp:0,rebirth:0,loop:0,gold:0,kills:0,mobKills:0,
      x:prince.x+Math.cos(ang)*92,y:prince.y+Math.sin(ang)*92,
      hp:hp,maxHp:hp,mp:c.mp,maxMp:c.mp,alive:true,respawn:0,
      atkTimer:rand(.1,.6),atkMul:2.2,def:.25,buffAtk:0,buffDef:0,speedBuff:0,buffRegen:0,
      stealth:0,poisonBlade:0,poisonT:0,stun:0,slow:0,dir:1,face:ang,walk:rand(0,6),moving:false,
      swing:0,swingDur:.4,swingKind:"atk",swingCombo:0,combo:0,castT:0,castDur:0,
      vx:0,vy:0,lungeX:0,lungeY:0,flash:0,bubble:"",bubbleT:0,bubbleKind:"",
      retreat:false,target:null,_scan:i*.04,equip:{weapon:null,armor:null,offhand:null,accessory:null},
      skills:[],skillCds:{},sharedXpTotal:0,equipAtk:0,equipDef:0,equipHp:0,equipScore:0});
    burst(MERCENARIES[i].x,MERCENARIES[i].y,"#ffd75e",10,150,{vz:150,r:3.6});
  }
  feed("🛡️ 奪冠警衛六名跟隨"+(prince.isPlayer?"玩家":"君主")+"「"+prince.name+"」：騎士二名、妖精二名、魔法師二名帶在身邊一起打怪，自動攻擊玩家身邊的怪物與敵人（陣亡12秒後重新歸隊，維持六名）");
  if(announceIt)announce("🛡️ 奪冠警衛六名！","六名警衛跟隨"+(prince.isPlayer?"玩家":"君主")+"「"+prince.name+"」一起打怪",true);
  updateHUD(true);
}
function ensureMercenaries(f,announceIt){if(mercFaction!==f||MERCENARIES.length!==6)hireMercenaries(f,announceIt);}
function damageMerc(src,tgt,amount,kind){
  if(!tgt.alive)return;
  if(src&&src.faction!==undefined&&src.faction===tgt.faction)return; /* 不打自己血盟傭兵 */
  /* 固定傷害：不浮動 */tgt.hp-=amount;tgt.flash=.12;
  addFloater(tgt.x+rand(-9,9),tgt.y,Math.round(amount),"#fde68a",13);
  burst(tgt.x,tgt.y,"#fca5a5",6,110,{vz:100});
  sfx(kind==="arrow"?"arrowHit":kind==="magic"||kind==="bolt"?"magicHit":"hit",tgt.x,tgt.y,.85);
  if(tgt.hp<=0){tgt.hp=0;tgt.alive=false;tgt.respawn=12;tgt.target=null;
    burst(tgt.x,tgt.y,FACTIONS[tgt.faction].color,20,180,{vz:130});
    feed("🛡️ 「"+tgt.name+"」陣亡 — 12 秒後重新歸隊（警衛維持六名）");}
}
function updateMercenaries(dt){
  if(!MERCENARIES.length||mercFaction<0)return;
  if(crownHolder!==mercFaction){ /* 皇冠易主：六名警衛立刻改跟新奪冠血盟的玩家；無人持冠先解散 */
    if(crownHolder>=0)ensureMercenaries(crownHolder,true);else clearMercenaries();
    return;}
  var prince=mercLeader(mercFaction);if(!prince)return; /* 跟隨玩家打怪（玩家不在奪冠盟時跟隨君主） */
  for(var i=0;i<MERCENARIES.length;i++){
    var m=MERCENARIES[i];
    if(m.flash>0)m.flash-=dt;
    if(m.swing>0)m.swing-=dt;
    if(m.atkTimer>0)m.atkTimer-=dt;
    if(!m.alive){m.respawn-=dt;
      if(m.respawn<=0){var ra=m.slot/6*Math.PI*2;
        m.alive=true;m.hp=m.maxHp;m.mp=m.maxMp;
        m.x=prince.x+Math.cos(ra)*92;m.y=prince.y+Math.sin(ra)*92;m.target=null;
        burst(m.x,m.y,"#ffd75e",12,150,{vz:150});
        addFloater(m.x,m.y,"🛡️ 警衛歸隊","#ffe9a8",14,40);}
      continue;}
    if(Math.hypot(prince.x-m.x,prince.y-m.y)>760){ /* 玩家回捲/傳送後警衛瞬間歸隊，不卡在城牆另一邊 */
      var ca=m.slot/6*Math.PI*2;m.x=prince.x+Math.cos(ca)*92;m.y=prince.y+Math.sin(ca)*92;m.target=null;
      burst(m.x,m.y,"#ffd75e",8,130,{vz:130});}
    m._scan-=dt;
    if(m._scan<=0){m._scan=.25+i*.03; /* 索敵降頻錯峰，不LAG；以玩家為中心索敵，一起打怪 */
      var best=null,bd2=520*520;
      if(prince.target&&prince.target.alive&&prince.target.faction!==m.faction)best=prince.target; /* 優先集火玩家正在打的目標 */
      else{
      for(var mj=0;mj<monsters.length;mj++){var mo=monsters[mj]; /* 先打玩家身邊的怪物 */
        if(!mo.alive)continue;
        var mdx=mo.x-prince.x,mdy=mo.y-prince.y,md2=mdx*mdx+mdy*mdy;
        if(md2<bd2){bd2=md2;best=mo;}}
      for(var j=0;j<units.length;j++){var o=units[j];
        if(!o.alive||o.faction===m.faction||safeOf(o)||!canSeeUnit(m,o))continue;
        var dx=o.x-prince.x,dy=o.y-prince.y,d2=dx*dx+dy*dy;
        if(d2<bd2){bd2=d2;best=o;}}
      }
      m.target=best;}
    var range=m.cls==="knight"?88:m.cls==="elf"?360:330;
    if(m.target&&m.target.alive&&dist(m,m.target)<=range){
      m.moving=false;flowAim(m,m.target.x,m.target.y,dt);
      if(m.atkTimer<=0)basicAttack(m,m.target);
    }else{ /* 跟隨君主：六名環繞站位帶在身邊 */
      var fa=m.slot/6*Math.PI*2,fx2=prince.x+Math.cos(fa)*92,fy2=prince.y+Math.sin(fa)*92;
      if(Math.hypot(fx2-m.x,fy2-m.y)>26)moveToward(m,fx2,fy2,dt,1.18);
      else{m.moving=false;flowAim(m,prince.x+Math.cos(fa)*220,prince.y+Math.sin(fa)*220,dt);}
    }
  }
}

/* ===== ⚔️ 雙城對戰核心（2026-12-29）：攻城結束後兩城互相打、其他血盟自由加入陣營 =====
   北城城主＝奪冠血盟（無人奪城取戰績最強），南城城主＝其餘最強血盟入主南城艾爾摩城；
   其他四盟自由加入北城／南城陣營：開戰時電腦血盟自由選邊加入人數較少的一邊（同人數就近選邊），
   真人血盟點左下「加入北城／加入南城」隨時換邊（全盟一起換、傳送到新陣營城堡前，
   換邊冷卻 20 秒防反覆跳邊逃戰；兩位城主守自己的城不能換）。
   同邊盟友不互打、治療與 BUFF 共享；兩軍在各自城堡前集結，往亞丁城鎮交戰並破對方城門打守護塔掉王冠；
   擊殺敵邊 +10 分、打城堡得分，打破守護塔掉王冠判勝，時間到比比分（同分比城堡剩餘耐久）。
   陣營歸屬即時同步給所有真人（dualPayload），人數不強制平均，自由加入優先。 */
function dualRankScore(f){return holdTime[f]*10+captures[f]*25+kills[f]*3+mobKills[f]*.2;} /* 固定評分、不用隨機 */
var DUAL_JOIN_CD=[0,0,0,0,0,0]; /* 各血盟換陣營冷卻（時間戳）：自由加入但 20 秒內只能換一次 */
function dualFreeChoice(f){ /* 電腦血盟自由選邊：村莊離哪座城堡前近就加入哪邊 */
  var sp=FACTIONS[f].spawn,nf=dualFront(0),sf=dualFront(1);
  var dn=(sp.x-nf.x)*(sp.x-nf.x)+(sp.y-nf.y)*(sp.y-nf.y);
  var ds=(sp.x-sf.x)*(sp.x-sf.x)+(sp.y-sf.y)*(sp.y-sf.y);
  return dn<=ds?0:1;
}
function computeDualSides(){
  var ranked=[0,1,2,3,4,5].sort(function(a,b){return dualRankScore(b)-dualRankScore(a)||a-b;});
  var north=crownHolder>=0?crownHolder:ranked[0];
  var south=ranked.filter(function(f){return f!==north;})[0];
  var side=[0,0,0,0,0,0];side[north]=0;side[south]=1;
  /* 其他隊伍自由加入陣營：電腦血盟依序自由選邊，加入人數較少的一邊（同人數就近選邊），
     開戰不一面倒；真人隨時可點陣營鈕換邊，不受此初始選擇限制 */
  var cnt=[1,1];
  ranked.forEach(function(f){
    if(f===north||f===south)return;
    var sd=cnt[0]<cnt[1]?0:cnt[1]<cnt[0]?1:dualFreeChoice(f);
    side[f]=sd;cnt[sd]++;
  });
  DUAL_JOIN_CD=[0,0,0,0,0,0];
  return{north:north,south:south,side:side,score:[0,0],hp:[DUAL_CASTLE_HP,DUAL_CASTLE_HP],
    maxHp:DUAL_CASTLE_HP,winner:-1,cannonT:0,_fxAt:0};
}
function dualSideCount(side){return dualSideFactions(side).length*5;} /* 該陣營人數（每盟 5 人） */
function dualJoinSide(f,side,byUnit){ /* 自由加入陣營：全盟換邊並集結到新陣營城堡前（血量不重置） */
  if(!dualActive()||f<0||f>=6||(side!==0&&side!==1))return false;
  var mine=byUnit&&byUnit.isPlayer;
  if(f===DUAL.north||f===DUAL.south){
    if(mine)feed("🏰 你的血盟是"+dualCastleName(dualSideOf(f))+"城主 — 守自己的城，不能換陣營；其他血盟可自由加入北城／南城");
    return false;}
  if(DUAL.side[f]===side){
    if(mine)feed("🛡️ 你的血盟已經在"+dualCastleName(side)+"陣營 — 點另一邊按鈕可自由換邊");
    return false;}
  var now=Date.now();
  if(now<DUAL_JOIN_CD[f]){
    if(mine)feed("⏳ 剛換過陣營 — "+Math.ceil((DUAL_JOIN_CD[f]-now)/1000)+" 秒後可再自由換邊");
    return false;}
  DUAL_JOIN_CD[f]=now+20000;
  DUAL.side[f]=side;
  units.forEach(function(u){
    if(u.faction!==f)return;
    u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;u.retreat=false;u.fleeing=false;
    if(u.alive){var rp=dualRallyPos(u);u.x=rp.x;u.y=rp.y;u.vx=0;u.vy=0;u.lungeX=0;u.lungeY=0;
      burst(u.x,u.y,side===0?"#ffd75e":"#c4b5fd",12,130,{vz:140});}
  });
  if(player&&joined&&player.faction===f){var pp=iso(player.x,player.y);cam.x=pp.x;cam.y=pp.y;}
  feed("🛡️ "+FACTIONS[f].name+" 自由加入"+dualCastleName(side)+"陣營！現在北城 "+dualSideCount(0)+" 人（"+dualSideNames(0)+"）對南城 "+dualSideCount(1)+" 人（"+dualSideNames(1)+"）— 全盟已集結到"+dualCastleName(side)+"前，攻打"+dualCastleName(1-side)+"！");
  addBlock("自由加入陣營",FACTIONS[f].name+"加入"+dualCastleName(side)+"陣營｜北城 "+dualSideCount(0)+" 人對南城 "+dualSideCount(1)+" 人",false);
  if(typeof updateDualPick==="function")updateDualPick(true);
  updateHUD(true);
  return true;
}
function playerDualJoin(side){ /* 真人點陣營鈕：客戶端送房主驗證，房主/單機直接生效 */
  if(!joined||!player||!dualActive())return;
  if(typeof netRole!=="undefined"&&netRole==="client"){
    netSend({t:"dualjoin",side:side});
    feed("🛡️ 已送出加入"+dualCastleName(side)+"陣營 — 房主確認後全盟換邊集結");
    return;}
  dualJoinSide(player.faction,side,player);
}
var _dualPickSig="";
function updateDualPick(force){ /* 左下陣營鈕：雙城對戰期間常駐顯示，自由加入北城／南城 */
  var bar=$("dualPick");if(!bar)return;
  var show=!!(joined&&player&&dualActive());
  var sig=show?DUAL.side.join("")+"|"+DUAL.north+DUAL.south+"|"+player.faction+"|"+
    Math.max(0,Math.ceil((DUAL_JOIN_CD[player.faction]-Date.now())/1000)):"hide";
  if(!force&&sig===_dualPickSig)return;
  _dualPickSig=sig;
  bar.hidden=!show;
  if(!show)return;
  var mySide=dualSideOf(player.faction),isOwner=player.faction===DUAL.north||player.faction===DUAL.south;
  var cd=Math.max(0,Math.ceil((DUAL_JOIN_CD[player.faction]-Date.now())/1000));
  var lab=$("dualPickLabel");
  if(lab)lab.textContent=isOwner?"🏰 你是"+dualCastleName(mySide)+"城主 · 其他血盟自由加入陣營"
    :"🛡️ 自由加入陣營 · 你在"+(mySide===0?"北城":"南城")+"邊"+(cd>0?" · 換邊冷卻 "+cd+" 秒":"");
  [0,1].forEach(function(sd){
    var b=$(sd===0?"dualJoinNorth":"dualJoinSouth");if(!b)return;
    b.textContent=(sd===0?"👑 加入北城·亞丁城（反王肯恩）":"🏰 加入南城·艾爾摩城（賽尼斯）")+"（"+dualSideCount(sd)+"人）"+
      (mySide===sd?" ✓":"");
    b.classList.toggle("on",mySide===sd);
    b.disabled=isOwner||mySide===sd||cd>0;
    b.setAttribute("aria-pressed",mySide===sd?"true":"false");
  });
}
function dualPayload(){return DUAL?[DUAL.north,DUAL.south,DUAL.side.slice(),
  [Math.round(DUAL.score[0]*10)/10,Math.round(DUAL.score[1]*10)/10],
  [Math.round(DUAL.hp[0]),Math.round(DUAL.hp[1])],DUAL.winner]:null;}
function applyDualPayload(a){ /* 房主/快照陣營歸屬覆蓋本地推導（自由加入、人數不強制平均），不傳送、不跳位 */
  if(!Array.isArray(a)||a.length<6)return false;
  var north=Math.floor(Number(a[0])),south=Math.floor(Number(a[1]));
  if(!(north>=0&&north<6&&south>=0&&south<6&&north!==south))return false;
  if(!Array.isArray(a[2])||a[2].length!==6)return false;
  var side=a[2].map(function(v){return Number(v)===1?1:0;});
  if(side[north]!==0||side[south]!==1)return false; /* 兩位城主固定守自己的城，其餘自由加入 */
  DUAL={north:north,south:south,side:side,
    score:[Math.max(0,Number(a[3]&&a[3][0])||0),Math.max(0,Number(a[3]&&a[3][1])||0)],
    hp:[clamp(Number(a[4]&&a[4][0])||0,0,DUAL_CASTLE_HP),clamp(Number(a[4]&&a[4][1])||0,0,DUAL_CASTLE_HP)],
    maxHp:DUAL_CASTLE_HP,winner:(a[5]===0||a[5]===1)?a[5]:-1,cannonT:0,_fxAt:0};
  DUAL_OBJ[0].alive=DUAL.hp[0]>0;DUAL_OBJ[1].alive=DUAL.hp[1]>0;
  towerHp=DUAL.hp[0];southTowerHp=DUAL.hp[1]; /* 雙城耐久即兩城守護塔血量 */
  crownDropped=towerHp<=0;southCrownDropped=southTowerHp<=0;
  TOWER_OBJ.alive=!crownDropped;SOUTH_TOWER_OBJ.alive=!southCrownDropped;
  return true;
}
function dualWinnerSide(){ /* 守護塔倒下掉王冠優先，否則比分，同分比守護塔剩餘血量，再同分北城守住 */
  if(!DUAL)return -1;
  if(DUAL.winner>=0)return DUAL.winner;
  if(DUAL.hp[0]<=0)return 1;
  if(DUAL.hp[1]<=0)return 0;
  if(Math.abs(DUAL.score[0]-DUAL.score[1])>.01)return DUAL.score[0]>DUAL.score[1]?0:1;
  if(DUAL.hp[0]!==DUAL.hp[1])return DUAL.hp[0]>DUAL.hp[1]?0:1;
  return 0;
}
function dualObjective(u){ /* 雙城攻城目標依序：敵城外城門（左/右分攻）→內城門→守護塔（打破掉王冠判勝） */
  var foe=1-dualSideOf(u.faction);
  var outer=foe===0?GATE_OBJS:SOUTH_GATE_OBJS,inner=foe===0?INNER_OBJS[0]:SOUTH_INNER_OBJ;
  var tower=foe===0?TOWER_OBJ:SOUTH_TOWER_OBJ;
  if(!outer.some(function(o){return o.broken;})){
    var pick=outer[Math.abs(u.faction)%outer.length];
    return{obj:pick.broken?outer[1-outer.indexOf(pick)]:pick,stage:"outer",foe:foe};}
  if(!inner.broken)return{obj:inner,stage:"inner",foe:foe};
  if(tower.alive)return{obj:tower,stage:"tower",foe:foe};
  return{obj:null,stage:"done",foe:foe};}
function dualTowerFell(castle,src){ /* 守護塔打破掉王冠：攻方獲勝，勝方全員獎勵（打到時間結束結算） */
  if(!dualActive()||DUAL.winner>=0)return;
  var atkSide=1-castle;DUAL.winner=atkSide;DUAL.hp[castle]=0;DUAL_OBJ[castle].alive=false;
  announce("👑 "+dualCastleName(castle)+"守護塔倒下，王冠掉落！"+dualCastleName(atkSide)+"獲勝！",
    dualSideNames(atkSide)+"打破城門與守護塔，王冠從"+dualCastleName(castle)+"守護塔掉落 — 雙城對戰勝負已定，打到時間結束結算",true);
  feed("🏰👑 "+dualCastleName(castle)+"守護塔被打破、王冠掉落，"+dualCastleName(atkSide)+"邊（"+dualSideNames(atkSide)+"）獲勝，勝方全員獎勵金幣！");
  addBlock("雙城守護塔倒下",dualCastleName(castle)+"守護塔被打破掉王冠｜比分 北城 "+Math.floor(DUAL.score[0])+" : "+Math.floor(DUAL.score[1])+" 南城",false);
  units.forEach(function(u){if(dualSideOf(u.faction)===atkSide)gainGold(u,250,"雙城獲勝");});
  updateHUD(true);
}
function damageDualCastle(src,amount,obj){ /* 已改為破城門→打守護塔掉王冠，城牆正面不再是攻擊目標 */
  return;
}
function updateDualCannons(dt){ /* 兩城箭塔守城：北城塔只打南邊、南城塔只打北邊（城陷落停火） */
  if(!dualActive()||netRole==="client")return;
  DUAL.cannonT-=dt;if(DUAL.cannonT>0)return;DUAL.cannonT=.9;
  TOWERS.forEach(function(tw){
    var side=tw.south?1:0;
    if(DUAL.hp[side]<=0)return;
    var best=null,bd=430;
    units.forEach(function(o){
      if(!o.alive||dualSideOf(o.faction)!==1-side||safeOf(o)||!canSeeUnit(tw,o))return;
      var d=dist(tw,o);if(d<bd){bd=d;best=o;}
    });
    if(best)fireProjectile({x:tw.x,y:tw.y,faction:dualOwner(side),name:dualCastleName(side)+"箭塔"},best,16,"tower",0);
  });
}
function dualThink(u){ /* 雙城 AI：只鎖敵邊、無近敵往敵城推進，依序打破外城門→內城門→守護塔掉王冠（電腦與自動模式玩家都自己追敵陣營殺人） */
  var side=dualSideOf(u.faction),foeSide=1-side,bot=isBotUnit(u)||(u.isPlayer&&autoMode);
  var searchR=bot?1250:(isMelee(u)?CLASSES[u.cls].range:900);
  var best=null,bd=searchR,bd2=searchR*searchR;
  if(!safeOf(u))for(var i=0;i<units.length;i++){var o=units[i];
    if(!o.alive||!dualEnemyF(u.faction,o.faction)||safeOf(o)||!canSeeUnit(u,o))continue;
    if(castleZone(foeSide,o.x,o.y)>0&&castleZone(foeSide,u.x,u.y)===0)continue; /* 敵人在敵城內、自己還在城外：先破城門，不隔牆追人 */
    var dx=o.x-u.x,dy=o.y-u.y,d2=dx*dx+dy*dy;
    if(d2<bd2){bd2=d2;bd=Math.sqrt(d2);best=o;}}
  u.target=best;
  /* 敵城弓手/城堡警衛在射程附近列入攻擊（守方不打自己城守軍） */
  u.guardTarget=null;
  var bg=null,bgd=CLASSES[u.cls].range+70;
  WALL_GUARDS.forEach(function(g){
    if(g.castle!==foeSide||!canAttackGuard(u,g))return;
    var d=dist(u,g);if(d<bgd&&(!best||d<bd)){bgd=d;bg=g;}});
  u.guardTarget=bg;
  var objective=dualObjective(u),obj=objective.obj;
  u.objTarget=null;
  if(obj&&obj.alive&&dist(u,obj)<=CLASSES[u.cls].range+170&&(!best||bd>520))u.objTarget=obj;
  var rp=dualRallyPos(u),fc=dualFront(side),offx=rp.x-fc.x,offy=rp.y-fc.y;
  if(best&&(bot||!isMelee(u))&&bd<620){u.tx=best.x;u.ty=best.y;}
  else if(best&&bd<=CLASSES[u.cls].range+30){u.tx=best.x;u.ty=best.y;}
  else if(obj){ /* 全軍往敵城當前目標推進：外城門前→內城門前→守護塔旁，隊形散開不擠 */
    if(objective.stage==="tower"){
      var ang=((u.slot||0)/5)*Math.PI*2+u.faction*.7;
      u.tx=obj.x+Math.cos(ang)*(u.cls==="knight"||u.cls==="rogue"?140:280);
      u.ty=obj.y+Math.sin(ang)*(u.cls==="knight"||u.cls==="rogue"?140:240);
    }else{
      var ap=gateApproach(obj,86);
      u.tx=ap.x+offx*.35;u.ty=ap.y+offy*.35;
    }
  }else{ /* 敵城守護塔已倒下：壓到敵城前清場 */
    var ef=dualFront(foeSide);
    u.tx=ef.x+offx*.85;u.ty=ef.y+offy;
  }
  u.lootTarget=null;
  if(!u.retreat&&!(best&&bd<460)){ /* 路過掉落照撿，不分心追遠 */
    var loot=findLootFor(u);
    if(loot&&dist(u,loot)<420){u.lootTarget=loot;u.tx=loot.x;u.ty=loot.y;}
  }
  var allyHurt=units.some(function(o){if(!o.alive||(o.faction!==u.faction&&!dualAllyF(u.faction,o.faction))||o.hp>=o.maxHp*.72)return false;
    var dx2=o.x-u.x,dy2=o.y-u.y;return dx2*dx2+dy2*dy2<96100;});
  if((best&&bd<skillReach(u,360))||u.objTarget)castSkill(u,1);
  if(u.cls==="rogue"){if((best&&bd<skillReach(u,400))||u.objTarget)castSkill(u,2);}
  else if(allyHurt||u.hp<u.maxHp*.45)castSkill(u,2);
  if(u.cls==="elf"&&u.hp<u.maxHp*.35)castSkill(u,2);
  autoExtraSkills(u,!!((best&&bd<skillReach(u,400))||u.objTarget));
  autoLearnedSkills(u,!!((best&&bd<skillReach(u,430))||u.objTarget));
}
function startDualWar(){ /* 開戰：兩城城主入主、其他血盟自由加入陣營、兩城城門與守護塔修復、弓手警衛回崗、兩軍集結滿血 */
  if(!(netRole==="client"&&DUAL))DUAL=computeDualSides(); /* 客戶端已有房主陣營歸屬就不重算 */
  resetGates();resetGuardTower();resetSouthGuardTower();resetWallGuards(); /* 兩城城門關閉要打破才能進，守護塔打破掉王冠 */
  DUAL.hp=[towerHp,southTowerHp];DUAL.maxHp=TOWER_MAX;
  DUAL_OBJ[0].alive=true;DUAL_OBJ[1].alive=true;
  monsters.length=0;bossRef=null; /* 雙城不刷野怪、不出世界王，兩軍專心互打 */
  clearMercenaries();
  units.forEach(function(u){
    var rp=dualRallyPos(u);
    u.x=rp.x;u.y=rp.y;u.vx=0;u.vy=0;u.lungeX=0;u.lungeY=0;
    u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;
    u.retreat=false;u.fleeing=false;u.channel=0;
    if(u.alive){u.hp=u.maxHp;u.mp=u.maxMp;u.poisonT=0;u.poisonDps=0;u.poisonSrc=null;u.stun=0;}
    burst(u.x,u.y,dualSideOf(u.faction)===0?"#ffd75e":"#c4b5fd",10,120,{vz:130});
  });
  if(player&&joined){var pp=iso(player.x,player.y);cam.x=pp.x;cam.y=pp.y;}
}
function startPostSiegePhase(){ /* 攻城結束（一般3分鐘／大攻城5分鐘）→ 雙城對戰3分鐘：兩城互相打、其他血盟自由加入陣營 */
  if(postSiege)return;
  postSiege=true;
  SIEGE_CARS=[]; /* 攻城車退場 */
  startDualWar();
  announce("⚔️ 攻城結束！雙城對戰 3 分鐘",
    "北城·亞丁城（"+dualSideNames(0)+"）對南城·艾爾摩城（"+dualSideNames(1)+"）— 其他血盟自由加入陣營！兩城城門都要打破才能進，依序破外城門→內城門→打破守護塔掉王冠判勝",true);
  feed("⚔️ 雙城對戰開始：北城亞丁城 "+dualSideCount(0)+" 人（"+dualSideNames(0)+"）；南城艾爾摩城 "+dualSideCount(1)+" 人（"+dualSideNames(1)+"）。其他血盟自由加入陣營（電腦自由選邊加入人少的一邊、真人點左下陣營鈕隨時換邊）；兩城城牆上各有八名弓手、城內各有八名城堡警衛會打人，城門關閉要打破才能進，打破守護塔掉王冠獲勝、時間到比比分；擊殺敵邊 +10 分；🎵 攻城結束榮耀風《城牆凱旋》只有奪冠血盟聽得到，其他血盟聽野外音樂");
  if(player&&joined)feed("🛡️ 你在"+(dualSideOf(player.faction)===0?"北城":"南城")+"陣營：盟友 "+dualSideNames(dualSideOf(player.faction))+"，目標攻打"+dualCastleName(1-dualSideOf(player.faction))+"！"+
    (player.faction===DUAL.north||player.faction===DUAL.south?"你是城主，守自己的城。":"想換邊點左下「加入北城／加入南城」自由加入另一陣營（全盟一起換）。")+"陣亡與回捲都回自己城堡前滿血");
  addBlock("攻城結束後雙城對戰",(bigSiegeTriggered?"大攻城五分鐘":"一般攻城三分鐘")+"結束，進入雙城對戰3分鐘｜北城亞丁城 "+dualSideCount(0)+" 人（"+dualSideNames(0)+"）對南城艾爾摩城 "+dualSideCount(1)+" 人（"+dualSideNames(1)+"），其他血盟自由加入陣營",false);
  syncPhaseMusic(); /* 奪冠血盟→攻城結束榮耀風《城牆凱旋》、其他→野外音樂（四段固定不變） */
  playTransition("post","⚔️ 攻城結束 · 雙城對戰3分鐘",
    "北城亞丁城（"+dualSideNames(0)+"）對南城艾爾摩城（"+dualSideNames(1)+"）— 破城門、打守護塔掉王冠！","⚔️");
  updateDualPick(true);
  updateHUD(true);
}
function updateCrown(dt){ if(typeof towerFlash!=="undefined"&&towerFlash>0)towerFlash-=dt;
if(phase===1)return; /* 打怪階段不能奪冠 */
if(crownHolder>=0)holdTime[crownHolder]+=dt;
castleTaxTick(dt); /* 城堡稅收：持冠每30秒收六村稅＋金庫分紅（雙城對戰階段照收） */
if(postSiege)return; /* 雙城對戰階段皇冠鎖定，不再易主 */
/* 打守塔掉皇冠可奪，不需再殺君主：打破者血盟在 damageGuardTower 直接奪冠；
   下面是皇冠已掉落（例如攻城車打破）時，非持冠血盟君主靠近中庭皇冠即可奪冠的備援 */
if(!crownDropped)return;
units.forEach(function(u){
if(u.cls!=="prince"||!u.alive||u.faction===crownHolder)return;
if(dist(u,CROWN)<135)captureCrown(u); /* 君主靠近中庭掉落的皇冠立即奪冠 */
});
}
function expelNonChampionsFromCastle(holderFaction){
/* 🌀 奪冠清城：奪冠後，在城內（外城庭院＋內城中庭）的非奪冠血盟成員全部被傳回
   自己血盟的盟屋（有盟屋）或村莊（沒盟屋），瞬間滿血滿魔；城外的非奪冠盟留在原地，
   城門修復後重新破門攻城。陣亡中在城內的也一併傳回，復活直接在村／盟屋。 */
var moved=0,toHouse=0;
units.forEach(function(o){
  if(o.faction===holderFaction||zoneOf(o.x,o.y)===0)return; /* 只清城內、非奪冠盟 */
  burst(o.x,o.y,"#c084fc",18,170,{vz:150});
  fx({type:"ring",x:o.x,y:o.y,r:40,life:.6,color:"#c084fc"});
  var plot=clanHousePlot(o.faction);
  if(plot){o.x=plot.x+((o.slot||0)-1)*34+rand(-14,14);o.y=plot.y+96+((o.slot||0)%2?26:0);toHouse++;}
  else{var of=FACTIONS[o.faction];o.x=of.spawn.x+rand(-84,84);o.y=of.spawn.y+rand(-52,52);}
  o.channel=0;o.target=null;o.objTarget=null;o.retreat=false;o.fleeing=false;
  if(o.alive)villageFullRestore(o,plot?"🏠 傳回盟屋 · 瞬間滿血滿魔":"🏠 傳回村莊 · 瞬間滿血滿魔",true);
  addFloater(o.x,o.y,plot?"🌀 城內清場 · 傳回盟屋":"🌀 城內清場 · 傳回村莊","#c084fc",13,42);
  moved++;
});
if(typeof MERCENARIES!=="undefined")MERCENARIES.forEach(function(m){ /* 舊奪冠盟傭兵若還在城內也傳走 */
  if(m.faction===holderFaction||zoneOf(m.x,m.y)===0)return;
  var mf=FACTIONS[m.faction];m.x=mf.spawn.x+rand(-60,60);m.y=mf.spawn.y+rand(-40,40);m.target=null;moved++;
});
return{moved:moved,toHouse:toHouse};
}
function captureCrown(prince,opts){
/* 打破中庭守護塔掉皇冠奪冠（prince=新持冠血盟的君主，opts.killer=打破守護塔者）；不需再殺君主 */
opts=opts||{};
var holderFaction=prince.faction;
var holderPrince=princeOf(holderFaction)||prince;
var prevHolder=crownHolder;
if(prevHolder>=0&&prevHolder!==holderFaction)payoutCastleTax(prevHolder,"城堡易主，先結算給原持冠血盟");
crownHolder=holderFaction;captures[holderFaction]++;
castleTaxTimer=30; /* 城堡稅收從奪城起算：30秒後第一次收六村稅＋金庫分紅 */
if(!holderPrince.isPlayer&&!holderPrince.human)castleTaxRate=.10; /* 電腦君主稅率固定10%；真人君主沿用目前稅率、可在血盟選單調0–20% */
if(joined&&player&&player.faction===holderFaction&&(holderPrince.isPlayer||(opts.killer&&opts.killer.isPlayer)))myCareer.captures++;
playCrownMusic(); /* 奪冠音樂只有奪冠的隊伍才聽得到，其他隊伍聽激烈攻城樂 */
ensureMercenaries(holderFaction,true); /* 奪冠後立刻：六名警衛跟隨奪冠玩家（攻城守城跟隨；攻城結束雙城對戰改上箭塔守城） */
  sfx("crown",THRONE.x,THRONE.y,2); /* 奪冠音效（全場） */
playTransition("crown","👑 "+FACTIONS[holderFaction].name+" 奪冠！","打破中庭守護塔，皇冠掉落奪冠，不需再殺君主 — 持冠血盟入主亞丁城守城，城內非奪冠血盟全部傳回村莊或盟屋，城外敵軍重新破左／右門、內城門、打守護塔再奪冠","👑");
resetGates();resetGuardTower();resetSouthGuardTower(); /* 奪冠後修復兩城城門、重建兩城守護塔；再打破守護塔掉王冠即可再奪冠，不需殺君主 */
holderPrince.channel=0;
if(holderPrince.alive)holderPrince.hp=Math.min(holderPrince.maxHp,holderPrince.hp+260);
var princeGold=gainGold(holderPrince,520,"奪得王冠"); /* 奪冠金幣獎勵，跨輪保留（真人 2 倍） */
units.forEach(function(o){if(o.faction===holderFaction&&o.id!==holderPrince.id)gainGold(o,130);});
var fl=$("flash");fl._at=Date.now();fl.style.visibility="visible";fl.style.transition="none";fl.style.opacity=.75;
requestAnimationFrame(function(){fl.style.transition="opacity .7s";fl.style.opacity=0;
  setTimeout(function(){fl.style.visibility="hidden";},760);}); /* 閃光結束整層隱藏，不參與合成 */
fx({type:"pillar",x:THRONE.x,y:THRONE.y,life:2.6,color:"#ffd75e"});
fx({type:"ring",x:THRONE.x,y:THRONE.y,r:230,life:1.1,color:"#ffd75e"});
magicCircle(THRONE.x,THRONE.y,150,"#b87714");
burst(THRONE.x,THRONE.y,"#ffd75e",70,280,{vz:230});
/* 🌌 奪冠慶典：紫金光柱、雙環魔法陣、持冠君主與全血盟星塵爆發 */
mythBurst(THRONE.x,THRONE.y);
mythBurst(holderPrince.x,holderPrince.y);
units.forEach(function(o){if(o.faction===holderFaction&&o.alive){
  burst(o.x,o.y,"#7a3a8a",22,190,{vz:200});burst(o.x,o.y,"#ffd75e",18,170,{vz:190});
  fx({type:"ring",x:o.x,y:o.y,r:58,life:.9,color:"#e879f9"});}});
addFloater(THRONE.x,THRONE.y,"🌌 傳說級奪冠慶典！","#f5d0fe",22,70);
{
  announce("🌌👑 "+FACTIONS[holderFaction].name+" 傳說級奪得皇冠！",
  "「"+(opts.killer?opts.killer.name:holderPrince.name)+"」打破中庭守護塔，皇冠掉落，"+FACTIONS[holderFaction].name+"直接奪冠、君主「"+holderPrince.name+"」立即稱王 — 持冠血盟在亞丁城裡重生、內城門自由進出；在城內的非奪冠血盟全部被傳回村莊或盟屋並瞬間滿血滿魔（有盟屋傳回盟屋、沒盟屋傳回自己血盟村莊；城外敵軍留在原地），外城左／右門、內城門修復、中庭守護塔重建；之後再打破守護塔掉皇冠即可再奪冠，不需殺君主！",true);
  feed("🌌👑 傳說級奪冠慶典！"+FACTIONS[holderFaction].name+" 打破中庭守護塔、皇冠掉落奪冠，不需再殺君主（君主 +"+princeGold+" 金幣、全血盟各 +130，真人 2 倍；🏰 城堡稅收開始：稅率"+castleTaxRatePct()+"%，其他血盟商店含稅＋六村稅收進金庫、每30秒分給全血盟君主雙份"+(joined&&player&&player.faction===holderFaction&&player.cls==="prince"?"，你是君主可在🛡血盟選單調稅率0–20%":"")+"）— 持冠血盟在亞丁城裡重生、內城門自由進出，城內非奪冠血盟全部傳回盟屋／村莊（有盟屋回盟屋、沒盟屋回自己村，城外留在原地），外城左／右門、內城門修復、中庭守護塔重建，再打破守護塔掉皇冠即可再奪冠，不需殺君主！");
  addBlock("奪冠事件",FACTIONS[holderFaction].name+" 打破中庭守護塔、皇冠掉落奪冠，不需再殺君主（君主「"+holderPrince.name+"」持冠）（第 "+captures[holderFaction]+" 次奪冠，剩餘 "+fmtTime(timeLeft)+"，城內非奪冠血盟全傳回盟屋／村莊）",true);
}
feed("🌀 在城內的非奪冠血盟全部被傳回村莊或盟屋並瞬間滿血滿魔（有盟屋回盟屋、沒盟屋回自己村；城外敵軍留在原地）；🏰🚪 外城門、內城門修復，👑 持冠血盟在亞丁城裡重生、內城門自由進出；再打破中庭守護塔掉皇冠即可再奪冠，不需殺君主。"+(joined&&player&&player.faction===holderFaction?" 你的血盟持有王冠：按回捲（H）直接回城王座大廳並瞬間滿血滿魔，回城按鈕（C）同效，回捲不讀秒！":" 持冠成員按回捲直接回城王座大廳並瞬間滿血滿魔。"));
var shouter=holderPrince.alive?holderPrince:(opts.killer&&opts.killer.cls?opts.killer:null);
if(shouter)aiShout(shouter,pickLine(SHOUT_CROWN_WIN),"all");
var foeP=units.filter(function(o){return o.alive&&o.cls==="prince"&&o.faction!==holderFaction;})[0];
if(foeP)setTimeout(function(){aiShout(foeP,pickLine(SHOUT_CROWN_LOSE),"all");},1100);
var expelled=expelNonChampionsFromCastle(holderFaction); /* 城內非奪冠盟全傳回盟屋／村莊，城外留在原地 */
feed("🌀 奪冠清城：城內非奪冠血盟 "+expelled.moved+" 人全部被傳回"+(expelled.toHouse?"盟屋（"+expelled.toHouse+" 人）／村莊":"村莊")+"並瞬間滿血滿魔 — 城外敵軍留在原地，城門修復後重新破外城左／右門、內城門、打守護塔再奪冠！");
units.forEach(function(o){ /* 持冠血盟入主亞丁城：城外成員傳送進王座大廳列隊，城內成員原地守城並回血 */
if(o.faction!==holderFaction||!o.alive)return;
o.hp=Math.min(o.maxHp,o.hp+190);o.retreat=false;o.target=null;o.objTarget=null;
if(zoneOf(o.x,o.y)===0){
  burst(o.x,o.y,"#ffd75e",18,170,{vz:150});
  var cp=castleRespawnPos(o);o.x=cp.x;o.y=cp.y;
  burst(o.x,o.y,"#ffd75e",18,170,{vz:150});
  fx({type:"ring",x:o.x,y:o.y,r:42,life:.6,color:"#ffd75e"});
}
});
updateHUD(true);
}

/* ================= 亞丁城箭塔（四角塔＋三城門左右兩層塔樓；守護塔在王座後方封印王冠） ================= */
var towerTimer=0;
function updateTowers(dt){ /* 兩城箭塔攻城階段就射擊靠近自己城的敵人：北城打攻城軍、南城艾爾摩城打闖入者；雙城對戰改由 updateDualCannons 兩城互射 */
if(phase!==2||postSiege)return;
towerTimer-=dt;if(towerTimer>0)return;towerTimer=.85;
TOWERS.forEach(function(tw){
if(tw.south){ /* 南城艾爾摩城箭塔也會攻擊：外塔打城外與庭院、內塔打庭院與內城闖入者（對所有血盟） */
  var sbest=null,sbd=315;
  units.forEach(function(o){
    if(!o.alive||inSafe(o.x,o.y)||!canSeeUnit(tw,o))return;
    var oz2=zoneOf2(o.x,o.y);
    if(tw.arrowTower&&oz2>1)return;
    if(!tw.arrowTower&&oz2<1)return;
    var d=Math.hypot(o.x-tw.x,o.y-tw.y);
    if(d<sbd){sbd=d;sbest=o;}
  });
  if(sbest)fireProjectile({x:tw.x,y:tw.y,faction:-95,name:tw.label||"艾爾摩城箭塔"},sbest,16,"tower",0);
  return;
}
if(!tw.arrowTower&&crownHolder<0)return;
var best=null,bd=315;
    units.forEach(function(o){
      if(!o.alive||o.faction===crownHolder||inSafe(o.x,o.y)||!canSeeUnit(tw,o))return;
      if(tw.arrowTower&&zoneOf(o.x,o.y)>1)return; /* 外城箭塔只打城外與庭院 */
      var d=Math.hypot(o.x-tw.x,o.y-tw.y);
      if(d<bd){bd=d;best=o;}
    });
    if(best)fireProjectile({x:tw.x,y:tw.y,faction:crownHolder,name:tw.label||"箭塔"},best,16,"tower",0);
  });
}

/* ================= 主迴圈 ================= */
var chatAiTimer=7;var generalChatTimer=2.2; /* 一般話：附近電腦頭上泡泡，頻率比世界頻道高 */
/* ===== 🔥 敢來的都是勇者 · 百人衝鋒（經典攻城造勢風格）：攻城中定時集結喊話、報在場衝城人數、全軍短暫加速衝城 ===== */
var braveChargeUntil=0,braveRallyTimer=25,braveRallyCount=0;
var BRAVE_LINES=["敢來的都是勇者！跟我衝，進去就是亂一波！","人越多越敢衝！全部壓上，城門口集合！","進去兩秒被鎖定也要衝，勇者不回頭！","衝啊！倒下就復活再衝，人海壓過去！","造勢喊起來！這一波衝進去，皇冠就是我們的！"];
function braveRally(){
  if(phase!==2||postSiege)return;
  braveRallyCount++;
  braveChargeUntil=performance.now()+8000; /* 勇者衝鋒：全軍8秒加速衝城 */
  var alive=units.filter(function(u){return u.alive;}).length;
  var atCastle=units.filter(function(u){return u.alive&&!inSafe(u.x,u.y);}).length;
  feed("🔥 勇者衝鋒第 "+braveRallyCount+" 波！目前 "+alive+" 人在場、"+atCastle+" 人已壓到城外衝城 — 敢來的都是勇者，全軍加速衝城門！");
  chatLine("系統","sys",null,null,"🔥 勇者衝鋒！"+alive+" 人在場衝城，敢來的都是勇者 — 跟緊君主，衝破城門奪皇冠！","sys");
  var cands=units.filter(function(o){return o.alive&&!o.isPlayer;});
  for(var i=0;i<Math.min(3,cands.length);i++){
    (function(u,delay){setTimeout(function(){if(u.alive)aiShout(u,pickLine(BRAVE_LINES));},delay);})(pickLine(cands),i*700);
  }
  try{sfx("gateBreak",GATE.x,GATE.y,.8);}catch(e){}
}
function startSiegePhase(){
  phase=2;braveRallyTimer=25;braveRallyCount=0;braveChargeUntil=performance.now()+8000; /* 開場即勇者衝鋒：全軍加速衝城 */
  if(bossRef&&bossRef.alive)feed("🌌 世界王「"+bossRef.name+"」在攻城號角中退回荒原深處 — 全軍轉向🐉世界王級亞丁城拼命搶城！");
  monsters.forEach(function(m){if(m.alive)burst(m.x,m.y,"#a3e635",8,120,{vz:100});});
  monsters=[];bossRef=null;
  resetCastleDefenses();resetWallGuards(); /* 藥水不補充：開場 100 瓶用到本輪結束 */
  units.forEach(function(u){u.target=null;u.guardTarget=null;u.objTarget=null;u.retreat=false;u.lootTarget=null;});
 flushSharedXp(); /* 攻城開始前把累計共享經驗提示顯示出來 */
  var lvText=FACTIONS.map(function(f,i){
    var us=units.filter(function(u){return u.faction===i;});
    var avg=us.reduce(function(a,u){return a+progTotal(u)+1;},0)/Math.max(1,us.length); /* 平均等級以總進度計（電腦100級/真人轉生同一尺） */
    var avgRb=us.reduce(function(a,u){return a+(u.rebirth||0);},0)/Math.max(1,us.length);
    return f.name+" 平均 Lv."+avg.toFixed(1)+"／打怪 "+mobKills[i];
  }).join("；");
  mythBurst(GATE.x,GATE.y+40); /* 🌌 血盟攻城戰爭開場特效 */
  announce("🔥 敢來的都是勇者！攻城開始！","城堡打掉重做：外城左側右側兩邊城門、內城一個城門、守護塔在中庭 — 破外城任一門、破內城任一門、打破中庭守護塔掉皇冠可奪，不需再殺君主；拿到皇冠後再打破中庭守護塔掉皇冠即可易主，不需殺君主，持冠血盟在亞丁城裡重生、內城門自由進出！兩城城牆上各有八名弓手、城內各有八名城堡警衛會打人，反王肯恩守北城王座、魔女賽尼斯守南城王座，兩城都會攻擊！🧪藥水剩 "+potions+" 瓶，🪙金幣 "+(player?(player.gold||0):0),true);
  feed("🌌⚔️ 打怪時間到，"+siegeScaleText()+"（電腦會自己打怪打人，結束銜接攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營））！你目前 "+(player?progLabel(player):"Lv.1")+"，六支血盟拼命搶城、全軍分攻外城左門與右門（目前真人 "+siegeHumanCount()+" 名）！");
  feed("🏰 外城左右兩門（各 "+GATE_MAX+" 血）→ 🚪 內城一門（各 "+INNER_MAX+" 血）→ 🗼 中庭守護塔（"+TOWER_MAX+" 血，打破掉皇冠直接奪冠）— 左門或右門進攻；兩城各八名弓手、八名城堡警衛！");
  feed("🏰 兩座城大小一樣：北城叫亞丁城、反王肯恩守王座；南城叫艾爾摩城、賽尼斯在南城守王座，艾爾摩城有兩個外城門和一個內城門，南城城門也是要打破才能進，破外城門進庭院、破內城門進內城，守護塔打破掉王冠。兩城城牆上各有八名弓手、城內各有八名城堡警衛會打人，兩位城主都會攻擊、都會放技能（肯恩：君主重擊／黑王斬擊／王者威壓／黑王回復；賽尼斯：黑魔法回復／詛咒新星／黑魔法彈）— 打破任一城守護塔掉王冠可奪，不需先殺君主！");
  feed("🎵 野外音樂田野風《亞丁原野》 → 攻城音樂重金屬《中世紀重金屬》；奪冠隊伍史詩風《王冠凱旋》只有奪冠的隊伍才聽得到！");
  chatLine("神話","myth",null,null,"🌌 傳說級攻城階段開始："+lvText,"myth");feed("🌌 傳說級攻城階段開始");
  feed("🔥 敢來的都是勇者！六支血盟全軍衝鋒壓城 — 進去被鎖定也要衝，倒下復活再衝，人海一波接一波，攻城中每25秒勇者衝鋒集結喊話、全軍加速！");
  addBlock("攻城階段","打怪升級結束，攻城開始（"+siegeScaleText()+"＋攻城結束後 3 分鐘）｜"+lvText+"｜玩家 Lv."+(player?player.level:1),false);
  syncPhaseMusic(); /* 野外音樂 → 攻城音樂自動切換 */
  playTransition("siege",(isBigSiege()?"🔥 大攻城開始！":"⚔️ 一般攻城開始！")+"敢來的都是勇者！",siegeScaleText()+"，結束銜接攻城結束後雙城對戰3分 — "+(isBigSiege()?"四台攻城車（左門兩台、右門兩台）":"兩台攻城車（左門一台、右門一台）")+"分攻外城左門與右門，電腦會自己打怪打人，破外城左／右門與內城一門、打中庭守護塔掉皇冠可奪，不需再殺君主","⚔️");
  maybeStartOrUpgradeSiege();
  feed("🎵 音樂切換：野外田野風 → 攻城重金屬《中世紀重金屬》（四段固定一首不再改變）；奪冠血盟專屬史詩風只有奪冠隊伍聽得到！");
  updateHUD(true);
  var ally0=units.filter(function(o){return o.alive&&!o.isPlayer&&player&&o.faction===player.faction&&o.cls==="knight";})[0];
  if(ally0)setTimeout(function(){aiShout(ally0,"升級完成！拼命搶城！破外城左／右門、破內城門、打中庭守護塔掉皇冠！","clan");},800);
}
var specTarget=null,specT=0;
function updateCamera(dt){
  if(joined&&player){ /* 已加入：鏡頭跟著自己 */
    var fp=iso(player.x,player.y);
    cam.x+=(fp.x-cam.x)*Math.min(1,dt*5);cam.y+=(fp.y-cam.y)*Math.min(1,dt*5);
    return;
  }
  /* 未加入：鏡頭跟著戰況熱點，觀看電腦24H自動對戰，隨時中途加入 */
  specT-=dt;
  if(!specTarget||!specTarget.alive||specT<=0){
    specT=7;specTarget=null;
    if(crownHolder>=0)specTarget=princeOf(crownHolder);
    if(!specTarget||!specTarget.alive){
      var best=null,bs=1e12;
      units.forEach(function(u){
        if(u.cls!=="prince"||!u.alive)return;
        var sc=phase===2?dist(u,GATE):-u.level*1000;
        if(sc<bs){bs=sc;best=u;}
      });
      specTarget=best;
    }
  }
  var tx=specTarget?specTarget.x:CX,ty=specTarget?specTarget.y:2300;
  var sp=iso(tx,ty);
  cam.x+=(sp.x-cam.x)*Math.min(1,dt*2.4);cam.y+=(sp.y-cam.y)*Math.min(1,dt*2.4);
}
function step(dt){ /* 🤖 電腦24H自動循環：沒真人也照常推進（計時/打怪/攻城/結算），玩家隨時中途加入 */
  if(matchState==="settlement"){settleTick(dt);return;} /* 結算倒數中：到時電腦自動開始下一輪（沒真人也倒數） */
  elapsed+=dt;timeLeft-=dt;
  checkBigSiegePending(); /* 預告本輪攻城規模：一般攻城3分鐘、有三名玩家變大攻城5分鐘 */
  if(phase===1&&timeLeft<=SIEGE_TIME+POST_TIME&&timeLeft>0)startSiegePhase();
  if(phase===2&&!postSiege&&timeLeft<=POST_TIME&&timeLeft>0)startPostSiegePhase(); /* 攻城結束（一般3分／大攻城5分）→攻城結束後3分 */
  chatAiTimer-=dt;
  if(chatAiTimer<=0){var _lagDm=(typeof LAGGOV!=="undefined"&&LAGGOV.level>=2);chatAiTimer=_lagDm?rand(20,30):rand(7,13);if(!_lagDm)battleShout();} /* 🚦防LAG L2：關電腦彈幕，真人公頻與公告保留 */ /* 世界頻道彈幕 */
  if(phase===2&&!postSiege){braveRallyTimer-=dt;if(braveRallyTimer<=0){braveRallyTimer=25;braveRally();}} /* 🔥 勇者衝鋒集結 */
  generalChatTimer-=dt;
  if(generalChatTimer<=0){var _lagGc=(typeof LAGGOV!=="undefined"&&LAGGOV.level>=3);generalChatTimer=_lagGc?rand(8,12):rand(2.4,4.4);if(!_lagGc)aiGeneralChat();} /* 🚦防LAG L3：電腦一般話全停 */ /* 一般話：畫面上附近電腦頭上白色泡泡，不進世界頻道 */
  if(timeLeft<=0){timeLeft=0;if(netRole!=="client")enterSettlement();return;} /* 客戶端等房主結算同步 */
  fieldTick(dt); /* 全場平均等級→怪物/城防固定不變（1.5秒檢查一次，不每幀算） */
  for(var sfi=0;sfi<units.length;sfi++)units[sfi]._safe=inSafe(units[sfi].x,units[sfi].y); /* 安全區每人每幀只算一次 */
  var _st0=performance.now();units.forEach(function(u){updateUnit(u,dt);});if(typeof PERF!=="undefined")perfPart("units",performance.now()-_st0);var _st1=performance.now();
  for(var i=0;i<units.length;i++){var a=units[i];if(!a.alive)continue;
    for(var j=i+1;j<units.length;j++){var b=units[j];if(!b.alive)continue;
      var dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
      if(d2<1156&&d2>.01){var d=Math.sqrt(d2),push=(34-d)/d*.3; /* 貼身混戰更密集，接近經典版攻城大混戰 */
        a.x-=dx*push*.5;a.y-=dy*push*.5;b.x+=dx*push*.5;b.y+=dy*push*.5;}
    }
  }
  var projW=0;
  for(var projI=0;projI<projectiles.length;projI++){var p=projectiles[projI];
    if(p.delay>0){p.delay-=dt;projectiles[projW++]=p;continue;} /* 連射間隔：三重矢依序出手 */
    p.life-=dt;if(p.life<=0)continue;
    /* 軌跡（依畫質等級降頻，粒子接近上限時先停軌跡） */
    if(particles.length>qParticleCap()*.85||fixed01()>qTrail()){}
    else if(p.kind==="arrow"||p.kind==="tower"){ /* 曳光箭：白熱光跡＋淡煙尾，俯視戰場曳光感 */
      particles.push({x:p.x,y:p.y,z:56,vx:0,vy:0,vz:0,life:.68,t:0,color:"#fff7d6",r:3.6,smoke:false,glow:true});
      particles.push({x:p.x,y:p.y,z:54,vx:rand(-10,10),vy:rand(-10,10),vz:rand(8,30),life:.85,t:0,color:"rgba(225,218,205,.85)",r:5.5,smoke:true,glow:false,rise:true,ox:p.x,oy:p.y});
    }else if(p.kind==="bolt")
      particles.push({x:p.x,y:p.y,z:58,vx:rand(-24,24),vy:rand(-24,24),vz:rand(-10,36),life:.42,t:0,color:"#a5f3fc",r:4.8,smoke:false,glow:true});
    else{ /* 火球黑煙尾 */
      particles.push({x:p.x,y:p.y,z:58,vx:rand(-26,26),vy:rand(-26,26),vz:rand(10,54),life:.6,t:0,color:"#ff8a2a",r:7.2,smoke:false,glow:true});
      if(fixed01()<.6)particles.push({x:p.x,y:p.y,z:60,vx:rand(-12,12),vy:rand(-12,12),vz:rand(16,44),life:1.05,t:0,color:"rgba(52,46,42,.9)",r:8.5,smoke:true,glow:false,rise:true,ox:p.x,oy:p.y});
    }
    if(p.tgt&&p.tgt.alive){
      var dx=p.tgt.x-p.x,dy=p.tgt.y-p.y,d=Math.hypot(dx,dy)||1;
      var spd=Math.hypot(p.vx,p.vy);
      p.vx+=(dx/d*spd-p.vx)*Math.min(1,dt*7.5);
      p.vy+=(dy/d*spd-p.vy)*Math.min(1,dt*7.5);
      if(d<24){
        if(p.aoe>0){ /* 華麗爆炸：魔法陣＋光柱＋雙環＋火焰粒子＋煙霧＋邊緣光暈（不震畫面） */
          magicCircle(p.x,p.y,p.aoe*1.05,"#b01e24");
          fx({type:"pillar",x:p.x,y:p.y,life:.85,color:"#9a5a24"});
          fx({type:"ring",x:p.x,y:p.y,r:p.aoe,life:.6,color:"#f97316"});
          fx({type:"ring",x:p.x,y:p.y,r:p.aoe*1.45,life:.85,color:"#ffd75e"});
          battleBlast(p.x,p.y,Math.max(.8,p.aoe/150)); /* 大火球＋黑煙柱＋衝擊波＋焦土 */
          if(typeof edgePulse==="function"&&player&&Math.hypot(p.x-player.x,p.y-player.y)<620)edgePulse("rgba(249,115,22,.55)",.55);
          units.forEach(function(o){
            if(o.alive&&dualEnemyF(p.faction,o.faction)&&Math.hypot(o.x-p.x,o.y-p.y)<p.aoe)
              damage(p.src,o,p.dmg,"magic");
          });
          WALL_GUARDS.forEach(function(g){
            if(g.alive&&Math.hypot(g.x-p.x,g.y-p.y)<p.aoe)damage(p.src,g,p.dmg,"magic");
          });
          monsters.forEach(function(m){
            if(m.alive&&Math.hypot(m.x-p.x,m.y-p.y)<p.aoe)damage(p.src,m,p.dmg,"magic");
          });
          INNER_OBJS.forEach(function(o){if(!o.broken&&Math.hypot(o.x-p.x,o.y-p.y)<p.aoe+40)damage(p.src,o,p.dmg,"magic");});
          SOUTH_GATES.forEach(function(o){if(!o.broken&&Math.hypot(o.x-p.x,o.y-p.y)<p.aoe+40)damage(p.src,o,p.dmg,"magic");}); /* 爆炸也可打艾爾摩城三門 */
if(KING.alive&&Math.hypot(KING.x-p.x,KING.y-p.y)<p.aoe+30)
damage(p.src,KING,p.dmg,"magic");
if(WITCH.alive&&Math.hypot(WITCH.x-p.x,WITCH.y-p.y)<p.aoe+30)
damage(p.src,WITCH,p.dmg,"magic");
          
        }else{
          burst(p.x,p.y,p.kind==="bolt"?"#67e8f9":"#fde68a",9,180,{vz:160,r:3.4}); /* 命中火花 */
          damage(p.src,p.tgt,p.dmg,p.kind==="arrow"||p.kind==="tower"?"arrow":p.kind==="bolt"?"bolt":"magic");
          if(p.kind==="bolt"){
            /* 閃電鏈跳躍 */
            var chained=0,from=p.tgt;
            units.forEach(function(o){
              if(chained>=3||!o.alive||o===p.tgt||!dualEnemyF(p.faction,o.faction))return;
              if(dist(from,o)<165){lightning(from.x,from.y,o.x,o.y);damage(p.src,o,p.dmg*.45,"bolt");chained++;}
            });
            monsters.forEach(function(o){
              if(chained>=2||!o.alive||o===p.tgt)return;
              if(dist(from,o)<165){lightning(from.x,from.y,o.x,o.y);damage(p.src,o,p.dmg*.45,"bolt");chained++;}
            });
            lightning(p.src&&p.src.x!==undefined?p.src.x:p.x,p.src&&p.src.y!==undefined?p.src.y:p.y,p.tgt.x,p.tgt.y);
            burst(p.tgt.x,p.tgt.y,"#ffffff",8,150,{vz:130});
          }
        }
        continue;
      }
    }
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.x>0&&p.x<WORLD.w&&p.y>0&&p.y<WORLD.h)projectiles[projW++]=p;
  }
  projectiles.length=projW; /* 原地壓縮：不每幀建新陣列，長時間掛機不累積 GC 卡頓 */
  if(phase===2&&!postSiege&&particles.length<qParticleCap()){ /* 經典版攻城大混戰氛圍：左門/右門/內城門/守護塔法術齊發、雷電火爆、煙塵（只在鏡頭附近、粒子上限內，不LAG） */
    var hotSpots=GATE_OBJS.concat(INNER_OBJS,[GUARD_TOWER]);
    for(var hsi=0;hsi<hotSpots.length;hsi++){var hs=hotSpots[hsi];
      if(!nearCam(hs.x,hs.y,2400))continue;
      if(fixed01()<dt*16*qBurstScale())particles.push({x:hs.x+rand(-190,190),y:hs.y+rand(-20,170),z:rand(4,46),
        vx:rand(-16,16),vy:rand(-22,-4),vz:rand(26,64),life:rand(.8,1.8),t:0,
        color:fixed01()<.3?"rgba(150,156,172,.75)":fixed01()<.5?"#e879f9":fixed01()<.75?"#ffd75e":"#9a5a24",r:rand(4,9),smoke:fixed01()<.5,glow:true});
      if(fixed01()<dt*.5*qBurstScale())magicCircle(hs.x+rand(-200,200),hs.y+rand(20,190),rand(80,140),fixed01()<.5?"#a21caf":"#b01e24");
      if(fixed01()<dt*.55*qBurstScale()){var bx=hs.x+rand(-210,210),by=hs.y+rand(0,190);
        battleBlast(bx,by,rand(.55,.85));} /* 城門前火爆齊發（投石火球另外弧線互擲） */
      if(fixed01()<dt*.8*qBurstScale()){var lx=hs.x+rand(-220,220),ly=hs.y+rand(0,200);
        lightning(lx+rand(-60,60),ly-260,lx,ly,"#a5f3fc");} /* 天雷劈入人群 */
      if(fixed01()<dt*.7*qBurstScale())burst(hs.x+rand(-200,200),hs.y+rand(0,180),"#ffffff",10,170,{vz:150,r:4.6});
    }
  }
  if(particles.length<qParticleCap()&&fixed01()<dt*3*qBurstScale()){ /* 村莊房屋炊煙 */
    var hh2=HOUSES[Math.floor(fixed01()*HOUSES.length)];
    particles.push({x:hh2.x+34,y:hh2.y-18,z:118,vx:rand(-6,10),vy:rand(-14,-6),vz:rand(22,38),
      life:rand(1.4,2.4),t:0,color:"rgba(210,215,228,.55)",r:rand(7,13),smoke:true,glow:false});
  }
  if(typeof PERF!=="undefined")perfPart("proj",performance.now()-_st1);var _st2=performance.now();
  updateMonsters(dt);
  updateBoss(dt); /* BOSS 定時出現與震地重擊 */
 updateDrops(dt); /* 掉落裝備自動撿起穿上/回收/消失 */
 updateCoinDrops(dt); /* 掉落金幣自動飛向擊殺者撿起 */
 botShopTick(dt); /* 電腦累積金幣自動買東西/學技能；血盟總金幣達8000自動買盟屋 */
 if(sharedXpPending>0&&performance.now()-sharedXpLastFlush>4200)flushSharedXp(); /* 共享經驗提示節流顯示 */
 updateCrown(dt);
updateKing(dt);
updateWitch(dt); /* 魔女賽尼斯守南城攻擊闖入者 */
updateTowers(dt);
updateWallGuards(dt);
  updateDualCannons(dt); /* 雙城兩城箭塔守城 */
  updateMercenaries(dt); /* 奪冠後六名警衛跟隨君主（索敵降頻，不LAG） */
  updateSiegeCars(dt); /* 攻城車：一般攻城兩台、大攻城四台分攻外城左門與右門 */
  updateShells(dt); /* 投石火球互擲＋焦土彈坑老化（俯視戰場爆炸） */
  updateGM(dt); /* 🛡️ 線上GM本人巡邏守護 */
  /* 粒子/飄字/特效原地壓縮：不每幀建立新陣列，長時間掛機不累積垃圾回收卡頓 */
  var pw=0;for(var pi3=0;pi3<particles.length;pi3++){var pp=particles[pi3];
    pp.t+=dt;pp.x+=pp.vx*dt;pp.y+=pp.vy*dt;pp.z+=(pp.vz||0)*dt;
    if(pp.rise){pp.vz+=(38-pp.vz)*Math.min(1,dt*1.5); /* 黑煙柱持續上升不墜落 */
      if(pp.z>115&&pp.ox!==undefined){var _rdx=pp.x-pp.ox,_rdy=pp.y-pp.oy,_rd=Math.hypot(_rdx,_rdy)||1;
        pp.vx+=_rdx/_rd*240*dt;pp.vy+=_rdy/_rd*240*dt;}} /* 煙柱頂端蘑菇頭向外擴散 */
    else pp.vz-=190*dt;
    if(pp.z<0)pp.z=0;pp.vx*=.93;pp.vy*=.93;
    if(pp.t<pp.life)particles[pw++]=pp;}
  particles.length=pw;
  var fw2=0;for(var fi3=0;fi3<floaters.length;fi3++){var ff=floaters[fi3];
    ff.t+=dt;if(ff.t<.95)floaters[fw2++]=ff;}
  floaters.length=fw2;
  var ew=0;for(var ei3=0;ei3<effects.length;ei3++){var ee=effects[ei3];
    ee.t+=dt;if(ee.t<ee.life)effects[ew++]=ee;}
  effects.length=ew;
  updateCamera(dt);
  if(typeof PERF!=="undefined")perfPart("rest",performance.now()-_st2);
}
var hudTick=0,hudCache={};
function fmtTime(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+":"+("0"+(s%60)).slice(-2);}
var _hudEls={};
function setTextCached(id,txt){ /* DOM 文字只在改變時寫入、節點快取，降低重排（降低 LAG） */
  if(hudCache[id]===txt)return;hudCache[id]=txt;
  var el=_hudEls[id]||(_hudEls[id]=$(id));
  if(el){el.textContent=txt;perfWrite(1);}
}
function updateLiveStatus(){ /* 選角視窗即時戰況：電腦24H自動對戰中，玩家隨時中途加入；🛠️ 維修中顯示倒數 */
  var el=$("liveStatus");if(!el)return;
  if(MAINT.active){
    var mTxt="🛠️ 伺服器後臺自動維修（本局照常循環）（每日凌晨 05:00–06:00 台灣時間）· 距後臺維修結束還有 "+maintFmt(MAINT.remainSec)+" · 後臺維修不中斷本局循環、玩家照常隨時加入、進度已存檔，不用重整";
    if(el.textContent!==mTxt)el.textContent=mTxt;
    if(!joined){var wsM2=$("waitStatus");if(wsM2&&wsM2.textContent!==mTxt)wsM2.textContent=mTxt;
      var csM=$("connStatus");if(csM)csM.textContent="● 🛠️ 後臺自動維修中（本局照常循環、玩家隨時加入）· 距維修結束 "+maintFmt(MAINT.remainSec)+"）· 🤖 電腦24H自動循環、凌晨5點後臺維修不中斷循環";}
    return;}
  var humans=matchHumanCount();
  var mapTxt="🗺️ 固定地圖「"+MAP.icon+MAP.name+"」";
  var txt=matchState==="settlement"
    ?"🏁 ♾️ 唯一一局結算中 · 本局下一輪 "+Math.max(0,Math.ceil(settleLeft))+" 秒後自動開始 · "+mapTxt+" · 選職業立即加入本局（結算中加入點職業可直接進下一輪，不用等倒數）"
    :((humans>0?"🔴 ♾️ 唯一一局進行中（真人 "+humans+"/"+TOTAL_UNITS+" · 其餘電腦補位，玩家隨時加入）： "
               :"🤖 電腦24H自動循環唯一一局（六組共30名電腦全自動，玩家隨時加入）： ")+mapTxt+" · "+(phase===1?"打怪＋PK（3分鐘）":postSiege?"攻城結束後雙城對戰（兩城各八名弓手、八名城堡警衛守城）":siegeName()+"奪冠（"+(isBigSiege()?"5":"3")+"分鐘）")+" · 剩餘 "+
      fmtTime(phase===1?Math.max(0,timeLeft-SIEGE_TIME-POST_TIME):timeLeft)+
      (crownHolder>=0?" · 👑 "+FACTIONS[crownHolder].name+"守城":phase===2&&!KING.alive&&crownDropped?" · 👑 皇冠已從守護塔掉落，直接奪冠":phase===2&&!KING.alive?" · 🗼 反王已倒下，打守護塔掉王冠":phase===1&&bossRef&&bossRef.alive?" · 🌌 世界王「"+bossRef.name+"」圍攻中":"")+
      " · 選職業加入換掉一個電腦位，有玩家加入就從打怪時間開始（一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人）");
  if(!joined){var ws=$("waitStatus"),wsTxt="♾️ 永遠只有一局循環中（電腦24H自動對戰，玩家隨時加入）— "+(matchState==="settlement"?"結算中，本局下一輪即將自動開始":phase===1?"野外打怪＋PK中（3分鐘）":postSiege?"攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）（其他血盟自由加入陣營）":siegeName()+"奪冠中（"+(isBigSiege()?"5":"3")+"分鐘）")+" · "+mapTxt+" · 選職業加入（換掉一個電腦位）就從打怪時間開始，一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人 · 🛠️ 凌晨5點後臺維修不中斷循環（距後臺維修 "+maintFmt(MAINT.toStartSec)+"）";
    if(ws&&ws.textContent!==wsTxt){ws.textContent=wsTxt;perfWrite(1);}
    var cs=$("connStatus");
    if(cs&&(typeof lobbyInfoText==="undefined"||!lobbyInfoText)&&cs.textContent!=="👥 上線人數：真人 0 人"){cs.textContent="👥 上線人數：真人 0 人";perfWrite(1);}}
  if(el.textContent!==txt)el.textContent=txt;
}
function restoreCoreHud(){ /* 以前的地圖/血條/商店/魔法欄還回來（2026-12-28）：常駐顯示，舊存檔關閉狀態/UI修復位移一律還原，不再被藏起來 */
  if(!joined)return;
  ["miniWrap","playerBars","magicBar","shopBtn","goldChip"].forEach(function(id){
    var el=$(id);if(!el)return;
    if(el.classList.contains("hudHidden"))el.classList.remove("hudHidden");
    if(el.style.display==="none")el.style.display="";
    if(el.style.translate){el.style.translate="";el._uiDx=0;el._uiDy=0;} /* UI修復曾把介面移出畫面就拉回原位 */
    if(el.style.visibility==="hidden")el.style.visibility="";
    if(el.style.opacity==="0")el.style.opacity="";
  });
  if(typeof GAME_SETTINGS!=="undefined")GAME_SETTINGS.barsOpen=true; /* 血條常駐：舊設定關閉也還回來 */
}
function updateHUD(force){
  var _uiT0=performance.now();
  /* UI 量測調整：事件連續觸發的強制更新（受傷/治療/買東西同幀多次）合併成一次，
     90ms 內只跑第一次＋尾隨補一次，DOM 不被高頻更新塞住（先量測：UI 更新是瓶頸項） */
  if(force&&_uiT0-(updateHUD._last||0)<160){ /* 修卡片：戰鬥事件連發的強制HUD合併到160ms一次，主執行緒留給移動與戰鬥 */
    if(!updateHUD._pend)updateHUD._pend=setTimeout(function(){updateHUD._pend=0;updateHUD(true);},160);
    return;}
  if(force&&joined&&typeof window.__bgBusy==="function"&&window.__bgBusy()&&!window.__leaving){
    if(!updateHUD._pend)updateHUD._pend=setTimeout(function(){updateHUD._pend=0;updateHUD(true);},300);
    return;} /* 修進場卡住：正卡時戰鬥事件的強制HUD延300ms合併，不在模擬步進裡重建魔法/BUFF欄 */
  updateHUD._last=_uiT0;
  hudTick++;
  if(hudTick%20===1)restoreCoreHud(); /* 地圖/血條/商店/魔法欄常駐巡檢：被藏就立刻還回來（低頻不卡） */
  if(player&&joined){
    var hpw=Math.round(clamp(player.hp/player.maxHp*100,0,100)); /* 整數%：血量微變不重寫樣式；transform 不觸發 layout */
    if(hudCache.hpW!==hpw){hudCache.hpW=hpw;$("hpFill").style.transform="scaleX("+(hpw/100)+")";perfWrite(1);}
    var mpw=Math.round(clamp(player.mp/player.maxMp*100,0,100));
    if(hudCache.mpW!==mpw){hudCache.mpW=mpw;$("mpFill").style.transform="scaleX("+(mpw/100)+")";perfWrite(1);}
    setTextCached("mpText",Math.ceil(player.mp)+" / "+player.maxMp);
    setTextCached("hpText",player.alive?Math.ceil(player.hp)+" / "+player.maxHp:"陣亡 — "+Math.ceil(player.respawn)+" 秒後"+(respawnPlace(player)==="castle"?"亞丁城王座大廳":respawnPlace(player)==="main"?"亞丁城鎮":"自己血盟村莊")+"復活"); /* 持冠血盟亞丁城重生＞買盟屋亞丁＞自己村莊 */
    setTextCached("goldChip","🪙 金幣 "+(player.gold||0).toLocaleString("en-US"));
    setTextCached("pNameLine",vipTag(player)+player.name+" "+FACTIONS[player.faction].icon+CLASSES[player.cls].name+
" "+progLabel(player)+" "+Math.floor(player.xp)+"/"+xpNext(player.level)+
(bestEnhance(player)>0?" 🔨+"+bestEnhance(player):""));
var rb=$("recallBtn"); /* 回捲不讀秒：持冠回城；買了盟屋按回捲直接回主村；沒盟屋回自己村莊 */
if(rb){var toCastle=canFlyToCastle(player),toHouse=!toCastle&&hasClanHouse(player);
var rtxt=!player.alive?(toCastle?"📜 回捲·回城（陣亡中）":toHouse?"📜 回捲·回主村（陣亡中）":"📜 回捲·回村（陣亡中）"):
  toCastle?(zoneOf(player.x,player.y)===2?"📜 回捲·回城滿血":"👑 回捲 · 回城"):
  toHouse?(inMainVillage(player.x,player.y)?"📜 主村·已滿血":"📜 回捲·回主村"):
  inOwnVillage(player)?"📜 村莊·已滿血":"📜 回捲 · 回村";
if(hudCache.recallTxt!==rtxt){hudCache.recallTxt=rtxt;rb.textContent=rtxt;
rb.classList.toggle("castle",toCastle);
rb.classList.toggle("cd",!player.alive||(!toCastle&&(toHouse?inMainVillage(player.x,player.y):inOwnVillage(player))));}}
    var _cb=$("castleBtn"),_cs=canFlyToCastle(player); /* 回城鈕：持冠才顯示（量測發現從未被打開） */
    if(_cb&&hudCache.castleShow!==_cs){hudCache.castleShow=_cs;_cb.style.display=_cs?"block":"none";perfWrite(1);}
    updatePhaseClock(); /* 左上三段時間（打怪／攻城／攻城結束） */
    updateMagicBar(force); /* 魔法欄跟HUD同頻（冷卻秒數/施放亮起要即時） */
    if(force||hudTick%((typeof LAGGOV!=="undefined"&&LAGGOV.level>=2)?4:2)===0)updateMmoHud(); /* 🚦防LAG L2：小地圖/任務再降頻 */ /* 慢路：區域/小地圖/變身鈕隔次更新，UI 更新耗時減半 */
  }
  if(_uiT0-PERF.chipAt>=1000){PERF.chipAt=_uiT0; /* 量測牌每秒更新、只留短數字不擋視窗；詳情在標題/選單 */
    setTextCached("perfChip","📐 "+Math.round(1000/Math.max(1,PERF.frameEma))+"FPS "+
      PERF.frameEma.toFixed(0)+"ms 模"+PERF.stepEma.toFixed(0)+" 畫"+PERF.drawEma.toFixed(0)+
      " UI"+PERF.uiEma.toFixed(0)+" ×"+speed+((typeof LAGGOV!=="undefined"&&LAGGOV.level>0)?" 🚦L"+LAGGOV.level:""));
    if(_uiT0-(PERF.chipTitleAt||0)>=5000){PERF.chipTitleAt=_uiT0;
      var _chip=$("perfChip");
      if(_chip)_chip.title=perfText()+" · "+perfBaseText()+" · "+
        (window.__UI_FIX?window.__UI_FIX.text(false):"")+sysShort(false)+HWACCEL.text(false)+
        (window.__LAG?window.__LAG.text(false):"")+(window.__REPAIR?window.__REPAIR.text(false):"")+
        "（點我立刻重測）";}}
  perfUi(performance.now()-_uiT0);
}
var magicBarCls="",equipBarSig="",buffBarSig="";
var _slotCache={}; /* 魔法格節點快取：不再每格 querySelector、無條件寫樣式/切 class（UI 更新瓶頸優化） */
function setSlot(id,cdLeft,cdMax,flashAt,nomp,secText,nowMs){
  var st=_slotCache[id];
  if(!st){var el=$(id);if(!el)return;
    st=_slotCache[id]={el:el,sec:el.querySelector(".msec"),cd:-1,txt:null,cast:null,ready:null,nomp:null};}
  var pct=cdMax>0?Math.round(clamp(cdLeft/cdMax*100,0,100)/4)*4:0; /* 冷卻遮罩4%一階，少寫樣式少重繪 */ /* 冷卻遮罩整數%：沒變就不寫 */
  if(st.cd!==pct){st.cd=pct;st.el.style.setProperty("--cd",pct);perfWrite(1);}
  var txt=secText!=null?String(secText):(cdLeft>0.05?String(Math.ceil(cdLeft)):"");
  if(st.txt!==txt){st.txt=txt;if(st.sec)st.sec.textContent=txt;perfWrite(1);}
  var cast=(nowMs||performance.now())-flashAt<420,ready=cdLeft<=0.05&&!nomp,nm=!!nomp;
  if(st.cast!==cast){st.cast=cast;st.el.classList.toggle("cast",cast);perfWrite(1);}
  if(st.ready!==ready){st.ready=ready;st.el.classList.toggle("ready",ready);perfWrite(1);}
  if(st.nomp!==nm){st.nomp=nm;st.el.classList.toggle("nomp",nm);perfWrite(1);}
}
var learnedBarSig="",_learnedSkills=[],_learnedKey="";
function updateLearnedBar(){ /* 魔法欄第11~20格：已學職業魔法（依階級高→低），空位提示去商店學 */
  if(!player)return;
  var key=player.cls+"|"+(player.skills||[]).join(",");
  if(key!==_learnedKey){_learnedKey=key; /* 已學技能沒變就不重新 map/filter/sort */
    _learnedSkills=(player.skills||[]).map(skillById).filter(Boolean)
      .filter(function(sk){return !sk.cls||sk.cls===player.cls;})
      .sort(function(a,b){return (b.tier||0)-(a.tier||0);});}
  var skills=_learnedSkills;
  var sig=_learnedKey; /* key 已含職業與技能清單，不再重組簽名字串 */
  if(sig!==learnedBarSig){learnedBarSig=sig;
    for(var i=1;i<=10;i++){
      var el=$("msL"+i);if(!el)continue;
      var sk=skills[i-1];
      el.classList.toggle("empty",!sk);
      el.querySelector(".mic").textContent=sk?sk.icon:"📚";
      el.querySelector(".mname").textContent=sk?sk.name:"抽獎箱技能書";
      el.title=sk?((sk.tier?sk.tier+"階"+(sk.element||"")+"魔法 · ":"")+(sk.desc||sk.name)+(sk.passive?"（被動）":" · 自動施放")):
        "空位：在村莊商店 NPC 買自己職業的魔法（魔法師一～十階、妖精/黑暗妖精屬性魔法、王族/騎士技能），學了自動進這格施放";
    }
    var lb=$("learnedBar");if(lb)lb.style.display="none"; /* 已學魔法併入20格魔法欄，不再另佔一列擠畫面 */
  }
  var _nowL=performance.now();
  for(var j=1;j<=10;j++){
    var sk2=skills[j-1];
    if(!sk2){setSlot("msL"+j,0,1,0,true,"",_nowL);continue;}
    if(sk2.passive){setSlot("msL"+j,0,1,0,false,"被動",_nowL);continue;}
    var cd=player.skillCds?Math.max(0,player.skillCds[sk2.id]||0):0;
    setSlot("msL"+j,cd,sk2.cd,castFlash.learned[sk2.id]||0,player.mp<sk2.mp,null,_nowL);
  }
}
var _buffSecs=[],_buffBarAct=[];
function updateBuffBar(){ /* BUFF 狀態列：十種＋職業狀態；組合沒變只更新秒數，不重建 DOM */
  var el=$("buffBar");if(!el||!player)return;
  var mask=buffMask(player);
  if(mask!==buffBarSig){buffBarSig=mask;perfWrite(1);
    _buffBarAct=[];
    for(var i=0;i<BUFF_DEFS.length;i++)if(mask&(1<<i))_buffBarAct.push(BUFF_DEFS[i]);
    var cnt=_buffBarAct.length,html="";
    if(cnt)html='<span class="bchip" style="border-color:#ffd75e">✨ BUFF '+cnt+'/10種</span>'+
      _buffBarAct.map(function(d){
        return '<span class="bchip" title="'+d.label+'（全隊共享）" style="border-color:'+d.color+'">'+d.ic+" <b></b></span>";}).join("");
    else html='<span class="bchip empty">✨ BUFF 0/10種 · 自動施放增益魔法</span>';
    CLASS_STATE_DEFS.forEach(function(d){
      if(player[d.field]>0){_buffBarAct.push(d);
        html+='<span class="bchip" title="'+d.label+'" style="border-color:'+d.color+'">'+d.ic+" <b></b></span>";}});
    el.innerHTML=html;
    _buffSecs=Array.prototype.slice.call(el.querySelectorAll("b"));}
  for(var j=0;j<_buffBarAct.length;j++){var d2=_buffBarAct[j];
    var rem=buffDefOf(d2.field)?buffRemain(player,d2):(player[d2.field]||0);
    var t=Math.ceil(rem)+"秒";
    if(_buffSecs[j]&&_buffSecs[j].textContent!==t){_buffSecs[j].textContent=t;perfWrite(1);}}
}
function updateMagicBar(force){ /* 二十格魔法欄：普攻＋職業魔法×2＋強襲＋範圍＋BUFF共十種＋藥水，冷卻/亮起/藥水數量 */
  if(!player)return;
  var _t0=performance.now();
  var c=CLASSES[player.cls];
  if(magicBarCls!==player.cls){ /* 換職業時更新魔法圖示與名稱 */
    magicBarCls=player.cls;
    [1,2,3,4].forEach(function(n){
      var el=$("msS"+n);
      if(el){el.querySelector(".mic").textContent=c["s"+n].ic;el.querySelector(".mname").textContent=c["s"+n].name;}
    });
  }
  var _nowM=performance.now();
  setSlot("msAtk",Math.max(0,player.atkTimer),c.atkCd,castFlash.atk,false,"",_nowM);
  [1,2,3,4,5,6,7,8].forEach(function(n){
    var def=skillDefOf(player,n);
    setSlot("msS"+n,Math.max(0,player["s"+n+"Cd"]),def.cd,castFlash["s"+n],player.mp<def.mp,null,_nowM);
  });
  setSlot("msPot",Math.max(0,player.potCd||0),POT_CD,castFlash.pot,potions<=0,"×"+potions,_nowM);
  if(force||hudTick%(QUALITY.tier>=2?4:2)===0){updateLearnedBar(); /* 修進場卡住：低畫質已學/BUFF/裝備欄再降頻，冷卻主格仍即時 */
  updateBuffBar();
  updateEquipBar();}
  perfPart("magic",performance.now()-_t0);
}
function updateEquipBar(){ /* 魔法欄上方裝備欄：裝備沒變不重建四格 DOM（金幣/共享變動只更新摘要文字）— UI 更新優化 */
  if(!player||!player.equip)return;
  var sig=equipSig(player);
  if(sig!==equipBarSig){equipBarSig=sig;perfWrite(4);
  EQUIP_SLOTS.forEach(function(sl){
    var el=$("eq"+sl.key.charAt(0).toUpperCase()+sl.key.slice(1));
    if(!el)return;
    var it=player.equip[sl.key];
    if(it){
var q=QUALITIES[it.quality],enh=it.enhance||0;
el.className="eslot"+(it.quality>=5?" mythic":"")+(enh>=MAX_ENHANCE?" maxed":enh>0?" enhanced":""); /* 🐉世界王裝備紫金脈動光效 */
el.style.borderColor=q.color;
el.title=""+it.name+(enh>0?" +"+enh:"")+"（"+itemStatText(it)+"）— 撿到相同的重覆裝備自動強化+1，最高+100";
el.innerHTML='<span class="eic">'+it.icon+'</span><span class="ename" style="color:'+q.color+'">'+
(enh>0?"+"+enh+" ":"")+q.name+"·"+sl.label+"</span>"+
(enh>0?'<span class="enh">+'+enh+"</span>":"");
    }else{
      el.className="eslot empty";el.style.borderColor="";
      el.title=sl.label+"（空）— 打怪掉落後自動撿起穿上，重覆裝備強化+1到+100";
      el.innerHTML='<span class="eic">'+sl.icon+'</span><span class="ename">'+sl.label+"（空）</span>";
    }
  });}
  var _bq=bestEquipQuality(player),_be=bestEnhance(player);
  var _sumKey=(player.gold||0)+"|"+_bq+"|"+Math.round(player.equipAtk*100)+"|"+Math.round(player.equipDef*100)+"|"+
    player.equipHp+"|"+_be+"|"+Math.round((player.bonusCrit||0)*100)+"|"+Math.round((player.bonusDodge||0)*100)+"|"+
    Math.round((player.bonusSpd||0)*100)+"|"+Math.round((player.bonusAspd||0)*100)+"|"+(player.bonusMp||0)+"|"+(player.sharedXpTotal||0);
  if(_sumKey!==updateEquipBar._sumKey){updateEquipBar._sumKey=_sumKey; /* 摘要沒變不重組長字串 */
  setTextCached("equipSum","🪙金幣 "+(player.gold||0)+(_bq>=5?" · 🐉世界王裝備":"")+" · 🎁裝備 攻擊+"+Math.round(player.equipAtk*100)+"% 防禦+"+
Math.round(player.equipDef*100)+"% 生命+"+player.equipHp+
(_be>0?" · 🔨最高強化 +"+_be+"/+100":" · 🔨重覆裝備強化+1")+
" · ✨固定附加 暴擊+"+Math.round((player.bonusCrit||0)*100)+"% 閃避+"+Math.round((player.bonusDodge||0)*100)+"% 移速+"+Math.round((player.bonusSpd||0)*100)+"% 攻速+"+Math.round((player.bonusAspd||0)*100)+"% 魔力+"+(player.bonusMp||0)+
" · 🤝BUFF全隊共享 · 共享經驗 "+(player.sharedXpTotal||0));}
}
function renderMenuStandings(force){
  if(winOpen!=="winMenu"&&!force)return; /* 選單沒開就不重建 DOM（降低 LAG） */
  var maxBotLv=1;units.forEach(function(u){if(!isHumanUnit(u)&&u.level>maxBotLv)maxBotLv=u.level;});
  var ms=$("menuStatus");
  if(ms){
    var musicTxt=MUSIC_LABEL[musicMode]||"🎵 音樂";
    var msHtml="♾️ 唯一一局循環（玩家隨時加入）· "+(matchState==="settlement"?"🏁 結算中":phase===1?"🐺 第一階段 打怪＋PK 3分鐘（野外音樂、血盟共享經驗、怪掉裝備自動穿、重覆強化到+100）":postSiege?"🏰 第三階段 攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）（兩軍陣營互打破對方城門打守護塔掉王冠、兩城箭塔守城、奪冠後音樂只有奪冠血盟聽得到、其他血盟聽野外音樂）":"⚔️ 第二階段 "+siegeScaleText()+"（攻城音樂、三個門各兩名弓箭手、各方拼命搶城奪冠、電腦會自己打怪打人）")+
      "<br>🌐 "+(typeof netText!=="undefined"&&netText?netText:"單機 · 電腦補滿 30 人")+(typeof netRosterNames==="function"&&netRosterNames()?"<br>👥 線上真人："+netRosterNames():"")+
      (netRole!=="solo"?"（伺服器對局持續進行，開選單不暫停全場）":"（選單開啟時對局暫停）")+
      "<br>🏰 外城左右兩門 "+(phase===1?"關閉（攻城開放）":gateText(false)+"（各"+GATE_MAX+"）")+
" · 🚪 內城一門 "+(phase===1?"攻城開放":gateText(true)+"（各"+INNER_MAX+"）")+
"（兩層城門左右各兩層塔樓、城堡弓箭手六名）"+
" · 👑 反王肯恩 "+(phase===1?"王座大廳守護中":KING.alive?Math.ceil(KING.hp)+" / "+KING_MAX:"已倒下（本輪不再復活）")+
" · 🔮 魔女賽尼斯守南城 "+(phase===1?"南城王座（黑魔法回復／詛咒，攻城時攻擊闖入者）":WITCH.alive?Math.ceil(WITCH.hp)+" / "+WITCH_MAX+"（守南城王座，會攻擊闖入者）":"已倒下（本輪不再出現）")+
" · 🗼 中庭守護塔 "+(crownDropped?"已打破，皇冠掉落可奪":Math.ceil(towerHp)+" / "+TOWER_MAX+"（打破掉皇冠可奪，不需再殺君主）")+
"<br>"+(crownHolder>=0?"👑 "+FACTIONS[crownHolder].name+"持有王冠守城中：成員在亞丁城裡重生、內城門自由進出；再打破中庭守護塔掉皇冠即可再奪冠，不需殺君主":phase===2&&!KING.alive&&crownDropped?"👑 皇冠已從守護塔掉落 — 直接奪冠":phase===2&&!KING.alive?"🗼 反王肯恩已倒下 — 打破中庭守護塔掉皇冠可奪，不需再殺君主":"👑 皇冠在中庭守護塔頂，反王肯恩與魔女賽尼斯在王座旁守塔干擾；打破中庭守護塔掉皇冠可奪，不需再殺君主")+
"<br>"+castleTaxText()+
"<br>"+(phase===1?(bossRef&&bossRef.alive?"🌌 世界王「"+bossRef.name+"」在"+(bossRef.spotLabel||"野外")+"圍攻中，血量 "+Math.ceil(bossRef.hp)+" / "+bossRef.maxHp+"（打死掉史詩～傳說裝備、低機率神話＋大量經驗共享＋祝福BUFF）":"👹 怪物 BOSS 約 "+Math.max(0,Math.ceil(bossTimer))+" 秒後在野外出現，各血盟自動組隊圍攻"):"🌌 世界王 已退回荒原（攻城階段）")+
"<br>✨ 二十格魔法欄＋BUFF："+(player?BUFF_DEFS.filter(function(d){return buffActive(player,d);}).map(function(d){return d.ic+d.label+" "+Math.ceil(buffRemain(player,d))+"秒";}).join(" · ")||"目前無 BUFF（自動施放增益魔法）":"")+
" · 🧪 藥水 "+potions+" / "+potionStartCount()+" 瓶（開場 100 瓶"+(myVipRewards().potions?"＋VIP/VVIP獎勵"+myVipRewards().potions+"瓶":"")+"低血自動喝）"+(vipRewardText()?"<br>"+vipRewardText():"")+
"<br>📜 回捲：畫面右側按鈕或 H 鍵，不讀秒、瞬間滿血滿魔"+(player&&crownHolder===player.faction?" · 👑 你的血盟持有王冠：按回捲直接回亞丁城王座大廳（回城），回城按鈕／C 鍵同效":" · 買了盟屋按回捲直接回主村、沒盟屋回自己村莊；奪城持有王冠後按回捲改為直接回城")+" · 🗺 M 世界地圖探索傳送 · 🧸 T 變身卡"+
      " · "+musicTxt+(musicOn?"":"（已靜音）")+" · 🔊 音效"+(sfxOn?"開（音量 "+Math.round(sfxVol*100)+"%，大廳/選單可調）":"關")+
      (player?"<br>🎁 你的裝備："+equipDetailText(player)+
"<br>🤝 血盟共享經驗：你已累計分到 "+(player.sharedXpTotal||0)+"（隊友遠處打怪／殺人你也分得到，全血盟一起升級）":"")+
      (player?"<br>🌟 全部一級開始：你 "+progLabel(player)+"（經驗 "+Math.floor(player.xp)+"/"+xpNext(player.level)+"），最高100級封頂、不再有1轉也不再循環，玩家與電腦每輪都從1級重升":"")+
      (player?"<br>🪙 金幣 "+(player.gold||0)+"（打怪/BOSS/殺人掉落自動撿起，跨輪保留）· 🛒 商店只有抽獎箱（抽不到神武）（已學 "+(player.skills||[]).length+" 招）· 🏠 盟屋 "+clanHouseCount(player.faction)+"/1（主村） 間（血盟總金幣 "+clanGoldTotal(player.faction)+"/8000，達8000自動集資購買；成員盟屋範圍快速回復＋能力加成）· 🏰 買盟屋後攻城在主村亞丁城鎮復活、回捲直接回主村（沒買回自己村莊）；持冠血盟在亞丁城裡重生、內城門自由進出":"")+
"<br>⬆️ 電腦最高 Lv."+maxBotLv+"／100（每輪歸1級重新衝刺）· 全場平均 Lv"+Math.round(FIELD_T+1)+"（怪物/BOSS/城門/反王肯恩隨全場等級固定不變）"+
"<br>⚙️ 解析度"+resModeLabel()+"·畫面"+screenModeLabel()+"·固定不跳動（"+["高","中","低","省電"][QUALITY.tier]+"）· 約 "+Math.round(QUALITY.fps)+" FPS · 目標 "+qTargetFps()+" FPS"+(QUALITY.batterySaver?" · 🔋低電量省電中":QUALITY.idleSaver?" · 💤掛機省電中（操作即恢復）":"")+"<br>"+perfText()+"<br>"+perfBaseText()+"<br>"+sysText()
      +" · 地圖 "+WORLD.w+"×"+WORLD.h+" 🗺️本輪固定地圖「"+MAP.icon+MAP.name+"」（六村固定弧形分佈、獵場/世界王/樹林每輪固定、電腦24H自動循環、隨時中途加入換掉電腦位）";
    if(ms._h!==msHtml){ms._h=msHtml;ms.innerHTML=msHtml;}
  }
  var el=$("menuStandings");
  if(el){var stHtml=FACTIONS.map(function(f,i){
    var us=units.filter(function(u){return u.faction===i;});
    var alive=us.filter(function(u){return u.alive;}).length;
    var avg=us.reduce(function(a,u){return a+u.level;},0)/Math.max(1,us.length);
var avgRb=us.reduce(function(a,u){return a+(u.rebirth||0);},0)/Math.max(1,us.length);
var avgEq=us.reduce(function(a,u){return a+(u.equipScore||0);},0)/Math.max(1,us.length);
var totGold=us.reduce(function(a,u){return a+(u.gold||0);},0);
var avgLoop=us.reduce(function(a,u){return a+(u.loop||0);},0)/Math.max(1,us.length);
return '<div class="srow"><span class="dot" style="background:'+f.color+'"></span>'+
'<span class="fname">'+f.icon+' '+f.name+(player&&joined&&i===player.faction?"（你）":"")+(crownHolder===i?" 👑":"")+'</span>'+
'<span class="meta">均Lv'+avg.toFixed(1)+' · 🪙'+totGold+' · 🏠盟屋'+clanHouseCount(i)+(crownHolder===i?' · 🏰稅收'+castleTaxTotal[i]+'（稅率'+castleTaxRatePct()+'%）':'')+' · 存活 '+alive+'/'+teamSize(i)+' · 擊殺 '+kills[i]+' · 🏆'+career.wins[i]+'</span></div>';
  }).join("");if(el._h!==stHtml){el._h=stHtml;el.innerHTML=stHtml;}}
  var mc=$("menuCareer"),mcTxt=(player?"🌟 你的等級："+progLabel(player)+"（經驗 "+Math.floor(player.xp)+"/"+xpNext(player.level)+"）· 攻擊×"+player.atkMul.toFixed(2)+"／生命上限"+player.maxHp+"／防禦"+Math.round(player.def*100)+"% · 🪙金幣 "+(player.gold||0)+" · 🏠盟屋 "+clanHouseCount(player.faction)+"/1（主村） · 最高100級封頂、不再轉生循環｜":"")+
    "🏆 累計戰績：勝場 "+myCareer.wins+" · 奪冠 "+myCareer.captures+" · 擊殺 "+myCareer.kills+"（共 "+myCareer.matches+" 輪）";
  if(mc&&mc.textContent!==mcTxt){mc.textContent=mcTxt;perfWrite(1);}
  renderTaxPanel(); /* 城堡稅收面板：稅率/金庫/君主調稅 */
}
var tickerTimer=null;
function feed(msg){ /* 短暫提示小字（無視窗），幾秒後自動消失；正卡時合併300ms只顯示最新一則，不在戰鬥步進裡連續寫DOM */
  var t=$("ticker");if(!t||!joined)return;
  var nowF=performance.now();
  if(typeof window.__bgBusy==="function"&&window.__bgBusy()&&nowF-(feed._at||0)<((typeof LAGGOV!=="undefined"&&LAGGOV.level>=2)?900:300)){
    feed._pending=msg;
    if(!feed._timer)feed._timer=setTimeout(function(){feed._timer=0;if(feed._pending)feed(feed._pending);feed._pending=null;},((typeof LAGGOV!=="undefined"&&LAGGOV.level>=2)?920:320));
    return;}
  feed._at=nowF;feed._pending=null;
  if(t.textContent!==msg)t.textContent=msg;
  t.style.opacity=1;
  clearTimeout(tickerTimer);
  tickerTimer=setTimeout(function(){t.style.opacity=0;},4200);
}
var annTimer=null;
function announce(big,sub,myth){ /* myth=true：🐉世界王級公告（紫金大字＋神話彈幕在右下方飛） */
  chatLine(myth?"神話":"系統",myth?"myth":"sys",null,null,big+(sub?" — "+sub:""),myth?"myth":"sys"); /* 系統公告／奪冠／世界王 同步變彈幕（大廳觀戰也看得到世界在打） */
  /* 📢 公告真人男聲：每則系統公告都用真人男聲唸出標題（去圖示、只唸重點，神話級公告優先插播） */
  if(joined&&typeof voiceSay==="function"){
    var sayTxt=String(big||"").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,"").replace(/\s+/g," ").trim();
    if(sayTxt)voiceSay(sayTxt.slice(0,42),!!myth);
  }
  if(!joined)return; /* 大廳選角不跳公告橫幅擋畫面，彈幕照飛 */
  var a=$("announce");
  a.classList.toggle("myth",!!myth);
  if(!announce._big){announce._big=a.querySelector(".big");announce._sub=a.querySelector(".sub");}
  announce._big.textContent=big;
  announce._sub.textContent=sub||"";
  a.style.opacity=1;clearTimeout(annTimer);
  annTimer=setTimeout(function(){a.style.opacity=0;},3500);
}
/* ================= 結算 → 重選角色 → 電腦自動下一輪（24H自動循環，沒真人也倒數循環下一輪） ================= */
function countMyCareer(winner){
  if(!joined||!player)return;
  myCareer.matches++;myCareer.kills+=player.kills||0;
  if(winner===player.faction||(DUAL&&dualSideOf(player.faction)===dualWinnerSide()))myCareer.wins++; /* 雙城同邊盟友也算勝場 */
}
function enterSettlement(){
  if(matchState==="settlement")return;
  shells=[]; /* 結算停擲投石火球，焦土彈坑留著慢慢淡掉 */
  matchState="settlement";settleLeft=SETTLE_TIME; /* 結算倒數照常進行，沒真人也自動開下一輪（電腦24H） */
  var winner=crownHolder;
  if(DUAL)winner=dualOwner(dualWinnerSide()); /* 雙城對戰：獲勝邊城主為本輪贏家 */
  else if(winner<0){
    var best=-1;winner=0;
    for(var i=0;i<FACTIONS.length;i++){var sc=holdTime[i]*10+kills[i];if(sc>best){best=sc;winner=i;}}
  }
  if(crownHolder>=0)payoutCastleTax(crownHolder,"本輪結算"); /* 城堡稅收最後結算分給持冠血盟 */
  lastWinner=winner;
  pendingClass=null; /* 每輪結算重新選；沒選沿用上一輪 */
  career.matches++;
  if(DUAL){dualSideFactions(dualWinnerSide()).forEach(function(f){career.wins[f]++;}); /* 獲勝邊三盟都記勝場 */
    if(DUAL.winner<0)units.forEach(function(u){if(dualSideOf(u.faction)===dualWinnerSide())gainGold(u,150,"雙城獲勝");});}
  else career.wins[winner]++;
  for(var j=0;j<FACTIONS.length;j++){career.captures[j]+=captures[j];career.kills[j]+=kills[j];}
  countMyCareer(winner);
  saveProgress(true); /* 結算存檔：真人等級/轉數與真人金幣保留，電腦下一輪金幣歸0、等級歸1、其它歸0 */
  showSettlement(winner); /* 觀戰時不跳視窗，選角視窗的即時戰況會顯示結算倒數 */
  updateLiveStatus();
  if(joined){
    syncPhaseMusic(); /* 結算：奪冠隊伍續聽奪冠後音樂、其他隊伍聽《城牆凱旋》收尾，下一輪全員回野外樂 */
    playTransition("settle","🏆 唯一一局結算",DUAL?dualCastleName(dualWinnerSide())+"邊獲勝（"+dualSideNames(dualWinnerSide())+"）— 比分 北城 "+Math.floor(DUAL.score[0])+" : "+Math.floor(DUAL.score[1])+" 南城，"+SETTLE_TIME+" 秒後自動開始下一輪":FACTIONS[winner].name+" 贏得亞丁城 — "+SETTLE_TIME+" 秒後自動開始下一輪，可重選職業","🏆");
    var winPrince=princeOf(winner);
    addSystemChat("🏁 唯一一局結算："+FACTIONS[winner].name+" 獲勝，"+SETTLE_TIME+" 秒後自動開始下一輪（可重選職業），結算紀錄上鏈中…");
    var _settleBlk="唯一一局結束（三分鐘打怪＋"+(bigSiegeTriggered?"大攻城五分鐘":"一般攻城三分鐘")+"＋攻城結束後雙城對戰三分鐘）｜"+FACTIONS[winner].name+" 獲勝｜"+FACTIONS.map(function(f,i){
        var avg=units.filter(function(u){return u.faction===i;}).reduce(function(a,u){return a+u.level;},0)/teamSize(i);
        var avgRb=units.filter(function(u){return u.faction===i;}).reduce(function(a,u){return a+(u.rebirth||0);},0)/teamSize(i);
        return f.name+" 平均Lv."+avg.toFixed(1)+"／打怪 "+mobKills[i]+"／守城 "+fmtTime(holdTime[i])+"／奪冠 "+captures[i]+"／擊殺 "+kills[i]+"／累計勝場 "+career.wins[i];
      }).join("；")+"｜玩家「"+getPlayerName()+"」（"+(player?FACTIONS[player.faction].name+" "+CLASSES[player.cls].name+" "+progLabel(player)+" 打怪 "+player.mobKills:"")+"）"+(player&&winner===player.faction?" 勝利":"")+"｜本局下一輪自動開始";window.__idleRun(function(){addBlock("勝負結算",_settleBlk,true);},4000,0,"settle-block",true); /* 結算內容先擷取、寫鏈排空閒時段：開局到結束不LAG */
  }
  updateHUD(true);
}
function updateNextMatchLabel(){
  setTextCached("nextMatch","♾️ 永遠只有一局循環 — 本局下一輪將在 "+Math.max(0,Math.ceil(settleLeft))+" 秒後自動開始（🎲 固定地圖，沒真人也照常循環） — 點職業立即以新職業進入下一輪，不選沿用上一輪；玩家隨時可加入本局");
}
function showSettlement(winner){
  if(typeof renderEndProof==="function")setTimeout(renderEndProof,0); /* 結算視窗打開才畫上鏈證明 */
  if(winner===undefined||winner<0)winner=lastWinner;
  $("endTitle").textContent=DUAL?((player&&dualSideOf(player.faction)===dualWinnerSide())?"🏆 雙城勝利！"+dualCastleName(dualWinnerSide())+"邊獲勝":"🏰 雙城對戰結束 · "+dualCastleName(dualWinnerSide())+"邊獲勝")
    :(player&&winner===player.faction)?"🏆 勝利！"+FACTIONS[winner].name+"稱王":"唯一一局攻城結束";
  $("endSub").textContent="唯一一局結束（三分鐘打怪＋"+(bigSiegeTriggered?"大攻城五分鐘":"一般攻城三分鐘")+"＋攻城結束後雙城對戰三分鐘）· "+
    (DUAL?("⚔️ 雙城對戰：北城亞丁城（"+dualSideNames(0)+"）對南城艾爾摩城（"+dualSideNames(1)+"），比分 北城 "+Math.floor(DUAL.score[0])+" : "+Math.floor(DUAL.score[1])+" 南城，守護塔 北城 "+Math.ceil(DUAL.hp[0]/DUAL.maxHp*100)+"%／南城 "+Math.ceil(DUAL.hp[1]/DUAL.maxHp*100)+"% — "+dualCastleName(dualWinnerSide())+"邊獲勝，城主 "+FACTIONS[winner].name+" 稱王")
      :FACTIONS[winner].name+" 贏得亞丁城"+(crownHolder===winner?"，王冠在手，君臨天下！":"（以守城時間與戰績判定）"))+
    (player?" · 你 "+progLabel(player)+"（經驗金幣2倍，最高100級封頂不再轉生循環；下一輪全員歸1級）／🪙金幣"+(player.gold||0)+"／打怪 "+player.mobKills+"／擊殺 "+(player.kills||0)+"／🎁裝備"+player.equipScore+"／🤝共享經驗"+(player.sharedXpTotal||0):"");
  $("endStats").innerHTML="<table><tr><th>血盟</th><th>平均等級</th><th>🪙金幣</th><th>🏠盟屋</th><th>🏰稅收</th><th>打怪</th><th>守城</th><th>奪冠</th><th>擊殺</th></tr>"+
FACTIONS.map(function(f,i){
var us2=units.filter(function(u){return u.faction===i;});
var avg=us2.reduce(function(a,u){return a+u.level;},0)/(us2.length||1);
var avgRb2=us2.reduce(function(a,u){return a+(u.rebirth||0);},0)/(us2.length||1);
var totGold2=us2.reduce(function(a,u){return a+(u.gold||0);},0);
return '<tr class="'+(i===winner?"winner":"")+'"><td><span style="color:'+f.color+'">■</span> '+f.icon+' '+f.name+(DUAL?(dualSideOf(i)===0?"（北城邊）":"（南城邊）"):"")+(i===winner?" 👑":"")+'</td>'+
"<td>Lv."+avg.toFixed(1)+"</td><td>🪙"+totGold2+"</td><td>"+clanHouseCount(i)+"/1</td><td>🏰"+castleTaxTotal[i]+"</td><td>"+mobKills[i]+"</td><td>"+fmtTime(holdTime[i])+"</td><td>"+captures[i]+"</td><td>"+kills[i]+"</td></tr>";
}).join("")+"</table>";
  $("endCareer").innerHTML="<table><tr><th>累計戰績（跨輪保留）</th><th>勝場</th><th>奪冠</th><th>擊殺</th></tr>"+
    FACTIONS.map(function(f,i){
      return '<tr><td><span style="color:'+f.color+'">■</span> '+f.icon+' '+f.name+'</td><td>🏆 '+career.wins[i]+"</td><td>"+career.captures[i]+"</td><td>"+career.kills[i]+"</td></tr>";
    }).join("")+"</table>"+
    '<div style="text-align:center;margin-top:6px;font-size:12.5px;font-weight:900;color:#ffe9a8">'+(player?'🌟 你的等級：'+progLabel(player)+'（最高100級封頂、不再轉生循環）· 🪙金幣 '+(player.gold||0)+' · 🏠盟屋 '+clanHouseCount(player.faction)+'/1（主村）｜':'')+'🏆 累計戰績：勝場 '+myCareer.wins+' · 奪冠 '+myCareer.captures+' · 擊殺 '+myCareer.kills+'（共循環 '+myCareer.matches+' 輪）</div>';
  updateNextMatchLabel();
  if(joined)syncRepickUI(); /* 顯示選角色畫面重新選職業 */
  if(joined){ /* 結算重選用中間同一個視窗；觀戰中不打擾選角 */
    showWin("winSettle");
    settleFanfareFor=matchNo; /* 結算過場在 enterSettlement／連線同步時播放（奪冠音樂＋音效＋人聲播報） */
  }
}
function settleTick(dt){
  settleLeft-=dt;
  {var pw=0;for(var pi=0;pi<particles.length;pi++){var pp=particles[pi];
    pp.t+=dt;pp.x+=pp.vx*dt;pp.y+=pp.vy*dt;pp.z+=(pp.vz||0)*dt;
    if(pp.rise)pp.vz+=(38-pp.vz)*Math.min(1,dt*1.5);else pp.vz-=190*dt;
    if(pp.z<0)pp.z=0;pp.vx*=.93;pp.vy*=.93;
    if(pp.t<pp.life)particles[pw++]=pp;}particles.length=pw;}
  {var fw=0;for(var fi=0;fi<floaters.length;fi++){var ff=floaters[fi];ff.t+=dt;
    if(ff.t<.95)floaters[fw++]=ff;}floaters.length=fw;}
  {var ew=0;for(var ei=0;ei<effects.length;ei++){var ee=effects[ei];ee.t+=dt;
    if(ee.t<ee.life)effects[ew++]=ee;}effects.length=ew;} /* 原地壓縮：零 GC，流暢不卡頓 */
  updateCamera(dt);
  updateNextMatchLabel();
  if(performance.now()-(typeof hudLastT!=="undefined"?hudLastT:0)>380){hudLastT=performance.now();updateHUD();} /* 結算期間 HUD 不每幀更新（UI 高頻更新瓶頸） */
  if(settleLeft<=0&&netRole!=="client")startNextMatch(); /* 倒數結束電腦自動下一輪（24H自動循環） */
}
function startNextMatch(force){ /* 🤖 電腦24H自動循環：結算倒數結束自動開下一輪，沒真人也照開，玩家隨時中途加入；🛠️ 維修中不循環開始，06:00 維修結束以 force 自動循環下一輪 */
  /* ♾️ 本局下一輪永遠自動開始：後臺維修不擋循環（force 保留相容舊呼叫） */
  matchNo++;matchState="playing";settleLeft=0;lastWinner=-1;
  if(pendingClass){selectedClass=pendingClass;pendingClass=null;} /* 重選職業生效；沒選沿用上一輪，不卡住 */
  if(joined)hideWin(); /* 觀戰時選角視窗留著，背景對局照樣循環下一輪 */
  setupGame();running=true;paused=false; /* 三城門/反王肯恩/魔女/王冠重置，全員回自己血盟村莊；每輪電腦金幣歸0、等級歸1、其它歸0，真人金幣保留 */
  if(joined){syncPhaseMusic();playTransition("hunt","🐺 打怪時間開始","🗺️ 固定地圖「"+MAP.icon+MAP.name+"」· 野外打怪升級＋PK 3分鐘後接"+siegeScaleText()+"（一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人）、攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）","🐺");}
  updateLiveStatus();
  if(joined)announce("⚔️ 唯一一局本輪開始！🗺️ 固定地圖「"+MAP.icon+MAP.name+"」","本輪地圖固定（獵場/世界王/樹林/天氣每輪同一套）· 全員回自己血盟村莊、只有金幣一直存在，技能/裝備/盟屋每輪歸0（真人經驗金幣2倍），全員歸1級重升、玩家最高100級50級開始難練、電腦最高100級50級開始難練"+(joined&&player?"（你 "+progLabel(player)+"，🪙"+(player.gold||0)+"）":"")+" — 前 3 分鐘打怪＋PK（共享經驗、掉金幣、不再轉生循環），接著"+siegeScaleText()+"拼命搶城（一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人）、攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）（其他血盟自由加入陣營）：破外城左門或右門、破內城唯一城門，打破中庭守護塔掉皇冠可奪，不需再殺君主，之後再打破中庭守護塔掉皇冠即可易主，不需殺君主；血盟總金幣達8000自動買盟屋，買盟屋後攻城死亡在主村亞丁城鎮復活、買了盟屋按回捲直接回主村、沒買回自己村莊，持冠血盟在亞丁城裡重生！");
  feed("⚔️ 唯一一局本輪開始 — 每輪電腦金幣歸0、等級歸1、其它歸0，真人金幣保留、真人經驗金幣2倍，全員歸1級重升、玩家最高100級50級開始難練、電腦最高100級50級開始難練（你 "+(player?progLabel(player):"Lv.1")+"，🪙"+(player?(player.gold||0):0)+"），出村打怪掉金幣（共享經驗、裝備自動撿穿、重覆強化到+100），血盟總金幣達8000自動買盟屋，低血按📜回捲瞬間滿血（買了盟屋回主村、沒盟屋回村、持冠回城，不讀秒）！");
  if(joined){var _startBlk="唯一一局本輪自動開始（打怪3分鐘＋"+siegeScaleText()+"＋攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營））｜玩家「"+player.name+"」"+FACTIONS[player.faction].name+" "+CLASSES[player.cls].name+"｜累計戰績 勝場 "+myCareer.wins+"／奪冠 "+myCareer.captures+"／擊殺 "+myCareer.kills;window.__idleRun(function(){addBlock("開戰紀錄",_startBlk,false);},4000,0,"start-block",true);} /* 開戰內容先擷取、寫鏈排空閒時段：下一輪開始那一幀不卡，開局到結束不LAG */
  updateHUD(true);
}
function catchUpWorld(seconds){ /* 🤖 24H世界追趕：永遠只有一局循環，切背景/關頁面期間電腦照常循環，回來依真實時間推進本局階段/地圖；🛠️ 凌晨5–6點後臺維修不凍結、每一秒都算 */
  if(!(seconds>8)||netRole==="client"||!units.length)return 0;
  seconds=Math.min(seconds,7*24*3600);
  seconds=maintEffectiveSeconds(seconds);
  if(!(seconds>8))return 0;
  if(matchState!=="settlement"&&seconds<timeLeft){ /* 還在同一局：直接扣時間、照階段銜接（攻城開始時依真人數判定一般／大攻城） */
    timeLeft-=seconds;elapsed+=seconds;
    if(phase===1&&timeLeft<=SIEGE_TIME+POST_TIME&&timeLeft>0)startSiegePhase();
    if(phase===2&&!postSiege&&timeLeft<=POST_TIME&&timeLeft>0)startPostSiegePhase();
    updateLiveStatus();updateHUD(true);saveProgress(true);
    if(typeof saveMatchSnapshotNow==="function")saveMatchSnapshotNow(false);
    return 0;}
  var bigRound=siegeHumanCount()>=BIG_SIEGE_HUMANS; /* 後續輪次以目前真人數估算：滿三名大攻城整輪11分鐘、未滿一般整輪9分鐘 */
  var roundTime=GAME_TIME+(bigRound?BIG_SIEGE_TIME-SIEGE_TIME:0);
  var cycle=roundTime+SETTLE_TIME;
  var wasSettle=matchState==="settlement";
  var pos=wasSettle?roundTime+(SETTLE_TIME-settleLeft):((GAME_TIME+(bigSiegeTriggered?BIG_SIEGE_TIME-SIEGE_TIME:0))-timeLeft);
  var total=pos+seconds,skipped=Math.floor(total/cycle),newPos=total%cycle;
  if(skipped>0){matchNo+=skipped;career.matches+=Math.max(0,skipped-(wasSettle?1:0));
    setupGame();} /* 跳過的場次電腦已打完：下一輪循環隨機地圖、全員回村、電腦歸1級重升 */
  if(newPos>=roundTime){
    if(matchState!=="settlement")enterSettlement();
    settleLeft=Math.max(1,cycle-newPos);
  }else{
    matchState="playing";
    timeLeft=(bigRound&&newPos>=HUNT_TIME)?roundTime-newPos:GAME_TIME-newPos; /* 打怪段以一般整輪計；已進攻城段含大攻城延長的2分鐘 */
    elapsed=newPos;
    if(phase===1&&newPos>=HUNT_TIME){if(bigRound)bigSiegeTriggered=true; /* 時間已含大攻城延長，startSiegePhase只補齊四台車、不重複補時間 */startSiegePhase();}
    if(phase===2&&!postSiege&&timeLeft<=POST_TIME)startPostSiegePhase();
    if(seconds>90){ /* 你不在時電腦也練功賺金幣：依本輪已進行時間補等級/金幣，世界有活過的痕跡 */
      var prog=Math.min(48,Math.round(newPos/11));
      units.forEach(function(u){if(u.human||u.isPlayer)return;
        if(progTotal(u)<prog)setProgTotal(u,prog);
        u.gold=(u.gold||0)+Math.round(newPos*1.6);
        recalcStats(u);if(u.alive){u.hp=u.maxHp;u.mp=u.maxMp;}});
      FIELD_T=computeFieldT();applyFieldScale();
    }
  }
  updateLiveStatus();updateHUD(true);saveProgress(true);
  if(typeof saveMatchSnapshotNow==="function")saveMatchSnapshotNow(false);
  return skipped;
}
function skipSettlement(){
  if(matchState!=="settlement")return;
  if(netRole==="client"){netSend({t:"restart"});feed("🌐 已請伺服器主機立即開始下一輪…");}
  else startNextMatch();
}

/* ================= 平滑手繪角色（非像素） ================= */
function rrPath(c,x,y,w,h,r){
  c.beginPath();
  c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
  c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);
  c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();
}
function ellPath(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);}
function limb(c,x1,y1,x2,y2,w,color){
  c.strokeStyle=color;c.lineWidth=w;c.lineCap="round";
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
}
/* o:{cls,faction,x,y(腳底),s,flip,flash,bob,walk,moving,swing,guard} 高約 112*s */
function drawCharacter(c,o){
  var f=FACTIONS[o.faction];
  var main=o.guard?"#d8b25a":f.color, dark=o.guard?"#7c5a1e":f.dark;
  var skin="#e0b98f",skinD="#f0b98a",outline="rgba(107,79,56,.75)"; /* 天堂W：白皙膚色、陰冷棕描邊 */
  var legSwing=o.moving?Math.sin(o.walk)*11:0;
  var armSwing=o.moving?Math.sin(o.walk)*6:0;
  c.save();
  c.translate(o.x,o.y-(o.bob||0));
  c.scale((o.flip?-1:1)*(o.s||1),o.s||1);
  c.lineJoin="round";c.lineCap="round";

  /* 披風（身後）：君主大披風、騎士短披風、妖精短斗篷 */
  if(o.cls!=="mage"){
    var royal=o.cls==="prince";
    var cg=c.createLinearGradient(0,-88,0,-2);
    if(royal){cg.addColorStop(0,"#f2ead8");cg.addColorStop(.55,"#d8cbb2");cg.addColorStop(.85,"#8a1420");cg.addColorStop(1,"rgba(110,15,28,.97)");} /* 白披風深紅下襬 */
    else if(o.cls==="rogue"){cg.addColorStop(0,"#5e4e7a");cg.addColorStop(.6,"#4a3570");cg.addColorStop(1,"rgba(124,92,191,.95)");} /* 黑暗妖精薰衣草短斗篷 */
    else{cg.addColorStop(0,dark);cg.addColorStop(1,"rgba(10,8,14,.92)");}
    c.fillStyle=cg;
    var cw=royal?45:30,cb=royal?-1:-12+Math.sin(o.walk*.7)*2;
    c.beginPath();
    c.moveTo(-13,-84);
    c.bezierCurveTo(-cw,-68,-cw-2,-32,-cw+7,cb);
    c.bezierCurveTo(-16,cb-8,-6,cb-4,0,cb-10);
    c.bezierCurveTo(5,-44,2,-70,-4,-86);
    c.closePath();c.fill();
    c.strokeStyle=royal?"#e8c877":outline;c.lineWidth=royal?2.6:1.6;c.stroke();
    if(royal){ /* 深紅大披風：金邊＋血盟色紋章＋褶皺 */
      c.strokeStyle="rgba(255,215,94,.9)";c.lineWidth=2.2;
      c.beginPath();c.moveTo(-37,-16);c.quadraticCurveTo(-20,-8,-5,-15);c.stroke();
      c.strokeStyle="rgba(0,0,0,.35)";c.lineWidth=3;
      c.beginPath();c.moveTo(-30,-74);c.quadraticCurveTo(-36,-42,-31,-12);c.stroke();
      c.beginPath();c.moveTo(-17,-78);c.quadraticCurveTo(-20,-44,-14,-14);c.stroke();
      c.fillStyle="#ffd75e";ellPath(c,-22,-40,5,6.2);c.fill();
      c.fillStyle=main;ellPath(c,-22,-40,2.6,3.6);c.fill();
    }
  }
  /* 妖精長髮（身後） */
  if(o.cls==="elf"){
    var hg=c.createLinearGradient(0,-112,0,-44);
    hg.addColorStop(0,"#f3e2ac");hg.addColorStop(1,"#c9a45c");
    c.fillStyle=hg;
    c.beginPath();
    c.moveTo(-14,-104);
    c.bezierCurveTo(-22,-78,-20,-56,-15,-42);
    c.bezierCurveTo(-8,-50,-6,-44,-3,-40);
    c.bezierCurveTo(2,-58,4,-84,2,-104);
    c.closePath();c.fill();
  }
  /* 妖精箭袋（背後） */
  if(o.cls==="elf"&&!o.guard){
    c.save();c.translate(-17,-66);c.rotate(.5);
    c.fillStyle="#6b4423";rrPath(c,-6,-16,12,34,5);c.fill();
    c.strokeStyle=outline;c.lineWidth=1.4;c.stroke();
    c.strokeStyle="#d8c49a";c.lineWidth=2;
    [-3.5,0,3.5].forEach(function(x){c.beginPath();c.moveTo(x,-14);c.lineTo(x,-26);c.stroke();});
    c.fillStyle="#f3e2ac";
    [-3.5,0,3.5].forEach(function(x){
      c.beginPath();c.moveTo(x,-30);c.lineTo(x-3,-22);c.lineTo(x+3,-22);c.closePath();c.fill();});
    c.restore();
  }
  /* 腿與靴（魔法師長袍遮住） */
  if(o.cls!=="mage"){
    var legCol=o.cls==="knight"?"#525c68":o.cls==="prince"?"#7d93ad":o.cls==="rogue"?"#33284e":"#7fb069";
    limb(c,-7,-42,-8-legSwing,-8,10.5,legCol);
    limb(c,7,-42,8+legSwing,-8,10.5,legCol);
    c.fillStyle=o.cls==="knight"?"#a8bdd0":"#5a3c22"; /* 靴子 */
    ellPath(c,-7-legSwing,-4,9,4.8);c.fill();
    ellPath(c,9+legSwing,-4,9,4.8);c.fill();
    if(o.cls==="knight"){ /* 脛甲亮面 */
      c.strokeStyle="rgba(238,242,250,.8)";c.lineWidth=2;
      c.beginPath();c.moveTo(-9-legSwing,-20);c.lineTo(-8-legSwing,-9);c.stroke();
      c.beginPath();c.moveTo(7+legSwing,-20);c.lineTo(8+legSwing,-9);c.stroke();
    }
    if(o.cls==="knight"){ /* 膝甲 */
      c.fillStyle="#aeb9cc";
      ellPath(c,-8-legSwing*.6,-26,6,6.6);c.fill();
      ellPath(c,8+legSwing*.6,-26,6,6.6);c.fill();
    }
  }
  /* 後手臂 */
  var sleeve=o.cls==="mage"?"#4a2a6e":o.cls==="elf"?"#9a3a4e":o.cls==="prince"?"#c8ccd4":o.cls==="rogue"?"#1e1a26":"#8a949e";
  limb(c,-15,-76,-23,-52+armSwing,10,sleeve);
  c.fillStyle=skin;ellPath(c,-23,-50+armSwing,5,5);c.fill();

  /* 軀幹 */
  var bg;
  if(o.cls==="mage"){
    bg=c.createLinearGradient(0,-84,0,-2);
    bg.addColorStop(0,"#4a3570");bg.addColorStop(.55,"#9775fa");bg.addColorStop(1,"#2e2148");
    c.fillStyle=bg;
    var sway=o.moving?Math.sin(o.walk)*3:0;
    c.beginPath();
    c.moveTo(-16,-82);
    c.bezierCurveTo(-20,-54,-25,-26,-27+sway,-4);
    c.quadraticCurveTo(0,3,27+sway,-4);
    c.bezierCurveTo(25,-26,20,-54,16,-82);
    c.quadraticCurveTo(0,-89,-16,-82);
    c.closePath();c.fill();c.strokeStyle=outline;c.lineWidth=1.8;c.stroke();
    /* 袍襟與腰帶 */
    c.strokeStyle=main;c.lineWidth=3.4;
    c.beginPath();c.moveTo(0,-80);c.quadraticCurveTo(2,-44,sway*.6,-8);c.stroke();
    c.fillStyle="#4e3420";rrPath(c,-15,-50,30,7,3);c.fill();
    c.fillStyle="#ffd75e";rrPath(c,-4.5,-50,9,7,2);c.fill();
    c.fillStyle="rgba(255,215,94,.9)";
    [[-11,-30],[10,-22],[-6,-14]].forEach(function(p){
      c.beginPath();c.arc(p[0],p[1],1.9,0,7);c.fill();});
    c.strokeStyle=main;c.lineWidth=3.6; /* 袍擺血盟滾邊 */
    c.beginPath();c.moveTo(-25+sway,-7);c.quadraticCurveTo(0,1,25+sway,-7);c.stroke();
    c.save();c.translate(-19,-44);c.rotate(-.22); /* 腰間魔法書 */
    c.fillStyle="#8a1420";rrPath(c,-7,-9,14,18,2);c.fill();
    c.strokeStyle="#e8c877";c.lineWidth=1.6;c.stroke();
    c.fillStyle="#ffd75e";ellPath(c,0,0,3,3.8);c.fill();c.restore();
  }else{
    bg=c.createLinearGradient(0,-86,0,-34);
    if(o.cls==="prince"){bg.addColorStop(0,"#fff3d6");bg.addColorStop(.5,"#ffe3a3");bg.addColorStop(1,"#b8912f");}
    else if(o.cls==="knight"){bg.addColorStop(0,"#eef4fa");bg.addColorStop(.5,"#c3d4e6");bg.addColorStop(1,"#525c68");}
    else if(o.cls==="rogue"){bg.addColorStop(0,"#5e4e7a");bg.addColorStop(.55,"#a78bca");bg.addColorStop(1,"#2e2148");} /* 黑暗妖精紫皮甲 */
    else{bg.addColorStop(0,"#c45a72");bg.addColorStop(1,"#7a2438");} /* 玫瑰金輕甲 */
    c.fillStyle=bg;
    c.beginPath();
    c.moveTo(-17,-82);
    c.bezierCurveTo(-19,-62,-16,-46,-14,-34);
    c.quadraticCurveTo(0,-29,14,-34);
    c.bezierCurveTo(16,-46,19,-62,17,-82);
    c.quadraticCurveTo(0,-89,-17,-82);
    c.closePath();c.fill();c.strokeStyle=outline;c.lineWidth=1.8;c.stroke();
    if(o.cls==="knight"||o.guard){
      /* 血盟罩袍 */
      c.fillStyle=main;
      c.beginPath();
      c.moveTo(-8,-84);c.lineTo(8,-84);c.lineTo(10,-32);
      c.quadraticCurveTo(0,-27,-10,-32);c.closePath();c.fill();
      c.fillStyle="rgba(255,255,255,.92)";
      c.fillRect(-2,-76,4,30);c.fillRect(-7,-66,14,4.4);
    }else if(o.cls==="prince"){
      /* 華麗鎧甲：金色雕紋胸甲 */
      c.strokeStyle="#b8862e";c.lineWidth=2.4;
      c.beginPath();c.moveTo(-14,-79);c.quadraticCurveTo(0,-71,14,-79);c.stroke();
      c.strokeStyle="rgba(120,88,34,.75)";c.lineWidth=1.7;
      [-11,-5.5,5.5,11].forEach(function(x){
        c.beginPath();c.moveTo(x,-80);c.quadraticCurveTo(x*1.08,-58,x*.9,-37);c.stroke();});
      c.beginPath();c.moveTo(-14,-42);c.quadraticCurveTo(0,-36,14,-42);c.stroke();
      /* 深紅肩披（披風覆肩） */
      var mg=c.createLinearGradient(0,-88,0,-58);
      mg.addColorStop(0,"#ff9eb5");mg.addColorStop(1,"#8a1420");
      c.fillStyle=mg;
      c.beginPath();
      c.moveTo(-19,-84);c.quadraticCurveTo(0,-92,19,-84);
      c.bezierCurveTo(17,-72,10,-66,0,-67);
      c.bezierCurveTo(-10,-66,-17,-72,-19,-84);
      c.closePath();c.fill();
      c.strokeStyle="#e8c877";c.lineWidth=1.8;c.stroke();
      /* 胸前盾形紋章：紅白四格＋金星 */
      c.save();c.translate(0,-57);
      c.beginPath();
      c.moveTo(-8.5,-10);c.lineTo(8.5,-10);
      c.bezierCurveTo(8.5,-1,5,7,0,11);
      c.bezierCurveTo(-5,7,-8.5,-1,-8.5,-10);
      c.closePath();
      c.fillStyle="#f2ead6";c.fill();
      c.save();c.clip();
      c.fillStyle="#8a1420";c.fillRect(-8.5,-10,8.5,10.5);c.fillRect(0,.5,8.5,11);
      c.restore();
      c.strokeStyle="#d9a83e";c.lineWidth=2;c.stroke();
      c.fillStyle="#ffd75e";
      c.beginPath();
      for(var si=0;si<8;si++){var sa=si*Math.PI/4-Math.PI/2,sr=si%2?1.7:4.1;
        var sx2=Math.cos(sa)*sr,sy2=-.5+Math.sin(sa)*sr;
        if(si===0)c.moveTo(sx2,sy2);else c.lineTo(sx2,sy2);}
      c.closePath();c.fill();
      c.restore();
      /* 血盟色寶石腰扣 */
      c.fillStyle="#4e3420";rrPath(c,-14,-38,28,6,3);c.fill();
      c.fillStyle=main;ellPath(c,0,-35,4,3);c.fill();
      c.strokeStyle="#ffd75e";c.lineWidth=1.4;ellPath(c,0,-35,4,3);c.stroke();
    }else if(o.cls==="rogue"){ /* 黑暗妖精：血盟色斜背帶＋腰帶匕首鞘 */
      c.strokeStyle=main;c.lineWidth=6;
      c.beginPath();c.moveTo(-14,-82);c.lineTo(13,-42);c.stroke();
      c.fillStyle="#33284e";rrPath(c,-14,-44,28,7,3);c.fill();
      c.fillStyle="#c9a45c";rrPath(c,-4,-44,8,7,2);c.fill();
      c.save();c.translate(11,-38);c.rotate(.5); /* 腰間備用匕首 */
      c.fillStyle="#3a4658";c.beginPath();c.moveTo(-2.4,0);c.lineTo(0,17);c.lineTo(2.4,0);c.closePath();c.fill();
      c.fillStyle="#4a3220";rrPath(c,-2.4,-7,4.8,7,2);c.fill();c.restore();
    }else{
      c.fillStyle="#5e4028";rrPath(c,-14,-46,28,7,3);c.fill();
      c.fillStyle=main; /* 血盟圍巾 */
      c.beginPath();c.moveTo(-11,-84);c.quadraticCurveTo(0,-76,11,-84);
      c.quadraticCurveTo(6,-72,0,-71);c.quadraticCurveTo(-6,-72,-11,-84);
      c.closePath();c.fill();
    }
    if(o.cls==="knight"||o.guard){ /* 胸甲板線 */
      c.strokeStyle="rgba(35,41,54,.4)";c.lineWidth=1.8;
      [-14,-6,6,14].forEach(function(x){
        c.beginPath();c.moveTo(x,-80);c.quadraticCurveTo(x*1.06,-56,x*.92,-36);c.stroke();});
    }else if(o.cls==="prince"){ /* 繩結金鏈（君主胸前垂鏈） */
      c.strokeStyle="#d9c08a";c.lineWidth=2.6;
      c.beginPath();c.moveTo(-13,-72);c.quadraticCurveTo(0,-61,13,-72);c.stroke();
      c.strokeStyle="rgba(120,88,34,.8)";c.lineWidth=1.2;
      c.beginPath();c.moveTo(-13,-70);c.quadraticCurveTo(0,-59,13,-70);c.stroke();
    }else{ /* 妖精輕甲／黑暗妖精皮甲交叉皮帶 */
      c.strokeStyle=o.cls==="rogue"?"#33284e":"#5e4028";c.lineWidth=4;
      c.beginPath();c.moveTo(-13,-80);c.lineTo(12,-44);c.stroke();
      c.beginPath();c.moveTo(13,-80);c.lineTo(-12,-44);c.stroke();
      c.fillStyle="#c9a45c";ellPath(c,0,-62,3.6,3.6);c.fill();
    }
    /* 肩甲：君主為獅首肩甲，其餘為圓肩甲 */
    if(o.cls==="prince"){
      [-18,18].forEach(function(px){
        /* 獅鬃 */
        c.fillStyle="#a8742c";
        c.beginPath();
        for(var mi=0;mi<12;mi++){var ma=mi*Math.PI/6,mr=mi%2?10.5:13.5;
          var mx=px+Math.cos(ma)*mr,my=-79+Math.sin(ma)*mr*.92;
          if(mi===0)c.moveTo(mx,my);else c.lineTo(mx,my);}
        c.closePath();c.fill();c.strokeStyle="rgba(80,50,10,.7)";c.lineWidth=1.3;c.stroke();
        /* 獅臉 */
        var lg=c.createRadialGradient(px-3,-83,2,px,-79,10);
        lg.addColorStop(0,"#f0d49a");lg.addColorStop(1,"#c9973f");
        c.fillStyle=lg;ellPath(c,px,-79,8.6,8);c.fill();
        c.strokeStyle="rgba(80,50,10,.65)";c.lineWidth=1.2;c.stroke();
        c.fillStyle="#8a5f1e"; /* 耳朵 */
        ellPath(c,px-6.4,-85.5,2.6,2.6);c.fill();ellPath(c,px+6.4,-85.5,2.6,2.6);c.fill();
        c.fillStyle="#3a2410"; /* 眼睛 */
        ellPath(c,px-3.2,-81,1.5,1.9);c.fill();ellPath(c,px+3.2,-81,1.5,1.9);c.fill();
        c.fillStyle="#e8d9b8"; /* 口鼻 */
        ellPath(c,px,-74.6,4.4,3.4);c.fill();
        c.fillStyle="#7c3a2a"; /* 鼻 */
        c.beginPath();c.moveTo(px-2.2,-77);c.lineTo(px+2.2,-77);c.lineTo(px,-74.8);c.closePath();c.fill();
        c.strokeStyle="#7c5a1e";c.lineWidth=1.3;
        c.beginPath();c.moveTo(px,-74.8);c.lineTo(px,-72.6);c.stroke();
        c.beginPath();c.arc(px-2,-72.4,2,.15,Math.PI*.75);c.stroke();
        c.beginPath();c.arc(px+2,-72.4,2,Math.PI*.25,Math.PI*.85);c.stroke();
      });
    }else if(o.cls==="knight"||o.guard){
      var sg=c.createRadialGradient(-17,-82,2,-17,-80,12);
      sg.addColorStop(0,"#eef2fa");sg.addColorStop(1,"#77839a");
      c.fillStyle=sg;ellPath(c,-17,-79,9.5,8);c.fill();c.strokeStyle=outline;c.lineWidth=1.4;c.stroke();
      ellPath(c,17,-79,9.5,8);c.fill();c.stroke();
    }
    if(o.cls==="rogue"){ /* 黑暗妖精紫肩甲＋血盟寶石 */
      c.fillStyle="#a78bca";
      ellPath(c,-16,-79,8.4,6.6);c.fill();c.strokeStyle=outline;c.lineWidth=1.3;c.stroke();
      ellPath(c,16,-79,8.4,6.6);c.fill();c.stroke();
      c.fillStyle=main;
      ellPath(c,-16,-80,2.6,2.6);c.fill();ellPath(c,16,-80,2.6,2.6);c.fill();
    }
    if(o.cls==="elf"){ /* 輕甲皮肩 */
      c.fillStyle="#2e4a34";
      ellPath(c,-16,-79,8,6.4);c.fill();c.strokeStyle=outline;c.lineWidth=1.3;c.stroke();
      ellPath(c,16,-79,8,6.4);c.fill();c.stroke();
      c.fillStyle="#c9a45c";
      ellPath(c,-16,-80,2.4,2.4);c.fill();ellPath(c,16,-80,2.4,2.4);c.fill();
    }
    /* 裙甲 */
    if(o.cls==="knight"||o.guard){
      c.fillStyle="#a8bdd0";
      [-10,0,10].forEach(function(x){rrPath(c,x-5.5,-38,11,13,3);c.fill();});
    }
  }

  /* 騎士大盾（後側） */
  if(o.cls==="knight"){
    var shg=c.createLinearGradient(-38,-84,-12,-34);
    shg.addColorStop(0,"#e6ecf6");shg.addColorStop(1,"#7d8aa5");
    c.fillStyle=shg;
    c.beginPath();
    c.moveTo(-38,-82);c.lineTo(-13,-82);
    c.bezierCurveTo(-13,-58,-17,-42,-25.5,-33);
    c.bezierCurveTo(-34,-42,-38,-58,-38,-82);
    c.closePath();c.fill();c.strokeStyle=main;c.lineWidth=3.4;c.stroke();
    c.fillStyle=main;
    c.fillRect(-27.7,-76,4.4,32);c.fillRect(-34,-64,17,4.6);
    c.fillStyle="#ffd75e";ellPath(c,-25.5,-61.5,3.4,3.4);c.fill();
  }

  /* 頭 */
  c.fillStyle=skinD;rrPath(c,-5,-90,10,10,4);c.fill(); /* 脖子 */
  if(o.cls==="elf"){ /* 尖耳 */
    c.fillStyle=skin;
    c.beginPath();c.moveTo(-12,-100);c.lineTo(-24,-106);c.lineTo(-12,-92);c.closePath();c.fill();
    c.beginPath();c.moveTo(12,-100);c.lineTo(24,-106);c.lineTo(12,-92);c.closePath();c.fill();
  }
  var fg=c.createRadialGradient(-4,-102,3,0,-96,18);
  fg.addColorStop(0,"#ffe8d6");fg.addColorStop(1,skin);
  c.fillStyle=fg;ellPath(c,0,-96,15,16.5);c.fill(); /* 寫實比例大臉 */
  c.strokeStyle=outline;c.lineWidth=1.4;c.stroke();
  /* 五官 */
  c.fillStyle="#33241a";
  ellPath(c,-5.2,-96,2.1,2.9);c.fill();
  ellPath(c,5.2,-96,2.1,2.9);c.fill();
  c.fillStyle="#ffffff";
  ellPath(c,-4.6,-97.2,.7,.9);c.fill();ellPath(c,5.8,-97.2,.7,.9);c.fill();
  c.strokeStyle="rgba(146,64,40,.85)";c.lineWidth=1.6;
  c.beginPath();c.arc(0,-89.5,3.4,.25,Math.PI-.25);c.stroke();
  c.fillStyle="rgba(244,140,120,.4)";
  ellPath(c,-10,-90.5,3.2,2);c.fill();ellPath(c,10,-90.5,3.2,2);c.fill();

  if(o.cls==="prince"){
    /* 紅髮（側分瀏海＋兩側垂髮）+ 王冠 */
    var rhg=c.createLinearGradient(0,-116,0,-84);
    rhg.addColorStop(0,"#e8452e");rhg.addColorStop(.55,"#b81f16");rhg.addColorStop(1,"#7a100c"); /* 鮮紅髮 */
    c.fillStyle=rhg;
    c.beginPath(); /* 兩側垂髮 */
    c.moveTo(-13.5,-104);
    c.bezierCurveTo(-16,-94,-15,-86,-12.5,-81);
    c.bezierCurveTo(-10,-88,-10.5,-96,-9,-103);
    c.closePath();c.fill();
    c.beginPath();
    c.moveTo(13.5,-104);
    c.bezierCurveTo(16,-94,15,-86,12.5,-81);
    c.bezierCurveTo(10,-88,10.5,-96,9,-103);
    c.closePath();c.fill();
    c.beginPath(); /* 頭頂＋側分瀏海 */
    c.arc(0,-100,13.8,Math.PI*1.0,Math.PI*2.0);
    c.bezierCurveTo(9,-104,2,-101,-3,-104.5);
    c.bezierCurveTo(-8,-107,-12,-104,-13.8,-100);
    c.closePath();c.fill();
    c.strokeStyle="rgba(255,170,130,.55)";c.lineWidth=1.8; /* 紅髮光澤 */
    c.beginPath();c.arc(-1,-101,11,Math.PI*1.18,Math.PI*1.62);c.stroke();
    c.beginPath();c.moveTo(-12,-96);c.quadraticCurveTo(-13.5,-89,-12,-84);c.stroke();
    c.strokeStyle="#a8843c";c.lineWidth=2; /* 眉毛 */
    c.beginPath();c.moveTo(-7.6,-100.4);c.lineTo(-2,-99.2);c.stroke();
    c.beginPath();c.moveTo(7.6,-100.4);c.lineTo(2,-99.2);c.stroke();
    var kg=c.createLinearGradient(0,-126,0,-106);
    kg.addColorStop(0,"#ffe98a");kg.addColorStop(1,"#d99a26");
    c.fillStyle=kg;c.strokeStyle="#9a6a12";c.lineWidth=1.6;
    c.beginPath();
    c.moveTo(-14,-106);c.lineTo(-15.5,-124);c.lineTo(-7,-113);
    c.lineTo(0,-131);c.lineTo(7,-113);c.lineTo(15.5,-124);c.lineTo(14,-106);
    c.closePath();c.fill();c.stroke();
    c.fillStyle="#ffe98a";
    [[-15.5,-126],[0,-133],[15.5,-126]].forEach(function(p){
      ellPath(c,p[0],p[1],2.6,2.6);c.fill();});
    c.fillStyle="#ff5d8f";ellPath(c,0,-110.5,3,3);c.fill();
    c.fillStyle="#2456a8";ellPath(c,-8,-110.5,2.2,2.2);c.fill();
    c.fillStyle="#1e7a3c";ellPath(c,8,-110.5,2.2,2.2);c.fill();
  }else if(o.cls==="knight"){
    /* 頭盔 + 血盟羽飾 */
    c.fillStyle=main;
    c.beginPath();
    c.moveTo(0,-126);
    c.bezierCurveTo(13,-122,17,-110,13,-102);
    c.bezierCurveTo(7,-110,3,-114,-1,-116);
    c.bezierCurveTo(-2,-120,-1,-124,0,-126);
    c.closePath();c.fill();
    var hg2=c.createLinearGradient(-13,-114,13,-84);
    hg2.addColorStop(0,"#f4f9fd");hg2.addColorStop(.55,"#c3d4e6");hg2.addColorStop(1,"#525c68");
    c.fillStyle=hg2;
    c.beginPath();c.arc(0,-97,14.6,Math.PI,0);
    c.lineTo(14.6,-86);c.quadraticCurveTo(0,-80,-14.6,-86);
    c.closePath();c.fill();c.strokeStyle=outline;c.lineWidth=1.5;c.stroke();
    c.fillStyle="#5b7a99";rrPath(c,-9.5,-98.5,19,4.6,2.3);c.fill(); /* 眼縫 */
    c.strokeStyle="rgba(35,41,54,.55)";c.lineWidth=1.7;
    [-5,0,5].forEach(function(x){c.beginPath();c.moveTo(x,-91);c.lineTo(x,-85.5);c.stroke();});
    c.fillStyle="#ffd75e";ellPath(c,0,-110,2.6,2.6);c.fill();
    c.fillStyle="#e8a0c0"; /* 粉紫長髮垂肩 */
    c.beginPath();c.moveTo(-14,-98);c.bezierCurveTo(-17,-84,-16,-72,-13,-64);c.bezierCurveTo(-10,-76,-10,-88,-10,-97);c.closePath();c.fill();
    c.beginPath();c.moveTo(14,-98);c.bezierCurveTo(17,-84,16,-72,13,-64);c.bezierCurveTo(10,-76,10,-88,10,-97);c.closePath();c.fill();
  }else if(o.cls==="mage"){ /* 深色長髮＋金頭環紫寶石（照參考圖紫金法師） */
    var mhg=c.createLinearGradient(0,-116,0,-58);
    mhg.addColorStop(0,"#4a2c34");mhg.addColorStop(1,"#1e1218");
    c.fillStyle=mhg;
    c.beginPath();c.moveTo(-14,-102);c.bezierCurveTo(-18,-82,-17,-64,-13,-54);c.bezierCurveTo(-9,-66,-9,-86,-9,-100);c.closePath();c.fill();
    c.beginPath();c.moveTo(14,-102);c.bezierCurveTo(18,-82,17,-64,13,-54);c.bezierCurveTo(9,-66,9,-86,9,-100);c.closePath();c.fill();
    c.beginPath();c.arc(0,-100,13.8,Math.PI,0);c.bezierCurveTo(8,-106,2,-102,-3,-105);c.bezierCurveTo(-8,-107,-12,-104,-13.8,-100);c.closePath();c.fill();
    c.strokeStyle="#c9a227";c.lineWidth=2.6;c.beginPath();c.arc(0,-99,13.2,Math.PI*1.12,Math.PI*1.88);c.stroke();
    c.fillStyle="#c084fc";ellPath(c,0,-109,3,4);c.fill();
  }else if(o.cls==="rogue"){ /* 深紫長髮＋尖耳（照參考圖黑妖） */
    var rhg2=c.createLinearGradient(0,-116,0,-58);
    rhg2.addColorStop(0,"#5a3450");rhg2.addColorStop(1,"#241424");
    c.fillStyle=skin;
    c.beginPath();c.moveTo(-12,-100);c.lineTo(-24,-106);c.lineTo(-12,-92);c.closePath();c.fill();
    c.beginPath();c.moveTo(12,-100);c.lineTo(24,-106);c.lineTo(12,-92);c.closePath();c.fill();
    c.fillStyle=rhg2;
    c.beginPath();c.moveTo(-14,-102);c.bezierCurveTo(-18,-82,-17,-64,-13,-54);c.bezierCurveTo(-9,-66,-9,-86,-9,-100);c.closePath();c.fill();
    c.beginPath();c.moveTo(14,-102);c.bezierCurveTo(18,-82,17,-64,13,-54);c.bezierCurveTo(9,-66,9,-86,9,-100);c.closePath();c.fill();
    c.beginPath();c.arc(0,-100,13.8,Math.PI,0);c.bezierCurveTo(8,-106,2,-102,-3,-105);c.bezierCurveTo(-8,-107,-12,-104,-13.8,-100);c.closePath();c.fill();
    c.fillStyle="#c084fc";ellPath(c,0,-110,2.6,3.4);c.fill();
    c.strokeStyle="#33284e";c.lineWidth=2.2;
    c.beginPath();c.moveTo(-7.8,-100.6);c.lineTo(-2,-99.4);c.stroke();
    c.beginPath();c.moveTo(7.8,-100.6);c.lineTo(2,-99.4);c.stroke();
  }else{ /* elf */
    c.fillStyle="#f3e2ac";
    c.beginPath();c.arc(0,-99,13.6,Math.PI*1.0,Math.PI*2.0);
    c.quadraticCurveTo(6,-107,0,-104);c.quadraticCurveTo(-7,-107,-13.6,-99);
    c.closePath();c.fill();
    c.strokeStyle="#c9973f";c.lineWidth=2.4; /* 金額環 */
    c.beginPath();c.arc(0,-99,13,Math.PI*1.12,Math.PI*1.88);c.stroke();
    c.fillStyle="#34d399";ellPath(c,0,-108.5,2.8,3.6);c.fill();
  }

  /* 前手臂 + 武器 */
  var handX=21,handY=-56-armSwing*.6;
  limb(c,15,-76,handX,handY,10,sleeve);
  var swing=o.swing||0;
  if(o.cls==="mage"){
    limb(c,handX+3,-14,handX+9,-108,5.4,"#6b4423");
    c.save();c.globalCompositeOperation="lighter";
    var og=c.createRadialGradient(handX+8,-110,1,handX+8,-110,19);
    og.addColorStop(0,"rgba(255,255,255,.95)");
    og.addColorStop(.35,"rgba(192,132,252,.9)");
    og.addColorStop(1,"rgba(168,85,247,0)");
    c.fillStyle=og;ellPath(c,handX+8,-110,19,19);c.fill();c.restore();
    c.fillStyle="#c084fc";ellPath(c,handX+8,-110,7.6,7.6);c.fill();
    c.strokeStyle="#e8c877";c.lineWidth=2.2;c.beginPath();c.arc(handX+8,-110,9.4,.4,2.7);c.stroke();
    c.fillStyle="#f3e8ff";ellPath(c,handX+6,-112,2.4,2.4);c.fill();
  }else if(o.cls==="elf"){
    c.strokeStyle="#8a5a2b";c.lineWidth=4.6;
    c.beginPath();c.arc(handX+2,-62,32,-1.22,1.22);c.stroke();
    c.strokeStyle="rgba(255,255,255,.9)";c.lineWidth=1.5;
    var bx=handX+2+Math.cos(1.22)*32,by=Math.sin(1.22)*32;
    c.beginPath();c.moveTo(bx,-62-by);c.lineTo(bx,-62+by);c.stroke();
    c.strokeStyle="#fde68a";c.lineWidth=2.8; /* 金箭 */
    c.beginPath();c.moveTo(handX-6,-62);c.lineTo(handX+34,-62);c.stroke();
    c.fillStyle="#fff7cc";
    c.beginPath();c.moveTo(handX+40,-62);c.lineTo(handX+31,-66);
    c.lineTo(handX+31,-58);c.closePath();c.fill();
  }else if(o.cls==="rogue"){ /* 三叉利爪＋後手短刀 */
    c.save();c.translate(handX,handY);c.rotate(-.4-swing*1.5);c.strokeStyle="#e8ecf4";c.lineCap="round";
    [-7,0,7].forEach(function(off){c.lineWidth=3.4;c.beginPath();c.moveTo(off*.4,-4);c.quadraticCurveTo(off,-24,off*1.5,-42);c.stroke();});
    c.fillStyle="#1e1a26";rrPath(c,-8,-8,16,9,3);c.fill();c.restore();
    if(swing>0){ /* 紫影刀光殘像 */
      c.save();c.translate(handX,handY);c.globalCompositeOperation="lighter";c.lineCap="round";
      for(var ti2=0;ti2<3;ti2++){
        c.strokeStyle="rgba(192,132,252,"+(.55-ti2*.16)+")";c.lineWidth=6-ti2*1.6;
        c.beginPath();c.arc(0,0,42+ti2*5,-2.15+swing*1.7-ti2*.34,-1.25+swing*1.7-ti2*.34);c.stroke();
      }
      c.restore();
    }
    /* 後手副匕首 */
    c.save();c.translate(-23,-50+armSwing);c.rotate(.85+swing*.9);
    var dg2=c.createLinearGradient(0,0,0,-30);
    dg2.addColorStop(0,"#b8c4d8");dg2.addColorStop(1,"#ffffff");
    c.fillStyle=dg2;
    c.beginPath();c.moveTo(-3,-5);c.quadraticCurveTo(-4.4,-20,0,-33);c.quadraticCurveTo(3.4,-19,3,-5);c.closePath();c.fill();
    c.strokeStyle="rgba(90,105,130,.85)";c.lineWidth=1.1;c.stroke();
    c.strokeStyle="rgba(163,230,53,.95)";c.lineWidth=1.7; /* 毒刃綠光 */
    c.beginPath();c.moveTo(1.8,-7);c.quadraticCurveTo(2.8,-19,.4,-31);c.stroke();
    c.fillStyle="#7c5a1e";rrPath(c,-7,-7,14,4,2);c.fill();
    c.fillStyle="#33284e";rrPath(c,-2.4,-3.6,4.8,9.5,2.2);c.fill();
    c.restore();
    c.fillStyle=skin;ellPath(c,-23,-50+armSwing,5,5);c.fill();
    /* 前手主匕首 */
    c.save();c.translate(handX,handY);c.rotate(-.55-swing*1.7);
    var dg1=c.createLinearGradient(0,0,0,-40);
    dg1.addColorStop(0,"#c9d4e6");dg1.addColorStop(1,"#ffffff");
    c.fillStyle=dg1;
    c.beginPath();c.moveTo(-3.6,-6);c.quadraticCurveTo(-5.2,-25,0,-42);c.quadraticCurveTo(4.2,-24,3.6,-6);c.closePath();c.fill();
    c.strokeStyle="rgba(90,105,130,.85)";c.lineWidth=1.2;c.stroke();
    c.strokeStyle="rgba(163,230,53,.95)";c.lineWidth=2; /* 毒刃綠光 */
    c.beginPath();c.moveTo(2.2,-8);c.quadraticCurveTo(3.4,-24,.5,-40);c.stroke();
    c.fillStyle="#c9973f";rrPath(c,-8.4,-8,16.8,4.4,2.2);c.fill();
    c.fillStyle="#33284e";rrPath(c,-2.6,-4,5.2,10.5,2.4);c.fill();
    c.fillStyle="#c084fc";ellPath(c,0,8.4,3.4,3.4);c.fill(); /* 暗影寶石柄首 */
    c.restore();
  }else if(o.guard){
    limb(c,handX+4,-6,handX+7,-118,4.6,"#6b4423"); /* 守衛長矛 */
    c.fillStyle="#e8eef8";
    c.beginPath();c.moveTo(handX+7,-134);c.lineTo(handX+12,-116);
    c.lineTo(handX+2,-116);c.closePath();c.fill();
  }else{
    /* 劍（揮砍動畫＋攻擊殘像：三層刀光拖尾，天堂W打擊感） */
    if(swing>0){
      c.save();c.translate(handX,handY);c.globalCompositeOperation="lighter";c.lineCap="round";
      for(var ti=0;ti<3;ti++){
        c.strokeStyle=o.cls==="prince"?"rgba(255,215,94,"+(.55-ti*.16)+")":"rgba(190,220,255,"+(.5-ti*.15)+")";
        c.lineWidth=7-ti*1.8;
        c.beginPath();c.arc(0,0,50+ti*5,-2.15+swing*1.7-ti*.34,-1.25+swing*1.7-ti*.34);c.stroke();
      }
      c.restore();
    }
    c.save();c.translate(handX,handY);c.rotate(-.55-swing*1.7);
    var blg=c.createLinearGradient(0,0,0,-48);
    blg.addColorStop(0,"#c9d4e6");blg.addColorStop(1,"#ffffff");
    c.fillStyle=blg;
    c.beginPath();
    c.moveTo(-3.6,-6);c.lineTo(0,-57);c.lineTo(3.6,-6);c.closePath();c.fill();
    c.strokeStyle="rgba(90,105,130,.8)";c.lineWidth=1.2;c.stroke();
    c.fillStyle="#c9973f";rrPath(c,-9,-8,18,4.6,2.3);c.fill();
    c.fillStyle="#4a3220";rrPath(c,-2.6,-4,5.2,11,2.4);c.fill();
    c.fillStyle=main;ellPath(c,0,9,3.6,3.6);c.fill();
    c.restore();
  }
  c.fillStyle=skin;ellPath(c,handX,handY,5.2,5.2);c.fill();

  /* 天堂W光影：冷月光左上、火光右側輪廓光、底部壓暗，角色更立體沉重 */
  c.save();c.globalCompositeOperation="lighter";
  var rim=c.createRadialGradient(-14,-106,4,-6,-70,78);
  rim.addColorStop(0,"rgba(190,214,255,.20)");rim.addColorStop(1,"rgba(190,214,255,0)");
  c.fillStyle=rim;ellPath(c,0,-66,44,62);c.fill();
  var fire=c.createRadialGradient(38,-52,4,30,-56,72);
  fire.addColorStop(0,"rgba(255,194,212,.28)");fire.addColorStop(1,"rgba(255,143,171,0)");
  c.fillStyle=fire;ellPath(c,6,-58,42,60);c.fill();c.restore();
  c.save();
  var shade=c.createLinearGradient(0,-52,0,2);
  shade.addColorStop(0,"rgba(0,0,0,0)");shade.addColorStop(1,"rgba(107,79,56,.22)");
  c.fillStyle=shade;ellPath(c,0,-30,42,34);c.fill();c.restore();
  if(o.flash){
    c.save();c.globalAlpha=.5;c.globalCompositeOperation="lighter";
    var flg=c.createRadialGradient(0,-62,4,0,-62,58);
    flg.addColorStop(0,"rgba(255,255,255,.95)");flg.addColorStop(1,"rgba(255,255,255,0)");
    c.fillStyle=flg;ellPath(c,0,-62,42,60);c.fill();c.restore();
  }
  c.restore();
}


/* ================= 繪圖 ================= */
var skyCache=null;
function resize(force){
  if(!innerWidth||!innerHeight){setTimeout(resize,200);return;} /* 內嵌視窗尺寸未就緒：稍後重試，畫布不變0黑屏 */
  var viewChanged=viewStable(force); /* 解析度固定：進場後尺寸鎖死，高度變化不重配畫布、不跳動 */
  var dpr=qOverlayDpr(); /* 疊加層解析度開機鎖定，之後永遠同一個倍率 */
  var nw=Math.max(2,Math.round(VIEW.w*dpr)),nh=Math.max(2,Math.round(VIEW.h*dpr));
  var sizeChanged=(canvas.width!==nw||canvas.height!==nh);
  if(sizeChanged){canvas.width=nw;canvas.height=nh;} /* 尺寸沒變絕不重配畫布，避免黑閃與跳動 */
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;try{ctx.imageSmoothingQuality="medium";}catch(e){}
  if(typeof resize3D==="function")resize3D(); /* 3D 畫布同理：尺寸沒變不重配（見 resize3D 守衛） */
  if((sizeChanged||viewChanged||!skyCache)&&!(typeof G3!=="undefined"&&G3&&G3.ready))buildSkyCache(); /* 夜空快取只在尺寸真的變了才重建，不每呼叫就重畫 */
}
function buildSkyCache(){ /* 夜空/血色殘陽/星塵/遠山預先畫好快取，每幀只貼一張圖 */
  var W=VIEW.w||innerWidth,H=VIEW.h||innerHeight,sc=1; /* 解析度回歸正常：天空快取1倍正常解析度（只建一次、每幀貼圖） */
  var cv=document.createElement("canvas");
  cv.width=Math.max(2,Math.round(W*sc));cv.height=Math.max(2,Math.round(H*sc));
  var c=cv.getContext("2d");c.setTransform(sc,0,0,sc,0,0);
  var skyG=c.createLinearGradient(0,0,0,H);
  skyG.addColorStop(0,"#3e4e5a");skyG.addColorStop(.5,"#4a5866");skyG.addColorStop(1,"#2a0d12");
  c.fillStyle=skyG;c.fillRect(0,0,W,H); /* 天堂W陰鬱天空 */
  var moonX=W*.84,moonY=H*.13;
  var mg=c.createRadialGradient(moonX,moonY,4,moonX,moonY,120);
  mg.addColorStop(0,"rgba(255,243,176,.85)");mg.addColorStop(.35,"rgba(255,209,102,.35)");mg.addColorStop(1,"rgba(255,209,102,0)");
  c.fillStyle=mg;c.beginPath();c.arc(moonX,moonY,120,0,7);c.fill();
  c.fillStyle="#b8912f";c.beginPath();c.arc(moonX,moonY,32,0,7);c.fill(); /* 血色殘陽 */
  c.fillStyle="rgba(255,183,71,.45)";c.beginPath();c.arc(moonX-8,moonY-5,6,0,7);c.fill();
  c.beginPath();c.arc(moonX+9,moonY+8,4.5,0,7);c.fill();
  c.fillStyle="rgba(255,255,255,.9)"; /* 白雲星點 */
  for(var sti=0;sti<70;sti++){
    var stx=(sti*197.3)%W,sty=(sti*89.7)%(H*.55);
    c.globalAlpha=.25+.55*Math.abs(Math.sin(sti*1.7));
    c.fillRect(stx,sty,1.8,1.8);
  }
  c.globalAlpha=1;
  c.fillStyle="rgba(127,178,163,.9)"; /* 遠山 */
  c.beginPath();c.moveTo(0,H*.30);
  for(var mti=0;mti<=10;mti++)c.lineTo(W*mti/10,H*.30-((mti*73)%90)-26);
  c.lineTo(W,H*.34);c.lineTo(0,H*.34);c.closePath();c.fill();
  skyCache=cv;
}
var resizeTimer=0;
addEventListener("resize",function(){clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,250);}); /* 等尺寸穩定才套用，不跟著網址列動畫跳 */
addEventListener("orientationchange",function(){setTimeout(function(){resize(true);},350);}); /* 直橫翻轉才強制重套一次 */
["fullscreenchange","webkitfullscreenchange"].forEach(function(n){
  document.addEventListener(n,function(){setTimeout(function(){resize(true);},120);});});
resize(true);
function poly(pts,fill,stroke,lw){
  ctx.beginPath();
  pts.forEach(function(p,i){if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});
  ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||1.5;ctx.stroke();}
}
function isoRect(x,y,w,h,z){
  z=z||0;
  return[iso(x,y),iso(x+w,y),iso(x+w,y+h),iso(x,y+h)].map(function(p){return{x:p.x,y:p.y-z};});
}
function groundEllipse(x,y,r,fill,stroke,lw){
  var p=iso(x,y);
  ctx.beginPath();ctx.ellipse(p.x,p.y,r*1.216,r*0.707,0,0,7);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||2;ctx.stroke();}
  return p;
}
var view={x0:0,x1:0,y0:0,y1:0};
/* 地面材質：ambientCG 免費授權 CC0（Grass001 草地／Ground025 泥土官道／PavingStones046 石板），
   亮色調校後以等角投影平鋪，呈現陰鬱荒原地面；未使用官方圖檔。載入失敗時自動退回原本色塊地面。 */
var TEX_SRC={grass:"assets/ground-classic.jpg",dirt:"assets/ground-dirt.jpg",stone:"assets/ground-stone.jpg"}; /* 2D備援同經典土黃地面 */
var TEX_PERIOD={grass:580,dirt:500,stone:440};
var texImgs={},texPatterns={},groundCache=null;
Object.keys(TEX_SRC).forEach(function(k){var im=new Image();im.onload=function(){groundCache=null;};im.src=TEX_SRC[k];texImgs[k]=im;}); /* 材質載入後重建地面快取 */
function groundPattern(key){
  if(texPatterns[key])return texPatterns[key];
  var im=texImgs[key];
  if(!im||!im.complete||!im.naturalWidth)return null;
  try{
    var pat=ctx.createPattern(im,"repeat");
    if(pat&&pat.setTransform&&typeof DOMMatrix!=="undefined"){
      var sc=TEX_PERIOD[key]/512; /* 材質座標 -> 世界座標 -> 等角投影 */
      pat.setTransform(new DOMMatrix([0.86*sc,0.5*sc,-0.86*sc,0.5*sc,0,0]));
    }
    texPatterns[key]=pat;return pat;
  }catch(e){return null;}
}
function visible(x,y,pad){ /* 等角座標直接算，不建物件（每幀呼叫數百次） */
  var px=(x-y)*0.86,py=(x+y)*0.5;pad=pad||180;
  return px>view.x0-pad&&px<view.x1+pad&&py>view.y0-pad&&py<view.y1+pad;
}

/* ===== 降低 LAG：sprite 快取（角色/怪物/樹/房屋預先畫好，每幀只貼圖） ===== */
var SPRITE_SS=1.25; /* 解析度回歸正常：sprite 1.25倍超採樣，角色邊緣清晰不糊（快取共用、記憶體可控） */
var spriteCache=new Map(),spriteBuilds=0;
function getSprite(key,w,h,ox,oy,drawFn){
  var sp=spriteCache.get(key);
  if(sp){spriteCache.delete(key);spriteCache.set(key,sp);return sp;} /* LRU */
  if(spriteBuilds>=[8,6,4,3][QUALITY.tier])return null; /* 每幀限量建 sprite（低畫質更少），避免一次卡住 */
  spriteBuilds++;
  var cv=document.createElement("canvas");cv.width=w;cv.height=h;
  var c=cv.getContext("2d");c.translate(ox,oy);
  var prevCtx=ctx;ctx=c;
  try{drawFn(c);}finally{ctx=prevCtx;}
  sp={cv:cv,ox:ox,oy:oy};
  spriteCache.set(key,sp);
  if(spriteCache.size>340)spriteCache.delete(spriteCache.keys().next().value);
  return sp;
}
function drawSprite(sp,x,y,flip,scale){
  scale=scale||1;
  var w=sp.cv.width/SPRITE_SS*scale,h=sp.cv.height/SPRITE_SS*scale;
  if(flip){ctx.save();ctx.translate(x,y);ctx.scale(-1,1);
    ctx.drawImage(sp.cv,-sp.ox/SPRITE_SS*scale,-sp.oy/SPRITE_SS*scale,w,h);ctx.restore();}
  else ctx.drawImage(sp.cv,x-sp.ox/SPRITE_SS*scale,y-sp.oy/SPRITE_SS*scale,w,h);
}
/* 光暈 sprite：取代每幀建立的 radial gradient */
var GLOW_STOPS={
  gold:["rgba(255,233,168,.9)","rgba(255,190,40,0)"],
  fire:["rgba(255,226,160,.68)","rgba(249,150,60,.34)","rgba(249,150,60,0)"],
  orange:["rgba(249,115,22,.55)","rgba(249,115,22,0)"],
  cyan:["rgba(255,255,255,.95)","rgba(103,232,249,.55)","rgba(34,211,238,0)"],
  fireball:["rgba(255,247,204,.95)","rgba(251,146,60,.6)","rgba(220,38,38,0)"],
  white:["rgba(255,255,255,.95)","rgba(255,255,255,0)"],
  shadow:["rgba(0,0,0,.62)","rgba(0,0,0,0)"],
  fog:["rgba(168,182,205,.16)","rgba(168,182,205,0)"]
};
var glowCache={};
function glowSprite(key){
  if(glowCache[key])return glowCache[key];
  var cv=document.createElement("canvas");cv.width=cv.height=128;
  var c=cv.getContext("2d"),stops=GLOW_STOPS[key]||GLOW_STOPS.white;
  var g=c.createRadialGradient(64,64,2,64,64,64);
  stops.forEach(function(col,i){g.addColorStop(i/(stops.length-1),col);});
  c.fillStyle=g;c.fillRect(0,0,128,128);
  glowCache[key]=cv;return cv;
}
function drawGlow(key,x,y,r,alpha){
  ctx.save();ctx.globalCompositeOperation="lighter";
  if(alpha!==undefined)ctx.globalAlpha=alpha;
  ctx.drawImage(glowSprite(key),x-r,y-r,r*2,r*2);
  ctx.restore();
}
function drawShadow(x,y,rx,ry){
  ctx.drawImage(glowSprite("shadow"),x-rx,y-ry,rx*2,ry*2);
}
/* 角色 sprite：走路 8 格＋揮砍 2 格量化，翻面用鏡像貼圖 */
function unitSprite(cls,faction,guard,walk,moving,swing){
  var frame=moving?Math.floor((((walk%(Math.PI*2))+Math.PI*2)/(Math.PI/4)))%8:-1;
  var sw=swing>.25?1:0;
  var key="u|"+cls+"|"+faction+"|"+(guard?1:0)+"|"+frame+"|"+sw;
  return getSprite(key,Math.round(176*SPRITE_SS),Math.round(190*SPRITE_SS),
    Math.round(84*SPRITE_SS),Math.round(172*SPRITE_SS),function(c){
      drawCharacter(c,{cls:cls,faction:faction,x:0,y:0,s:1.13*SPRITE_SS,flip:false,flash:false,
        bob:0,walk:frame<0?0:(frame+.5)*Math.PI/4,moving:frame>=0,swing:sw?.85:0,guard:!!guard});
    });
}
/* ===== 降低 LAG：地面靜態層預先繪製快取（材質/村莊廣場/官道/城內地板/紅毯），每幀只貼可見範圍 ===== */
var GROUND_GS=0.5; /* 解析度回歸正常：地面快取0.5倍，草地石板紋理清楚；只建一次、每幀貼圖不卡 */
function buildGroundCache(){
  var minX=iso(0,WORLD.h).x-340,maxX=iso(WORLD.w,0).x+340,minY=-340,maxY=iso(WORLD.w,WORLD.h).y+340;
  var cv=document.createElement("canvas");
  cv.width=Math.ceil((maxX-minX)*GROUND_GS);cv.height=Math.ceil((maxY-minY)*GROUND_GS);
  var c=cv.getContext("2d"),prevCtx=ctx;ctx=c;
  c.setTransform(GROUND_GS,0,0,GROUND_GS,-minX*GROUND_GS,-minY*GROUND_GS);
  /* 陰鬱荒原地面（CC0 草地材質平鋪＋亮色罩） */
  poly(isoRect(-300,-300,WORLD.w+600,WORLD.h+600),groundPattern("grass")||"#3a5a44");
  poly(isoRect(-300,-300,WORLD.w+600,WORLD.h+600),"rgba(190,240,170,.28)"); /* 草原亮色罩 */
  var T=120;
  for(var gx=0;gx<WORLD.w;gx+=T)for(var gy=0;gy<WORLD.h;gy+=T){
    var inC=(gx>CASTLE.x-60&&gx<CASTLE.x+CASTLE.w&&gy>CASTLE.y-60&&gy<CASTLE.y+CASTLE.h)||(gx>CASTLE2.x-60&&gx<CASTLE2.x+CASTLE2.w&&gy>CASTLE2.y-60&&gy<CASTLE2.y+CASTLE2.h); /* 北城＋南城石板地 */
    var alt=((gx+gy)/T)%2===0;
    if(inC)poly(isoRect(gx,gy,T,T),groundPattern("stone")||(alt?"#8a7e6a":"#e9dcc3"));
    poly(isoRect(gx,gy,T,T),alt?"rgba(255,244,214,.016)":"rgba(0,0,0,.042)");
    if(inC){
      ctx.strokeStyle="rgba(12,14,20,.55)";ctx.lineWidth=2;
      var sp=isoRect(gx,gy,T,T);
      ctx.beginPath();ctx.moveTo(sp[0].x,sp[0].y);ctx.lineTo(sp[1].x,sp[1].y);
      ctx.lineTo(sp[2].x,sp[2].y);ctx.stroke();
    }
    if(!inC){
      var hh=((gx*73856093)^(gy*19349663))>>>0;
      if(hh%3===0)groundEllipse(gx+30+(hh%60),gy+34+((hh>>3)%52),20+(hh%14),"rgba(84,110,62,.30)");
      if(hh%2===0)groundEllipse(gx+26+((hh>>4)%68),gy+30+((hh>>6)%60),15+(hh%18),"rgba(96,76,50,.34)");
      if(hh%7===0)groundEllipse(gx+52+((hh>>8)%40),gy+52+((hh>>9)%40),10+(hh%10),"rgba(52,42,30,.5)");
      if(hh%4===0)groundEllipse(gx+40+((hh>>5)%50),gy+44+((hh>>7)%46),6+(hh%8),"rgba(120,124,132,.4)");
      if(hh%5===0)groundEllipse(gx+60,gy+60,26,"rgba(70,92,54,.24)");
      ctx.strokeStyle="rgba(28,52,30,.55)";ctx.lineWidth=1.8;ctx.lineCap="round";
      for(var gb=0;gb<3;gb++){
        var gxp=iso(gx+18+((hh>>(gb*3))%84),gy+20+((hh>>(gb*4+2))%80));
        ctx.beginPath();ctx.moveTo(gxp.x,gxp.y);
        ctx.quadraticCurveTo(gxp.x+2,gxp.y-7,gxp.x+5,gxp.y-11);ctx.stroke();
        ctx.beginPath();ctx.moveTo(gxp.x+4,gxp.y);
        ctx.quadraticCurveTo(gxp.x+3,gxp.y-6,gxp.x-1,gxp.y-10);ctx.stroke();
      }
      if(hh%3!==1){var fp=iso(gx+24+((hh>>5)%72),gy+24+((hh>>7)%72));
        var fcols=["#8a1420","#c9a227","#ffffff","#5e4e7a","#9a5a24"];
        ctx.fillStyle=fcols[hh%5];
        for(var pt=0;pt<5;pt++){var pa=pt/5*Math.PI*2;
          ctx.beginPath();ctx.arc(fp.x+Math.cos(pa)*3.4,fp.y+Math.sin(pa)*2.2,2.5,0,7);ctx.fill();}
        ctx.fillStyle="#b08a3a";ctx.beginPath();ctx.arc(fp.x,fp.y,2.2,0,7);ctx.fill();
        ctx.fillStyle=fcols[(hh>>3)%5];
        ctx.beginPath();ctx.arc(fp.x+13,fp.y+5,2.6,0,7);ctx.fill();
        ctx.beginPath();ctx.arc(fp.x-12,fp.y+6,2.3,0,7);ctx.fill();}
    }
  }
  /* 路線樞紐：六村各有一條路連到地圖正中央主村，主村再往北連北城、往南連南城（CC0 泥土材質），在路線上疾行 */
  ctx.lineCap="round";ctx.lineJoin="round";
  roadSegments().forEach(function(seg,vi){
    var a=iso(seg.ax,seg.ay),b=iso(seg.bx,seg.by);
    ctx.strokeStyle="rgba(160,120,80,.45)";ctx.lineWidth=128;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    ctx.strokeStyle=groundPattern("dirt")||"#8a7a5e";ctx.lineWidth=112;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    ctx.strokeStyle="rgba(255,240,214,.35)";ctx.lineWidth=112;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    ctx.strokeStyle=seg.color;ctx.globalAlpha=.5;ctx.lineWidth=2.6;
    ctx.setLineDash([26,30]);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    ctx.setLineDash([]);ctx.globalAlpha=1;
    var lp=iso(seg.ax+(seg.bx-seg.ax)*(vi<6?.3:.5),seg.ay+(seg.by-seg.ay)*(vi<6?.3:.5));
    ctx.font="900 17px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
    ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=4;
    var roadLabel=seg.label;
    ctx.strokeText(roadLabel,lp.x,lp.y);
    ctx.fillStyle="#e8dcc0";ctx.fillText(roadLabel,lp.x,lp.y);
  });
  /* 六個安全區村莊廣場（靜態部分；回血脈動圈在每幀動態疊加），廣場邊框用各血盟顏色 */
  VILLAGES.forEach(function(v,vi){
    var vc=iso(v.x,v.y);
    villagePath(v,1.03);ctx.fillStyle=groundPattern("stone")||"#8a7e6a";ctx.fill();
    var vg=ctx.createRadialGradient(vc.x,vc.y-44,24,vc.x,vc.y,540); /* 大村莊廣場 */
    vg.addColorStop(0,"rgba(255,255,255,.35)");vg.addColorStop(.7,"rgba(255,229,236,.25)");vg.addColorStop(1,"rgba(255,209,220,.35)");
    villagePath(v,1.03);ctx.fillStyle=vg;ctx.fill();
    [.78,.54,.3].forEach(function(sc){
      villagePath(v,sc);ctx.strokeStyle="rgba(230,210,170,.16)";ctx.lineWidth=8;ctx.stroke();
    });
    villagePath(v,1);ctx.strokeStyle=FACTIONS[vi].color;ctx.globalAlpha=.55;ctx.lineWidth=10;ctx.stroke();
    ctx.globalAlpha=1;
    groundEllipse(FACTIONS[vi].spawn.x,FACTIONS[vi].spawn.y,78,"rgba(255,255,255,.07)",FACTIONS[vi].color,3.6);
  });
  /* 主村亞丁城鎮大廣場（地圖正中央、中立安全區）：金色邊框＋石板廣場，八條路線在此匯集連六村與南北兩城 */
  (function(){
    var v=MAIN_VILLAGE,vc=iso(v.x,v.y);
    villagePath(v,1.03);ctx.fillStyle=groundPattern("stone")||"#8a7e6a";ctx.fill();
    var vg2=ctx.createRadialGradient(vc.x,vc.y-50,30,vc.x,vc.y,640);
    vg2.addColorStop(0,"rgba(255,255,255,.4)");vg2.addColorStop(.7,"rgba(255,243,191,.3)");vg2.addColorStop(1,"rgba(255,224,138,.4)");
    villagePath(v,1.03);ctx.fillStyle=vg2;ctx.fill();
    [.8,.56,.32].forEach(function(sc){
      villagePath(v,sc);ctx.strokeStyle="rgba(255,233,168,.18)";ctx.lineWidth=9;ctx.stroke();
    });
    villagePath(v,1);ctx.strokeStyle="#ffd75e";ctx.globalAlpha=.65;ctx.lineWidth=12;ctx.stroke();
    ctx.globalAlpha=1;
    groundEllipse(v.x,v.y+86,105,"rgba(255,255,255,.08)","#ffd75e",4); /* 攻城復活點 */
    ctx.font="900 21px 'Noto Serif TC',serif";ctx.textAlign="center";
    var ml=iso(v.x,v.y+150);
    ctx.strokeStyle="rgba(0,0,0,.92)";ctx.lineWidth=5;
    ctx.strokeText("🏰 主村在地圖正中央 · 路線匯集 · 買盟屋後攻城復活點",ml.x,ml.y);
    ctx.fillStyle="#ffe9a8";ctx.fillText("🏰 主村在地圖正中央 · 路線匯集 · 買盟屋後攻城復活點",ml.x,ml.y);
  })();
  groundEllipse(GATE.x,GATE.y+96,205,"rgba(232,211,174,.55)"); /* 城門前廣場 */
  groundEllipse(GATE.x,GATE.y+40,130,"rgba(255,229,236,.5)");
  for(var rb=0;rb<26;rb++){var rh=(rb*2654435761)>>>0;
    groundEllipse(GATE.x-190+(rh%380),GATE.y+18+((rh>>5)%170),5+(rh%9),"rgba(130,128,122,.55)");}
  /* 城內廣場與紅毯階梯 */
  poly(isoRect(CASTLE.x+30,CASTLE.y+30,CASTLE.w-60,CASTLE.h-60),groundPattern("stone")||"rgba(88,96,112,.30)");
poly(isoRect(CASTLE.x+30,CASTLE.y+30,CASTLE.w-60,CASTLE.h-60),"rgba(255,246,232,.22)");
/* 王座大廳（內城門以北）暗紅金地毯區＋外城庭院區分 */
poly(isoRect(INNER_CASTLE.x+16,INNER_CASTLE.y+16,INNER_CASTLE.w-32,INNER_CASTLE.h-32),"rgba(255,182,213,.30)");
ctx.font="900 24px 'Noto Serif TC',serif";ctx.textAlign="center";
var thLab=iso(CX-300,THRONE.y);ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=5;
ctx.strokeText("👑 王 座 大 廳",thLab.x,thLab.y);ctx.fillStyle="#ffe9a8";ctx.fillText("👑 王 座 大 廳",thLab.x,thLab.y);
var thLab2=iso(CX+300,THRONE.y);ctx.strokeText("👑 王 座 大 廳",thLab2.x,thLab2.y);ctx.fillText("👑 王 座 大 廳",thLab2.x,thLab2.y);
var ocLab=iso(CX-560,GUARD_TOWER.y);ctx.font="900 20px 'Noto Serif TC',serif";
ctx.strokeText("外 城 庭 院",ocLab.x,ocLab.y);ctx.fillStyle="#cbd5e1";ctx.fillText("外 城 庭 院",ocLab.x,ocLab.y);
var ocLab2=iso(CX+560,GUARD_TOWER.y);ctx.strokeText("外 城 庭 院",ocLab2.x,ocLab2.y);ctx.fillText("外 城 庭 院",ocLab2.x,ocLab2.y);
  poly(isoRect(CX-54,CROWN.y-10,108,GATE.y-CROWN.y+10),"#8a1420");
  poly(isoRect(CX-38,CROWN.y-10,76,GATE.y-CROWN.y+10),"#8a1420");
  for(var stp=CROWN.y+12;stp<CROWN.y+210;stp+=27){
    var sa=iso(CX-54,stp),sb=iso(CX+54,stp);
    ctx.strokeStyle="rgba(40,6,12,.55)";ctx.lineWidth=6;
    ctx.beginPath();ctx.moveTo(sa.x,sa.y);ctx.lineTo(sb.x,sb.y);ctx.stroke();
    ctx.strokeStyle="rgba(255,215,94,.35)";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(sa.x,sa.y-4);ctx.lineTo(sb.x,sb.y-4);ctx.stroke();
  }
  ctx.strokeStyle="rgba(255,215,94,.55)";ctx.lineWidth=3;
  [CX-54,CX+54].forEach(function(x){
    var a=iso(x,CROWN.y-10),b=iso(x,GATE.y);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  });
  /* 南城艾爾摩城：石板廣場＋內城區＋北牆紫毯＋城名（與北城大小一樣） */
  poly(isoRect(CASTLE2.x+30,CASTLE2.y+30,CASTLE2.w-60,CASTLE2.h-60),groundPattern("stone")||"rgba(88,96,112,.30)");
  poly(isoRect(CASTLE2.x+30,CASTLE2.y+30,CASTLE2.w-60,CASTLE2.h-60),"rgba(233,213,255,.16)");
  poly(isoRect(CASTLE2_INNER.x+16,CASTLE2_INNER.y+16,CASTLE2_INNER.w-32,CASTLE2_INNER.h-32),"rgba(167,139,250,.22)");
  poly(isoRect(CX-54,CASTLE2_GATE.y,108,CASTLE2_KEEP.y-CASTLE2_GATE.y),"#4c1d95");
  poly(isoRect(CX-38,CASTLE2_GATE.y,76,CASTLE2_KEEP.y-CASTLE2_GATE.y),"#5b21b6");
  ctx.font="900 24px 'Noto Serif TC',serif";ctx.textAlign="center";
  var sLab=iso(CX-430,CASTLE2_KEEP.y);ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=5;
  ctx.strokeText("🏰 南 城 · 賽 尼 斯 城",sLab.x,sLab.y);ctx.fillStyle="#e9d5ff";ctx.fillText("🏰 南 城 · 賽 尼 斯 城",sLab.x,sLab.y);
  var sLab2=iso(CX+430,CASTLE2_KEEP.y);
  ctx.strokeText("🏰 南 城 · 賽 尼 斯 城",sLab2.x,sLab2.y);ctx.fillText("🏰 南 城 · 賽 尼 斯 城",sLab2.x,sLab2.y);
  var nLab=iso(CX-760,CASTLE.y+120);ctx.font="900 22px 'Noto Serif TC',serif";
  ctx.strokeText("👑 北 城 · 反 王 肯 恩 城",nLab.x,nLab.y);ctx.fillStyle="#ffe9a8";ctx.fillText("👑 北 城 · 反 王 肯 恩 城",nLab.x,nLab.y);
  ctx=prevCtx;
  groundCache={cv:cv,minX:minX,minY:minY,maxX:maxX,maxY:maxY};
}
/* 靜態場景深度清單只建一次；每幀只挑可見的畫（畫面外物件不繪製） */
var STATIC_R=[];
function buildStaticRender(nowFn){
  STATIC_R=[];
  function add(x,y,fn){STATIC_R.push({d:x+y,x:x,y:y,fn:fn});}
  WALLS.forEach(function(w){
    var horiz=w.w>w.h,len=horiz?w.w:w.h,n=Math.ceil(len/62);
    for(var i=0;i<n;i++){
      (function(i){
        var segLen=Math.min(62,len-i*62);
        var sx=horiz?w.x+i*62:w.x,sy=horiz?w.y:w.y+i*62;
        var sw=horiz?segLen:w.w,sh=horiz?w.h:segLen;
        add(sx+sw/2,sy+sh/2,function(){drawWallChunk(sx,sy,sw,sh,w.side);});
      })(i);
    }
  });
  TOWERS.forEach(function(t){add(t.x,t.y,function(){drawTower(t,nowFn());});});
GATE_OBJS.forEach(function(gt){add(gt.x,gt.y,function(){drawGate(nowFn(),gt);});});
INNER_OBJS.forEach(function(gt){add(gt.x,gt.y,function(){drawInnerGate(nowFn(),gt);});});
SOUTH_GATES.forEach(function(gt){add(gt.x,gt.y,function(){if(gt.inner)drawInnerGate(nowFn(),gt);else drawGate(nowFn(),gt);});}); /* 南城艾爾摩城兩個外城門＋一個內城門 */
HOUSES.forEach(function(h){add(h.x,h.y,function(){drawHouse(h);});});
VPROPS.forEach(function(pr){add(pr.x,pr.y,function(){drawVillageProp(pr,nowFn());});});
  TREES.forEach(function(t){add(t.x,t.y,function(){drawTree(t);});});
  FENCES.forEach(function(f){add(f.x,f.y,function(){drawFence(f);});});
  TORCHES.forEach(function(t){add(t.x,t.y,function(){drawTorch(t,nowFn());});});
  FACTIONS.forEach(function(f,fi){add(f.spawn.x,f.spawn.y-44,function(){drawVillageBanner(f,fi,nowFn());});});
  GUARDS.forEach(function(g){add(g.x,g.y,function(){drawGuard(g,nowFn());});});
  VILLAGES.forEach(function(v){add(v.x,v.y,function(){drawFountain(v,nowFn());});});
  add(MAIN_VILLAGE.x,MAIN_VILLAGE.y,function(){drawFountain(MAIN_VILLAGE,nowFn());});
  FACTIONS.forEach(function(f,fi){var v=VILLAGES[fi];
    add(v.x,v.y-v.ry-16,function(){drawVillageSign(fi);});});
  add(MAIN_VILLAGE.x,MAIN_VILLAGE.y-MAIN_VILLAGE.ry-16,function(){drawMainVillageSign();});
  SHOP_NPCS.forEach(function(n){add(n.x,n.y,function(){drawShopNpc(n,nowFn());});}); /* 商店 NPC 站在村裡有招牌 */
  add(GUARD_TOWER.x,GUARD_TOWER.y-60,function(){drawGuardTower(nowFn());});
  add(CASTLE2_KEEP.x,CASTLE2_KEEP.y-60,function(){drawCastle2Keep(nowFn());});
  add(THRONE.x,THRONE.y-30,function(){drawThrone(nowFn());});
}
var drawNow=0;
buildStaticRender(function(){return drawNow;});


var drawPool=[],drawList=[]; /* 深度排序物件池＋清單（跨幀重用，不每幀配置） */
/* ================= 3D 畫面（three.js）：地圖/村莊/亞丁城/城門/角色/怪物全 3D =================
玩法邏輯完全不變，只把繪圖換成 3D：斜角鏡頭跟隨玩家（觀戰跟戰況熱點），
按住任意處浮動滾輪移動（自由360度半透明）、右鍵/雙指拖動旋轉視角、滾輪/雙指縮放、點地移動；自動畫質分級控制解析度/陰影/樹木數量，
畫面外實體不繪製，手機電腦都順暢不 LAG。名牌血條飄字用透明疊加層投影繪製。
three.js 為本地 assets/three.min.js（免費授權），地面材質沿用 CC0 免費素材。 */
var G3={ready:false};
function MAT3(opts){ /* 真實材質：高/中畫質用 PBR 標準材質（粗糙度/金屬感/凹凸貼圖，真實光影反射），低畫質自動退回輕量材質不LAG */
opts=opts||{};
if(opts.vertexColors&&opts.color===undefined&&!opts.emissive)opts.color=0xd8ccb8; /* 清晰優先：頂點色只輕微暖調，不壓暗建築角色 */
/* 暗黑破壞神風格：建築與野外材質全面壓暗、去飽和，發光材質除外 */
if(opts.color!==undefined&&!opts.emissive&&typeof THREE!=="undefined"){
  var _c=new THREE.Color(opts.color),_h={};_c.getHSL(_h);
  _c.setHSL(_h.h,_h.s*.88,_h.l*.94);opts.color=_c; /* 清晰優先：只輕微去飽和保留暗黑氛圍，不把畫面壓成灰黑 */
}
if(typeof THREE!=="undefined"&&QUALITY.tier<=1){
  if(opts.roughness===undefined)opts.roughness=.93; /* 石木布料霧面，不塑膠反光 */
  if(opts.metalness===undefined)opts.metalness=.06;
  if(opts.map&&!opts.bumpMap){opts.bumpMap=opts.map;opts.bumpScale=.95;} /* 草地泥土石板磚牆凹凸更深，光影起伏明顯 */
  return new THREE.MeshStandardMaterial(opts);
}
return new THREE.MeshLambertMaterial(opts);
}
var camYaw=0.72,camPitch=0.92,camDistMul=1; /* 斜角 3D 鏡頭：右鍵/雙指拖動旋轉、縮放 */
var camTarget3={x:CX,y:2300};
var S3=0.1; /* 世界座標 -> 3D 單位 */
function setPos3(o,x,y,z){o.position.set((x-CX)*S3,(z||0)*S3,(y-CY)*S3);}
function col3(hex){return new THREE.Color(hex);}
/* ---- 幾何合併小工具：多個零件併成一個 mesh，減少繪製次數 ---- */
function Batch3(){this.pos=[];this.nor=[];this.col=[];}
Batch3.prototype.add=function(geo,hex,px,py,pz,rx,ry,rz,sx,sy,sz){
var g=geo.index?geo.toNonIndexed():geo;
var m=new THREE.Matrix4().compose(
new THREE.Vector3(px||0,py||0,pz||0),
new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),
new THREE.Vector3(sx===undefined?1:sx,sy===undefined?1:sy,sz===undefined?1:sz));
var nm=new THREE.Matrix3().getNormalMatrix(m);
var p=g.attributes.position,n=g.attributes.normal,c=col3(hex),v=new THREE.Vector3(),nv=new THREE.Vector3();
for(var i=0;i<p.count;i++){
v.fromBufferAttribute(p,i).applyMatrix4(m);this.pos.push(v.x,v.y,v.z);
nv.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();this.nor.push(nv.x,nv.y,nv.z);
this.col.push(c.r,c.g,c.b);
}
if(g!==geo)g.dispose();
};
Batch3.prototype.build=function(){
var g=new THREE.BufferGeometry();
g.setAttribute("position",new THREE.Float32BufferAttribute(this.pos,3));
g.setAttribute("normal",new THREE.Float32BufferAttribute(this.nor,3));
g.setAttribute("color",new THREE.Float32BufferAttribute(this.col,3));
return g;
};
var GEO3={};
function geo3(name){
if(GEO3[name])return GEO3[name];
var g=null;
if(name==="box")g=new THREE.BoxGeometry(1,1,1);
else if(name==="sph")g=new THREE.SphereGeometry(0.5,10,8);
else if(name==="cyl")g=new THREE.CylinderGeometry(0.5,0.5,1,10);
else if(name==="cyl6")g=new THREE.CylinderGeometry(0.5,0.5,1,6);
else if(name==="cone")g=new THREE.ConeGeometry(0.5,1,10);
else if(name==="cone4")g=new THREE.ConeGeometry(0.5,1,4);
else if(name==="torus")g=new THREE.TorusGeometry(0.5,0.09,6,18);
GEO3[name]=g;return g;
}
function bx(b,hex,w,h,d,x,y,z,rx,ry,rz){b.add(geo3("box"),hex,x,y,z,rx,ry,rz,w,h,d);}
function sp(b,hex,w,h,d,x,y,z,rx,ry,rz){b.add(geo3("sph"),hex,x,y,z,rx,ry,rz,w,h,d);}
function cy(b,hex,r1,r2,h,x,y,z,rx,ry,rz,seg){
var g=new THREE.CylinderGeometry(r1,r2,h,seg||10);b.add(g,hex,x,y,z,rx,ry,rz);g.dispose();}
function cn(b,hex,r,h,x,y,z,rx,ry,rz,seg){
var g=new THREE.ConeGeometry(r,h,seg||10);b.add(g,hex,x,y,z,rx,ry,rz);g.dispose();}

function softTex3(){ /* 柔邊圓點貼圖：粒子/火光/光暈 */
var cv=document.createElement("canvas");cv.width=cv.height=64;
var c=cv.getContext("2d"),g=c.createRadialGradient(32,32,2,32,32,32);
g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.4,"rgba(255,255,255,.55)");
g.addColorStop(1,"rgba(255,255,255,0)");
c.fillStyle=g;c.fillRect(0,0,64,64);
return new THREE.CanvasTexture(cv);
}
function runeTex3(){ /* 魔法陣貼圖：雙環＋符文刻痕 */
var cv=document.createElement("canvas");cv.width=cv.height=256;
var c=cv.getContext("2d");c.strokeStyle="rgba(255,255,255,.95)";c.fillStyle="rgba(255,255,255,.9)";
[118,96,58].forEach(function(r){c.lineWidth=r===96?3:5;c.beginPath();c.arc(128,128,r,0,7);c.stroke();});
c.lineWidth=3;c.beginPath();
for(var i=0;i<=5;i++){var a=-Math.PI/2+i*4*Math.PI/5;
var px=128+Math.cos(a)*96,py=128+Math.sin(a)*96;
if(i)c.lineTo(px,py);else c.moveTo(px,py);}
c.stroke();
for(var j=0;j<24;j++){var a2=j/24*Math.PI*2;
c.save();c.translate(128+Math.cos(a2)*107,128+Math.sin(a2)*107);c.rotate(a2);
c.fillRect(-2,-6,4,12);c.restore();}
return new THREE.CanvasTexture(cv);
}

/* ================= 角色 3D 造型（五職業＋君主君主＋警衛） ================= */
var charGeoCache={};
function charGeos(cls,faction,king){
var key=cls+"|"+faction+"|"+(king?1:0);
if(charGeoCache[key])return charGeoCache[key];
var F=king?"#7a1020":FACTIONS[faction].color,D=king?"#8a1420":FACTIONS[faction].dark;
var skin=0xe0b98f,gold=0xb8912f,steel=0x8a949e,darkSteel=0x525c68,wood=0x5e4028; /* 天堂W：白皙膚、亮金、銀白甲、深色木 */
var body=new Batch3(),glow=new Batch3(),armR=new Batch3(),armL=new Batch3(),legL=new Batch3(),legR=new Batch3();
var robe=(cls==="mage");
/* 腿（髖部為原點，向下） */
[legL,legR].forEach(function(leg,i){
var pant=cls==="knight"||cls==="prince"?0x7d93ad:cls==="rogue"?0x33284e:cls==="elf"?0x7fb069:0x2a3a52;
if(robe){cy(leg,0x3a2058,.62,.8,5.4,0,-2.6,0);} /* 紫色長袍下襬 */
else{bx(leg,pant,.98,4.6,1.05,0,-2.5,0);bx(leg,0x5a3c22,1.05,.8,1.5,0,-5.0,.22);} /* 腿＋棕靴 */
});
/* 軀幹 */
if(robe){cy(body,0x4a2a6e,1.55,2.35,4.9,0,7.1,0,0,0,0,12);bx(body,gold,1.2,3.6,.24,0,7.4,1.55);} /* 紫金法袍 */
else if(cls==="rogue"){bx(body,0x1e1a26,2.8,4.2,1.7,0,7.5,0,0.14);bx(body,0x6a2a6e,2.9,.7,1.8,0,5.7,0);bx(body,gold,.5,3.4,.22,0,7.5,1.0);} /* 黑甲紫金飾 */
else if(cls==="elf"){bx(body,0x9a3a4e,2.9,4.3,1.75,0,7.5,0);bx(body,gold,3.0,.5,1.85,0,8.6,0);bx(body,F,3.0,.85,1.85,0,6.1,0);} /* 玫瑰金輕甲 */
else{bx(body,king?gold:0xc8ccd4,3.25,4.5,2.0,0,7.5,0); /* 銀白華麗胸甲 */
bx(body,F,3.35,1.15,2.1,0,8.35,0); /* 血盟色胸飾 */
bx(body,gold,.9,1.5,.24,0,7.6,1.08);} /* 胸前紋章 */
if(cls==="prince"||cls==="knight"||king){ /* 銀白甲飾邊＋腰側藥劑袋 */
bx(body,0xffffff,3.3,.22,2.06,0,8.95,0);bx(body,0xffffff,3.3,.22,2.06,0,6.65,0);
bx(body,0xffffff,.22,4.4,2.06,0,7.5,0);
[-1.35,-.7,.7,1.35].forEach(function(rx){sp(body,gold,.24,.24,.24,rx,8.95,1.06);sp(body,gold,.24,.24,.24,rx,6.65,1.06);});
bx(body,0x5e4028,.85,1.05,.7,1.85,5.15,.55);bx(body,0x8a1420,.6,.75,.55,-1.85,5.25,.5);}
bx(body,0x4e3420,3.0,.62,1.95,0,5.45,0); /* 腰帶 */
bx(body,gold,.75,.62,.2,0,5.45,1.02);
sp(body,gold,.85,.9,.55,0,5.5,1.12);sp(glow,0x8a1420,.34,.34,.3,0,5.5,1.45); /* 金鈴腰飾＋血寶石 */
/* 肩甲 */
[-1,1].forEach(function(s){
sp(body,cls==="prince"||king?gold:cls==="knight"?steel:col3(F).multiplyScalar(.9).getHex(),
2.3,1.8,2.3,s*1.95,9.35,0); /* 圓潤肩甲 */
sp(body,0xffffff,.62,.62,.62,s*2.35,10.15,0); /* 肩甲小圓飾 */
});
/* 披風（君主深紅大披風、騎士血盟色、黑暗妖精暗紫、魔法師長披肩） */
if(cls==="prince"||king||cls==="knight"||cls==="rogue"||cls==="mage"){
var cape=king?0x6e0f1c:cls==="prince"?0xe6ded0:cls==="rogue"?0x241a33:col3(D).multiplyScalar(.92).getHex(); /* 君主白披風紅邊/黑妖黑披風 */
bx(body,cape,3.5,6.9,.34,0,6.15,-1.28,0.10);
bx(body,gold,3.5,.4,.4,0,9.35,-1.05,0.10);
bx(body,cls==="prince"?0x8a1420:0xffffff,3.5,.5,.36,0,2.85,-1.5,0.12); /* 君主披風深紅下襬 */
}
if(cls==="elf"){cy(body,wood,.55,.62,3.4,-1.15,8.0,-1.25,0.35,0,0.3); /* 箭袋 */
bx(body,0x2e5a34,3.3,6.2,.32,0,6.4,-1.3,0.10); /* 經典妖精深綠披風 */
bx(body,gold,3.3,.42,.38,0,2.95,-1.52,0.12);}
/* 頭 */
sp(body,skin,2.75,2.95,2.65,0,10.85,0); /* 寫實比例頭部 */
if(cls!=="knight"&&cls!=="rogue"){sp(glow,0x33241a,.42,.55,.3,-.62,10.95,1.66);sp(glow,0x33241a,.42,.55,.3,.62,10.95,1.66); /* 寫實比例銳利眼睛 */sp(glow,0xffffff,.16,.16,.12,-.55,11.12,1.86);sp(glow,0xffffff,.16,.16,.12,.69,11.12,1.86);sp(body,0x6e1e2e,.55,.34,.2,-1.15,10.35,1.5);sp(body,0x6e1e2e,.55,.34,.2,1.15,10.35,1.5);} /* 眼睛亮點＋腮紅 */
if(cls==="prince"||king){
sp(body,0xb81f16,2.7,2.2,2.7,0,11.5,-.25); /* 鮮紅短髮（照參考圖中央君主） */
bx(body,0x8a140f,2.4,2.2,.7,0,10.4,-1.15); /* 紅髮披背 */
cy(body,gold,1.05,1.1,.55,0,11.9,0,0,0,0,12); /* 王冠 */
for(var ci=0;ci<6;ci++){var ca=ci/6*Math.PI*2;
cn(body,gold,.3,1.25,Math.cos(ca)*.98,12.75,Math.sin(ca)*.98);} /* 王冠尖角 */
sp(glow,0xff5d8f,.55,.55,.55,0,12.05,1.3); /* 王冠血寶石 */
}else if(cls==="knight"){
cy(body,steel,1.5,1.58,2.0,0,11.3,0,0,0,0,12); /* 銀白圓盔 */
bx(body,darkSteel,2.1,.45,.3,0,10.55,1.24); /* 面甲縫 */
sp(glow,0x33241a,.36,.3,.2,-.62,10.95,1.72);sp(glow,0x33241a,.36,.3,.2,.62,10.95,1.72); /* 盔下銳利眼睛 */
sp(body,0xa8894a,.7,.7,.7,-1.8,12.15,0);sp(body,0xa8894a,.7,.7,.7,1.8,12.15,0); /* 盔側小翅飾 */
bx(body,0xe8a0c0,.55,1.6,2.9,0,12.75,-.25,0.25); /* 粉紫盔纓 */
bx(body,0xe8a0c0,.6,3.2,.8,-1.55,9.9,-.7);bx(body,0xe8a0c0,.6,3.2,.8,1.55,9.9,-.7); /* 粉紫長髮垂肩 */
}else if(cls==="mage"){
sp(body,0x2a1c22,2.7,2.3,2.7,0,11.55,-.3); /* 深色長髮 */
bx(body,0x2a1c22,2.5,4.6,.7,0,9.4,-1.2); /* 長髮披背 */
cy(body,0x3a2058,2.05,2.2,.34,0,12.35,0,0,0,0,14); /* 經典魔法師寬帽簷 */
cn(body,0x4a2a6e,1.55,3.6,0,14.2,-.25,0.16); /* 經典魔法師紫色尖帽 */
sp(glow,0xc084fc,.6,.6,.6,0,12.1,1.45); /* 額前紫寶石 */
}else if(cls==="elf"){
sp(body,0xe3b85e,2.65,2.25,2.65,0,11.55,-.28); /* 金色長髮 */
bx(body,0xd9a84a,2.35,4.4,.65,0,9.5,-1.15);
cn(body,skin,.3,1.7,-1.45,11.1,0,0,0,1.15);cn(body,skin,.3,1.7,1.45,11.1,0,0,0,-1.15); /* 尖耳 */
cy(body,gold,1.3,1.34,.4,0,12.05,0,0,0,0,12); /* 金頭環 */
sp(body,0x8a1420,.55,.55,.55,-1.55,12.35,-.2);sp(body,0x8a1420,.55,.55,.55,1.55,12.35,-.2); /* 髮飾花 */
}else if(cls==="rogue"){
sp(body,0x3a2438,2.75,2.35,2.75,0,11.5,-.3); /* 深紫長髮 */
bx(body,0x3a2438,2.45,4.4,.7,0,9.5,-1.18); /* 長髮披背 */
cn(body,0x241a33,1.95,2.6,0,12.9,-.55,0.34); /* 經典黑暗妖精暗色兜帽 */
cn(body,skin,.3,1.6,-1.45,11.1,0,0,0,1.15);cn(body,skin,.3,1.6,1.45,11.1,0,0,0,-1.15); /* 尖耳 */
sp(glow,0x33241a,.4,.5,.3,-.62,11.0,1.62);sp(glow,0x33241a,.4,.5,.3,.62,11.0,1.62); /* 黑暗妖精銳利眼睛 */
sp(body,0xc9a227,.5,.5,.5,0,12.85,-.3); /* 兜帽小星飾 */
}
/* 手臂（肩部為原點）＋武器 */
function armBase(arm,sleeve){
bx(arm,sleeve,.92,3.3,.98,0,-1.75,0);
bx(arm,0xffffff,1.05,.85,1.1,0,-2.95,.05); /* 白護腕 */
sp(arm,skin,.92,.92,.92,0,-3.55,.1);
}
var sleeve=cls==="knight"||cls==="prince"?steel:cls==="rogue"?0x3a2a52:
cls==="elf"?0x2e4a34:col3(F).multiplyScalar(.9).getHex();
armBase(armR,sleeve);armBase(armL,sleeve);
function sword(arm,len,bladeCol){
bx(arm,wood,.34,1.15,.34,0,-4.05,.15);
bx(arm,gold,1.25,.3,.42,0,-4.65,.15);
bx(arm,bladeCol,.42,len,.13,0,-4.8-len/2,.15);
bx(glow,0x2e5e8a,.16,len*.92,.2,0,-4.8-len/2,.15); /* 天空藍符文刃 */
cn(arm,bladeCol,.3,.8,0,-4.8-len-.35,.15,Math.PI);
}
if(cls==="prince"||cls==="knight"||king){
sword(armR,king?4.6:cls==="prince"?4.7:3.9,0xd4d9e2); /* 君主大劍 */
bx(armL,F,2.5,3.6,.34,-.55,-2.7,.85); /* 盾 */
bx(armL,gold,2.5,.5,.4,-.55,-1.15,.85);bx(armL,gold,.55,2.6,.4,-.55,-2.7,.9);
sp(glow,0x8a1420,.6,.6,.6,-.55,-2.7,1.15); /* 盾心血寶石 */
}else if(cls==="mage"){
cy(armR,wood,.17,.21,8.4,0,-1.5,.35); /* 法杖 */
sp(glow,0xa855f7,1.25,1.25,1.25,0,3.05,.35); /* 紫寶石法杖 */
sp(armR,0xc9a227,.85,.9,.85,0,1.55,.35); /* 星星法杖頭 */
cn(armR,gold,.42,1.1,0,2.15,.35,Math.PI);
bx(armL,0x8a1420,1.7,2.2,.55,-.4,-3.3,.7,0.3); /* 深紅魔法書 */
bx(armL,gold,1.75,.35,.6,-.4,-2.35,.62,0.3);
}else if(cls==="elf"){
var bow=new THREE.TorusGeometry(2.15,.13,6,20,3.9);
armL.add(bow,wood,-.3,-3.1,.75,0,0,2.25);bow.dispose();
bx(armL,0xffffff,.07,3.9,.07,-.3,-3.1,.75); /* 弓弦 */
bx(armR,wood,.16,3.4,.16,0,-3.9,.5,1.35); /* 箭 */
cn(armR,0xc9a227,.24,.7,0,-3.15,2.05,Math.PI/2); /* 金箭頭 */
}else if(cls==="rogue"){ /* 三叉利爪（照參考圖）＋左手短刀 */
bx(armR,0x1e1a26,.9,.7,.9,0,-3.9,.15);
[-.55,0,.55].forEach(function(off){
bx(armR,0xd8dce4,.2,3.4,.1,off,-5.9,.15,0,0,off*.35);
cn(armR,0xd8dce4,.16,.9,off*1.7,-7.9,.15,Math.PI,0,off*.35);});
bx(armL,0x33284e,.3,.95,.3,0,-3.95,.15);
bx(armL,0x8a94a8,.34,2.3,.11,0,-5.5,.15);
cn(armL,0x8a94a8,.24,.65,0,-6.95,.15,Math.PI);
}
var out={body:body.build(),glow:glow.build(),armR:armR.build(),armL:armL.build(),
legL:legL.build(),legR:legR.build()};
charGeoCache[key]=out;return out;
}
var _playerGlowTex=null;
function playerGlowTex(){ /* 玩家發光光暈貼圖（程式繪製放射漸層） */
if(_playerGlowTex)return _playerGlowTex;
var cv=document.createElement("canvas");cv.width=cv.height=128;
var cx=cv.getContext("2d");
var gr=cx.createRadialGradient(64,64,2,64,64,64);
gr.addColorStop(0,"rgba(255,255,240,1)");gr.addColorStop(.28,"rgba(255,225,150,.75)");
gr.addColorStop(.58,"rgba(255,190,70,.32)");gr.addColorStop(1,"rgba(255,170,40,0)");
cx.fillStyle=gr;cx.fillRect(0,0,128,128);
_playerGlowTex=new THREE.CanvasTexture(cv);return _playerGlowTex;
}
function makeCharRig(cls,faction,king){
var g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
var mat=new MAT3({vertexColors:true});if(mat.roughness!==undefined){mat.roughness=.78;mat.metalness=.06;} /* 陰冷霧面質感 */
var glowMat=new THREE.MeshBasicMaterial({vertexColors:true});
var geos=charGeos(cls,faction,king);
var body=new THREE.Mesh(geos.body,mat);body.castShadow=true;inner.add(body);
var glow=new THREE.Mesh(geos.glow,glowMat);glow.visible=QUALITY.tier<2;inner.add(glow); /* 修進場卡住：低畫質關光暈層少繪圖呼叫 */
var armR=new THREE.Mesh(geos.armR,mat);armR.position.set(2.0,9.15,0);inner.add(armR); /* 手腳不投陰影：只身體投，陰影pass少4/5繪圖呼叫 */
var armL=new THREE.Mesh(geos.armL,mat);armL.position.set(-2.0,9.15,0);inner.add(armL);
var legL=new THREE.Mesh(geos.legL,mat);legL.position.set(-.85,5.35,0);inner.add(legL);
var legR=new THREE.Mesh(geos.legR,mat);legR.position.set(.85,5.35,0);inner.add(legR);
var wingMat=new MAT3({color:0xffffff, /* 白色天使翅膀 */transparent:true,opacity:.95,side:THREE.DoubleSide});
function makeWing(side){var wg=new THREE.Group();
var w1=new THREE.Mesh(new THREE.ConeGeometry(1.7,7.2,4),wingMat);
w1.position.set(side*3.4,1.6,0);w1.rotation.z=side*-1.18;w1.scale.z=.26;wg.add(w1);
var w2=new THREE.Mesh(new THREE.ConeGeometry(1.25,5.2,4),wingMat);
w2.position.set(side*2.9,-.7,.18);w2.rotation.z=side*-.92;w2.scale.z=.26;wg.add(w2);
wg.position.set(side*.9,9.7,-1.35);wg.scale.setScalar(.55);inner.add(wg);return wg;}
var wingL=makeWing(-1),wingR=makeWing(1); /* 變身卡翅膀：平常收攏，變身展開扇動 */
var ring=new THREE.Mesh(new THREE.RingGeometry(2.55,3.05,36),
new THREE.MeshBasicMaterial({color:king?0xffd75e:FACTIONS[faction].color,
transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));
ring.rotation.x=-Math.PI/2;ring.position.y=.14;g.add(ring);
/* 玩家發光：金色光暈＋光柱（平常隱藏，只有真人玩家顯示） */
var pGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:playerGlowTex(),color:0xffd75e,
transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
pGlow.scale.set(11.5,11.5,1);pGlow.position.y=6.4;pGlow.visible=false;g.add(pGlow);
var pPillar=new THREE.Mesh(new THREE.CylinderGeometry(2.1,3.2,18,20,1,true),
new THREE.MeshBasicMaterial({color:0xffd75e,transparent:true,opacity:0,side:THREE.DoubleSide,
depthWrite:false,blending:THREE.AdditiveBlending}));
pPillar.position.y=9;pPillar.visible=false;g.add(pPillar);
var crown=makeCrownMesh(2.6);crown.position.y=15.4;crown.visible=false;inner.add(crown); /* 奪冠王族頭上金色大皇冠 */
if(king)g.scale.setScalar(1.42);
return{g:g,inner:inner,body:body,glow:glow,armR:armR,armL:armL,legL:legL,legR:legR,
ring:ring,crown:crown,mat:mat,wingL:wingL,wingR:wingR,wingMat:wingMat,pGlow:pGlow,pPillar:pPillar,cls:cls,faction:faction,king:!!king};
}
function setRigGeos(rig,cls,faction){
var geos=charGeos(cls,faction,rig.king);
rig.body.geometry=geos.body;rig.glow.geometry=geos.glow;
rig.armR.geometry=geos.armR;rig.armL.geometry=geos.armL;
rig.legL.geometry=geos.legL;rig.legR.geometry=geos.legR;
rig.ring.material.color.set(rig.king?0xffd75e:FACTIONS[faction].color);
if(rig.wingMat)rig.wingMat.color.set(0x1c0a0e);
rig.cls=cls;rig.faction=faction;
}
function makeCrownMesh(sc){
var b=new Batch3(),glow=new Batch3(),gold=0xa87f24;
cy(b,gold,1.5,1.62,.85,0,0,0,0,0,0,14);
for(var i=0;i<6;i++){var a=i/6*Math.PI*2;
cn(b,gold,.4,1.5,Math.cos(a)*1.42,1.05,Math.sin(a)*1.42);
sp(glow,[0xa81428,0x2e5e8a,0x2e7a44,0x7a3a8a,0xffd75e,0x9a5a24][i],.55,.55,.55,
Math.cos(a)*1.58,0,Math.sin(a)*1.58);}
var g=new THREE.Group();
g.add(new THREE.Mesh(b.build(),new MAT3({vertexColors:true})));
g.add(new THREE.Mesh(glow.build(),new THREE.MeshBasicMaterial({vertexColors:true})));
g.scale.setScalar(sc||1);return g;
}
function animCharRig(rig,u,now,opArg,ringArg){
var moving=!!u.moving,walk=u.walk||0;
var bob=moving?Math.abs(Math.sin(walk))*.55:Math.sin(now*2.2+(u.id||0))*.16;
rig.inner.position.y=bob;
if(u.air>0){ /* 浮空翻滾 */
var apr=1-Math.max(0,u.air)/(u.airMax||.78);
rig.inner.rotation.x=-apr*Math.PI*1.6;
rig.armR.rotation.x=-2.8;rig.armL.rotation.x=-2.8;
rig.legL.rotation.x=.7;rig.legR.rotation.x=-.5;
}else if(u.kd>0){ /* 擊倒倒地：向後躺平、起身前逐漸回正 */
var kpr=Math.min(1,u.kd/.45);
rig.inner.rotation.x=-1.42*kpr;
rig.inner.position.y=bob+2.2*kpr;
rig.armR.rotation.x=-2.4*kpr;rig.armL.rotation.x=-2.4*kpr;
rig.legL.rotation.x=.35*kpr;rig.legR.rotation.x=-.2*kpr;
}else rig.inner.rotation.x=moving?.10:(u.cls==="rogue"?.16:.02);
/* 流暢動作：普攻三段連招／技能／施法姿勢以平滑包絡混合進走路/待機姿勢，起手後搖不硬切；
   移動中出手腿照常走（施法移動不卡頓），站定出手帶踏步站姿 */
var swDur=u.swingDur||.2;
var swP=u.swing>0?1-Math.max(0,u.swing)/swDur:0;
var sw=u.swing>0?Math.sin(swP*Math.PI):0;
var legSwing=moving?Math.sin(walk)*.78:0;
if(!(u.air>0||u.kd>0)){
  if(moving){rig.legL.rotation.x=legSwing;rig.legR.rotation.x=-legSwing;}
  else{rig.legL.rotation.x=.38*sw;rig.legR.rotation.x=-.32*sw;}
}
if(u.air>0||u.kd>0){/* 倒地/浮空姿勢優先 */}
else{
var armSwing=moving?Math.sin(walk)*.55:Math.sin(now*2.2+(u.id||0))*.07;
var baseR=(u.cls==="mage"||u.cls==="elf")?-.55+armSwing*.4:-armSwing;
var baseL=(u.cls==="elf")?-1.25:(u.cls==="mage")?-.4:armSwing;
if(u.swing>0){
  var combo=u.swingCombo||0,kind=u.swingKind||"atk";
  var actR=baseR,actL=baseL,actY=0,lean=0;
  if(kind==="cast"){ /* 施法：雙手抬起前推、身體微仰，邊走邊放 */
    actR=-2.35;actL=-2.05;actY=.18*Math.sin(swP*Math.PI*2);lean=-.12*sw;
  }else if(u.cls==="elf"){ /* 拉弓放箭：左手前伸持弓、右手後拉再放 */
    actL=-1.55;actR=-.55-1.15*Math.sin(Math.min(1,swP*1.15)*Math.PI);actY=-.3;
  }else if(u.cls==="mage"){ /* 法杖揮出法術 */
    actR=-2.6+1.5*swP;actL=-.7;actY=-.4+.8*swP;
  }else if(combo===1){ /* 連招第二段：左掃 */
    actR=-1.15;actL=-2.45+1.3*swP;actY=.5-.9*swP;lean=.08*sw;
  }else if(combo===2){ /* 連招第三段：旋身重擊 */
    actR=-2.9+2.1*swP;actL=-1.2;actY=-.9+1.7*swP;lean=.16*sw;
  }else{ /* 連招第一段：右劈 */
    actR=-2.55+1.85*swP;actL=-.55;actY=-.48+.85*swP;lean=.1*sw;
  }
  rig.armR.rotation.x=baseR+(actR-baseR)*sw;
  rig.armL.rotation.x=baseL+(actL-baseL)*sw;
  rig.inner.rotation.y=actY*sw;
  rig.inner.rotation.x+=lean;
  rig.inner.position.y+=(kind==="cast"?.22:combo===2?.4:.15)*sw;
}else{
rig.inner.rotation.y=0;
rig.armR.rotation.x=baseR;
rig.armL.rotation.x=baseL;
}}
var flash=u.flash>0;
if(rig.glow)rig.glow.visible=QUALITY.tier<2; /* 畫質中途降級也關光暈層 */
rig.mat.emissive.setHex(flash?0xffffff:0x000000);
rig.mat.emissiveIntensity=flash?.85:0;
var op=opArg===undefined?1:opArg;
rig.mat.transparent=op<1;rig.mat.opacity=op;
rig.ring.material.opacity=ringArg===undefined?.8:ringArg;
var rp=1+Math.sin(now*3.4+(u.id||0))*.05;
rig.ring.scale.set(rp,rp,1);
var dollOn=u.dollUntil&&u.dollUntil>performance.now(); /* 變身卡：放大、翅膀展開扇動、光環變色 */
if(dollOn)rig.inner.scale.set(1.13,1.23,1.13);else rig.inner.scale.set(1.05,1.15,1.05); /* 大地圖人物放大一點、經典版比例看得清 */
if(rig.wingL&&rig.wingR){
rig.wingL.visible=rig.wingR.visible=dollOn||rig.king; /* 未變身不畫翅膀：每人少4個draw call，混戰30人少240個 */
var wsc=dollOn?1.28:(moving?.72:.55);
rig.wingL.scale.setScalar(wsc);rig.wingR.scale.setScalar(wsc);
var flap=Math.sin(now*(dollOn?9:5)+(u.id||0))*(dollOn?.5:.16);
rig.wingL.rotation.z=flap;rig.wingR.rotation.z=-flap;
rig.wingMat.opacity=op*.92;
if(dollOn)rig.wingMat.color.setHex(DOLLS[u.dollForm||0].hex);
else if(!rig.king)rig.wingMat.color.set(0x1c0a0e);
if(dollOn)rig.ring.material.color.setHex(DOLLS[u.dollForm||0].hex);
}
}

/* ================= 怪物 3D 造型（十種＋世界王放大） ================= */
var monGeoCache={};
function monGeos(type){
if(monGeoCache[type])return monGeoCache[type];
var b=new Batch3(),glow=new Batch3();
function eyes(x,y,z,c){sp(glow,c||0x33241a,.44,.52,.36,x-.5,y,z+.3);sp(glow,c||0x33241a,.44,.52,.36,x+.5,y,z+.3);sp(glow,0xffffff,.15,.15,.12,x-.42,y+.16,z+.55);sp(glow,0xffffff,.15,.15,.12,x+.58,y+.16,z+.55);sp(b,0x6e1e2e,.5,.3,.2,x-.95,y-.42,z+.18);sp(b,0x6e1e2e,.5,.3,.2,x+.95,y-.42,z+.18);} /* 寫實比例銳利眼睛＋腮紅 */
function humanoid(skin,cloth,bulk,h){
bulk=bulk||1;h=h||1;
bx(b,cloth,3.0*bulk,4.4*h,1.9*bulk,0,7.4*h,0);
bx(b,0x4e3420,3.05*bulk,.65,1.95*bulk,0,5.35*h,0);
[-1,1].forEach(function(s){
bx(b,cloth,1.05*bulk,4.9*h,1.1*bulk,s*.88*bulk,2.7*h,0);
bx(b,skin,1.15*bulk,3.6*h,1.15*bulk,s*2.05*bulk,7.2*h,0,0,0,s*.14);
sp(b,skin,1.15*bulk,1.15*bulk,1.15*bulk,s*2.35*bulk,5.2*h,0);
});
sp(b,skin,3.05*bulk,3.25*h,2.95*bulk,0,10.75*h,0); /* 寫實比例圓頭 */
}
if(type==="wolf"){
sp(b,0x6a4e34,3.6,3.4,6.4,0,3.6,-.4);
sp(b,0x4a3428,3.0,2.6,4.6,0,2.9,.2); /* 腐肉肚 */
bx(b,0x6e543c,2.5,2.4,2.6,0,4.5,3.1);
bx(b,0x4a3428,1.5,1.2,1.9,0,4.0,4.9);
sp(b,0x5b4636,.55,.45,.45,0,4.35,5.85); /* 鼻子 */
cn(b,0x5a3c22,.5,1.4,-.85,6.2,2.6);cn(b,0x5a3c22,.5,1.4,.85,6.2,2.6);
sp(b,0x6e1e2e,.4,.55,.3,-.85,6.05,2.85);sp(b,0x6e1e2e,.4,.55,.3,.85,6.05,2.85); /* 血紅內耳 */
cy(b,0x5a3c22,.42,.72,3.6,0,4.6,-4.1,1.05);
[[-1.15,1.9],[1.15,1.9],[-1.15,-2.5],[1.15,-2.5]].forEach(function(p){
bx(b,0x5a3c22,.9,3.6,.9,p[0],1.8,p[1]);});
eyes(0,4.95,4.35,0x33241a); /* 狼人血眼 */
}else if(type==="spider"){
sp(b,0x3a2452,4.8,4.1,5.8,0,3.4,-1.2); /* 暗紫巨蛛 */
sp(b,0x4a3570,3.2,2.8,3.2,0,3.1,2.3);
bx(b,0x8a1420,2.2,.5,3.4,0,5.3,-1.2); /* 血紅蛛紋 */
sp(b,0xc9a227,.7,.5,.7,0,5.45,-1.2); /* 背上血紋 */
for(var li=0;li<4;li++)[-1,1].forEach(function(s){
cy(b,0x2e2148,.3,.42,6.4,s*3.6,3.0,2.6-li*1.85,0.5,s*(.5+li*.22),s*1.05,6);});
eyes(0,3.7,3.75,0x33241a);sp(glow,0x33241a,.3,.36,.3,-1.05,3.4,3.8);sp(glow,0x33241a,.3,.36,.3,1.05,3.4,3.8);
}else if(type==="goblin"){
humanoid(0x4a6216,0x9a5a24,.82,.78); /* 哥布林＋破布衣 */
cn(b,0x4a6216,.36,2.4,-2.0,8.7,0,0,0,1.25);cn(b,0x4a6216,.36,2.4,2.0,8.7,0,0,0,-1.25);
bx(b,0x8a949e,.36,2.4,.12,2.15,3.6,.4,0.5);
eyes(0,8.55,1.0,0x33241a);
}else if(type==="zombie"){
humanoid(0x5e6e58,0x2e5e8a,1,.96); /* 腐屍＋藍衣 */
bx(b,0x5e6e58,1.05,1.05,3.9,-1.5,8.3,1.9);bx(b,0x5e6e58,1.05,1.05,3.9,1.5,8.0,1.9); /* 雙臂前伸 */
bx(b,0x3e5234,2.9,1.6,2.4,0,11.9,-.2); /* 腐爛頭髮 */
eyes(0,10.35,1.12,0x33241a);
}else if(type==="skeleton"){
bx(b,0xb8b0a0,2.5,4.2,1.5,0,7.4,0);
for(var ri=0;ri<4;ri++)bx(b,0x7a6c54,2.7,.42,1.7,0,6.2+ri*1.0,0);
[-1,1].forEach(function(s){
cy(b,0x9a9486,.34,.34,5.0,s*.85,2.7,0);
cy(b,0x9a9486,.3,.3,4.4,s*1.95,7.2,0,0,0,s*.12);
});
sp(b,0xb8b0a0,3.1,3.4,3.0,0,10.85,0); /* 骷髏戰士大頭 */
bx(b,0xb8b0a0,1.7,.9,1.2,0,9.35,.75);
bx(b,0x8a949e,.4,4.0,.12,2.5,4.6,.3,0.4);
eyes(0,10.85,1.18,0xa81428); /* 骷髏血眼 */
}else if(type==="orc"){
humanoid(0x3e5a30,0xc9a227,1.22,1.02); /* 獸人＋鐵甲 */
bx(b,0x8a949e,3.9,1.7,2.5,0,8.9,0); /* 鐵肩甲 */
cn(b,0xffffff,.3,1.0,-.75,9.75,1.35,-.35);cn(b,0xffffff,.3,1.0,.75,9.75,1.35,-.35); /* 獠牙 */
cy(b,0x5e4028,.24,.24,3.4,2.9,5.4,.3,.5);
bx(b,0x8a949e,.28,2.3,1.7,3.35,3.9,.95,.5); /* 戰斧 */
eyes(0,10.85,1.3,0x33241a);
}else if(type==="troll"){
humanoid(0x4e6055,0x6e1e2e,1.5,1.18); /* 食人妖精＋獸皮衣 */
sp(b,0x4a3428,4.6,4.4,3.4,0,7.0,.7); /* 腐肉大肚 */
bx(b,0x2e4a34,3.8,1.5,3.0,0,14.0,-.3); /* 腐爛頭髮 */
cy(b,0x5e4028,.5,.75,5.6,4.1,6.2,.4,.7); /* 木棒 */
cn(b,0xffffff,.36,1.2,-.9,11.2,1.7,-.4);cn(b,0xffffff,.36,1.2,.9,11.2,1.7,-.4);
eyes(0,12.65,1.6,0x33241a);
}else if(type==="gargoyle"){
humanoid(0xa8a4ce,0x5e4e7a,1.15,1.0); /* 薰衣草石像鬼 */
cn(b,0x6e1e2e,.45,1.6,-1.15,12.7,0,0,0,.4);cn(b,0x6e1e2e,.45,1.6,1.15,12.7,0,0,0,-.4); /* 粉小角 */
cy(b,0xa8a4ce,.36,.6,4.4,0,4.4,-2.6,1.1);
bx(b,0x5e4e7a,3.9,1.2,2.4,0,9.2,0);
eyes(0,10.8,1.35,0x33241a);
}else if(type==="wraith"){
humanoid(0xe0b98f,0x5a5fb0,1.08,1.06); /* 死亡騎士 */
bx(b,0x3a4470,3.7,7.2,.34,0,6.2,-1.35,.1); /* 星空披風 */
cy(b,0x8a949e,1.85,1.95,2.2,0,11.6,0,0,0,0,12); /* 銀盔 */
sp(b,0xc9a227,.65,.65,.65,-1.85,12.4,0);sp(b,0xc9a227,.65,.65,.65,1.85,12.4,0); /* 盔側星飾 */
bx(b,0xb8912f,3.6,.55,2.3,0,9.15,0);
bx(b,0xc4b5fd,.46,5.2,.14,2.85,4.3,.4,.45);
eyes(0,11.35,1.42,0x33241a);
}else{ /* darkelf */
humanoid(0x5e4e7a,0x8a1420,.92,1.0); /* 黑暗妖精斥候 */
sp(b,0xffafcc,3.3,2.9,3.3,0,11.6,-.35); /* 深紅髮 */
bx(b,0xffafcc,2.9,4.6,.65,0,9.3,-1.35);
cn(b,0x5e4e7a,.34,1.9,-1.8,11.1,0,0,0,1.15);cn(b,0x5e4e7a,.34,1.9,1.8,11.1,0,0,0,-1.15);
[-1,1].forEach(function(s){bx(b,0x7a3a8a,.34,3.1,.11,s*2.35,4.0,.35,.5);});
eyes(0,10.8,1.1,0x33241a);
}
/* 寫實比例寫實配件：頭上小花／蝴蝶結／星星（依體型） */
if(type==="wolf"){sp(b,0x8a1420,.62,.62,.62,-.95,6.35,2.2);sp(b,0xc9a227,.4,.4,.4,-.95,6.5,2.55);} /* 耳邊小花 */
else if(type==="spider"){sp(b,0x8a1420,.66,.66,.66,1.15,5.5,.6);sp(b,0xc9a227,.42,.42,.42,1.15,5.68,.95);}
else{var bulk2=type==="troll"?1.5:type==="orc"?1.22:type==="gargoyle"?1.15:type==="wraith"?1.08:type==="goblin"?.82:.95;
var hy2=type==="troll"?14.6:type==="goblin"?9.9:12.6;
sp(b,0x8a1420,.62*bulk2,.62*bulk2,.62*bulk2,1.15*bulk2,hy2,.4); /* 頭上小花 */
sp(b,0xc9a227,.4*bulk2,.4*bulk2,.4*bulk2,1.15*bulk2,hy2+.18,.75);
sp(glow,0xc9a227,.4,.4,.34,0,hy2-3.4,1.15*bulk2);} /* 胸口星星 */
var out={body:b.build(),glow:glow.build()};
monGeoCache[type]=out;return out;
}
function makeMonRig(type){
var g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
if(type==="wolf"||type==="spider")inner.scale.set(1.08,.96,1.08);else inner.scale.set(1.06,.96,1.06); /* 寫實比例怪物比例：圓潤短身 */
var mat=new MAT3({vertexColors:true});if(mat.roughness!==undefined){mat.roughness=.85;mat.metalness=.02;}
var geos=monGeos(type);
var body=new THREE.Mesh(geos.body,mat);body.castShadow=true;inner.add(body);
var glow=new THREE.Mesh(geos.glow,new THREE.MeshBasicMaterial({vertexColors:true}));glow.visible=QUALITY.tier<2;inner.add(glow);
var wingL=null,wingR=null;
if(type==="gargoyle"){
var wm=new MAT3({color:0x5a0d18,side:THREE.DoubleSide}); /* 深紅小翅膀 */
var wg=new THREE.BoxGeometry(6.4,.22,3.4);
wingL=new THREE.Mesh(wg,wm);wingL.position.set(-4.4,10.2,-1.2);inner.add(wingL);
wingR=new THREE.Mesh(wg,wm);wingR.position.set(4.4,10.2,-1.2);inner.add(wingR);
}
var ring=new THREE.Mesh(new THREE.RingGeometry(4.6,5.5,40),
new THREE.MeshBasicMaterial({color:0x7a1020,transparent:true,opacity:.9,
side:THREE.DoubleSide,depthWrite:false}));
ring.rotation.x=-Math.PI/2;ring.position.y=.16;ring.visible=false;g.add(ring);
return{g:g,inner:inner,body:body,glow:glow,mat:mat,type:type,wingL:wingL,wingR:wingR,ring:ring};
}

/* ================= 場景建立 ================= */
function tex3(path,rx,ry){
var t=new THREE.TextureLoader().load(path);
t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);
t.colorSpace=THREE.SRGBColorSpace;try{t.anisotropy=Math.min(8,G3.renderer.capabilities.getMaxAnisotropy()); /* 4x過濾已清晰，省材質頻寬不LAG */ /* 8x過濾已清晰，省一半材質頻寬不耗電 */}catch(e){t.anisotropy=4;} /* 斜角地面材質清晰不糊（各向異性過濾拉滿，遠處草地石板紋理不糊成一片） */
return t;
}
function flatMesh(geo,mat,x,y,z,h){
var m=new THREE.Mesh(geo,mat);m.rotation.x=-Math.PI/2;
setPos3(m,x,y,h||0);m.receiveShadow=true;return m;
}
async function init3D(){ /* 修進場卡住：3D場景分片背景建立，每段讓出主執行緒，先進場用2D玩、建好自動切3D，不凍住點按 */
if(typeof THREE==="undefined")return;
var cv=document.getElementById("game3d");if(!cv)return;
if(G3._building)return;G3._building=true;
var yield3=function(){return new Promise(function(res){setTimeout(res,16);});};
var renderer;
var hwAttrs={antialias:QUALITY.tier<=1 /* 解析度回歸正常＋硬體加速：高/中畫質開MSAA抗鋸齒，低/省電關閉保幀率 */,alpha:false,depth:true,stencil:false,
  powerPreference:hwPowerPreference() /* ⚡硬體加速：自動/全開指定高性能GPU、省電/低電量退低功耗GPU */,
  desynchronized:(HWACCEL.mode==="full"||HWACCEL.mode==="auto")&&!(typeof SYS!=="undefined"&&(SYS.software||SYS.noGL)) /* 硬體加速關/省電：同步呈現不撕裂不跳動；只有自動/全開才低延遲呈現 */,
  failIfMajorPerformanceCaveat:false /* 軟體渲染也先進得去（自動退省電畫質），永不黑屏 */,
  preserveDrawingBuffer:false};
HWACCEL.power=hwAttrs.powerPreference;
var glCtx=null;
try{glCtx=cv.getContext("webgl2",hwAttrs)||cv.getContext("webgl",hwAttrs);}catch(e){glCtx=null;}
try{HWACCEL.ctxAttrs=glCtx?glCtx.getContextAttributes():null;
  HWACCEL.desync=!!(HWACCEL.ctxAttrs&&HWACCEL.ctxAttrs.desynchronized);}catch(e){}
try{renderer=glCtx?new THREE.WebGLRenderer({canvas:cv,context:glCtx,antialias:hwAttrs.antialias,alpha:false,stencil:false,powerPreference:hwAttrs.powerPreference})
  :new THREE.WebGLRenderer({canvas:cv,antialias:hwAttrs.antialias,alpha:false,stencil:false,powerPreference:hwAttrs.powerPreference});}
catch(e){G3._building=false;return;}
G3.renderer=renderer;
cv.addEventListener("webglcontextlost",function(ev){ev.preventDefault();G3.ready=false;G3._initTried=true;
  try{feed("🛠️ 顯示驅動重置：已自動切換2D畫面繼續玩，不黑屏");}catch(e){}}); /* GPU重置退回2D，不黑屏 */
cv.addEventListener("webglcontextrestored",function(){ /* 驅動恢復：重建3D，失敗維持2D */
  G3._initTried=false;G3._waitSince=0;
  setTimeout(function(){try{window.__ensure3D();}catch(e){G3.ready=false;G3._initTried=true;}},300);});
renderer.shadowMap.enabled=QUALITY.tier<=1&&!QUALITY.mobile; /* 修卡片：手機完全關陰影遍(每幀多畫一遍場景)，桌機高/中畫質保留 */ /* 真實陰影：角色/建築/樹木在地面投下影子，畫面立體落地；低畫質自動關主光陰影不LAG */
renderer.shadowMap.type=QUALITY.tier===0?THREE.PCFSoftShadowMap:THREE.PCFShadowMap; /* 高畫質柔邊軟陰影，中低畫質用較省的PCF陰影穩幀不LAG（視覺差異小） */
renderer.shadowMap.autoUpdate=false; /* 隔幀更新陰影省效能（見 draw3D） */
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08; /* 經典版明亮暖陽曝光（晝夜系統即時調整） */ /* 電影級色調映射：亮部不過曝、暗部有層次 */
var scene=new THREE.Scene();G3.scene=scene;
scene.background=new THREE.Color(0x7e8c98); /* 經典灰藍天（晝夜天氣系統即時調整） */
scene.fog=new THREE.Fog(0x9a9484,190,500); /* 暖灰遠霧：遠景入霧不畫（不LAG）、近景清晰 */ /* 地圖不卡頓大小：只渲染鏡頭附近，遠處入霧不畫 */ /* 陰冷遠霧：天氣影響能見度 */
var camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,1,600); /* 不LAG地圖設定：只渲染鏡頭附近，遠處入霧不送GPU */ /* 遠裁切面縮小：畫面外地圖物件直接不送 GPU */G3.camera=camera;
/* 光影：月光主光（陰影跟隨鏡頭）＋天光＋火把點光池 */
var hemi3=new THREE.HemisphereLight(0x9a8a72,0x2c3826,.5);scene.add(hemi3);G3.hemi=hemi3;
var amb3=new THREE.AmbientLight(0x8a7a62,.1);scene.add(amb3);G3.amb=amb3;
var moon=new THREE.DirectionalLight(0xe8d4ae,4.6); /* 強主光：建築/野外明暗對比拉大 */ /* 陽光主光（真實方向光＋陰影），晝夜循環調整 */
moon.castShadow=QUALITY.tier<=1&&!QUALITY.mobile;
moon.shadow.mapSize.set(QUALITY.tier<=1?1024:640,QUALITY.tier<=1?1024:640); /* 解析度回歸正常：高/中畫質陰影圖1024 */ /* 陰影解析度提高，邊緣更清楚 */ /* 不LAG陰影圖 */ /* 陰影圖收一級不LAG */ /* 陰影圖收一級：邊緣依然清晰，GPU負擔與耗電明顯下降 */ /* 陰影更銳利逼真（低畫質自動關陰影不卡） */ /* 陰影貼圖解析度依畫質 */
moon.shadow.camera.left=-95;moon.shadow.camera.right=95;
moon.shadow.camera.top=95;moon.shadow.camera.bottom=-95;
moon.shadow.radius=2;
moon.shadow.camera.near=10;moon.shadow.camera.far=340;
moon.shadow.bias=-0.0004;moon.shadow.normalBias=.6; /* 消除陰影痤瘡、貼合地形 */
scene.add(moon);scene.add(moon.target);G3.moon=moon;
var rim3=new THREE.DirectionalLight(0x8a9ab8,.55); /* 冷藍輪廓光，角色邊緣立體 */rim3.position.set(180,90,-220);scene.add(rim3);G3.rim=rim3; /* 深紅輪廓光，角色邊緣陰冷立體 */
G3.torchLights=[];
for(var tli=0;tli<(QUALITY.tier>=2?0:QUALITY.tier>=1?1:2);tli++){ /* 修進場卡住：低/省電畫質不建點光源（火焰光暈貼圖仍在）；火把點光源1盞：點光源是手機 GPU 大負擔，省下給解析度清晰度，火焰光暈貼圖仍在 */
var pl=new THREE.PointLight(0xff9a3c,0,88,1.7); /* 火把暖光照亮建築牆面與野外地面 */ /* 火把光（強度由最近火把指派） */scene.add(pl);G3.torchLights.push(pl);
}
var soft=softTex3();G3.soft=soft;
await yield3();
/* 星空＋血色殘陽 */
(function(){
var n=140,pos=new Float32Array(n*3);
for(var i=0;i<n;i++){
var a=fixed01()*Math.PI*2,e=fixed01()*.9+.12,r=520;
pos[i*3]=Math.cos(a)*Math.cos(e)*r;pos[i*3+1]=Math.sin(e)*r*.62+40;pos[i*3+2]=Math.sin(a)*Math.cos(e)*r;
}
var g=new THREE.BufferGeometry();
g.setAttribute("position",new THREE.BufferAttribute(pos,3));
var stars=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2.6,
sizeAttenuation:false,map:soft,transparent:true,opacity:.35,depthWrite:false,fog:false}));
scene.add(stars);G3.stars=stars; /* 夜空星星 */
var moonSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:soft,color:0xa8894a,
transparent:true,opacity:.95,depthWrite:false,fog:false}));
moonSpr.scale.set(110,110,1);G3.moonSpr=moonSpr; /* 陰冷月亮/太陽光暈 */moonSpr.position.set(300,210,-400);scene.add(moonSpr);
var moonCore=new THREE.Sprite(new THREE.SpriteMaterial({map:soft,color:0xfffbe6,
transparent:true,opacity:1,depthWrite:false,fog:false}));
moonCore.scale.set(46,46,1);G3.moonCore=moonCore;moonCore.position.copy(moonSpr.position);scene.add(moonCore);
})();
/* 地面：CC0 草地材質平鋪＋遠景暗原＋環山 */
var grassMat=new MAT3({map:tex3("assets/ground-classic.jpg",62,47) /* 細粒土黃地面，照經典影片地表比例 */,color:0xffffff}); /* 經典版地面：土黃泥地＋橄欖草叢，大塊平鋪不重複不糊 */ /* 清晰優先：草地紋理本身偏暗，主題色用淺色調相乘才看得清地形 */G3.grassMat=grassMat; /* 陰鬱荒原地面（🗺️ 固定地圖主題色調） */
var ground=flatMesh(new THREE.PlaneGeometry(980,740),grassMat,CX,CY,0); /* 大地圖地面放大 */
scene.add(ground);
var outerMat=new MAT3({color:0x33402e});G3.outerMat=outerMat;
var outer=flatMesh(new THREE.PlaneGeometry(1950,1950), /* 外圈地面隨大地圖放大 */
outerMat,CX,CY,-2.2);
scene.add(outer);
(function(){
var b=new Batch3(),seed=13;
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
for(var i=0;i<34;i++){
var a=i/34*Math.PI*2+rnd()*.1,r=640+rnd()*175; /* 環山隨大地圖外移 */
var mx=Math.cos(a)*r,mz=Math.sin(a)*r*.82,h=55+rnd()*75;
cn(b,i%3?0x5a6658:0x68745f,58+rnd()*55,h,mx,h/2-4,mz,0,rnd()*3,0,7);
cn(b,0xffffff,16,h*.32,mx,h-h*.16-4,mz,0,rnd()*3,0,7); /* 白雪峰頂 */
}
scene.add(new THREE.Mesh(b.build(),new MAT3({vertexColors:true})));
})();
/* 路線樞紐（CC0 泥土材質）：六村→地圖正中央主村、主村→北城、主村→南城共八段，固定對齊（applyVillageVisual） */
var dirtTex=tex3("assets/ground-dirt.jpg",1,1);
G3.roads=[];
roadSegments().forEach(function(seg,vi){
var dx=seg.bx-seg.ax,dy=seg.by-seg.ay,len=Math.hypot(dx,dy)||1;
var dt2=dirtTex.clone();dt2.needsUpdate=true;dt2.repeat.set(len/68,1.15);
var road=flatMesh(new THREE.PlaneGeometry(len*S3,11.5),
new MAT3({map:dt2,color:0xb09a78}),
(seg.ax+seg.bx)/2,(seg.ay+seg.by)/2,0.7);
road.rotation.z=0;road.rotation.order="YXZ";
road.rotation.y=-Math.atan2(dy,dx);road.rotation.x=-Math.PI/2;
scene.add(road);
/* 路線邊線：六村段用血盟色、主村往北金色、往南紫色 */
var edge=new THREE.Mesh(new THREE.PlaneGeometry(len*S3,.55),
new THREE.MeshBasicMaterial({color:seg.color,transparent:true,opacity:.5,depthWrite:false}));
edge.rotation.order="YXZ";edge.rotation.y=-Math.atan2(dy,dx);edge.rotation.x=-Math.PI/2;
setPos3(edge,(seg.ax+seg.bx)/2,(seg.ay+seg.by)/2,0.95);scene.add(edge);
G3.roads.push({road:road,edge:edge,baseLen:len,tex:dt2});
});
/* 村莊廣場＋安全區光環 */
var stoneTex=tex3("assets/ground-stone.jpg",13,9);
G3.safeRings=[];G3.safeVisuals=[];
ALL_SAFE.forEach(function(v,vi){
var plaza=flatMesh(new THREE.CircleGeometry(1,44),
new MAT3({map:stoneTex,color:0xb8a888}),v.x,v.y,0.8);
plaza.scale.set(v.rx*S3,v.ry*S3,1);scene.add(plaza);
var ring=flatMesh(new THREE.RingGeometry(.965,1,56),
new THREE.MeshBasicMaterial({color:v.main?0xffd75e:FACTIONS[vi].color,
transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false}),v.x,v.y,1.15);
ring.scale.set(v.rx*S3,v.ry*S3,1);scene.add(ring);G3.safeRings.push(ring);
var glow=flatMesh(new THREE.CircleGeometry(1,36),
new THREE.MeshBasicMaterial({color:0xffd75e,transparent:true,opacity:.06,depthWrite:false}),
v.x,v.y,1.0);
glow.scale.set(v.rx*S3*.96,v.ry*S3*.96,1);glow.visible=QUALITY.tier<2;scene.add(glow); /* 修進場卡住：低畫質關村莊大光暈圓過繪，安全圈保留 */
G3.safeVisuals.push({plaza:plaza,ring:ring,glow:glow,v:v});
});
/* 獵場範圍（打怪階段顯示） */
G3.huntRings=[];
HUNT_ZONES.forEach(function(z){
var ring=flatMesh(new THREE.RingGeometry(.97,1,44),
new THREE.MeshBasicMaterial({color:0x8a1420,transparent:true,opacity:.5,
side:THREE.DoubleSide,depthWrite:false}),z.x,z.y,0.9);
ring.scale.set(z.r*S3,z.r*S3*.86,1);scene.add(ring);G3.huntRings.push(ring);
});
await yield3();
/* 城內地板＋紅毯＋王座大廳（整座主城進群組，每輪隨機落點整體平移） */
G3.castleGroup=new THREE.Group();G3.castleBuildOff={x:castleOff.x,y:castleOff.y};scene.add(G3.castleGroup);
var castleFloor=flatMesh(new THREE.PlaneGeometry(CASTLE.w*S3,CASTLE.h*S3),
new MAT3({map:tex3("assets/ground-stone.jpg",31,23),color:0x9a948a}),
CASTLE.x+CASTLE.w/2,CASTLE.y+CASTLE.h/2,0.85);
G3.castleGroup.add(castleFloor);
var hall=flatMesh(new THREE.PlaneGeometry((INNER_CASTLE.w-40)*S3,(INNER_CASTLE.h-40)*S3),
new THREE.MeshBasicMaterial({color:0x3a1420,transparent:true,opacity:.4,depthWrite:false}),
INNER_CASTLE.x+INNER_CASTLE.w/2,INNER_CASTLE.y+INNER_CASTLE.h/2,1.05);
G3.castleGroup.add(hall);
var carpet=flatMesh(new THREE.PlaneGeometry(13.5,(GATE.y-CROWN.y+16)*S3),
new MAT3({color:0x8a1420}),CX,(CROWN.y+GATE.y)/2,1.2);
G3.castleGroup.add(carpet);
var carpetTrim=flatMesh(new THREE.PlaneGeometry(9.5,(GATE.y-CROWN.y+16)*S3),
new MAT3({color:0xc9a227}),CX,(CROWN.y+GATE.y)/2,1.35);
G3.castleGroup.add(carpetTrim);
/* 南城艾爾摩城地面＋內城區＋北門紫毯＋主塔（與北城同群組，牆塔由 buildCastle3 一併建） */
var castle2Floor=flatMesh(new THREE.PlaneGeometry(CASTLE2.w*S3,CASTLE2.h*S3),
new MAT3({map:tex3("assets/ground-stone.jpg",31,23),color:0x9a94a8}), /* 與北城地板同尺寸同貼圖密度 */
CASTLE2.x+CASTLE2.w/2,CASTLE2.y+CASTLE2.h/2,0.85);
G3.castleGroup.add(castle2Floor);
var hall2=flatMesh(new THREE.PlaneGeometry((CASTLE2_INNER.w-40)*S3,(CASTLE2_INNER.h-40)*S3),
new THREE.MeshBasicMaterial({color:0x2e1065,transparent:true,opacity:.4,depthWrite:false}),
CASTLE2_INNER.x+CASTLE2_INNER.w/2,CASTLE2_INNER.y+CASTLE2_INNER.h/2,1.05);
G3.castleGroup.add(hall2);
var carpet2=flatMesh(new THREE.PlaneGeometry(13.5,(CASTLE2_KEEP.y-CASTLE2_GATE.y+16)*S3),
new MAT3({color:0x4c1d95}),CX,(CASTLE2_GATE.y+CASTLE2_KEEP.y)/2,1.2);
G3.castleGroup.add(carpet2);
(function(){ /* 南城主塔：三層石塔＋紫尖頂＋金球 */
var g=new THREE.Group();setPos3(g,CASTLE2_KEEP.x,CASTLE2_KEEP.y,0);g.scale.setScalar(1.15);
var b=new Batch3(),stone=0x9a8a72,stone2=0x84755e,gold=0xb8912f,purple=0x4c1d95;
cy(b,stone2,10.5,11.5,2.2,0,1.1,0,0,0,0,16);
cy(b,stone,8.6,9.6,9,0,6.7,0,0,0,0,16);
cy(b,purple,9.8,9.8,1.1,0,11.7,0,0,0,0,16);
cy(b,stone2,6.4,7.2,8,0,16.2,0,0,0,0,14);
cy(b,purple,7.4,7.4,1.0,0,20.7,0,0,0,0,14);
cn(b,purple,8.2,9.5,0,25.9,0,0,0,0,14);
cy(b,gold,.55,.55,1.6,0,31.2,0,0,0,0,8);
sp(b,gold,1.5,1.5,1.5,0,32.6,0);
[-3.4,0,3.4].forEach(function(off){bx(b,0x1a1208,.9,2.4,.5,off,7.5,8.9);bx(b,0xffb84d,.42,1.2,.56,off,7.5,8.93);});
[-2.4,2.4].forEach(function(off){bx(b,0x1a1208,.85,2.1,.5,off,16.8,6.7);bx(b,0xffb84d,.38,1.05,.56,off,16.8,6.73);});
var keepMesh=new THREE.Mesh(b.build(),new MAT3({vertexColors:true}));
keepMesh.castShadow=true;keepMesh.receiveShadow=true;g.add(keepMesh);
var pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,4.6,6),new MAT3({color:0x5a3c22}));
pole.position.y=35.4;g.add(pole);
var flag=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.9),
new THREE.MeshBasicMaterial({color:0x5b21b6,side:THREE.DoubleSide}));
flag.position.set(1.75,36.6,0);g.add(flag);(G3.flags=G3.flags||[]).push(flag);
G3.castleGroup.add(g);
})();
buildCastle3(G3.castleGroup); /* 中世紀歐洲暗黑石造城堡 */
await yield3();
buildVillageProps3(scene);
await yield3();
buildNature3(scene);
await yield3();
/* 王座＋王冠（王冠先封印在守護塔頂，塔倒才掉落到王座） */
G3.throneCrown=buildThrone3(G3.castleGroup);
G3.guardTower=buildGuardTower3(G3.castleGroup);
/* 盟屋空地/盟屋 */
G3.plotGroups=CLAN_PLOTS.map(function(pl){return buildPlot3(scene,pl);});
/* 商店 NPC＋村莊守衛（靜態角色） */
G3.shopRigs=SHOP_NPCS.map(function(n){
var rig=makeCharRig(n.cls,n.f,false);setPos3(rig.g,n.x,n.y,0);
rig.g.rotation.y=0;scene.add(rig.g);return rig;
});
G3.villageGuardRigs=GUARDS.map(function(gd){
var rig=makeCharRig("knight",gd.f,false);setPos3(rig.g,gd.x,gd.y,0);
rig.g.rotation.y=Math.PI+(gd.dir>0?.5:-.5);scene.add(rig.g);return rig;
});
G3.kingRig=makeCharRig("prince",1,true);scene.add(G3.kingRig.g);
G3.witchRig=makeCharRig("mage",3,false);G3.witchRig.g.scale.setScalar(1.18);
G3.witchRig.ring.material.color.set(0xc084fc);scene.add(G3.witchRig.g); /* 魔女賽尼斯：紫袍魔法師造型＋紫色光圈 */
G3.gmRig=makeCharRig("prince",4,true);G3.gmRig.g.scale.setScalar(1.28);G3.gmRig.ring.material.color.set(0xffd75e);scene.add(G3.gmRig.g); /* 🛡️ 線上GM本人：金甲巡邏 */
G3.unitRigs=[];G3.monRigs=[];G3.wallGuardRigs=[];
await yield3();
buildPools3(scene);
/* 霧氣景深：貼地薄霧層緩慢飄移，夜晚/起霧/雨天更濃（14 張共用貼圖精靈，效能極低） */
G3.mist=[];
for(var mi9=0;mi9<(QUALITY.tier>=2?0:5);mi9++){ /* 修進場卡住：低/省電畫質不建全螢幕薄霧精靈（透明過繪大戶） */
var mist=new THREE.Sprite(new THREE.SpriteMaterial({map:soft,color:0xffffff,transparent:true,opacity:.05,depthWrite:false}));
mist.scale.set(150+((mi9*53)%90),34+((mi9*29)%22),1);
mist.position.set(((mi9*1733)%7200-3600)*S3,7+((mi9*37)%9),((mi9*1297)%5800-2900)*S3);
scene.add(mist);G3.mist.push(mist);}
G3.ready=true;if(G3.castleGroup){G3.castleGroup.position.x=0;G3.castleGroup.position.z=0;}
resize3D();
/* ⚡硬體加速：空閒時預先編譯場景著色器＋上傳貼圖，進場頭幾幀不因編譯頓挫 */
(function(){var pre=function(){try{
    if((typeof SYS!=="undefined"&&(SYS.software||SYS.noGL))||QUALITY.tier>=2)return; /* 軟體渲染/低畫質：預編譯反而堵 CPU，跳過 */
    if(G3.renderer&&G3.scene&&G3.camera){
    if(G3.renderer.compileAsync)G3.renderer.compileAsync(G3.scene,G3.camera).then(function(){HWACCEL.precompiled=true;}).catch(function(){});
    else{G3.renderer.compile(G3.scene,G3.camera);HWACCEL.precompiled=true;}}}catch(e){}};
  if(window.requestIdleCallback)requestIdleCallback(pre,{timeout:2500});else setTimeout(pre,900);})();
applyMapVisual(); /* 🎲 把本輪隨機經典地圖套到場景（主題色調/獵場光環/樹林岩石位置） */
/* ⚡ 不LAG：實例化物件本體不移動（只改 instanceMatrix），凍結 matrixAutoUpdate 省每幀矩陣重算；
   包圍球先算好讓視錐剔除正確跳過畫面外實例（Three.js 效能手法：instancing＋frustum culling） */
try{scene.traverse(function(o){if(o.isInstancedMesh){o.matrixAutoUpdate=false;o.updateMatrix();
  if(o.computeBoundingSphere)o.computeBoundingSphere();}});}catch(e){}
G3._building=false;
}
function buildCastle3(scene){
var stoneTexBase=tex3("assets/wall-stone.jpg",1,1); /* 經典版灰石大磚城牆材質（512px共用於城牆/城塔，不LAG） */
G3.southWallMats=[];G3.innerWallMats=[];
var crenels=[];
WALLS.forEach(function(w){
var horiz=w.w>w.h,len=(horiz?w.w:w.h)*S3;
var hgt=(w.side==="s"||w.side==="southn")?13.5:(w.side==="inner"||w.side==="southinner")?12.6:15.2; /* 兩城城牆同高：正面牆13.5、內城牆12.6、其餘15.2 */
var t=stoneTexBase.clone();t.needsUpdate=true;t.repeat.set(len/3.4,hgt/3.4); /* 大石磚比例照經典城牆 */
var mat=new MAT3({map:t,color:0xe2e6ea}); /* 經典灰石城牆：明亮灰藍石磚 */
if(w.side==="s"||w.side==="southn"){mat.transparent=true;G3.southWallMats.push(mat);} /* 兩城正面牆：玩家在自己城裡時半透明不擋視線 */
if(w.side==="inner"){mat.transparent=true;G3.innerWallMats.push(mat);}
var wall=new THREE.Mesh(new THREE.BoxGeometry(w.w*S3,hgt,w.h*S3),mat);
setPos3(wall,w.x+w.w/2,w.y+w.h/2,hgt*10/2);
wall.castShadow=true;wall.receiveShadow=true;scene.add(wall);
/* 城垛 */
var n=Math.floor(len/3.4);
for(var i=0;i<=n;i++){
var fx=horiz?w.x+ (i/n)*w.w: w.x+w.w/2;
var fy=horiz?w.y+w.h/2: w.y+(i/n)*w.h;
crenels.push({x:fx,y:fy,h:hgt,rot:horiz?0:Math.PI/2});
}
/* 牆頂步道 */
var walk=new THREE.Mesh(new THREE.BoxGeometry(
horiz?w.w*S3:w.w*S3+.9,.55,horiz?w.h*S3+.9:w.h*S3),
new MAT3({color:0x7a7264}));
setPos3(walk,w.x+w.w/2,w.y+w.h/2,(hgt+.27)*10);scene.add(walk);
});
var crenelMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(2.0,1.8,.95),
new MAT3({color:0x9aa2ac}),crenels.length);
var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1);
crenels.forEach(function(c,i){
e.set(0,c.rot,0);q.setFromEuler(e);
m4.compose(new THREE.Vector3((c.x-CX)*S3,c.h+.75,(c.y-CY)*S3),q,one);
crenelMesh.setMatrixAt(i,m4);
});
crenelMesh.castShadow=true;scene.add(crenelMesh);
/* 經典版城牆垂掛旗幟：外城牆面每隔一段掛深紅垂幟＋金邊（實例化，參考天堂經典版城堡旗幟） */
(function(){
var spots=[];
WALLS.forEach(function(w){
  if(w.side==="inner"||w.side==="southinner")return; /* 兩城內城牆都不掛垂幟 */
  var horiz=w.w>w.h,len=horiz?w.w:w.h,n=Math.floor(len/300);
  for(var i=0;i<n;i++){var t=(i+.5)/n;
    spots.push({x:horiz?w.x+t*w.w:w.x+w.w/2,y:horiz?w.y+w.h/2:w.y+t*w.h,rot:horiz?0:Math.PI/2,south:!!w.south});}
});
if(!spots.length)return;
var banGeo=new THREE.PlaneGeometry(3.4,7.6);
var banMat=new THREE.MeshBasicMaterial({color:0x7a1020,side:THREE.DoubleSide});
banMat.color.setHex(0xffffff);
var banIM=new THREE.InstancedMesh(banGeo,banMat,spots.length);
var trimIM=new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4,.85),
  new THREE.MeshBasicMaterial({color:0xc9a227,side:THREE.DoubleSide}),spots.length);
var _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_one=new THREE.Vector3(1,1,1);
spots.forEach(function(sp,i){
  _e.set(0,sp.rot,0);_q.setFromEuler(_e);
  _m.compose(_v.set((sp.x-CX)*S3,10.6,(sp.y-CY)*S3),_q,_one);banIM.setMatrixAt(i,_m);
banIM.setColorAt(i,new THREE.Color(sp.south?0x4c1d95:0x7a1020)); /* 北城深紅垂幟、南城賽尼斯紫垂幟 */
  _m.compose(_v.set((sp.x-CX)*S3,14.2,(sp.y-CY)*S3),_q,_one);trimIM.setMatrixAt(i,_m);
});
scene.add(banIM);scene.add(trimIM);
})();
/* 城塔：四角塔＋三城門左右兩層塔樓（外城門左右各一座、內城門左右各一座，每座兩層各駐一名警衛弓箭手，共十名） */
G3.flags=[];
TOWERS.forEach(function(t,ti){
var g=new THREE.Group();setPos3(g,t.x,t.y,0);
if(t.gate){ g.scale.setScalar(1.22); /* 大城堡門塔放大：經典版兩層門樓 */

var b=new Batch3(),stone=0x9a8a72,stone2=0x8a7a62,trim=0x6e1e2e,gold=0xb8912f;
cy(b,stone,5.4,6.0,7.4,0,3.7,0,0,0,0,14);            /* 一層塔身 */
cy(b,trim,6.1,6.1,1.0,0,7.7,0,0,0,0,14);             /* 一層平台邊 */
cy(b,stone2,4.2,4.7,6.2,0,11.0,0,0,0,0,14);          /* 二層塔身 */
cy(b,trim,4.9,4.9,1.0,0,14.4,0,0,0,0,14);            /* 二層平台邊 */
cn(b,t.inner?0x4e3a70:0x8a1420,5.6,5.4,0,17.6,0,0,0,0,14); /* 尖頂（內門紫、外門深紅） */
cy(b,gold,.55,.55,1.4,0,20.6,0,0,0,0,8);
sp(b,gold,1.1,1.1,1.1,0,21.6,0);
[-2.6,0,2.6].forEach(function(off){ /* 一層箭孔 */
  bx(b,0x1a1208,.85,2.2,.5,off,4.6,5.55);bx(b,0xffb84d,.4,1.1,.56,off,4.6,5.58);});
[-1.9,1.9].forEach(function(off){ /* 二層箭孔 */
  bx(b,0x1a1208,.8,2.0,.5,off,11.6,4.35);bx(b,0xffb84d,.36,1.0,.56,off,11.6,4.38);});
for(var ci=0;ci<10;ci++){var ca=ci/10*Math.PI*2; /* 一層平台城垛 */
  bx(b,stone2,1.15,1.15,.7,Math.cos(ca)*5.75,8.75,Math.sin(ca)*5.75,0,-ca,0);}
for(var cj=0;cj<8;cj++){var cb2=cj/8*Math.PI*2; /* 二層平台城垛 */
  bx(b,stone,1.05,1.05,.65,Math.cos(cb2)*4.55,15.45,Math.sin(cb2)*4.55,0,-cb2,0);}
var towerMesh=new THREE.Mesh(b.build(),new MAT3({vertexColors:true}));
towerMesh.castShadow=true;towerMesh.receiveShadow=true;g.add(towerMesh);
var pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,4.2,6),
new MAT3({color:0x5a3c22}));
pole.position.y=22.6;g.add(pole);
var flag=new THREE.Mesh(new THREE.PlaneGeometry(3.1,1.7),
new THREE.MeshBasicMaterial({color:t.inner?0x4e3a70:0x7a1020,side:THREE.DoubleSide}));
flag.position.set(1.6,23.8,0);g.add(flag);G3.flags.push(flag);
scene.add(g);return;
}
var r=6.3,h=23; /* 四角塔再加大加高（經典版城角高塔） */
var tt=stoneTexBase.clone();tt.needsUpdate=true;tt.repeat.set(10,h/2.1);
var tower=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.14,h,14),
new MAT3({map:tt,color:0x7a6a52}));
tower.position.y=h/2;tower.castShadow=true;tower.receiveShadow=true;g.add(tower);
var rim=new THREE.Mesh(new THREE.CylinderGeometry(r*1.18,r*1.18,1.2,14),
new MAT3({color:0x6e1e2e}));
rim.position.y=h+.45;g.add(rim);
var roof=new THREE.Mesh(new THREE.ConeGeometry(r*1.34,7.4,14),
new MAT3({color:[0x3a4a68,0x44557a,0x35425e,0x4e5e84][ti%4]})); /* 經典版藍灰尖塔頂 */
roof.position.y=h+4.9;roof.castShadow=true;g.add(roof);
var pole2=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,4.6,6),
new MAT3({color:0x5a3c22}));
pole2.position.y=h+10.2;g.add(pole2);
var flag2=new THREE.Mesh(new THREE.PlaneGeometry(3.1,1.7),
new THREE.MeshBasicMaterial({color:0x7a1020,side:THREE.DoubleSide}));
flag2.position.set(1.6,h+11.5,0);g.add(flag2);G3.flags.push(flag2);
scene.add(g);
});
/* 外城左右兩門＋內城一門（可開合的 3D 大門，各自破損） */
G3.gateDoorList=GATE_OBJS.map(function(o){return{obj:o,doors:buildGate3(scene,o.x,o.y,0x3a2818,0xb8912f,false,o.side)};});
G3.innerDoorList=INNER_OBJS.map(function(o){return{obj:o,doors:buildGate3(scene,o.x,o.y,0x5a3c22,0xb8912f,true,o.side)};});
G3.southDoorList=SOUTH_GATES.map(function(o){return{obj:o,doors:buildGate3(scene,o.x,o.y,0x2e1a3a,0xc084fc,o.inner,o.side)};}); /* 南城艾爾摩城：兩個外城門＋一個內城門（紫黑門扇） */
G3.gateDoors=G3.gateDoorList[0].doors;G3.innerDoors=G3.innerDoorList[0].doors;
/* 六城門橫匾（北城亞丁城三門＋南城艾爾摩城三門，東/西門轉90度） */
GATE_OBJS.concat(INNER_OBJS).concat(SOUTH_GATES).forEach(function(gt){
var lintel=new THREE.Mesh(new THREE.BoxGeometry(21.5,2.4,6.0),
new MAT3({color:gt.inner?0xc9a227:0x6e1e2e}));
setPos3(lintel,gt.x,gt.y,142);
if(gt.side==="e"||gt.side==="w")lintel.rotation.y=Math.PI/2;
lintel.castShadow=true;scene.add(lintel);
});
}
function buildGate3(scene,gx,gy,woodCol,bandCol,inner,side){
var doors=[],vert=(side==="e"||side==="w");
[-1,1].forEach(function(s){
var pivot=new THREE.Group();setPos3(pivot,vert?gx:gx+s*72,vert?gy+s*72:gy,0); /* 大城門洞144寬 */
if(vert)pivot.rotation.y=Math.PI/2; /* 東/西門門扇沿牆面轉90度 */
var b=new Batch3();
bx(b,woodCol,7.2,13.2,.95,-s*3.6,6.6,0); /* 大城堡城門門扇加寬加高（經典版厚重木門＋鐵箍） */
for(var i=0;i<6;i++)bx(b,bandCol,7.3,.6,1.1,-s*3.6,1.6+i*2.15,0);
for(var j=0;j<6;j++)sp(b,bandCol,.55,.55,.55,-s*(.8+j*1.15),5.4,.62);
bx(b,0xb8912f,1.0,1.5,.55,-s*.85,5.4,.85); /* 門環座 */
for(var pj=0;pj<7;pj++)bx(b,0x6b4423,.16,13.2,.97,-s*(.55+pj*1.05),6.6,.02); /* 木門板縫 */
for(var pk=0;pk<10;pk++)sp(b,0xb8912f,.34,.34,.34,-s*(.8+pk*.68),1.6+(pk%5)*2.15,.72); /* 金鉚釘 */
if(inner)bx(b,0xb8912f,7.3,.9,1.1,-s*3.6,12.7,0);
var door=new THREE.Mesh(b.build(),new MAT3({vertexColors:true}));
door.castShadow=true;pivot.add(door);scene.add(pivot);
doors.push({pivot:pivot,side:s,baseRot:vert?Math.PI/2:0});
});
/* 破門瓦礫（攻破後顯示） */
var rb=new Batch3(),seed=inner?31:17;
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
for(var i=0;i<16;i++)bx(rb,i%2?0x7a6c54:woodCol,1+rnd()*2.2,.8+rnd()*1.1,1+rnd()*1.6,
(rnd()-.5)*13,.5,(rnd()-.5)*7,0,rnd()*3,0);
var rubble=new THREE.Mesh(rb.build(),new MAT3({vertexColors:true}));
setPos3(rubble,gx,gy,0);rubble.visible=false;scene.add(rubble);
return{doors:doors,rubble:rubble,open:0};
}
function buildThrone3(scene){
var g=new THREE.Group();setPos3(g,THRONE.x,THRONE.y,0);g.scale.setScalar(1.18); /* 大城堡王座放大 */
var b=new Batch3(),gold=0xb8912f;
bx(b,0x8a7a5e,15,1.1,11,0,.55,1.5);
bx(b,0x3a1420,12,1.1,8.6,0,1.6,1.2);
bx(b,0x8a1420,9.5,.5,6.5,0,2.35,1.0);
bx(b,0x5e4e7a,5.6,2.6,4.6,0,3.8,-.6); /* 王座椅身 */
bx(b,0x6e1e2e,6.4,10.5,1.1,0,8.6,-2.9); /* 深紅高椅背 */
bx(b,gold,6.9,.8,1.3,0,14.1,-2.9);
cn(b,gold,.8,2.6,0,15.9,-2.9);
[-1,1].forEach(function(s){
bx(b,gold,.85,9.6,.85,s*3.35,8.4,-2.9);
sp(b,gold,1.25,1.25,1.25,s*3.35,13.7,-2.9);
bx(b,0x5e4e7a,1.15,3.4,4.4,s*3.3,4.3,-.4); /* 扶手 */
cy(b,0xffffff,1.05,1.25,11.5,s*7.6,5.75,-1.6); /* 白側柱 */
bx(b,gold,2.7,.8,2.7,s*7.6,11.9,-1.6);
});
[-1,1].forEach(function(s){ /* 亞丁王座：星星柱頭＋血寶石 */
sp(b,0xc9a227,1.6,1.6,1.6,s*7.6,13.4,-1.6);
sp(b,0x8a1420,.9,.9,.9,s*3.9,15.6,-2.9);
});
cn(b,gold,.5,3.4,-2.2,15.4,-2.9,0,0,.3);cn(b,gold,.5,3.4,2.2,15.4,-2.9,0,0,-.3);
var throne=new THREE.Mesh(b.build(),new MAT3({vertexColors:true}));
throne.castShadow=true;throne.receiveShadow=true;g.add(throne);
var crown=makeCrownMesh(1.9);crown.position.set(0,11.6,-.4);g.add(crown);
var glowSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:G3.soft,color:0xffd75e,
transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));
glowSpr.scale.set(17,17,1);glowSpr.position.set(0,11.6,-.4);g.add(glowSpr);
scene.add(g);
return{crown:crown,glow:glowSpr};
}
function buildGuardTower3(scene){ /* 守護塔：三層石塔＋金邊平台＋封印水晶與王冠＋光柱；倒下後只剩瓦礫，王冠掉落到王座 */
var g=new THREE.Group();setPos3(g,GUARD_TOWER.x,GUARD_TOWER.y,0);g.scale.setScalar(1.2); /* 大城堡守護塔放大更雄偉 */
var b=new Batch3(),stone=0x9a8a72,stone2=0x84755e,dark=0x3a2c3e,gold=0xb8912f,red=0x6e1e2e;
cy(b,stone2,10.5,11.5,2.2,0,1.1,0,0,0,0,16);          /* 塔基平台 */
cy(b,stone,8.2,9.4,11,0,7.7,0,0,0,0,16);              /* 一層塔身 */
cy(b,red,9.2,9.2,1.3,0,13.6,0,0,0,0,16);              /* 一層金紅邊平台 */
cy(b,stone2,6.4,7.4,9.5,0,18.9,0,0,0,0,16);           /* 二層塔身 */
cy(b,red,7.3,7.3,1.3,0,24.2,0,0,0,0,16);              /* 二層平台 */
cy(b,dark,4.6,5.6,7.5,0,28.6,0,0,0,0,14);             /* 三層暗塔身 */
cy(b,gold,5.6,5.6,1.2,0,32.9,0,0,0,0,14);             /* 塔頂金邊平台 */
for(var ci=0;ci<12;ci++){var ca=ci/12*Math.PI*2;
  bx(b,stone2,1.5,1.6,.85,Math.cos(ca)*8.7,14.9,Math.sin(ca)*8.7,0,-ca,0);}
for(var cj=0;cj<10;cj++){var cb2=cj/10*Math.PI*2;
  bx(b,stone,1.35,1.45,.8,Math.cos(cb2)*6.85,25.5,Math.sin(cb2)*6.85,0,-cb2,0);}
[-4.4,0,4.4].forEach(function(off){ /* 箭孔火光 */
  bx(b,0x140c06,1.0,2.8,.6,off,8.6,8.75);bx(b,0xffb84d,.45,1.5,.66,off,8.6,8.78);
  bx(b,0x140c06,.9,2.4,.6,off*.72,19.6,6.85);bx(b,0xc084fc,.4,1.3,.66,off*.72,19.6,6.88);});
bx(b,dark,3.4,5.6,.7,0,4.6,9.55);                     /* 塔門 */
bx(b,gold,3.8,.7,.8,0,7.6,9.55);
[-1,1].forEach(function(sd){ /* 兩側小尖塔 */
  cy(b,stone2,2.0,2.4,15,sd*9.6,7.5,2.5,0,0,0,10);
  cn(b,red,2.9,4.6,sd*9.6,17.3,2.5,0,0,0,10);
  sp(b,gold,.8,.8,.8,sd*9.6,20.1,2.5);});
var mat=new MAT3({vertexColors:true});
var intact=new THREE.Mesh(b.build(),mat);
intact.castShadow=true;intact.receiveShadow=true;g.add(intact);
/* 封印水晶＋王冠＋光柱（塔倒前顯示） */
var crystal=new THREE.Mesh(new THREE.OctahedronGeometry(3.4),
new THREE.MeshBasicMaterial({color:0xc084fc,transparent:true,opacity:.34,depthWrite:false,blending:THREE.AdditiveBlending}));
crystal.position.y=38.6;crystal.scale.y=1.55;g.add(crystal);
var crown=makeCrownMesh(2.3);crown.position.y=38.2;g.add(crown);
var beam=new THREE.Mesh(new THREE.CylinderGeometry(1.5,2.6,34,12,1,true),
new THREE.MeshBasicMaterial({color:0xffd75e,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
beam.position.y=50;g.add(beam);
var glow=new THREE.Sprite(new THREE.SpriteMaterial({map:G3.soft,color:0xffd75e,
transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));
glow.scale.set(24,24,1);glow.position.y=38.6;g.add(glow);
/* 倒下瓦礫（塔倒後顯示，合併幾何） */
var rb=new Batch3(),seed=47;
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
cy(rb,stone2,10.5,11.5,2.2,0,1.1,0,0,0,0,16);
cy(rb,stone,8.4,9.6,4.6,0,4.4,0,0,0,0,16);
for(var ri=0;ri<26;ri++)bx(rb,ri%3?stone2:dark,1.4+rnd()*3.4,1+rnd()*2.2,1.4+rnd()*3,
(rnd()-.5)*19,.8+rnd()*2.4,(rnd()-.5)*15,0,rnd()*3,0);
var rubble=new THREE.Mesh(rb.build(),new MAT3({vertexColors:true}));
rubble.castShadow=true;rubble.receiveShadow=true;rubble.visible=false;g.add(rubble);
scene.add(g);
return{g:g,intact:intact,rubble:rubble,crown:crown,crystal:crystal,beam:beam,glow:glow,mat:mat,_dropped:null};
}
function buildPlot3(scene,pl){ /* 主村盟屋：不顯示任何血盟圖示（無旗幟、無血盟色環、無招牌名牌），八間共用同一幾何/材質不卡頓 */
var g=new THREE.Group();setPos3(g,pl.x,pl.y,0);
if(!buildPlot3._platGeo){buildPlot3._platGeo=new THREE.CircleGeometry(6.4,24);
buildPlot3._platMat=new MAT3({map:tex3("assets/ground-stone.jpg",3,3),color:0xa89880});
var b=new Batch3();
bx(b,0xe8dcc4,9.6,6.4,8.2,0,3.2,0); /* 中性石牆 */
bx(b,0x4a3a28,9.8,1.5,8.4,0,5.6,0);
cn(b,0x5a4632,7.6,4.6,0,8.7,0,0,Math.PI/4,0,4); /* 中性木瓦屋頂（無血盟色） */
bx(b,0x5a3c22,2.0,3.6,.4,0,1.8,4.25);
bx(b,0xb08a3a,1.5,1.7,.3,-2.9,3.6,4.2);bx(b,0xb08a3a,1.5,1.7,.3,2.9,3.6,4.2);
buildPlot3._houseGeo=b.build();buildPlot3._houseMat=new MAT3({vertexColors:true});}
var plat=new THREE.Mesh(buildPlot3._platGeo,buildPlot3._platMat);
plat.rotation.x=-Math.PI/2;plat.position.y=.12;plat.receiveShadow=true;g.add(plat);
var house=new THREE.Group();
var houseMesh=new THREE.Mesh(buildPlot3._houseGeo,buildPlot3._houseMat);
houseMesh.castShadow=true;houseMesh.receiveShadow=true;house.add(houseMesh);
house.visible=false;g.add(house);
scene.add(g);
return{g:g,house:house,owned:null,pl:pl,vis:null};
}
function buildVillageProps3(scene){
var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1);
function inst(geo,mat,list,fn){
var im=new THREE.InstancedMesh(geo,mat,list.length);
list.forEach(function(it,i){fn(it,i);im.setMatrixAt(i,m4);});
im.castShadow=true;im.receiveShadow=true;scene.add(im);
if(!G3.instList)G3.instList=[];G3.instList.push({im:im,list:list,fn:fn,m4:m4}); /* 村莊搬家時重算矩陣 */
return im;
}
function matAt(x,y,h,ry,sx,sy,sz){
e.set(0,ry||0,0);q.setFromEuler(e);
m4.compose(v.set((x-CX)*S3,h,(y-CY)*S3),q,new THREE.Vector3(sx||1,sy||1,sz||1));
}
/* 房屋：牆體/屋頂/煙囪/窗/門 全部實例化 */
var wallIM=inst(new THREE.BoxGeometry(8.2,5.8,7.0),
new MAT3({map:tex3("assets/wall-stone.jpg",2,1.4),color:0xe8e2d4}),HOUSES,function(h,i){ /* 石磚屋牆寫實質感 */
var near=null,nd=1e12;
ALL_SAFE.forEach(function(vv){var d=Math.hypot(h.x-vv.x,h.y-vv.y);if(d<nd){nd=d;near=vv;}});
h._rot=nd<760?Math.atan2(near.x-h.x,near.y-h.y):(i*2.399)%Math.PI;
h._sc=1.08+((i*37)%10)/34; /* 大村莊房屋放大 */
matAt(h.x,h.y,2.9*h._sc,h._rot,h._sc,h._sc,h._sc);
});
HOUSES.forEach(function(h,i){
wallIM.setColorAt(i,col3([0xd8cdb4,0xcbbfa2,0xe2d8c2,0xbfae90,0xd2c4a8,0xc4b294][i%6])); /* 經典版村莊：米白石牆/灰泥牆 */
});
if(wallIM.instanceColor)wallIM.instanceColor.needsUpdate=true;
var roofIM=inst(new THREE.ConeGeometry(6.6,4.0,4),
new MAT3({map:tex3("assets/ground-stone.jpg",3,2),color:0xffffff}),HOUSES,function(h){ /* 石瓦屋頂 */
matAt(h.x,h.y,7.75*h._sc,h._rot+Math.PI/4,h._sc,h._sc,h._sc*.88);
});
HOUSES.forEach(function(h,i){
roofIM.setColorAt(i,col3([0x9a4a34,0x44557a,0x8a6a3e,0xa85a3c,0x3e4e6e,0x7a5a34][i%6])); /* 經典版屋頂：紅瓦/藍灰瓦/茅草 */
});
if(roofIM.instanceColor)roofIM.instanceColor.needsUpdate=true;
inst(new THREE.BoxGeometry(1.1,2.6,1.1),new MAT3({color:0x7a6c54}),
HOUSES,function(h){
var ox=Math.cos(h._rot)*2.4-Math.sin(h._rot)*1.6,oy=-Math.sin(h._rot)*2.4-Math.cos(h._rot)*1.6;
matAt(h.x+ox*10,h.y+oy*10,8.6*h._sc,h._rot,h._sc,h._sc,h._sc);
});
var winList=[];
HOUSES.forEach(function(h){[-2.1,2.1].forEach(function(off){winList.push({h:h,off:off});});});
var winIM=inst(new THREE.PlaneGeometry(1.25,1.5),
new THREE.MeshBasicMaterial({color:0xb08a3a}),winList,function(w){
var h=w.h,fx=Math.sin(h._rot),fy=Math.cos(h._rot);
var rx=Math.cos(h._rot),ry=-Math.sin(h._rot);
matAt(h.x+(fx*3.56+rx*w.off)*10,h.y+(fy*3.56+ry*w.off)*10,3.3*h._sc,h._rot,h._sc,h._sc,1);
});
winIM.castShadow=false;
inst(new THREE.PlaneGeometry(1.7,3.1),new MAT3({color:0x5a3c22}),
HOUSES,function(h){
var fx=Math.sin(h._rot),fy=Math.cos(h._rot);
matAt(h.x+fx*35.6,h.y+fy*35.6,1.55*h._sc,h._rot,h._sc,h._sc,1);
});
/* 村莊設施：攤位/木人/貨箱/燈籠 */
var stalls=VPROPS.filter(function(p){return p.kind==="stall";});
inst(new THREE.BoxGeometry(5.6,2.2,3.2),new MAT3({color:0x6a4e34}),
stalls,function(p){matAt(p.x,p.y,1.1,(p.x*7+p.y)%3);});
var awnIM=inst(new THREE.BoxGeometry(6.4,.32,4.4),new MAT3({color:0xffffff}),
stalls,function(p){
e.set(.22,(p.x*7+p.y)%3,0);q.setFromEuler(e);
m4.compose(v.set((p.x-CX)*S3,4.3,(p.y-CY)*S3),q,one);
});
stalls.forEach(function(p,i){awnIM.setColorAt(i,col3(FACTIONS[p.f].color));});
if(awnIM.instanceColor)awnIM.instanceColor.needsUpdate=true;
var dummyB=new Batch3();
cy(dummyB,0x5e4028,.42,.5,5.6,0,2.8,0);
bx(dummyB,0x6a4e34,4.6,.55,.55,0,4.6,0);
sp(dummyB,0x4a3428,1.7,1.9,1.7,0,6.1,0);
bx(dummyB,0x8a1420,1.9,2.4,.4,0,3.6,.75);
inst(dummyB.build(),new MAT3({vertexColors:true}),
VPROPS.filter(function(p){return p.kind==="dummy";}),
function(p){matAt(p.x,p.y,0,Math.PI);});
var crateB=new Batch3();
bx(crateB,0x8a6535,2.6,2.6,2.6,0,1.3,0);bx(crateB,0x6e5426,2.2,2.2,2.2,.6,3.7,.3,0,.5,0);
cy(crateB,0x5e4028,1.05,1.05,2.7,2.6,1.35,.8);
inst(crateB.build(),new MAT3({vertexColors:true}),
VPROPS.filter(function(p){return p.kind==="crates";}),
function(p){matAt(p.x,p.y,0,(p.x+p.y)%3);});
var lanterns=VPROPS.filter(function(p){return p.kind==="lantern";});
inst(new THREE.CylinderGeometry(.16,.22,5.6,7),new MAT3({color:0x5a3c22}),
lanterns,function(p){matAt(p.x,p.y,2.8,0);});
var lampIM=inst(new THREE.SphereGeometry(.78,10,8),new THREE.MeshBasicMaterial({color:0xb8912f}),
lanterns,function(p){matAt(p.x,p.y,5.9,0);});
lampIM.castShadow=false;
/* 噴泉 */
G3.fountainWater=[];G3.fountainGroups=[];
ALL_SAFE.concat([]).forEach(function(vv){
var g=new THREE.Group();setPos3(g,vv.x,vv.y,0);
var b=new Batch3();
cy(b,0x7a6a52,4.6,5.1,1.5,0,.75,0,0,0,0,18);
cy(b,0x6e1e2e,.75,1.0,3.6,0,2.6,0,0,0,0,10);
cy(b,0x7a6a52,2.1,1.3,.8,0,4.6,0,0,0,0,14);
var stone=new THREE.Mesh(b.build(),new MAT3({vertexColors:true}));
stone.castShadow=true;g.add(stone);
var water=new THREE.Mesh(new THREE.CircleGeometry(4.25,24),
new THREE.MeshBasicMaterial({color:0x2a5a74,transparent:true,opacity:.85,depthWrite:false})); /* 清澈噴泉 */
water.rotation.x=-Math.PI/2;water.position.y=1.45;g.add(water);
var fall=new THREE.Mesh(new THREE.CylinderGeometry(.55,2.5,3.4,14,1,true),
new THREE.MeshBasicMaterial({color:0x3a5a7a,transparent:true,opacity:.35,
side:THREE.DoubleSide,depthWrite:false}));
fall.position.y=3.1;g.add(fall);G3.fountainWater.push(fall);
scene.add(g);G3.fountainGroups.push(g);
});
/* 血盟旗幟（村莊出生點＋城門兩側） */
G3.banners=[];G3.bannerGroups=[];
FACTIONS.forEach(function(f,fi){
var g=new THREE.Group();setPos3(g,f.spawn.x,f.spawn.y-44,0);
var pole=new THREE.Mesh(new THREE.CylinderGeometry(.2,.26,13,8),
new MAT3({color:0x5a3c22}));
pole.position.y=6.5;pole.castShadow=true;g.add(pole);
var flag=new THREE.Mesh(new THREE.PlaneGeometry(5.6,3.4,6,1),
new THREE.MeshBasicMaterial({color:f.color,side:THREE.DoubleSide}));
flag.position.set(2.9,11.2,0);g.add(flag);G3.banners.push(flag);
var tip=new THREE.Mesh(new THREE.SphereGeometry(.5,8,6),
new THREE.MeshBasicMaterial({color:0xffd75e}));
tip.position.y=13.3;g.add(tip);
scene.add(g);G3.bannerGroups.push(g);
});
/* 木柵欄 */
var fenceB=new Batch3();
bx(fenceB,0x2a2d33,.5,3.4,.5,-1.5,1.7,0);bx(fenceB,0x2a2d33,.5,3.4,.5,1.5,1.7,0); /* 經典黑鐵柵欄 */
bx(fenceB,0x1e2126,4.2,.3,.24,0,2.7,0);bx(fenceB,0x1e2126,4.2,.3,.24,0,1.15,0);
for(var fb=-1;fb<=1;fb++)bx(fenceB,0x23262c,.14,3.1,.14,fb*.75,1.55,0); /* 鐵欄杆（實例化共用，不增繪製次數） */
cn(fenceB,0x34383f,.42,1.1,-1.5,3.95,0);cn(fenceB,0x34383f,.42,1.1,1.5,3.95,0);
inst(fenceB.build(),new MAT3({vertexColors:true}),FENCES,
function(f){matAt(f.x,f.y,0,Math.abs(f.x-CX)>500?Math.PI/2:0);});
/* 火把：桿＋火焰粒子點 */
inst(new THREE.CylinderGeometry(.17,.24,4.6,7),new MAT3({color:0x5a3c22}),
TORCHES,function(t){matAt(t.x,t.y,2.3,0);});
var tp=new Float32Array(TORCHES.length*3);
TORCHES.forEach(function(t,i){
tp[i*3]=(t.x-CX)*S3;tp[i*3+1]=5.15;tp[i*3+2]=(t.y-CY)*S3;
});
var tg=new THREE.BufferGeometry();
tg.setAttribute("position",new THREE.BufferAttribute(tp,3));G3.torchGeo=tg;
G3.torchFlames=new THREE.Points(tg,new THREE.PointsMaterial({color:0xffb84d,size:3.9,
map:G3.soft,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
scene.add(G3.torchFlames);
G3.torchGlow=new THREE.Points(tg,new THREE.PointsMaterial({color:0xff9a3c,size:12.5,
map:G3.soft,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending}));
scene.add(G3.torchGlow);
}
function buildNature3(scene){
var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3();
var trunkIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(.42,.68,4.6,7),
new MAT3({color:0x5a3c22}),TREES.length);
var canopyIM=new THREE.InstancedMesh(new THREE.SphereGeometry(3.2,10,8), /* 圓潤樹冠 */
new MAT3({color:0xffffff}),TREES.length);
var canopy2IM=new THREE.InstancedMesh(new THREE.SphereGeometry(2.25,10,8),
new MAT3({color:0xffffff}),TREES.length);
TREES.forEach(function(t,i){
var sc=(t.r/30)*(.85+t.s*.6)*.66; /* 樹木比例縮小，不遮擋角色與戰鬥 */
e.set(0,t.s*6.28,0);q.setFromEuler(e);
m4.compose(v.set((t.x-CX)*S3,2.3*sc,(t.y-CY)*S3),q,new THREE.Vector3(sc,sc,sc));
trunkIM.setMatrixAt(i,m4);
m4.compose(v.set((t.x-CX)*S3,7.3*sc,(t.y-CY)*S3),q,new THREE.Vector3(sc,sc*.92,sc));
canopyIM.setMatrixAt(i,m4);
m4.compose(v.set((t.x-CX)*S3,10.3*sc,(t.y-CY)*S3),q,new THREE.Vector3(sc,sc*.92,sc));
canopy2IM.setMatrixAt(i,m4);
var c=col3([0x3e5c2e,0x4a6a34,0x35502c,0x55763c,0x40663a,0x4c7440][i%6]); /* 經典橄欖綠樹冠 */
canopyIM.setColorAt(i,c);canopy2IM.setColorAt(i,c.clone().multiplyScalar(1.18));
});
[trunkIM,canopyIM,canopy2IM].forEach(function(im){
im.castShadow=true;im.receiveShadow=true;
if(im.instanceColor)im.instanceColor.needsUpdate=true;
scene.add(im);
});
G3.treeIMs=[trunkIM,canopyIM,canopy2IM];
/* 岩石 */
var seed=41;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
var rocks=[];
for(var i=0;i<180&&rocks.length<90;i++){
var x=80+rnd()*(WORLD.w-160),y=80+rnd()*(WORLD.h-160);
if(inCastle(x,y)||inSafe(x,y)||onRoad(x,y,95))continue;
rocks.push({x:x,y:y,s:.7+rnd()*1.9,r:rnd()*3});
}
var rockIM=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.6,0),
new MAT3({color:0x848c94,flatShading:true}),rocks.length);
rocks.forEach(function(r,i){
e.set(r.r,r.r*2,0);q.setFromEuler(e);
m4.compose(v.set((r.x-CX)*S3,.7*r.s,(r.y-CY)*S3),q,new THREE.Vector3(r.s,r.s*.75,r.s));
rockIM.setMatrixAt(i,m4);
});
rockIM.castShadow=true;rockIM.receiveShadow=true;scene.add(rockIM);G3.rockIM=rockIM;G3.rockCount=rocks.length;
/* 地表細節：花叢＋小花（實例化各一次繪製，最小容量最大功效） */
var shrubs=[];seed=97;
for(var si3=0;si3<260&&shrubs.length<100;si3++){
var sx2=80+rnd()*(WORLD.w-160),sy2=80+rnd()*(WORLD.h-160);
if(inCastle(sx2,sy2)||inSafe(sx2,sy2)||onRoad(sx2,sy2,80))continue;
shrubs.push({x:sx2,y:sy2,s:.7+rnd()*1.5,r:rnd()*3});}
var shrubIM=new THREE.InstancedMesh(new THREE.SphereGeometry(1.7,9,7),
new MAT3({color:0xffffff,flatShading:true}),shrubs.length);
shrubs.forEach(function(r,i){e.set(0,r.r,0);q.setFromEuler(e);
m4.compose(v.set((r.x-CX)*S3,.95*r.s,(r.y-CY)*S3),q,new THREE.Vector3(r.s,r.s*.78,r.s));
shrubIM.setMatrixAt(i,m4);
shrubIM.setColorAt(i,col3([0x4a6a34,0x5a7c3c,0x3e5c2e,0x8a9a4a,0x66884a][i%5]));}); /* 草叢灌木 */
if(shrubIM.instanceColor)shrubIM.instanceColor.needsUpdate=true;
shrubIM.castShadow=true;scene.add(shrubIM);G3.shrubIM=shrubIM;G3.shrubCount=shrubs.length;
var boneIM=new THREE.InstancedMesh(new THREE.SphereGeometry(.62,8,6),
new MAT3({color:0xffffff}),shrubs.length);
shrubs.forEach(function(r,i){e.set(0,r.r*2.3,0);q.setFromEuler(e);
m4.compose(v.set((r.x+26-CX)*S3,.55,(r.y+18-CY)*S3),q,new THREE.Vector3(r.s,r.s*.8,r.s));
boneIM.setMatrixAt(i,m4);
boneIM.setColorAt(i,col3([0x8a8478,0x9a948a,0x7a7264,0xa89c88,0x6e767e][i%5]));}); /* 地面小石塊 */
if(boneIM.instanceColor)boneIM.instanceColor.needsUpdate=true;
scene.add(boneIM);G3.boneIM=boneIM;
}
function buildPools3(scene){
/* 粒子（發光＋煙霧分開） */
function makePoints(cap,additive){
var pos=new Float32Array(cap*3),col=new Float32Array(cap*3);
var g=new THREE.BufferGeometry();
g.setAttribute("position",new THREE.BufferAttribute(pos,3));
g.setAttribute("color",new THREE.BufferAttribute(col,3));
var pts=new THREE.Points(g,new THREE.PointsMaterial({size:2.5,map:G3.soft,
vertexColors:true,transparent:true,opacity:additive?.95:.4,depthWrite:false,
blending:additive?THREE.AdditiveBlending:THREE.NormalBlending}));
pts.frustumCulled=false;scene.add(pts);
return{pts:pts,pos:pos,col:col,cap:cap};
}
G3.pGlow=makePoints(384,true);G3.pSmoke=makePoints(160,false); /* 粒子池封頂不爆量 */
/* 投射物池 */
G3.projPool=[];
for(var i=0;i<56;i++){
var g=new THREE.Group();
var orb=new THREE.Mesh(new THREE.SphereGeometry(.85,10,8),
new THREE.MeshBasicMaterial({color:0x9a5a24}));
var spr=new THREE.Sprite(new THREE.SpriteMaterial({map:G3.soft,color:0x9a5a24,
transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));
spr.scale.set(6.5,6.5,1);
var arrow=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,3.6,6),
new THREE.MeshBasicMaterial({color:0xfde68a}));
arrow.rotation.x=Math.PI/2;
g.add(orb);g.add(spr);g.add(arrow);g.visible=false;scene.add(g);
G3.projPool.push({g:g,orb:orb,spr:spr,arrow:arrow});
}
/* 特效池：環/魔法陣/光柱/刀光/閃電 */
G3.fxPool=[];
for(var fi=0;fi<56;fi++){ /* 特效池封頂：同屏法術夠華麗又不LAG */
var ring=new THREE.Mesh(new THREE.RingGeometry(.86,1,44),
new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,
side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);
var circle=new THREE.Mesh(new THREE.PlaneGeometry(2,2),
new THREE.MeshBasicMaterial({map:runeTex3(),color:0xffffff,transparent:true,opacity:0,
side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
circle.rotation.x=-Math.PI/2;circle.visible=false;scene.add(circle);
var pillar=new THREE.Mesh(new THREE.CylinderGeometry(2.6,3.6,42,14,1,true),
new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,
side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
pillar.visible=false;scene.add(pillar);
var slash=new THREE.Mesh(new THREE.TorusGeometry(5.6,.55,6,22,2.1),
new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,
depthWrite:false,blending:THREE.AdditiveBlending}));
slash.visible=false;scene.add(slash);
var boltGeo=new THREE.BufferGeometry();
boltGeo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(8*3),3));
var bolt=new THREE.Line(boltGeo,new THREE.LineBasicMaterial({color:0xa5f3fc,
transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
bolt.frustumCulled=false;bolt.visible=false;scene.add(bolt);
var disc=new THREE.Mesh(new THREE.CircleGeometry(1,40),
new THREE.MeshBasicMaterial({color:0xffb35c,transparent:true,opacity:0,
depthWrite:false,blending:THREE.AdditiveBlending}));
disc.rotation.x=-Math.PI/2;disc.visible=false;scene.add(disc); /* 爆炸閃光照亮地面 */
var ball=new THREE.Sprite(new THREE.SpriteMaterial({map:G3.soft,color:0xff7a26,
transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
ball.visible=false;scene.add(ball); /* 大火球 */
var core=new THREE.Sprite(new THREE.SpriteMaterial({map:G3.soft,color:0xfff3c4,
transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
core.visible=false;scene.add(core); /* 火球白熱核心 */
G3.fxPool.push({ring:ring,circle:circle,pillar:pillar,slash:slash,bolt:bolt,disc:disc,ball:ball,core:core});
}
/* 焦土彈坑池＋投石火球池（封頂不爆量） */
G3.scorchPool=[];
for(var sci=0;sci<26;sci++){
var scm=new THREE.Mesh(new THREE.CircleGeometry(1,30),
new THREE.MeshBasicMaterial({color:0x17100b,transparent:true,opacity:0,depthWrite:false}));
scm.rotation.x=-Math.PI/2;scm.visible=false;scene.add(scm);G3.scorchPool.push(scm);
}
G3.shellPool=[];
for(var shi=0;shi<6;shi++){
var shb=new THREE.Sprite(new THREE.SpriteMaterial({map:G3.soft,color:0xff7a26,
transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
shb.scale.set(9,9,1);shb.visible=false;scene.add(shb);
var shc=new THREE.Sprite(new THREE.SpriteMaterial({map:G3.soft,color:0xfff3c4,
transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
shc.scale.set(4.6,4.6,1);shc.visible=false;scene.add(shc);
G3.shellPool.push({ball:shb,core:shc});
}
/* 掉落裝備池＋金幣池 */
G3.dropPool=[];
for(var di=0;di<40;di++){
var dg=new THREE.Group();
var gem=new THREE.Mesh(new THREE.OctahedronGeometry(1.5,0),
new THREE.MeshBasicMaterial({color:0xffffff}));
gem.position.y=2.6;dg.add(gem);
var beam=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.5,17,10,1,true),
new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,
side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
beam.position.y=8.5;dg.add(beam);
var dring=new THREE.Mesh(new THREE.RingGeometry(2.2,2.75,30),
new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,
side:THREE.DoubleSide,depthWrite:false}));
dring.rotation.x=-Math.PI/2;dring.position.y=.18;dg.add(dring);
dg.visible=false;scene.add(dg);
G3.dropPool.push({g:dg,gem:gem,beam:beam,ring:dring});
}
G3.coinPool=[];
for(var ci2=0;ci2<50;ci2++){
var coin=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.34,14),
new THREE.MeshBasicMaterial({color:0xa87f24}));
coin.rotation.x=Math.PI/2;coin.visible=false;scene.add(coin);
G3.coinPool.push(coin);
}
/* 玩家目標標記＋奪冠光束 */
G3.targetRing=new THREE.Mesh(new THREE.RingGeometry(2.9,3.5,36),
new THREE.MeshBasicMaterial({color:0xff4444,transparent:true,opacity:.9,
side:THREE.DoubleSide,depthWrite:false}));
G3.targetRing.rotation.x=-Math.PI/2;G3.targetRing.visible=false;scene.add(G3.targetRing);
var beamGeo=new THREE.BufferGeometry();
beamGeo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(6),3));
G3.channelBeam=new THREE.Line(beamGeo,new THREE.LineBasicMaterial({color:0xffd75e,
transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
G3.channelBeam.frustumCulled=false;G3.channelBeam.visible=false;scene.add(G3.channelBeam);
}
function resize3D(){
if(typeof G3==="undefined"||!G3||!G3.ready)return;
var dpr=qDpr(); /* 3D 清晰解析度，像素預算封頂不卡 */
var _vw=VIEW.w||innerWidth,_vh=VIEW.h||innerHeight; /* 解析度固定：3D畫布只跟穩定尺寸走 */
if(G3._lastW!==_vw||G3._lastH!==_vh||G3._lastDpr!==dpr){
  G3._lastW=_vw;G3._lastH=_vh;G3._lastDpr=dpr;
  G3.renderer.setPixelRatio(dpr);
  G3.renderer.setSize(_vw,_vh,false); /* 尺寸沒變不重配 WebGL 畫布，避免黑閃跳動 */
  G3.camera.aspect=_vw/_vh;
  G3.camera.fov=G3.camera.aspect<0.75?60:(G3.camera.aspect<1.15?54:48); /* 直向加寬視角不裁切，橫向維持原視角 */
  G3.camera.updateProjectionMatrix();
  G3.moon.castShadow=QUALITY.tier<=1&&!QUALITY.mobile; /* 陰影開關只在尺寸套用時決定，遊玩中不閃爍切換 */
  var treeN=[Math.floor(TREES.length*.55),Math.floor(TREES.length*.32),Math.floor(TREES.length*.2),Math.floor(TREES.length*.12)][QUALITY.tier];
  G3.treeIMs.forEach(function(im){im.count=treeN;});
  if(G3.rockIM)G3.rockIM.count=Math.floor((G3.rockCount||0)*[1,.7,.4,.2][QUALITY.tier]);
  if(G3.shrubIM)G3.shrubIM.count=Math.floor((G3.shrubCount||0)*[1,.7,.3,0][QUALITY.tier]);
  if(G3.boneIM)G3.boneIM.visible=QUALITY.tier<2;
}
}

/* ================= 每幀同步 3D ================= */
var projV3=null,projOut={x:0,y:0};
function project3(x,y,z){ /* 回傳共用物件（呼叫端立即使用），不每幀產生上百個垃圾物件造成頓挫 */
if(!projV3)projV3=new THREE.Vector3();
projV3.set((x-CX)*S3,(z||0)*S3,(y-CY)*S3).project(G3.camera);
if(projV3.z>1||projV3.z<-1)return null;
projOut.x=(projV3.x*.5+.5)*(VIEW.w||innerWidth);projOut.y=(-projV3.y*.5+.5)*(VIEW.h||innerHeight);
if(projOut.x<-90||projOut.x>(VIEW.w||innerWidth)+90||projOut.y<-60||projOut.y>(VIEW.h||innerHeight)+60)return null; /* 畫面外名牌不畫，不卡頓 */
return projOut;
}
function nearCam(x,y,r){var dx=x-camTarget3.x,dy=y-camTarget3.y;return dx*dx+dy*dy<r*r;}
var lastDraw3T=0,torchLightT=0;
function makeSiegeCarRig(side){ /* 攻城車 3D：木造車體＋尖頂＋撞門槌＋四輪＋旗幟 */
  var g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  var b=new Batch3(),wood=0x6b4423,wood2=0x4a2f18,iron=0x3a3f4a,gold=0xb8912f,
      roof=side<0?0x8a1420:0x2e4a7a;
  bx(b,wood2,7.4,1.0,10.5,0,1.6,0);                 /* 車底盤 */
  bx(b,wood,7.0,3.4,.7,0,3.8,4.9);                  /* 前擋板 */
  bx(b,wood,7.0,3.4,.7,0,3.8,-4.9);                 /* 後擋板 */
  bx(b,wood,.7,3.4,10.5,-3.5,3.8,0);bx(b,wood,.7,3.4,10.5,3.5,3.8,0); /* 側牆 */
  for(var i=0;i<4;i++){bx(b,gold,7.2,.45,.85,0,2.6+i*.95,4.95);}      /* 前鐵箍金邊 */
  bx(b,roof,5.6,.55,11.2,-1.95,7.1,0,0,0,.62);      /* 尖頂左 */
  bx(b,roof,5.6,.55,11.2,1.95,7.1,0,0,0,-.62);      /* 尖頂右 */
  bx(b,gold,.8,.8,11.4,0,8.35,0);                   /* 屋脊 */
  cy(b,wood2,1.05,1.05,7.5,0,3.1,7.6,Math.PI/2,0,0,10); /* 撞門槌木 */
  cn(b,iron,1.25,2.6,0,3.1,12.4,Math.PI/2,0,0,10);  /* 鐵槌頭 */
  [-3.9,3.9].forEach(function(wx){[-3.6,3.6].forEach(function(wz){
    cy(b,wood2,1.75,1.75,.75,wx,1.75,wz,0,0,Math.PI/2,12);           /* 車輪 */
    sp(b,gold,.75,.75,.75,wx+(wx<0?-.45:.45),1.75,wz);});});
  cy(b,wood2,.16,.16,4.6,0,10.2,-3.4,0,0,0,6);      /* 旗桿 */
  bx(b,roof,2.9,1.7,.18,1.55,11.6,-3.4);            /* 旗幟 */
  sp(b,gold,.55,.55,.55,0,12.7,-3.4);
  var mat=new MAT3({vertexColors:true});
  var mesh=new THREE.Mesh(b.build(),mat);
  mesh.castShadow=true;mesh.receiveShadow=true;inner.add(mesh);
  return{g:g,inner:inner,mat:mat};
}
var _fakeRigU={moving:false,walk:0,swing:0,swingDur:.2,swingKind:"atk",swingCombo:0,flash:0,cls:"knight",id:0,air:0,kd:0,dollUntil:0}; /* 共用假單位：NPC動畫不每幀建物件 */
function draw3D(){
var now=performance.now()/1000;
var dt=Math.min(.05,Math.max(.001,now-(lastDraw3T||now)));lastDraw3T=now;
drawNow=now;
/* 鏡頭目標：已加入跟玩家，觀戰跟戰況熱點 */
var focus=(joined&&player)?player:(specTarget&&specTarget.alive?specTarget:null);
var tx=focus?focus.x:CX,ty=focus?focus.y:2300;
var k=Math.min(1,dt*4.2);
camTarget3.x+=(tx-camTarget3.x)*k;camTarget3.y+=(ty-camTarget3.y)*k;
var aspect=innerWidth/innerHeight;
var dist=186*camDistMul*clamp(.94/aspect,1,1.42); /* 鏡頭拉近：角色更大接近經典版攻城混戰畫面，直向只小幅拉遠 */
var cp=Math.cos(camPitch),sp2=Math.sin(camPitch);
var cx3=(camTarget3.x-CX)*S3,cz3=(camTarget3.y-CY)*S3;
G3.camera.position.set(cx3+Math.sin(camYaw)*cp*dist,sp2*dist,cz3+Math.cos(camYaw)*cp*dist);
G3.camera.lookAt(cx3,2,cz3);
if(G3.castleGroup)G3.castleGroup.visible=nearCam(CX,1000,3800); /* 修進場卡住：遠離城堡時整組不送GPU */
G3._animF=(G3._animF||0)+1;var _lowDraw=QUALITY.tier>=3||(typeof LAGGOV!=="undefined"&&LAGGOV.level>=3); /* 省電/防LAG L3裝飾動畫降頻 */
/* 月光陰影跟隨 */
G3.moon.position.set(cx3-70,120,cz3+45);
G3.moon.target.position.set(cx3,0,cz3);
/* 火把點光池：指派給離鏡頭最近的火把 */
torchLightT-=dt;
if(torchLightT<=0){
torchLightT=.45;
var nearT=[null,null],nearD=[1e18,1e18]; /* 只找最近1~2支火把：線性掃描不排序、不建暫時陣列，省CPU不卡頓 */
for(var tti=0;tti<TORCHES.length;tti++){var tt=TORCHES[tti],
td=(tt.x-camTarget3.x)*(tt.x-camTarget3.x)+(tt.y-camTarget3.y)*(tt.y-camTarget3.y);
if(td<nearD[0]){nearD[1]=nearD[0];nearT[1]=nearT[0];nearD[0]=td;nearT[0]=tt;}
else if(td<nearD[1]){nearD[1]=td;nearT[1]=tt;}}
G3.torchLights.forEach(function(pl,i){
var t=nearT[i];
pl.visible=true; /* 光源數量固定不開關，避免著色器程式反覆切換造成頓挫；不用時強度歸零 */
if(t&&nearD[i]<1500*1500){pl.userData.on=true;setPos3(pl,t.x,t.y,62);}
else pl.userData.on=false;
});
}
G3.torchLights.forEach(function(pl,i){
pl.intensity=pl.userData.on?(1250+Math.sin(now*11+i*2.4)*240+Math.sin(now*23+i)*110)*((typeof WEATHER!=="undefined")?WEATHER.torchMul:1):0; /* 夜晚/霧天火光更強 */
});
if(G3.torchFlames){
G3.torchFlames.material.size=3.3+Math.sin(now*13)*.45;
G3.torchGlow.material.opacity=.14+Math.sin(now*9)*.035;
}
if(!_lowDraw||G3._animF%3===0)G3.flags.forEach(function(f,i){f.rotation.y=Math.sin(now*2.6+i*1.3)*.38;});
if(G3.mist)G3.mist.forEach(function(m,i){ /* 薄霧飄移＋依天氣濃度 */
m.position.x+=dt*(1.1+(i%4)*.35);if(m.position.x>CX*S3)m.position.x=-CX*S3;
var mk=(typeof WEATHER!=="undefined")?WEATHER.kind:"clear";
m.material.opacity=(mk==="fog"?.17:mk==="rain"||mk==="thunder"?.1:mk==="ash"?.12:.05)+((typeof WEATHER!=="undefined"&&WEATHER.cur)?WEATHER.cur.moon*.035:0);});
if(!_lowDraw||G3._animF%3===0){
G3.banners.forEach(function(f,i){
f.rotation.y=Math.sin(now*3.1+i*1.7)*.3;
f.rotation.z=Math.sin(now*2.2+i)*.05;
});
G3.fountainWater.forEach(function(w,i){w.rotation.y=now*(1.4+i*.13);});
G3.safeRings.forEach(function(r,i){r.material.opacity=.55+Math.sin(now*2.6+i)*.25;});
}
G3.huntRings.forEach(function(r){r.visible=isHuntPhase();});
/* 城牆半透明：玩家在城內時南牆/內牆不擋視線 */
var southOp=(player&&joined&&(inCastle(player.x,player.y)||inCastle2(player.x,player.y)))?.42:1;
G3.southWallMats.forEach(function(m){m.opacity=southOp;});
var innerOp=(player&&joined&&zoneOf(player.x,player.y)===2)?.45:1;
G3.innerWallMats.forEach(function(m){m.opacity=innerOp;});
/* 城門開合動畫 */
if(G3.gateDoorList)G3.gateDoorList.forEach(function(r){syncGate3(r.doors,r.obj.broken,dt);});
if(G3.innerDoorList)G3.innerDoorList.forEach(function(r){syncGate3(r.doors,r.obj.broken,dt);});
if(G3.southDoorList)G3.southDoorList.forEach(function(r){syncGate3(r.doors,r.obj.broken,dt);}); /* 艾爾摩城三門：要打破才打開，雙城對戰也關閉 */
/* 皇冠三態：封印在中庭守護塔頂 → 打破守護塔掉落正中央 → 持冠君主頭上 */
G3.throneCrown.crown.visible=false;G3.throneCrown.glow.visible=false;
if(G3.guardTower){var gt3=G3.guardTower;
if(gt3._dropped!==crownDropped){gt3._dropped=crownDropped; /* 狀態切換才改可見性，不每幀碰場景圖 */
  gt3.intact.visible=!crownDropped;gt3.rubble.visible=crownDropped;
  gt3.crystal.visible=!crownDropped;gt3.beam.visible=!crownDropped;}
var crownOnTower=!crownDropped; /* 中庭守護塔未倒時塔頂皇冠可見（奪冠後重建，再打破掉皇冠可奪） */
gt3.crown.visible=crownOnTower;gt3.glow.visible=crownOnTower;
if(crownOnTower){
gt3.crown.rotation.y=now*1.2;
gt3.crown.position.y=(crownDropped?7.5:38.2)+Math.sin(now*2.2)*.5; /* 掉落在正中央瓦礫上 */
gt3.glow.position.y=crownDropped?7.5:38.6;
gt3.crystal.rotation.y=now*.7;
gt3.crystal.material.opacity=KING.alive?.26+Math.sin(now*3)*.07:.4+Math.sin(now*5)*.14; /* 守護塔水晶閃爍：打破掉皇冠直接奪冠 */
gt3.beam.material.opacity=.12+Math.sin(now*2.6)*.05;
gt3.glow.material.opacity=.5+Math.sin(now*3.2)*.18;
}
if(gt3.mat.emissive)gt3.mat.emissiveIntensity=towerFlash>0?.55:0;
if(gt3.mat.emissive&&towerFlash>0)gt3.mat.emissive.setHex(0x8a5a10);
}
/* 盟屋擁有狀態同步（無血盟圖示；遠離鏡頭整組隱藏、狀態沒變不碰場景圖，不頓） */
G3.plotGroups.forEach(function(pg){
var vis=nearCam(pg.pl.x,pg.pl.y,2300);
if(pg.vis!==vis){pg.vis=vis;pg.g.visible=vis;}
if(!vis)return;
var owned=plotOwned(pg.pl);
if(pg.owned!==owned){pg.owned=owned;pg.house.visible=owned;}
});
/* 商店 NPC＋村莊守衛待機動畫 */
G3.shopRigs.forEach(function(rig,i){
if(!nearCam(SHOP_NPCS[i].x,SHOP_NPCS[i].y,1250)){rig.g.visible=false;return;}
rig.g.visible=true;
if(_lowDraw&&G3._animF%2===0)return;
_fakeRigU.cls=SHOP_NPCS[i].cls;_fakeRigU.id=i+60;_fakeRigU.moving=false;_fakeRigU.swing=0;_fakeRigU.flash=0;_fakeRigU.walk=0;animCharRig(rig,_fakeRigU,now,1,.35);
});
G3.villageGuardRigs.forEach(function(rig,i){
if(!nearCam(GUARDS[i].x,GUARDS[i].y,1250)){rig.g.visible=false;return;}
rig.g.visible=true;
if(_lowDraw&&G3._animF%2===0)return;
_fakeRigU.cls="knight";_fakeRigU.id=i+80;_fakeRigU.moving=false;_fakeRigU.swing=0;_fakeRigU.flash=0;_fakeRigU.walk=0;animCharRig(rig,_fakeRigU,now,1,.4);
});
/* 反王肯恩 */
(function(){
var rig=G3.kingRig;
rig.g.visible=KING.alive&&nearCam(KING.x,KING.y,1400);
if(!rig.g.visible)return;
setPos3(rig.g,KING.x,KING.y,0);
rig.g.rotation.y=Math.atan2(Math.cos(KING.face),Math.sin(KING.face));
_fakeRigU.moving=KING.moving;_fakeRigU.walk=KING.walk;_fakeRigU.swing=KING.swing;_fakeRigU.swingDur=KING.swingDur;_fakeRigU.swingKind="atk";_fakeRigU.swingCombo=2;_fakeRigU.flash=KING.flash;_fakeRigU.cls="prince";_fakeRigU.id=99;animCharRig(rig,_fakeRigU,now,1,.9);
rig.crown.visible=false;
})();
/* 魔女賽尼斯（守南城） */
(function(){
var rig=G3.witchRig;if(!rig)return;
rig.g.visible=WITCH.alive&&nearCam(WITCH.x,WITCH.y,1400);
if(!rig.g.visible)return;
setPos3(rig.g,WITCH.x,WITCH.y,6+Math.sin(now*2.6)*2.2); /* 黑魔法懸浮 */
rig.g.rotation.y=Math.atan2(Math.cos(WITCH.face),Math.sin(WITCH.face));
_fakeRigU.moving=WITCH.moving;_fakeRigU.walk=WITCH.walk;_fakeRigU.swing=WITCH.swing;_fakeRigU.swingDur=WITCH.swingDur;_fakeRigU.swingKind="cast";_fakeRigU.swingCombo=0;_fakeRigU.flash=WITCH.flash;_fakeRigU.cls="mage";_fakeRigU.id=98;animCharRig(rig,_fakeRigU,now,1,.9);
rig.crown.visible=false;
if(!(WITCH.flash>0)){rig.mat.emissive.setHex(0x4c1d95);rig.mat.emissiveIntensity=.5+Math.sin(now*3.4)*.18;} /* 紫色黑魔法光暈 */
})();
/* 🛡️ 線上GM本人巡邏（金光光暈＋光柱＋懸浮） */
(function(){
var rig=G3.gmRig;if(!rig||typeof GM==="undefined")return;
rig.g.visible=nearCam(GM.x,GM.y,1600);
if(!rig.g.visible)return;
setPos3(rig.g,GM.x,GM.y,10+Math.sin(now*2.6)*2.4);
rig.g.rotation.y=Math.atan2(Math.cos(GM.face),Math.sin(GM.face));
_fakeRigU.moving=GM.moving;_fakeRigU.walk=GM.walk;_fakeRigU.swing=0;_fakeRigU.flash=0;_fakeRigU.cls="prince";_fakeRigU.id=97;animCharRig(rig,_fakeRigU,now,1,1);
rig.crown.visible=true;rig.crown.rotation.y=now*1.6;
rig.pGlow.visible=true;rig.pPillar.visible=true;
rig.pGlow.material.color.setHex(0xffd75e);
rig.pGlow.material.opacity=.62+Math.sin(now*3.4)*.16;
rig.pGlow.scale.set(13,13,1);
rig.pPillar.material.opacity=.18+Math.sin(now*3.4)*.05;
if(rig.wingMat)rig.wingMat.color.set(0xffffff);
if(rig.wingL){var _gf=Math.sin(now*5.2)*.4;rig.wingL.rotation.z=_gf;rig.wingR.rotation.z=-_gf;}
if(!(rig._gmEmissive)){rig._gmEmissive=1;}
rig.mat.emissive.setHex(0x8a5a10);rig.mat.emissiveIntensity=.55+Math.sin(now*3.4)*.16;
})();
/* 兩城城牆弓手（站塔樓/城牆）＋城堡警衛（地面追打） */
WALL_GUARDS.forEach(function(gd,i){
var rig=G3.wallGuardRigs[i];
var gfac=guardOwnerFaction(gd);if(gfac<0)gfac=gd.castle?3:4;
if(!rig){rig=makeCharRig(gd.cls,gfac,false);G3.scene.add(rig.g);G3.wallGuardRigs[i]=rig;}
if(rig.cls!==gd.cls||rig.faction!==gfac)setRigGeos(rig,gd.cls,gfac);
rig.g.visible=gd.alive&&nearCam(gd.x,gd.y,1400);
if(!rig.g.visible)return;
setPos3(rig.g,gd.x,gd.y,gd.z||0); /* 弓手站城牆塔樓、警衛在地面 */
rig.g.rotation.y=Math.atan2(Math.cos(gd.face||Math.PI/2),Math.sin(gd.face||Math.PI/2));
_fakeRigU.moving=!!gd.moving;_fakeRigU.walk=gd.walk||0;_fakeRigU.swing=gd.swing||0;_fakeRigU.swingDur=gd.swingDur;_fakeRigU.swingKind="atk";_fakeRigU.swingCombo=gd.swingCombo||0;_fakeRigU.flash=gd.flash;_fakeRigU.cls=gd.cls;_fakeRigU.id=50+i;animCharRig(rig,_fakeRigU,now,1,.55);
if(rig.crown)rig.crown.visible=false;
});
/* 奪冠後六名警衛（3D） */
if(!G3.mercRigs)G3.mercRigs=[];
MERCENARIES.forEach(function(m,i){
var rig=G3.mercRigs[i];
if(!rig){rig=makeCharRig(m.cls,m.faction,false);G3.scene.add(rig.g);G3.mercRigs[i]=rig;}
if(rig.cls!==m.cls||rig.faction!==m.faction)setRigGeos(rig,m.cls,m.faction);
rig.g.visible=m.alive&&nearCam(m.x,m.y,qViewR());
if(!rig.g.visible)return;
setPos3(rig.g,m.x,m.y,0);
rig.g.rotation.y=Math.atan2(Math.cos(m.face),Math.sin(m.face));
animCharRig(rig,m,now,1,.9);
rig.crown.visible=false;
});
for(var _mi=MERCENARIES.length;_mi<G3.mercRigs.length;_mi++)if(G3.mercRigs[_mi])G3.mercRigs[_mi].g.visible=false;
/* 攻城車：一般攻城兩台、大攻城四台 */
SIEGE_CARS.forEach(function(car,i){
  if(!G3.carRigs)G3.carRigs=[];
  var rig=G3.carRigs[i];
  if(!rig){rig=makeSiegeCarRig(car.side);G3.scene.add(rig.g);G3.carRigs[i]=rig;}
  rig.g.visible=nearCam(car.x,car.y,1700);
  if(!rig.g.visible)return;
  setPos3(rig.g,car.x,car.y,0);
  rig.g.rotation.y=Math.atan2(Math.cos(car.face),Math.sin(car.face));
  rig.g.rotation.z=car.alive?0:.5; /* 被擊毀傾倒 */
  rig.inner.position.y=car.moving?Math.abs(Math.sin(car.walk))*.28:0;
  rig.inner.position.z=car.swing>0?Math.sin((1-car.swing/.5)*Math.PI)*1.15:0; /* 撞門前衝 */
  if(rig.mat.emissive){rig.mat.emissive.setHex(car.flash>0?0xffffff:0x000000);
    rig.mat.emissiveIntensity=car.flash>0?.75:0;}
});
/* 十名角色 */
units.forEach(function(u){
var rig=G3.unitRigs[u.id];
if(!rig){rig=makeCharRig(u.cls,u.faction,false);G3.scene.add(rig.g);G3.unitRigs[u.id]=rig;}
if(rig.cls!==u.cls||rig.faction!==u.faction)setRigGeos(rig,u.cls,u.faction);
var hidden=u.stealth>0&&joined&&player&&u.faction!==player.faction&&dist(player,u)>95;
rig.g.visible=u.alive&&nearCam(u.x,u.y,qViewR());
if(!rig.g.visible)return;
setPos3(rig.g,u.x,u.y,u.airH||0); /* 浮空高度 */
rig.g.rotation.y=Math.atan2(Math.cos(u.face),Math.sin(u.face));
var op=hidden?.10:(u.stealth>0?.42:1);
animCharRig(rig,u,now,op,hidden?0:(u.isPlayer?1:.75));
rig.crown.visible=crownHolder===u.faction&&u.cls==="prince";
if(rig.crown.visible){rig.crown.rotation.y=now*2.4;rig.crown.position.y=15.4+Math.sin(now*3)*.45;} /* 金色大皇冠持續旋轉＋上下浮動 */
var ringHex=(u.isPlayer&&joined)?0xffd75e:(FACTIONS[u.faction]._hex||(FACTIONS[u.faction]._hex=parseInt(FACTIONS[u.faction].color.slice(1),16)));
if(rig._ringHex!==ringHex){rig._ringHex=ringHex;rig.ring.material.color.setHex(ringHex);}
/* 顯示玩家發光：自己金色光暈＋光柱＋本體金光呼吸，遠端真人淡藍光暈，一眼找到自己 */
var _isMe=u.isPlayer&&joined,_isHuman=!!u.human&&!u.isPlayer;
rig.pGlow.visible=_isMe||_isHuman;rig.pPillar.visible=_isMe;
if(_isMe){
var _gp=(.6+Math.sin(now*3.6)*.16)*(u.stealth>0?.35:1);
rig.pGlow.material.color.setHex(0xffd75e);rig.pGlow.material.opacity=_gp;
var _gs=11.5+Math.sin(now*3.6)*1.4;rig.pGlow.scale.set(_gs,_gs,1);
rig.pPillar.material.opacity=(.15+Math.sin(now*3.6)*.05)*(u.stealth>0?.35:1);
rig.pPillar.rotation.y=now*1.4;
if(!(u.flash>0)){rig.mat.emissive.setHex(0x8a5a10);rig.mat.emissiveIntensity=.5+Math.sin(now*3.6)*.15;}
var _rp=1.38+Math.sin(now*3.6)*.13;rig.ring.scale.set(_rp,_rp,1);
}else if(_isHuman){
rig.pGlow.material.color.setHex(0x9fd8ff);
rig.pGlow.material.opacity=.38+Math.sin(now*3)*.1;
rig.pGlow.scale.set(9,9,1);
}
});
/* 玩家目標標記 */
var pt=joined&&player&&player.alive?player.target:null;
if(pt&&pt.alive&&nearCam(pt.x,pt.y,1050)){
G3.targetRing.visible=true;
setPos3(G3.targetRing,pt.x,pt.y,1.6);
var ts=1+Math.sin(now*6)*.12;G3.targetRing.scale.set(ts,ts,1);
}else G3.targetRing.visible=false;
/* 怪物＋世界王 */
monsters.forEach(function(m,i){
var rig=G3.monRigs[i];
if(!rig||rig.type!==m.type){
if(rig)G3.scene.remove(rig.g);
rig=makeMonRig(m.type);G3.scene.add(rig.g);G3.monRigs[i]=rig;
}
rig.g.visible=m.alive&&nearCam(m.x,m.y,qViewR());
if(!rig.g.visible)return;
setPos3(rig.g,m.x,m.y,m.airH||0); /* 怪物浮空高度 */
if(rig.px!==undefined){var mdx=m.x-rig.px,mdy=m.y-rig.py;
if(mdx*mdx+mdy*mdy>2.2)rig.faceAng=Math.atan2(mdy,mdx);}
rig.px=m.x;rig.py=m.y;
var face=rig.faceAng!==undefined?rig.faceAng:(m.dir<0?Math.PI:0);
rig.g.rotation.y=Math.atan2(Math.cos(face),Math.sin(face));
var sc=m.isBoss?(m.scale||2)*.86:1;
rig.g.scale.setScalar(sc);
rig.ring.visible=!!m.isBoss;
if(m.isBoss){var rp=1+Math.sin(now*4)*.07;rig.ring.scale.set(rp,rp,1);}
var bob=m.moving?Math.abs(Math.sin(m.walk))*.6:Math.sin(now*2+i)*.14;
rig.inner.position.y=bob;
rig.inner.rotation.x=m.air>0?-((1-Math.max(0,m.air)/(m.airMax||.78))*Math.PI*1.6):m.kd>0?-1.35*Math.min(1,m.kd/.45):m.moving?.07:0; /* 怪物浮空翻滾/擊倒倒地 */
rig.inner.rotation.z=m.moving?Math.sin(m.walk)*.045:0;
if(m.swing>0)rig.inner.rotation.x+=Math.sin((1-Math.max(0,m.swing)/(m.swingDur||.2))*Math.PI)*.34;
if(rig.wingL){
var flap=Math.sin(now*7+i)*.55;
rig.wingL.rotation.z=flap;rig.wingR.rotation.z=-flap;
}
if(rig.glow)rig.glow.visible=QUALITY.tier<2;
rig.mat.emissive.setHex(m.flash>0?0xffffff:0x000000);
rig.mat.emissiveIntensity=m.flash>0?.8:0;
});
syncProjectiles3(now);
syncFx3(now);
syncScorchShells3(now);
syncParticles3();
syncDrops3(now);
/* 奪冠光束 */
var channelPrince=null;
units.forEach(function(u){if(u.cls==="prince"&&u.alive&&u.channel>0)channelPrince=u;});
if(channelPrince){
var pos=G3.channelBeam.geometry.attributes.position;
pos.setXYZ(0,(channelPrince.x-CX)*S3,8,(channelPrince.y-CY)*S3);
pos.setXYZ(1,(CROWN.x-CX)*S3,11,(CROWN.y-CY)*S3);
pos.needsUpdate=true;G3.channelBeam.visible=true;
}else G3.channelBeam.visible=false;
G3._shF=(G3._shF||0)+1;if(QUALITY.tier<=1&&!QUALITY.mobile&&G3._shF%(QUALITY.tier===0?5:8)===0)G3.renderer.shadowMap.needsUpdate=true; /* 陰影隔幀拉長不LAG */ /* 真實陰影隔幀更新：高畫質每2幀、中畫質每3幀（不卡頓） */
G3.renderer.render(G3.scene,G3.camera);
G3._labF=(G3._labF||0)+1;
if(!((QUALITY.tier>=2||(typeof LAGGOV!=="undefined"&&LAGGOV.level>=2)||(typeof PERF!=="undefined"&&PERF.frames>45&&PERF.frameEma>24))&&G3._labF%2===0))drawLabels3(now); /* 慢幀名牌隔幀畫，CPU留給戰鬥 */ /* 正常遊戲修復：手機名牌隔幀畫 */ /* 修進場卡住：省電畫質名牌隔幀畫，CPU留給移動戰鬥 */
}
function syncGate3(gate,broken,dt){
var target=broken?1:0;
gate.open+=(target-gate.open)*Math.min(1,dt*2.6);
if(Math.abs(target-gate.open)<.01)gate.open=target;
gate.doors.forEach(function(d){
d.pivot.rotation.y=(d.baseRot||0)-d.side*gate.open*1.92;
d.pivot.rotation.z=d.side*gate.open*.06;
});
gate.rubble.visible=gate.open>.55;
}
function syncProjectiles3(now){
G3.projPool.forEach(function(p,i){
var pr=projectiles[i];
  if(!pr||pr.delay>0||!nearCam(pr.x,pr.y,1350)){p.g.visible=false;return;}
p.g.visible=true;
setPos3(p.g,pr.x,pr.y,58);
var isArrow=pr.kind==="arrow"||pr.kind==="tower";
p.arrow.visible=isArrow;p.orb.visible=!isArrow;p.spr.visible=true;
var col=pr.kind==="bolt"?0x67e8f9:pr.kind==="bigfire"?0xff6a2a:isArrow?0xfde68a:0x9a5a24;
p.orb.material.color.set(col);p.spr.material.color.set(col);
var s=pr.kind==="bigfire"?2.4:pr.kind==="bolt"?1.05:1.3;
p.orb.scale.setScalar(s*(1+Math.sin(now*22+i)*.16));
p.spr.scale.set(8.2*s,8.2*s,1);
if(isArrow){
var ang=Math.atan2(pr.vy,pr.vx);
p.g.rotation.y=Math.atan2(Math.cos(ang),Math.sin(ang));
}
});
}
function syncFx3(now){
G3.fxPool.forEach(function(f,i){
var e=effects[i];
f.ring.visible=f.circle.visible=f.pillar.visible=f.slash.visible=f.bolt.visible=false;
if(f.disc)f.disc.visible=f.ball.visible=f.core.visible=false;
if(!e)return;
var pr=e.t/e.life;
if(e.type==="ring"&&nearCam(e.x,e.y,1900)){
f.ring.visible=true;
setPos3(f.ring,e.x,e.y,2.2);
var r=Math.max(.4,(12+e.r*pr)*S3);
f.ring.scale.set(r,r,1);
f.ring.material.color.set(e.color);
f.ring.material.opacity=(1-pr)*.95;
}else if(e.type==="circle"&&nearCam(e.x,e.y,1900)){
f.circle.visible=true;
setPos3(f.circle,e.x,e.y,2.0);
var cr=e.r*S3*1.18;
f.circle.scale.set(cr,cr,1);
f.circle.rotation.z=now*1.3*(e.spin||1);
f.circle.material.color.set(e.color);
f.circle.material.opacity=Math.sin(Math.min(1,pr)*Math.PI)*.95;
}else if(e.type==="pillar"&&nearCam(e.x,e.y,1900)){
f.pillar.visible=true;
setPos3(f.pillar,e.x,e.y,210);
f.pillar.material.color.set(e.color);
f.pillar.material.opacity=Math.sin(Math.min(1,pr)*Math.PI)*.62;
var ps2=1+Math.sin(now*9+i)*.14;f.pillar.scale.set(ps2,1,ps2);
f.pillar.rotation.y=now*2.4;
}else if(e.type==="slash"&&nearCam(e.x,e.y,1900)){
f.slash.visible=true;
setPos3(f.slash,e.x,e.y,62);
f.slash.rotation.set(0,Math.atan2(Math.cos(e.face),Math.sin(e.face)),
1.9-pr*2.3-(e.trail||0)*.3);
var ss2=1.15-(e.trail||0)*.13;f.slash.scale.set(ss2,ss2,ss2); /* 刀光殘像由大到小 */
f.slash.material.color.set(e.color);
f.slash.material.opacity=(1-pr)*(.95-(e.trail||0)*.28);
}else if(e.type==="flash"&&f.disc&&nearCam(e.x,e.y,2100)){
f.disc.visible=true;
setPos3(f.disc,e.x,e.y,2.6);
var fr=Math.max(.4,e.r*(.35+.65*pr)*S3);
f.disc.scale.set(fr,fr,1);
f.disc.material.color.set(e.color);
f.disc.material.opacity=(1-pr)*(1-pr)*.85;
}else if(e.type==="fireball"&&f.ball&&nearCam(e.x,e.y,2100)){
var grow=Math.sin(Math.min(1,pr*1.15)*Math.PI*.62); /* 火球先膨脹再消散 */
var bs=e.r*S3*(.35+.75*grow);
f.ball.visible=true;f.core.visible=true;
setPos3(f.ball,e.x,e.y,46+pr*120);setPos3(f.core,e.x,e.y,46+pr*120);
f.ball.scale.set(bs,bs*.92,1);
f.core.scale.set(bs*.46,bs*.42,1);
f.ball.material.color.set(e.color);
f.ball.material.opacity=(1-pr)*.92;
f.core.material.opacity=(1-pr)*.95;
}else if(e.type==="bolt"&&e.pts.length&&nearCam(e.pts[0].x,e.pts[0].y,2000)){
f.bolt.visible=true;
var pos=f.bolt.geometry.attributes.position;
for(var j=0;j<8;j++){
var pt=e.pts[Math.min(j,e.pts.length-1)];
pos.setXYZ(j,(pt.x-CX)*S3,(pt.z||58)*S3,(pt.y-CY)*S3);
}
pos.needsUpdate=true;
f.bolt.material.color.set(e.color||0xa5f3fc);
f.bolt.material.opacity=1-pr;
}
});
}
function syncScorchShells3(now){ /* 焦土彈坑＋投石火球（3D） */
if(G3.scorchPool)G3.scorchPool.forEach(function(m,i){
var sc=scorchMarks[i];
if(!sc||!nearCam(sc.x,sc.y,1900)){m.visible=false;return;}
m.visible=true;
setPos3(m,sc.x,sc.y,1.8);
var sr=sc.r*S3;
m.scale.set(sr,sr*.82,1);
m.rotation.z=sc.seed;
var fade=sc.t>sc.life-6?(sc.life-sc.t)/6:1;
m.material.opacity=.58*Math.min(1,sc.t*3)*fade;
});
if(G3.shellPool)G3.shellPool.forEach(function(sp2,i){
var sh=shells[i];
if(!sh||!nearCam(sh.x,sh.y,2200)){sp2.ball.visible=false;sp2.core.visible=false;return;}
sp2.ball.visible=true;sp2.core.visible=true;
setPos3(sp2.ball,sh.x,sh.y,sh.z);setPos3(sp2.core,sh.x,sh.y,sh.z);
var puls=1+Math.sin(now*24+i*2)*.18;
sp2.ball.scale.set(9.5*puls,9.5*puls,1);
sp2.core.scale.set(4.8*puls,4.8*puls,1);
});
}
var tmpCol3=null;
function syncParticlePool(pool,n){
pool.pts.geometry.setDrawRange(0,n);
if(n>0||pool._was>0){pool.pts.geometry.attributes.position.needsUpdate=true;
pool.pts.geometry.attributes.color.needsUpdate=true;}
pool._was=n;pool.pts.visible=n>0;
}
function syncParticles3(){
if(!tmpCol3)tmpCol3=new THREE.Color();
var gi=0,si=0;
for(var i=0;i<particles.length;i++){
var p=particles[i];
if(!nearCam(p.x,p.y,qViewR()))continue;
var isSmoke=p.smoke;
var pool=isSmoke?G3.pSmoke:G3.pGlow;
var idx=isSmoke?si:gi;
if(idx>=pool.cap)continue;
pool.pos[idx*3]=(p.x-CX)*S3;
pool.pos[idx*3+1]=Math.max(.4,(p.z||0)*S3);
pool.pos[idx*3+2]=(p.y-CY)*S3;
if(p._cs!==p.color){p._cs=p.color; /* 顏色解析一次就快取，不每幀重解析字串（不卡頓） */
try{tmpCol3.set(p.color);}catch(e){tmpCol3.set(0xffffff);}
p._cr=tmpCol3.r;p._cg=tmpCol3.g;p._cb=tmpCol3.b;}
var fade=1-p.t/p.life;
pool.col[idx*3]=p._cr*fade;pool.col[idx*3+1]=p._cg*fade;pool.col[idx*3+2]=p._cb*fade;
if(isSmoke)si++;else gi++;
}
syncParticlePool(G3.pGlow,gi);syncParticlePool(G3.pSmoke,si);
G3.pGlow.pts.material.size=QUALITY.tier>=2?2.2:3.1;
G3.pSmoke.pts.material.size=QUALITY.tier>=2?7:9.5;
}
function syncDrops3(now){
G3.dropPool.forEach(function(d,i){
var drop=drops[i];
if(!drop||!nearCam(drop.x,drop.y,1350)){d.g.visible=false;return;}
d.g.visible=true;
setPos3(d.g,drop.x,drop.y,0);
var q=QUALITIES[drop.item.quality];
d.gem.material.color.set(q.color);d.beam.material.color.set(q.color);d.ring.material.color.set(q.color);
d.gem.rotation.y=now*2.6+i;
d.gem.position.y=2.6+Math.sin(now*3.4+i*1.7)*.55;
var s=drop.item.quality>=5?1.55:1;
d.gem.scale.setScalar(s);
d.beam.material.opacity=drop.item.quality>=5?.5:.26;
});
G3.coinPool.forEach(function(coin,i){
var c=coinDrops[i];
if(!c||!nearCam(c.x,c.y,1350)){coin.visible=false;return;}
coin.visible=true;
setPos3(coin,c.x,c.y,26+Math.sin(now*7+i)*4);
coin.rotation.y=now*6+i;
});
}
/* ---- 疊加層名牌/血條/飄字（投影到螢幕） ---- */
var _txtCache=(typeof Map!=="undefined")?new Map():null;
function drawCachedText(text,x,y,font,color,stroke){ /* 🌐 MDN canvas 優化：名牌文字先畫進離屏快取、每幀只 drawImage，不再逐幀 strokeText+fillText（30人名牌是卡片延遲大戶） */
  if(!_txtCache){ctx.font=font;if(stroke){ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=2.6;ctx.strokeText(text,x,y);}ctx.fillStyle=color;ctx.fillText(text,x,y);return;}
  if(/\d{2,}\s*\/\s*\d+/.test(text)){ctx.font=font;ctx.textAlign="center";if(stroke){ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=2.6;ctx.lineJoin="round";ctx.strokeText(text,x,y);}ctx.fillStyle=color;ctx.fillText(text,x,y);return;} /* 血量數字一直變：直接畫不污染快取 */
  var key=font+"|"+color+"|"+(stroke?1:0)+"|"+text,sp=_txtCache.get(key);
  if(!sp){
    var size=parseFloat((font.match(/([0-9.]+)px/)||[0,13])[1])||13,SS=2;
    var m=document.createElement("canvas").getContext("2d");m.font=font;
    var w=Math.ceil(m.measureText(text).width)+10,h=Math.ceil(size*1.9);
    var cv=document.createElement("canvas");cv.width=w*SS;cv.height=h*SS;
    var c=cv.getContext("2d");c.scale(SS,SS);c.font=font;c.textAlign="center";c.textBaseline="alphabetic";
    if(stroke){c.strokeStyle="rgba(0,0,0,.88)";c.lineWidth=2.6;c.lineJoin="round";c.strokeText(text,w/2,size*1.32);}
    c.fillStyle=color;c.fillText(text,w/2,size*1.32);
    sp={cv:cv,w:w,h:h,base:size*1.32};
    if(_txtCache.size>420){var _it=_txtCache.keys();for(var _di=0;_di<120;_di++){var _dk=_it.next();if(_dk.done)break;_txtCache.delete(_dk.value);}} /* 只淘汰最舊120筆，不整批清除重建造成頓挫 */
    _txtCache.set(key,sp);
  }
  ctx.drawImage(sp.cv,Math.round(x-sp.w/2),Math.round(y-sp.base),sp.w,sp.h); /* 整數座標避免次像素重採樣（MDN） */
}
var _buffStripCache=(typeof Map!=="undefined")?new Map():null;
function drawBuffStrip(u,cx,top,scale){ /* 十種BUFF圖示條離屏快取：同組合只畫一次、每幀貼圖（名牌文字繪製是LAG來源之一） */
  var mask=buffMask(u)&1023;if(!mask)return;
  var n=0;for(var i=0;i<10;i++)if(mask&(1<<i))n++;
  var qs=Math.max(.5,Math.round(scale*20)/20);
  var cell=18*qs,h=16*qs,w=n*cell;
  var key=mask+"|"+qs,sp=_buffStripCache?_buffStripCache.get(key):null;
  if(!sp){
    var SS=2,cv=document.createElement("canvas");
    cv.width=Math.ceil((w+6*qs)*SS);cv.height=Math.ceil((h+4*qs)*SS);
    var c=cv.getContext("2d");c.scale(SS,SS);
    c.fillStyle="rgba(10,10,16,.78)";rrPath(c,0,0,w+6*qs,h+4*qs,8*qs);c.fill();
    c.strokeStyle="rgba(216,178,90,.8)";c.lineWidth=1.3*qs;rrPath(c,.7*qs,.7*qs,w+4.6*qs,h+2.6*qs,8*qs);c.stroke();
    c.font=(11.5*qs)+"px sans-serif";c.textAlign="center";c.textBaseline="middle";
    var idx=0;
    for(var j=0;j<10;j++)if(mask&(1<<j)){c.fillText(BUFF_DEFS[j].ic,3*qs+(idx+.5)*cell,2*qs+h/2);idx++;}
    sp={cv:cv,w:w+6*qs,h:h+4*qs};
    if(_buffStripCache){if(_buffStripCache.size>160){var _it=_buffStripCache.keys();
      for(var _di=0;_di<40;_di++){var _dk=_it.next();if(_dk.done)break;_buffStripCache.delete(_dk.value);}}
      _buffStripCache.set(key,sp);}
  }
  ctx.drawImage(sp.cv,Math.round(cx-sp.w*scale/qs/2),Math.round(top-2*scale),sp.w*scale/qs,sp.h*scale/qs);
}
function bubbleTextWidth(u,font){ /* 泡泡寬度快取：同一句話不每幀 measureText */
  var key=font+"|"+u.bubble;
  if(u._bubKey!==key){u._bubKey=key;ctx.font=font;u._bubW=ctx.measureText(u.bubble).width;}
  return u._bubW;
}
function drawLabels3(now){
var lowLab=QUALITY.tier>=3||(typeof LAGGOV!=="undefined"&&LAGGOV.level>=3); /* 修進場卡住：省電/L3只畫角色/怪物/城門/王冠等關鍵名牌，地名/NPC/警衛/傭兵名牌暫停 */
ctx.clearRect(0,0,innerWidth,innerHeight);
ctx.textAlign="center";
var lastFont="";
function label(x,y,z,text,color,size,weight){
var p=project3(x,y,z);if(!p)return null;
var f=(weight||"900")+" "+size+"px 'Noto Sans TC',sans-serif";
drawCachedText(text,p.x,p.y,f,color,QUALITY.tier<2); /* 離屏快取貼圖，低畫質不描邊 */
return p;
}
function bar(x,y,z,w,frac,fill,h){
var p=project3(x,y,z);if(!p)return;
h=h||6;
ctx.fillStyle="rgba(0,0,0,.72)";rrPath(ctx,p.x-w/2-1,p.y-1,w+2,h+2,3);ctx.fill();
ctx.fillStyle="#450a0a";rrPath(ctx,p.x-w/2,p.y,w,h,2);ctx.fill();
if(frac>0){ctx.fillStyle=fill;rrPath(ctx,p.x-w/2,p.y,Math.max(4,w*clamp(frac,0,1)),h,2);ctx.fill();}
}
/* 村莊/亞丁城鎮/獵場地名 */
if(!lowLab)ALL_SAFE.forEach(function(v,vi){
if(!nearCam(v.x,v.y,1500))return; /* 10村地名只顯示附近，不重疊不卡頓 */
label(v.x,v.y-v.ry-30,150,(v.main?"🏰 ":"")+v.name+(v.main?"（買盟屋後攻城復活）":" · 安全區"),
v.main?"#ffe9a8":FACTIONS[vi].color,v.main?17:15);
});
if(isHuntPhase()&&!lowLab)HUNT_ZONES.forEach(function(z){
if(!nearCam(z.x,z.y,1400))return;
label(z.x,z.y-z.r*.7,60,"🐺 "+z.name,"#cfe8a8",12.5,"700");
});
/* 兩座城標籤＋雙城對戰守護塔血量 */
if(nearCam(CX,CASTLE.y+CASTLE.h/2,2600))
label(CX,CASTLE.y+120,300,dualActive()?"👑 北城·亞丁城 "+Math.ceil(DUAL.hp[0]/DUAL.maxHp*100)+"%（"+dualSideNames(0)+"）":"👑 北城·亞丁城","#ffe9a8",16);
if(dualActive()&&nearCam(CX,CASTLE.y+CASTLE.h/2,2600))bar(CX,CASTLE.y+120,278,170,DUAL.hp[0]/DUAL.maxHp,"#b87714",8);
if(nearCam(CX,CASTLE2.y+CASTLE2.h/2,2600))
label(CX,CASTLE2.y+CASTLE2.h-120,300,dualActive()?"🔮 南城·艾爾摩城 "+Math.ceil(DUAL.hp[1]/DUAL.maxHp*100)+"%（"+dualSideNames(1)+"）":"🔮 南城·艾爾摩城","#e9d5ff",16);
if(dualActive()&&nearCam(CX,CASTLE2.y+CASTLE2.h/2,2600))bar(CX,CASTLE2.y+CASTLE2.h-120,278,170,DUAL.hp[1]/DUAL.maxHp,"#7c3aed",8);
/* 城門/內城門血條 */
if(phase===2){
GATE_OBJS.concat(INNER_OBJS).concat(SOUTH_GATES).forEach(function(o){ /* 北城亞丁城三門＋南城艾爾摩城三門各自血條 */
  if(!nearCam(o.x,o.y,2400))return;
  label(o.x,o.y,168,o.broken?"💥 "+o.name+"已攻破":"🏰 "+o.name+" "+Math.ceil(Math.max(0,o.hp)/o.maxHp*100)+"%",
    o.broken?"#2e7a44":"#fca5a5",15);
  if(!o.broken)bar(o.x,o.y,150,150,o.hp/o.maxHp,o.inner?"#b87714":"#b01e24",8);
});
if(nearCam(THRONE.x,THRONE.y,2400))
label(CROWN.x,CROWN.y-120,230,crownDropped?"👑 皇冠已掉落中庭 · 可奪":"🗼 中庭守護塔 · 打破掉皇冠可奪","#ffe9a8",15);
if(nearCam(GUARD_TOWER.x,GUARD_TOWER.y,2600)){
label(GUARD_TOWER.x,GUARD_TOWER.y,468,crownDropped?"💥 亞丁城守護塔已倒下 · 王冠掉落":
"🗼 亞丁城守護塔 "+Math.ceil(Math.max(0,towerHp)/TOWER_MAX*100)+"%（打破掉王冠）",
crownDropped?"#4ade80":"#fde68a",15);
if(!crownDropped)bar(GUARD_TOWER.x,GUARD_TOWER.y,448,170,towerHp/TOWER_MAX,"#a21caf",8);
}
if(nearCam(CASTLE2_KEEP.x,CASTLE2_KEEP.y,2600)){
label(CASTLE2_KEEP.x,CASTLE2_KEEP.y,468,southCrownDropped?"💥 艾爾摩城守護塔已倒下 · 王冠掉落":
"🗼 艾爾摩城守護塔 "+Math.ceil(Math.max(0,southTowerHp)/SOUTH_TOWER_MAX*100)+"%（打破掉王冠）",
southCrownDropped?"#4ade80":"#e9d5ff",15);
if(!southCrownDropped)bar(CASTLE2_KEEP.x,CASTLE2_KEEP.y,448,170,southTowerHp/SOUTH_TOWER_MAX,"#7c3aed",8);
}
}
/* 攻城車名牌血條 */
SIEGE_CARS.forEach(function(car){
  if(!nearCam(car.x,car.y,2000))return;
  label(car.x,car.y,205,car.alive?"🏰 "+car.name+" "+Math.ceil(car.hp/car.maxHp*100)+"%":"💥 "+car.name+"已擊毀",
    car.alive?"#ffd75e":"#fca5a5",14);
  if(car.alive)bar(car.x,car.y,186,110,car.hp/car.maxHp,"#b87714",7);
});
/* 商店 NPC */
if(!lowLab)SHOP_NPCS.forEach(function(n){
if(!nearCam(n.x,n.y,1100))return;
label(n.x,n.y,150,n.label,"#ffe9a8",13);
label(n.x,n.y,128,n.sub,"#e8dcc0",10.5,"700");
});
/* 🛡️ 線上GM名牌＋泡泡 */
if(typeof GM!=="undefined"&&nearCam(GM.x,GM.y,1600)){
label(GM.x,GM.y,205,"🛡️ 線上GM · 巡邏守護中","#ffd75e",15);
if(GM.bubbleT>0&&GM.bubble)label(GM.x,GM.y,232,GM.bubble,"#fff7dd",12.5,"700");
}
/* 主村盟屋不顯示任何血盟圖示/名牌（八間都不畫字，不頓） */
/* 反王肯恩＋警衛 */
if(KING.alive&&nearCam(KING.x,KING.y,1400)){
label(KING.x,KING.y,215,"反王肯恩","#ffd75e",15); /* 電腦只顯示名字：不顯示血量%與血條 */
}
if(WITCH.alive&&nearCam(WITCH.x,WITCH.y,1400)){
label(WITCH.x,WITCH.y,205,"魔女賽尼斯","#e9d5ff",14); /* 電腦只顯示名字 */
}
if(!lowLab)WALL_GUARDS.forEach(function(gd){
if(!gd.alive||!nearCam(gd.x,gd.y,1700))return;
label(gd.x,gd.y,(gd.z||0)+152,gd.name,gd.castle?"#e9d5ff":"#fca5a5",11.5,"700"); /* 電腦只顯示名字 */
});
/* 奪城血盟傭兵名牌 */
if(!lowLab)MERCENARIES.forEach(function(m){
if(!m.alive||!nearCam(m.x,m.y,1200))return;
label(m.x,m.y,168,m.name,"#ffe9a8",12,"700"); /* 電腦只顯示名字：奪冠警衛只留名字 */
});
/* 怪物 */
monsters.forEach(function(m){
if(!m.alive||!nearCam(m.x,m.y,m.isBoss?2300:1400))return;
if(m.isBoss){
label(m.x,m.y,300,"🌌 "+m.name+" Lv."+m.lv,"#7a3a8a",17);
bar(m.x,m.y,278,190,m.hp/m.maxHp,"#d946ef",10);
}else if(m.hp<m.maxHp||nearCam(m.x,m.y,900)){
label(m.x,m.y,138,m.name+" Lv."+m.lv,"#e8dcc0",11,"700");
bar(m.x,m.y,124,54,m.hp/m.maxHp,"#b01e24",5);
}
});
/* 掉落裝備 */
drops.forEach(function(d){
if(!nearCam(d.x,d.y,1500))return;
if(lowLab&&d.item.quality<5)return; /* L3只標神話掉落 */
var q=QUALITIES[d.item.quality];
label(d.x,d.y,105,d.item.icon+""+d.item.name,q.color,d.item.quality>=5?14:11.5);
});
/* 角色名牌 */
lastFont="";
units.forEach(function(u){
if(!u.alive||!nearCam(u.x,u.y,1050))return;
var hidden=u.stealth>0&&joined&&player&&u.faction!==player.faction&&dist(player,u)>95;
if(hidden)return;
var f=FACTIONS[u.faction];
var p=project3(u.x,u.y,150);if(!p)return;
var w=u.isPlayer?86:74;
var showBar=false; /* 電腦只顯示名字不顯示BUFF；玩家血條只顯示左上（頭上只留名字，不畫血條/魔條/BUFF/狀態圖示/血盟色點） */
var barOff=showBar?0:12; /* 無血條時名字下移貼近角色，不留空位 */
if(showBar){ /* 血盟色點＋血條/魔條（只有玩家/真人） */
ctx.fillStyle=f.color;ctx.strokeStyle="rgba(0,0,0,.75)";ctx.lineWidth=1.4;
ctx.beginPath();ctx.arc(p.x-w/2-11,p.y+4,8.5,0,7);ctx.fill();ctx.stroke();
ctx.fillStyle="rgba(255,255,255,.92)";
ctx.beginPath();ctx.arc(p.x-w/2-11,p.y+4,3.2,0,7);ctx.fill();
}
if(showBar){
ctx.fillStyle="rgba(0,0,0,.74)";rrPath(ctx,p.x-w/2-1.5,p.y-1.5,w+3,15,4);ctx.fill();
ctx.fillStyle="#7f1d1d";rrPath(ctx,p.x-w/2,p.y,w,7.5,3);ctx.fill();
if(u.hp>0){ctx.fillStyle=u.hp/u.maxHp>.32?"#b01e24":"#f97316";
rrPath(ctx,p.x-w/2,p.y,Math.max(5,w*clamp(u.hp/u.maxHp,0,1)),7.5,3);ctx.fill();}
ctx.fillStyle="#172554";rrPath(ctx,p.x-w/2,p.y+9,w,4.2,2);ctx.fill();
if(u.mp>0){ctx.fillStyle="#2e5e8a";
rrPath(ctx,p.x-w/2,p.y+9,Math.max(4,w*clamp(u.mp/u.maxMp,0,1)),4.2,2);ctx.fill();}
}
var nameKey=u.level+"|"+(u.rebirth||0)+"|"+(u.loop||0)+"|"+u.name+"|"+((u.isPlayer||u.human)?1:0)+"|"+vipTag(u);
if(u._nameKey!==nameKey){u._nameKey=nameKey; /* 名牌字串快取，不每幀重組；電腦只顯示名字（無等級/稱號） */
  u._nameTxt=(u.isPlayer||u.human)?(vipTag(u)+progLabel(u)+" "+u.name+"（真人）"):u.name;}
var name=u._nameTxt;
drawCachedText(name,p.x,p.y-7+barOff,(u.cls==="prince"||u.isPlayer?"900 15px":"700 13px")+" 'Noto Sans TC',sans-serif",
(u.isPlayer||u.human)?"#ffe9a8":(player&&joined&&(u.faction===player.faction||dualAllyF(player.faction,u.faction)))?"#bfdbfe":"#fca5a5",
QUALITY.tier<2||u.isPlayer||u.human||u.cls==="prince"); /* 名牌離屏快取：10人不再逐幀描字 */
if(showBar&&u.cls==="prince"){ /* 君主標記只給真人君主；電腦君主只顯示名字 */
var cy2=p.y-26+barOff;
if(crownHolder===u.faction){
  var crownSpin=Math.cos(now*2.4),crownW=17*Math.max(.28,Math.abs(crownSpin)),crownY=cy2-8+Math.sin(now*3)*2;
  ctx.fillStyle="#ffd75e";ctx.strokeStyle="rgba(90,58,0,.9)";ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(p.x-crownW,crownY+8);ctx.lineTo(p.x-crownW,crownY-7);
  ctx.lineTo(p.x-crownW*.45,crownY+1);ctx.lineTo(p.x,crownY-13);
  ctx.lineTo(p.x+crownW*.45,crownY+1);ctx.lineTo(p.x+crownW,crownY-7);
  ctx.lineTo(p.x+crownW,crownY+8);ctx.closePath();ctx.fill();ctx.stroke(); /* 名牌上方金色大皇冠旋轉 */
}else{
  ctx.fillStyle="#e8dcc0";ctx.strokeStyle="rgba(0,0,0,.7)";ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(p.x,cy2-7);ctx.lineTo(p.x+6,cy2);ctx.lineTo(p.x,cy2+7);ctx.lineTo(p.x-6,cy2);
  ctx.closePath();ctx.fill();ctx.stroke();
}
}else if(showBar&&player&&joined&&u.faction!==player.faction&&!inSafe(u.x,u.y)){
ctx.fillStyle="#b01e24";
var my=p.y-24+barOff+Math.sin(now*5+u.id)*2;
ctx.beginPath();ctx.moveTo(p.x-6,my);ctx.lineTo(p.x+6,my);ctx.lineTo(p.x,my+8);ctx.closePath();ctx.fill();
}
if(u.isPlayer&&joined){
ctx.fillStyle="#ffffff";
var py=p.y-36+Math.sin(now*6)*3;
ctx.beginPath();ctx.moveTo(p.x-8,py);ctx.lineTo(p.x+8,py);ctx.lineTo(p.x,py+10);ctx.closePath();ctx.fill();
ctx.strokeStyle="rgba(0,0,0,.6)";ctx.lineWidth=1.4;ctx.stroke();
}
if(u.bubbleT>0&&u.bubble){ /* 一般話＝白色泡泡黑字；世界／血盟喊話＝深色泡泡 */
var gen=u.bubbleKind==="general";
var bubFont=(gen?"700 12.5px":"700 12px")+" 'Noto Sans TC',sans-serif";
var bw=Math.min(220,bubbleTextWidth(u,bubFont)+20);
var bx2=p.x-bw/2,by2=p.y-60+barOff;
ctx.fillStyle=gen?"rgba(255,255,255,.96)":"rgba(12,10,14,.86)";rrPath(ctx,bx2,by2,bw,22,10);ctx.fill();
ctx.strokeStyle=gen?"rgba(30,30,30,.6)":f.color;ctx.lineWidth=1.5;rrPath(ctx,bx2,by2,bw,22,10);ctx.stroke();
ctx.beginPath();ctx.moveTo(p.x-5,by2+22);ctx.lineTo(p.x+5,by2+22);ctx.lineTo(p.x,by2+29);ctx.closePath();
ctx.fillStyle=gen?"rgba(255,255,255,.96)":"rgba(12,10,14,.86)";ctx.fill();
if(bubbleTextWidth(u,bubFont)<=bw-12)drawCachedText(u.bubble,p.x,by2+15.5,bubFont,gen?"#191919":"#fff7dd",false);
else{ctx.font=bubFont;ctx.fillStyle=gen?"#191919":"#fff7dd";ctx.fillText(u.bubble,p.x,by2+15.5,bw-12);}
}
if(showBar){ /* 狀態圖示與BUFF條只顯示玩家/真人；電腦只顯示名字 */
if(u.fleeing)drawCachedText("💨",p.x+26,p.y-24+barOff,"16px sans-serif","#ffffff",false);
if(u.stun>0)drawCachedText("💫",p.x+24,p.y-10+barOff,"17px sans-serif","#ffffff",false);
if(u.poisonT>0)drawCachedText("☠️",p.x-24,p.y-10+barOff,"15px sans-serif","#ffffff",false);
drawBuffStrip(u,p.x,p.y+16,1);
}
});
/* 飄字 */
floaters.forEach(function(fl){
if(!nearCam(fl.x,fl.y,1250))return;
var p=project3(fl.x,fl.y,165+(fl.dy||0)+fl.t*46);if(!p)return;
ctx.globalAlpha=1-fl.t/.95;
ctx.font="900 "+Math.round(fl.size*1.18)+"px 'Noto Sans TC',sans-serif";
if(QUALITY.tier<2&&floaters.length<=24&&!(typeof LAGGOV!=="undefined"&&LAGGOV.level>=1)){ctx.strokeStyle="rgba(0,0,0,.82)";ctx.lineWidth=2.6;
ctx.strokeText(fl.text,p.x,p.y);} /* 低畫質飄字不描邊，省文字繪製 */
ctx.fillStyle=fl.color;ctx.fillText(fl.text,p.x,p.y);
});
ctx.globalAlpha=1;
}
/* 3D 場景延遲建立：先讓大廳能進、能點，進場後空閒時才建場景，避免一開頁就卡住黑畫面 */
window.__ensure3D=function(){
  if(window.__SIMPLE_MODE){G3._initTried=true;return;} /* 簡約版：不下載3D引擎(848KB)、不建3D場景，直接2D畫面玩 */
  if(G3.ready||G3._initTried)return;
  if(typeof joined!=="undefined"&&!joined){setTimeout(window.__ensure3D,1200);return;} /* 修登入卡住：選血盟/選職業期間絕不同步建立整個3D場景凍住點按；大廳背景先用2D，正式進場後才建3D */
  if(typeof THREE==="undefined"){ /* 修登入卡住：3D引擎進場後才下載（登入/選角零負擔），載好自動建場景；載不到退2D不黑屏 */
    if(!G3._threeLoading){G3._threeLoading=true;
      lazyScript("assets/three.min.js").then(function(){G3._threeLoading=false;window.__ensure3D();})
        .catch(function(){G3._threeLoading=false;G3._initTried=true;});}
    return;
  }
  if(!G3._idleDone&&window.requestIdleCallback){G3._idleDone=true;requestIdleCallback(function(){window.__ensure3D();},{timeout:6000});return;} /* 進場後等瀏覽器空閒才分片建3D場景，不凍住剛進場的點按與HUD */
  G3._initTried=true;
  try{var _p3=init3D();if(_p3&&_p3.then)_p3.then(function(){if(G3.ready)resize();}).catch(function(){G3.ready=false;G3._building=false;});}catch(e){G3.ready=false;G3._building=false;}
};
if(window.__SIMPLE_MODE)G3._initTried=true; /* 簡約版：大廳背景直接2D，不等3D載入提示 */
if(window.__introClosed)setTimeout(window.__ensure3D,600);
else setTimeout(window.__ensure3D,7000); /* 開場自動進入後由 __onIntroClose 提前觸發；這是保底 */

function draw(){ /* 3D 為主；WebGL 不可用/等待太久退回 2D，永遠不黑屏 */
if(G3&&G3.ready){try{draw3D();return;}catch(e){G3.ready=false;G3._initTried=true;}}
if(G3&&!G3._initTried){ /* 等 3D 建立中：明亮天空＋載入提示（不是黑畫面）；等超過2.5秒直接用2D畫面玩 */
  if(!G3._waitSince)G3._waitSince=performance.now();
  if(performance.now()-G3._waitSince>2500){draw2D();return;} /* 大廳等3D逾時先用2D背景，但不封死3D：進場後 __ensure3D 仍會建立 */
  if(skyCache)ctx.drawImage(skyCache,0,0,VIEW.w,VIEW.h);
  else{var _g=ctx.createLinearGradient(0,0,0,VIEW.h);
    _g.addColorStop(0,"#3e4e5a");_g.addColorStop(.55,"#4a5866");_g.addColorStop(1,"#2a0d12");
    ctx.fillStyle=_g;ctx.fillRect(0,0,VIEW.w,VIEW.h);}
  ctx.fillStyle="#ffe9a8";ctx.font="900 17px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
  ctx.fillText("⚔️ 戰場載入中…",VIEW.w/2,VIEW.h/2);
  return;
}
draw2D();
}

function draw2D(){ /* 原本 2D 等角畫面（WebGL 不可用時的備援） */
  var W=VIEW.w||innerWidth,H=VIEW.h||innerHeight,zoom=zoomF(),now=performance.now()/1000;
  drawNow=now;spriteBuilds=0;
  if(skyCache)ctx.drawImage(skyCache,0,0,W,H); /* 夜空快取貼圖 */
  else{ctx.fillStyle="#0d1220";ctx.fillRect(0,0,W,H);}
  ctx.save();
  ctx.translate(W/2,H/2);ctx.scale(zoom,zoom);ctx.translate(-cam.x,-cam.y); /* 畫面穩定不震動 */
  view={x0:cam.x-W/2/zoom,x1:cam.x+W/2/zoom,y0:cam.y-H/2/zoom,y1:cam.y+H/2/zoom};

  /* ---- 地面靜態快取：只貼可見範圍 ---- */
  if(!groundCache)buildGroundCache();
  var gc=groundCache;
  var gx0=Math.max(gc.minX,view.x0),gx1=Math.min(gc.maxX,view.x1);
  var gy0=Math.max(gc.minY,view.y0),gy1=Math.min(gc.maxY,view.y1);
  if(gx1>gx0&&gy1>gy0)
    ctx.drawImage(gc.cv,(gx0-gc.minX)*GROUND_GS,(gy0-gc.minY)*GROUND_GS,
      (gx1-gx0)*GROUND_GS,(gy1-gy0)*GROUND_GS,gx0,gy0,gx1-gx0,gy1-gy0);

  /* 六個村莊＋亞丁城鎮回血光環（動態部分） */
  ALL_SAFE.forEach(function(v){
    if(!visible(v.x,v.y,820))return; /* 大村莊 */
    villagePath(v,1);ctx.strokeStyle=v.main?"rgba(255,215,94,.95)":"rgba(74,222,128,.95)";ctx.lineWidth=4;
    ctx.setLineDash([17,12]);ctx.lineDashOffset=-now*26;ctx.stroke();ctx.setLineDash([]);
    villagePath(v,.955+.02*Math.sin(now*2.4));
    ctx.strokeStyle="rgba(74,222,128,.30)";ctx.lineWidth=15;ctx.stroke();
    villagePath(v,.62+.015*Math.sin(now*2.4+1.4));
    ctx.strokeStyle="rgba(134,239,172,.18)";ctx.lineWidth=12;ctx.stroke();
    if(QUALITY.tier>=3)return; /* 省電畫質：略過村莊回血文字裝飾 */
    ctx.font="900 21px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
    for(var hi=0;hi<8;hi++){
      var ha=hi/8*Math.PI*2+now*.12;
      var hp2=iso(v.x+Math.cos(ha)*v.rx*.82,v.y+Math.sin(ha)*v.ry*.82);
      var rise=(now*26+hi*19)%54;
      ctx.globalAlpha=Math.max(0,.78-rise/72);ctx.fillStyle="#2e7a44";
      ctx.fillText("＋",hp2.x,hp2.y-rise);
    }
    ctx.globalAlpha=1;
  });
  /* 練功區（打怪階段） */
  if(isHuntPhase())HUNT_ZONES.forEach(function(z){
    if(!visible(z.x,z.y,z.r+160))return;
    groundEllipse(z.x,z.y,z.r,"rgba(120,160,70,.09)","rgba(120,170,70,.42)",3);
    var zp=iso(z.x,z.y-z.r*.72);
    ctx.font="900 17px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
    ctx.strokeStyle="rgba(0,0,0,.92)";ctx.lineWidth=4;
    ctx.strokeText("🐺 "+z.name,zp.x,zp.y);
    ctx.fillStyle="#cfe8a8";ctx.fillText("🐺 "+z.name,zp.x,zp.y);
  });
  /* 地面特效：魔法陣 / 擴散環（畫面外不畫） */
  effects.forEach(function(e){
    if(e.x!==undefined&&!visible(e.x,e.y,340))return;
    if(e.type==="circle"){
      var p=e.t/e.life,alpha=Math.sin(Math.min(1,p)*Math.PI);
      ctx.save();ctx.globalAlpha=alpha;
      ctx.globalCompositeOperation="lighter";
      groundEllipse(e.x,e.y,e.r*1.18,null,"rgba(255,180,120,.55)",7);
      groundEllipse(e.x,e.y,e.r,"rgba(220,38,38,.16)",e.color,4.5);
      groundEllipse(e.x,e.y,e.r*.72,null,"rgba(248,113,113,.9)",2.4);
      groundEllipse(e.x,e.y,e.r*.4,null,e.color,2);
      var c=iso(e.x,e.y);
      ctx.strokeStyle="rgba(254,202,202,.85)";ctx.lineWidth=2;
      ctx.beginPath();
      for(var i=0;i<=5;i++){var a=-Math.PI/2+i*4*Math.PI/5+now*1.4;
        var px=c.x+Math.cos(a)*e.r*1.05,py=c.y+Math.sin(a)*e.r*.6;
        if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);}
      ctx.stroke();
      for(var j=0;j<12;j++){var a2=j/12*Math.PI*2-now*2;
        ctx.fillStyle="#fecaca";
        ctx.fillRect(c.x+Math.cos(a2)*e.r*1.16-3,c.y+Math.sin(a2)*e.r*.68-3,6,6);}
      ctx.restore();
    }else if(e.type==="ring"){
      var pr=e.t/e.life;
      ctx.save();ctx.globalAlpha=(1-pr)*.95;ctx.globalCompositeOperation="lighter";
      groundEllipse(e.x,e.y,12+e.r*pr,null,e.color,5*(1-pr)+1.5);
      ctx.restore();
    }else if(e.type==="flash"){
      var pr2=e.t/e.life;
      ctx.save();ctx.globalAlpha=(1-pr2)*(1-pr2)*.8;ctx.globalCompositeOperation="lighter";
      groundEllipse(e.x,e.y,e.r*(.35+.65*pr2),"rgba(255,179,92,.55)",null);
      ctx.restore();
    }else if(e.type==="fireball"){
      var pr3=e.t/e.life,grow2=Math.sin(Math.min(1,pr3*1.15)*Math.PI*.62);
      var c3=iso(e.x,e.y),br=e.r*(.35+.75*grow2)*.62;
      ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=(1-pr3)*.95;
      ctx.drawImage(glowSprite("fireball"),c3.x-br,c3.y-46-pr3*120-br,br*2,br*2);
      ctx.globalAlpha=(1-pr3)*.9;
      ctx.drawImage(glowSprite("fireball"),c3.x-br*.42,c3.y-46-pr3*120-br*.42,br*.84,br*.84);
      ctx.restore();
    }
  });

  /* 焦土彈坑（2D 備援） */
  scorchMarks.forEach(function(sc){
    if(!visible(sc.x,sc.y,340))return;
    var fade=sc.t>sc.life-6?(sc.life-sc.t)/6:1;
    ctx.save();ctx.globalAlpha=.55*Math.min(1,sc.t*3)*fade;
    groundEllipse(sc.x,sc.y,sc.r,"#17100b",null);
    groundEllipse(sc.x,sc.y,sc.r*.55,"#000000",null);
    ctx.restore();
  });
  /* ---- 深度排序物件：靜態清單預建、只畫可見範圍；物件池重用，不每幀建閉包/陣列 ---- */
  var R=drawList,Rn=0;R.length=0;
  function pushR(d,kind,ref){var o=drawPool[Rn];if(!o)o=drawPool[Rn]={d:0,kind:0,ref:null};
    o.d=d;o.kind=kind;o.ref=ref;R.push(o);Rn++;}
  for(var si=0;si<STATIC_R.length;si++){
    var st=STATIC_R[si];
    if(visible(st.x,st.y,320))pushR(st.d,0,st);
  }
  WALL_GUARDS.forEach(function(g){if(g.alive&&visible(g.x,g.y,260))pushR(g.x+g.y+46,1,g);});
  if(visible(KING.x,KING.y,340))pushR(KING.x+KING.y+2,2,KING); /* 王座下 反王肯恩 */
  if(WITCH.alive&&visible(WITCH.x,WITCH.y,340))pushR(WITCH.x+WITCH.y+2,8,WITCH); /* 王座旁 魔女賽尼斯 */
  drops.forEach(function(d){if(visible(d.x,d.y,260))pushR(d.x+d.y-2,3,d);}); /* 地上發光的掉落裝備 */
  coinDrops.forEach(function(c){if(visible(c.x,c.y,200))pushR(c.x+c.y-1,4,c);}); /* 掉落金幣自動撿起 */
  CLAN_PLOTS.forEach(function(pl){if(visible(pl.x,pl.y,340))pushR(pl.x+pl.y-4,5,pl);}); /* 盟屋／盟屋空地 */
  monsters.forEach(function(m){if(m.alive&&visible(m.x,m.y,260))pushR(m.x+m.y,6,m);});
  SIEGE_CARS.forEach(function(car){if(visible(car.x,car.y,340))pushR(car.x+car.y+1,10,car);});
  units.forEach(function(u){if(u.alive&&visible(u.x,u.y,260))pushR(u.x+u.y,7,u);});
  MERCENARIES.forEach(function(m){if(m.alive&&visible(m.x,m.y,260))pushR(m.x+m.y,7,m);}); /* 傭兵六名 */
  if(typeof GM!=="undefined"&&visible(GM.x,GM.y,300))pushR(GM.x+GM.y+3,9,GM); /* 🛡️ 線上GM本人 */
  R.sort(function(a,b){return a.d-b.d;});
  for(var ri2=0;ri2<Rn;ri2++){var rr=R[ri2];
    if(rr.kind===0)rr.ref.fn();
    else if(rr.kind===1)drawWallGuard(rr.ref,now);
    else if(rr.kind===2)drawKing(now);
    else if(rr.kind===8)drawWitch(now);
    else if(rr.kind===9)drawGM2D(now);
    else if(rr.kind===3)drawDrop(rr.ref,now);
    else if(rr.kind===4)drawCoinDrop(rr.ref,now);
    else if(rr.kind===5)drawClanHouse(rr.ref,now);
    else if(rr.kind===6)drawMonster(rr.ref,now);
    else if(rr.kind===10)drawSiegeCar(rr.ref,now);
    else drawUnit(rr.ref,now);}
  /* ---- 投射物（光暈 sprite，畫面外不畫） ---- */
  projectiles.forEach(function(p){
    if(p.delay>0||!visible(p.x,p.y,140))return; /* 連射間隔中不畫 */
    var c=iso(p.x,p.y),c2=iso(p.x+p.vx*.045,p.y+p.vy*.045);
    ctx.save();ctx.globalCompositeOperation="lighter";
    if(p.kind==="arrow"||p.kind==="tower"){
      ctx.strokeStyle="#fde68a";ctx.lineWidth=2.6;
      ctx.beginPath();ctx.moveTo(c.x,c.y-58);ctx.lineTo(c2.x,c2.y-58);ctx.stroke();
      ctx.strokeStyle="#fffbeb";ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(c.x,c.y-58);ctx.lineTo(c2.x,c2.y-58);ctx.stroke();
    }else{
      var r=p.kind==="bigfire"?19:p.kind==="bolt"?10:13;
      var gr=r*2.1;
      ctx.drawImage(glowSprite(p.kind==="bolt"?"cyan":"fireball"),c.x-gr,c.y-60-gr,gr*2,gr*2);
    }
    ctx.restore();
  });
  /* 投石火球（2D 備援） */
  shells.forEach(function(sh){
    if(!visible(sh.x,sh.y,300))return;
    var c4=iso(sh.x,sh.y);
    ctx.save();ctx.globalCompositeOperation="lighter";
    ctx.drawImage(glowSprite("fireball"),c4.x-44,c4.y-sh.z-44,88,88);
    ctx.drawImage(glowSprite("fireball"),c4.x-20,c4.y-sh.z-20,40,40);
    ctx.restore();
  });
  /* ---- 粒子：分煙霧/發光兩批畫，不逐顆 save/restore；畫面外不畫 ---- */
  ctx.save();
  for(var pass=0;pass<2;pass++){
    ctx.globalCompositeOperation=pass?"lighter":"source-over";
    for(var pi=0;pi<particles.length;pi++){
      var p=particles[pi];
      if(pass?!(p.glow&&!p.smoke):!p.smoke)continue;
      if(!visible(p.x,p.y,90))continue;
      var c=iso(p.x,p.y),a=1-p.t/p.life;
      ctx.globalAlpha=p.smoke?a*.5:a;
      ctx.fillStyle=p.color;
      var r=p.smoke?p.r*(1+p.t):p.r;
      ctx.beginPath();ctx.arc(c.x,c.y-p.z,r,0,7);ctx.fill();
    }
  }
  ctx.restore();ctx.globalAlpha=1;
  /* 氛圍火星：戰場餘燼（依畫質調整數量） */
  ctx.save();ctx.globalCompositeOperation="lighter";
  var emberN=[42,26,14][QUALITY.tier];
  for(var fi=0;fi<emberN;fi++){
    var fw=view.x1-view.x0,fh=view.y1-view.y0;
    var fx0=view.x0+((fi*173.3+now*(6+fi%5))%fw);
    var fy0=view.y0+(((fi*97.7+Math.sin(now*.7+fi)*26)%fh)+fh)%fh;
    ctx.globalAlpha=(.22+.5*Math.abs(Math.sin(now*1.6+fi*1.3)))*.55;
    ctx.fillStyle=fi%3?"#ffb35c":"#ff8a4a";
    ctx.beginPath();ctx.arc(fx0,fy0,2.1,0,7);ctx.fill();
  }
  ctx.restore();ctx.globalAlpha=1;
  /* ---- 空中特效 ---- */
  effects.forEach(function(e){
    var pr=e.t/e.life;
    if(e.type==="bolt"){
      if(e.pts.length&&!visible(e.pts[0].x,e.pts[0].y,420))return;
      ctx.save();ctx.globalAlpha=1-pr;ctx.globalCompositeOperation="lighter";
      ctx.lineJoin="round";
      [["rgba(34,211,238,.55)",9.5],["#a5f3fc",4.6],["#ffffff",2.2]].forEach(function(st){
        ctx.strokeStyle=st[0];ctx.lineWidth=st[1];ctx.beginPath();
        e.pts.forEach(function(pt,i){var c=iso(pt.x,pt.y);
          if(i)ctx.lineTo(c.x,c.y-pt.z);else ctx.moveTo(c.x,c.y-pt.z);});
        ctx.stroke();
      });
      ctx.restore();
    }else if(e.type==="slash"){
      if(!visible(e.x,e.y,200))return;
      var c=iso(e.x,e.y);
      var d=iso(Math.cos(e.face),Math.sin(e.face));
      var ang=Math.atan2(d.y,d.x);
      var tr=e.trail||0; /* 武器殘像層：越外層越淡、角度越落後 */
      ctx.save();ctx.globalAlpha=(1-pr)*(.95-tr*.3);ctx.globalCompositeOperation="lighter";
      ctx.strokeStyle=e.color;ctx.lineWidth=(9-tr*2.4)*(1-pr)+2.5;ctx.lineCap="round";
      ctx.beginPath();ctx.arc(c.x,c.y-62,66+tr*8,ang-1.2+pr*1.5-tr*.22,ang+.3+pr*1.5-tr*.22);ctx.stroke();
      ctx.strokeStyle="rgba(255,255,255,.9)";ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(c.x,c.y-62,73+tr*8,ang-1.05+pr*1.5-tr*.22,ang+.15+pr*1.5-tr*.22);ctx.stroke();
      ctx.restore();
    }else if(e.type==="pillar"){
      if(!visible(e.x,e.y,340))return;
      var c2=iso(e.x,e.y),alpha=Math.sin(Math.min(1,pr)*Math.PI);
      ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation="lighter";
      var g=ctx.createLinearGradient(c2.x-46,0,c2.x+46,0);
      g.addColorStop(0,"rgba(255,190,40,0)");g.addColorStop(.5,"rgba(255,244,200,.92)");g.addColorStop(1,"rgba(255,190,40,0)");
      ctx.fillStyle=g;ctx.fillRect(c2.x-46,c2.y-430,92,430);
      groundEllipse(e.x,e.y,86,"rgba(255,215,94,.35)",null);
      ctx.restore();
    }
  });
  /* 奪冠吟唱光束 */
  units.forEach(function(u){
    if(u.cls==="prince"&&u.alive&&u.channel>0&&visible(u.x,u.y,420)){
      var a=iso(u.x,u.y),b=iso(CROWN.x,CROWN.y);
      ctx.save();ctx.globalCompositeOperation="lighter";
      ctx.strokeStyle="rgba(255,215,94,.85)";ctx.lineWidth=2.6;
      ctx.beginPath();ctx.moveTo(a.x,a.y-76);ctx.lineTo(b.x,b.y-70);ctx.stroke();
      ctx.strokeStyle=FACTIONS[u.faction].color;ctx.lineWidth=6;
      ctx.beginPath();ctx.ellipse(b.x,b.y,86,50,0,Math.PI,Math.PI+Math.PI*2*(u.channel/4));ctx.stroke();
      ctx.restore();
    }
  });
  /* 低霧：草原薄霧（光暈 sprite 拉伸，依畫質調整數量） */
  var fogN=[5,3,2][QUALITY.tier];
  for(var fgi=0;fgi<fogN;fgi++){
    var fgx=view.x0+((fgi*613.7+now*(14+fgi*5))%(view.x1-view.x0+700))-350;
    var fgy=view.y0+(view.y1-view.y0)*(.22+fgi*.16)+Math.sin(now*.4+fgi*2)*22;
    ctx.globalAlpha=.55;
    ctx.drawImage(glowSprite("fog"),fgx-340,fgy-86,680,172);
  }
  ctx.globalAlpha=1;
  /* 飄字（畫面外不畫） */
  ctx.textAlign="center";
  floaters.forEach(function(f){
    if(!visible(f.x,f.y,160))return;
    var c=iso(f.x,f.y);
    ctx.globalAlpha=1-f.t/.95;
    ctx.font="900 "+Math.round(f.size*1.3*Math.min(labelScale(),1.35))+"px 'Noto Sans TC',sans-serif";
    ctx.strokeStyle="rgba(0,0,0,.8)";ctx.lineWidth=2.6;
    var yy=c.y-142-(f.dy||0)-f.t*44;
    ctx.strokeText(f.text,c.x,yy);ctx.fillStyle=f.color;ctx.fillText(f.text,c.x,yy);
  });
  ctx.globalAlpha=1;
  ctx.restore();
}

function drawWallChunk(x,y,w,h,side){
var H=side==="s"?88:side==="inner"?80:98;
var alpha=1;
if(side==="s"&&player&&inCastle(player.x,player.y))alpha=.45;
if(side==="inner"&&player&&zoneOf(player.x,player.y)===2)alpha=.5; /* 在王座大廳時內城牆半透明不擋視線 */
  ctx.save();ctx.globalAlpha=alpha;
  var b=isoRect(x,y,w,h,0),t=isoRect(x,y,w,h,H);
  /* 南面 + 東面 */
  poly([b[3],b[2],t[2],t[3]],"#454c5a","rgba(8,10,16,.7)",1.2);
  poly([b[1],b[2],t[2],t[1]],"#596273","rgba(8,10,16,.7)",1.2);
  /* 石磚線 */
  ctx.strokeStyle="rgba(10,12,18,.55)";ctx.lineWidth=1.6;
  [0.34,0.67].forEach(function(f){
    ctx.beginPath();
    ctx.moveTo(b[3].x+(t[3].x-b[3].x)*f,b[3].y+(t[3].y-b[3].y)*f);
    ctx.lineTo(b[2].x+(t[2].x-b[2].x)*f,b[2].y+(t[2].y-b[2].y)*f);
    ctx.stroke();
  });
  /* 頂面 + 城垛 */
  poly(t,"#6d7587","rgba(8,10,16,.7)",1.4);
  ctx.fillStyle="#525a6b";
  var horiz=w>h;
  var n=Math.max(1,Math.floor((horiz?w:h)/26));
  for(var i=0;i<n;i++){
    var fx=horiz?x+6+i*26:x+2,fy=horiz?y+2:y+6+i*26;
    var fw=horiz?15:w-4,fh=horiz?h-4:15;
    var bt=isoRect(fx,fy,fw,fh,H),tt=isoRect(fx,fy,fw,fh,H+13);
    poly([bt[3],bt[2],tt[2],tt[3]],"#454c5a");
    poly([bt[1],bt[2],tt[2],tt[1]],"#596273");
    poly(tt,"#7a8296","rgba(8,10,16,.65)",1);
  }
  if((side==="s"||side==="inner"||side==="southn"||side==="southinner")&&Math.floor(x/62)%3===1){
    var bc=iso(x+w/2,y+h/2),bcol=(side==="southn"||side==="southinner")?(DUAL?FACTIONS[DUAL.south].color:"#4c1d95"):(crownHolder>=0?FACTIONS[crownHolder].color:"#991b1b");
    ctx.fillStyle=bcol;ctx.strokeStyle="#d8b25a";ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(bc.x-13,bc.y-74);ctx.lineTo(bc.x+13,bc.y-74);
    ctx.lineTo(bc.x+13,bc.y-36);ctx.lineTo(bc.x,bc.y-26);ctx.lineTo(bc.x-13,bc.y-36);
    ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#ffd75e";ctx.beginPath();ctx.arc(bc.x,bc.y-56,4.6,0,7);ctx.fill();
  }
  ctx.strokeStyle="rgba(205,216,235,.4)";ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(t[3].x,t[3].y);ctx.lineTo(t[2].x,t[2].y);ctx.stroke();
  ctx.restore();
}
function drawTower(t,now){
  var c=iso(t.x,t.y),H=t.gate?218:176,r=t.gate?54:62;
  groundEllipse(t.x,t.y,r+12,"rgba(0,0,0,.45)");
  function tier(yBot,yTop,rr,colA,colB){
    var twg=ctx.createLinearGradient(c.x-rr,0,c.x+rr,0);
    twg.addColorStop(0,colA);twg.addColorStop(.45,colB);twg.addColorStop(1,colA);
    ctx.fillStyle=twg;
    ctx.beginPath();
    ctx.moveTo(c.x-rr*.88,yBot);ctx.lineTo(c.x-rr*.8,yTop);
    ctx.lineTo(c.x+rr*.8,yTop);ctx.lineTo(c.x+rr*.88,yBot);
    ctx.closePath();ctx.fill();
    ctx.fillStyle="rgba(210,220,240,.13)";ctx.fillRect(c.x-rr*.55,yTop,rr*.34,yBot-yTop);
    ctx.strokeStyle="rgba(8,10,16,.55)";ctx.lineWidth=1.6;
    for(var i=1;i<3;i++){var yy=yBot-(yBot-yTop)*i/3;
      ctx.beginPath();ctx.moveTo(c.x-rr*.85,yy);ctx.lineTo(c.x+rr*.85,yy);ctx.stroke();}
    /* 平台 + 城垛 */
    ctx.fillStyle="#5d6577";
    ctx.beginPath();ctx.ellipse(c.x,yTop,rr*.95,rr*.5,0,0,7);ctx.fill();
    ctx.strokeStyle="rgba(8,10,16,.7)";ctx.stroke();
    ctx.fillStyle="#4a5162";
    for(var j=0;j<8;j++){var a=j/8*Math.PI*2;
      ctx.fillRect(c.x+Math.cos(a)*rr*.84-6,yTop+Math.sin(a)*rr*.45-11,12,13);}
    /* 箭孔火光 */
    ctx.fillStyle="#fbbf24";ctx.fillRect(c.x-4,yTop+30,8,13);
    ctx.fillRect(c.x-rr*.52,yTop+42,7,11);ctx.fillRect(c.x+rr*.52-7,yTop+42,7,11);
  }
  if(t.gate){ /* 三城門左右兩層塔樓：一層寬、二層窄，每層一名警衛弓箭手 */
    tier(c.y,c.y-H*.52,r,"#333a47","#4e5769");
    tier(c.y-H*.52,c.y-H,r*.78,"#3a2f47","#574a69");
  }else tier(c.y,c.y-H,r,"#333a47","#4e5769");
  ctx.save();ctx.globalCompositeOperation="lighter";
  var g=ctx.createRadialGradient(c.x,c.y-H+40,2,c.x,c.y-H+40,46);
  g.addColorStop(0,"rgba(251,191,36,.4)");g.addColorStop(1,"rgba(251,191,36,0)");
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(c.x,c.y-H+40,46,0,7);ctx.fill();ctx.restore();
  /* 旗幟 */
  var col=t.south?(DUAL?FACTIONS[DUAL.south].color:"#4c1d95"):(crownHolder>=0?FACTIONS[crownHolder].color:(t.inner?"#4e3a70":"#991b1b"));
  ctx.strokeStyle="#2c2114";ctx.lineWidth=2.6;
  ctx.beginPath();ctx.moveTo(c.x,c.y-H);ctx.lineTo(c.x,c.y-H-46);ctx.stroke();
  ctx.fillStyle=col;
  if(t.arrowTower){ctx.font="900 13px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
    ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=4;ctx.strokeText(t.label,c.x,c.y-H-58);
    ctx.fillStyle="#ffe9a8";ctx.fillText(t.label,c.x,c.y-H-58);}
  var wav=Math.sin(now*5+t.x)*3;
  ctx.beginPath();ctx.moveTo(c.x,c.y-H-46);ctx.lineTo(c.x+34,c.y-H-38+wav);ctx.lineTo(c.x,c.y-H-28);ctx.closePath();ctx.fill();
}
function drawCastle2Keep(now){ /* 南城主塔：紫頂石塔＋金球＋南城旗（2D 備援畫面） */
  var c=iso(CASTLE2_KEEP.x,CASTLE2_KEEP.y),H=252;
  groundEllipse(CASTLE2_KEEP.x,CASTLE2_KEEP.y,112,"rgba(0,0,0,.5)");
  var col=DUAL?FACTIONS[DUAL.south].color:"#4c1d95";
  function tier(yBot,yTop,rr,colA,colB){
    var g=ctx.createLinearGradient(c.x-rr,0,c.x+rr,0);
    g.addColorStop(0,colA);g.addColorStop(.45,colB);g.addColorStop(1,colA);
    ctx.fillStyle=g;ctx.beginPath();
    ctx.moveTo(c.x-rr*.88,yBot);ctx.lineTo(c.x-rr*.8,yTop);
    ctx.lineTo(c.x+rr*.8,yTop);ctx.lineTo(c.x+rr*.88,yBot);
    ctx.closePath();ctx.fill();
    ctx.fillStyle="rgba(233,213,255,.14)";ctx.fillRect(c.x-rr*.55,yTop,rr*.34,yBot-yTop);
    ctx.fillStyle="#5d6577";ctx.beginPath();ctx.ellipse(c.x,yTop,rr*.95,rr*.5,0,0,7);ctx.fill();
    ctx.strokeStyle="rgba(8,10,16,.7)";ctx.stroke();
    ctx.fillStyle="#fbbf24";ctx.fillRect(c.x-4,yTop+34,8,14);
    ctx.fillRect(c.x-rr*.52,yTop+48,7,12);ctx.fillRect(c.x+rr*.52-7,yTop+48,7,12);
  }
  tier(c.y,c.y-H*.5,86,"#333a47","#4e5769");
  tier(c.y-H*.5,c.y-H,64,"#3a2f47","#574a69");
  ctx.fillStyle="#4c1d95";ctx.beginPath(); /* 紫色尖頂 */
  ctx.moveTo(c.x-72,c.y-H);ctx.lineTo(c.x,c.y-H-88);ctx.lineTo(c.x+72,c.y-H);ctx.closePath();ctx.fill();
  ctx.strokeStyle="rgba(8,10,16,.7)";ctx.stroke();
  ctx.fillStyle="#ffd75e";ctx.beginPath();ctx.arc(c.x,c.y-H-92,9,0,7);ctx.fill();
  ctx.strokeStyle="#2c2114";ctx.lineWidth=2.6;
  ctx.beginPath();ctx.moveTo(c.x,c.y-H-92);ctx.lineTo(c.x,c.y-H-138);ctx.stroke();
  var wav=Math.sin(now*5)*3;ctx.fillStyle=col;
  ctx.beginPath();ctx.moveTo(c.x,c.y-H-138);ctx.lineTo(c.x+38,c.y-H-129+wav);ctx.lineTo(c.x,c.y-H-118);ctx.closePath();ctx.fill();
  ctx.font="900 15px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
  ctx.strokeStyle="rgba(0,0,0,.92)";ctx.lineWidth=4;
  var lab=southCrownDropped?"💥 艾爾摩城守護塔已倒下 · 王冠掉落":"🗼 艾爾摩城守護塔 "+Math.ceil(Math.max(0,southTowerHp)/SOUTH_TOWER_MAX*100)+"%（打破掉王冠）";
  ctx.strokeText(lab,c.x,c.y-H-150);ctx.fillStyle="#e9d5ff";ctx.fillText(lab,c.x,c.y-H-150);
}
function drawGuardTower(now){ /* 守護塔：王座後方三層高塔，王冠封印在塔頂，打倒才掉落到王座 */
  var c=iso(GUARD_TOWER.x,GUARD_TOWER.y);
  groundEllipse(GUARD_TOWER.x,GUARD_TOWER.y,118,"rgba(0,0,0,.5)");
  if(crownDropped){ /* 倒下瓦礫 */
    ctx.fillStyle="#4a4038";
    [[-70,14,-.4],[-30,24,.3],[8,18,-.2],[48,26,.5],[78,10,-.6],[0,34,.15]].forEach(function(pl){
      ctx.save();ctx.translate(c.x+pl[0],c.y+pl[1]);ctx.rotate(pl[2]);
      ctx.fillRect(-42,-9,84,18);ctx.restore();});
    ctx.font="900 16px 'Noto Serif TC',serif";ctx.textAlign="center";
    ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=4.4;
    ctx.strokeText("🗼 守護塔已倒下 · 王冠掉落到王座",c.x,c.y-52);
    ctx.fillStyle="#4ade80";ctx.fillText("🗼 守護塔已倒下 · 王冠掉落到王座",c.x,c.y-52);
    return;
  }
  function gtier(yBot,yTop,rr,colA,colB){
    var twg=ctx.createLinearGradient(c.x-rr,0,c.x+rr,0);
    twg.addColorStop(0,colA);twg.addColorStop(.45,colB);twg.addColorStop(1,colA);
    ctx.fillStyle=twg;ctx.beginPath();
    ctx.moveTo(c.x-rr*.9,yBot);ctx.lineTo(c.x-rr*.8,yTop);
    ctx.lineTo(c.x+rr*.8,yTop);ctx.lineTo(c.x+rr*.9,yBot);
    ctx.closePath();ctx.fill();
    ctx.fillStyle="rgba(255,233,168,.12)";ctx.fillRect(c.x-rr*.55,yTop,rr*.32,yBot-yTop);
    ctx.fillStyle="#5d4a3a";
    ctx.beginPath();ctx.ellipse(c.x,yTop,rr*.98,rr*.5,0,0,7);ctx.fill();
    ctx.strokeStyle="rgba(216,178,90,.8)";ctx.lineWidth=2.2;ctx.stroke();
    ctx.fillStyle="#4a3a52";
    for(var j=0;j<9;j++){var a=j/9*Math.PI*2;
      ctx.fillRect(c.x+Math.cos(a)*rr*.86-6.5,yTop+Math.sin(a)*rr*.46-12,13,14);}
    ctx.fillStyle="#fbbf24";ctx.fillRect(c.x-4.5,yTop+34,9,15);
    ctx.fillStyle="#c084fc";ctx.fillRect(c.x-rr*.55,yTop+48,7,12);ctx.fillRect(c.x+rr*.55-7,yTop+48,7,12);
    if(towerFlash>0){ctx.fillStyle="rgba(255,215,94,.35)";
      ctx.fillRect(c.x-rr*.85,yTop,rr*1.7,yBot-yTop);}
  }
  gtier(c.y,c.y-128,104,"#333a47","#525c6e");
  gtier(c.y-128,c.y-238,80,"#3a2f47","#5c4a6e");
  gtier(c.y-238,c.y-330,56,"#2c2138","#4a3a5c");
  /* 塔頂封印水晶＋王冠＋光柱 */
  var bob=Math.sin(now*2.4)*4;
  ctx.save();ctx.globalCompositeOperation="lighter";
  var pg=ctx.createLinearGradient(c.x-30,0,c.x+30,0);
  pg.addColorStop(0,"rgba(255,190,40,0)");pg.addColorStop(.5,"rgba(255,244,200,.55)");pg.addColorStop(1,"rgba(255,190,40,0)");
  ctx.fillStyle=pg;ctx.fillRect(c.x-30,c.y-560,60,230);
  var hg=ctx.createRadialGradient(c.x,c.y-372+bob,4,c.x,c.y-372+bob,86);
  hg.addColorStop(0,KING.alive?"rgba(192,132,252,.5)":"rgba(255,215,94,.65)");hg.addColorStop(1,"rgba(255,190,40,0)");
  ctx.fillStyle=hg;ctx.beginPath();ctx.arc(c.x,c.y-372+bob,86,0,7);ctx.fill();ctx.restore();
  ctx.strokeStyle=KING.alive?"rgba(192,132,252,.9)":"rgba(255,215,94,.95)";ctx.lineWidth=2.6;
  ctx.beginPath();
  ctx.moveTo(c.x,c.y-428+bob);ctx.lineTo(c.x+34,c.y-372+bob);ctx.lineTo(c.x,c.y-316+bob);ctx.lineTo(c.x-34,c.y-372+bob);
  ctx.closePath();ctx.stroke();
  drawCrownIcon(c.x,c.y-372+bob,1.5,now);
  ctx.font="900 17px 'Noto Serif TC',serif";ctx.textAlign="center";
  ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=4.6;
  var lab="🗼 守 護 塔 "+Math.ceil(Math.max(0,towerHp))+" / "+TOWER_MAX+(KING.alive?"（打破掉皇冠）":"（打塔掉皇冠直接奪冠）");
  ctx.strokeText(lab,c.x,c.y-452);
  ctx.fillStyle=KING.alive?"#e9d5ff":"#ffd75e";ctx.fillText(lab,c.x,c.y-452);
  var bw=210,bx=c.x-bw/2,by=c.y-442;
  ctx.fillStyle="rgba(0,0,0,.82)";rrPath(ctx,bx-2,by-2,bw+4,16,4);ctx.fill();
  ctx.fillStyle="#2e1065";rrPath(ctx,bx,by,bw,12,3);ctx.fill();
  var gw=bw*clamp(towerHp/TOWER_MAX,0,1);
  if(gw>0){ctx.fillStyle="#a21caf";rrPath(ctx,bx,by,Math.max(7,gw),12,3);ctx.fill();}
}
function drawSiegeCar(car,now){ /* 2D 備援畫面攻城車 */
  var c=iso(car.x,car.y);
  ctx.save();ctx.translate(c.x,c.y);
  if(!car.alive)ctx.rotate(.35);
  ctx.fillStyle="rgba(0,0,0,.4)";ctx.beginPath();ctx.ellipse(0,4,64,20,0,0,7);ctx.fill();
  ctx.fillStyle="#4a2f18";ctx.fillRect(-52,-58,104,58);            /* 車體 */
  ctx.fillStyle="#6b4423";ctx.fillRect(-52,-58,104,16);
  ctx.fillStyle=car.side<0?"#8a1420":"#2e4a7a";                    /* 尖頂 */
  ctx.beginPath();ctx.moveTo(-60,-58);ctx.lineTo(0,-104);ctx.lineTo(60,-58);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#b8912f";ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle="#3a2818";                                         /* 撞門槌（朝城門上方） */
  ctx.fillRect(-9,-138,18,44);
  ctx.fillStyle="#3a3f4a";ctx.beginPath();ctx.moveTo(-16,-138);ctx.lineTo(0,-162);ctx.lineTo(16,-138);ctx.closePath();ctx.fill();
  [-38,38].forEach(function(wx){ctx.fillStyle="#2e1f10";ctx.beginPath();ctx.arc(wx,2,17,0,7);ctx.fill();
    ctx.strokeStyle="#b8912f";ctx.lineWidth=3;ctx.stroke();});      /* 車輪 */
  ctx.fillStyle="#ffd75e";ctx.font="900 17px sans-serif";ctx.textAlign="center";
  ctx.fillText("🏰 "+car.name,0,-172);
  if(car.alive){ctx.fillStyle="rgba(0,0,0,.7)";ctx.fillRect(-46,-166,92,9);
    ctx.fillStyle="#b87714";ctx.fillRect(-44,-164,88*Math.max(0,car.hp/car.maxHp),5);}
  ctx.restore();
}
function drawWallGuard(g,now){
  var c=iso(g.x,g.y);
  var feetY=c.y-(g.z||0); /* 弓手站城牆塔樓、城堡警衛在地面 */
  ctx.fillStyle="rgba(0,0,0,.4)";
  ctx.beginPath();ctx.ellipse(c.x,feetY+3,26,10,0,0,7);ctx.fill();
  var gfac2=guardOwnerFaction(g);if(gfac2<0)gfac2=g.castle?3:4;
  var gsp=unitSprite(g.cls,gfac2,true,0,false,0);
  var gbob=g.moving?Math.sin(g.walk||0)*2:Math.sin(now*2.2+g.id*1.7)*1.1;
  if(gsp)drawSprite(gsp,c.x,feetY-gbob,g.dir<0,.98/1.13);
  else drawCharacter(ctx,{cls:g.cls,faction:gfac2,x:c.x,y:feetY,s:.98,
    flip:g.dir<0,flash:g.flash>0,bob:gbob,walk:g.walk||now*2,moving:!!g.moving,swing:g.swing||0,guard:true});
  if(g.flash>0)drawGlow("white",c.x,feetY-54,50,.4);
  var w=66,topY=feetY-138;
  ctx.font="900 14px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
  ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=4;
  var glab2=g.name; /* 電腦只顯示名字 */
  ctx.strokeText(glab2,c.x,topY-6);
  ctx.fillStyle="#ffe9a8";ctx.fillText(glab2,c.x,topY-6);
  /* 只顯示玩家血條：警衛(電腦)不畫血條，只留名牌 */
}
function drawGate(now,gt){ /* 外城左門與右門各自繪製 */
  gt=gt||GATE_OBJS[0];
  var _gv=(gt.side==="e"||gt.side==="w");
  var a=_gv?iso(gt.x,gt.y-118):iso(gt.x-118,gt.y),b=_gv?iso(gt.x,gt.y+118):iso(gt.x+118,gt.y);
  var topY=Math.min(a.y,b.y)-136;
  var gc=iso(gt.x,gt.y);
  if(!gt.broken){
    /* 關閉的厚重城門：雙扇木門 + 鐵條 + 裂痕（依血量） */
    var doorTop=topY+52,doorBot=gc.y+34;
    var lg=ctx.createLinearGradient(gc.x-88,0,gc.x+88,0);
    lg.addColorStop(0,"#45301c");lg.addColorStop(.5,"#5f4226");lg.addColorStop(1,"#382614");
    ctx.fillStyle=lg;
    ctx.beginPath();
    ctx.moveTo(gc.x-88,doorTop+26);ctx.lineTo(gc.x,doorTop);
    ctx.lineTo(gc.x,doorBot);ctx.lineTo(gc.x-88,doorBot+20);
    ctx.closePath();ctx.fill();
    ctx.beginPath();
    ctx.moveTo(gc.x,doorTop);ctx.lineTo(gc.x+88,doorTop-26);
    ctx.lineTo(gc.x+88,doorBot-20);ctx.lineTo(gc.x,doorBot);
    ctx.closePath();ctx.fill();
    ctx.strokeStyle="rgba(20,12,6,.85)";ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(gc.x,doorTop);ctx.lineTo(gc.x,doorBot);ctx.stroke();
    ctx.strokeStyle="rgba(30,18,10,.55)";ctx.lineWidth=2;
    [-66,-44,-22,22,44,66].forEach(function(off){
      ctx.beginPath();ctx.moveTo(gc.x+off,doorTop+Math.abs(off)*-.29+8);
      ctx.lineTo(gc.x+off,doorBot-Math.abs(off)*.23);ctx.stroke();
    });
    ctx.fillStyle="rgba(38,44,56,.97)";
    [.22,.52,.82].forEach(function(f){
      var yy=doorTop+(doorBot-doorTop)*f;
      ctx.beginPath();
      ctx.moveTo(gc.x-88,yy+20);ctx.lineTo(gc.x,yy);ctx.lineTo(gc.x+88,yy-20);
      ctx.lineTo(gc.x+88,yy-9);ctx.lineTo(gc.x,yy+11);ctx.lineTo(gc.x-88,yy+31);
      ctx.closePath();ctx.fill();
    });
    ctx.fillStyle="#8b95a9";
    for(var ri=-3;ri<=3;ri++){ctx.beginPath();ctx.arc(gc.x+ri*24,doorTop+(doorBot-doorTop)*.52-ri*5.4+5,3,0,7);ctx.fill();}
    var pct=gt.hp/GATE_MAX;
    if(pct<.72){ /* 受損裂痕與火光 */
      ctx.strokeStyle="rgba(15,8,4,.9)";ctx.lineWidth=2.6;
      ctx.beginPath();ctx.moveTo(gc.x-30,doorTop+34);ctx.lineTo(gc.x-14,doorTop+74);
      ctx.lineTo(gc.x-34,doorTop+108);ctx.stroke();
      if(pct<.45){ctx.beginPath();ctx.moveTo(gc.x+38,doorTop+18);ctx.lineTo(gc.x+20,doorTop+66);
        ctx.lineTo(gc.x+44,doorTop+104);ctx.stroke();}
      if(pct<.28){
        ctx.save();ctx.globalCompositeOperation="lighter";
        var fg2=ctx.createRadialGradient(gc.x,doorBot-44,4,gc.x,doorBot-44,86);
        fg2.addColorStop(0,"rgba(249,115,22,.55)");fg2.addColorStop(1,"rgba(249,115,22,0)");
        ctx.fillStyle=fg2;ctx.beginPath();ctx.arc(gc.x,doorBot-44,86,0,7);ctx.fill();ctx.restore();
      }
    }
  }else{
    /* 破門：碎木與瓦礫 */
    ctx.fillStyle="#4a2f1a";
    [[-70,16,-.5],[-34,26,.35],[6,20,-.2],[48,28,.55],[76,12,-.65]].forEach(function(pl){
      ctx.save();ctx.translate(gc.x+pl[0],gc.y+pl[1]);ctx.rotate(pl[2]);
      ctx.fillRect(-34,-6,68,12);ctx.restore();
    });
    groundEllipse(gt.x,gt.y+16,76,"rgba(90,70,50,.4)");
    ctx.font="900 17px 'Noto Serif TC',serif";ctx.textAlign="center";
    ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=4.4;
    ctx.strokeText("城門已破 — 衝進內城！",gc.x,gc.y+72);
    ctx.fillStyle="#2e7a44";ctx.fillText("城門已破 — 衝進內城！",gc.x,gc.y+72);
  }
  [-108,108].forEach(function(off){ /* 城門垂幡 */
    ctx.fillStyle="#991b1b";ctx.strokeStyle="#d8b25a";ctx.lineWidth=1.8;
    ctx.beginPath();ctx.moveTo(gc.x+off-15,topY+6);ctx.lineTo(gc.x+off+15,topY+6);
    ctx.lineTo(gc.x+off+15,topY+64);ctx.lineTo(gc.x+off,topY+78);ctx.lineTo(gc.x+off-15,topY+64);
    ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#ffd75e";ctx.beginPath();ctx.arc(gc.x+off,topY+36,5.4,0,7);ctx.fill();
  });
  if(phase===2){ctx.save();ctx.globalCompositeOperation="lighter";
    [-96,96].forEach(function(off){
      var bg2=ctx.createRadialGradient(gc.x+off,gc.y+16,3,gc.x+off,gc.y+16,58);
      bg2.addColorStop(0,"rgba(251,146,60,.55)");bg2.addColorStop(1,"rgba(251,146,60,0)");
      ctx.fillStyle=bg2;ctx.beginPath();ctx.arc(gc.x+off,gc.y+16,58,0,7);ctx.fill();
    });ctx.restore();}
  /* 城門血條 */
  if(!gt.broken){
    var bw=196,bx=gc.x-bw/2,by=topY-46;
    ctx.font="900 16px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
    ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=4.4;
    var glab="🏰 "+gt.name+" "+Math.ceil(Math.max(0,gt.hp))+" / "+GATE_MAX;
    ctx.strokeText(glab,gc.x,by-7);
    ctx.fillStyle="#fca5a5";ctx.fillText(glab,gc.x,by-7);
    ctx.fillStyle="rgba(0,0,0,.8)";rrPath(ctx,bx-2,by-2,bw+4,16,4);ctx.fill();
    ctx.fillStyle="#450a0a";rrPath(ctx,bx,by,bw,12,3);ctx.fill();
    var gw=bw*clamp(gt.hp/GATE_MAX,0,1);
    if(gw>0){var gg=ctx.createLinearGradient(bx,0,bx+bw,0);
      gg.addColorStop(0,"#8a141c");gg.addColorStop(.6,"#f97316");gg.addColorStop(1,"#fbbf24");
      ctx.fillStyle=gg;rrPath(ctx,bx,by,Math.max(7,gw),12,3);ctx.fill();}
  }
  /* 吊閘橫樑（升起） */
  ctx.fillStyle="#3a2a18";
  ctx.beginPath();
  ctx.moveTo(a.x+14,topY+34);ctx.lineTo(b.x-14,topY-22);
  ctx.lineTo(b.x-14,topY-8);ctx.lineTo(a.x+14,topY+48);
  ctx.closePath();ctx.fill();
  ctx.strokeStyle="rgba(190,200,215,.75)";ctx.lineWidth=3;
  for(var i=0;i<=8;i++){
    var t=i/8,x=a.x+22+(b.x-a.x-44)*t,y=topY+44+(topY-14-(topY+44))*t;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+26);ctx.stroke();
  }
  /* 城門橫匾 */
  var c=iso(gt.x,gt.y);
  ctx.fillStyle="#123c46";ctx.strokeStyle="#ffd75e";ctx.lineWidth=2.4;
  ctx.fillRect(c.x-64,topY-8,128,36);ctx.strokeRect(c.x-64,topY-8,128,36);
  ctx.fillStyle="#ffe9a8";ctx.font="900 19px 'Noto Serif TC',serif";ctx.textAlign="center";
  ctx.fillText(gt.name.replace("外城","外 城 "),c.x,topY+17);
  /* 門洞陰影 */
  groundEllipse(gt.x,gt.y,64,"rgba(90,70,45,.22)");
}
function villagePath(v,scale){
  scale=scale||1;
  ctx.beginPath();
  for(var i=0;i<=48;i++){
    var a=i/48*Math.PI*2;
    var p=iso(v.x+Math.cos(a)*v.rx*scale,v.y+Math.sin(a)*v.ry*scale);
    if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
  }
  ctx.closePath();
}
function drawVillageBanner(f,fi,now){
  var c=iso(f.spawn.x,f.spawn.y-44);
  ctx.strokeStyle="#2c2114";ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(c.x,c.y+34);ctx.lineTo(c.x,c.y-78);ctx.stroke();
  ctx.fillStyle=f.color;
  var wav=Math.sin(now*4.4+f.spawn.x)*4.5;
  ctx.beginPath();
  ctx.moveTo(c.x,c.y-78);ctx.lineTo(c.x+62,c.y-64+wav);
  ctx.lineTo(c.x+48,c.y-50+wav*.5);ctx.lineTo(c.x,c.y-42);
  ctx.closePath();ctx.fill();
  ctx.strokeStyle="rgba(0,0,0,.5)";ctx.lineWidth=1.8;ctx.stroke();
  ctx.font="900 16px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
  ctx.strokeStyle="rgba(0,0,0,.85)";ctx.lineWidth=4;
  var label=f.icon+" "+f.name+" · "+VILLAGES[fi].name+"重生點";
  ctx.strokeText(label,c.x,c.y+58);
  ctx.fillStyle="#fff";ctx.fillText(label,c.x,c.y+58);
}
function drawFountain(v,now){
  var c=iso(v.x,v.y);
  groundEllipse(v.x,v.y,60,"rgba(0,0,0,.42)");
  ctx.fillStyle="#4c5464";
  ctx.beginPath();ctx.ellipse(c.x,c.y,74,42,0,0,7);ctx.fill();
  ctx.strokeStyle="rgba(0,0,0,.5)";ctx.lineWidth=2;ctx.stroke();
  var wg=ctx.createRadialGradient(c.x-14,c.y-10,4,c.x,c.y,66);
  wg.addColorStop(0,"#7fb8c9");wg.addColorStop(.55,"#2f6d84");wg.addColorStop(1,"#173e4e");
  ctx.fillStyle=wg;
  ctx.beginPath();ctx.ellipse(c.x,c.y-3,63,35,0,0,7);ctx.fill();
  ctx.strokeStyle="rgba(255,255,255,.65)";ctx.lineWidth=2;
  for(var i=0;i<3;i++){
    var r=16+((now*22+i*17)%42);
    ctx.globalAlpha=.55-r/90;
    ctx.beginPath();ctx.ellipse(c.x,c.y-3,r,r*.55,0,0,7);ctx.stroke();
  }
  ctx.globalAlpha=1;
  ctx.fillStyle="#5d6577";rrPath(ctx,c.x-9,c.y-58,18,56,6);ctx.fill();
  ctx.fillStyle="#4c5464";
  ctx.beginPath();ctx.ellipse(c.x,c.y-58,26,14,0,0,7);ctx.fill();
  ctx.save();ctx.globalCompositeOperation="lighter";
  var g=ctx.createRadialGradient(c.x,c.y-84,2,c.x,c.y-84,54);
  g.addColorStop(0,"rgba(190,240,255,.9)");g.addColorStop(1,"rgba(80,180,255,0)");
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(c.x,c.y-84,54,0,7);ctx.fill();
  ctx.restore();
  ctx.fillStyle="#bfeaff";
  ctx.beginPath();ctx.ellipse(c.x,c.y-82+Math.sin(now*3)*2.5,8,13,0,0,7);ctx.fill();
  ctx.font="900 17px 'Noto Serif TC',serif";ctx.textAlign="center";
  ctx.strokeStyle="rgba(0,0,0,.85)";ctx.lineWidth=4.4;
  ctx.strokeText("安 全 區 💚 回 血 回 魔",c.x,c.y+62);
  ctx.fillStyle="#ffe9a8";ctx.fillText("安 全 區 💚 回 血 回 魔",c.x,c.y+62);
}
function drawVillageSign(fi){
  var v=VILLAGES[fi],f=FACTIONS[fi];
  var c=iso(v.x,v.y-v.ry-16);
  ctx.strokeStyle="#2c1e10";ctx.lineWidth=6;
  ctx.beginPath();ctx.moveTo(c.x-38,c.y+16);ctx.lineTo(c.x-38,c.y-52);ctx.stroke();
  ctx.beginPath();ctx.moveTo(c.x+38,c.y+16);ctx.lineTo(c.x+38,c.y-52);ctx.stroke();
  var bg=ctx.createLinearGradient(0,c.y-96,0,c.y-44);
  bg.addColorStop(0,"#3d9a5f");bg.addColorStop(1,"#256b42");
  ctx.fillStyle=bg;rrPath(ctx,c.x-86,c.y-98,172,56,9);ctx.fill();
  ctx.strokeStyle="#ffd75e";ctx.lineWidth=2.6;rrPath(ctx,c.x-86,c.y-98,172,56,9);ctx.stroke();
  ctx.textAlign="center";
  ctx.font="900 19px 'Noto Serif TC',serif";ctx.fillStyle="#ffe9a8";
  ctx.fillText("🛡️ "+v.name+"（"+f.name+"）",c.x,c.y-70);
  ctx.font="700 13.5px 'Noto Sans TC',sans-serif";ctx.fillStyle="#cdeacb";
  ctx.fillText("村莊內不可 PK · 站著回血回魔",c.x,c.y-50);
}
function drawGuard(g,now){
  var c=iso(g.x,g.y);
  groundEllipse(g.x,g.y,27,"rgba(0,0,0,.42)","rgba(255,215,94,.75)",2.6);
  var vsp=unitSprite("knight",g.f||0,true,0,false,0);
  var vbob=Math.sin(now*2+g.x)*.9;
  if(vsp)drawSprite(vsp,c.x,c.y-vbob,g.dir<0,1.06/1.13);
  else drawCharacter(ctx,{cls:"knight",faction:g.f||0,x:c.x,y:c.y,s:1.06,flip:g.dir<0,
    flash:false,bob:vbob,walk:now*2,moving:false,swing:0,guard:true});
  var gls=labelScale();
  ctx.font="900 "+Math.round(14*gls)+"px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
  ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=2.8;
  var glabel=g.label||(VILLAGES[g.f||0].name+"守衛");
  ctx.strokeText(glabel,c.x,c.y-148-12*(gls-1));
  ctx.fillStyle="#ffe9a8";ctx.fillText(glabel,c.x,c.y-148-12*(gls-1));
}
function drawHouseAt(h){
  var x=h.x-62,y=h.y-50,w=124,d=100,H=74;
  groundEllipse(h.x,h.y+28,78,"rgba(0,0,0,.42)");
  var b=isoRect(x,y,w,d,0),t=isoRect(x,y,w,d,H);
  var wg=ctx.createLinearGradient(0,t[2].y,0,b[2].y);
  wg.addColorStop(0,"#fff3e0");wg.addColorStop(1,"#4a3428");
  poly([b[3],b[2],t[2],t[3]],"#f7e3c8","rgba(160,120,80,.6)",1.6);
  poly([b[1],b[2],t[2],t[1]],wg,"rgba(146,110,64,.55)",1.6);
  /* 木樑 */
  ctx.strokeStyle="rgba(122,82,48,.8)";ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(t[3].x,t[3].y+6);ctx.lineTo(t[2].x,t[2].y+6);ctx.stroke();
  ctx.beginPath();ctx.moveTo(t[1].x,t[1].y+6);ctx.lineTo(t[2].x,t[2].y+6);ctx.stroke();
  var ridgeA=iso(x,y+d/2),ridgeB=iso(x+w,y+d/2);
  ridgeA.y-=H+54;ridgeB.y-=H+54;
  var rg=ctx.createLinearGradient(0,ridgeA.y,0,t[2].y);
  rg.addColorStop(0,"#ff9eb5");rg.addColorStop(1,"#7a1020");
  poly([t[3],t[2],ridgeB,ridgeA],rg,"rgba(120,50,30,.55)",1.6);
  poly([t[1],t[2],ridgeB],"#8a1420","rgba(160,80,110,.6)",1.6);
  poly([t[0],t[3],ridgeA],"#6e1e2e","rgba(160,80,110,.55)",1.4);
  ctx.strokeStyle="rgba(230,200,160,.45)";ctx.lineWidth=2.6;
  ctx.beginPath();ctx.moveTo(ridgeA.x,ridgeA.y);ctx.lineTo(ridgeB.x,ridgeB.y);ctx.stroke();
  var door=iso(h.x-10,h.y+50);
  ctx.fillStyle="#7c4f2a";rrPath(ctx,door.x-11,door.y-46,22,46,9);ctx.fill();
  ctx.strokeStyle="#5d3a1e";ctx.lineWidth=2;rrPath(ctx,door.x-11,door.y-46,22,46,9);ctx.stroke();
  ctx.fillStyle="#ffd75e";ctx.beginPath();ctx.arc(door.x+6,door.y-23,2.6,0,7);ctx.fill();
  var win=iso(h.x+30,h.y+50);
  ctx.fillStyle="#f5b84c";rrPath(ctx,win.x-9,win.y-56,18,18,3);ctx.fill(); /* 窗口暖火光 */
  ctx.strokeStyle="#ffffff";ctx.lineWidth=2.6;rrPath(ctx,win.x-9,win.y-56,18,18,3);ctx.stroke();
  ctx.fillStyle="#8a1420";[-8,-2,4,10].forEach(function(off){ctx.beginPath();ctx.arc(win.x+off,win.y-33,3,0,7);ctx.fill();}); /* 窗台花 */
  ctx.beginPath();ctx.moveTo(win.x,win.y-56);ctx.lineTo(win.x,win.y-38);ctx.stroke();
  ctx.save();ctx.globalCompositeOperation="lighter";
  var g=ctx.createRadialGradient(win.x,win.y-47,2,win.x,win.y-47,48);
  g.addColorStop(0,"rgba(190,233,255,.45)");g.addColorStop(1,"rgba(190,233,255,0)");
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(win.x,win.y-47,48,0,7);ctx.fill();ctx.restore();
}
function drawHouse(h){
  var c=iso(h.x,h.y);
  var sp=getSprite("house",
    Math.round(260*SPRITE_SS),Math.round(260*SPRITE_SS),
    Math.round(130*SPRITE_SS),Math.round(176*SPRITE_SS),function(cc){
      cc.scale(SPRITE_SS,SPRITE_SS);
      drawHouseAt({x:0,y:0});
    });
  if(sp)drawSprite(sp,c.x,c.y,false,1);
  else drawHouseAt(h);
}
function drawTreeBody(t){ /* 本地座標：原點在樹腳（sprite 快取共用） */
  var r=t.r*1.4;
  drawShadow(0,0,r*1.05,r*.62);
  ctx.strokeStyle="#5a3c22";ctx.lineWidth=9;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(3,-26,0,-46);ctx.stroke();
  var cols=["#24503a","#2e4a34","#3a5a44","#7a2432"]; /* 綠樹＋灰燼 */
  [[0,-82,r],[-r*.55,-60,r*.74],[r*.55,-62,r*.78],[0,-108,r*.68],[-r*.3,-92,r*.55]].forEach(function(p,i){
    var g=ctx.createRadialGradient(p[0]-p[2]*.3,p[1]-p[2]*.35,3,p[0],p[1],p[2]);
    g.addColorStop(0,cols[(i+2)%4]);g.addColorStop(1,cols[i%3]);
    ctx.fillStyle=g;
    ctx.beginPath();ctx.arc(p[0],p[1],p[2],0,7);ctx.fill();
  });
  ctx.fillStyle="rgba(170,210,170,.20)";
  ctx.beginPath();ctx.arc(-r*.34,-104,r*.32,0,7);ctx.fill();
  /* 樹上花果點綴 */
  var tcols=["#8a1420","#c9a227","#ffffff"];
  for(var ti=0;ti<6;ti++){
    var ta=t.s*6.28+ti*1.13;
    ctx.fillStyle=tcols[ti%3];
    ctx.beginPath();ctx.arc(Math.cos(ta)*r*.62,-82+Math.sin(ta)*r*.5,3.2,0,7);ctx.fill();
  }
}
function drawTree(t){
  var c=iso(t.x,t.y);
  var rB=Math.round(t.r/6)*6,sB=Math.floor(t.s*4);
  var sp=getSprite("tree|"+rB+"|"+sB,
    Math.round(176*SPRITE_SS),Math.round(210*SPRITE_SS),
    Math.round(88*SPRITE_SS),Math.round(172*SPRITE_SS),function(cc){
      cc.scale(SPRITE_SS,SPRITE_SS);
      drawTreeBody({r:rB,s:sB/4+.125});
    });
  if(sp)drawSprite(sp,c.x,c.y,false,t.r/rB);
  else{ctx.save();ctx.translate(c.x,c.y);drawTreeBody(t);ctx.restore();}
}
function drawFenceBody(){ /* 本地座標：原點在柵欄腳 */
  ctx.fillStyle="#9a6b3f";rrPath(ctx,-4,-40,8,42,3);ctx.fill();
  ctx.beginPath();ctx.moveTo(-6.5,-40);ctx.lineTo(0,-53);ctx.lineTo(6.5,-40);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#b07f4a";ctx.lineWidth=5;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(-24,-18);ctx.lineTo(24,-58);ctx.stroke();
}
function drawFence(f){
  var c=iso(f.x,f.y);
  var sp=getSprite("fence",
    Math.round(64*SPRITE_SS),Math.round(84*SPRITE_SS),
    Math.round(32*SPRITE_SS),Math.round(66*SPRITE_SS),function(cc){
      cc.scale(SPRITE_SS,SPRITE_SS);
      drawFenceBody();
    });
  if(sp)drawSprite(sp,c.x,c.y,false,1);
  else{ctx.save();ctx.translate(c.x,c.y);drawFenceBody();ctx.restore();}
}

function drawTorch(t,now){
  var c=iso(t.x,t.y);
  groundEllipse(t.x,t.y,17,"rgba(0,0,0,.3)");
  ctx.strokeStyle="#2c1e10";ctx.lineWidth=5.4;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x,c.y-54);ctx.stroke();
  ctx.fillStyle="#4a3520";rrPath(ctx,c.x-8,c.y-62,16,12,3);ctx.fill();
  var fl=1+Math.sin(now*11+t.x*1.7)*.16;
  ctx.save();ctx.globalCompositeOperation="lighter";
  ctx.drawImage(glowSprite("fire"),c.x-104*fl,c.y-68-104*fl,208*fl,208*fl);
  ctx.fillStyle="#f97316";
  ctx.beginPath();ctx.ellipse(c.x,c.y-68,9*fl,17*fl,0,0,7);ctx.fill();
  ctx.fillStyle="#fde68a";
  ctx.beginPath();ctx.ellipse(c.x,c.y-64,4.6*fl,9*fl,0,0,7);ctx.fill();
  ctx.restore();
}
function drawCrownIcon(cx,cy,sc,now){
  ctx.save();ctx.translate(cx,cy);ctx.scale(sc,sc);
  ctx.globalCompositeOperation="lighter";
  ctx.drawImage(glowSprite("gold"),-58,-58,116,116);
  ctx.globalCompositeOperation="source-over";
  ctx.fillStyle="#ffd75e";ctx.strokeStyle="#b8860b";ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(-21,11);ctx.lineTo(-23,-9);ctx.lineTo(-11,2);
  ctx.lineTo(0,-18);ctx.lineTo(11,2);ctx.lineTo(23,-9);ctx.lineTo(21,11);
  ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle="#b01e24";ctx.beginPath();ctx.arc(0,4,4.2,0,7);ctx.fill();
  ctx.fillStyle="#2456a8";ctx.beginPath();ctx.arc(-12,5,3.2,0,7);ctx.fill();
  ctx.fillStyle="#1e7a3c";ctx.beginPath();ctx.arc(12,5,3.2,0,7);ctx.fill();
  ctx.restore();
}
function drawInnerGate(now,gt){ /* 內城左/右兩門各自繪製：金邊鐵門；未攻破時只有拿到王冠的血盟自由進出 */
  gt=gt||INNER_OBJS[0];
var gc=iso(gt.x,gt.y);
var topY=gc.y-118;
if(!gt.broken){
var doorTop=topY+34,doorBot=gc.y+30;
var openGap=crownHolder>=0?24:0; /* 持冠血盟自由進出：兩扇門向兩側半開，露出王座大廳通道 */
if(openGap){
  ctx.fillStyle="#4e3420";
  ctx.beginPath();
  ctx.moveTo(gc.x-openGap,doorTop+7);ctx.lineTo(gc.x+openGap,doorTop-7);
  ctx.lineTo(gc.x+openGap,doorBot-5);ctx.lineTo(gc.x-openGap,doorBot+5);
  ctx.closePath();ctx.fill();
  ctx.save();ctx.globalCompositeOperation="lighter";
  var og=ctx.createRadialGradient(gc.x,(doorTop+doorBot)/2,4,gc.x,(doorTop+doorBot)/2,86);
  og.addColorStop(0,"rgba(255,215,94,.5)");og.addColorStop(1,"rgba(255,215,94,0)");
  ctx.fillStyle=og;ctx.beginPath();ctx.arc(gc.x,(doorTop+doorBot)/2,86,0,7);ctx.fill();ctx.restore();
}
var lg=ctx.createLinearGradient(gc.x-76,0,gc.x+76,0);
lg.addColorStop(0,"#8a6535");lg.addColorStop(.5,"#6a4e34");lg.addColorStop(1,"#4e3420");
ctx.fillStyle=lg;
ctx.beginPath();
ctx.moveTo(gc.x-76,doorTop+22);ctx.lineTo(gc.x-openGap,doorTop+7);
ctx.lineTo(gc.x-openGap,doorBot+5);ctx.lineTo(gc.x-76,doorBot+17);
ctx.closePath();ctx.fill();
ctx.beginPath();
ctx.moveTo(gc.x+openGap,doorTop-7);ctx.lineTo(gc.x+76,doorTop-22);
ctx.lineTo(gc.x+76,doorBot-17);ctx.lineTo(gc.x+openGap,doorBot-5);
ctx.closePath();ctx.fill();
ctx.strokeStyle="rgba(216,178,90,.85)";ctx.lineWidth=3;
ctx.beginPath();ctx.moveTo(gc.x-76,doorTop+22);ctx.lineTo(gc.x-openGap,doorTop+7);
ctx.moveTo(gc.x+openGap,doorTop-7);ctx.lineTo(gc.x+76,doorTop-22);ctx.stroke();
if(!openGap){ctx.strokeStyle="rgba(20,12,6,.9)";ctx.lineWidth=3;
ctx.beginPath();ctx.moveTo(gc.x,doorTop);ctx.lineTo(gc.x,doorBot);ctx.stroke();}
ctx.fillStyle="rgba(38,44,56,.97)";
[.3,.68].forEach(function(f){
var yy=doorTop+(doorBot-doorTop)*f;
ctx.beginPath();
ctx.moveTo(gc.x-76,yy+17);ctx.lineTo(gc.x-openGap,yy+5);
ctx.lineTo(gc.x-openGap,yy+15);ctx.lineTo(gc.x-76,yy+27);
ctx.closePath();ctx.fill();
ctx.beginPath();
ctx.moveTo(gc.x+openGap,yy-5);ctx.lineTo(gc.x+76,yy-17);
ctx.lineTo(gc.x+76,yy-7);ctx.lineTo(gc.x+openGap,yy+5);
ctx.closePath();ctx.fill();
});
ctx.fillStyle="#ffd75e";
[-38,38].forEach(function(off){ctx.beginPath();ctx.arc(gc.x+off,doorTop+(doorBot-doorTop)*.5-off*.22,5,0,7);ctx.fill();});
var pct=gt.hp/INNER_MAX;
if(pct<.72){
ctx.strokeStyle="rgba(12,8,4,.92)";ctx.lineWidth=2.6;
ctx.beginPath();ctx.moveTo(gc.x-26,doorTop+28);ctx.lineTo(gc.x-12,doorTop+64);
ctx.lineTo(gc.x-30,doorTop+94);ctx.stroke();
if(pct<.45){ctx.beginPath();ctx.moveTo(gc.x+34,doorTop+16);ctx.lineTo(gc.x+18,doorTop+58);
ctx.lineTo(gc.x+40,doorTop+90);ctx.stroke();}
if(pct<.28){
ctx.save();ctx.globalCompositeOperation="lighter";
var fg=ctx.createRadialGradient(gc.x,doorBot-38,4,gc.x,doorBot-38,76);
fg.addColorStop(0,"rgba(249,115,22,.55)");fg.addColorStop(1,"rgba(249,115,22,0)");
ctx.fillStyle=fg;ctx.beginPath();ctx.arc(gc.x,doorBot-38,76,0,7);ctx.fill();ctx.restore();
}
}
}else{
ctx.fillStyle="#4a2f1a";
[[-62,14,-.5],[-30,24,.35],[4,18,-.2],[42,25,.55],[68,11,-.65]].forEach(function(pl){
ctx.save();ctx.translate(gc.x+pl[0],gc.y+pl[1]);ctx.rotate(pl[2]);
ctx.fillRect(-30,-5.5,60,11);ctx.restore();
});
groundEllipse(gt.x,gt.y+14,68,"rgba(90,70,50,.4)");
ctx.font="900 16px 'Noto Serif TC',serif";ctx.textAlign="center";
ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=4.4;
ctx.strokeText("內城門已破 — 衝進王座大廳！",gc.x,gc.y+64);
ctx.fillStyle="#2e7a44";ctx.fillText("內城門已破 — 衝進王座大廳！",gc.x,gc.y+64);
}
[-94,94].forEach(function(off){
ctx.fillStyle="#7c1d2d";ctx.strokeStyle="#d8b25a";ctx.lineWidth=1.8;
ctx.beginPath();ctx.moveTo(gc.x+off-13,topY+8);ctx.lineTo(gc.x+off+13,topY+8);
ctx.lineTo(gc.x+off+13,topY+56);ctx.lineTo(gc.x+off,topY+69);ctx.lineTo(gc.x+off-13,topY+56);
ctx.closePath();ctx.fill();ctx.stroke();
ctx.fillStyle="#ffd75e";ctx.beginPath();ctx.arc(gc.x+off,topY+33,4.8,0,7);ctx.fill();
});
if(phase===2){ctx.save();ctx.globalCompositeOperation="lighter";
[-84,84].forEach(function(off){
var bg=ctx.createRadialGradient(gc.x+off,gc.y+12,3,gc.x+off,gc.y+12,50);
bg.addColorStop(0,"rgba(251,146,60,.55)");bg.addColorStop(1,"rgba(251,146,60,0)");
ctx.fillStyle=bg;ctx.beginPath();ctx.arc(gc.x+off,gc.y+12,50,0,7);ctx.fill();
});ctx.restore();}
if(!gt.broken){
var bw=crownHolder>=0?360:182,bx=gc.x-bw/2,by=topY-40;
ctx.font="900 15px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=4.4;
var lab="🚪 "+gt.name+" "+Math.ceil(Math.max(0,gt.hp))+" / "+INNER_MAX+(crownHolder>=0?" · 👑"+FACTIONS[crownHolder].name+"自由進出":"");
ctx.strokeText(lab,gc.x,by-7);
ctx.fillStyle="#fde68a";ctx.fillText(lab,gc.x,by-7);
ctx.fillStyle="rgba(0,0,0,.8)";rrPath(ctx,bx-2,by-2,bw+4,15,4);ctx.fill();
ctx.fillStyle="#3a2408";rrPath(ctx,bx,by,bw,11,3);ctx.fill();
var gw=bw*clamp(gt.hp/INNER_MAX,0,1);
if(gw>0){var gg=ctx.createLinearGradient(bx,0,bx+bw,0);
gg.addColorStop(0,"#b45309");gg.addColorStop(.6,"#b87714");gg.addColorStop(1,"#fde68a");
ctx.fillStyle=gg;rrPath(ctx,bx,by,Math.max(7,gw),11,3);ctx.fill();}
}
ctx.fillStyle="#123c46";ctx.strokeStyle="#ffd75e";ctx.lineWidth=2.4;
ctx.fillRect(gc.x-56,topY-6,112,33);ctx.strokeRect(gc.x-56,topY-6,112,33);
ctx.fillStyle="#ffe9a8";ctx.font="900 18px 'Noto Serif TC',serif";ctx.textAlign="center";
ctx.fillText(gt.name.replace("內城","內 城 "),gc.x,topY+17);
groundEllipse(gt.x,gt.y,58,"rgba(90,70,45,.20)");
}
function drawThrone(now){ /* 王座大廳中央華麗王座，守護塔倒下後王冠掉落到王座 */
[[400,320,"#454a56",0],[338,268,"#525866",15],[276,216,"#606676",30]].forEach(function(L){
var x=THRONE.x-L[0]/2,y=THRONE.y-L[1]/2+86;
var b=isoRect(x,y,L[0],L[1],L[3]),b0=isoRect(x,y,L[0],L[1],0);
poly([b0[3],b0[2],b[2],b[3]],"#363b46");
poly([b0[1],b0[2],b[2],b[1]],"#404654");
poly(b,L[2],"rgba(0,0,0,.45)",1.4);
});
/* 王座兩側石柱與垂幡 */
[-168,168].forEach(function(off){
var pc=iso(THRONE.x+off,THRONE.y+18);
ctx.fillStyle="#4c5464";rrPath(ctx,pc.x-17,pc.y-168,34,168,7);ctx.fill();
ctx.fillStyle="rgba(255,255,255,.13)";ctx.fillRect(pc.x-17,pc.y-168,11,168);
ctx.strokeStyle="rgba(0,0,0,.5)";ctx.lineWidth=1.6;rrPath(ctx,pc.x-17,pc.y-168,34,168,7);ctx.stroke();
ctx.fillStyle="#d8b25a";ctx.fillRect(pc.x-21,pc.y-178,42,13);ctx.fillRect(pc.x-21,pc.y-16,42,13);
ctx.fillStyle=crownHolder>=0?FACTIONS[crownHolder].color:"#7c1d2d";
ctx.strokeStyle="#d8b25a";ctx.lineWidth=1.8;
ctx.beginPath();ctx.moveTo(pc.x-14,pc.y-158);ctx.lineTo(pc.x+14,pc.y-158);
ctx.lineTo(pc.x+14,pc.y-92);ctx.lineTo(pc.x,pc.y-78);ctx.lineTo(pc.x-14,pc.y-92);
ctx.closePath();ctx.fill();ctx.stroke();
ctx.fillStyle="#ffd75e";ctx.beginPath();ctx.arc(pc.x,pc.y-126,5.4,0,7);ctx.fill();
});
var c=iso(THRONE.x,THRONE.y);
/* 王座高背（深紅絨面＋金框＋尖頂） */
ctx.save();ctx.globalCompositeOperation="lighter";
var hg=ctx.createRadialGradient(c.x,c.y-118,6,c.x,c.y-118,150);
hg.addColorStop(0,"rgba(255,215,94,.42)");hg.addColorStop(1,"rgba(255,190,40,0)");
ctx.fillStyle=hg;ctx.beginPath();ctx.arc(c.x,c.y-118,150,0,7);ctx.fill();ctx.restore();
var bg2=ctx.createLinearGradient(c.x-62,0,c.x+62,0);
bg2.addColorStop(0,"#5c0f1e");bg2.addColorStop(.5,"#8e1b30");bg2.addColorStop(1,"#4a0b18");
ctx.fillStyle=bg2;ctx.strokeStyle="#d8b25a";ctx.lineWidth=4;
ctx.beginPath();
ctx.moveTo(c.x-58,c.y-18);ctx.lineTo(c.x-58,c.y-150);
ctx.quadraticCurveTo(c.x-58,c.y-196,c.x,c.y-212);
ctx.quadraticCurveTo(c.x+58,c.y-196,c.x+58,c.y-150);
ctx.lineTo(c.x+58,c.y-18);ctx.closePath();ctx.fill();ctx.stroke();
ctx.strokeStyle="rgba(255,215,94,.55)";ctx.lineWidth=2;
ctx.beginPath();
ctx.moveTo(c.x-44,c.y-28);ctx.lineTo(c.x-44,c.y-146);
ctx.quadraticCurveTo(c.x-44,c.y-182,c.x,c.y-196);
ctx.quadraticCurveTo(c.x+44,c.y-182,c.x+44,c.y-146);
ctx.lineTo(c.x+44,c.y-28);ctx.stroke();
/* 椅背獅首徽章與寶石 */
ctx.fillStyle="#ffd75e";ctx.beginPath();ctx.arc(c.x,c.y-152,17,0,7);ctx.fill();
ctx.strokeStyle="#b8860b";ctx.lineWidth=2.4;ctx.stroke();
ctx.fillStyle="#7c1d2d";ctx.beginPath();ctx.arc(c.x,c.y-152,8.5,0,7);ctx.fill();
[-34,34].forEach(function(off){
ctx.fillStyle="#2e5e8a";ctx.beginPath();ctx.arc(c.x+off,c.y-118,5.5,0,7);ctx.fill();
ctx.fillStyle="#c084fc";ctx.beginPath();ctx.arc(c.x+off,c.y-82,5,0,7);ctx.fill();
});
/* 座墊、扶手、椅腳 */
ctx.fillStyle="#a11f36";rrPath(ctx,c.x-56,c.y-44,112,30,9);ctx.fill();
ctx.strokeStyle="#d8b25a";ctx.lineWidth=3;rrPath(ctx,c.x-56,c.y-44,112,30,9);ctx.stroke();
[-70,52].forEach(function(off){
ctx.fillStyle="#6b4a1e";rrPath(ctx,c.x+off,c.y-78,18,62,7);ctx.fill();
ctx.strokeStyle="#d8b25a";ctx.lineWidth=2.2;rrPath(ctx,c.x+off,c.y-78,18,62,7);ctx.stroke();
ctx.fillStyle="#ffd75e";ctx.beginPath();ctx.arc(c.x+off+9,c.y-82,9,0,7);ctx.fill();
});
ctx.fillStyle="#3a2c18";ctx.fillRect(c.x-52,c.y-16,104,18);
ctx.strokeStyle="#d8b25a";ctx.lineWidth=2.2;ctx.strokeRect(c.x-52,c.y-16,104,18);
/* 王冠掉落後在王座上浮動發光（守護塔未倒時王冠在塔頂） */
var bob=Math.sin(now*2.6)*4;
if(phase===2&&!KING.alive&&crownDropped){
groundEllipse(THRONE.x,THRONE.y+44,86+Math.sin(now*4)*6,"rgba(255,215,94,.22)","rgba(255,215,94,.98)",3.6);
ctx.save();ctx.globalCompositeOperation="lighter";
var pg=ctx.createLinearGradient(c.x-36,0,c.x+36,0);
pg.addColorStop(0,"rgba(255,190,40,0)");pg.addColorStop(.5,"rgba(255,244,200,.6)");pg.addColorStop(1,"rgba(255,190,40,0)");
ctx.fillStyle=pg;ctx.fillRect(c.x-36,c.y-300,72,300);ctx.restore();
}
if(crownDropped)drawCrownIcon(c.x,c.y-64+bob,1.28,now);
ctx.font="900 17px 'Noto Serif TC',serif";ctx.textAlign="center";
ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=4.4;
var lab=crownHolder>=0?"👑 "+FACTIONS[crownHolder].name+"持有王冠 — 再打破中庭守護塔掉皇冠即可再奪冠，不需殺君主":
crownDropped?"👑 皇冠已從中庭守護塔掉落 — 可奪！":
"👑 中 庭 守 護 塔 · 打 破 掉 皇 冠 可 奪";
ctx.strokeText(lab,c.x,c.y-232);
ctx.fillStyle="#ffd75e";ctx.fillText(lab,c.x,c.y-232);
if(phase===2&&!crownDropped){
ctx.font="900 13.5px 'Noto Sans TC',sans-serif";
ctx.strokeText("打中庭守護塔掉皇冠可奪，不需再殺君主",c.x,c.y-210);
ctx.fillStyle="#fca5a5";ctx.fillText("打中庭守護塔掉皇冠可奪，不需再殺君主",c.x,c.y-210);
}
}
function drawKing(now){ /* 王座下的 反王肯恩：高大君主造型守護王冠 */
if(!KING.alive){
var dc=iso(KING_HOME.x,KING_HOME.y);
ctx.globalAlpha=.75;
ctx.font="900 15px 'Noto Serif TC',serif";ctx.textAlign="center";
ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=4.2;
ctx.strokeText("👑 反王肯恩已倒下 · 本輪不再復活",dc.x,dc.y-26);
ctx.fillStyle="#fca5a5";ctx.fillText("👑 反王肯恩已倒下 · 本輪不再復活",dc.x,dc.y-26);
ctx.globalAlpha=1;
return;
}
var c=iso(KING.x,KING.y);
var bob=KING.moving?Math.abs(Math.sin(KING.walk))*4.6:Math.sin(now*2.2)*1.3;
var swing=KING.swing>0?Math.sin((1-Math.max(0,KING.swing)/(KING.swingDur||.22))*Math.PI):0;
drawShadow(c.x,c.y+3,52,24);
groundEllipse(KING.x,KING.y,48+Math.sin(now*3.4)*3.5,"rgba(124,29,45,.28)","rgba(255,215,94,.9)",3.4);
groundEllipse(KING.x,KING.y,62,null,"rgba(245,158,11,.45)",2.2);
ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.6;
ctx.drawImage(glowSprite("gold"),c.x-86,c.y-58,172,92);ctx.restore();
var ksp=unitSprite("prince",1,true,KING.walk,KING.moving,swing);
if(ksp)drawSprite(ksp,c.x,c.y-bob,KING.dir<0,1.42);
else drawCharacter(ctx,{cls:"prince",faction:1,x:c.x,y:c.y,s:1.6,
flip:KING.dir<0,flash:KING.flash>0,bob:bob,walk:KING.walk,moving:KING.moving,swing:swing,guard:true});
if(KING.flash>0)drawGlow("white",c.x,c.y-bob-88,74,.45);
var ls=labelScale(),topY=c.y-212-bob-18*(ls-1); /* 電腦只顯示名字 */
ctx.font="900 "+Math.round(18*ls)+"px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=4.4;
ctx.strokeText("反王肯恩",c.x,topY-10*ls);
ctx.fillStyle="#ffd75e";ctx.fillText("反王肯恩",c.x,topY-10*ls);
}
function drawWitch(now){ /* 南城王座旁的魔女賽尼斯：紫袍魔法師、黑魔法懸浮、守城攻擊闖入者 */
if(!WITCH.alive)return;
var c=iso(WITCH.x,WITCH.y);
var bob=Math.sin(now*2.6)*4+(WITCH.moving?Math.abs(Math.sin(WITCH.walk))*3:0);
var swing=WITCH.swing>0?Math.sin((1-Math.max(0,WITCH.swing)/(WITCH.swingDur||.5))*Math.PI):0;
drawShadow(c.x,c.y+3,42,19);
groundEllipse(WITCH.x,WITCH.y,42+Math.sin(now*3.2)*3,"rgba(76,29,149,.3)","rgba(192,132,252,.9)",3.2);
ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.55;
ctx.drawImage(glowSprite("gold"),c.x-70,c.y-52,140,80);ctx.restore();
var wsp=unitSprite("mage",3,false,WITCH.walk,WITCH.moving,swing);
if(wsp)drawSprite(wsp,c.x,c.y-10-bob,WITCH.dir<0,1.22);
else drawCharacter(ctx,{cls:"mage",faction:3,x:c.x,y:c.y-10,s:1.35,
flip:WITCH.dir<0,flash:WITCH.flash>0,bob:bob,walk:WITCH.walk,moving:WITCH.moving,swing:swing});
if(WITCH.flash>0)drawGlow("white",c.x,c.y-bob-80,64,.45);
var ls=labelScale(),topY=c.y-196-bob-16*(ls-1); /* 電腦只顯示名字 */
ctx.font="900 "+Math.round(16*ls)+"px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=4.2;
ctx.strokeText("魔女賽尼斯",c.x,topY-10*ls);
ctx.fillStyle="#e9d5ff";ctx.fillText("魔女賽尼斯",c.x,topY-10*ls);
}
function drawMainVillageSign(){
  var v=MAIN_VILLAGE,c=iso(v.x,v.y-v.ry-16);
  ctx.strokeStyle="#2c1e10";ctx.lineWidth=7;
  ctx.beginPath();ctx.moveTo(c.x-52,c.y+18);ctx.lineTo(c.x-52,c.y-62);ctx.stroke();
  ctx.beginPath();ctx.moveTo(c.x+52,c.y+18);ctx.lineTo(c.x+52,c.y-62);ctx.stroke();
  var bg=ctx.createLinearGradient(0,c.y-118,0,c.y-54);
  bg.addColorStop(0,"#8a6a1e");bg.addColorStop(1,"#5c440e");
  ctx.fillStyle=bg;rrPath(ctx,c.x-118,c.y-120,236,68,10);ctx.fill();
  ctx.strokeStyle="#ffd75e";ctx.lineWidth=3;rrPath(ctx,c.x-118,c.y-120,236,68,10);ctx.stroke();
  ctx.textAlign="center";
  ctx.font="900 23px 'Noto Serif TC',serif";ctx.fillStyle="#fff3c4";
  ctx.fillText("🏰 亞丁城鎮",c.x,c.y-86);
  ctx.font="700 14px 'Noto Sans TC',sans-serif";ctx.fillStyle="#ffe9a8";
  ctx.fillText("主村·地圖正中央·路線匯集",c.x,c.y-62);
}
function drawShopNpc(n,now){ /* 商店 NPC：站在村裡，頭上有招牌，點他開商店 */
  var c=iso(n.x,n.y);
  groundEllipse(n.x,n.y,30,"rgba(0,0,0,.42)","rgba(255,215,94,.9)",2.8);
  ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.5;
  ctx.drawImage(glowSprite("gold"),c.x-54,c.y-44,108,72);ctx.restore();
  var bob=Math.sin(now*2.2+n.x)*1.2;
  var sp=unitSprite(n.cls,n.f,true,0,false,0);
  if(sp)drawSprite(sp,c.x,c.y-bob,false,1.02/1.13);
  else drawCharacter(ctx,{cls:n.cls,faction:n.f,x:c.x,y:c.y,s:1.02,flip:false,
    flash:false,bob:bob,walk:now*2,moving:false,swing:0,guard:true});
  /* 招牌 */
  ctx.strokeStyle="#2c1e10";ctx.lineWidth=4.4;
  ctx.beginPath();ctx.moveTo(c.x+34,c.y+6);ctx.lineTo(c.x+34,c.y-96);ctx.stroke();
  var bg=ctx.createLinearGradient(0,c.y-140,0,c.y-92);
  bg.addColorStop(0,"#7c2d12");bg.addColorStop(1,"#4a1a08");
  ctx.fillStyle=bg;rrPath(ctx,c.x-58,c.y-142,150,50,8);ctx.fill();
  ctx.strokeStyle="#ffd75e";ctx.lineWidth=2.6;rrPath(ctx,c.x-58,c.y-142,150,50,8);ctx.stroke();
  ctx.textAlign="center";
  ctx.font="900 16.5px 'Noto Sans TC',sans-serif";ctx.fillStyle="#ffe9a8";
  ctx.fillText(n.label,c.x+17,c.y-118);
  ctx.font="700 12px 'Noto Sans TC',sans-serif";ctx.fillStyle="#fde68a";
  ctx.fillText(n.sub,c.x+17,c.y-99);
  var ls=labelScale();
  ctx.font="900 "+Math.round(12*ls)+"px 'Noto Sans TC',sans-serif";
  ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=2.6;
  ctx.strokeText("點我買東西",c.x,c.y-152-8*(ls-1));
  ctx.fillStyle="#ffd75e";ctx.fillText("點我買東西",c.x,c.y-152-8*(ls-1));
}
function drawClanHouse(pl,now){ /* 主村盟屋：不顯示任何血盟圖示（無旗幟/招牌/名稱）；未買只留中性空地、買下只顯示房屋本體 */
  var owned=plotOwned(pl);
  if(!owned){groundEllipse(pl.x,pl.y,72,"rgba(60,48,30,.5)","rgba(216,178,90,.45)",2.2);return;}
  groundEllipse(pl.x,pl.y,150,"rgba(255,215,94,.08)","rgba(255,215,94,.4)",2.2);
  drawHouseAt({x:pl.x,y:pl.y});
}
function drawVillageProp(pr,now){ /* 大村莊設施：市集攤位／訓練木人／貨箱酒桶／燈籠柱 */
var c=iso(pr.x,pr.y),f=FACTIONS[pr.f];
groundEllipse(pr.x,pr.y,pr.kind==="stall"?52:34,"rgba(0,0,0,.38)");
if(pr.kind==="stall"){
ctx.fillStyle="#5d4326";rrPath(ctx,c.x-46,c.y-34,92,36,5);ctx.fill();
ctx.strokeStyle="rgba(20,14,8,.7)";ctx.lineWidth=2;rrPath(ctx,c.x-46,c.y-34,92,36,5);ctx.stroke();
[-40,34].forEach(function(off){
ctx.strokeStyle="#3a2a16";ctx.lineWidth=5;
ctx.beginPath();ctx.moveTo(c.x+off,c.y);ctx.lineTo(c.x+off,c.y-84);ctx.stroke();
});
ctx.fillStyle=f.color;
ctx.beginPath();
ctx.moveTo(c.x-58,c.y-78);ctx.lineTo(c.x,c.y-104);ctx.lineTo(c.x+58,c.y-78);
ctx.lineTo(c.x+46,c.y-64);ctx.lineTo(c.x-46,c.y-64);ctx.closePath();ctx.fill();
ctx.strokeStyle="rgba(0,0,0,.55)";ctx.lineWidth=2;ctx.stroke();
ctx.fillStyle="rgba(255,255,255,.85)";
[-34,-12,12,34].forEach(function(off){ctx.fillRect(c.x+off-4,c.y-84+Math.abs(off)*.28,8,17);});
var goods=["#b87714","#b01e24","#2e7a44","#2e5e8a","#c084fc"];
goods.forEach(function(col,i){
ctx.fillStyle=col;ctx.beginPath();ctx.arc(c.x-32+i*16,c.y-40,7,0,7);ctx.fill();
});
ctx.font="900 12px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
ctx.strokeStyle="rgba(0,0,0,.85)";ctx.lineWidth=2.6;
ctx.strokeText("市集",c.x,c.y+18);ctx.fillStyle="#ffe9a8";ctx.fillText("市集",c.x,c.y+18);
}else if(pr.kind==="dummy"){
ctx.strokeStyle="#4a3520";ctx.lineWidth=7;ctx.lineCap="round";
ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x,c.y-72);ctx.stroke();
ctx.lineWidth=6;
ctx.beginPath();ctx.moveTo(c.x-34,c.y-56);ctx.lineTo(c.x+34,c.y-56);ctx.stroke();
ctx.fillStyle="#8a6b42";rrPath(ctx,c.x-17,c.y-76,34,52,9);ctx.fill();
ctx.strokeStyle="rgba(40,26,12,.75)";ctx.lineWidth=2;rrPath(ctx,c.x-17,c.y-76,34,52,9);ctx.stroke();
ctx.strokeStyle="#d8b25a";ctx.lineWidth=3;
ctx.beginPath();ctx.arc(c.x,c.y-52,11,0,7);ctx.stroke();
ctx.beginPath();ctx.arc(c.x,c.y-52,4.5,0,7);ctx.stroke();
ctx.fillStyle="#c9a45c";ctx.beginPath();ctx.arc(c.x,c.y-88,12,0,7);ctx.fill();
ctx.font="900 12px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
ctx.strokeStyle="rgba(0,0,0,.85)";ctx.lineWidth=2.6;
ctx.strokeText("訓練木人",c.x,c.y+18);ctx.fillStyle="#e8dcc0";ctx.fillText("訓練木人",c.x,c.y+18);
}else if(pr.kind==="crates"){
ctx.fillStyle="#6f5130";rrPath(ctx,c.x-38,c.y-34,40,36,4);ctx.fill();
ctx.fillStyle="#7d5c36";rrPath(ctx,c.x-6,c.y-52,38,54,4);ctx.fill();
ctx.strokeStyle="rgba(30,20,10,.75)";ctx.lineWidth=2.2;
rrPath(ctx,c.x-38,c.y-34,40,36,4);ctx.stroke();
rrPath(ctx,c.x-6,c.y-52,38,54,4);ctx.stroke();
ctx.beginPath();ctx.moveTo(c.x-38,c.y-34);ctx.lineTo(c.x+2,c.y+2);
ctx.moveTo(c.x-6,c.y-52);ctx.lineTo(c.x+32,c.y+2);ctx.stroke();
ctx.fillStyle="#5d4326";
ctx.beginPath();ctx.ellipse(c.x+42,c.y-16,15,19,0,0,7);ctx.fill();
ctx.strokeStyle="#d8b25a";ctx.lineWidth=2.4;
ctx.beginPath();ctx.ellipse(c.x+42,c.y-24,15,6,0,0,7);ctx.stroke();
ctx.beginPath();ctx.ellipse(c.x+42,c.y-8,15,6,0,0,7);ctx.stroke();
}else{ /* lantern */
ctx.strokeStyle="#2c2114";ctx.lineWidth=5;ctx.lineCap="round";
ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x,c.y-76);ctx.stroke();
ctx.beginPath();ctx.moveTo(c.x,c.y-76);ctx.lineTo(c.x+20,c.y-76);ctx.stroke();
var sway=Math.sin(now*2.4+pr.x)*2.5;
ctx.save();ctx.globalCompositeOperation="lighter";
ctx.drawImage(glowSprite("fire"),c.x+20+sway-52,c.y-66-52,104,104);ctx.restore();
ctx.fillStyle="#fbbf24";rrPath(ctx,c.x+11+sway,c.y-74,18,24,6);ctx.fill();
ctx.strokeStyle="#7c2d12";ctx.lineWidth=2;rrPath(ctx,c.x+11+sway,c.y-74,18,24,6);ctx.stroke();
ctx.fillStyle="#fff7cc";ctx.beginPath();ctx.ellipse(c.x+20+sway,c.y-62,4.5,7,0,0,7);ctx.fill();
}
}
function drawMonsterBody(m,now,leg,sw){ /* ctx 已平移到腳底、面朝右（sprite 快取共用） */
  ctx.lineJoin="round";ctx.lineCap="round";
  if(m.type==="wolf"){
    ctx.strokeStyle="#4b5563";ctx.lineWidth=7;
    ctx.beginPath();ctx.moveTo(-24,-34);ctx.quadraticCurveTo(-40,-44,-38,-58);ctx.stroke();
    limb(ctx,-16,-26,-18-leg,-4,8,"#374151");limb(ctx,14,-26,16+leg,-4,8,"#374151");
    limb(ctx,-6,-24,-4+leg,-4,8,"#4b5563");limb(ctx,22,-24,24-leg,-4,8,"#4b5563");
    var wg=ctx.createLinearGradient(0,-58,0,-22);wg.addColorStop(0,"#6b7280");wg.addColorStop(1,"#374151");
    ctx.fillStyle=wg;ellPath(ctx,0,-38,30,17);ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.45)";ctx.lineWidth=1.6;ctx.stroke();
    ctx.fillStyle="#4b5563";ellPath(ctx,28,-50,14,12);ctx.fill();
    ctx.beginPath();ctx.moveTo(18,-60);ctx.lineTo(22,-72);ctx.lineTo(27,-60);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(30,-61);ctx.lineTo(36,-72);ctx.lineTo(39,-59);ctx.closePath();ctx.fill();
    ctx.fillStyle="#9ca3af";ellPath(ctx,42,-45,10,6.5);ctx.fill();
    ctx.fillStyle="#111827";ellPath(ctx,51,-47,3,3);ctx.fill();
    ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(44,-40);ctx.lineTo(47,-33);ctx.lineTo(49,-40);ctx.closePath();ctx.fill();
    ctx.fillStyle="#b01e24";ellPath(ctx,31,-53,2.6,2.6);ctx.fill();
  }else if(m.type==="goblin"){
    limb(ctx,-7,-30,-8-leg,-4,9,"#3f6212");limb(ctx,7,-30,8+leg,-4,9,"#3f6212");
    ctx.fillStyle="#38600e";ellPath(ctx,0,-44,17,20);ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.45)";ctx.lineWidth=1.6;ctx.stroke();
    ctx.fillStyle="#7c4a21";ctx.fillRect(-15,-38,30,8);
    ctx.fillStyle="#4a7a14";ellPath(ctx,0,-74,14,13);ctx.fill();
    ctx.beginPath();ctx.moveTo(-12,-78);ctx.lineTo(-30,-86);ctx.lineTo(-13,-68);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(12,-78);ctx.lineTo(30,-86);ctx.lineTo(13,-68);ctx.closePath();ctx.fill();
    ctx.fillStyle="#8a141c";ellPath(ctx,-5,-75,2.4,2.4);ctx.fill();ellPath(ctx,5,-75,2.4,2.4);ctx.fill();
    ctx.strokeStyle="#365314";ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(0,-66,6,.3,Math.PI-.3);ctx.stroke();
    limb(ctx,14,-54,24,-40-sw*16,9,"#38600e");
    ctx.save();ctx.translate(25,-40-sw*16);ctx.rotate(-.7-sw);
    ctx.fillStyle="#e5e7eb";ctx.beginPath();ctx.moveTo(-3,-4);ctx.lineTo(0,-30);ctx.lineTo(3,-4);ctx.closePath();ctx.fill();
    ctx.restore();
  }else if(m.type==="skeleton"){
    limb(ctx,-7,-38,-8-leg,-4,7,"#d6d3cd");limb(ctx,7,-38,8+leg,-4,7,"#d6d3cd");
    ctx.strokeStyle="#e7e5e0";ctx.lineWidth=4;
    [-58,-50,-42].forEach(function(y){ctx.beginPath();ctx.arc(0,y,14,.15,Math.PI-.15);ctx.stroke();});
    ctx.beginPath();ctx.moveTo(0,-66);ctx.lineTo(0,-34);ctx.stroke();
    limb(ctx,-14,-62,-22,-44+leg*.5,7,"#d6d3cd");
    limb(ctx,14,-62,23,-46-sw*14,7,"#d6d3cd");
    ctx.save();ctx.translate(24,-46-sw*14);ctx.rotate(-.5-sw*1.2);
    ctx.fillStyle="#cbd5e1";ctx.beginPath();ctx.moveTo(-3,-4);ctx.lineTo(0,-42);ctx.lineTo(3,-4);ctx.closePath();ctx.fill();
    ctx.fillStyle="#78716c";ctx.fillRect(-8,-6,16,4);ctx.restore();
    ctx.fillStyle="#f5f5f0";ellPath(ctx,0,-82,15,16);ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.4)";ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle="#111827";ellPath(ctx,-6,-84,4,5);ctx.fill();ellPath(ctx,6,-84,4,5);ctx.fill();
    ctx.fillStyle="#f97316";ellPath(ctx,-6,-84,1.8,1.8);ctx.fill();ellPath(ctx,6,-84,1.8,1.8);ctx.fill();
    ctx.strokeStyle="#78716c";ctx.lineWidth=2;
    [-6,-2,2,6].forEach(function(x){ctx.beginPath();ctx.moveTo(x,-70);ctx.lineTo(x,-64);ctx.stroke();});
  }else if(m.type==="troll"){
    limb(ctx,-13,-42,-15-leg,-4,15,"#4d5b3a");limb(ctx,13,-42,15+leg,-4,15,"#4d5b3a");
    var tg=ctx.createLinearGradient(0,-92,0,-34);tg.addColorStop(0,"#718355");tg.addColorStop(1,"#42502f");
    ctx.fillStyle=tg;ellPath(ctx,0,-62,27,32);ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.5)";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#5d4429";ctx.fillRect(-24,-46,48,10);
    limb(ctx,-24,-78,-36,-48+leg*.5,15,"#5b6d43");
    limb(ctx,24,-78,37,-52-sw*20,15,"#5b6d43");
    ctx.save();ctx.translate(38,-52-sw*20);ctx.rotate(.5-sw*1.1);
    ctx.fillStyle="#6b4423";rrPath(ctx,-6,-52,13,54,6);ctx.fill();
    ctx.fillStyle="#54351b";ellPath(ctx,0,-52,10,12);ctx.fill();ctx.restore();
    ctx.fillStyle="#7d9260";ellPath(ctx,0,-104,18,16);ctx.fill();
    ctx.fillStyle="#2f3a22";ellPath(ctx,-7,-106,3,3.4);ctx.fill();ellPath(ctx,7,-106,3,3.4);ctx.fill();
    ctx.fillStyle="#fef3c7";
    ctx.beginPath();ctx.moveTo(-10,-92);ctx.lineTo(-7,-104);ctx.lineTo(-3,-92);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(10,-92);ctx.lineTo(7,-104);ctx.lineTo(3,-92);ctx.closePath();ctx.fill();
  }else if(m.type==="spider"){
    ctx.strokeStyle="#2e2438";ctx.lineWidth=5;
    for(var li=0;li<4;li++){
      var lx=-14+li*11;
      ctx.beginPath();ctx.moveTo(lx,-26);ctx.quadraticCurveTo(lx-16,-44,lx-24,-6);ctx.stroke();
      ctx.beginPath();ctx.moveTo(lx,-24);ctx.quadraticCurveTo(lx+4,-46,lx+16,-8);ctx.stroke();
    }
    var sg=ctx.createLinearGradient(0,-48,0,-12);sg.addColorStop(0,"#4c3a5e");sg.addColorStop(1,"#241a30");
    ctx.fillStyle=sg;ellPath(ctx,-10,-28,25,18);ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.5)";ctx.lineWidth=1.6;ctx.stroke();
    ctx.fillStyle="#6a2ea8";ellPath(ctx,-14,-34,7,5);ctx.fill();
    ctx.fillStyle="#382a48";ellPath(ctx,17,-30,14,12);ctx.fill();
    ctx.fillStyle="#b01e24";
    ellPath(ctx,22,-34,2.6,2.6);ctx.fill();ellPath(ctx,28,-31,2.2,2.2);ctx.fill();
    ellPath(ctx,21,-27,2,2);ctx.fill();ellPath(ctx,27,-25,1.8,1.8);ctx.fill();
    ctx.fillStyle="#e5e7eb";
    ctx.beginPath();ctx.moveTo(26,-20);ctx.lineTo(29,-9);ctx.lineTo(32,-20);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(17,-19);ctx.lineTo(19,-9);ctx.lineTo(22,-19);ctx.closePath();ctx.fill();
  }else if(m.type==="zombie"){
    limb(ctx,-7,-34,-8-leg,-4,10,"#3f4a3a");limb(ctx,7,-34,8+leg,-4,10,"#46523f");
    ctx.fillStyle="#5b6650";ellPath(ctx,0,-52,17,22);ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.45)";ctx.lineWidth=1.6;ctx.stroke();
    ctx.fillStyle="#6d4c2f";ctx.fillRect(-15,-44,30,7);
    limb(ctx,-13,-64,16,-58+leg*.4,9,"#7d8a6a"); /* 雙臂前伸 */
    limb(ctx,13,-66,30,-60-sw*10,9,"#87936f");
    ctx.fillStyle="#93a37c";ellPath(ctx,2,-86,14,15);ctx.fill();
    ctx.fillStyle="#1c2416";ellPath(ctx,-3,-88,3,3.6);ctx.fill();ellPath(ctx,8,-88,3,3.6);ctx.fill();
    ctx.fillStyle="#fef08a";ellPath(ctx,-3,-88,1.3,1.3);ctx.fill();ellPath(ctx,8,-88,1.3,1.3);ctx.fill();
    ctx.strokeStyle="#33402a";ctx.lineWidth=2.6;
    ctx.beginPath();ctx.moveTo(-4,-74);ctx.lineTo(9,-76);ctx.stroke();
  }else if(m.type==="orc"){
    limb(ctx,-11,-40,-13-leg,-4,14,"#4a3b28");limb(ctx,11,-40,13+leg,-4,14,"#4a3b28");
    var og=ctx.createLinearGradient(0,-92,0,-32);og.addColorStop(0,"#5f7a3d");og.addColorStop(1,"#3c5226");
    ctx.fillStyle=og;ellPath(ctx,0,-62,25,31);ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.5)";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#6b4423";ctx.fillRect(-22,-46,44,10);
    ctx.fillStyle="#8a8f98";ellPath(ctx,-24,-84,13,9);ctx.fill();ellPath(ctx,24,-84,13,9);ctx.fill();
    limb(ctx,-24,-76,-34,-50+leg*.5,14,"#52703a");
    limb(ctx,24,-76,36,-54-sw*20,14,"#52703a");
    ctx.save();ctx.translate(37,-54-sw*20);ctx.rotate(.4-sw*1.2);
    ctx.fillStyle="#6b4423";rrPath(ctx,-3,-46,7,48,3);ctx.fill();
    ctx.fillStyle="#cbd5e1";ctx.beginPath();ctx.moveTo(3,-46);ctx.quadraticCurveTo(26,-38,22,-16);
    ctx.quadraticCurveTo(12,-24,3,-22);ctx.closePath();ctx.fill();ctx.restore();
    ctx.fillStyle="#6d8a48";ellPath(ctx,0,-102,17,15);ctx.fill();
    ctx.fillStyle="#241a10";ctx.beginPath();ctx.moveTo(-6,-114);ctx.lineTo(0,-130);ctx.lineTo(7,-114);ctx.closePath();ctx.fill();
    ctx.fillStyle="#7f1d1d";ellPath(ctx,-6,-104,2.8,2.8);ctx.fill();ellPath(ctx,6,-104,2.8,2.8);ctx.fill();
    ctx.fillStyle="#fef3c7";
    ctx.beginPath();ctx.moveTo(-9,-90);ctx.lineTo(-6,-101);ctx.lineTo(-2,-90);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(9,-90);ctx.lineTo(6,-101);ctx.lineTo(2,-90);ctx.closePath();ctx.fill();
  }else if(m.type==="gargoyle"){
    ctx.fillStyle="#3d4454"; /* 蝠翼 */
    ctx.beginPath();ctx.moveTo(-12,-78);ctx.quadraticCurveTo(-58,-112,-64,-66);
    ctx.quadraticCurveTo(-46,-76,-40,-58);ctx.quadraticCurveTo(-28,-68,-16,-56);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(12,-78);ctx.quadraticCurveTo(54,-110,60,-64);
    ctx.quadraticCurveTo(44,-74,38,-56);ctx.quadraticCurveTo(27,-66,16,-54);ctx.closePath();ctx.fill();
    ctx.strokeStyle="rgba(148,163,184,.5)";ctx.lineWidth=1.8;ctx.stroke();
    limb(ctx,-10,-36,-14-leg,-4,13,"#4b5468");limb(ctx,10,-36,14+leg,-4,13,"#4b5468");
    var gg=ctx.createLinearGradient(0,-92,0,-30);gg.addColorStop(0,"#6b768c");gg.addColorStop(1,"#39415a");
    ctx.fillStyle=gg;ellPath(ctx,0,-60,23,30);ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.5)";ctx.lineWidth=2;ctx.stroke();
    limb(ctx,-20,-74,-32,-44+leg*.5,12,"#57627a");
    limb(ctx,20,-74,33,-48-sw*18,12,"#57627a");
    ctx.fillStyle="#e5e7eb";
    [-38,-32,-26].forEach(function(cx2){ctx.beginPath();ctx.moveTo(cx2,-44);ctx.lineTo(cx2+2,-32);ctx.lineTo(cx2+5,-44);ctx.closePath();ctx.fill();});
    ctx.fillStyle="#79839c";ellPath(ctx,0,-100,16,15);ctx.fill();
    ctx.fillStyle="#39415a";
    ctx.beginPath();ctx.moveTo(-13,-108);ctx.quadraticCurveTo(-24,-126,-14,-132);ctx.quadraticCurveTo(-8,-120,-6,-110);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(13,-108);ctx.quadraticCurveTo(24,-126,14,-132);ctx.quadraticCurveTo(8,-120,6,-110);ctx.closePath();ctx.fill();
    ctx.save();ctx.globalCompositeOperation="lighter";
    ctx.fillStyle="#facc15";ellPath(ctx,-6,-102,2.8,2.8);ctx.fill();ellPath(ctx,6,-102,2.8,2.8);ctx.fill();
    ctx.restore();
    ctx.fillStyle="#fef3c7";
    ctx.beginPath();ctx.moveTo(-7,-88);ctx.lineTo(-4,-97);ctx.lineTo(-1,-88);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(7,-88);ctx.lineTo(4,-97);ctx.lineTo(1,-88);ctx.closePath();ctx.fill();
  }else if(m.type==="darkelf"){
    limb(ctx,-7,-40,-8-leg,-4,9,"#2a2438");limb(ctx,7,-40,8+leg,-4,9,"#2a2438");
    var dg=ctx.createLinearGradient(0,-88,0,-34);dg.addColorStop(0,"#3b3157");dg.addColorStop(1,"#1d1830");
    ctx.fillStyle=dg;ellPath(ctx,0,-60,16,27);ctx.fill();
    ctx.strokeStyle="rgba(168,85,247,.6)";ctx.lineWidth=1.8;ctx.stroke();
    ctx.fillStyle="#7e57c2";ctx.fillRect(-14,-48,28,6);
    limb(ctx,-14,-74,-23,-52+leg*.5,8,"#4a3f6e");
    limb(ctx,14,-74,24,-56-sw*16,8,"#4a3f6e");
    ctx.save();ctx.translate(25,-56-sw*16);ctx.rotate(-.6-sw*1.3);
    ctx.fillStyle="#3a4258";ctx.beginPath();ctx.moveTo(-2.6,-4);ctx.lineTo(0,-34);ctx.lineTo(2.6,-4);ctx.closePath();ctx.fill();
    ctx.fillStyle="#6a2ea8";ctx.fillRect(-7,-6,14,4);ctx.restore();
    ctx.fillStyle="#8d7bb8";ellPath(ctx,0,-96,13,14);ctx.fill();
    ctx.fillStyle="#e5e7eb"; /* 白髮 */
    ctx.beginPath();ctx.moveTo(-13,-100);ctx.quadraticCurveTo(-16,-70,-10,-58);
    ctx.quadraticCurveTo(-6,-84,-4,-96);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(13,-100);ctx.quadraticCurveTo(16,-70,10,-58);
    ctx.quadraticCurveTo(6,-84,4,-96);ctx.closePath();ctx.fill();
    ellPath(ctx,0,-104,14,9);ctx.fill();
    ctx.fillStyle="#8d7bb8"; /* 長耳 */
    ctx.beginPath();ctx.moveTo(-11,-98);ctx.lineTo(-26,-106);ctx.lineTo(-12,-88);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(11,-98);ctx.lineTo(26,-106);ctx.lineTo(12,-88);ctx.closePath();ctx.fill();
    ctx.fillStyle="#f472b6";ellPath(ctx,-5,-96,2.4,2.4);ctx.fill();ellPath(ctx,5,-96,2.4,2.4);ctx.fill();
  }else{ /* wraith 暗影騎士 */
    var fl=now?Math.sin(now*3+m.homeY)*3:0;
    ctx.translate(0,fl-4);
    var cg2=ctx.createLinearGradient(0,-104,0,-2);
    cg2.addColorStop(0,"#1f2433");cg2.addColorStop(1,"rgba(8,10,18,.92)");
    ctx.fillStyle=cg2;
    ctx.beginPath();ctx.moveTo(-18,-84);
    ctx.bezierCurveTo(-26,-50,-24,-22,-28,-4);
    ctx.quadraticCurveTo(-14,-12,-7,-4);ctx.quadraticCurveTo(0,-13,7,-4);
    ctx.quadraticCurveTo(15,-12,27,-4);
    ctx.bezierCurveTo(23,-26,25,-56,17,-84);
    ctx.quadraticCurveTo(0,-94,-18,-84);ctx.closePath();ctx.fill();
    ctx.strokeStyle="rgba(168,85,247,.65)";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#111827";ellPath(ctx,0,-92,14,15);ctx.fill();
    ctx.save();ctx.globalCompositeOperation="lighter";
    ctx.fillStyle="#c084fc";ellPath(ctx,-5,-93,2.8,2.8);ctx.fill();ellPath(ctx,5,-93,2.8,2.8);ctx.fill();
    ctx.restore();
    limb(ctx,15,-72,25,-52-sw*16,10,"#232a3d");
    ctx.save();ctx.translate(26,-52-sw*16);ctx.rotate(-.55-sw*1.3);
    var bg2=ctx.createLinearGradient(0,0,0,-52);bg2.addColorStop(0,"#64748b");bg2.addColorStop(1,"#3a4258");
    ctx.fillStyle=bg2;ctx.beginPath();ctx.moveTo(-3.6,-5);ctx.lineTo(0,-54);ctx.lineTo(3.6,-5);ctx.closePath();ctx.fill();
    ctx.fillStyle="#7e57c2";ctx.fillRect(-9,-7,18,4.6);ctx.restore();
  }
}
function monsterSprite(m,swing){
  var frame=m.moving?Math.floor((((m.walk%(Math.PI*2))+Math.PI*2)/(Math.PI/4)))%8:-1;
  var sw=swing>.25?1:0;
  return getSprite("m|"+m.type+"|"+frame+"|"+sw,
    Math.round(176*SPRITE_SS),Math.round(200*SPRITE_SS),
    Math.round(84*SPRITE_SS),Math.round(180*SPRITE_SS),function(c){
      c.scale(SPRITE_SS,SPRITE_SS);
      drawMonsterBody(m,0,frame<0?0:Math.sin((frame+.5)*Math.PI/4)*8,sw?.85:0);
    });
}
function drawMonster(m,now){
  var c=iso(m.x,m.y);
  var bob=m.moving?Math.abs(Math.sin(m.walk))*3.4:Math.sin(now*2.2+m.homeX)*1.2;
  var swing=m.swing>0?Math.sin((1-Math.max(0,m.swing)/(m.swingDur||.2))*Math.PI):0;
  if(m.isBoss){ /* 🌌 世界王：體型巨大、紫金光圈、專屬名稱與大血條 */
    var bscale=m.scale||2.1;
    drawShadow(c.x,c.y+3,82,38);
    groundEllipse(m.x,m.y,80+Math.sin(now*4)*5,"rgba(88,28,135,.32)","rgba(232,121,249,.95)",4.4);
    groundEllipse(m.x,m.y,102,null,"rgba(255,215,94,.75)",3);
    groundEllipse(m.x,m.y,120+Math.sin(now*2.8)*6,null,"rgba(192,132,252,.45)",2.4);
    ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.5;
    ctx.drawImage(glowSprite("fire"),c.x-110,c.y-70,220,120);ctx.restore();
    var bsp=monsterSprite(m,swing);
    if(bsp)drawSprite(bsp,c.x,c.y-bob,m.dir<0,bscale);
    else{ctx.save();ctx.translate(c.x,c.y-bob);ctx.scale((m.dir<0?-1:1)*bscale,bscale);
      drawMonsterBody(m,now,m.moving?Math.sin(m.walk)*8:0,swing);ctx.restore();}
    if(m.flash>0)drawGlow("white",c.x,c.y-bob-100,95,.45);
    var bls=labelScale(),bw=168*bls,btop=c.y-252-bob-16*(bls-1);
    ctx.font="900 "+Math.round(19*bls)+"px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
    var blab="🌌 世界王 Lv."+m.lv+" "+m.name;
    ctx.strokeStyle="rgba(0,0,0,.92)";ctx.lineWidth=5;
    ctx.strokeText(blab,c.x,btop-12*bls);
    ctx.fillStyle="#f5d0fe";ctx.fillText(blab,c.x,btop-12*bls);
    ctx.fillStyle="rgba(0,0,0,.85)";rrPath(ctx,c.x-bw/2-2,btop-2,bw+4,19*bls,5);ctx.fill();
    ctx.fillStyle="#450a0a";rrPath(ctx,c.x-bw/2,btop,bw,14*bls,4);ctx.fill();
    var bkw=bw*clamp(m.hp/m.maxHp,0,1);
    if(bkw>0){var bgd=ctx.createLinearGradient(c.x-bw/2,0,c.x+bw/2,0);
      bgd.addColorStop(0,"#a21caf");bgd.addColorStop(.55,"#e879f9");bgd.addColorStop(1,"#fde68a"); /* 神話紫金血條 */
      ctx.fillStyle=bgd;rrPath(ctx,c.x-bw/2,btop,Math.max(8,bkw),14*bls,4);ctx.fill();}
    ctx.font="900 "+Math.round(12*bls)+"px 'Noto Sans TC',sans-serif";
    var bhp=Math.ceil(m.hp)+" / "+m.maxHp;
    ctx.strokeStyle="rgba(0,0,0,.92)";ctx.lineWidth=2.6;
    ctx.strokeText(bhp,c.x,btop+12*bls);
    ctx.fillStyle="#fff7dd";ctx.fillText(bhp,c.x,btop+12*bls);
    if(m.poisonT>0){ctx.font=Math.round(20*bls)+"px sans-serif";ctx.fillText("☠️",c.x+bw/2+16*bls,btop+2*bls);}
    return;
  }
  drawShadow(c.x,c.y+2,38,18);
  groundEllipse(m.x,m.y,(m.type==="troll"||m.type==="orc"||m.type==="gargoyle")?34:26,null,"rgba(163,230,53,.55)",2.2);
  var sp=monsterSprite(m,swing);
  if(sp)drawSprite(sp,c.x,c.y-bob,m.dir<0,1);
  else{ctx.save();ctx.translate(c.x,c.y-bob);ctx.scale(m.dir<0?-1:1,1);
    drawMonsterBody(m,now,m.moving?Math.sin(m.walk)*8:0,swing);ctx.restore();}
  if(m.flash>0)drawGlow("white",c.x,c.y-bob-52,54,.4);
  var ls2=labelScale();
  var topY=c.y-(m.type==="troll"?140:m.type==="wolf"?96:m.type==="spider"?84:126)-bob-10*(ls2-1),w=58*ls2;
  ctx.font="900 "+Math.round(13*ls2)+"px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
  var label="Lv."+m.lv+" "+m.name;
  ctx.strokeStyle="rgba(0,0,0,.88)";ctx.lineWidth=2.6;
  ctx.strokeText(label,c.x,topY-6);
  ctx.fillStyle="#d9f99d";ctx.fillText(label,c.x,topY-6);
  ctx.fillStyle="rgba(0,0,0,.74)";rrPath(ctx,c.x-w/2-1.5,topY-1.5,w+3,10*ls2,3);ctx.fill();
  ctx.fillStyle="#3f6212";rrPath(ctx,c.x-w/2,topY,w,7*ls2,3);ctx.fill();
  ctx.fillStyle="#a3e635";
  if(m.hp>0){rrPath(ctx,c.x-w/2,topY,Math.max(5,w*clamp(m.hp/m.maxHp,0,1)),7*ls2,3);ctx.fill();}
  if(m.poisonT>0){ctx.font=Math.round(15*ls2)+"px sans-serif";ctx.textAlign="center";ctx.fillText("☠️",c.x+w/2+12*ls2,topY+6*ls2);}
}

function drawDrop(d,now){ /* 掉落裝備：地上發光光圈＋光柱＋浮動圖示＋品質名稱 */
  var c=iso(d.x,d.y),q=QUALITIES[d.item.quality];
  var bob=Math.sin(now*3.2+d.id*1.7)*3.5,pulse=.78+.22*Math.sin(now*5+d.id);
  var fade=d.life-d.t<5?(Math.sin(now*10)>0?.45:1):1; /* 快消失時閃爍 */
  ctx.save();ctx.globalAlpha=fade;
  drawShadow(c.x,c.y+2,30,14);
  groundEllipse(d.x,d.y,30*pulse+9,"rgba(0,0,0,.28)",q.color,3.2);
  groundEllipse(d.x,d.y,17,null,q.color,2);
  if(d.item.quality>=5){ /* 🌌 神話掉落：紫金雙環＋星塵 */
    groundEllipse(d.x,d.y,46*pulse+12,null,"rgba(255,215,94,.9)",3);
    groundEllipse(d.x,d.y,58*pulse+14,null,"rgba(232,121,249,.65)",2.4);
    ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.55;
    ctx.drawImage(glowSprite("gold"),c.x-62,c.y-92,124,104);ctx.restore();
  }
  ctx.globalCompositeOperation="lighter";
  ctx.globalAlpha=fade*(.30+.18*pulse);
  ctx.strokeStyle=q.color;ctx.lineWidth=6;ctx.lineCap="round";
  var pillarH=d.item.quality>=5?124:78; /* 神話光柱更高 */
  ctx.beginPath();ctx.moveTo(c.x,c.y-4);ctx.lineTo(c.x,c.y-pillarH-bob);ctx.stroke();
  ctx.globalAlpha=fade*.5;ctx.lineWidth=2.4;ctx.strokeStyle="#ffffff";
  ctx.beginPath();ctx.moveTo(c.x,c.y-4);ctx.lineTo(c.x,c.y-pillarH-bob);ctx.stroke();
  if(d.item.quality>=5){ /* 紫金星塵繞光柱旋轉 */
    for(var spi=0;spi<8;spi++){
      var spa=now*2.6+spi*Math.PI/4+d.id;
      ctx.globalAlpha=fade*.9;ctx.fillStyle=spi%2?"#ffd75e":"#7a3a8a";
      ctx.beginPath();ctx.arc(c.x+Math.cos(spa)*26,c.y-58-bob+Math.sin(spa)*30,3.2,0,7);ctx.fill();
    }
  }
  ctx.globalCompositeOperation="source-over";ctx.globalAlpha=fade;
  /* 裝備圖示（原創手繪）：劍/弓/法杖/盔甲/盾/飾品 */
  ctx.save();ctx.translate(c.x,c.y-36-bob);
  ctx.strokeStyle=q.color;ctx.fillStyle=q.color;ctx.lineWidth=2.6;ctx.lineCap="round";ctx.lineJoin="round";
  ctx.shadowColor=q.color;ctx.shadowBlur=13;
  var slot=d.item.slot;
  if(slot==="weapon"&&d.item.clsReq==="rogue"){ /* 🗡️ 黑暗妖精雙刀掉落圖示 */
    ctx.beginPath();ctx.moveTo(-14,13);ctx.quadraticCurveTo(-15,-6,-6,-17);ctx.stroke();
    ctx.beginPath();ctx.moveTo(14,13);ctx.quadraticCurveTo(15,-6,6,-17);ctx.stroke();
    ctx.lineWidth=2.4;
    ctx.beginPath();ctx.moveTo(-18,7);ctx.lineTo(-9,16);ctx.stroke();
    ctx.beginPath();ctx.moveTo(18,7);ctx.lineTo(9,16);ctx.stroke();
    ctx.beginPath();ctx.arc(-15,17,3.2,0,7);ctx.fill();
    ctx.beginPath();ctx.arc(15,17,3.2,0,7);ctx.fill();
  }else if(slot==="weapon"&&d.item.clsReq==="elf"){
    ctx.beginPath();ctx.arc(-4,0,17,-1.15,1.15);ctx.stroke();
    ctx.lineWidth=1.8;ctx.beginPath();
    ctx.moveTo(-4+Math.cos(-1.15)*17,Math.sin(-1.15)*17);
    ctx.lineTo(-4+Math.cos(1.15)*17,Math.sin(1.15)*17);ctx.stroke();
    ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(17,0);ctx.stroke();
  }else if(slot==="weapon"&&d.item.clsReq==="mage"){
    ctx.beginPath();ctx.moveTo(-11,17);ctx.lineTo(8,-12);ctx.stroke();
    ctx.beginPath();ctx.arc(12,-16,7.5,0,7);ctx.fill();
    ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(9.5,-18.5,2.4,0,7);ctx.fill();
  }else if(slot==="weapon"){
    ctx.beginPath();ctx.moveTo(-13,14);ctx.lineTo(11,-13);ctx.stroke();
    ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(11,-13);ctx.lineTo(16,-18);ctx.lineTo(13,-8);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(-7,7);ctx.lineTo(1,15);ctx.stroke();
    ctx.beginPath();ctx.arc(-15,16,3.4,0,7);ctx.fill();
  }else if(slot==="armor"){
    ctx.beginPath();ctx.moveTo(-13,-12);ctx.lineTo(13,-12);ctx.lineTo(16,10);ctx.lineTo(7,17);
    ctx.lineTo(-7,17);ctx.lineTo(-16,10);ctx.closePath();
    ctx.globalAlpha=fade*.82;ctx.fill();ctx.globalAlpha=fade;ctx.stroke();
    ctx.strokeStyle="rgba(10,10,16,.65)";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-13,-2);ctx.lineTo(13,-2);ctx.moveTo(0,-12);ctx.lineTo(0,17);ctx.stroke();
  }else if(slot==="offhand"){
    ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(14,-11);ctx.lineTo(14,4);
    ctx.quadraticCurveTo(14,14,0,19);ctx.quadraticCurveTo(-14,14,-14,4);
    ctx.lineTo(-14,-11);ctx.closePath();
    ctx.globalAlpha=fade*.82;ctx.fill();ctx.globalAlpha=fade;ctx.stroke();
    ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(0,0,4,0,7);ctx.fill();
  }else{
    ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(12,-4);ctx.lineTo(0,18);ctx.lineTo(-12,-4);ctx.closePath();
    ctx.globalAlpha=fade*.85;ctx.fill();ctx.globalAlpha=fade;ctx.stroke();
    ctx.strokeStyle="#ffffff";ctx.lineWidth=1.8;
    ctx.beginPath();ctx.moveTo(-12,-4);ctx.lineTo(12,-4);ctx.moveTo(0,-17);ctx.lineTo(0,18);ctx.stroke();
  }
  ctx.restore();
  var dupForPlayer=player&&joined&&canEnhanceItem(player,d.item);
if(d.item.quality>=2||dupForPlayer||(player&&joined&&d.ownerFaction===player.faction)){
var ls=labelScale();
ctx.font="900 "+Math.round(12.5*ls)+"px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
var label=dupForPlayer?"🔨可強化+1 · "+d.item.name:d.item.quality>=5?"🌌神話·"+d.item.name:"🎁"+d.item.name;
ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=2.6;
ctx.strokeText(label,c.x,c.y-88-bob);
ctx.fillStyle=dupForPlayer?"#ffd75e":q.color;ctx.fillText(label,c.x,c.y-88-bob);
}
  ctx.restore();
}
function drawUnit(u,now){
  var f=FACTIONS[u.faction],c=iso(u.x,u.y);
  var bob=u.moving?Math.abs(Math.sin(u.walk))*4.4:Math.sin(now*2.4+u.id)*1.1;
  var swing=u.swing>0?Math.sin((1-Math.max(0,u.swing)/(u.swingDur||.2))*Math.PI):0;
  /* 👤 暗影隱身黑暗妖精：敵方玩家遠處幾乎看不見（只剩淡淡影子），同盟/自己半透明可見 */
  var hiddenFromPlayer=u.stealth>0&&joined&&player&&u.faction!==player.faction&&dist(player,u)>95;
  if(hiddenFromPlayer){
    var hsp=unitSprite(u.cls,u.faction,false,u.walk,u.moving,swing);
    ctx.save();ctx.globalAlpha=.13;
    if(hsp)drawSprite(hsp,c.x,c.y-bob,u.dir<0,1);
    else drawCharacter(ctx,{cls:u.cls,faction:u.faction,x:c.x,y:c.y,s:1.13,flip:u.dir<0,flash:false,bob:bob,walk:u.walk,moving:u.moving,swing:swing});
    ctx.restore();
    return;
  }
  /* 陰冷影子 + 陣營圈 */
  drawShadow(c.x,c.y+2,38,18);
  groundEllipse(u.x,u.y,u.isPlayer?30:26,null,f.color,u.isPlayer?4:2.6);
  if(u.cls==="prince")groundEllipse(u.x,u.y,41+Math.sin(now*3.2+u.id)*3,null,"rgba(255,215,94,.55)",2.6);
  if(u.rebirth>0){ /* 轉生標記特效：紫金光圈，轉數越高越亮 */
    groundEllipse(u.x,u.y,44+Math.sin(now*4.2+u.id)*3.5,null,
      "rgba(192,132,252,"+Math.min(.95,.45+u.rebirth*.02)+")",u.rebirth>=50?4.2:3);
    if(u.rebirth>=10){ctx.save();ctx.globalCompositeOperation="lighter";
      ctx.globalAlpha=Math.min(.65,.3+u.rebirth*.01);
      ctx.drawImage(glowSprite("gold"),c.x-62,c.y-48,124,78);ctx.restore();}
  }
  var _showBuffFx=!!(u.isPlayer||u.human); /* 電腦只顯示名字：腳下BUFF光環也不顯示，只給玩家/真人 */
  if(_showBuffFx&&u.buffAtk>0)groundEllipse(u.x,u.y,38+Math.sin(now*7)*2.5,null,"rgba(255,215,94,.85)",3);
  if(_showBuffFx&&u.buffDef>0){ctx.strokeStyle="rgba(147,197,253,.9)";ctx.lineWidth=3;
ctx.beginPath();ctx.arc(c.x,c.y-58,42,0,7);ctx.stroke();}
  if(_showBuffFx&&u.speedBuff>0)groundEllipse(u.x,u.y,34+Math.sin(now*9+u.id)*2,null,"rgba(167,243,208,.9)",2.6);
  if(_showBuffFx&&u.buffRegen>0)groundEllipse(u.x,u.y,30+Math.sin(now*5+u.id)*2.5,"rgba(74,222,128,.14)","rgba(74,222,128,.85)",2.4);
var bestQ=bestEquipQuality(u); /* 稀有以上裝備在腳下透出品質光圈；🐉世界王紫金雙環專屬光效 */
if(bestQ>=5){
  groundEllipse(u.x,u.y,42+Math.sin(now*5+u.id)*3,null,"rgba(232,121,249,.95)",3.4);
  groundEllipse(u.x,u.y,52+Math.sin(now*3.6+u.id)*3.5,null,"rgba(255,215,94,.8)",2.6);
  ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.5;
  ctx.drawImage(glowSprite("gold"),c.x-66,c.y-52,132,82);ctx.restore();
}else if(bestQ>=2)groundEllipse(u.x,u.y,35+Math.sin(now*4+u.id)*2.5,null,QUALITIES[bestQ].color,2.2);
if(_showBuffFx&&u.stealth>0)groundEllipse(u.x,u.y,36+Math.sin(now*8+u.id)*2.5,null,"rgba(192,132,252,.9)",2.8); /* 暗影隱身紫環（電腦不顯示狀態） */
if(_showBuffFx&&u.poisonBlade>0)groundEllipse(u.x,u.y,31+Math.sin(now*9+u.id)*2,null,"rgba(163,230,53,.85)",2.4); /* 毒刃綠環（電腦不顯示狀態） */
var bestEnh=bestEnhance(u); /* 強化裝備金色光圈：+越高越亮，+10 滿級強光 */
if(bestEnh>0){
groundEllipse(u.x,u.y,40+Math.sin(now*5+u.id)*3,null,
bestEnh>=10?"rgba(255,215,94,.98)":"rgba(245,158,11,"+(.35+bestEnh*.06)+")",
bestEnh>=10?4:2.4);
if(bestEnh>=7){ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.5;
ctx.drawImage(glowSprite("gold"),c.x-58,c.y-44,116,72);ctx.restore();}
}
  if(u.isPlayer){ /* 玩家發光：腳下光暈＋全身金光＋光柱，一眼找到自己 */
    var _pulse=.62+Math.sin(now*3.6)*.18;
    ctx.save();ctx.globalCompositeOperation="lighter";
    ctx.globalAlpha=.55;ctx.drawImage(glowSprite("gold"),c.x-64,c.y-42,128,68);
    ctx.globalAlpha=_pulse;ctx.drawImage(glowSprite("gold"),c.x-58,c.y-138,116,150);
    var _lg=ctx.createLinearGradient(0,c.y-168,0,c.y+6);
    _lg.addColorStop(0,"rgba(255,215,94,0)");_lg.addColorStop(.75,"rgba(255,215,94,.20)");
    _lg.addColorStop(1,"rgba(255,215,94,.34)");
    ctx.fillStyle=_lg;ctx.beginPath();
    ctx.moveTo(c.x-13,c.y-168);ctx.lineTo(c.x+13,c.y-168);
    ctx.lineTo(c.x+30,c.y+6);ctx.lineTo(c.x-30,c.y+6);ctx.closePath();ctx.fill();
    ctx.restore();
    groundEllipse(u.x,u.y,40+Math.sin(now*3.6)*4,null,"rgba(255,215,94,.95)",3.6);
  }else if(u.human){ /* 遠端真人淡光暈 */
    ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.34;
    ctx.drawImage(glowSprite("gold"),c.x-48,c.y-120,96,128);ctx.restore();
  }
  var usp=unitSprite(u.cls,u.faction,false,u.walk,u.moving,swing);
  if(u.stealth>0)ctx.save(),ctx.globalAlpha=.48; /* 暗影隱身半透明（自己/同盟視角） */
  if(usp)drawSprite(usp,c.x,c.y-bob,u.dir<0,1);
  else drawCharacter(ctx,{cls:u.cls,faction:u.faction,x:c.x,y:c.y,s:1.13,
    flip:u.dir<0,flash:u.flash>0,bob:bob,walk:u.walk,moving:u.moving,swing:swing});
  if(u.stealth>0)ctx.restore();
  if(u.flash>0)drawGlow("white",c.x,c.y-bob-62,58,.45);
  /* 名牌：血條 + 名字（鏡頭拉遠後等比補償，仍清楚可辨）；只顯示玩家血條，電腦只留名字與血盟色點 */
  var ls=labelScale(),w=78*ls,topY=c.y-150-bob-16*(ls-1);
  var showBar=false,barOff=12*ls; /* 電腦只顯示名字不顯示BUFF；玩家血條只顯示左上，頭上只留名字 */
  if(showBar){
  ctx.fillStyle=f.color;ctx.strokeStyle="rgba(0,0,0,.75)";ctx.lineWidth=1.6;
  ctx.beginPath();ctx.arc(c.x-w/2-11*ls,topY+7*ls,9*ls,0,7);ctx.fill();ctx.stroke();
  drawCachedText(f.icon,c.x-w/2-11*ls,topY+11*ls,Math.round(11*ls)+"px sans-serif","#ffffff",false);
  }
  if(showBar){
  ctx.fillStyle="rgba(0,0,0,.74)";rrPath(ctx,c.x-w/2-1.5,topY-1.5,w+3,16*ls,4);ctx.fill();
  ctx.fillStyle="#7f1d1d";rrPath(ctx,c.x-w/2,topY,w,8*ls,3);ctx.fill();
  ctx.fillStyle=u.hp/u.maxHp>.32?"#b01e24":"#f97316";
  if(u.hp>0){rrPath(ctx,c.x-w/2,topY,Math.max(6,w*clamp(u.hp/u.maxHp,0,1)),8*ls,3);ctx.fill();}
  ctx.fillStyle="#172554";rrPath(ctx,c.x-w/2,topY+9.5*ls,w,4.6*ls,2);ctx.fill();
  ctx.fillStyle="#2e5e8a";
  if(u.mp>0){rrPath(ctx,c.x-w/2,topY+9.5*ls,Math.max(5,w*clamp(u.mp/u.maxMp,0,1)),4.6*ls,2);ctx.fill();}
  }
  var nameKey2=u.level+"|"+(u.rebirth||0)+"|"+(u.loop||0)+"|"+u.name+"|"+((u.isPlayer||u.human)?1:0)+"|"+vipTag(u);
  if(u._nameKey!==nameKey2){u._nameKey=nameKey2; /* 電腦只顯示名字 */
    u._nameTxt=(u.isPlayer||u.human)?(vipTag(u)+progLabel(u)+" "+u.name+"（真人）"):u.name;}
  drawCachedText(u._nameTxt,c.x,topY-7*ls+barOff,
    (u.cls==="prince"||u.isPlayer?"900 ":"700 ")+Math.round((u.cls==="prince"||u.isPlayer?17:15)*ls)+"px 'Noto Sans TC',sans-serif",
    (u.isPlayer||u.human)?"#ffe9a8":(player&&joined&&(u.faction===player.faction||dualAllyF(player.faction,u.faction)))?"#bfdbfe":"#fca5a5",true); /* 名牌快取貼圖 */
  if(showBar&&u.cls==="prince"){
    drawGlow("gold",c.x,topY-34*ls+barOff,30*ls,.8);
    drawCachedText("👑",c.x,topY-28*ls+barOff,Math.round(23*ls)+"px sans-serif","#ffffff",false);
  }else if(showBar&&player&&joined&&u.faction!==player.faction&&!inSafe(u.x,u.y)){
    ctx.fillStyle="#b01e24";
    var my=topY-25*ls+barOff+Math.sin(now*5+u.id)*2;
    ctx.beginPath();ctx.moveTo(c.x-6.5*ls,my);ctx.lineTo(c.x+6.5*ls,my);ctx.lineTo(c.x,my+9*ls);ctx.closePath();ctx.fill();
  }
  if(u.isPlayer){
    ctx.fillStyle="#ffffff";
    var py=topY-38*ls+Math.sin(now*6)*3;
    ctx.beginPath();ctx.moveTo(c.x-9*ls,py);ctx.lineTo(c.x+9*ls,py);ctx.lineTo(c.x,py+11*ls);ctx.closePath();ctx.fill();
    ctx.strokeStyle="rgba(0,0,0,.6)";ctx.lineWidth=1.6;ctx.stroke();
  }
  if(u.bubbleT>0&&u.bubble){ /* 一般話＝白色泡泡黑字；世界／血盟喊話＝深色泡泡 */
    var gen2=u.bubbleKind==="general";
    var bubFont2="700 "+Math.round((gen2?13:12.5)*ls)+"px 'Noto Sans TC',sans-serif";
    var bw2=Math.min(224*ls,bubbleTextWidth(u,bubFont2)+20*ls);
    var bx2=c.x-bw2/2,by2=topY-64*ls+barOff;
    ctx.fillStyle=gen2?"rgba(255,255,255,.96)":"rgba(12,10,14,.85)";rrPath(ctx,bx2,by2,bw2,22*ls,11*ls);ctx.fill();
    ctx.strokeStyle=gen2?"rgba(30,30,30,.6)":f.color;ctx.lineWidth=1.6;rrPath(ctx,bx2,by2,bw2,22*ls,11*ls);ctx.stroke();
    ctx.beginPath();ctx.moveTo(c.x-5*ls,by2+22*ls);ctx.lineTo(c.x+5*ls,by2+22*ls);ctx.lineTo(c.x,by2+29*ls);ctx.closePath();
    ctx.fillStyle=gen2?"rgba(255,255,255,.96)":"rgba(12,10,14,.85)";ctx.fill();
    if(bubbleTextWidth(u,bubFont2)<=bw2-12*ls)
      drawCachedText(u.bubble,c.x,by2+15*ls,bubFont2,gen2?"#191919":"#fff7dd",false);
    else{ctx.font=bubFont2;ctx.fillStyle=gen2?"#191919":"#fff7dd";ctx.textAlign="center";
      ctx.fillText(u.bubble,c.x,by2+15*ls,bw2-12*ls);}
  }
  if(showBar){ /* 狀態/BUFF只顯示玩家/真人；電腦只顯示名字 */
  if(u.stun>0)drawCachedText("💫",c.x+24*ls,topY-12*ls+barOff,Math.round(19*ls)+"px sans-serif","#ffffff",false);
  if(u.poisonT>0)drawCachedText("☠️",c.x-25*ls,topY-12*ls+barOff,Math.round(17*ls)+"px sans-serif","#ffffff",false);
  if(u.stealth>0)drawCachedText("👤",c.x+25*ls,topY-30*ls+barOff,Math.round(17*ls)+"px sans-serif","#ffffff",false);
  drawBuffStrip(u,c.x,topY+17*ls,ls*1.05);
  }
}


/* ================= 白天/黃昏/夜晚循環＋各種天氣 =================
   480 秒一循環（白天→黃昏→夜晚→黎明），與對局時間同步（中途加入/連線玩家看到同一時段）；
   天氣每 60 秒依場次＋時段種子隨機（晴天/陰天/下雨/雷雨/下雪/起霧/灰燼雨），攻城階段偏雷雨/霧/灰燼雨，
   所有真人玩家天氣一致；光影/霧距/能見度平滑過渡，降水粒子依畫質分級上限，手機不LAG。
   白天陰鬱陽光、黃昏血色、夜晚陰冷藍夜，保留亞丁風格。 */
/* 有人聲：合唱吶喊＋中文播報（見 sfx 引擎 voiceSay）；無麥克風語音。 */
/* 開場戰爭動畫由頁面最前面的輕量程式負責（登入畫面即播三幕AI電影畫面、點畫面隨時可進、看完自動進，不黑畫面、按鈕立刻可按）；
   這裡只掛上關閉後的音樂解鎖與 3D 場景延遲建立。 */
window.__onIntroClose=function(){
  musicUnlocked=true;
  if(!window.__syncStarted){window.__syncStarted=true; /* 按了進入遊戲才開始雲端同步＋循環序號對齊（登入畫面零背景網路） */
    setTimeout(function(){try{syncInit();}catch(e){}},6000); /* 修登入卡住：選血盟/選職業先行，同步6秒後背景開始 */
    setTimeout(function(){try{if(typeof fetchMatchCloud==="function")fetchMatchCloud();}catch(e){}},12000);} /* 循環序號雲端對齊等大廳閒置12秒，不跟選角搶網路；本機快照先接續 */
  setTimeout(function(){try{syncPhaseMusic();}catch(e){}try{sfxInit();}catch(e){}},250); /* 音樂/音效延到點按處理完再啟動，點「進入遊戲」立刻進選角不卡；3D場景進場後才建（見 __ensure3D） */
};
if(window.__introClosed)window.__onIntroClose();

var WEATHER={kind:"clear",kindName:"晴天",kindIcon:"☀️",timeName:"白天",timeIcon:"☀️",
  torchMul:1,flash:0,boltT:4,cur:null,label:"",parts:[],uiT:0,bucket:-1,edgeA:0};
var TIME_KEYS=[ /* 天堂W陰冷光影：藍天白天、血色黃昏、陰冷藍夜、血色黎明 */
 {t:0,  bg:[126,140,152],fog:[152,148,136],near:280,far:900, hs:[216,220,224],hg:[120,108,84],hi:1.08,amb:[200,196,186],ai:.6,sun:[255,240,214],si:2.15,torch:.55,moon:.05,star:0,expo:1.12}, /* 經典白天：暖陽＋土黃地面 */
 {t:140,bg:[126,140,152],fog:[152,148,136],near:280,far:900, hs:[216,220,224],hg:[120,108,84],hi:1.08,amb:[200,196,186],ai:.6,sun:[255,240,214],si:2.15,torch:.55,moon:.05,star:0,expo:1.12},
 {t:200,bg:[150,104,80],fog:[146,112,92],near:250,far:820, hs:[226,176,142],hg:[104,84,66],hi:.88,amb:[212,176,150],ai:.48,sun:[255,176,116],si:1.9,torch:.95,moon:.35,star:.15,expo:1.08}, /* 暖橙黃昏 */
 {t:260,bg:[46,58,84],fog:[62,72,96],near:215,far:740, hs:[158,172,205],hg:[66,70,74],hi:1.02,amb:[152,164,196],ai:.7,sun:[196,210,248],si:1.65,torch:1.35,moon:1,star:.95,expo:1.24}, /* 藍夜仍看得清地面城牆 */
 {t:400,bg:[46,58,84],fog:[62,72,96],near:215,far:740, hs:[158,172,205],hg:[66,70,74],hi:1.02,amb:[152,164,196],ai:.7,sun:[196,210,248],si:1.65,torch:1.35,moon:1,star:.95,expo:1.24},
 {t:480,bg:[126,140,152],fog:[152,148,136],near:280,far:900, hs:[216,220,224],hg:[120,108,84],hi:1.08,amb:[200,196,186],ai:.6,sun:[255,240,214],si:2.15,torch:.55,moon:.05,star:0,expo:1.12}]; /* 經典版：明亮白晝／暖橙黃昏／藍夜 */
var WEATHER_KINDS={
 clear:{name:"晴天",icon:"☀️",far:1,near:1,sun:1,hi:1,tint:null,precip:null,vis:"能見度佳"},
 overcast:{name:"陰天",icon:"☁️",far:.78,near:.9,sun:.7,hi:.95,tint:"rgba(120,125,130,.1)",precip:null,vis:"光線昏暗"},
 rain:{name:"下雨",icon:"🌧️",far:.6,near:.75,sun:.5,hi:.82,tint:"rgba(70,90,110,.2)",precip:"rain",vis:"能見度下降"},
 thunder:{name:"雷雨",icon:"⛈️",far:.52,near:.7,sun:.42,hi:.78,tint:"rgba(40,40,70,.24)",precip:"thunder",vis:"雷電交加、能見度低"},
 snow:{name:"下雪",icon:"❄️",far:.58,near:.72,sun:.7,hi:1.05,tint:"rgba(220,230,240,.16)",precip:"snow",vis:"雪花紛飛、能見度下降"},
 fog:{name:"起霧",icon:"🌫️",far:.48,near:.5,sun:.62,hi:.92,tint:"rgba(190,195,200,.2)",precip:null,vis:"濃霧、能見度很低"},
 ash:{name:"灰燼雨",icon:"🌋",far:.72,near:.8,sun:.6,hi:.85,tint:"rgba(120,50,40,.22)",precip:"ash",vis:"灰燼紛飛、血色天空"}};
function weatherPick(bucket){ /* 固定天氣輪替：只依時段與階段決定，每輪同一套順序，全員一致 */
  var seed=(bucket*104729+(phase===2?31337:101))>>>0;
  seed=(seed^(seed<<13))>>>0;seed=(seed^(seed>>17))>>>0;seed=(seed^(seed<<5))>>>0;
  var r=(seed%1000)/1000;
  if(typeof MAP!=="undefined"&&MAP.theme.weather&&(seed%100)<38)return MAP.theme.weather; /* 🗺️ 固定地圖主題天氣傾向（血月灰燼/霜凍下雪/毒霧起霧…） */
  var table=phase===2?[["clear",.14],["overcast",.30],["rain",.46],["thunder",.62],["snow",.68],["fog",.82],["ash",1]]
                      :[["clear",.30],["overcast",.48],["rain",.62],["thunder",.68],["snow",.78],["fog",.90],["ash",1]];
  for(var i=0;i<table.length;i++)if(r<table[i][1])return table[i][0];
  return "clear";}
function timeParamsAt(t){ /* 晝夜關鍵幀插值 */
  for(var i=0;i<TIME_KEYS.length-1;i++){var a=TIME_KEYS[i],b=TIME_KEYS[i+1];
    if(t>=a.t&&t<=b.t){var f=(t-a.t)/Math.max(1,b.t-a.t),o={};
      ["near","far","hi","ai","si","torch","moon","star","expo"].forEach(function(k){o[k]=a[k]+(b[k]-a[k])*f;});
      ["bg","fog","hs","hg","amb","sun"].forEach(function(k){o[k]=[0,1,2].map(function(j){return a[k][j]+(b[k][j]-a[k][j])*f;});});
      return o;}}
  return TIME_KEYS[0];}
function edgePulse(color,alpha){ /* 螢幕邊緣光暈（不震畫面）：技能/爆炸/雷電觸發，自動衰減 */
  var el=$("edgeGlow");if(!el)return;
  if(QUALITY.tier>=3)alpha*=.6;
  WEATHER.edgeA=Math.max(WEATHER.edgeA,alpha);
  if(el._edgeColor!==color){el._edgeColor=color;
    el.style.background="radial-gradient(ellipse at center,transparent 50%,"+color+" 100%)";}
  el.style.visibility="visible";
  el.style.opacity=WEATHER.edgeA;}
var weatherCv=null,weatherCtx=null;
function drawPrecip(dt,kind){ /* 雨/雷雨/雪/灰燼雨粒子：固定池、依畫質上限、DPR=1 省效能 */
  if(window.__SIMPLE_MODE)return; /* 簡約版：不畫天氣粒子 */
  if(!weatherCv){weatherCv=$("weatherCanvas");if(!weatherCv)return;weatherCtx=weatherCv.getContext("2d",{alpha:true,desynchronized:(typeof HWACCEL!=="undefined"&&(HWACCEL.mode==="full"||HWACCEL.mode==="auto"))});} /* 硬體加速關：天氣層同步呈現不跳 */
  var W=VIEW.w||innerWidth,H=VIEW.h||innerHeight; /* 穩定尺寸：天氣畫布不隨網址列重配跳動 */
  if(weatherCv.width!==W||weatherCv.height!==H){weatherCv.width=W;weatherCv.height=H;WEATHER.precipClear=false;}
  if(!kind){if(!WEATHER.precipClear){weatherCtx.clearRect(0,0,W,H);WEATHER.precipClear=true;
    weatherCv.style.display="none";}return;} /* 沒降水整層隱藏，不參與每幀全螢幕合成 */
  if(weatherCv.style.display==="none")weatherCv.style.display="";
  WEATHER.precipClear=false;
  var c=weatherCtx;c.clearRect(0,0,W,H);
  var cap=Math.round((kind==="thunder"?240:kind==="rain"?170:kind==="snow"?140:120)*[1,.7,.45,.25][QUALITY.tier]);
  while(WEATHER.parts.length<cap)WEATHER.parts.push({x:fixed01()*W,y:fixed01()*H,s:.6+fixed01()*.9,ph:fixed01()*6.28});
  if(WEATHER.parts.length>cap)WEATHER.parts.length=cap;
  var now=performance.now()/1000;
  if(kind==="rain"||kind==="thunder"){
    c.strokeStyle=kind==="thunder"?"rgba(174,194,224,.6)":"rgba(174,194,224,.48)";c.lineWidth=1.2;c.beginPath();
    WEATHER.parts.forEach(function(pt){
      pt.y+=dt*880*pt.s;pt.x+=dt*190*pt.s;
      if(pt.y>H+24){pt.y=-24;pt.x=fixed01()*(W+120)-120;}
      c.moveTo(pt.x,pt.y);c.lineTo(pt.x-7*pt.s,pt.y+19*pt.s);});
    c.stroke();
  }else if(kind==="snow"){
    c.fillStyle="rgba(240,246,255,.88)";
    WEATHER.parts.forEach(function(pt){
      pt.y+=dt*72*pt.s;pt.x+=Math.sin(now*1.6+pt.ph)*dt*34;
      if(pt.y>H+8){pt.y=-8;pt.x=fixed01()*W;}
      c.beginPath();c.arc(pt.x,pt.y,1.7*pt.s,0,7);c.fill();});
  }else if(kind==="ash"){ /* 灰燼雨：餘燼灰燼斜飄 */
    WEATHER.parts.forEach(function(pt){
      pt.y+=dt*46*pt.s;pt.x+=dt*(58+Math.sin(now+pt.ph)*36)*pt.s;
      if(pt.y>H+8||pt.x>W+8){pt.y=fixed01()*H*.5;pt.x=-8;}
      c.fillStyle=pt.ph>4.4?"rgba(255,110,60,.9)":"rgba(150,140,135,.8)";
      c.beginPath();c.arc(pt.x,pt.y,1.6*pt.s,0,7);c.fill();});
  }}
function updateWeather(dt){
  var cycle=(((elapsed+(typeof MAP!=="undefined"?MAP.timeOff:0))%480)+480)%480; /* 🎲 每輪隨機地圖晝夜起始不同（暗黑多黃昏/夜晚） */
  WEATHER.timeName=cycle<140?"白天":cycle<200?"黃昏":cycle<400?"夜晚":"黎明";
  WEATHER.timeIcon=cycle<140?"☀️":cycle<200?"🌇":cycle<400?"🌙":"🌅";
  var bucket=Math.floor(elapsed/60);
  var kind=weatherPick(bucket);
  if(kind!==WEATHER.kind||bucket!==WEATHER.bucket){
    var first=WEATHER.bucket<0;
    WEATHER.kind=kind;WEATHER.bucket=bucket;
    WEATHER.kindName=WEATHER_KINDS[kind].name;WEATHER.kindIcon=WEATHER_KINDS[kind].icon;
    if(!first&&joined)feed(WEATHER.kindIcon+" 天氣變化："+WEATHER.kindName+"（"+WEATHER_KINDS[kind].vis+"）· "+WEATHER.timeIcon+" "+WEATHER.timeName);
  }
  var wk=WEATHER_KINDS[kind];
  WEATHER.acc=(WEATHER.acc||0)+dt;
  if(WEATHER.acc>=.2){ /* 光影參數每0.2秒更新一次就夠平滑，不每幀重算（不卡頓） */
  var wdt=WEATHER.acc;WEATHER.acc=0;
  var tp=timeParamsAt(cycle);
  var target={near:tp.near*wk.near,far:tp.far*wk.far,hi:tp.hi*wk.hi,ai:tp.ai,si:tp.si*wk.sun,
    torch:tp.torch*(kind==="fog"||kind==="thunder"||kind==="ash"?1.25:1),moon:tp.moon,star:tp.star,
    expo:tp.expo*(kind==="clear"?1:.96),bg:tp.bg,fog:tp.fog,hs:tp.hs,hg:tp.hg,amb:tp.amb,sun:tp.sun};
  if(kind==="overcast"||kind==="fog"){target.bg=target.bg.map(function(v){return v*.55+62;});
    target.fog=target.fog.map(function(v){return v*.5+70;});}
  if(kind==="ash"){target.fog=[target.fog[0]*.55+72,target.fog[1]*.45+30,target.fog[2]*.45+28];} /* 灰燼雨血霧 */
  if(!WEATHER.cur)WEATHER.cur=JSON.parse(JSON.stringify(target));
  var cur=WEATHER.cur,k=1-Math.exp(-wdt*.55); /* 平滑過渡約數秒，不跳變 */
  ["near","far","hi","ai","si","torch","moon","star","expo"].forEach(function(key){cur[key]+=(target[key]-cur[key])*k;});
  ["bg","fog","hs","hg","amb","sun"].forEach(function(key){for(var j=0;j<3;j++)cur[key][j]+=(target[key][j]-cur[key][j])*k;});
  WEATHER.torchMul=cur.torch*1.45; /* 火把光更暖更亮，照出建築與野外層次 */
  /* 套用到 3D 光影/霧距/月亮/星星 */
  if(typeof G3!=="undefined"&&G3.ready&&G3.scene){
    function setRGB(col,arr){col.setRGB(arr[0]/255,arr[1]/255,arr[2]/255);}
    setRGB(G3.scene.background,cur.bg);
    setRGB(G3.scene.fog.color,cur.fog);
    G3.scene.fog.near=Math.max(218,cur.near*.52);G3.scene.fog.far=Math.max(430,Math.min(545,cur.far*.55)); /* 清晰優先：霧距下限高於鏡頭距離202，濃霧只罩遠景不吞掉玩家周邊地形建築角色；遠景仍入霧省渲染 */
    if(G3.hemi){setRGB(G3.hemi.color,cur.hs);setRGB(G3.hemi.groundColor,cur.hg);G3.hemi.intensity=cur.hi*.92; /* 清晰優先：天光足夠，暗黑但看得清地形建築角色 */}
    if(G3.amb){setRGB(G3.amb.color,cur.amb);G3.amb.intensity=cur.ai*.5;} /* 清晰優先：環境光補足暗部，主光方向感與陰影立體感仍在 */
    if(G3.moon){setRGB(G3.moon.color,cur.sun);WEATHER.baseSi=cur.si*1.6; /* 主光拉強，明暗對比明顯 */G3.moon.intensity=WEATHER.baseSi;}
    if(G3.rim){WEATHER.baseRim=.35+cur.moon*.6; /* 冷藍輪廓光 */G3.rim.intensity=WEATHER.baseRim;}
    if(G3.renderer){WEATHER.baseExpo=cur.expo*.98; /* 清晰優先：曝光不壓暗 */G3.renderer.toneMappingExposure=WEATHER.baseExpo;}
    if(G3.moonSpr)G3.moonSpr.material.opacity=.16+cur.moon*.79;
    if(G3.moonCore)G3.moonCore.material.opacity=.2+cur.moon*.8;
    if(G3.stars)G3.stars.material.opacity=cur.star;
  }
  } /* 光影節流更新結束 */
  /* 雷電閃光（邊緣光暈＋主光瞬亮，不震畫面）：每幀衰減保持順暢 */
  if(kind==="thunder"){WEATHER.boltT-=dt;
    if(WEATHER.boltT<=0){WEATHER.flash=1;WEATHER.boltT=2.5+fixed01()*4.5;
      edgePulse("rgba(190,210,255,.65)",.7);
      }}
  if(WEATHER.flash>.001||WEATHER.flashWas){
    WEATHER.flash*=Math.exp(-dt*8.5);
    if(typeof G3!=="undefined"&&G3.ready&&G3.scene){
      if(G3.moon)G3.moon.intensity=(WEATHER.baseSi||1.9)+WEATHER.flash*3.2;
      if(G3.rim)G3.rim.intensity=(WEATHER.baseRim||.3)+WEATHER.flash*.8;
      if(G3.renderer)G3.renderer.toneMappingExposure=(WEATHER.baseExpo||.94)+WEATHER.flash*.35;
    }
    WEATHER.flashWas=WEATHER.flash>.001;
  }
  if(WEATHER.edgeA>0){WEATHER.edgeA*=Math.exp(-dt*3.1);
    var eg=$("edgeGlow");if(eg){if(WEATHER.edgeA<.012){WEATHER.edgeA=0;eg.style.opacity=0;eg.style.visibility="hidden";} /* 光暈結束整層隱藏，不參與每幀合成 */
      else eg.style.opacity=WEATHER.edgeA;}}
  drawPrecip(dt,wk.precip);
  /* DOM 色罩＋標籤（節流更新，不每幀碰 DOM） */
  WEATHER.uiT-=dt;
  if(WEATHER.uiT<=0){WEATHER.uiT=.3;
    var tint=$("weatherTint"),tintBg=wk.tint||"transparent";
    if(tint&&WEATHER._tintBg!==tintBg){WEATHER._tintBg=tintBg;tint.style.background=tintBg;tint.style.visibility=tintBg==="transparent"?"hidden":"visible";} /* 晴天色罩整層隱藏 */ /* 沒變不重設：避免全螢幕色罩反覆重繪/重啟轉場 */
    var nt=$("nightTint"),ntOp=Math.round((.35+(WEATHER.cur?WEATHER.cur.moon:0)*.65)*20)/20;
    if(nt&&WEATHER._ntOp!==ntOp){WEATHER._ntOp=ntOp;nt.style.opacity=ntOp;}
    var label=WEATHER.timeIcon+" "+WEATHER.timeName+" · "+WEATHER.kindIcon+" "+WEATHER.kindName;
    if(label!==WEATHER.label){WEATHER.label=label;var chip=$("weatherChip");if(chip)chip.textContent=label;}
  }
}

/* ================= 迴圈 ================= */
var lastT=performance.now(),lastDrawT=0,hudLastT=0,lastInputAt=performance.now();
["pointerdown","keydown","wheel","touchstart"].forEach(function(ev){
  addEventListener(ev,function(){lastInputAt=performance.now();},{passive:true});});
function loop(now){
  requestAnimationFrame(loop);
  loop._prev=now;
  QUALITY.idleSaver=QUALITY.tier>=1&&now-lastInputAt>90000; /* 90秒沒操作=掛機省電30幀，操作立即恢復（全自動掛機不耗電） */
  if(now-lastDrawT<1000/qTargetFps()-1.5)return; /* 幀率上限：省電不發燙，dt補償遊戲速度不變 */
  var frameMs=lastDrawT?now-lastDrawT:16.7; /* 實際繪製幀間隔（含GPU負載），給自動畫質判定用 */
  if(frameMs>0&&frameMs<250&&joined&&!window.__introOpen&&!(typeof winOpen!=="undefined"&&winOpen)){QUALITY.ema=QUALITY.ema*.9+frameMs*.1;
    QUALITY.fps=1000/Math.max(1,QUALITY.ema);} /* 以真的畫出來的幀率判定（不是螢幕刷新率），大廳/開場/視窗刻意降幀不算LAG */
  var dt=Math.min(.045,Math.max(0,(now-lastT)/1000));lastT=now;lastDrawT=now; /* dt 防負值/NaN，異常幀不黑屏 */
  var work0=performance.now();
  var wallGap=(now-(loop._wallAt||now))/1000;loop._wallAt=now;
  try{
  if(running&&!document.hidden){ /* ♾️ 永遠只有一局循環：後臺維修不凍結世界，循環開始到結束照常推進 */ /* 🤖 電腦24H自動循環：沒真人也照打、結算完自動開下一輪，玩家隨時中途加入；🛠️ 凌晨5–6點後臺維修不凍結世界、本局照常循環 */
    var serverMode=(typeof netRole!=="undefined"&&netRole!=="solo"); /* 真人連線伺服器：主機/客戶端開選單商店都不暫停全場、固定×1速度 */
    var simPaused=paused&&!serverMode;
    if(wallGap>8&&!simPaused&&netRole!=="client")catchUpWorld(wallGap); /* 切背景/關頁面回來：依真實時間追趕世界進度 */
    if(matchState==="settlement")step(dt); /* 結算倒數即時進行，自動下一輪（沒真人也倒數） */
    else if(!simPaused){
      var _steps=serverMode?1:speed;
      if(frameMs>34||(typeof LAGGOV!=="undefined"&&LAGGOV.level>=2))_steps=1; /* 修進場卡住：慢幀先降模擬步數（速度倍率暫時讓路），流暢後自動恢復倍速 */
      else if(frameMs>24)_steps=Math.min(_steps,2);
      if(joined&&(frameMs>34||(QUALITY.mobile&&_steps===1))){ /* 正常遊戲修復：手機模擬固定20Hz累積步進，畫面30幀穩定、點按不卡，遊戲速度以dt補償 */
        loop._simAcc=(loop._simAcc||0)+dt;
        var _simStep=(typeof LAGGOV!=="undefined"&&LAGGOV.level>=3)?.065:.05;
        if(loop._simAcc>=_simStep){step(Math.min(loop._simAcc,.11));loop._simAcc=0;}
      }else if(joined){loop._simAcc=0;for(var i=0;i<_steps;i++){
        if(dt>.03&&QUALITY.tier===0&&frameMs<20){step(dt/2);step(dt/2);} /* 子步進只給高畫質且沒掉幀時：掉幀不再加倍運算，避免越卡越卡 */
        else step(dt);
      }}else{ /* 大廳觀戰：電腦對戰以 20Hz 推進（省電不卡選角，戰況即時、玩家隨時中途加入） */
        loop._lobbyAcc=(loop._lobbyAcc||0)+dt;
        if(loop._lobbyAcc>=.25){loop._lobbyAcc=0;step(.125);step(.125);} /* 修卡片進不去：大廳電腦對戰降為8Hz模擬(原20Hz)，對局時間照常推進，CPU留給選角點按不卡 */
      }
    }
  }
  }catch(e){loop._stepErr=(loop._stepErr||0)+1;
    if(loop._stepErr===1||loop._stepErr%600===0)try{feed("🛠️ 線上GM黑屏守護：偵測到異常幀已自動略過，畫面繼續顯示不黑屏");}catch(e2){}}
  if(typeof PERF!=="undefined"){var _sw=performance.now()-work0;PERF.stepEma=PERF.stepEma?PERF.stepEma*.9+_sw*.1:_sw;} /* 模擬耗時 */
  try{if(typeof netInterpStep==="function"&&joined)netInterpStep(Math.min(.05,dt||.016));}catch(e){} /* 連線插值預測：遠端角色每幀平滑移動不LAG */
  if(window.__introOpen)return; /* 開場動畫播放中：不重複渲染被擋住的遊戲畫面（不卡頓），關閉後立即恢復 */
  if(!joined&&now-(loop._lobbyDrawT||0)<(QUALITY.tier>=2?800:500))return; /* 大廳未加入：背景觀戰降為約2幀，CPU留給選角點選不卡 */
  loop._lobbyDrawT=now;
  if(now-(loop._panelCheckT||0)>250){loop._panelCheckT=now; /* 變身卡/成就/世界地圖面板也算視窗 */
    var _lp=document.getElementById("lwPanel"),_hp=document.getElementById("hnPanel"),_wm=document.getElementById("worldMap");
    loop._panelOpen=!!((_lp&&_lp.classList.contains("on"))||(_hp&&_hp.classList.contains("on"))||(_wm&&!_wm.hidden));}
  if(joined&&((typeof winOpen!=="undefined"&&winOpen)||loop._panelOpen)
     &&now-(loop._winDrawT||0)<125)return; /* 視窗開著：背景3D降到約8幀，效能留給點按與捲動（戰鬥照常推進、不斷線） */
  loop._winDrawT=now;
  var _draw0=performance.now();
  try{draw();}catch(e){loop._drawErr=(loop._drawErr||0)+1; /* 繪圖異常：同幀退回2D/天空底，永遠不留黑屏 */
    try{if(typeof G3!=="undefined"&&G3){G3.ready=false;G3._initTried=true;}draw2D();}
    catch(e2){try{ctx.fillStyle="#2a3442";ctx.fillRect(0,0,innerWidth,innerHeight);}catch(e3){}}}
  if(typeof PERF!=="undefined"){var _dw=performance.now()-_draw0;PERF.drawEma=PERF.drawEma?PERF.drawEma*.9+_dw*.1:_dw;} /* 繪圖耗時 */
  try{if(frameMs<42&&(!(typeof LAGGOV!=="undefined"&&LAGGOV.level>=3)||now-(loop._wxT||0)>500)){loop._wxT=now;updateWeather(dt);}}catch(e){} /* 🚦防LAG L3：天氣光影降為2Hz */ /* 掉幀的幀跳過天氣光影更新，先保移動與戰鬥流暢，下一幀補上 */ /* 晝夜天氣光影＋降水粒子＋邊緣光暈衰減 */
  if(now-hudLastT>((QUALITY.tier>=3||frameMs>45?1400:QUALITY.tier>=2||frameMs>30?1000:650)+(typeof LAGGOV!=="undefined"?LAGGOV.level*300:0))) /* 修進場卡住：慢幀HUD降到約0.7次/秒 */ /* 🚦防LAG：HUD降頻，UI不搶遊戲幀 */ /* 不LAG：HUD降頻，DOM不搶遊戲幀 */{hudLastT=now;try{updateHUD();}catch(e){}} /* 低畫質/掉幀時HUD降頻，DOM不搶遊戲幀 */ /* HUD約7fps更新，DOM不搶遊戲幀 */ /* HUD約12fps更新，不每幀碰DOM（降低LAG） */
  if(joined&&!window.__introOpen&&!(typeof winOpen!=="undefined"&&winOpen))
    perfFrame(frameMs,performance.now()-work0); /* 📐 量測：同條件 Frame Time（大廳/視窗降幀不算） */
  qualityTick(performance.now()-work0,frameMs); /* 實際幀率＋運算負載→自動畫質升降級 */
}
requestAnimationFrame(loop);
/* 黑屏看門狗：每2秒檢查畫布尺寸與覆蓋層，異常自動修復重畫（切背景回來/旋轉/全螢幕後不黑屏） */
setInterval(function(){try{
  if(document.hidden)return;
  var bad=false;
  if(canvas&&innerWidth&&innerHeight&&(canvas.width<2||canvas.height<2))bad=true;
  var fl=document.getElementById("flash");
  if(fl&&parseFloat(fl.style.opacity||"0")>0.05&&Date.now()-(fl._at||0)>1200){fl.style.opacity="0";fl.style.visibility="hidden";bad=true;}
  var pt=document.getElementById("phaseTransition");
  if(pt&&pt.classList.contains("show")&&window.__ptSince&&Date.now()-window.__ptSince>6000){
    pt.classList.remove("show");bad=true;} /* 過場黑邊卡住自動收起 */
  if(bad){resize();if(!window.__introOpen)draw();}
}catch(e){}},2000);


/* ================= 輸入 ================= */
addEventListener("keydown",function(e){
  if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;
  var k=e.key.toLowerCase();keys[k]=true;
  if(["arrowup","arrowdown","arrowleft","arrowright"," "].indexOf(k)>=0)e.preventDefault();
  if(k==="escape"){
    if(winOpen==="winMenu")closeMenu();
    else if(winOpen==="winChain")closeChain();
    else if(winOpen==="winSync")closeSync();
    else if(winOpen==="winCoCreate")closeCoCreate();
    else if(winOpen==="winSponsor")closeSponsor();
    else if(winOpen==="winShop")closeShop();
    else if(winOpen==="winMall")closeMall();
    else if(winOpen==="winSettings")closeSettings();
    else if(winOpen==="winStory"&&window.closeStory)closeStory();
    else if(joined&&matchState==="playing")openMenu();
    return;
  }
  if(k==="/"&&joined&&!e.repeat){e.preventDefault();expandChat();var ci=$("chatInput");if(ci)ci.focus();return;} /* / 鍵打開對話輸入 */
  if(k==="b"&&!e.repeat){if(winOpen==="winShop")closeShop();else openShop();return;} /* B 鍵商店 */
  if(k==="n"&&!e.repeat){if(winOpen==="winMall")closeMall();else openMall();return;} /* N 鍵商城 */
  if(k==="o"&&!e.repeat){if(winOpen==="winSettings")closeSettings();else openSettings();return;} /* O 鍵設定（可回開始介面） */
  if(k==="u"&&!e.repeat){if(winOpen==="winCoCreate")closeCoCreate();else openCoCreate();return;} /* U 鍵玩家共創更新 */
  if(k==="y"&&!e.repeat){if(winOpen==="winSponsor")closeSponsor();else openSponsor();return;} /* Y 鍵收費投票／贊助創作者符元 */
  if(k==="l"&&!e.repeat&&window.openStory){if(winOpen==="winStory")closeStory();else openStory();return;} /* L 鍵紅獅傳說劇情 */
  if(!running)return;
  if(k==="h"&&!e.repeat){recallPlayer();return;} /* H 鍵回捲（不讀秒）：持冠回城、買了盟屋回主村、沒盟屋回村 */
  if(k==="c"&&!e.repeat){flyPlayerToCastle();return;} /* C 鍵回城（奪城後持冠血盟） */
  if(k==="m"&&!e.repeat){var wmEl=$("worldMap");if(wmEl&&!wmEl.hidden)closeWorldMap();else if(joined)openWorldMap();return;} /* M 世界地圖 */
  if(k==="t"&&!e.repeat){transformPlayer();return;} /* T 變身卡 */
  if(k==="f"&&!e.repeat){toggleAuto();return;} /* F 自動練功圖示：手動/自動切換 */
if(["q","e","r"," "].indexOf(k)>=0&&!e.repeat)
feed(autoMode?"🤖 自動練功中 — 自動打怪殺人、攻擊、魔法、喝藥都自動；點右下圖示或 F 鍵切手動，📜回捲 H 鍵、🗺 M 世界地圖、🧸 T 變身卡":"🕹️ 手動練功中 — 自己走位、靠近自動攻擊施法；點右下圖示或 F 鍵切自動，📜回捲 H 鍵、🗺 M 世界地圖、🧸 T 變身卡");
  if(k==="p"){if(winOpen==="winMenu")closeMenu();else if(joined&&matchState==="playing")openMenu();}
});
addEventListener("keyup",function(e){keys[e.key.toLowerCase()]=false;});
function screenToWorld(sx,sy){
  if(typeof G3!=="undefined"&&G3&&G3.ready){ /* 3D 射線打地面，點地移動/點 NPC 位置正確 */
    var ndc=new THREE.Vector3((sx/innerWidth)*2-1,-(sy/innerHeight)*2+1,.5).unproject(G3.camera);
    var dir=ndc.sub(G3.camera.position).normalize();
    if(Math.abs(dir.y)>.0001){
      var t=-G3.camera.position.y/dir.y;
      if(t>0){
        var px=G3.camera.position.x+dir.x*t,pz=G3.camera.position.z+dir.z*t;
        return{x:clamp(px/S3+CX,26,WORLD.w-26),y:clamp(pz/S3+CY,26,WORLD.h-26)};
      }
    }
  }
  var z=zoomF();
  return isoInv(cam.x+(sx-(VIEW.w||innerWidth)/2)/z,cam.y+(sy-(VIEW.h||innerHeight)/2)/z);
}
document.addEventListener("contextmenu",function(e){e.preventDefault();}); /* 網頁遊戲：右鍵/長按不跳選單，觸控與滑鼠操作不中斷 */
/* 移動式滾輪（浮動搖桿）＋3D 鏡頭操作：
   手指／滑鼠左鍵按住畫面任意處 → 半透明滾輪就出現在按壓點，跟著拖動、非定向自由360度方向移動，放開消失恢復全自動；
   輕點（不拖動）＝點地移動／點商店 NPC 開商店；右鍵或 Shift 拖動、雙指拖動＝旋轉視角；雙指捏合／滾輪＝縮放 */
var camPointers={},camDrag=null,pinchDist=0,pinchMid=null;
var joy=$("joy"),knob=$("joyKnob"),joyLine=$("joyLine"),joyId=null,joyBase=null,joyStart=0,joyMoved=false;
var JOY_MAX=44,JOY_DEAD=6; /* 搖桿最大行程／死區（px）：死區外方向與推力皆連續，不吸附八方向 */
function joyPlace(){joy.style.left=joyBase.x+"px";joy.style.top=joyBase.y+"px";}
function joyShow(x,y){
  joyBase={x:x,y:y};joyMoved=false;joyVec={x:0,y:0};
  joyPlace();knob.style.transform="translate(-50%,-50%)";
  if(joyLine){joyLine.style.width="0px";}
  joy.classList.add("on");
  var b=$("autoBadge");if(b)b.classList.add("moving");
}
function joyHide(){
  joyId=null;joyBase=null;joyVec={x:0,y:0};
  knob.style.transform="translate(-50%,-50%)";
  if(joyLine)joyLine.style.width="0px";
  joy.classList.remove("on");
  var b=$("autoBadge");if(b)b.classList.remove("moving");
}
function joyMoveTo(x,y){
  if(!joyBase)return;
  var dx=x-joyBase.x,dy=y-joyBase.y,d=Math.hypot(dx,dy);
  if(d>JOY_MAX+20){ /* 拖太遠：滾輪底座跟著手指移動（移動式），保持滿推力、隨時可改向不用放開 */
    var excess=d-(JOY_MAX+20);
    joyBase.x+=dx/d*excess;joyBase.y+=dy/d*excess;joyPlace();
    dx=x-joyBase.x;dy=y-joyBase.y;d=Math.hypot(dx,dy);
  }
  var kd=Math.min(d,JOY_MAX),ux=d>0?dx/d:0,uy=d>0?dy/d:0;
  knob.style.transform="translate(calc(-50% + "+(ux*kd)+"px),calc(-50% + "+(uy*kd)+"px))";
  if(joyLine){joyLine.style.width=kd+"px";joyLine.style.transform="translateY(-50%) rotate("+Math.atan2(dy,dx)+"rad)";}
  var mag=d<=JOY_DEAD?0:clamp((d-JOY_DEAD)/(JOY_MAX-JOY_DEAD),0,1); /* 推力連續：輕推慢走、推滿全速 */
  joyVec={x:ux*mag,y:uy*mag}; /* 自由360度：單位向量×推力，任何角度都成立 */
}
canvas.addEventListener("pointerdown",function(e){
  if(e.pointerType==="touch")document.body.classList.add("touch");
  try{canvas.setPointerCapture(e.pointerId);}catch(err){}
  camPointers[e.pointerId]={x:e.clientX,y:e.clientY};
  var ids=Object.keys(camPointers);
  if(ids.length===2){ /* 第二指落下：收起浮動滾輪，改雙指旋轉＋捏合縮放 */
    var a=camPointers[ids[0]],b=camPointers[ids[1]];
    pinchDist=Math.hypot(a.x-b.x,a.y-b.y);
    pinchMid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    camDrag=null;mouseMove=null;
    if(joyId!==null)joyHide();
  }else if(e.pointerType==="mouse"&&(e.button===2||e.button===1||e.shiftKey)){ /* 右鍵／中鍵／Shift 拖動旋轉視角 */
    camDrag={id:e.pointerId,x:e.clientX,y:e.clientY};
  }else{ /* 主按壓：浮動滾輪出現在按壓點 */
    joyId=e.pointerId;joyStart=performance.now();mouseMove=null;
    joyShow(e.clientX,e.clientY);
  }
  e.preventDefault();
});
canvas.addEventListener("pointermove",function(e){
  if(!camPointers[e.pointerId])return;
  var prev=camPointers[e.pointerId];
  camPointers[e.pointerId]={x:e.clientX,y:e.clientY};
  var ids=Object.keys(camPointers);
  if(ids.length===2){ /* 雙指：捏合縮放＋中點拖動旋轉視角 */
    var a=camPointers[ids[0]],b=camPointers[ids[1]];
    var d=Math.hypot(a.x-b.x,a.y-b.y);
    if(pinchDist>0&&d>0)camDistMul=clamp(camDistMul*pinchDist/d,.5,1.9);
    pinchDist=d;
    var mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    if(pinchMid){
      camYaw-=(mid.x-pinchMid.x)*.0055;
      camPitch=clamp(camPitch+(mid.y-pinchMid.y)*.0042,.5,1.18);
    }
    pinchMid=mid;return;
  }
  if(camDrag&&e.pointerId===camDrag.id){ /* 右鍵／Shift 拖動旋轉 3D 視角 */
    camYaw-=(e.clientX-prev.x)*.0055;
    camPitch=clamp(camPitch+(e.clientY-prev.y)*.0042,.5,1.18);
    return;
  }
  if(joyId!==null&&e.pointerId===joyId){ /* 浮動滾輪跟著拖動，自由360度 */
    if(joyBase&&Math.hypot(e.clientX-joyBase.x,e.clientY-joyBase.y)>7)joyMoved=true;
    joyMoveTo(e.clientX,e.clientY);
  }
});
function camPointerEnd(e){
  var wasJoy=(joyId!==null&&e.pointerId===joyId);
  var wasDrag=(camDrag&&e.pointerId===camDrag.id);
  delete camPointers[e.pointerId];
  if(Object.keys(camPointers).length<2){pinchDist=0;pinchMid=null;}
  if(wasDrag)camDrag=null;
  if(wasJoy){
    var tapped=!joyMoved&&performance.now()-joyStart<500;
    joyHide(); /* 放開滾輪消失，恢復全自動 */
    if(tapped){ /* 輕點不拖動：點地移動／點商店 NPC 開商店（原有規則保留） */
      mouseMove=screenToWorld(e.clientX,e.clientY);
      if(joined&&matchState==="playing"&&player&&player.alive){
        for(var ni=0;ni<SHOP_NPCS.length;ni++){
          if(dist(mouseMove,SHOP_NPCS[ni])<120&&dist(player,SHOP_NPCS[ni])<700){
            mouseMove=null;openShop("game");break;
          }
        }
      }
    }
  }
}
canvas.addEventListener("pointerup",camPointerEnd);
canvas.addEventListener("pointercancel",camPointerEnd);
addEventListener("blur",function(){camPointers={};camDrag=null;pinchDist=0;pinchMid=null;if(joyId!==null)joyHide();}); /* 失焦收起滾輪，不卡住移動 */
canvas.addEventListener("wheel",function(e){ /* 滾輪縮放 3D 鏡頭 */
  e.preventDefault();
  camDistMul=clamp(camDistMul*Math.exp(e.deltaY*.0011),.5,1.9);
},{passive:false});
if("ontouchstart" in window)document.body.classList.add("touch");
/* ===== 中間唯一視窗管理：觀戰選角／結算重選／戰況選單／上鏈紀錄 ===== */
var winOpen="winWait",winReturn="winWait";
var _modalReturn=null;
function closeOtherModals(except){ /* 一次只開一個大視窗，不互相疊住 */
  if(except!=="world"){var w=$("worldMap");if(w)w.hidden=true;}
  if(except!=="lw"){var lw=$("lwPanel");if(lw)lw.classList.remove("on");}
  if(except!=="hn"){var hn=$("hnPanel");if(hn)hn.classList.remove("on");}
}
window.__closeOtherModals=closeOtherModals;
window.__modalReturnSave=function(){if(winOpen){_modalReturn=winOpen;$("centerWin").style.display="none";}};
window.__modalReturnRestore=function(){if(_modalReturn){var r=_modalReturn;_modalReturn=null;showWin(r);}};
function showWin(name){
  closeOtherModals("center");_modalReturn=null;
  winOpen=name;
  $("centerWin").style.display="flex";
  ["winWait","winSettle","winMenu","winChain","winShop","winMall","winSettings","winSync","winCoCreate","winSponsor","winStory"].forEach(function(id){
    $(id).classList.toggle("on",id===name);
  });
}
function hideWin(){winOpen=null;$("centerWin").style.display="none";}
function openMenu(){
  if(!joined||matchState!=="playing")return;
  paused=true;stopMusic();
  showWin("winMenu");renderMenuStandings();syncSettingBtns();syncAutoBtn();
  updateHUD(true);
}
function closeMenu(){
  hideWin();paused=false;
  if(musicOn)startMusic();
  updateHUD(true);
}
/* ===== 商店分頁（中間唯一視窗）：村莊/亞丁城鎮商店 NPC、商店按鈕、金幣顯示都開這裡 ===== */
var shopReturn="game";
function openShop(from){
  shopReturn=from||(joined?(matchState==="settlement"?"settle":"game"):"wait");
  if(joined&&matchState==="playing"){paused=true;stopMusic();} /* 逛商店時暫停（連線房主對局持續） */
  showWin("winShop");renderShop();
  
}
function closeShop(){
  if(shopReturn==="mall"){showWin("winMall");renderMall();}
  else if(shopReturn==="settings"){showWin("winSettings");syncSettingBtns();syncAutoBtn();}
  else if(shopReturn==="menu"&&joined&&matchState==="playing"){showWin("winMenu");renderMenuStandings();}
  else if(shopReturn==="wait"&&!joined){showWin("winWait");renderLobby();}
  else if(shopReturn==="settle"&&matchState==="settlement"){showWin("winSettle");}
  else{hideWin();paused=false;if(musicOn)startMusic();}
  updateHUD(true);
}
function renderShop(){
  var gold=joined&&player?(player.gold||0):(playerSave.gold||0);
  var faction=joined&&player?player.faction:selectedFaction;
  var mySkills=joined&&player?(player.skills||[]):(playerSave.skills||[]);
  var gEl=$("shopGold");
  var clanTotal=clanGoldTotal(faction);
  if(gEl)gEl.textContent="🪙 金幣 "+gold+"（商店只有抽獎箱：隨機抽裝備/技能書/藥水/強化，壓住連抽；神武只有商城現金賣、永久）";
  var taxEl=$("shopTaxLine");if(taxEl)taxEl.textContent=castleTaxText()+(crownHolder>=0&&faction===crownHolder?"（你的血盟持有城堡，買東西免稅）":"");
  var html="",lastGroup="";
  SHOP_ITEMS.forEach(function(it){
    if(it.id==="god_weapon")return; /* 神武只在商城用儲值現金賣，村莊商店不賣、不能用金幣買 */
    if(it.group!==lastGroup){lastGroup=it.group;html+='<div class="shopGroup">'+it.group+"</div>";}
    var slotEq=it.slot?(joined&&player?player.equip[it.slot]:null):null;
    var taxAmt=(crownHolder>=0&&faction!==crownHolder&&castleTaxRate>0)?Math.max(1,Math.round(it.price*castleTaxRate)):0; /* 城堡稅收：含稅價 */
    var dis=!joined||gold<it.price+taxAmt;
var desc=it.desc+(taxAmt>0?"（含城堡稅 "+taxAmt+"，進"+FACTIONS[crownHolder].name+"金庫）":"");
    html+='<div class="shopItem'+(it.id.indexOf("god_")===0?" god":"")+'"><span class="sic">'+it.icon+'</span><span class="sinfo">'+
      '<span class="sname">'+it.name+'</span><br><span class="sdesc">'+desc+
      (!joined?"（加入對局後購買）":"")+'</span></span>'+
      '<button type="button" data-buy="'+it.id+'"'+(dis?" disabled":"")+">🪙 "+(it.price+taxAmt)+(taxAmt>0?"（含稅"+taxAmt+"）":"")+"</button></div>";
  });
  html+='<div class="shopGroup">🌌 神武只有🏬商城用儲值現金賣（現金買的永久保留、下一輪自動穿回）；抽獎箱不含神武</div>';
  var list=$("shopList");
  if(list&&list._htmlSig!==html){list._htmlSig=html;list.innerHTML=html;} /* 內容沒變不重建，商店點按/捲動不卡 */
}
function buyFromShop(id){
  if(id==="god_weapon"){feed("🏬 神武只有商城用儲值現金購買（永久），遊戲金幣不能買（按 N 開商城）");return;}
  if(["box1","box2","box3","box4"].indexOf(id)<0){feed("🛒 商店只有抽獎箱");return;}
  if(!joined){feed("🛒 先選角色進入遊戲，再開抽獎箱");return;}
  if(netRole==="client"){ /* 連線：房主扣金幣抽箱發貨，狀態同步回來 */
    netSend({t:"buy",item:id});
    feed("🎁 已開抽獎箱，同步中…");
    setTimeout(function(){renderShop();updateHUD(true);},420);
    return;
  }
  var r=buyItem(player,id);
  if(!r.ok)feed("🛒 "+r.msg);
  renderShop();updateHUD(true);
}
var shopHoldTimer=0,shopHoldDelay=0,shopHoldSuppressUntil=0;
function stopShopHold(){if(shopHoldTimer){clearInterval(shopHoldTimer);shopHoldTimer=0;}if(shopHoldDelay){clearTimeout(shopHoldDelay);shopHoldDelay=0;}}
function shopHoldCanRepeat(id){ /* 抽獎箱壓住連抽：金幣夠就繼續，放開停止 */
  if(["box1","box2","box3","box4"].indexOf(id)<0)return false;
  var gold=joined&&player?(player.gold||0):0;
  var it=shopItemById(id);return joined&&!!it&&gold>=it.price+castleTaxFor(player,it.price); /* 含城堡稅才連抽 */
}
$("shopList").addEventListener("pointerdown",function(e){ /* 抽獎箱壓住連抽，放開停止，不用一直按 */
  var b=e.target&&e.target.closest?e.target.closest("[data-buy]"):null;
  if(!b||b.disabled)return;
  e.preventDefault();
  var id=b.getAttribute("data-buy");
  stopShopHold();buyFromShop(id);shopHoldSuppressUntil=Date.now()+650;
  shopHoldDelay=setTimeout(function(){
    shopHoldTimer=setInterval(function(){
      if(!shopHoldCanRepeat(id)){stopShopHold();return;}
      buyFromShop(id);shopHoldSuppressUntil=Date.now()+650;
    },320);
  },420);
});
document.addEventListener("pointerup",stopShopHold);
document.addEventListener("pointercancel",stopShopHold);
$("shopList").addEventListener("click",function(e){
  var tab=e.target&&e.target.closest?e.target.closest("[data-spelltab]"):null;
  if(tab){window._shopSpellFilter=tab.getAttribute("data-spelltab");renderShop();return;}
  var b=e.target&&e.target.closest?e.target.closest("[data-buy]"):null;
  if(b&&!b.disabled&&Date.now()>=shopHoldSuppressUntil)buyFromShop(b.getAttribute("data-buy"));
});
$("closeShopBtn").addEventListener("click",closeShop);
$("shopBtn").addEventListener("click",function(){openShop("game");});
$("goldChip").addEventListener("click",function(){openShop("game");});
$("shopBtnWait").addEventListener("click",function(){openShop("wait");});
$("shopBtnSettle").addEventListener("click",function(){openShop("settle");});
$("menuShopBtn").addEventListener("click",function(){openShop("menu");});
/* ===== 商城（中間唯一視窗）：只販賣神武，只能用儲值現金購買（遊戲金幣不能買） =====
   儲值現金餘額存在本機（跨輪保留、不跟共用雲端進度同步，避免別人改到你的錢）；
   神武售價 GOD_WEAPON_CASH_PRICE（NT$300），扣儲值現金、不扣金幣，買了自動穿上。 */
var mallReturn="game",settingsReturn="game";
var CASH_KEY="lineage-siege-cash-v1",cashBalance=0,mallArmed=false,mallArmTimer=0,mallMsgText="";
try{cashBalance=Math.max(0,Math.floor(Number(localStorage.getItem(CASH_KEY))||0));}catch(e){}
function cashSave(){try{localStorage.setItem(CASH_KEY,String(cashBalance));}catch(e){}}
function mallSay(t){mallMsgText=t;var el=$("mallMsg");if(el)el.textContent=t;}
function openMall(from){
  mallReturn=from||(winOpen==="winMenu"?"menu":winOpen==="winShop"?"shop":winOpen==="winSettings"?"settings":winOpen==="winWait"?"wait":winOpen==="winSettle"?"settle":joined?(matchState==="settlement"?"settle":"game"):"wait");
  mallArmed=false;
  if(joined&&matchState==="playing"){paused=true;stopMusic();} /* 逛商城時暫停（連線房主對局持續） */
  showWin("winMall");renderMall();
}
function closeMall(){
  mallArmed=false;
  if(mallReturn==="menu"&&joined&&matchState==="playing"){showWin("winMenu");renderMenuStandings();}
  else if(mallReturn==="shop"){showWin("winShop");renderShop();}
  else if(mallReturn==="settings"){showWin("winSettings");syncSettingBtns();syncAutoBtn();}
  else if(mallReturn==="wait"&&!joined){showWin("winWait");renderLobby();}
  else if(mallReturn==="settle"&&matchState==="settlement"){showWin("winSettle");}
  else{hideWin();paused=false;if(musicOn)startMusic();}
  updateHUD(true);
}
function renderMall(){ /* 商城只賣神武一件：儲值現金定價，金幣再多也不能買 */
  var gEl=$("mallGold");
  if(gEl)gEl.textContent="💵 儲值現金餘額 NT$ "+cashBalance+(joined?"":"（先選角色進入遊戲後購買）");
  var it=shopItemById("god_weapon");
  var slotEq=joined&&player?player.equip.weapon:null;
  var dis=!joined||cashBalance<GOD_WEAPON_CASH_PRICE;
  var desc=it.desc+"｜"+(isVvip()?"你已擁有永久👑VVIP稱號與專屬獎勵":"購買即得永久👑VVIP稱號與專屬獎勵")+"｜"+vipRewardTableText()+"｜目前武器："+(slotEq?slotEq.icon+slotEq.name+" +"+(slotEq.enhance||0):"空（買了自動穿上）")+
    (!joined?"（加入對局後購買）":cashBalance<GOD_WEAPON_CASH_PRICE?"（儲值現金不足，先儲值）":"");
  var html='<div class="shopGroup">'+it.group+"</div>"+
    '<div class="shopItem god"><span class="sic">'+it.icon+'</span><span class="sinfo">'+
    '<span class="sname">'+it.name+'</span><br><span class="sdesc">'+desc+'</span></span>'+
    '<button type="button" data-mallbuy="god_weapon"'+(dis?" disabled":"")+">"+
    (mallArmed?"⚠️ 再按確認扣 NT$ "+GOD_WEAPON_CASH_PRICE:"💵 NT$ "+GOD_WEAPON_CASH_PRICE)+"</button></div>";
  var list=$("mallList");
  if(list&&list._htmlSig!==html){list._htmlSig=html;list.innerHTML=html;} /* 內容沒變不重建，商城點按/捲動不卡 */
  var msg=$("mallMsg");if(msg&&msg.textContent!==mallMsgText)msg.textContent=mallMsgText;
}
function buyGodWeaponCash(){ /* 神武購買：兩段確認後扣儲值現金（不扣金幣、不能壓住連點連買，避免誤扣現金） */
  if(!joined){mallSay("⚠️ 先選角色進入遊戲，才能在商城買神武。");return;}
  if(cashBalance<GOD_WEAPON_CASH_PRICE){
    mallArmed=false;
    mallSay("💵 儲值現金不足：神武需要 NT$ "+GOD_WEAPON_CASH_PRICE+"，目前餘額 NT$ "+cashBalance+"。先在下方儲值現金，入帳後再買（遊戲金幣不能買神武）。");
    renderMall();return;}
  if(!mallArmed){ /* 第一段：先確認金額，再按一次才扣儲值現金 */
    mallArmed=true;
    mallSay("🌌 購買永久神武將扣儲值現金 NT$ "+GOD_WEAPON_CASH_PRICE+"（目前餘額 NT$ "+cashBalance+"，扣完剩 NT$ "+(cashBalance-GOD_WEAPON_CASH_PRICE)+"），現金買的是永久的並得永久👑VVIP稱號，再按一次購買按鈕確認。");
    clearTimeout(mallArmTimer);
    mallArmTimer=setTimeout(function(){mallArmed=false;if(winOpen==="winMall")renderMall();},5000);
    renderMall();return;}
  mallArmed=false;clearTimeout(mallArmTimer);
  cashBalance-=GOD_WEAPON_CASH_PRICE;cashSave(); /* 先扣儲值現金並存本機，發貨失敗會退回 */
  if(netRole==="client"){ /* 連線：儲值現金在本機扣，房主發神武並同步裝備與 VVIP 稱號 */
    grantVvip(false); /* 買商城的玩家得永久 VVIP */
    netSend({t:"buy",item:"god_weapon",cash:1});
    mallSay("🌌 已扣儲值現金 NT$ "+GOD_WEAPON_CASH_PRICE+" 購買神武並得永久👑VVIP稱號，同步中…餘額 NT$ "+cashBalance+"。");
    feed("🏬 商城：已扣儲值現金 NT$ "+GOD_WEAPON_CASH_PRICE+" 購買神武，餘額 NT$ "+cashBalance);
    renderMall();updateHUD(true);return;}
  var r=buyItem(player,"god_weapon",{cashPaid:true});
  if(!r.ok){cashBalance+=GOD_WEAPON_CASH_PRICE;cashSave(); /* 發貨失敗退回儲值現金 */
    mallSay("⚠️ "+r.msg+"，儲值現金已退回，餘額 NT$ "+cashBalance+"。");}
  else{grantVvip(false); /* 買商城的玩家得永久 VVIP */
    mallSay("🌌 購買成功！永久神武已自動穿上並得永久👑VVIP稱號（下一輪循環裝備消失、神武自動穿回，不掉落不爆掉），扣儲值現金 NT$ "+GOD_WEAPON_CASH_PRICE+"，餘額 NT$ "+cashBalance+"。");}
  renderMall();updateHUD(true);
}
$("mallList").addEventListener("click",function(e){ /* 商城只賣神武：點購買走兩段確認扣儲值現金，不連點 */
  var b=e.target&&e.target.closest?e.target.closest("[data-mallbuy]"):null;
  if(b&&!b.disabled)buyGodWeaponCash();
});
$("mallTopUp").addEventListener("click",function(e){ /* 儲值現金：尚未設定收款連結前不扣款、不假入帳 */
  var b=e.target&&e.target.closest?e.target.closest("[data-topup]"):null;
  if(!b)return;
  var amt=Math.floor(Number(b.getAttribute("data-topup"))||0);
  mallSay("⚠️ 儲值通道尚未開通：目前還沒有設定收款連結，所以按了不會扣款、儲值現金也不會入帳。設定收款連結後，儲值 NT$ "+amt+" 就會入帳到餘額（目前 NT$ "+cashBalance+"），再用儲值現金買神武。");
  renderMall();
});
/* ===== 設定鍵：音樂/音效/速度/自動練功，並連結開始介面（選角色） ===== */
function openSettings(from){
  settingsReturn=from||(winOpen==="winMenu"?"menu":winOpen==="winShop"?"shop":winOpen==="winMall"?"mall":winOpen==="winWait"?"wait":winOpen==="winSettle"?"settle":joined?(matchState==="settlement"?"settle":"game"):"wait");
  if(joined&&matchState==="playing"){paused=true;stopMusic();}
  showWin("winSettings");syncSettingBtns();syncAutoBtn();
  var hb=$("setHomeBtn");if(hb)hb.textContent=joined?"🏠 回到開始介面（選角色，電腦補回你的位置）":"🏠 回到開始介面（選角色）";
  var cb=$("closeSettingsBtn");if(cb)cb.textContent=joined?"▶ 返回戰鬥":"返回";
}
function closeSettings(){
  if(settingsReturn==="menu"&&joined&&matchState==="playing"){showWin("winMenu");renderMenuStandings();}
  else if(settingsReturn==="shop"){showWin("winShop");renderShop();}
  else if(settingsReturn==="mall"){showWin("winMall");renderMall();}
  else if(settingsReturn==="wait"&&!joined){showWin("winWait");renderLobby();}
  else if(settingsReturn==="settle"&&matchState==="settlement"){showWin("winSettle");}
  else{hideWin();paused=false;if(musicOn)startMusic();}
  updateHUD(true);
}
function goStartScreen(){ /* 設定鍵連結開始介面：離開對局回選角色開始介面，電腦補位、金幣保留 */
  if(joined){leaveGame();return;}
  paused=false;showWin("winWait");renderLobby();
  var card=document.querySelector("#centerWin .card");if(card)card.scrollTop=0;
}
$("mallBtn").addEventListener("click",function(){openMall("game");});
$("settingsBtn").addEventListener("click",function(){openSettings("game");});
$("mallBtnWait").addEventListener("click",function(){openMall("wait");});
$("menuMallBtn").addEventListener("click",function(){openMall("menu");});
$("menuSettingsBtn").addEventListener("click",function(){openSettings("menu");});
$("shopToMallBtn").addEventListener("click",function(){openMall("shop");});
$("shopSettingsBtn").addEventListener("click",function(){openSettings("shop");});
$("closeMallBtn").addEventListener("click",closeMall);
$("mallToShopBtn").addEventListener("click",function(){openShop("mall");});
$("mallSettingsBtn").addEventListener("click",function(){openSettings("mall");});
$("setMallBtn").addEventListener("click",function(){openMall("settings");});
$("setShopBtn").addEventListener("click",function(){openShop("settings");});
$("setHomeBtn").addEventListener("click",goStartScreen);
$("closeSettingsBtn").addEventListener("click",closeSettings);
(function(){var b=$("setSimpleBtn");if(!b)return; /* 簡約版開關：存本機後重新載入套用 */
  b.textContent=window.__SIMPLE_MODE?"🪶 簡約版：開（點切換完整版）":"🪶 簡約版：關（完整版，點切換簡約版）";
  b.addEventListener("click",function(){var nv=!window.__SIMPLE_MODE;window.__simpleModePending=nv;
    try{localStorage.setItem("lwSimpleModeV2",nv?"1":"0");}catch(e){}
    b.textContent="⏳ 切換中，同步設定並重新載入…";
    if(typeof autoSaveAll==="function")autoSaveAll("設定",true); /* 先把簡約版設定同步出去，瀏覽器那邊自動跟上 */
    setTimeout(function(){location.reload();},900);});})();

function leaveGame(){ /* 本機玩家離開：電腦補回你的位置，電腦24H繼續自動對戰、自動開下一輪 */
  if(!joined)return;
  autoSaveAll("離開對局",true); /* 離開自動存：進度＋循環序號＋設定存本機並上雲端，下一個玩家接續同一局、不重開 */
  units.forEach(function(u){if(u.human||u.isPlayer){u.isPlayer=false;u.human=false;u.netId=null;u.name=freshBotName(u);}}); /* 真人位全由電腦補回 */
  joined=false;pendingClass=null;paused=false;running=true;
  try{if(netConn)netConn.close();}catch(e){}
  try{if(netPeer)netPeer.destroy();}catch(e){}
  netConn=null;netPeer=null;netPeers={};netRole="solo";netHumans=1;netTries=0;netSlot=-1;if(typeof gmClearSlot==="function")gmClearSlot();netRoster=[];netMigrating=false;netMySeq=-1;netWaiting=false;if(typeof renderServerPick==="function")renderServerPick();setTimeout(function(){if(typeof netProbeAll==="function")netProbeAll(true);},900);
  updateNetLabel();
  stopMusic();hideTransition();
  $("hud").style.display="none";
  renderLobby();
  showWin("winWait");
  var ws=$("waitStatus");
  if(ws)ws.textContent="🤖 你已離開 — 電腦補回你的位置，電腦24H繼續自動對戰（唯一一局進行中），選職業加入就從打怪時間重新開始（一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人）；🛠️ 凌晨5點後臺維修不中斷循環";
  updateLiveStatus();
  updateHUD(true);
}
function syncSfxUI(){ /* 音效開關/音量兩處控制同步顯示 */
  ["sfxBtn","menuSfxBtn","setSfxBtn"].forEach(function(id){var b=$(id);if(b)b.textContent=sfxOn?"🔊音效開":"🔇音效關";});
  ["sfxVol","menuSfxVol","setSfxVol"].forEach(function(id){var r=$(id);if(r&&document.activeElement!==r)r.value=Math.round(sfxVol*100);});
}
function syncSettingBtns(){
  ["musicBtn","menuMusicBtn","setMusicBtn"].forEach(function(id){var b=$(id);if(b)b.textContent=musicOn?"🎵音樂開":"🔇音樂關";});
  syncSfxUI();
  ["speedBtn","menuSpeedBtn","setSpeedBtn"].forEach(function(id){var b=$(id);if(b)b.textContent="速度 ×"+speed;});
  var rb=$("setResBtn");if(rb)rb.textContent="🔍 解析度："+resModeLabel()+"（點切換 "+
    resModeLabel(RES_MODES[(RES_MODES.indexOf(resMode)+1)%RES_MODES.length])+"）";
  var sb2=$("setScreenBtn");if(sb2)sb2.textContent="🖼️ 畫面："+screenModeLabel()+"（點切換 "+
    screenModeLabel(SCREEN_MODES[(SCREEN_MODES.indexOf(screenMode)+1)%SCREEN_MODES.length])+"）";
  var rs=$("resStatus");if(rs)rs.textContent="🔍 解析度："+resModeLabel()+
    (typeof qDpr==="function"?"（3D "+qDpr().toFixed(2)+" 倍／名牌層 "+qOverlayDpr().toFixed(2)+" 倍）":"")+
    " · 🖼️ 畫面："+screenModeLabel()+"（固定不跳動，點上方按鈕更改、自動同步）";
  var sp=document.querySelectorAll("#speedPick button[data-speed]");
  for(var i=0;i<sp.length;i++){var on=Number(sp[i].getAttribute("data-speed"))===speed;
    sp[i].classList.toggle("on",on);sp[i].setAttribute("aria-pressed",on?"true":"false");}
}
function cycleResMode(){ /* 遊戲內更改解析度：原本→清晰→流暢→省電，立即套用一次後固定不跳動 */
  resMode=RES_MODES[(RES_MODES.indexOf(resMode)+1)%RES_MODES.length];
  try{localStorage.setItem("lwResModeV1",resMode);}catch(e){}
  resLockClear(); /* 玩家主動改解析度：解鎖重算一次，之後再鎖定不跳動 */
  if(typeof resize==="function")resize(true);
  syncSettingBtns();autoSaveAll("設定",true);
  feed("🔍 解析度："+resModeLabel()+"（3D "+qDpr().toFixed(2)+" 倍／名牌層 "+qOverlayDpr().toFixed(2)+
    " 倍，固定不跳動，已同步到瀏覽器）");}
function cycleScreenMode(){ /* 遊戲內更改畫面：原本→明亮→電影，立即生效 */
  screenMode=SCREEN_MODES[(SCREEN_MODES.indexOf(screenMode)+1)%SCREEN_MODES.length];
  try{localStorage.setItem("lwScreenModeV1",screenMode);}catch(e){}
  applyScreenMode();syncSettingBtns();autoSaveAll("設定",true);
  feed("🖼️ 畫面："+screenModeLabel()+"（已同步到瀏覽器）");}
(function(){var b=$("setResBtn");if(b)b.addEventListener("click",cycleResMode);
  var b2=$("setScreenBtn");if(b2)b2.addEventListener("click",cycleScreenMode);})();
function toggleMusic(){
  musicOn=!musicOn;syncSettingBtns();autoSaveAll("設定",true); /* 設定立即生效＋自動存檔，免確認 */
  if(musicOn){musicUnlocked=true;if(running&&!paused)startMusic();}else stopMusic();
  feed(musicOn?"🎵 音樂開啟（固定四段：野外田野風／攻城重金屬／奪冠隊伍史詩風／攻城結束榮耀風，依階段自動切換；音效與人聲播報共存可調音量）":"🔇 音樂已靜音（固定四段音樂皆關閉）");
  renderMenuStandings();
}
function setSpeed(n){ /* 登入介面調速度1-5倍：立即生效＋自動上鏈紀錄＋同步在網站上（真人連線對局全線固定×1，設定保留給單機） */
  n=Math.max(1,Math.min(5,Math.floor(Number(n)||1)));
  if(n===speed){syncSettingBtns();return;}
  speed=n;syncSettingBtns();autoSaveAll("設定",true); /* 設定自動存檔＋排程同步上傳 */
  if(typeof addBlock==="function")addBlock("遊戲速度","登入介面調整遊戲速度為 ×"+n+" 倍（自動上鏈紀錄）",true);
  var st=$("speedChainState");
  if(st)st.textContent="⛓ 速度 ×"+n+" 已自動上鏈紀錄＋同步"+(typeof netRole!=="undefined"&&netRole!=="solo"?"（真人連線對局固定×1，單機生效）":"");
  feed("⚡ 遊戲速度 ×"+n+" 倍 — 已自動上鏈紀錄＋同步"+(typeof netRole!=="undefined"&&netRole!=="solo"?"（真人連線對局全線固定×1，單機生效）":""));
}
function cycleSpeed(){setSpeed(speed>=5?1:speed+1);} /* 速度鈕循環 1→2→3→4→5→1 */
(function(){var sp=document.querySelectorAll("#speedPick button[data-speed]");
  for(var i=0;i<sp.length;i++)(function(b){b.addEventListener("click",function(){setSpeed(Number(b.getAttribute("data-speed")));});})(sp[i]);})();
["musicBtn","menuMusicBtn","setMusicBtn"].forEach(function(id){$(id).addEventListener("click",toggleMusic);});
["sfxBtn","menuSfxBtn","setSfxBtn"].forEach(function(id){var b=$(id);if(b)b.addEventListener("click",function(){sfxToggle();if(sfxOn)sfx("swing",player?player.x:0,player?player.y:0,2);});});
["sfxVol","menuSfxVol","setSfxVol"].forEach(function(id){var r=$(id);if(!r)return;
  r.addEventListener("input",function(){sfxSetVol(Number(r.value)/100);});
  r.addEventListener("change",function(){sfxInit();sfx("levelup",0,0,2);}); /* 放開滑桿試聽音量 */
});
["speedBtn","menuSpeedBtn","setSpeedBtn"].forEach(function(id){$(id).addEventListener("click",cycleSpeed);});
$("chainBtnWait").addEventListener("click",openChain);
$("menuChainBtn").addEventListener("click",openChain);
$("resumeBtn").addEventListener("click",closeMenu);
$("leaveBtn").addEventListener("click",leaveGame);
$("leaveBtn2").addEventListener("click",leaveGame);
$("timerLine").addEventListener("click",function(){
  if(winOpen==="winMenu")closeMenu();
  else if(joined&&matchState==="playing")openMenu();
});
function syncAutoBtn(){ /* 自動練功圖示：🤖自動／🕹️手動，圖示＋小字標籤 */
  autoBattle=autoMode;autoMagic=true;
  var b=$("autoBtn");if(b)b.textContent=autoMode?"🤖 自動練功：開（點圖示或F鍵切手動）":"🕹️ 手動練功：開（點圖示或F鍵切自動）";
  var sb=$("setAutoBtn");if(sb)sb.textContent=autoMode?"🤖 自動練功：開（點圖示或F鍵切手動）":"🕹️ 手動練功：開（點圖示或F鍵切自動）";
  var badge=$("autoBadge");
  if(badge){badge.classList.toggle("manual",!autoMode);
    badge.setAttribute("aria-pressed",autoMode?"true":"false");
    badge.setAttribute("aria-label",autoMode?"自動練功中，點一下切換手動":"手動練功中，點一下切換自動");
    var ic=badge.querySelector(".abIcon"),lb=badge.querySelector(".abLabel");
    if(ic)ic.textContent=autoMode?"🤖":"🕹️";
    if(lb)lb.textContent=autoMode?"自動":"手動";}
}
function toggleAuto(){ /* 點圖示切換 手動／自動練功 */
  autoMode=!autoMode;
  try{localStorage.setItem("lineage-siege-auto-mode",autoMode?"1":"0");}catch(e){}
  if(player){player.fleeing=false;player.retreat=false;mouseMove=null;}
  syncAutoBtn();
  if(typeof autoSaveAll==="function")autoSaveAll("設定",true); /* 自動/手動設定同步到瀏覽器/卡片 */
  try{if(typeof sfx==="function"&&player)sfx("ui",player.x,player.y,1);}catch(e){}
  feed(autoMode
    ?"🤖 自動練功：自己打怪殺人（主動索敵追打怪物與敵人）、攻城、撿裝備、半血自動撤退邊跑邊喝藥 — 不用按鍵（點右下圖示或F鍵切手動）"
    :"🕹️ 手動練功：自己走位（按住畫面浮動搖桿／WASD／點地移動），靠近敵人自動攻擊、施放魔法、喝藥；不自動跑圖、不自動撤退（點右下圖示或F鍵切自動）");
}
$("autoBtn").addEventListener("click",function(){toggleAuto();});
$("setAutoBtn").addEventListener("click",function(){toggleAuto();});
$("autoBadge").addEventListener("click",function(){toggleAuto();}); /* 自動練功圖示點按切換手動/自動 */
if($("dualJoinNorth"))$("dualJoinNorth").addEventListener("click",function(){playerDualJoin(0);}); /* 自由加入北城陣營 */
if($("dualJoinSouth"))$("dualJoinSouth").addEventListener("click",function(){playerDualJoin(1);}); /* 自由加入南城陣營 */
/* ===== 按鈕/視窗不能按修復（2026-12-28 再修）=====
   手機手指按下後稍微滑動，瀏覽器把 click 派給共同祖先、按鈕就收不到，看起來像按不下去；
   主執行緒忙（打怪/特效）時 click 也容易被吃掉。HUD 與所有視窗（中間視窗商店/商城/
   設定/選單/劇情/共創/贊助、世界地圖、天堂W、線上GM、提示框）內的按鈕都在 pointerup
   判定（放開在按鈕附近）就直接觸發，並只攔截同一位置隨後的原生 click 防連按兩次。
   本次再修四個真機漏按原因：
   1. 多指：另一指按畫布搖桿不再清掉已記錄的按鈕按下（依 pointerId 分開記）；
   2. 視窗重繪：按下後商店/清單重繪換掉按鈕，放開時依 id/data 找回同一顆再觸發；
   3. 誤攔：快速連點兩顆不同位置的視窗按鈕，第二下不再被前一下的防重複攔截吃掉；
   4. 門檻放寬：按壓時間<1600ms、HUD 位移<52px、視窗內<34px（捲動視窗仍不誤觸）。 */
(function(){
  var downs={},swallow=null;
  var SEL="#hud button,#hnBadge,#miniWrap,#perfChip,#centerWin button,#centerWin summary,#centerWin a,"+
    "#worldMap button,#lwPanel button,#lwPanel a,#lwPanel .lwItem,#hnPanel button,#hnPanel a,#hnToast button";
  function btnOfTarget(t){
    if(!t||!t.closest)return null;
    var b=t.closest(SEL); /* 視窗內按鈕一樣放開即觸發，不被捲動/忙碌吃掉click */
    if(!b||b.disabled)return null;
    if(b.id==="chatSend")return null; /* 表單送出走原生 submit */
    return b;
  }
  function sigOf(b){
    if(b.id)return"#"+b.id;
    var buy=b.getAttribute&&b.getAttribute("data-buy");
    if(buy)return'[data-buy="'+buy+'"]';
    var enh=b.getAttribute&&b.getAttribute("data-enh");
    if(enh)return'[data-enh="'+enh+'"]';
    return null;
  }
  document.addEventListener("pointerdown",function(e){
    var b=btnOfTarget(e.target);
    if(b)downs[e.pointerId]={el:b,x:e.clientX,y:e.clientY,at:Date.now(),sig:sigOf(b),
      inWin:!!(b.closest&&b.closest("#centerWin,#worldMap,#lwPanel,#hnPanel"))};
    /* 按在畫布/搖桿的另一指不清除記錄：邊走邊按視窗也按得到 */
  },true);
  document.addEventListener("pointerup",function(e){
    var down=downs[e.pointerId];
    if(!down)return;
    delete downs[e.pointerId];
    var b=down.el,dx=e.clientX-down.x,dy=e.clientY-down.y,dt=Date.now()-down.at;
    var lim=down.inWin?34:52; /* 視窗內捲動不誤觸：門檻較嚴；HUD 按鈕手指滾動也算按到 */
    if(dt>1600||dx*dx+dy*dy>lim*lim)return; /* 長按/拖曳不觸發（壓住連抽走 pointerdown） */
    if(!b.isConnected){ /* 按下後視窗重繪換掉按鈕：找回同一顆，找不到用放開位置的按鈕 */
      var nb=down.sig?document.querySelector(down.sig):null;
      if(!nb||nb.disabled)nb=btnOfTarget(document.elementFromPoint(e.clientX,e.clientY));
      if(!nb||nb.disabled)return;
      b=nb;
    }
    var r=b.getBoundingClientRect();
    if(e.clientX<r.left-22||e.clientX>r.right+22||e.clientY<r.top-22||e.clientY>r.bottom+22)return;
    swallow={el:b,at:Date.now(),x:e.clientX,y:e.clientY};
    b.click(); /* 直接觸發，不等瀏覽器 click（滑動/忙碌/重繪都不漏按） */
  },true);
  document.addEventListener("pointercancel",function(e){delete downs[e.pointerId];},true);
  document.addEventListener("click",function(e){
    /* 放開已觸發過：只攔同一顆（或觸發後視窗切換、原生 click 落在同位置新按鈕）的
       隨後原生 click；不同位置的快速第二下照常生效，連點兩顆視窗按鈕都按得到 */
    if(!swallow||!e.isTrusted)return;
    if(Date.now()-swallow.at>=500){swallow=null;return;}
    var t=e.target,el=swallow.el;
    var same=t===el||(el.contains&&el.contains(t))||(t.contains&&t.contains(el));
    var near=Math.abs(e.clientX-swallow.x)<=26&&Math.abs(e.clientY-swallow.y)<=26;
    if(same||near){e.stopPropagation();e.preventDefault();swallow=null;}
  },true);
})();
$("recallBtn").addEventListener("click",function(){recallPlayer();}); /* 回捲（不讀秒）：持冠回城、買了盟屋回主村、沒盟屋回村 */
$("castleBtn").addEventListener("click",function(){flyPlayerToCastle();}); /* 回城（奪城後持冠血盟才顯示，瞬間滿血滿魔） */
/* 左邊兩個視窗可關閉：✕ 隱藏視窗、原位置留小按鈕重新打開（各自獨立，遊戲進行不受影響） */
function setLeftPanel(panelId,closeId,showId,open){
  var panel=$(panelId),closeBtn=$(closeId),showBtn=$(showId);
  if(panel)panel.classList.toggle("hudHidden",!open);
  if(showBtn){showBtn.hidden=!!open;showBtn.setAttribute("aria-expanded",open?"true":"false");}
  if(closeBtn)closeBtn.setAttribute("aria-expanded",open?"true":"false");
  saveSettings(); /* 面板開關自動存檔，下次開啟照舊 */
}
$("playerBarsClose").addEventListener("click",function(){setLeftPanel("playerBars","playerBarsClose","playerBarsShow",false);});
$("playerBarsShow").addEventListener("click",function(){setLeftPanel("playerBars","playerBarsClose","playerBarsShow",true);});
$("questClose").addEventListener("click",function(){setLeftPanel("questTrack","questClose","questShow",false);});
$("questShow").addEventListener("click",function(){setLeftPanel("questTrack","questClose","questShow",true);});
syncAutoBtn();

/* ================= 短暫提示與頭上喊話（無組隊視窗、無對話視窗） ================= */
var lastAiShout=0;
function pickLine(arr){return fixedCyclePick(arr,"line:"+((arr&&arr[0]&&arr[0].name)||(arr&&arr[0])||"").toString().slice(0,6)+":"+arr.length);} /* 喊話/台詞固定依序輪替 */
var SHOUT_HUNT=["打怪掉金幣了！自動撿起來，存夠去商店抽獎箱抽裝備技能書！","金幣跨輪保留，存夠了買盟屋，旗幟掛起來全血盟都變強！","野外怪物繁多，出村打最近的那隻升級！","野外是 PK 區，看到敵對血盟就打！","主村在地圖正中央，六村與南北兩城的路線都連著主村，攻城沿官道經主村衝城！","沒血就回村瞬間滿血，野怪不會追進村，村莊變大更安全！","村外獵場怪很多，先打最近的，等級夠了再去荒原！","食人妖精經驗高，騎士頂前面，魔法師注意敵人 PK！","血盟經驗共享！我在遠處打怪，你們也分得到經驗，一起升級！","怪掉裝備了！地上發光的那件自動撿起來穿上，重覆的還能強化+1到+100！","升級了！血量攻擊都變強了！","被打就回村，安全區裡回血又不能 PK，補好再出來！","黑暗妖精暗影隱身了！小心背刺，貼近才能發現他！","世界王出現了！組隊圍攻，固定長間隔掉神話裝備！","毒刃中毒了！持續掉血，快回村解毒！"];
var SHOUT_GATE=["敢來的都是勇者！跟我衝，進去就是亂一波！","人越多越敢衝！全部壓上城門口，造勢喊起來！","進去兩秒被鎖定也要衝，倒下復活再衝！","🌌 傳說級攻城！拼命搶城！集中火力打外城門，打破再衝內城門！","黑暗妖精暗影隱身切後排，毒刃背刺持冠君主！","亞丁城三城門左右兩層塔樓共有兩城各八名弓手在城牆上、八名城堡警衛在城內守城，魔法師先壓制他們！","騎士頂前面打城門，妖精後排輸出，不准退！","城門血量在掉了，全部壓上破門，王座就在裡面！"];
var SHOUT_DEFEND=["守住外城門與內城門！守住中庭守護塔，敵人打破中庭守護塔掉皇冠即可奪冠，不需殺君主！","八名弓手在城牆上射擊、八名城堡警衛在城內追打闖入者，我們內城門自由進出、退到門後反撲！","君主鎮守王座，我們在亞丁城裡重生，拼命防守！","低血就按回捲回城，瞬間滿血滿魔再守王座！"];
var SHOUT_CROWN_WIN=["🌌 傳說級奪冠慶典！王冠到手！全軍入主亞丁城，守住兩道城門與王座！","稱王了！敵人傳送回村莊了，我們在亞丁城裡重生、內城門自由進出，門口佈防！"];
var SHOUT_CROWN_LOSE=["可惡，被傳送回村莊了…重新集結拼命搶城！","還沒結束！破外城左／右門、破內城門、打中庭守護塔掉皇冠，王冠再搶回來！"];
var SHOUT_RESPAWN=["復活了，馬上回城門拼命搶城！","復活了，這次跟緊君主破兩道門打反王肯恩！","買了盟屋就能在亞丁城鎮復活，亞丁離城遠了點但比自己村莊近！"];
var SHOUT_HELP=["君主倒了！快掩護，別讓王冠被搶走！","求援！內城門這邊快撐不住了！","治療跟上，前排快沒血了，低血就回村！"];
var SHOUT_KILL=["倒下一個，繼續壓！拼命搶城！","漂亮！城門口清出一條路了！","就是這樣，往王座大廳推進打反王肯恩！"];
/* ===== 對話彈幕（無對話窗）：公告／奪冠／BOSS／上鏈／玩家對話／電腦彈幕全在右下方小走廊飛，不擋視窗 ===== */
var chatChannel="world";var dmLanesTop=[],dmLanesBottom=[],dmBaseCache=0,dmBaseAt=0; /* 彈幕全在右下方：所有頻道共用右下走廊跑道，不飛越中央與其他視窗 */
var SHOUT_REPLY=["收到！跟緊我，拼命搶城！","好！我掩護你，一起衝！","了解！打最近的敵人，別落單！","收到，君主優先，保護好君主！","好，低血就回村滿血再回來！"];
function chatLine(tag,tagCls,name,nameColor,text,cls,prio){ /* 彈幕只在右下方走廊由右飛到左，不擋任務/地圖/魔法欄等視窗。prio=真人公頻：所有人都要看得到，不被電腦彈幕擠掉 */
  var layer=$("danmaku");if(!layer||!text)return;
  var vw=window.innerWidth||document.documentElement.clientWidth||800;
  var vh=window.innerHeight||document.documentElement.clientHeight||600;
  var chan=(tagCls==="myth"||cls==="myth")?"myth":(tagCls==="sys"||cls==="sys")?"sys":(tagCls==="chain"||cls==="chain")?"chain":"world";
  var isTop=(chan==="sys"||chan==="chain"||chan==="myth");
  var dmCap=qDanmakuCap();
  if(layer.children.length>=dmCap){ /* 所有頻道都封頂：系統訊息不再無限堆疊壓住視窗、拖慢合成 */
    var removed=false;
    for(var dci=0;dci<layer.children.length;dci++){
      var ch=layer.children[dci];
      if(prio&&!ch.dataset.prio){layer.removeChild(ch);removed=true;break;}
      if(!prio&&isTop&&(ch.dataset.chan==="sys"||ch.dataset.chan==="chain")){
        layer.removeChild(ch);removed=true;break;}}
    if(!removed&&!(prio&&layer.children.length<dmCap+4))return; /* 公告橫幅與提示列已顯示同資訊，彈幕略過不堆疊 */
  }
  var disp=String(text),lim=vw<760?40:54;
  if(disp.length>lim)disp=disp.slice(0,lim)+"…"; /* 長訊息截短顯示，完整內容在公告/提示列 */
  var d=document.createElement("div");d.className="dm "+chan;
  d.dataset.prio=prio?"1":"";d.dataset.chan=chan;
  if(tag){var tg=document.createElement("span");tg.className="dtag";tg.textContent=tag;d.appendChild(tg);}
  if(name){var w=document.createElement("span");w.className="who";w.textContent=name+"：";d.appendChild(w);}
  d.appendChild(document.createTextNode(disp));
  layer.appendChild(d);
  var nowMs=Date.now();
  var wpx=Math.min(640,70+disp.length*14.5+(name?name.length*14.5:0)); /* 寬度估算，不讀 offsetWidth 觸發版面重排 */
  var speed=vw<760?92:108;
  var shortLand=vh<=560&&vw>vh;
  /* 走廊寬度與 game.css 右下 #danmaku 盒子一致：只在右下方商店/回捲上方飛 */
  var corridor=shortLand?Math.min(300,vw*0.4):vw<760?Math.min(300,vw*0.74):vw<=980?Math.min(340,vw*0.44):Math.min(340,vw*0.4);
  var dur=(corridor+wpx+20)/speed;
  var laneH=(shortLand||vw<760)?21:22;
  var lanes=dmLanesBottom,laneCount=(shortLand||vw<760)?2:3;
  var now=nowMs,lane=-1,earliest=Infinity,earlyLane=0;
  for(var i=0;i<laneCount;i++){
    var freeAt=lanes[i]||0;
    if(freeAt<=now){lane=i;break;}
    if(freeAt<earliest){earliest=freeAt;earlyLane=i;}
  }
  var delay=0;
  if(lane<0){lane=earlyLane;delay=Math.min(6000,Math.max(0,earliest-now));}
  lanes[lane]=now+delay+((wpx+36)/speed)*1000; /* 前一則尾巴進走廊後這條跑道才再用，不重疊 */
  d.style.bottom=(lane*laneH)+"px"; /* 跑道在右下走廊盒子內由下往上疊 */
  d.style.animationDuration=dur+"s";
  if(delay)d.style.animationDelay=delay+"ms";
  var kill=function(){if(d.parentNode)d.parentNode.removeChild(d);};
  d.addEventListener("animationend",kill);
  setTimeout(kill,delay+dur*1000+800);
}
function setChatMin(min){ /* 彈幕輸入最小化／放大展開切換 */
  var bar=$("chatBar"),mini=$("chatMini");
  if(bar)bar.classList.toggle("min",!!min);
  if(mini)mini.setAttribute("aria-expanded",min?"false":"true");
}
function expandChat(){ /* 點半透明小按鈕或 / 鍵：放大展開輸入框並聚焦 */
  setChatMin(false);
  var ci=$("chatInput");if(ci)ci.focus();
}
function collapseChat(){ /* 送出或點收合：縮回最小化半透明小按鈕 */
  setChatMin(true);
  var ci=$("chatInput");if(ci)ci.blur();
}
function addChat(ch,faction,name,text){
  if(ch==="chain"){chatLine("上鏈","chain",name,"#67e8f9",text,"chain");feed("⛓ "+text);return;}
  chatLine("公頻","world",name,
    (faction>=0&&FACTIONS[faction])?FACTIONS[faction].color:null,text);
}
function addSystemChat(text){if(!text)return;chatLine("系統","sys",null,null,text,"sys");feed(text);}
function aiShout(u,text,ch){ /* 電腦世界／血盟頻道：彈幕＋頭上泡泡（泡泡只顯示開頭，完整內容看彈幕） */
  if(!u||!u.name||!text)return;
  var now=Date.now();
  if(now-lastAiShout<900)return;
  lastAiShout=now;
  u.bubble=text.length>20?text.slice(0,20)+"…":text;u.bubbleT=3.6;u.bubbleKind="world";
  chatLine("公頻","world",
    (FACTIONS[u.faction]?FACTIONS[u.faction].icon:"")+u.name,
    FACTIONS[u.faction]?FACTIONS[u.faction].color:null,text);
}

/* ===== 一般話：電腦除了世界頻道彈幕，畫面上附近也會說一般話（頭上白色泡泡、只有附近看得到，不進世界頻道） ===== */
var SHOUT_GENERAL_HUNT=["打這隻！經驗共享喔","跟緊我，別落單","掉裝備了，快撿！","這邊怪很多，慢慢清","低血就回村補滿","小心敵盟來 PK！","升級了！繼續衝","金幣存起來買盟屋","騎士頂前面，我輸出","魔法師站後面一點","妖精射遠一點的怪","黑暗妖精小心背刺","打完這波往獵場深處走","藥水先留著，別亂喝","隊友在遠處打也有經驗"];
var SHOUT_GENERAL_SIEGE=["衝城門！集中火力","跟著君主走，別散開","先打警衛弓箭手","城門快破了，加把勁","低血回捲，滿血再來","掩護君主，他要摸王冠","內城門就在前面！","別追人，先破門","後排注意敵人切入","一起壓上去！"];
var SHOUT_GENERAL_DEFEND=["守住城門，別讓他們進來","守住中庭守護塔！","退到門後反撲","低血回城補滿再守","王座大廳集合","弓箭手幫忙壓制門口"];
var SHOUT_GENERAL_VILLAGE=["回村補滿了，出發！","商店抽獎箱抽藥水再走","村裡安全，先喘口氣","裝備換好了，走吧","等隊友集合再出村"];
var SHOUT_GENERAL_LOW=["快沒血了，掩護我！","我要回村補血了","治療跟上，拜託！","先退一下，別硬撐"];
var SHOUT_GENERAL_REPLY=["收到！","好，跟上！","了解，我掩護你","嗯，一起走","好，我在你旁邊","收到，別落單"];
function aiGeneralSay(u,text){ /* 一般話只顯示在說話者頭上，不送世界／血盟頻道彈幕 */
  if(!u||!u.alive||u.isPlayer||u.human||!text||u.bubbleT>0)return false;
  u.bubble=text;u.bubbleT=4.2;u.bubbleKind="general";return true;
}
function aiGeneralChat(){
  if(!running||!units||!units.length)return;
  var focus=(joined&&player&&player.alive)?player:((typeof specTarget!=="undefined"&&specTarget&&specTarget.alive)?specTarget:null);
  var fx=focus?focus.x:camTarget3.x,fy=focus?focus.y:camTarget3.y;
  var near=[],bubbling=0;
  for(var i=0;i<units.length;i++){var o=units[i];
    if(o.bubbleT>0)bubbling++;
    if(!o.alive||o.isPlayer||o.human||o.bubbleT>0)continue;
    var dx=o.x-fx,dy=o.y-fy;
    if(dx*dx+dy*dy<950*950)near.push(o); /* 只挑畫面附近的電腦，一般話泡泡看得到才說 */
  }
  if(!near.length||bubbling>=4)return; /* 同屏泡泡上限，不擋畫面、不卡頓 */
  var pool=near;
  if(player&&joined&&fixed01()<.62){ /* 多半是自己血盟隊友在身邊說話，偶爾敵盟路過也會說 */
    var mates=near.filter(function(o){return o.faction===player.faction;});
    if(mates.length)pool=mates;
  }
  var u=pickLine(pool),line;
  if(u.hp<u.maxHp*.32&&!inSafe(u.x,u.y))line=pickLine(SHOUT_GENERAL_LOW);
  else if(inSafe(u.x,u.y))line=pickLine(SHOUT_GENERAL_VILLAGE);
  else if(crownHolder>=0&&u.faction===crownHolder&&phase===2)line=pickLine(SHOUT_GENERAL_DEFEND);
  else if(phase===2)line=pickLine(SHOUT_GENERAL_SIEGE);
  else line=pickLine(SHOUT_GENERAL_HUNT);
  if(!aiGeneralSay(u,line))return;
  if(fixed01()<.4){ /* 附近隊友接話，一來一往像真人在身邊聊天 */
    var mates2=near.filter(function(o){return o!==u&&o.faction===u.faction;});
    if(mates2.length){var m2=pickLine(mates2);
      setTimeout(function(){aiGeneralSay(m2,pickLine(SHOUT_GENERAL_REPLY));},1100+fixed01()*900);}
  }
}
function netBroadcastChat(msg,exceptPeer){ /* 公頻所有人都看得到：房主轉發給所有真人＋等待遞補的玩家，不分血盟、不分距離 */
  Object.keys(netPeers).forEach(function(pid){
    if(pid===exceptPeer)return;
    var rec=netPeers[pid];
    try{rec.conn.send(msg);}catch(e){}
  });
  if(typeof netWaitlist!=="undefined")netWaitlist.forEach(function(w){
    if(!w.conn||w.conn.peer===exceptPeer)return;
    try{w.conn.send(msg);}catch(e){}});
}
function sendChat(){
  var inp=$("chatInput");if(!inp)return false;
  var text=(inp.value||"").replace(/[\u0000-\u001f]/g,"").trim().slice(0,80);
  if(!text)return false;
  inp.value="";
  var myName=player?player.name:getPlayerName();
  var myFaction=player?player.faction:selectedFaction;
  chatChannel="world"; /* 彈幕是公頻 */
  chatLine("公頻","world",vipTag(player)+myName,FACTIONS[myFaction].color,text,"world",true); /* 真人公頻優先顯示，所有人都看得到 */
  if(player){player.bubble=text.length>20?text.slice(0,20)+"…":text;player.bubbleT=3.6;player.bubbleKind="world";} /* 自己頭上也顯示公頻喊話 */
  if(netRole==="client")netSend({t:"chat",text:text,ch:"world",vip:myVipLevel(),vvip:isVvip()?1:0}); /* 公頻經房主轉發所有人（含等待遞補），GM由主機回應 */
  else if(netRole==="host"){netBroadcastChat({t:"chat",name:myName,faction:myFaction,text:text,ch:"world",vip:myVipLevel(),vvip:isVvip()?1:0},null);gmOnChat(text,player);}
  else{gmOnChat(text,player); /* 單機：GM本人直接回應 */
  if(fixed01()<.45){ /* 單機時電腦隊友偶爾回話 */
    setTimeout(function(){
      if(!joined||!player)return;
      var mates=units.filter(function(o){return o.alive&&!o.isPlayer&&o.faction===player.faction;});
      if(mates.length)aiShout(pickLine(mates),pickLine(SHOUT_REPLY),"world");
    },1200+fixed01()*1400);
  }}
  if(document.body.classList.contains("touch"))inp.blur(); /* 手機送出後收鍵盤看戰鬥 */
  return true;
}
(function wireChat(){
  var form=$("chatBar"),inp=$("chatInput"),chanBtn=$("chatChan"),miniBtn=$("chatMini"),collapseBtn=$("chatCollapse");
  if(form)form.addEventListener("submit",function(e){e.preventDefault();if(sendChat())collapseChat();}); /* 送出後縮回最小化 */
  if(miniBtn)miniBtn.addEventListener("click",expandChat); /* 點半透明小按鈕放大展開 */
  if(collapseBtn)collapseBtn.addEventListener("click",collapseChat); /* 點收合縮回最小化 */
  if(inp)inp.addEventListener("keydown",function(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();collapseChat();}});
  if(inp)inp.addEventListener("focus",function(){keys={};joyVec={x:0,y:0};}); /* 打字時不誤觸移動 */
  if(chanBtn)chanBtn.addEventListener("click",function(){ /* 彈幕是公頻：固定公頻，不切換 */
    chatChannel="world";chanBtn.textContent="公頻";chanBtn.classList.remove("clan");
    if(inp){inp.placeholder="公頻彈幕：輸入後 Enter 送出，全員看得到";inp.focus();}
  });
  setTimeout(function(){
    chatLine("系統","sys",null,null,"歡迎來到攻城經典天堂（國際版） — 彈幕就是公頻：公告與公頻對話全在右下方飛、全員看得到；點右下方商店上方半透明「💬 公頻」小按鈕放大輸入送出即可與所有真人聊天，送出後自動縮回最小化。","sys");
  },900);
})();
function battleShout(){
  if(!running)return; /* 觀戰時電腦也喊話彈幕 */
  var cands=units.filter(function(o){return o.alive&&!o.isPlayer;});
  if(!cands.length)return;
  var low=cands.filter(function(o){return o.hp<o.maxHp*.32&&!inSafe(o.x,o.y);});
  var atGate=cands.filter(function(o){return dist(o,GATE)<230&&!inSafe(o.x,o.y);});
var atInner=cands.filter(function(o){return phase===2&&gateBroken&&dist(o,INNER_GATE)<260&&!inSafe(o.x,o.y);});
var atKing=cands.filter(function(o){return phase===2&&innerBroken&&KING.alive&&dist(o,KING)<320&&!inSafe(o.x,o.y);});
  var u,line;
  if(low.length&&fixed01()<.45){u=pickLine(low);line=pickLine(SHOUT_HELP);}
  else if(crownHolder>=0&&fixed01()<.5){
    var defs=cands.filter(function(o){return o.faction===crownHolder&&inCastle(o.x,o.y);});
    if(defs.length){u=pickLine(defs);line=pickLine(SHOUT_DEFEND);}
  }
  if(phase===1){u=pickLine(cands);line=pickLine(SHOUT_HUNT);}
else if(!u&&atKing.length){u=pickLine(atKing);line="反王肯恩就在王座下！集中火力打倒他，君主準備摸王冠！";}
else if(!u&&atInner.length){u=pickLine(atInner);line="外城門破了！拼命打內城門，衝進王座大廳！";}
else if(!u&&atGate.length){u=pickLine(atGate);line=pickLine(SHOUT_GATE);}
  if(!u){u=pickLine(cands);line=pickLine(SHOUT_GATE);}
  aiShout(u,line);
}

/* ================= 雲端區塊鏈：Base Sepolia 免費測試網公鏈 =================
   不用錢的公鏈：測試 ETH 由水龍頭免費領取、無價值；不連主網、不收費。
   錢包在瀏覽器本機自動產生（僅存記憶體），不要求私鑰／助記詞。
   奪冠與結算雜湊透過公開 RPC 寫上測試網；無測試幣或 RPC 失敗時排入佇列。 */
var CHAIN={name:"Base Sepolia 免費測試網",chainId:84532,
  rpc:"https://sepolia.base.org",explorer:"https://sepolia.basescan.org",
  faucet:"https://www.alchemy.com/faucets/base-sepolia",symbol:"測試 ETH"};
var blocks=[],chainPromise=Promise.resolve(),chainWallet=null,chainProvider=null;
/* 區塊鏈紀錄也和本機同步：最近 60 個區塊存本機、開啟自動讀回、多分頁以 hash 聯集合併（錢包私鑰不存本機） */
var CHAIN_LOCAL_KEY="lineage-siege-chain-v1",_chainLocalCore="";
function saveChainLocal(){
  try{var core=JSON.stringify(blocks.slice(-60).map(function(b){return[
      b.height,b.time instanceof Date?b.time.toISOString():b.time,b.type,b.content,
      b.prevHash,b.hash,b.onchain?1:0,b.txHash||"",b.txStatus||""];}) );
    if(core===_chainLocalCore)return;_chainLocalCore=core;
    localStorage.setItem(CHAIN_LOCAL_KEY,core);LOCAL_SYNC.chain=Date.now();
  }catch(e){}
}
function restoreChainLocal(mergeOnly){
  try{var raw=localStorage.getItem(CHAIN_LOCAL_KEY);if(!raw)return;
    var arr=JSON.parse(raw);if(!Array.isArray(arr))return;
    var seen={};blocks.forEach(function(b){seen[b.hash]=b;});
    arr.forEach(function(a){if(!Array.isArray(a)||!a[5])return;
      var ex=seen[a[5]];
      if(ex){if(a[7]&&!ex.txHash){ex.txHash=a[7];ex.txStatus=a[8]||ex.txStatus;}return;}
      var b={height:Math.max(0,Math.floor(Number(a[0])||0)),time:new Date(a[1]||Date.now()),
        type:String(a[2]||"紀錄").slice(0,24),content:String(a[3]||"").slice(0,300),
        prevHash:String(a[4]||""),hash:String(a[5]),onchain:!!a[6],
        txHash:a[7]||null,txStatus:String(a[8]||(a[6]?"待上鏈":"遊戲鏈區塊"))};
      blocks.push(b);seen[b.hash]=b;});
    blocks.sort(function(x,y){return x.height-y.height;});
    if(blocks.length>120)blocks=blocks.slice(-120);
    LOCAL_SYNC.chain=Date.now();
    if(typeof renderChain==="function"&&typeof pubBlockHeight!=="undefined")renderChain();
  }catch(e){}
}
restoreChainLocal(false);
window.addEventListener("pagehide",function(){try{saveChainLocal();}catch(e){}}); /* 離開時區塊紀錄立即存本機，不等空閒佇列 */
var pubBlockHeight=null,chainOnline=false,walletBalance=null,chainSending=false;
var chainOptIn=false,chainArmed=false; /* 修卡片：上鏈模組(ethers外部載入)不在開機載入搶網路/CPU；開上鏈視窗或進場流暢空閒時才啟用 */try{chainOptIn=localStorage.getItem("lineage-siege-chain-optin-v1")==="1";}catch(e){}
/* 上鏈預設關閉：未明確同意前紀錄只存本機，不連 RPC、不載入 ethers；同意後也只送匿名雜湊 */
function shortHash(h){return h?h.slice(0,10)+"…"+h.slice(-6):"—";}
function sha256Hex(str){
  if(window.crypto&&crypto.subtle&&window.TextEncoder){
    return crypto.subtle.digest("SHA-256",new TextEncoder().encode(str)).then(function(buf){
      return Array.prototype.map.call(new Uint8Array(buf),function(b){
        return ("0"+b.toString(16)).slice(-2);}).join("");
    }).catch(function(){return fallbackHash(str);});
  }
  return Promise.resolve(fallbackHash(str));
}
function fallbackHash(str){
  var out="";
  for(var k=0;k<8;k++){
    var h1=0xdeadbeef^k,h2=0x41c6ce57^k;
    for(var i=0;i<str.length;i++){var ch=str.charCodeAt(i);
      h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677);}
    h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
    h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
    out+=("0000000"+(h2>>>0).toString(16)).slice(-8);
  }
  return out.slice(0,64);
}
function addBlock(type,content,onchain){
  if(!joined&&netRole==="solo"&&type!=="創世區塊"&&type!=="遊戲速度")return chainPromise; /* 觀戰未加入不寫鏈，避免洗版；登入調速度自動上鏈例外 */
  chainPromise=chainPromise.then(function(){
    var prev=blocks.length?blocks[blocks.length-1].hash:"0".repeat(64);
    var height=blocks.length?blocks[blocks.length-1].height+1:0,time=new Date(); /* 本機還原後高度接續不倒退 */
    var payload=height+"|"+time.toISOString()+"|"+type+"|"+content+"|"+prev;
    return sha256Hex(payload).then(function(hash){
      var b={height:height,time:time,type:type,content:content,prevHash:prev,
        hash:hash,onchain:!!onchain,txHash:null,
        txStatus:onchain?"待上鏈":"遊戲鏈區塊"};
      blocks.push(b);
      renderChain();
      if(onchain){
        addChat("chain",-1,"區塊鏈","區塊 #"+height+"「"+type+"」雜湊 "+shortHash(hash)+(chainOptIn?(" 已排入 "+CHAIN.name+" 上鏈佇列（只送匿名雜湊）"):" 已存本機（上鏈未開啟，不送出）"));
        processChainQueue();
      }
      return b;
    });
  }).catch(function(){});
  return chainPromise;
}
function ensureWallet(){
  if(chainWallet)return chainWallet;
  if(!chainArmed)return null; /* 修卡片根因：renderChain每次都呼叫ensureWallet，未啟用上鏈就載入ethers外部模組搶網路/CPU；未啟用直接不載 */
  if(typeof ethers==="undefined"){lazyScript("https://cdnjs.cloudflare.com/ajax/libs/ethers/5.7.2/ethers.umd.min.js").then(function(){processChainQueue();}).catch(function(){});return null;}
  try{
    chainProvider=new ethers.providers.JsonRpcProvider(CHAIN.rpc,CHAIN.chainId);
    chainWallet=ethers.Wallet.createRandom().connect(chainProvider);
  }catch(e){chainWallet=null;}
  return chainWallet;
}
function rpcCall(method,params){
  var ctrl=window.AbortController?new AbortController():null;
  var timer=ctrl?setTimeout(function(){ctrl.abort();},7000):null;
  return fetch(CHAIN.rpc,{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({jsonrpc:"2.0",id:1,method:method,params:params||[]}),
    signal:ctrl?ctrl.signal:undefined})
    .then(function(r){if(timer)clearTimeout(timer);return r.json();})
    .then(function(j){if(j.error)throw new Error(j.error.message||"RPC error");return j.result;});
}
function syncChain(){
  if(!chainOptIn||!chainArmed){chainOnline=false;renderChain();return Promise.resolve();} /* 未啟用前不連RPC、不載ethers，開局不LAG */
  return Promise.all([rpcCall("eth_chainId"),rpcCall("eth_blockNumber")])
    .then(function(res){
      chainOnline=parseInt(res[0],16)===CHAIN.chainId;
      pubBlockHeight=parseInt(res[1],16);
      renderChain();
      var w=ensureWallet();
      if(w)return w.getBalance().then(function(bal){
        walletBalance=ethers.utils.formatEther(bal);renderChain();
      }).catch(function(){});
    })
    .catch(function(){chainOnline=false;renderChain();});
}
function processChainQueue(){
  if(!chainOptIn||!chainArmed){if(chainOptIn&&!chainArmed){renderChain();return;}blocks.forEach(function(b){if(b.onchain&&!b.txHash)b.txStatus="本機紀錄（未開啟上鏈）";});
    renderChain();return;}
  if(chainSending)return;
  var next=blocks.filter(function(b){return b.onchain&&!b.txHash;})[0];
  if(!next){renderChain();return;}
  var w=ensureWallet();
  if(!w){next.txStatus="待上鏈 · 錢包模組載入中";renderChain();return;}
  chainSending=true;
  next.txStatus="上鏈中…";renderChain();
  w.getBalance().then(function(bal){
    walletBalance=ethers.utils.formatEther(bal);
    if(bal.isZero()){
      next.txStatus="待上鏈 · 測試錢包無測試 ETH（免費水龍頭領取）";
      chainSending=false;renderChain();return;
    }
    var data=ethers.utils.hexlify(ethers.utils.toUtf8Bytes(
      "GONGCHENG-SIEGE|block#"+next.height+"|"+next.type+"|sha256:"+next.hash));
    return w.sendTransaction({to:w.address,value:0,data:data}).then(function(tx){
      next.txHash=tx.hash;next.txStatus="已送出 · 待公鏈確認";
      chainSending=false;renderChain();
      addChat("chain",-1,"區塊鏈","區塊 #"+next.height+" 已寫入 "+CHAIN.name+"，交易 "+shortHash(tx.hash));
      tx.wait(1).then(function(){
        next.txStatus="已確認上鏈 ✓";renderChain();syncChain();
      }).catch(function(){});
      processChainQueue();
    });
  }).catch(function(){
    next.txStatus="待上鏈 · RPC 暫時失敗，稍後自動重試";
    chainSending=false;renderChain();
  });
}
function txStatusClass(b){
  if(b.txHash)return "done";
  return b.onchain?"wait":"local";
}
function renderChain(){
  window.__idleRun(saveChainLocal,6000,0,"chain-save",true); /* 修進場卡住：區塊存本機合併排空閒佇列，不在戰鬥事件裡同步序列化+寫入 */
  var h=blocks.length?blocks[blocks.length-1].height:0;
  var queued=blocks.filter(function(b){return b.onchain&&!b.txHash;}).length;
  var last=blocks[blocks.length-1];
  var syncTxt=chainOnline?"● 已同步":chainArmed?"○ 同步中／離線排隊":"○ 本機紀錄（開上鏈視窗同步）";
  var _listSig=h+"|"+queued+"|"+(last?last.hash+last.txStatus:"")+"|"+chainOnline+"|"+pubBlockHeight;
  var _chainOpen=(typeof winOpen!=="undefined"&&winOpen==="winChain");
  if(!_chainOpen&&renderChain._sig===_listSig)return; /* 視窗沒開且紀錄沒變：完全不碰DOM */
  var ob=$("chainOptInBtn");if(ob)ob.textContent=chainOptIn?"上鏈：開（只送匿名雜湊）":"上鏈：關（只存本機）";
  ["chainSync","chainSync2"].forEach(function(id){var el=$(id);
    if(el){el.textContent=syncTxt;el.className=chainOnline?"ok":"bad";}});
  ["pubHeight","pubHeight2"].forEach(function(id){var el=$(id);
    if(el)el.textContent=pubBlockHeight===null?"—":pubBlockHeight.toLocaleString();});
  ["gameHeight","gameHeight2"].forEach(function(id){var el=$(id);
    if(el)el.textContent=h;});
  var latest=$("chainLatest");
  if(latest)latest.textContent=last?("最新 #"+last.height+" "+last.type+" · "+last.txStatus+"（點此查看）"):"尚無上鏈紀錄（點此查看）";
  var lobby=$("lobbyChainState");
  if(lobby)lobby.textContent="⛓ Base Sepolia 免費測試網 "+syncTxt+" · 公鏈高度 "+(pubBlockHeight===null?"—":pubBlockHeight.toLocaleString())+
    " · 遊戲區塊 #"+h+(queued?" · 待上鏈 "+queued+" 筆":"");
  if(!_chainOpen){renderChain._sig=_listSig;renderChain._dirty=true;return;} /* 修進場卡住：上鏈視窗沒開只更新摘要，不重建120筆區塊DOM/結算證明；打開視窗時再重建 */
  var w=ensureWallet();
  $("walletAddr").textContent=w?w.address:(chainArmed?"自動產生中…（模組載入後顯示）":"開啟上鏈視窗後產生");
  $("walletBal").textContent=walletBalance===null?"—":Number(walletBalance).toFixed(5);
  $("queueState").textContent="待上鏈佇列："+queued+" 筆"+(queued?"（領免費測試 ETH 後按「重新上鏈」）":"");
  var list=$("blockList");
  renderChain._sig=_listSig;renderChain._dirty=false;
  list.innerHTML="";
  blocks.slice().reverse().forEach(function(b){
    var d=document.createElement("div");d.className="blockItem";
    var head=document.createElement("div");head.className="bh";
    head.innerHTML='<span class="height">區塊 #'+b.height+'</span>'+
      '<span class="btype"></span><span class="btime">'+
      b.time.toLocaleString("zh-TW",{hour12:false})+'</span>'+
      '<span class="txst '+txStatusClass(b)+'">'+b.txStatus+'</span>';
    head.querySelector(".btype").textContent=b.type;
    var body=document.createElement("div");body.textContent=b.content;
    var hashes=document.createElement("div");hashes.className="hash";
    hashes.innerHTML="<b>前一區塊雜湊</b> "+b.prevHash+"<br><b>本區塊雜湊</b> "+b.hash;
    d.appendChild(head);d.appendChild(body);d.appendChild(hashes);
    if(b.txHash){
      var tx=document.createElement("div");tx.className="hash";
      var a=document.createElement("a");
      a.href=CHAIN.explorer+"/tx/"+b.txHash;a.target="_blank";a.rel="noopener";
      a.textContent="公鏈交易 "+b.txHash+" ↗（區塊瀏覽器查證）";
      tx.appendChild(a);d.appendChild(tx);
    }
    list.appendChild(d);
  });
  renderEndProof();
}
function renderEndProof(){
  var el=$("endProof");if(!el)return;
  if(matchState!=="settlement"&&!(typeof winOpen!=="undefined"&&winOpen==="winChain"))return; /* 修進場卡住：結算證明沒顯示時不重建DOM，結算/開視窗時再畫 */
  var settle=null;
  for(var i=blocks.length-1;i>=0;i--)if(blocks[i].type==="勝負結算"){settle=blocks[i];break;}
  if(!settle)return;
  var _proofSig=settle.hash+"|"+settle.txStatus+"|"+(settle.txHash||"");
  if(renderEndProof._sig===_proofSig)return;
  renderEndProof._sig=_proofSig;
  el.innerHTML="";
  var title=document.createElement("div");
  title.innerHTML="⛓ <b>本輪戰績上鏈證明</b> · "+CHAIN.name+"（免費測試網）";
  var body=document.createElement("div");body.textContent=settle.content;
  var hashes=document.createElement("div");hashes.className="hash";
  hashes.textContent="區塊 #"+settle.height+" · "+settle.time.toLocaleString("zh-TW",{hour12:false})+
    " · 前一雜湊 "+settle.prevHash+" · 本區塊雜湊 "+settle.hash;
  var st=document.createElement("div");
  st.innerHTML='狀態：<span class="txst '+txStatusClass(settle)+'">'+settle.txStatus+"</span> ";
  if(settle.txHash){
    var a=document.createElement("a");
    a.href=CHAIN.explorer+"/tx/"+settle.txHash;a.target="_blank";a.rel="noopener";
    a.textContent="在區塊瀏覽器查證 ↗";st.appendChild(a);
  }else{
    var btn=document.createElement("button");
    btn.type="button";btn.className="chainBtn";btn.textContent="查看／領測試幣上鏈";
    btn.addEventListener("click",openChain);st.appendChild(btn);
  }
  el.appendChild(title);el.appendChild(body);el.appendChild(hashes);el.appendChild(st);
}
function openChain(){chainArmed=true; /* 使用者主動開上鏈視窗才載入上鏈模組 */if(winOpen!=="winChain")winReturn=winOpen||(joined?"winMenu":"winWait");showWin("winChain");renderChain();syncChain();}
function closeChain(){showWin(winReturn||"winWait");if(winReturn==="winMenu")renderMenuStandings();}
$("closeChain").addEventListener("click",closeChain);
$("chainOptInBtn").addEventListener("click",function(){
  chainOptIn=!chainOptIn;
  try{localStorage.setItem("lineage-siege-chain-optin-v1",chainOptIn?"1":"0");}catch(e){}
  if(chainOptIn){chainArmed=true;blocks.forEach(function(b){if(b.onchain&&!b.txHash)b.txStatus="待上鏈";});
    renderChain();syncChain().then(function(){processChainQueue();});}
  else renderChain();
});
$("retryChain").addEventListener("click",function(){chainArmed=true;
  syncChain().then(function(){processChainQueue();});
  addChat("chain",-1,"區塊鏈","重新嘗試把待上鏈紀錄寫入 "+CHAIN.name+"…");
});
$("copyAddr").addEventListener("click",function(){
  var w=ensureWallet();if(!w)return;
  var done=function(){$("copyAddr").textContent="已複製 ✓";
    setTimeout(function(){$("copyAddr").textContent="複製地址";},1600);};
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(w.address).then(done).catch(function(){});
  else{
    var ta=document.createElement("textarea");ta.value=w.address;
    document.body.appendChild(ta);ta.select();
    try{document.execCommand("copy");done();}catch(e){}
    ta.remove();
  }
});
addBlock("創世區塊","攻城經典天堂（國際版）（非官方同人作品）雲端區塊鏈啟動 · "+CHAIN.name+"（Chain ID "+CHAIN.chainId+"，免費測試網，測試幣無價值）",false);
/* 修卡片：開機不跑上鏈網路；進場後流暢且非慢網路才在空閒時自動啟用上鏈紀錄，之後每30秒檢查 */
setInterval(function(){if(document.hidden)return;if(typeof LAGGOV!=="undefined"&&LAGGOV.level>=1)return;
  if(!chainArmed){if(chainOptIn&&typeof joined!=="undefined"&&joined&&!(typeof slowNet==="function"&&slowNet())){chainArmed=true;syncChain();processChainQueue();}return;}
  syncChain();processChainQueue();},30000); /* 🚦防LAG：暫停上鏈檢查網路 */ /* 切背景不跑上鏈檢查，省電不卡頓 */


/* ================= 多人連線規則：電腦24H自動循環、玩家隨時中途加入、每輪隨機地圖 =================
   - 多人連線：真人玩家自動連線同一局（下方 PeerJS 房主制）。
   - 沒人補電腦：空位由電腦補滿 30 人。
   - 玩家補電腦位：真人加入時換掉一個電腦位置（joinGame / netAssignSlot）。
   - 有玩家加入就從打怪時間開始：任何階段（打怪／攻城／結算）有新玩家加入，整輪重開回打怪3分鐘
     （全員回村Lv.1、只留金幣與永久神武）；一般攻城（3分鐘兩台車）、有三名玩家變大攻城（5分鐘四台車）。
     斷線重連／主機接管重連不算新加入、不重開，接續目前階段。
   - 🤖 電腦24H自動循環：完全沒真人也由六組共 30 名電腦打完整輪（計時/打怪/攻城/結算照常），
     結算完自動開下一輪；🎲 每輪隨機經典地圖（種子=循環序號，同場所有人同一張圖）。
   - 離開也可接續世界：對局快照（循環序號、階段、剩餘時間、王冠、城門、反王肯恩、三十人狀態、怪物）
     定期存入本機並上傳免費雲端中繼（與進度同步同一批 Nostr relays，公開對局資料不加密）；
     關頁面/切背景回來依真實時間追趕世界進度（catchUpWorld）；重新選職業加入算新玩家加入，從打怪時間重新開始。
     雲端快照只有已加入的房主（或配對失敗的單機真人）才上傳，觀戰頁面只存本機，不會蓋掉進行中的對局。 */
var MATCH_SAVE_KEY="lineage-siege-match-v8",MATCH_DTAG="lineage-classic-siege-match-v8"; /* 六組共30人版對局（舊三人版不混場）：所有連線（卡片/網頁/itch.io）都跟卡片遊戲同一份對局記錄同步，舊計時版不混場 */ /*  */
var matchSnapAt=0,matchJoinedAt=0,matchCloudBusy=false,matchLastCloudEventAt=0,matchKeys=null;
var matchCloudChecked=false,matchCloudMatchNo=0; /* 雲端循環序號檢查狀態：檢查前不覆寫雲端、循環序號不倒退 */
function matchHumanCount(){var n=0;for(var i=0;i<units.length;i++)if(units[i].isPlayer||units[i].human)n++;return n;}
function matchHasHuman(){return matchHumanCount()>0;}
function matchSnapshot(){
  return{v:1,savedAt:Date.now(),match:matchNo,state:matchState,settle:Math.round(settleLeft*10)/10,
    winner:lastWinner,phase:phase,big:bigSiegeTriggered?1:0,sc:SIEGE_CARS.map(function(c){return[Math.round(c.x),Math.round(c.y),Math.round(c.hp),c.alive?1:0];}),timeLeft:Math.round(timeLeft*10)/10,elapsed:Math.round(elapsed*10)/10,
    holder:crownHolder,hold:holdTime.slice(),kills:kills.slice(),cap:captures.slice(),mob:mobKills.slice(),dual:dualPayload(),
    gate:[Math.round(gateHp),gateBroken?1:0],inner:[Math.round(innerHp),innerBroken?1:0],gates:gatesPayload(),
    tower:[Math.round(towerHp),crownDropped?1:0,Math.round(southTowerHp),southCrownDropped?1:0],
    king:[Math.round(KING.x),Math.round(KING.y),Math.round(KING.hp),KING.alive?1:0,KING.deadThisMatch?1:0],
    witch:[Math.round(WITCH.x),Math.round(WITCH.y),Math.round(WITCH.hp),WITCH.alive?1:0,WITCH.deadThisMatch?1:0],
    guards:WALL_GUARDS.map(function(g){return[Math.round(g.hp),g.alive?1:0,Math.round(g.x),Math.round(g.y)];}),
    boss:[bossIdx,Math.round(bossTimer),bossSpawnCount],wp:WORLD_POWER,potions:potions,
    houses:clanHouses.map(function(h){return[h.village?1:0,h.main?1:0];}),career:career,
    u:units.map(function(u){return[u.cls,isHumanUnit(u)?null:u.name,Math.round(u.x),Math.round(u.y),
      Math.round(u.hp),Math.round(u.mp),u.alive?1:0,Math.round((u.respawn||0)*10)/10,
      u.level,Math.round(u.xp),u.rebirth||0,u.loop||0,u.gold||0,(u.skills||[]).join(","),
      encodeEquip(u),u.kills||0,u.mobKills||0,u.sharedXpTotal||0,u.dir<0?-1:1];}),
    m:isHuntPhase()?monsters.map(function(m){return[Math.round(m.x),Math.round(m.y),Math.round(m.hp),
      m.alive?1:0,Math.round((m.respawnT||0)*10)/10];}):[],
    d:drops.map(function(d){return[Math.round(d.x),Math.round(d.y),d.ownerFaction,encodeItem(d.item)];})};
}
function applyMatchSnapshot(snap){ /* 還原保留的對局：全員先是電腦待命，加入的真人再換掉一個電腦位接續 */
  if(!snap||!Array.isArray(snap.u)||snap.u.length!==TOTAL_UNITS)return false;
  /* 進度不要一直回溯：舊循環序號、或同局較早時間點的快照一律不套用（別的副本/分頁存得晚不代表進度新）；
     正在打的對局更不被快照重置。 */
  var snapMatch=Math.max(1,Math.floor(Number(snap.match)||1));
  if(typeof joined!=="undefined"&&joined)return false;
  if(snapMatch<matchNo)return false;
  if(snapMatch===matchNo&&typeof elapsed!=="undefined"&&elapsed>3&&
     (Number(snap.elapsed)||0)<elapsed-3&&
     !(snap.state==="settlement"&&matchState!=="settlement"))return false;
  var sameMatchFacilities=(Math.floor(Number(snap.match)||0)===matchNo)?
    {player:playerSave,houses:clanHouses}:null; /* 同場重整/接續不誤刪當場設施；換到下一輪才歸0 */
  matchNo=Math.max(1,Math.floor(Number(snap.match)||1));
  var camX=cam.x,camY=cam.y;
  setupGame(); /* 先建好三十人與戰場，再逐項覆寫成保留的進度 */
  if(sameMatchFacilities){playerSave=sameMatchFacilities.player;clanHouses=sameMatchFacilities.houses;}
  cam.x=camX;cam.y=camY; /* 接續循環序號不跳鏡頭 */
  matchState=snap.state==="settlement"?"settlement":"playing";
  settleLeft=clamp(Number(snap.settle)||0,0,SETTLE_TIME);
  lastWinner=(snap.winner>=0&&snap.winner<FACTIONS.length)?Math.floor(snap.winner):-1;
  phase=snap.phase===2?2:1;
  timeLeft=clamp(Number(snap.timeLeft)||0,0,MAX_GAME_TIME);
  elapsed=clamp(Number(snap.elapsed)||0,0,MAX_GAME_TIME);
  crownHolder=(snap.holder>=0&&snap.holder<FACTIONS.length)?Math.floor(snap.holder):-1;
  bigSiegeTriggered=!!snap.big; /* 還原本輪攻城規模：一般攻城3分鐘兩台車、大攻城5分鐘四台車 */
  postSiege=(phase===2&&timeLeft<=POST_TIME);if(phase===2&&!postSiege&&timeLeft>POST_TIME+siegeDuration())timeLeft=POST_TIME+siegeDuration(); /* 攻城剩餘不超過本輪攻城總時間 */ if(crownHolder>=0&&!postSiege)ensureMercenaries(crownHolder,false);else clearMercenaries(); /* 奪冠警衛跟隨玩家（雙城上箭塔） */
  if(phase===2&&!postSiege){spawnSiegeCars(Array.isArray(snap.sc)&&snap.sc.length?snap.sc.length:siegeCarTotal());bigSiegePendingAnnounced=true;bigSiegePendingBig=bigSiegeTriggered; /* 還原攻城車台數（一般兩台、大攻城四台） */
    if(Array.isArray(snap.sc))snap.sc.forEach(function(a,i){var c=SIEGE_CARS[i];if(c&&Array.isArray(a)){c.x=Number(a[0])||c.x;c.y=Number(a[1])||c.y;c.hp=Math.max(0,Number(a[2])||0);c.alive=!!a[3]&&c.hp>0;}});}
  holdTime=FACTIONS.map(function(_,i){return Math.max(0,Number(snap.hold&&snap.hold[i])||0);});
  kills=numArr(snap.kills,FACTIONS.length);captures=numArr(snap.cap,FACTIONS.length);
  mobKills=numArr(snap.mob,FACTIONS.length);
  potions=clamp(Math.floor(Number(snap.potions)||POTION_START),0,999);
  if(Array.isArray(snap.houses))for(var hi=0;hi<FACTIONS.length;hi++){var ha=snap.houses[hi]||[];
    clanHouses[hi]={village:false,main:clanHouses[hi].main||clanHouses[hi].village||!!ha[0]||!!ha[1]};}
  if(snap.career&&Math.floor(Number(snap.career.matches)||0)>career.matches)career=sanitizeCareer(snap.career);
  snap.u.forEach(function(a,i){
    var u=units[i];if(!u||!Array.isArray(a))return;
    if(CLASSES[a[0]])u.cls=a[0];
    u.isPlayer=false;u.human=false;u.netId=null; /* 等待狀態：三十人全是電腦補位 */
    u.name=a[1]?String(a[1]).replace(/[<>&"'`]/g,"").slice(0,8):freshBotName(u);
    u.x=clamp(Number(a[2])||u.x,26,WORLD.w-26);u.y=clamp(Number(a[3])||u.y,26,WORLD.h-26);
    u.tx=u.x;u.ty=u.y;u.alive=!!a[6];u.respawn=clamp(Number(a[7])||0,0,60);
    u.level=clamp(Math.floor(Number(a[8])||1),1,BOT_MAX_LEVEL);
    u.xp=Math.max(0,Number(a[9])||0);
    u.rebirth=clamp(Math.floor(Number(a[10])||0),0,MAX_REBIRTH);
    u.loop=clamp(Math.floor(Number(a[11])||0),0,999999);
    u.gold=Math.max(0,Math.floor(Number(a[12])||0));
    u.skills=typeof a[13]==="string"&&a[13]?a[13].split(",").filter(function(id){return skillById(id);}):[];
    if(Array.isArray(a[14]))u.equip=decodeEquip(a[14]);
    u.kills=Math.max(0,Math.floor(Number(a[15])||0));
    u.mobKills=Math.max(0,Math.floor(Number(a[16])||0));
    u.sharedXpTotal=Math.max(0,Math.floor(Number(a[17])||0));
    u.dir=a[18]<0?-1:1;u.moving=false;u.target=null;u.guardTarget=null;u.objTarget=null;u.lootTarget=null;
    recalcStats(u);
    u.hp=u.alive?clamp(Math.round(Number(a[4])||u.maxHp),1,u.maxHp):0;
    u.mp=clamp(Math.round(Number(a[5])||0),0,u.maxMp);
  });
  if(phase===2&&!postSiege){monsters=[];bossRef=null;}
  else if(Array.isArray(snap.m)&&snap.m.length===monsters.length){
    snap.m.forEach(function(a,i){var m=monsters[i];if(!m||!Array.isArray(a))return;
      m.x=clamp(Number(a[0])||m.x,0,WORLD.w);m.y=clamp(Number(a[1])||m.y,0,WORLD.h);
      m.homeX=m.x;m.homeY=m.y;m.patrolX=m.x;m.patrolY=m.y;
      m.alive=!!a[3];m.respawnT=clamp(Number(a[4])||0,0,300);m.aggro=null;m.moving=false;});
    if(Array.isArray(snap.boss)&&bossRef){ /* 世界王種類與倒數接續 */
      bossIdx=clamp(Math.floor(Number(snap.boss[0])||0),0,BOSS_TYPES.length-1);
      bossTimer=Math.max(0,Number(snap.boss[1])||0);
      bossSpawnCount=Math.max(0,Math.floor(Number(snap.boss[2])||0));
      var bt=BOSS_TYPES[bossIdx];
      bossRef.type=bt.type;bossRef.name=bt.name;bossRef.lv=bt.lv;
      bossRef.baseHp=bt.hp;bossRef.baseDmg=bt.dmg;bossRef.baseXp=bt.xp;
      bossRef.speed=bt.speed;bossRef.range=bt.range;bossRef.cd=bt.cd;bossRef.scale=bt.scale;
    }
  }
  if(postSiege){ /* 雙城對戰接續：套用陣營歸屬/比分/守護塔血量，清野怪與傭兵，不重複集結傳送 */
    if(!applyDualPayload(snap.dual))DUAL=computeDualSides(); /* 舊快照無 dual：依當下持冠/戰績固定推導 */
    monsters.length=0;bossRef=null;clearMercenaries();
  }
  FIELD_T=computeFieldT();
  WORLD_POWER=1; /* 固定強度不變 */
  applyFieldScale(); /* 依接續的平均等級重算怪物/城防上限，之後再套絕對血量 */
  if(isHuntPhase()&&Array.isArray(snap.m))snap.m.forEach(function(a,i){var m=monsters[i];
    if(m&&Array.isArray(a))m.hp=m.alive?clamp(Math.round(Number(a[2])||m.maxHp),1,m.maxHp):0;});
  applyGateState(snap.gates,snap.gate,snap.inner);
  if(Array.isArray(snap.king)){
    KING.x=clamp(Number(snap.king[0])||KING_HOME.x,0,WORLD.w);
    KING.y=clamp(Number(snap.king[1])||KING_HOME.y,0,WORLD.h);
    KING.alive=!!snap.king[3];KING.deadThisMatch=!!snap.king[4]||!KING.alive;
    KING.hp=KING.alive?clamp(Math.round(Number(snap.king[2])||KING_MAX),1,KING_MAX):0;
    KING.moving=false;KING.target=null;
  }
  if(Array.isArray(snap.witch)){
    WITCH.x=clamp(Number(snap.witch[0])||WITCH_HOME.x,0,WORLD.w);
    WITCH.y=clamp(Number(snap.witch[1])||WITCH_HOME.y,0,WORLD.h);
    WITCH.alive=!!snap.witch[3]&&KING.alive;WITCH.deadThisMatch=!!snap.witch[4]||!WITCH.alive;
    WITCH.hp=WITCH.alive?clamp(Math.round(Number(snap.witch[2])||WITCH_MAX),1,WITCH_MAX):0;
    WITCH.moving=false;WITCH.target=null;
  }else if(!KING.alive){WITCH.alive=false;WITCH.hp=0;}
  if(Array.isArray(snap.tower)){ /* 兩城守護塔接續（舊快照無南城塔欄位視為滿血） */
    crownDropped=!!snap.tower[1]&&(postSiege||crownHolder<0);
    towerHp=crownDropped?0:(Number(snap.tower[0])>0?clamp(Math.round(Number(snap.tower[0])),1,TOWER_MAX):TOWER_MAX);
    TOWER_OBJ.alive=!crownDropped;towerWarn={};
    southCrownDropped=!!snap.tower[3];
    southTowerHp=southCrownDropped?0:(Number(snap.tower[2])>0?clamp(Math.round(Number(snap.tower[2])),1,SOUTH_TOWER_MAX):SOUTH_TOWER_MAX);
    SOUTH_TOWER_OBJ.alive=!southCrownDropped;southTowerWarn={};
  }else{ crownDropped=false;towerHp=TOWER_MAX;TOWER_OBJ.alive=true;
    southCrownDropped=false;southTowerHp=SOUTH_TOWER_MAX;SOUTH_TOWER_OBJ.alive=true; }
  if(Array.isArray(snap.guards))snap.guards.forEach(function(a,i){var g=WALL_GUARDS[i];
    if(g&&Array.isArray(a)){g.alive=!!a[1];g.hp=g.alive?clamp(Math.round(Number(a[0])||g.maxHp),1,g.maxHp):0;
      if(a[2]!=null){g.x=clamp(Number(a[2])||g.x,0,WORLD.w);g.y=clamp(Number(a[3])||g.y,0,WORLD.h);}}});
  drops=Array.isArray(snap.d)?snap.d.map(function(a){
    var it=decodeItem(a&&a[3]);if(!it)return null;
    var dx=clamp(Number(a[0])||0,0,WORLD.w),dy=clamp(Number(a[1])||0,0,WORLD.h);
    return{id:Math.round(dx)*3+Math.round(dy),x:dx,y:dy,item:it,
      ownerFaction:clamp(Math.floor(Number(a[2])||0),0,FACTIONS.length-1),
      t:0,life:45,claimedBy:null,claimT:0};
  }).filter(Boolean):[];
  player=units.filter(function(u){return u.faction===selectedFaction&&u.cls===selectedClass;})[0]||units.filter(function(u){return u.cls===selectedClass;})[0]||units[teamOffset(selectedFaction)]||units[0];
  matchSnapAt=Math.max(0,Number(snap.savedAt)||0);
  refreshPlayerUI();updateLiveStatus();updateHUD(true);
  var awaySec=(Date.now()-(Number(snap.savedAt)||Date.now()))/1000;
  if(awaySec>20&&typeof catchUpWorld==="function")catchUpWorld(awaySec); /* 🤖 離開期間電腦照常循環開始：回來依真實時間追趕循環序號/階段/隨機地圖 */
  return true;
}
function saveMatchLocal(snap){
  try{localStorage.setItem(MATCH_SAVE_KEY,JSON.stringify(snap));}catch(e){}
  matchSnapAt=snap.savedAt;LOCAL_SYNC.match=snap.savedAt;
}
function restoreMatchLocal(){
  try{var raw=localStorage.getItem(MATCH_SAVE_KEY); /* 六組30人版對局記錄（舊50人版快照不混場、直接開新局） */
    if(!raw)return false;
    return applyMatchSnapshot(JSON.parse(raw));}catch(e){return false;}
}
function matchDeriveKeys(){
  if(matchKeys)return Promise.resolve(matchKeys);
  if(!window.NostrTools)return Promise.reject(new Error("nostr-tools not loaded"));
  return syncSha256("lineage-classic-siege-match-public-v1").then(function(key){
    var counter=0;
    function tryKey(k){
      try{matchKeys={sk:k,pk:NostrTools.getPublicKey(k)};return matchKeys;}
      catch(e){counter++;return syncSha256("lineage-classic-siege-match-public-v1:"+counter).then(tryKey);}
    }
    return tryKey(key);
  });
}
function publishMatchCloud(snap){
  if(!window.NostrTools||matchCloudBusy||relayOffline())return;
  matchCloudBusy=true;
  matchDeriveKeys().then(function(keys){
    var nowSec=Math.floor(Date.now()/1000);
    var created=Math.max(nowSec,matchLastCloudEventAt+1);
    if(created>nowSec+120)created=nowSec;
    var ev=NostrTools.finalizeEvent({kind:30078,created_at:created,
      tags:[["d",MATCH_DTAG]],content:JSON.stringify(snap)},keys.sk);
    matchLastCloudEventAt=Math.max(matchLastCloudEventAt,created);
    return relayRun(function(url,ctl){return syncRelayPublish(url,ev,ctl);},
      function(r){return !!r;},
      function(rs){return rs.filter(Boolean).length>=3;},false); /* 3條確認即完成，其餘背景送完 */
  }).catch(function(){}).then(function(){matchCloudBusy=false;});
}
function matchRelayFetch(url,pk,ctl){return new Promise(function(resolve){
  var done=false,ws=null,best=null,sub="match"+Math.random().toString(36).slice(2,9);
  function fin(ok){if(done)return;done=true;try{if(ws)ws.close();}catch(e){}resolve({ok:ok,event:best});}
  if(ctl)ctl.cancel=function(){clearTimeout(to);fin(!!best);};
  try{ws=new WebSocket(url);}catch(e){resolve({ok:false,event:null});return;}
  var to=setTimeout(function(){fin(!!best);},relayTimeoutMs());
  ws.onopen=function(){try{ws.send(JSON.stringify(["REQ",sub,
    {kinds:[30078],authors:[pk],"#d":[MATCH_DTAG],limit:5}]));}catch(e){clearTimeout(to);fin(false);}};
  ws.onmessage=function(m){try{var d=JSON.parse(m.data);
    if(d[0]==="EVENT"&&d[1]===sub&&d[2]&&d[2].pubkey===pk&&d[2].kind===30078){
      var ev=d[2],hasTag=(ev.tags||[]).some(function(t){return t[0]==="d"&&t[1]===MATCH_DTAG;});
      var sigOk=true;try{sigOk=!NostrTools.verifyEvent||NostrTools.verifyEvent(ev);}catch(e){sigOk=false;}
      if(hasTag&&sigOk&&(!best||ev.created_at>best.created_at))best=ev;
    }
    if(d[0]==="EOSE"&&d[1]===sub){clearTimeout(to);fin(true);}
  }catch(e){}};
  ws.onerror=function(){clearTimeout(to);fin(!!best);};
  ws.onclose=function(){clearTimeout(to);fin(!!best);};
});}
function fetchMatchCloud(){ /* 等待中讀雲端循環序號：比本機新就接續本局（進行中不打擾）；程式庫未載入先載入再抓，開頁即對齊循環序號 */
  if(joined||relayOffline())return;
  if(matchCloudChecked&&Date.now()-(fetchMatchCloud._at||0)<((typeof slowNet==="function"&&slowNet())?120000:60000))return; /* 開視窗/切前景不重複連中繼；慢網路更降頻 */
  fetchMatchCloud._at=Date.now();
  if(!window.NostrTools){
    if(fetchMatchCloud._loading)return;fetchMatchCloud._loading=true;
    lazyScript("assets/nostr.bundle.js").then(function(){fetchMatchCloud._loading=false;fetchMatchCloud();})
      .catch(function(){fetchMatchCloud._loading=false;matchCloudChecked=true;});
    return;
  }
  matchDeriveKeys().then(function(keys){
    return relayRun(function(url,ctl){return matchRelayFetch(url,keys.pk,ctl);},
      function(r){return !!(r&&r.ok);},relayFetchQuorum,true);
  }).then(function(results){
    matchCloudChecked=true; /* 已確認雲端循環序號，之後才可上傳（不覆寫更新的局） */
    var events=[];
    results.forEach(function(r){if(r.event)events.push(r.event);});
    events.sort(function(a,b){return b.created_at-a.created_at;});
    for(var i=0;i<events.length;i++){
      try{
        var snap=JSON.parse(events[i].content);
        matchLastCloudEventAt=Math.max(matchLastCloudEventAt,events[i].created_at);
        if(snap&&Array.isArray(snap.u)&&snap.u.length===TOTAL_UNITS){
          matchCloudMatchNo=Math.max(matchCloudMatchNo,Math.floor(Number(snap.match)||0));
          if(!joined&&(Number(snap.savedAt)||0)>matchSnapAt+2000){
            if(applyMatchSnapshot(snap)){saveMatchLocal(snap);renderLobby();}
          }
          return;
        }
      }catch(e){}
    }
  }).catch(function(){matchCloudChecked=true;});
}
function saveMatchSnapshotNow(forceCloud){ /* 電腦24H世界隨時保存本機（關頁面回來依真實時間追趕）；雲端只由已加入的房主/單機真人上傳，不互相覆寫 */
  if(!units.length)return;
  if(Date.now()-(saveMatchSnapshotNow._localAt||0)<2500&&!document.hidden)return; /* 連點不重做30人+怪物快照，點按不卡 */
  saveMatchSnapshotNow._localAt=Date.now();
  var snap=matchSnapshot();
  saveMatchLocal(snap);
  var mayPublish=joined&&(netRole==="host"||(netRole==="solo"&&Date.now()-matchJoinedAt>20000))
    &&(matchCloudChecked||Date.now()-matchJoinedAt>25000)&&matchNo>=matchCloudMatchNo; /* 本局循環同步不倒退：未確認雲端或循環序號較舊不上傳覆寫 */
  if(mayPublish&&((forceCloud&&document.hidden)||Date.now()-(saveMatchSnapshotNow._cloudAt||0)>=((typeof slowNet==="function"&&slowNet())?60000:30000))){ /* 對局雲端同步30秒一次（舊15秒×6條連線太密）；慢網路60秒，不跟戰鬥/音樂搶頻寬；離開時照常立刻上傳 */
    saveMatchSnapshotNow._cloudAt=Date.now();
    publishMatchCloud(snap);
  }
}
setInterval(function(){
  if(document.hidden)return;
  if((typeof LAGGOV!=="undefined"&&LAGGOV.level>=2)||(typeof window.__bgBusy==="function"&&window.__bgBusy()))return; /* 修進場卡住：正卡暫停快照序列化＋localStorage同步寫入，流暢後自動恢復、離開時照常存 */
  saveMatchSnapshotNow(false); /* 電腦24H世界每 6 秒存本機、已加入約 15 秒上傳雲端循環序號（本機不卡頓） */
  if(!joined&&Date.now()-matchSnapAt>=45000&&Date.now()-(fetchMatchCloud._at||0)>=30000)fetchMatchCloud(); /* 本機世界久未保存才看雲端有沒有更新的循環序號可接續 */
  if(typeof winOpen!=="undefined"&&winOpen==="winSync"&&typeof renderSyncUI==="function")renderSyncUI(); /* 同步總覽即時更新 */
},6000);
window.addEventListener("beforeunload",function(){saveMatchSnapshotNow(true);});
document.addEventListener("visibilitychange",function(){if(document.hidden)saveMatchSnapshotNow(true);else if(!joined)fetchMatchCloud();}); /* 切回遊戲自動對齊雲端循環序號 */

/* ================= 真人連線唯一伺服器（亞丁一線・權威主機・自動接管，人多再加） =================
   只有一個伺服器（亞丁一線沿用原房間，人多再加開），大廳即時探測戰況；
   不用創房間、不用房間代碼、不用註冊/密碼：第一位進場的真人自動成為該線
   權威伺服器主機（PeerJS WebRTC 信令＋STUN/TURN 穿透），後續真人自動連入同一局，
   每位真人取代一個電腦位置、總人數維持 40（六組、每組5人）；主機離線/切背景凍結時，依加入順序
   由下一位真人自動接管主機、其他人自動重連回原位置；真人離線電腦自動補回；
   連線失敗或沒人時照常單機由電腦補滿，不卡住遊戲。 */
var NET_SERVERS=[ /* 網頁版伺服器只有一個：亞丁一線（所有真人進同一局）；人多滿員排隊時再加開新線 */
  {id:"aden1",name:"亞丁一線（唯一伺服器）",hostId:"ataiko-lineage-classic-siege-host-v8"}];
var netServerIdx=0; /* 只有一個伺服器，不選線 */
var netSessionId="";
try{netSessionId=String(localStorage.getItem("lineageW_session_v1")||"");}catch(e){}
function netNewSessionId(){
  var id=(Date.now().toString(36)+Math.random().toString(36).slice(2,14)+Math.random().toString(36).slice(2,10))
    .replace(/[^a-z0-9]/g,"").slice(0,28);
  try{localStorage.setItem("lineageW_session_v1",id);}catch(e){}
  return id;}
if(!/^[a-z0-9]{8,32}$/.test(netSessionId))netSessionId=netNewSessionId();
function netPubId(sid){ /* 公開代號：由秘密 session 單向雜湊，名單廣播只帶這個，別人無法冒充重連 */
  var h1=0x811c9dc5,h2=0x01000193,str=String(sid||"");
  for(var i=0;i<str.length;i++){var c=str.charCodeAt(i);
    h1=Math.imul(h1^c,0x01000193)>>>0;h2=Math.imul(h2+c,0x85ebca6b)>>>0;}
  return ("0000000"+h1.toString(16)).slice(-8)+("0000000"+h2.toString(16)).slice(-8);}
var netRole="solo"; /* solo=單機/配對中 host=伺服器主機 client=已連線伺服器 */
var netText="單機 · 電腦補滿 30 人";
var netPeer=null,netConn=null,netPeers={},netSlot=-1,netMatchId=0,netHumans=1,netTries=0,netJustJoined=false;
var netPing=0,netJitter=0,netStateJitter=0,netLastStateArrive=0,netWelcomeAt=0,netWaitlist=[],netWaiting=false,lobbyInfoText="",netLastStateAt=0,netSeq=0,netLastSeq=-1; /* 連線品質：ping/抖動量測、自適應同步、滿員等待遞補 */
var netRoster=[],netJoinSeq=0,netMySeq=-1,netMigrating=false,netMigrateRank=0,netMigrateAt=0,netTeleportGrace=0;
var netFrozenSig="",netFrozenSince=0,netProbing=false;
var netSigRetryAt=0,netSigBackoff=4000,netLastAttemptAt=0; /* 信令斷線退避重連：不一直重連塞爆免費信令、看起來像一直斷線 */
function netSigReconnect(){ /* 信令斷了不影響已連上的對局資料通道，慢慢恢復即可 */
  if(!netPeer||netPeer.destroyed||!netPeer.disconnected)return;
  var now=Date.now();if(now<netSigRetryAt)return;
  netSigRetryAt=now+netSigBackoff;netSigBackoff=Math.min(30000,netSigBackoff*1.8);
  try{netPeer.reconnect();}catch(e){}}
function gmSaveSlot(){try{if(netSlot>=0)localStorage.setItem("lineageW_slot_v1",JSON.stringify({s:netServerIdx,slot:netSlot,at:Date.now()}));}catch(e){}} /* 記住原位置：重整頁面/斷線重連優先回原位 */
function gmClearSlot(){try{localStorage.removeItem("lineageW_slot_v1");}catch(e){}}
try{var _gmSlot=JSON.parse(localStorage.getItem("lineageW_slot_v1")||"null");
  if(_gmSlot&&_gmSlot.s===netServerIdx&&_gmSlot.slot>=0&&_gmSlot.slot<TOTAL_UNITS&&Date.now()-(_gmSlot.at||0)<7200000)netSlot=_gmSlot.slot;}catch(e){} /* 2小時內同線重進，hello帶原位置 */
var netServerInfo=NET_SERVERS.map(function(){return{state:"checking",humans:0,match:0,phase:1,holder:-1,hostName:"",at:0};}); /* 進大廳自動探測唯一伺服器 */
function netServer(){return NET_SERVERS[netServerIdx]||NET_SERVERS[0];}
function netHostId(){return netServer().hostId;}
function netServerName(){return (typeof NET_SERVERS!=="undefined"&&NET_SERVERS&&NET_SERVERS[netServerIdx])?NET_SERVERS[netServerIdx].name:"亞丁一線";}
function netPeerOpts(){return{debug:0,config:{iceServers:[
  {urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"},
  {urls:"stun:stun2.l.google.com:19302"},{urls:"stun:stun.cloudflare.com:3478"},
  {urls:"stun:global.stun.twilio.com:3478"},
  {urls:"turn:0.peerjs.com:3478",username:"peerjs",credential:"peerjsp"}],
  iceCandidatePoolSize:4}};} /* 多組 STUN＋TURN 穿透＋候選預取：手機網路/嚴格 NAT 連得上又連得快 */
function netWatchIce(conn){ /* ICE 暫時斷開先 restartIce 修復路徑，避免假斷線/接管 */
  try{
    var pc=conn&&conn.peerConnection;if(!pc||pc._gmIceWatch)return;pc._gmIceWatch=1;
    var lastTry=0;
    function tryRestart(){
      var now=Date.now();if(now-lastTry<5000)return;lastTry=now;
      try{if(pc.restartIce)pc.restartIce();}catch(e){}
    }
    pc.addEventListener("iceconnectionstatechange",function(){
      if(pc.iceConnectionState==="disconnected")setTimeout(function(){
        if(pc.iceConnectionState==="disconnected"||pc.iceConnectionState==="failed")tryRestart();
      },2500);
      else if(pc.iceConnectionState==="failed")tryRestart();
    });
    pc.addEventListener("connectionstatechange",function(){
      if(pc.connectionState==="failed")tryRestart();
    });
  }catch(e){}
}
function netLoadPeer(){ /* PeerJS 本地載入優先，CDN 備援：連線程式庫不被外部 CDN 掛掉拖垮 */
  if(typeof Peer!=="undefined")return Promise.resolve(true);
  return lazyScript("assets/peerjs.min.js")
    .catch(function(){return lazyScript("https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js");})
    .catch(function(){return lazyScript("https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js");});}
function netHello(){return{t:"hello",v:4,sid:netSessionId,server:netServer().id,match:matchNo,rejoin:netMigrating?1:0, /* 主機接管重連=1：不算新加入、不從打怪重開；新玩家加入=0：房主重開回打怪時間 */
  prevSlot:netSlot>=0?netSlot:null,name:getPlayerName(),cls:selectedClass,faction:selectedFaction,
  vip:myVipLevel(),vvip:isVvip()?1:0,permWeapon:permLoad().godWeapon||null,prog:sanitizeProg(player||playerSave,MAX_LEVEL)};} /* 中途加入/重連：只有金幣跨輪＋VVIP/VIP等級稱號；同局重連才還原等級/技能 */
function netRosterPayload(){ /* 主機權威名單（加入順序）：主機離線時依此順序接管 */
  var list=[{pub:netPubId(netSessionId),slot:(player&&joined)?player.id:-1,name:getPlayerName(),seq:0}];
  Object.keys(netPeers).map(function(pid){return netPeers[pid];})
    .sort(function(a,b){return (a.seq||0)-(b.seq||0);})
    .forEach(function(r){list.push({pub:netPubId(r.sid||r.name||""),slot:r.slot,name:r.name,seq:r.seq||0});});
  return list;}
function netRosterNames(){
  if(typeof netRoster==="undefined"||!netRoster||netRoster.length<2)return"";
  var names=netRoster.map(function(r){return String(r.name||"真人玩家").replace(/[<>&"']/g,"").slice(0,8);});
  return names.slice(0,8).join("、")+(names.length>8?" 等 "+names.length+" 人":"");}
function netMyRank(){ /* 我在接管順序中的位置：1=主機離線時由我接管 */
  var myPub=netPubId(netSessionId);
  for(var i=0;i<netRoster.length;i++)if(netRoster[i].pub===myPub)return i;
  return netMySeq>0?netMySeq:1;}
var netServerPickSig="";
function renderServerPick(){ /* 只顯示上線人數，不顯示伺服器視窗 */
  var box=$("onlineCount");if(!box||typeof NET_SERVERS==="undefined")return;
  var info=netServerInfo[netServerIdx]||{state:"checking",humans:0,match:0,phase:1,holder:-1,hostName:""};
  var humans=joined?netHumans:(info.state==="online"?info.humans:0);
  humans=Math.max(0,Math.min(TOTAL_UNITS,humans||0));
  var sig=(joined?1:0)+"|"+netRole+"|"+humans+"|"+info.state+"/"+info.match+"/"+info.phase+"/"+info.holder;
  if(sig===netServerPickSig&&box.children.length)return;netServerPickSig=sig;
  box.textContent="👥 上線人數：真人 "+humans+" 人";
}
function netSelectServer(i){
  if(joined||i===netServerIdx)return;
  netServerIdx=Math.max(0,Math.min(NET_SERVERS.length-1,i));
  try{localStorage.setItem("lineageW_server_v1",String(netServerIdx));}catch(e){}
  lobbyInfoText="";netServerPickSig="";renderServerPick();renderLobby();
  feed("👥 上線人數更新中 — 點職業就進真人對局");
  netProbeAll(true);
}
function updateNetLabel(text){
  if(text)netText=text;
  else if(netRole==="host")netText="👥 上線人數 · 真人 "+netHumans+"/"+TOTAL_UNITS+" · 其餘電腦補位";
  else if(netRole==="client")netText="👥 上線人數 · "+(netWaiting?"真人已滿 "+TOTAL_UNITS+"/"+TOTAL_UNITS+" · 等待遞補中（有人離開自動中途加入）":"真人 "+netHumans+"/"+TOTAL_UNITS+" · 其餘電腦補位")+(netPing?" · 延遲 "+netPing+"ms":"");
  else netText=joined?(netTries>=3?"👥 上線人數 · 單機守護中 · 連線稍後自動重試 · 電腦補滿 30 人照常打":"👥 上線人數 · 連線配對中 · 真人 1/40 · 其餘電腦補滿 30 人"):"🤖 電腦24H自動對戰中 · 唯一一局 · 🗺️ 固定地圖「"+MAP.icon+MAP.name+"」· 電腦補滿 30 人";
  var el=$("connStatus");
  if(el&&!joined)el.textContent="👥 上線人數：真人 "+((netServerInfo[netServerIdx]&&netServerInfo[netServerIdx].state==="online")?netServerInfo[netServerIdx].humans:0)+" 人";
  var chip=$("netChip");
  if(chip){var ct="👥 上線人數：真人 "+(joined?Math.max(1,netHumans):netHumans)+" 人"; /* 只顯示上線人數 */
    if(chip.textContent!==ct)chip.textContent=ct;
    chip.className=netMigrating?"warn":netRole==="host"?"host":netRole==="client"?"client":"";}
  if(typeof renderServerPick==="function")renderServerPick();
  renderMenuStandings();
}
function netSend(msg){
  if(msg&&(msg.t==="recall"||msg.t==="travel"||msg.t==="castle"||msg.t==="dualjoin"))netTeleportGrace=Date.now()+1600; /* 合法傳送：位置校正寬限 */
  try{if(netConn&&netConn.open)netConn.send(msg);}catch(e){}
}
function netStart(){
  if(netRole!=="solo"||netPeer)return;
  if(netTries>0&&Date.now()-netLastAttemptAt<3500)return; /* 剛失敗先喘口氣，守護巡邏會再試，不連環重連卡效能 */
  netLastAttemptAt=Date.now();
  if(typeof Peer==="undefined"){updateNetLabel("👥 上線人數：真人 1 人");
    netLoadPeer().then(function(){netStart();}).catch(function(){updateNetLabel();
      if(joined)setTimeout(netStart,8000);});return;}
  updateNetLabel("👥 上線人數：真人 1 人");
  netTryHost();
}
function netTryHost(){
  try{netPeer=new Peer(netHostId(),netPeerOpts());}
  catch(e){updateNetLabel();return;}
  netPeer.on("open",function(){
    var wasMigrating=netMigrating;
    netRole="host";netTries=0;netSigBackoff=4000;netSigRetryAt=0;netMigrating=false;netMySeq=0;netJoinSeq=0;if(player&&joined){netSlot=player.id;gmSaveSlot();}
    netHumans=1+Object.keys(netPeers).length;
    netRoster=netRosterPayload();
    var info=netServerInfo[netServerIdx];
    info.state="online";info.humans=netHumans;info.match=matchNo;info.phase=phase;info.at=Date.now();
    updateNetLabel();
    feed(wasMigrating?"🌐 主機接管完成 — 你已成為「"+netServerName()+"」伺服器主機，其他真人自動重連回原位置，對局接續同一局"
                     :"🌐 你已成為「"+netServerName()+"」伺服器主機 — 真人玩家進來會自動取代電腦位置");
  });
  netPeer.on("connection",function(conn){netHostAccept(conn);});
  netPeer.on("disconnected",netSigReconnect); /* 信令斷線退避重連，不掉主機身分、不一直重試 */
  netPeer.on("error",function(err){
    if(netRole!=="solo")return;
    if(err&&err.type==="unavailable-id"){ /* 已有主機：自動連入該線伺服器 */
      try{netPeer.destroy();}catch(e){}
      netPeer=null;netJoinHost();
    }else{
      try{netPeer.destroy();}catch(e){}
      netPeer=null;updateNetLabel();
      netTries++;if(joined)setTimeout(netStart,Math.min(20000,4000+netTries*3000)); /* 連線失敗自動重試，不用重整頁面 */
    }
  });
}
function netJoinHost(){
  try{netPeer=new Peer(netPeerOpts());}
  catch(e){updateNetLabel();return;}
  netPeer.on("open",function(){
    netConn=netPeer.connect(netHostId(),{reliable:true});
    var to=setTimeout(function(){
      if(netRole!=="client"){ /* 主機已離線：自己接管成為主機等其他玩家重連 */
        netConn=null;
        try{netPeer.destroy();}catch(e){}
        netPeer=null;
        netTries++;
        if(netMigrating&&netMigrateRank>1&&Date.now()-netMigrateAt<16000)setTimeout(netJoinHost,1200); /* 等接管者上線，不搶主機 */
        else netTryHost();
      }
    },10000); /* 手機網路建立連線較慢，10秒才判定主機離線，減少假斷線接管 */
    netWatchIce(netConn);
    netConn.on("open",function(){
      clearTimeout(to);netRole="client";netWelcomeAt=0;netTries=0;netSigBackoff=4000;netSigRetryAt=0;netLastStateAt=performance.now();
      netFrozenSig="";netFrozenSince=Date.now();
      updateNetLabel("👥 上線人數：真人 "+netHumans+" 人");
      netSend(netHello());
      var _helloRetry=setInterval(function(){ /* hello 遺失自動重送，不卡在配對中 */
        if(netRole!=="client"||netWelcomeAt||!netConn||!netConn.open){clearInterval(_helloRetry);return;}
        netSend(netHello());
      },6000);
      setTimeout(function(){clearInterval(_helloRetry);},30000);
    });
    netConn.on("data",netClientOnData);
    netConn.on("close",netClientOnClose);
    netConn.on("error",function(){});
  });
  netPeer.on("disconnected",netSigReconnect);
  netPeer.on("error",function(err){
    if(netRole!=="solo")return;
    if(err&&err.type==="peer-unavailable"){ /* 主機不在線：接管開線（接管順序未輪到我先等接管者） */
      try{netPeer.destroy();}catch(e){}
      netPeer=null;netTries++;
      if(netMigrating&&netMigrateRank>1&&Date.now()-netMigrateAt<16000)setTimeout(netJoinHost,1800);
      else setTimeout(netTryHost,1500);
      return;
    }
    try{netPeer.destroy();}catch(e){}
    netPeer=null;updateNetLabel();
    netTries++;setTimeout(netTryHost,Math.min(15000,1800+netTries*2000));
  });
}
function netAssignSlot(hello){
  var cands=units.filter(function(u){return !u.isPlayer&&!u.human;});
  if(hello.prevSlot!=null){var pu=units[hello.prevSlot]; /* 重連回原位置（已被電腦補回的位子） */
    if(pu&&!pu.isPlayer&&!pu.human&&pu.faction===hello.faction){if(CLASSES[hello.cls]&&pu.cls!==hello.cls){pu.cls=hello.cls;recalcStats(pu);pu.hp=pu.maxHp;pu.mp=pu.maxMp;}return pu;}}
  function pick(f){return cands.filter(f)[0];}
  var u=pick(function(x){return x.faction===hello.faction&&x.cls===hello.cls;})||
        pick(function(x){return x.faction===hello.faction;}); /* 自選血盟優先：該盟電腦位轉成他選的職業，絕不改派別的血盟 */
  if(!u){ /* 自選血盟真人已滿才改派其他血盟 */
    u=pick(function(x){return x.cls===hello.cls;})||cands[0]||null;
    if(u&&CLASSES[hello.cls]&&u.cls!==hello.cls){u.cls=hello.cls;recalcStats(u);u.hp=u.maxHp;u.mp=u.maxMp;}
  }
  return u;
}
function netReleasePeer(peerId){ /* 真人離線/逾時：電腦補回位置、名單更新、等待者遞補 */
  netWaitlist=netWaitlist.filter(function(w){return w.conn.peer!==peerId;});
  var rec=netPeers[peerId];if(!rec)return;
  var unit=units[rec.slot];
  delete netPeers[peerId];
  netHumans=1+Object.keys(netPeers).length;
  netRoster=netRosterPayload();
  if(unit&&unit.human&&!unit.isPlayer){
    unit.human=false;unit.netId=null;unit.netTx=null;unit.netTy=null;unit.name=freshBotName(unit);
    feed("🌐 真人玩家「"+rec.name+"」離開「"+netServerName()+"」，電腦自動補回該位置（真人 "+netHumans+"/"+TOTAL_UNITS+"）");
  }
  updateNetLabel();netBroadcast();
  if(netWaitlist.length){var w=netWaitlist.shift();
    try{w.conn.send({t:"retry"});}catch(e){}}
}
setInterval(function(){ /* 主機心跳清理：連線已斷或 28 秒沒訊號的真人釋放位置，不占位（輸入心跳約0.5秒一次，28秒已很寬容） */
  if(netRole!=="host")return;
  var now=Date.now();
  Object.keys(netPeers).forEach(function(pid){var r=netPeers[pid];
    if(!r.conn||!r.conn.open||now-(r.lastSeen||0)>28000){
      try{if(r.conn)r.conn.close();}catch(e){}
      netReleasePeer(pid);}});
  netWaitlist=netWaitlist.filter(function(w){return w.conn&&w.conn.open;});
},5000);
function netHostAccept(conn){
  netWatchIce(conn);
  conn.on("data",function(msg){
    if(!msg||!msg.t)return;
    var rec0=netPeers[conn.peer];if(rec0)rec0.lastSeen=Date.now();
    if(msg.t==="probe"){ /* 大廳探測：唯一伺服器即時戰況，點職業隨時中途加入 */
      try{conn.send({t:"info",server:netServer().id,serverName:netServerName(),hostName:getPlayerName(),
        match:matchNo,phase:phase,state:matchState,humans:netHumans,
        holder:crownHolder,timeLeft:Math.round(timeLeft)});}catch(e){}
      return;}
    if(msg.t==="ping"){var _pr=netPeers[conn.peer];
      if(_pr){_pr.ping=clamp(Math.floor(Number(msg.ping)||0),0,5000);_pr.jitter=clamp(Math.floor(Number(msg.jitter)||0),0,2000);}
      try{conn.send({t:"pong",at:msg.at});}catch(e){}return;}
    if(msg.t==="hello"){
      var sid=String(msg.sid||"").replace(/[^a-z0-9]/gi,"").slice(0,32);
      var exist=netPeers[conn.peer];
      if(exist){ /* 同連線重送 hello：回原位置，不重複占位 */
        exist.lastSeen=Date.now();
        try{conn.send({t:"welcome",server:netServer().id,serverName:netServerName(),seq:exist.seq,roster:netRosterPayload(),
          slot:exist.slot,faction:units[exist.slot].faction,cls:units[exist.slot].cls,
          state:(msg.v>=2?netSnapshotV2(true):netSnapshot())});}catch(e){}
        return;}
      var sidReconnect=false;
      if(sid)Object.keys(netPeers).forEach(function(pid){var r=netPeers[pid];
        if(r.sid===sid){sidReconnect=true; /* 同一玩家換連線重連：先釋放舊連線占位，再回原位置，不算新加入、不重開 */
          var ou=units[r.slot];delete netPeers[pid];
          if(ou&&ou.human&&!ou.isPlayer){ou.human=false;ou.netId=null;}
          try{r.conn.close();}catch(e){}}});
      var u=netAssignSlot(msg);
      if(!u){ /* 真人滿 30 人：排隊等待遞補，有人離開自動中途加入，不用重整 */
        netWaitlist=netWaitlist.filter(function(w){return w.conn.peer!==conn.peer;});
        netWaitlist.push({conn:conn,hello:msg});
        try{conn.send({t:"full",wait:netWaitlist.length});}catch(e){}
        return;}
      u.human=true;u.netId=conn.peer;u.sharedXpTotal=0;
      var hp2=sanitizeProg(msg.prog,MAX_LEVEL),sameMatch=(msg.match===matchNo);
      u.level=sameMatch?hp2.level:1;u.xp=sameMatch?hp2.xp:0;u.rebirth=0;u.loop=0;
      u.gold=hp2.gold||0;u.skills=sameMatch?(hp2.skills||[]).slice():[]; /* 只有金幣跨輪一直存在；不同局加入等級/技能歸0，同局重連才接續 */
      u.equip={weapon:null,armor:null,offhand:null,accessory:null}; /* 本局重新循環裝備消失：不繼承電腦位裝備 */
      if(sameMatch&&hp2.equip)try{applySavedEquip(u,hp2.equip);}catch(e){}
      restorePermWeapon(u,msg.permWeapon); /* 現金神武永久穿回 */
      u.name=String(msg.name||"真人玩家").replace(/[<>&"'`]/g,"").slice(0,8)||"真人玩家";
      u.vipLv=Math.max(0,Math.min(10,Math.floor(Number(msg.vip)||0)));u.vvip=!!msg.vvip||Array.isArray(msg.permWeapon);u.vip=u.vipLv>0;
      netPeers[conn.peer]={conn:conn,slot:u.id,name:u.name,faction:u.faction,v:msg.v||1,
        sid:sid,seq:++netJoinSeq,lastSeen:Date.now(),lastInputAt:Date.now(),
        vip:u.vipLv>0,vipLv:u.vipLv,vvip:u.vvip,permWeapon:Array.isArray(msg.permWeapon)?msg.permWeapon:null};
      if(msg.prevSlot!==u.id)boostJoinLevel(u); /* 新加入先滿血上場（隨即重開回打怪）；重連回原位：保留原血量接續 */
      var isReconnect=sidReconnect||msg.rejoin===1; /* 斷線重連／主機接管重連不算新加入 */
      netHumans=1+Object.keys(netPeers).length;
      if(!isReconnect){ /* 有新玩家加入就從打怪時間開始：整輪重開（全員Lv.1、只留金幣與永久神武），一般攻城3分鐘、有三名玩家變大攻城5分鐘 */
        var joinerName=u.name,joinerSlot=u.id;
        restartRoundForJoin(joinerName);
        u=units[joinerSlot]||u; /* setupGame已重建單位：改指新單位，welcome快照就是打怪時間開始 */
        netHumans=1+Object.keys(netPeers).length;
      }
      netRoster=netRosterPayload();
      var info2=netServerInfo[netServerIdx];
      info2.state="online";info2.humans=netHumans;info2.match=matchNo;info2.phase=phase;info2.at=Date.now();
      updateNetLabel();
      feed(isReconnect
        ?"🌐 真人玩家「"+u.name+"」重連回「"+netServerName()+"」"+FACTIONS[u.faction].name+"原位置，接續目前階段（真人 "+netHumans+"/"+TOTAL_UNITS+"）"
        :"🌐 真人玩家「"+u.name+"」加入「"+netServerName()+"」"+FACTIONS[u.faction].name+"，取代電腦位置 — 已從打怪時間重新開始（真人 "+netHumans+" 人，一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人）");
      try{conn.send({t:"welcome",server:netServer().id,serverName:netServerName(),
        seq:netPeers[conn.peer].seq,roster:netRosterPayload(),
        slot:u.id,faction:u.faction,cls:u.cls,state:(msg.v>=2?netSnapshotV2(true):netSnapshot())});}catch(e){}
      netBroadcast();
    }else{
      var rec=netPeers[conn.peer];
      if(!rec){ /* 等待遞補的玩家也能用公頻：所有人都看得到 */
        if(msg.t==="chat"){
          var wrec=null;netWaitlist.forEach(function(w){if(w.conn&&w.conn.peer===conn.peer)wrec=w;});
          var wtext=String(msg.text||"").replace(/[\u0000-\u001f]/g,"").trim().slice(0,80);
          var wnow=Date.now();
          if(wrec&&wtext&&wnow-(wrec.lastChat||0)>=600){
            wrec.lastChat=wnow;
            var whello=wrec.hello||{};
            var wname=String(whello.name||"真人玩家").replace(/[<>&"'`]/g,"").slice(0,8)||"真人玩家";
            var wf=(whello.faction>=0&&whello.faction<FACTIONS.length)?Math.floor(whello.faction):-1;
            var wlv=Math.max(0,Math.min(10,Math.floor(Number(msg.vip)||0)));
            chatLine("公頻","world",titleTagFrom(!!msg.vvip,wlv)+wname,
              wf>=0?FACTIONS[wf].color:null,wtext,"world",true);
            netBroadcastChat({t:"chat",name:wname,faction:wf,text:wtext,ch:"world",vip:wlv,vvip:msg.vvip?1:0},conn.peer);
            gmOnChat(wtext,null);
          }
        }
        return;}

      var unit=units[rec.slot];if(!unit)return;
      if(msg.t==="input"){
        if(msg.seq!=null){if(rec.lastInputSeq!=null&&msg.seq<=rec.lastInputSeq)return;rec.lastInputSeq=msg.seq;} /* 亂序舊輸入丟棄 */
        if(unit.alive){
          var tx=clamp(+msg.x||unit.x,26,WORLD.w-26),ty=clamp(+msg.y||unit.y,26,WORLD.h-26);
          /* 伺服器移動驗證：目標不得超過職業移速×時間（含加速BUFF/隱身與延遲寬限），瞬移/加速會被拉回 */
          var nowIn=Date.now(),dtIn=clamp((nowIn-(rec.lastInputAt||nowIn))/1000,0,1);
          rec.lastInputAt=nowIn;
          var maxSpd=CLASSES[unit.cls].speed*(unit.speedBuff>0?1.55:1)*(unit.stealth>0?1.35:1)*2.6+90; /* 跑速1.5倍＋官道/攻城加速，驗證放寬不拉回 */
          var allow=maxSpd*Math.max(dtIn,.07)+80;
          var ddx=tx-unit.x,ddy=ty-unit.y,dd=Math.hypot(ddx,ddy);
          if(dd>allow&&dd>0){tx=unit.x+ddx/dd*allow;ty=unit.y+ddy/dd*allow;}
          unit.netTx=tx;unit.netTy=ty; /* 目標位置：每幀平滑靠攏，不瞬移抖動（連線不LAG） */
          unit.face=+msg.face||unit.face;
          unit.dir=msg.dir<0?-1:1;
          unit.moving=!!msg.moving;unit.netIdle=0;
          if(unit.moving)unit.walk+=.55;
        }
      }else if(msg.t==="rotate"){ /* 連上後輪替秘密 session：舊主機/旁人拿不到新密鑰冒充重連 */
        var nsid=String(msg.sid||"").replace(/[^a-z0-9]/gi,"").slice(0,32);
        if(/^[a-z0-9]{8,32}$/.test(nsid))rec.sid=nsid;
      }else if(msg.t==="atk"){
        if(unit.alive&&unit.atkTimer<=0&&!inSafe(unit.x,unit.y))netAutoAttack(unit);
      }else if(msg.t==="skill"){
        if(unit.alive){var wn=Math.floor(Number(msg.which)||1);
          if(wn>=3&&wn<=8)castExtra(unit,wn);else castSkill(unit,wn===2?2:1);}
      }else if(msg.t==="buff10"||msg.t==="buff22"){ /* 真人後六種BUFF：房主驗證種類後全隊共享（相容舊版 buff22） */
        var _bd=buffDefOf(String(msg.f||""));
        if(_bd&&unit.alive&&BUFF_EXTRA_DEFS.indexOf(_bd)>=0)shareAllyBuff(unit,_bd.field,_bd.dur);
      }else if(msg.t==="potion"){
if(unit.alive&&unit.hp<unit.maxHp&&(unit.potCd||0)<=0){unit.potCd=POT_CD;heal(unit,Math.max(320,unit.maxHp*.32));}
}else if(msg.t==="recall"){ /* 真人按回捲（不讀秒）：持冠回城、買了盟屋回主村、沒盟屋回村莊，全部滿血 */
if(unit.alive){if(canFlyToCastle(unit))flyToCastle(unit);
else if(hasClanHouse(unit)&&inMainVillage(unit.x,unit.y))villageFullRestore(unit,"📜 回捲 · 主村盟屋瞬間滿血滿魔",true);else if(!hasClanHouse(unit)&&inOwnVillage(unit))villageFullRestore(unit,"📜 回捲 · 瞬間滿血滿魔",true);else recallToVillage(unit,true);}
      }else if(msg.t==="castle"){ /* 真人按回城：房主驗證持冠血盟後傳送回王座大廳並瞬間滿血滿魔 */
if(unit.alive&&canFlyToCastle(unit))flyToCastle(unit);
      }else if(msg.t==="doll"){ /* 真人變身卡：房主同步變身造型與 BUFF */
if(unit.alive)applyDoll(unit,(unit.dollForm==null?-1:unit.dollForm)+1,true);
      }else if(msg.t==="travel"){ /* 真人世界地圖傳送：房主驗證階段後傳送 */
if(unit.alive)travelUnit(unit,String(msg.kind||""));
      }else if(msg.t==="buy"){ /* 真人在商店購買：房主扣金幣發貨並同步 */
        var br=buyItem(unit,String(msg.item||""),{remotePotion:true,cashPaid:(String(msg.item||"")==="god_weapon"&&msg.cash===1)}); /* 神武：儲值現金在買家本機扣除，房主依旗標發貨、不扣金幣 */
        if(br.ok&&String(msg.item||"")==="god_weapon"&&msg.cash===1){unit.vvip=true; /* 買商城的玩家得 VVIP，同步給所有人 */
          if(rec){rec.vvip=true;}}
        if(br.ok)netBroadcast();
      }else if(msg.t==="learned"){ /* 真人已學技能自動施放 */
        var lsk=skillById(String(msg.id||""));
        if(lsk&&hasSkill(unit,lsk.id)&&unit.alive)castLearned(unit,lsk);
      }else if(msg.t==="tax"){ /* 奪城血盟君主調城堡稅率：房主驗證身分後生效並同步 */
        if(unit.cls==="prince"&&crownHolder===unit.faction&&CASTLE_TAX_RATES.indexOf(Number(msg.rate))>=0)
          setCastleTaxRate(Number(msg.rate),unit);
      }else if(msg.t==="dualjoin"){ /* 自由加入陣營：房主驗證（城主不能換、20 秒冷卻）後全盟換邊並廣播 */
        if(dualJoinSide(unit.faction,Number(msg.side)===1?1:0,unit))netBroadcast();
      }else if(msg.t==="repick"){
        if(CLASSES[msg.cls])rec.pendingCls=msg.cls; /* 下一輪以新職業出戰 */
        if(msg.faction>=0&&msg.faction<FACTIONS.length)rec.pendingFaction=Math.floor(msg.faction); /* 結算自選血盟：下一輪換盟 */
      }else if(msg.t==="restart"){
        if(matchState==="settlement")startNextMatch(); /* 真人要求立即開始下一輪 */
      }else if(msg.t==="chat"){ /* 公頻：房主顯示並轉發給所有人（不分血盟/距離，含等待遞補） */
        var ctext=String(msg.text||"").replace(/[\u0000-\u001f]/g,"").trim().slice(0,80);
        var nowMs=Date.now();
        if(ctext&&nowMs-(rec.lastChat||0)>=600){
          rec.lastChat=nowMs;
          unit.vipLv=Math.max(unit.vipLv||0,Math.max(0,Math.min(10,Math.floor(Number(msg.vip)||0))));
          unit.vvip=!!msg.vvip||unit.vvip;unit.vip=unit.vipLv>0;
          rec.vipLv=unit.vipLv;rec.vvip=unit.vvip;rec.vip=unit.vip;
          chatLine("公頻","world",vipTag(unit)+rec.name,FACTIONS[unit.faction].color,ctext,"world",true);
          unit.bubble=ctext.length>20?ctext.slice(0,20)+"…":ctext;unit.bubbleT=3.6;unit.bubbleKind="world";
          netBroadcastChat({t:"chat",name:rec.name,faction:unit.faction,text:ctext,ch:"world",vip:unit.vipLv||0,vvip:unit.vvip?1:0},conn.peer);
          gmOnChat(ctext,unit); /* 公頻喊GM：主機的GM瞬移回覆並廣播 */
        }
      }
    }
  });
  function release(){netReleasePeer(conn.peer);}
  conn.on("close",release);
  conn.on("error",release);
}
function netAutoAttack(u){
  var c=CLASSES[u.cls],best=null,bd=c.range;
  if(dualActive()){ /* 雙城連線真人：自動打敵邊、敵城城門/守護塔、弓手警衛 */
    units.forEach(function(o){
      if(o.alive&&dualEnemyF(u.faction,o.faction)&&!inSafe(o.x,o.y)){var d=dist(u,o);if(d<bd){bd=d;best=o;}}});
    if(gateInRange(u)&&(!best||bd>105)){attackGate(u);return;}
    if(innerInRange(u)&&(!best||bd>105)){attackObjective(u,u._innerObj||INNER_OBJ);return;}
    if(southGateInRange(u)&&(!best||bd>105)){attackObjective(u,u._southGateObj);return;}
    var dObj=dualObjective(u).obj;
    if(dObj&&dObj.alive&&dist(u,dObj)<=c.range+120&&(!best||bd>105)){attackObjective(u,dObj);return;}
    var dbg=null,dbgd=c.range+24;
    WALL_GUARDS.forEach(function(g){if(canAttackGuard(u,g)){var d=dist(u,g);if(d<dbgd){dbgd=d;dbg=g;}}});
    if(dbg&&(!best||dbgd<bd)){basicAttack(u,dbg);return;}
    if(best)basicAttack(u,best);
    return;
  }
  if(isHuntPhase()){ /* 自動打怪殺人：怪物與敵人一起比距離 */
    if(!dualActive())monsters.forEach(function(o){if(o.alive){var d=dist(u,o);if(d<bd){bd=d;best=o;}}});
    units.forEach(function(o){
      if(o.alive&&dualEnemyF(u.faction,o.faction)&&!inSafe(o.x,o.y)){var d=dist(u,o);if(d<bd){bd=d;best=o;}}});
  }else{
    units.forEach(function(o){
if(o.alive&&dualEnemyF(u.faction,o.faction)&&!inSafe(o.x,o.y)&&zonesOpen(zoneOf(u.x,u.y),zoneOf(o.x,o.y),u)){
var d=dist(u,o);if(d<bd){bd=d;best=o;}}});
var crownNetT=crownPrinceTarget(u,c.range); /* 連線真人自動攻擊優先持冠君主 */
if(crownNetT){best=crownNetT;bd=dist(u,best);}
if(gateInRange(u)&&(!best||dist(u,GATE)<bd+60)){attackGate(u);return;}
if(innerInRange(u)&&(!best||dist(u,u._innerObj||INNER_GATE)<bd+60)){attackObjective(u,u._innerObj||INNER_OBJ);return;}
if(southGateInRange(u)&&(!best||dist(u,u._southGateObj)<bd+60)){attackObjective(u,u._southGateObj);return;}
if(innerBroken&&KING.alive&&crownHolder!==u.faction&&zoneOf(u.x,u.y)===2&&
dist(u,KING)<=c.range+64&&(!best||dist(u,KING)<bd+80)){
basicAttack(u,KING);return;
}
if(SOUTH_INNER_OBJ.broken&&WITCH.alive&&zoneOf2(u.x,u.y)===2&&
dist(u,WITCH)<=c.range+64&&(!best||dist(u,WITCH)<bd+80)){
basicAttack(u,WITCH);return;
}
if(innerBroken&&!crownDropped&&zoneOf(u.x,u.y)===2&&
dist(u,TOWER_OBJ)<=c.range+120&&(!best||dist(u,TOWER_OBJ)<bd+120)){ /* 打北城守護塔掉王冠 */
attackObjective(u,TOWER_OBJ);return;
}
if(SOUTH_INNER_OBJ.broken&&!southCrownDropped&&zoneOf2(u.x,u.y)===2&&
dist(u,SOUTH_TOWER_OBJ)<=c.range+120&&(!best||dist(u,SOUTH_TOWER_OBJ)<bd+120)){ /* 打南城守護塔掉王冠 */
attackObjective(u,SOUTH_TOWER_OBJ);return;
}
if(dualActive()&&u.objTarget&&u.objTarget.alive&&dist(u,u.objTarget)<=c.range+64&&(!best||bd>105)){
attackObjective(u,u.objTarget);return; /* 雙城連線真人自動打敵城城門/守護塔 */
}
    var bg=null,bgd=c.range+24;
    WALL_GUARDS.forEach(function(g){if(canAttackGuard(u,g)){var d=dist(u,g);if(d<bgd){bgd=d;bg=g;}}});
    if(bg&&(!best||bgd<bd)){basicAttack(u,bg);return;}
  }
  if(best)basicAttack(u,best);
}
var netSnapTick=0,netLastPeers=-1;
function netSnapshot(){
  var peerCount=Object.keys(netPeers).length;
  var slow=(netSnapTick++%13===0)||peerCount!==netLastPeers; /* 慢資料（名字/職業/裝備/技能）約2秒一次，快資料每150ms */
  netLastPeers=peerCount;
  return{t:"state",mid:netMatchId,match:matchNo,state:matchState,settle:Math.round(settleLeft*10)/10,winner:lastWinner,career:career,phase:phase,
    big:bigSiegeTriggered?1:0,timeLeft:Math.round(timeLeft*10)/10,elapsed:Math.round(elapsed*10)/10,
    gate:[Math.round(gateHp),gateBroken?1:0],gates:gatesPayload(),
inner:[Math.round(innerHp),innerBroken?1:0],
tower:[Math.round(towerHp),crownDropped?1:0,Math.round(southTowerHp),southCrownDropped?1:0],
king:[Math.round(KING.x),Math.round(KING.y),Math.round(KING.hp),KING.alive?1:0,KING.dir,KING.moving?1:0],
witch:[Math.round(WITCH.x),Math.round(WITCH.y),Math.round(WITCH.hp),WITCH.alive?1:0,WITCH.dir,WITCH.moving?1:0],
    holder:crownHolder,hold:holdTime,cap:captures,kills:kills,mob:mobKills,dual:dualPayload(),tax:[castleTaxRate,castleTreasury],taxTot:castleTaxTotal.slice(),
    humans:netHumans,roster:netRosterPayload(),server:netServer().id,wp:WORLD_POWER,ft:Math.round(FIELD_T), /* 全場平均等級同步：客戶端怪物/城防同等放大 */
    houses:clanHouses.map(function(h){return[h.village?1:0,h.main?1:0];}), /* 盟屋擁有狀態同步 */
    u:units.map(function(u){return[Math.round(u.x),Math.round(u.y),Math.round(u.hp),Math.round(u.mp),
u.alive?1:0,u.level,Math.round(u.xp),(u.human||u.isPlayer)?1:0,slow?u.name:null,u.dir,u.moving?1:0,slow?u.cls:null,
u.sharedXpTotal||0,slow?encodeEquip(u):null,u.rebirth||0,u.gold||0,u.loop||0,slow?(u.skills||[]).join(","):null,(u.stealth>0?1:0),(u.poisonT>0?1:0),u.swing>0?((u.swingKind==="cast"?2:u.swingKind==="skill"?3:1)+(u.swingCombo||0)*10):0,u.fleeing?1:0,titleCode(u)];}), /* 等級/金幣/連招/半血撤退/VVIP+VIP等級同步；慢欄位null=沿用舊值 */
m:monsters.map(function(m){return m.alive?[Math.round(m.x),Math.round(m.y),Math.round(m.hp),1]:[0,0,0,0];}),
boss:[bossIdx,Math.round(bossTimer)], /* BOSS 種類與下次出現倒數同步 */
gm:(typeof GM!=="undefined")?[Math.round(GM.x),Math.round(GM.y),GM.moving?1:0,GM.dir,GM.bubbleT>0?GM.bubble:""]:null, /* 🛡️ 線上GM位置同步 */
d:drops.map(function(d){return[Math.round(d.x),Math.round(d.y),d.ownerFaction,encodeItem(d.item)];}), /* 地上掉落裝備同步 */
    sc:SIEGE_CARS.map(function(c){return[Math.round(c.x),Math.round(c.y),Math.round(c.hp),c.alive?1:0];}),
    g:WALL_GUARDS.map(function(g){return[Math.round(g.hp),g.alive?1:0,Math.round(g.x),Math.round(g.y)];})};
}
var netSnapTick2=0;
function netSnapshotV2(forceSlow){ /* 連線不LAG：快資料（位置/血量）每包送、慢資料（名字/裝備/技能/戰績/掉落）約每0.8秒送，
   怪物只送活著的、欄位精簡，封包比舊版小約六成，房主多人也不塞車 */
  var slow=forceSlow||(netSnapTick2++%8===0);
  var snap={t:"state",v:2,seq:++netSeq,mid:netMatchId,match:matchNo,state:matchState,
    settle:Math.round(settleLeft*10)/10,winner:lastWinner,phase:phase,
    big:bigSiegeTriggered?1:0,timeLeft:Math.round(timeLeft*10)/10,elapsed:Math.round(elapsed*10)/10,
    gate:[Math.round(gateHp),gateBroken?1:0],inner:[Math.round(innerHp),innerBroken?1:0],gates:gatesPayload(),
    tower:[Math.round(towerHp),crownDropped?1:0,Math.round(southTowerHp),southCrownDropped?1:0],
    king:[Math.round(KING.x),Math.round(KING.y),Math.round(KING.hp),KING.alive?1:0,KING.dir,KING.moving?1:0],
    witch:[Math.round(WITCH.x),Math.round(WITCH.y),Math.round(WITCH.hp),WITCH.alive?1:0,WITCH.dir,WITCH.moving?1:0],
    holder:crownHolder,humans:netHumans,dual:dualPayload(),wp:WORLD_POWER,ft:Math.round(FIELD_T),
    u:units.map(function(u){return[Math.round(u.x),Math.round(u.y),Math.round(u.hp),Math.round(u.mp),
      u.alive?1:0,u.dir,u.moving?1:0,(u.stealth>0?1:0),(u.poisonT>0?1:0),
      u.swing>0?((u.swingKind==="cast"?2:u.swingKind==="skill"?3:1)+(u.swingCombo||0)*10):0,
      (u.human||u.isPlayer)?1:0,u.fleeing?1:0];}),
    mn:monsters.length,
    m:monsters.map(function(m,i){return m.alive?[i,Math.round(m.x),Math.round(m.y),Math.round(m.hp)]:null;}).filter(Boolean),
    boss:[bossIdx,Math.round(bossTimer)],
    gm:(typeof GM!=="undefined")?[Math.round(GM.x),Math.round(GM.y),GM.moving?1:0,GM.dir,GM.bubbleT>0?GM.bubble:""]:null,
    sc:SIEGE_CARS.map(function(c){return[Math.round(c.x),Math.round(c.y),Math.round(c.hp),c.alive?1:0];}),
    g:WALL_GUARDS.map(function(g){return[Math.round(g.hp),g.alive?1:0,Math.round(g.x),Math.round(g.y)];})};
  if(slow){snap.slow=1;snap.roster=netRosterPayload();snap.server=netServer().id;
    snap.career=career;snap.hold=holdTime;snap.cap=captures;
    snap.kills=kills;snap.mob=mobKills;
    snap.tax=[castleTaxRate,castleTreasury];snap.taxTot=castleTaxTotal.slice(); /* 城堡稅收同步：稅率/金庫/各盟累計 */
    snap.houses=clanHouses.map(function(h){return[h.village?1:0,h.main?1:0];});
    snap.d=drops.map(function(d){return[Math.round(d.x),Math.round(d.y),d.ownerFaction,encodeItem(d.item)];});
    snap.us=units.map(function(u){return[u.level,Math.round(u.xp),u.name,u.cls,u.sharedXpTotal||0,
      encodeEquip(u),u.rebirth||0,u.gold||0,u.loop||0,(u.skills||[]).join(","),titleCode(u)];});} /* 稱號碼：VVIP=100＋VIP等級1~10 */
  return snap;
}
function netBroadcast(){
  if(netRole!=="host")return;
  var pids=Object.keys(netPeers);if(!pids.length&&!netWaitlist.length)return; /* 沒人連線不組封包，省CPU */
  var snap2=null,snapOld=null,nowB=Date.now();
  pids.forEach(function(pid){
    var rec=netPeers[pid],c=rec.conn;if(!c||!c.open)return;
    var dc=c.dataChannel,buf=dc?dc.bufferedAmount:0;
    if(buf>98304)return; /* 緩衝塞爆：提早丟棄過期包，下一包送最新，不越積越慢不爆P */
    var minGap=(rec.ping>320||buf>49152)?260:(rec.ping>200||buf>24576)?190:(rec.ping>130||buf>12288)?140:0; /* 爆P降頻階梯 */ /* 高延遲/塞車真人降頻保順暢，其他人不受影響 */
    if(minGap&&nowB-(rec.lastSendAt||0)<minGap)return;
    rec.lastSendAt=nowB;
    try{
      if(rec.v>=2){
        if(!snap2)snap2=netSnapshotV2(false);
        var out=snap2;
        if(!snap2.slow){ /* 興趣管理：離該真人很遠的角色快包不送（慢包約0.8秒全送一次補齊），封包更小、近處更跟手 */
          var me=units[rec.slot];
          if(me){
            var uu=snap2.u.map(function(a,i){
              if(i===rec.slot)return a;
              var o=units[i];
              if(o&&(o.cls==="prince"||o.human||o.isPlayer||Math.hypot(o.x-me.x,o.y-me.y)<1700))return a; /* 興趣半徑收斂：封包小、不爆P */
              return null;
            });
            out={};for(var kk in snap2)out[kk]=snap2[kk];out.u=uu;
            out.m=snap2.m.filter(function(ma){var mo=monsters[ma[0]];
              return mo&&(mo.isBoss||Math.hypot(mo.x-me.x,mo.y-me.y)<1900);}); /* 怪物也只送附近，慢包全送補齊 */
          }
        }
        c.send(out);
      }
      else{if(!snapOld)snapOld=netSnapshot();c.send(snapOld);} /* 舊版玩家相容 */
    }catch(e){}
  });
}
function refreshPlayerUI(){
  if(!player)return;
  var pn=$("pNameLine");
  if(pn)pn.textContent=player.name+" · "+FACTIONS[player.faction].name+" "+CLASSES[player.cls].name+" "+progLabel(player);
}
function netAdoptSlot(slot){
  units.forEach(function(u){u.isPlayer=false;});
  player=units[slot];netSlot=slot;gmSaveSlot();
  if(!player)return;
  player.isPlayer=true;player.human=true;player.name=getPlayerName();
  applyMyTitles(player);restorePermWeapon(player);
  selectedFaction=player.faction;
  if(!classPickedByUser)selectedClass=player.cls; /* 親選職業不被分配位置覆蓋 */
  var p=iso(player.x,player.y);cam.x=p.x;cam.y=p.y;
  refreshPlayerUI();updateHUD(true);
}
function numArr(a,n){var out=[];for(var i=0;i<n;i++)out.push(Math.max(0,Math.floor(Number(a&&a[i])||0)));return out;}
function sanitizeCareer(c){c=c||{};return{matches:Math.max(0,Math.floor(Number(c.matches)||0)),
  wins:numArr(c.wins,FACTIONS.length),captures:numArr(c.captures,FACTIONS.length),kills:numArr(c.kills,FACTIONS.length)};}
function netApplyState(st,force){
  if(!st)return;
  if(st.match)matchNo=Math.max(1,Math.floor(Number(st.match)||1));
  if(st.career)career=sanitizeCareer(st.career);
  if(Array.isArray(st.houses))for(var hhi=0;hhi<FACTIONS.length;hhi++){
    var hha=st.houses[hhi]||[];clanHouses[hhi]={village:false,main:!!(hha[0]||hha[1])};} /* 同步盟屋（只有主村） */
  if(!force&&st.mid!==netMatchId&&netMatchId!==0){
    /* 房主自動開始下一輪：重置本地戰場並接回自己的真人位置，不用重新選角色 */
    netMatchId=st.mid;
    var mySlot2=netSlot; /* 結算自選血盟換盟：房主名單裡我的新位置 */
    if(Array.isArray(st.roster)){var myPub2=netPubId(netSessionId);
      st.roster.forEach(function(r){if(r&&r.pub===myPub2&&r.slot>=0&&r.slot<TOTAL_UNITS)mySlot2=Math.floor(r.slot);});}
    if(pendingClass){selectedClass=pendingClass;}
    setupGame();netAdoptSlot(mySlot2);pendingClass=null;
    hideWin();
    $("hud").style.display="block";
    running=true;
    if(joined){syncPhaseMusic();playTransition("hunt","🐺 打怪時間開始","🗺️ 固定地圖「"+MAP.icon+MAP.name+"」· 野外打怪升級＋PK 3分鐘後接"+siegeScaleText(netHumans)+"（一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人）、攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）","🐺");}
    announce("🐺 打怪時間開始！","有玩家加入就從打怪時間開始（或本輪開始）— 全員回自己血盟村莊、全員歸1級重升、只留金幣與永久神武（真人經驗金幣2倍）；前 3 分鐘打怪＋PK，接著"+siegeScaleText(netHumans)+"拼命搶城（一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人）、攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）（其他血盟自由加入陣營），打破中庭守護塔掉皇冠即可易主，不需殺君主！");
    feed("🌐 唯一一局本輪自動開始，已同步進入戰場（每輪電腦金幣歸0、等級歸1、其它歸0，真人金幣與累計戰績保留）");
  }
  netMatchId=st.mid;
  if(st.wp){var nwp=clamp(Number(st.wp)||1,1,60),nft=clamp(Number(st.ft)||0,0,20000);
    if(nwp!==WORLD_POWER||Math.abs(nft-FIELD_APPLIED_T)>=6){WORLD_POWER=nwp;FIELD_T=nft;applyFieldScale();}
    else FIELD_T=nft;} /* 全場平均等級→怪物/城門/反王肯恩同等放大（變化夠大才重算） */
  var prevPhase=phase,prevPost=postSiege,prevHolder=crownHolder,prevGate=gateBroken,prevInner=innerBroken,prevKingAlive=KING.alive,prevCrownDropped=crownDropped;
  phase=st.phase===2?2:1;
  timeLeft=clamp(Number(st.timeLeft)||0,0,MAX_GAME_TIME);
  elapsed=clamp(Number(st.elapsed)||0,0,MAX_GAME_TIME);
  applyGateState(st.gates,st.gate,st.inner);
if(Array.isArray(st.tower)){crownDropped=!!st.tower[1]&&(!(st.holder>=0)||postSiege);towerHp=crownDropped?0:(Number(st.tower[0])>0?clamp(Number(st.tower[0]),1,TOWER_MAX):TOWER_MAX);
southCrownDropped=!!st.tower[3];southTowerHp=southCrownDropped?0:(Number(st.tower[2])>0?clamp(Number(st.tower[2]),1,SOUTH_TOWER_MAX):SOUTH_TOWER_MAX);}
else{crownDropped=false;towerHp=TOWER_MAX;southCrownDropped=false;southTowerHp=SOUTH_TOWER_MAX;} /* 兩城守護塔同步 */
TOWER_OBJ.alive=!crownDropped;SOUTH_TOWER_OBJ.alive=!southCrownDropped;
if(Array.isArray(st.king)){
KING.x=clamp(Number(st.king[0])||KING_HOME.x,0,WORLD.w);
KING.y=clamp(Number(st.king[1])||KING_HOME.y,0,WORLD.h);
KING.hp=clamp(Number(st.king[2])||0,0,KING_MAX);KING.alive=!!st.king[3];
KING.dir=st.king[4]<0?-1:1;KING.moving=!!st.king[5];if(KING.moving)KING.walk+=.55;
KING.netX=KING.x;KING.netY=KING.y;KING.netAt=performance.now();
}
var prevWitchAlive=WITCH.alive;
if(Array.isArray(st.witch)){
WITCH.x=clamp(Number(st.witch[0])||WITCH_HOME.x,0,WORLD.w);
WITCH.y=clamp(Number(st.witch[1])||WITCH_HOME.y,0,WORLD.h);
WITCH.hp=clamp(Number(st.witch[2])||0,0,WITCH_MAX);WITCH.alive=!!st.witch[3];
WITCH.dir=st.witch[4]<0?-1:1;WITCH.moving=!!st.witch[5];if(WITCH.moving)WITCH.walk+=.5;
WITCH.netX=WITCH.x;WITCH.netY=WITCH.y;WITCH.netAt=performance.now();
}
if(prevWitchAlive&&!WITCH.alive&&phase===2)
  feed(KING.alive?"🔮 魔女賽尼斯倒下了！反王失去黑魔法加持，全軍圍攻反王！"
                 :"🔮 反王倒下，魔女賽尼斯遁入黑暗消失了 — 打守護塔，王冠掉落後護送君主摸王冠！");
  if(Array.isArray(st.gm)&&typeof GM!=="undefined"){GM.netX=clamp(Number(st.gm[0])||GM.x,0,WORLD.w);GM.netY=clamp(Number(st.gm[1])||GM.y,0,WORLD.h);GM.netMoving=!!st.gm[2];GM.dir=st.gm[3]<0?-1:1;if(st.gm[4]&&st.gm[4]!==GM.bubble){GM.bubble=String(st.gm[4]).slice(0,40);GM.bubbleT=4.6;}if(GM.netX!=null&&Math.hypot(GM.netX-GM.x,GM.netY-GM.y)>900){GM.x=GM.netX;GM.y=GM.netY;}} /* GM位置同步（瞬移直接跟上） */
  crownHolder=(st.holder>=0&&st.holder<FACTIONS.length)?Math.floor(st.holder):-1;
  if(Array.isArray(st.tax)){castleTaxRate=clamp(Number(st.tax[0])||0,0,.2);castleTreasury=Math.max(0,Math.floor(Number(st.tax[1])||0));} /* 城堡稅收同步 */
  if(Array.isArray(st.taxTot))castleTaxTotal=numArr(st.taxTot,FACTIONS.length);
  if(typeof renderTaxPanel==="function")renderTaxPanel(); /* 稅率/金庫同步後即時更新稅收面板 */
  postSiege=(phase===2&&timeLeft<=POST_TIME);
  if(st.dual)applyDualPayload(st.dual); /* 房主陣營歸屬覆蓋本地推導，自由加入結果一致 */
  else if(postSiege&&!DUAL)DUAL=computeDualSides();
  if(postSiege){if(MERCENARIES.length)clearMercenaries();} /* 雙城兩城弓手警衛守城，不跟隨（自由加入陣營） */
  else if(crownHolder>=0)ensureMercenaries(crownHolder,false);
  else if(MERCENARIES.length)clearMercenaries();
  bigSiegeTriggered=!!st.big;siegeCarsSpawned=(phase===2&&!postSiege); /* 房主同步本輪攻城規模：一般攻城3分鐘兩台車、大攻城5分鐘四台車（攻城車由sc同步） */
  if(Array.isArray(st.hold))holdTime=FACTIONS.map(function(_,i){return Math.max(0,Number(st.hold[i])||0);});
  if(Array.isArray(st.cap))captures=numArr(st.cap,FACTIONS.length);
  if(Array.isArray(st.kills))kills=numArr(st.kills,FACTIONS.length);
  if(Array.isArray(st.mob))mobKills=numArr(st.mob,FACTIONS.length);
  netHumans=clamp(Math.floor(Number(st.humans)||1),1,TOTAL_UNITS);
  if(Array.isArray(st.roster))netRoster=st.roster.slice(0,TOTAL_UNITS).map(function(r){r=r||{};
    return{pub:String(r.pub||"").replace(/[^a-z0-9]/gi,"").slice(0,32),
      slot:clamp(Math.floor(Number(r.slot)||0),0,TOTAL_UNITS-1),
      name:String(r.name||"真人玩家").replace(/[<>&"']/g,"").slice(0,8)||"真人玩家",
      seq:Math.max(0,Math.floor(Number(r.seq)||0))};});
  if(joined&&st.state==="playing"&&Array.isArray(st.roster)){ /* 換盟後房主名單位置變了：接回新血盟位置 */
    var myPub3=netPubId(netSessionId),rosterSlot=-1;
    netRoster.forEach(function(r){if(r.pub===myPub3)rosterSlot=r.slot;});
    if(rosterSlot>=0&&rosterSlot<TOTAL_UNITS&&rosterSlot!==netSlot){
      netAdoptSlot(rosterSlot);
      feed("🛡️ 已以自選血盟「"+FACTIONS[player.faction].name+"」出戰（換掉該盟一個電腦位）");
    }
  }
  netLastStateAt=performance.now();
  var fsig=st.match+"|"+st.state+"|"+st.phase+"|"+st.timeLeft+"|"+st.settle;
  if(fsig!==netFrozenSig){netFrozenSig=fsig;netFrozenSince=Date.now();} /* 主機凍結偵測：權威時鐘不動=主機切背景/當機 */
  if(st.state==="settlement"){ /* 同步房主結算與下一輪倒數 */
    if(matchState!=="settlement"){
      matchState="settlement";lastWinner=st.winner;pendingClass=null;
      if(netJustJoined)netJustJoined=false;else countMyCareer(st.winner);
      if(joined){syncPhaseMusic();
        playTransition("settle","🏆 唯一一局結算",(lastWinner>=0?FACTIONS[lastWinner].name:"")+" 贏得亞丁城 — 下一輪即將自動開始，可重選職業","🏆");
        }
    }
    settleLeft=clamp(Number(st.settle)||0,0,SETTLE_TIME);
    showSettlement((st.winner>=0&&st.winner<FACTIONS.length)?Math.floor(st.winner):lastWinner);
  }else{
    netJustJoined=false;
    if(matchState==="settlement"){matchState="playing";if(winOpen==="winSettle"||winOpen==="winChain")hideWin();}
  }
  st.u.forEach(function(a,i){
    if(!a)return; /* 興趣管理：遠處角色本包未送，沿用上一包位置 */
    var u=units[i];if(!u)return;
    if(i===netSlot&&joined&&a[4]&&u.alive){ /* 伺服器位置校正：加入時接管電腦原位置；瞬移/加速被主機拉回（合法傳送有寬限） */
      var hx=clamp(Number(a[0])||u.x,0,WORLD.w),hy=clamp(Number(a[1])||u.y,0,WORLD.h);
      var hd=Math.hypot(hx-u.x,hy-u.y);
      if(hd>300&&(force||Date.now()>netTeleportGrace)){
        u.x=hx;u.y=hy;u.netTx=hx;u.netTy=hy;
        var pp2=iso(u.x,u.y);cam.x=pp2.x;cam.y=pp2.y;
      }else if(hd>150&&Date.now()>netTeleportGrace){u.x+=(hx-u.x)*.35;u.y+=(hy-u.y)*.35;}
    }
    if(i!==netSlot){ /* 插值＋速度預測：存目標與速度，每幀平滑移動（見 netInterpStep），不跳格不LAG */
      var nxS=clamp(Number(a[0])||u.x,0,WORLD.w),nyS=clamp(Number(a[1])||u.y,0,WORLD.h);
      var ddxS=nxS-u.x,ddyS=nyS-u.y,dtS=Math.max(.03,Math.min(.5,(performance.now()-netLastStateAt)/1000||.1));
      if(ddxS*ddxS+ddyS*ddyS>67600||!u.alive){u.x=nxS;u.y=nyS;u.netVx=0;u.netVy=0;}
      else if(u.netX!=null){var _nvx=clamp((nxS-u.netX)/dtS,-950,950),_nvy=clamp((nyS-u.netY)/dtS,-950,950);
        u.netVx=(u.netVx||0)*.55+_nvx*.45;u.netVy=(u.netVy||0)*.55+_nvy*.45;} /* 速度平滑：抖動不放大成瞬移 */
      u.netX=nxS;u.netY=nyS;u.netAt=performance.now();
    }
    var prevHpS=u.hp,newHpS=Number(a[2])||0;
    u.hp=newHpS;u.mp=Number(a[3])||0;u.alive=!!a[4];
    if(joined&&prevHpS>0&&newHpS<prevHpS-1)sfx(i===netSlot?"hurt":"hit",u.x,u.y,i===netSlot?1.2:.85); /* 連線端遠端命中/受傷音效 */
    if(a[5]!=null){u.level=clamp(Math.floor(Number(a[5])||1),1,MAX_LEVEL);u.xp=Math.max(0,Number(a[6])||0);} /* 等級同步（真人最高100級、電腦最高100級） */
    if(a[14]!=null)u.rebirth=clamp(Math.floor(Number(a[14])||0),0,MAX_REBIRTH); /* 同步轉數 */
    var prevGold=u.gold||0;
    if(a[15]!=null)u.gold=Math.max(0,Math.floor(Number(a[15])||0)); /* 同步金幣 */
    u.loop=0; /* 不再循環：舊房主送來的循環次數忽略 */
    if(typeof a[17]==="string")u.skills=a[17]?a[17].split(",").filter(function(id){return skillById(id);}):[];
    u.stealth=a[18]?Math.max(u.stealth||0,1.2):0; /* 同步暗影隱身 */
    if(a[19])u.poisonT=Math.max(u.poisonT||0,1.2); /* 同步中毒顯示 */
    if(a[20]&&i!==netSlot&&u.swing<=0)flowSwing(u,a[20]%10===2?"cast":a[20]%10===3?"skill":"atk",Math.floor(a[20]/10)%3); /* 同步連招/施法動作，客戶端也流暢 */
    u.fleeing=!!a[21]; /* 同步半血撤退狀態（💨標記） */
    if(a[22]!=null&&i!==netSlot)applyTitleCode(u,a[22]); /* 同步商城VVIP＋贊助VIP1~VIP10稱號 */
    if(i===netSlot&&joined&&u.gold>prevGold&&prevGold>0)
      addFloater(u.x,u.y,"🪙 +"+(u.gold-prevGold)+" 金幣（共 "+u.gold+"）","#ffd75e",15,30);
    u.human=!!a[7];
    if(i!==netSlot)u.name=String(a[8]||"").replace(/[<>&"'`]/g,"").slice(0,8)||u.name;
    u.dir=a[9]<0?-1:1;u.moving=!!a[10];
if(a[11]&&CLASSES[a[11]])u.cls=a[11];
var prevShared=u.sharedXpTotal||0,prevEqScore=u.equipScore||0;
u.sharedXpTotal=Math.max(prevShared,Math.floor(Number(a[12])||0));
if(i===netSlot&&joined&&u.sharedXpTotal>prevShared){ /* 房主同步的共享經驗增量 → 顯示提示 */
sharedXpPending+=u.sharedXpTotal-prevShared;sharedXpMobs++;
}
if(Array.isArray(a[13]))u.equip=decodeEquip(a[13]);
if(a[5]!=null||a[11]||Array.isArray(a[13])||i===netSlot)recalcStats(u); /* 只有等級/職業/裝備變了才重算，快包不浪費CPU */
if(i===netSlot&&joined&&(u.equipScore||0)>prevEqScore)
feed("🎁🔨 你自動撿起裝備（穿上更好的／重覆強化+1）："+equipDetailText(u)+"（攻擊+"+Math.round(u.equipAtk*100)+"%／防禦+"+Math.round(u.equipDef*100)+"%／生命+"+u.equipHp+"）");
  });
  if(player&&selectedClass!==player.cls&&!classPickedByUser){selectedClass=player.cls;selectedFaction=player.faction;refreshPlayerUI();} /* 親選職業不被房主同步覆蓋 */
  if(joined)saveProgress(false); /* 連線時把房主同步的等級/轉數節流存入本機 */
  if(typeof MAP!=="undefined"&&MAP.match!==matchNo){randomizeMap();if(isHuntPhase())spawnMonsters();} /* 🎲 客戶端跟房主同一局隨機地圖（種子=循環序號） */
  if(isHuntPhase()&&!dualActive()&&monsters.length!==(st.mn||st.m.length))spawnMonsters(); /* 打怪階段客戶端重生怪物跟房主對齊（雙城不刷怪） */
  if(phase===2&&!postSiege){monsters=[];bossRef=null;}
  if(Array.isArray(st.boss)&&bossRef){ /* 同步 BOSS 種類/名稱/血量上限 */
    var bIdx=clamp(Math.floor(Number(st.boss[0])||0),0,BOSS_TYPES.length-1),bt2=BOSS_TYPES[bIdx];
    bossIdx=bIdx;bossTimer=Math.max(0,Number(st.boss[1])||0);
    bossRef.type=bt2.type;bossRef.name=bt2.name;bossRef.lv=bt2.lv;
    bossRef.baseHp=bt2.hp;bossRef.baseDmg=bt2.dmg;bossRef.baseXp=bt2.xp;
    bossRef.maxHp=Math.round(bt2.hp*fieldHpScale()*WORLD_POWER);
    bossRef.dmg=Math.round(bt2.dmg*fieldDmgScale()*(1+(WORLD_POWER-1)*.85));bossRef.xp=Math.round(bt2.xp*fieldXpScale()*xpScale());bossRef.scale=bt2.scale;
    bossRef.speed=bt2.speed;bossRef.range=bt2.range;bossRef.cd=bt2.cd;bossRef.isMyth=true;
  }
  st.m.forEach(function(a,i){
    var m=monsters[i];if(!m)return;
    var mxS=clamp(Number(a[0])||m.x,0,WORLD.w),myS=clamp(Number(a[1])||m.y,0,WORLD.h);
    var mdxS=mxS-m.x,mdyS=myS-m.y;
    if(mdxS*mdxS+mdyS*mdyS>67600||!m.alive){m.x=mxS;m.y=myS;m.netVx=0;m.netVy=0;}
    else if(m.netX!=null){var dtM=Math.max(.03,Math.min(.5,(performance.now()-netLastStateAt)/1000||.1));
      m.netVx=(mxS-m.netX)/dtM;m.netVy=(myS-m.netY)/dtM;}
    m.netX=mxS;m.netY=myS;m.netAt=performance.now(); /* 怪物插值預測 */
    m.hp=Number(a[2])||0;m.alive=!!a[3];
  });
  st.g.forEach(function(a,i){
var g=WALL_GUARDS[i];if(!g||!a)return;
g.hp=Number(a[0])||0;g.alive=!!a[1];
if(a[2]!=null){g.x=clamp(Number(a[2])||g.x,0,WORLD.w);g.y=clamp(Number(a[3])||g.y,0,WORLD.h);}
});
if(Array.isArray(st.sc)&&st.sc.length){ /* 房主同步攻城車：一般攻城兩台、大攻城四台 */
  if(SIEGE_CARS.length<st.sc.length)spawnSiegeCars(st.sc.length);
  else if(SIEGE_CARS.length>st.sc.length)SIEGE_CARS.length=st.sc.length;
  st.sc.forEach(function(a,i){var car=SIEGE_CARS[i];if(!car||!a)return;
    car.netX=clamp(Number(a[0])||car.x,0,WORLD.w);car.netY=clamp(Number(a[1])||car.y,0,WORLD.h);
    if(Math.hypot(car.netX-car.x,car.netY-car.y)>700){car.x=car.netX;car.y=car.netY;}
    car.hp=clamp(Number(a[2])||0,0,car.maxHp);car.alive=!!a[3];});
}
if(Array.isArray(st.d))drops=st.d.map(function(a){
var it=decodeItem(a&&a[3]);if(!it)return null;
var dx2=clamp(Number(a[0])||0,0,WORLD.w),dy2=clamp(Number(a[1])||0,0,WORLD.h);
return{id:Math.round(dx2)*3+Math.round(dy2),x:dx2,y:dy2,item:it,
ownerFaction:clamp(Math.floor(Number(a[2])||0),0,FACTIONS.length-1),
t:0,life:45,claimedBy:null,claimT:0};
}).filter(Boolean);
  if(!prevPost&&postSiege&&phase===2){
syncPhaseMusic(); /* 攻城 → 雙城對戰：奪冠盟榮耀風、其他野外音樂 */
playTransition("post","⚔️ 攻城結束 · 雙城對戰3分鐘",DUAL?"北城亞丁城（"+dualSideNames(0)+"）對南城艾爾摩城（"+dualSideNames(1)+"）— 其他血盟自由加入北城／南城陣營，破城門打守護塔掉王冠！":"兩城互相打，其他血盟自由加入北城／南城陣營！","⚔️");
announce("⚔️ 攻城結束！雙城對戰 3 分鐘",DUAL?"北城·亞丁城（"+dualSideNames(0)+"）對南城·艾爾摩城（"+dualSideNames(1)+"）— 兩軍在亞丁城鎮交戰，破城門打守護塔掉王冠！":"兩城互相打，其他血盟自由加入陣營！");
}
  if(prevPhase===1&&phase===2){
syncPhaseMusic(); /* 野外 → 攻城音樂 */
playTransition("siege",(isBigSiege()?"🔥 大攻城開始！":"⚔️ 一般攻城開始！")+"敢來的都是勇者！",siegeScaleText()+"＋攻城結束後雙城對戰3分鐘（北城亞丁城對南城艾爾摩城、其他血盟自由加入北城／南城陣營）（電腦會自己打怪打人） — 外城左門或右門進攻、破內城唯一城門，打破中庭守護塔掉皇冠可奪，不需再殺君主","⚔️");
announce("🔥 敢來的都是勇者！攻城開始！","破外城左門或右門、破內城唯一城門，打破中庭守護塔掉皇冠可奪，不需再殺君主；之後再打破中庭守護塔掉皇冠即可易主，不需殺君主，亞丁城外城左右兩門、內城一門、兩城各八名弓手、八名城堡警衛守城！");
}
if(!prevGate&&gateBroken){feed("💥 外城門被攻破！衝進去打破內城門！");sfx("gateBreak",GATE.x,GATE.y,1.7);}
if(!prevInner&&innerBroken){feed("💥 內城門被攻破！衝進王座大廳打倒反王肯恩！");sfx("gateBreak",INNER_GATE.x,INNER_GATE.y,1.7);}
if(prevKingAlive&&!KING.alive){
announce("👑 反王肯恩倒下了！本輪不再復活！","全軍打破守護塔，皇冠掉落直接奪冠，拿到後再打破中庭守護塔掉皇冠即可易主，不需殺君主！");

}
if(!prevCrownDropped&&crownDropped&&crownHolder<0){
announce("🗼 守護塔倒下了！王冠掉落了！","王冠從守護塔頂掉落到王座 — 護送君主摸王冠第一次奪冠！");
feed("👑 皇冠已從守護塔掉落，打破守護塔的血盟直接奪冠！");sfx("gateBreak",GUARD_TOWER.x,GUARD_TOWER.y,1.7);
}
if(crownHolder>=0&&crownHolder!==prevHolder&&!postSiege){
playCrownMusic(); /* 攻城 → 奪冠音樂（只有奪冠血盟聽得到） */
expelNonChampionsFromCastle(crownHolder); /* 連線端同步清城：城內非奪冠盟全傳回盟屋／村莊（房主位置同步隨後校正） */
playTransition("crown","👑 "+FACTIONS[crownHolder].name+" 奪冠！","持冠血盟入主亞丁城守城，城內非奪冠血盟全部傳回村莊或盟屋 — 再打破中庭守護塔掉皇冠即可再奪冠，不需殺君主","👑");
announce(FACTIONS[crownHolder].name+" 奪得王冠！","持冠血盟入主亞丁城、在亞丁城裡重生、內城門自由進出；在城內的非奪冠血盟全部被傳回村莊或盟屋（有盟屋回盟屋、沒盟屋回自己村，城外留在原地），外城門、內城門修復；再打破中庭守護塔掉皇冠即可再奪冠，不需殺君主！");
}
  updateNetLabel();
  if(force||performance.now()-(netApplyState._hudAt||0)>350){netApplyState._hudAt=performance.now();updateHUD(true);} /* HUD節流：同步包不搶幀 */
}
function netApplyStateV2(st,force){
  if(st.seq!=null){if(!force&&st.seq<=netLastSeq)return;netLastSeq=st.seq;} /* 丟棄亂序舊封包 */
  var _arr=performance.now();
  if(netLastStateArrive){var _gap=_arr-netLastStateArrive;
    if(_gap>20&&_gap<900)netStateJitter=netStateJitter*.8+Math.abs(_gap-115)*.2;} /* 同步抖動量測 */
  netLastStateArrive=_arr;
  var u=st.u.map(function(a,i){
    if(!a)return null; /* 興趣管理遠處未送：沿用舊位置，不可讀null爆掉整包同步 */
    var slow=st.us?st.us[i]:null;
    return[a[0],a[1],a[2],a[3],a[4],slow?slow[0]:null,slow?slow[1]:null,a[10],
      slow?slow[2]:null,a[5],a[6],slow?slow[3]:null,slow?slow[4]:null,slow?slow[5]:null,
      slow?slow[6]:null,slow?slow[7]:null,slow?slow[8]:null,slow?slow[9]:null,a[7],a[8],a[9],a[11],slow?slow[10]:null];
  });
  var m=[];for(var i=0;i<(st.mn||0);i++)m.push([0,0,0,0]);
  (st.m||[]).forEach(function(a){if(a&&m[a[0]])m[a[0]]=[a[1],a[2],a[3],1];});
  var full={};for(var k in st)full[k]=st[k];
  full.u=u;full.m=m;
  netApplyState(full,force);
  netLastStateAt=performance.now();
}
function netInterpStep(dt){ /* 每幀插值：遠端角色/怪物向預測位置平滑移動，房主端真人輸入平滑靠攏 */
  if(netRole==="client"){
    var now=performance.now(),k=1-Math.exp(-dt*11);
    function move(o){
      if(!o||o.netX==null||!o.alive)return;
      var age=Math.min(clamp(.10+netStateJitter/1000,.10,.30),(now-(o.netAt||now))/1000); /* 抖動大外推久一點、抖動小更跟手 */
      var px=o.netX+(o.netVx||0)*age,py=o.netY+(o.netVy||0)*age;
      o.x+=(px-o.x)*k;o.y+=(py-o.y)*k;
      if(o.moving)o.walk+=dt*9;
    }
    units.forEach(function(u,i){if(i!==netSlot)move(u);});
    monsters.forEach(move);move(KING);move(WITCH);
  }else if(netRole==="host"){
    var k2=1-Math.exp(-dt*16);
    units.forEach(function(u){
      if(u.human&&!u.isPlayer&&u.netTx!=null&&u.alive){
        u.x+=(u.netTx-u.x)*k2;u.y+=(u.netTy-u.y)*k2;resolveWalls(u);
      }});
  }
}
function netClientOnData(msg){
  if(!msg||!msg.t)return;
  if(msg.t==="pong"){var _rtt=Math.min(900,Math.max(1,Date.now()-(msg.at||Date.now())));
    if(netPing&&_rtt>netPing*3+180)_rtt=Math.round(netPing*1.6+60); /* 單次爆P尖峰封頂，不拉爆平均延遲 */
    netJitter=netPing?Math.round(netJitter*.7+Math.abs(_rtt-netPing)*.3):0; /* 抖動 EMA */
    netPing=netPing?Math.round(netPing*.65+_rtt*.35):_rtt; /* ping EMA 不跳動 */
    updateNetLabel();return;}
  if(msg.t==="retry"){ /* 等待遞補輪到你：重新送出加入（任何時間中途加入別人的局） */
    netWaiting=false;
    netSend(netHello());
    return;}
  if(msg.t==="welcome"){
    netWelcomeAt=Date.now();
    netJustJoined=true;netMigrating=false; /* 中途加入目前這一輪（打怪/攻城/結算皆可） */
    if(msg.seq!=null)netMySeq=Math.max(0,Math.floor(Number(msg.seq)||0));
    if(Array.isArray(msg.roster))netRoster=msg.roster.slice(0,TOTAL_UNITS);
    netSessionId=netNewSessionId();netSend({t:"rotate",sid:netSessionId});
    netMatchId=msg.state?msg.state.mid:0;
    setupGame();
    netAdoptSlot(msg.slot);
    netWaiting=false;
    if(msg.state){if(msg.state.v===2)netApplyStateV2(msg.state,true);else netApplyState(msg.state,true);}
    running=true;paused=false;
    hideWin();
    $("hud").style.display="block";
    if(typeof syncNow==="function")syncNow("online"); /* 連線加入即跟卡片遊戲記錄同步 */
    feed("👥 已加入唯一一局："+FACTIONS[player.faction].name+" "+CLASSES[player.cls].name+"（換掉一個電腦位，"+(phase===1&&matchState!=="settlement"?"有玩家加入就從打怪時間開始，打怪3分鐘後接"+siegeScaleText(netHumans)+"（一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人）":matchState==="settlement"?"結算中，本局下一輪即將自動開始":postSiege?"重連接續攻城結束後雙城對戰階段":"重連接續攻城階段")+"）");
    updateNetLabel();
  }else if(msg.t==="state"){
    if(msg.v===2)netApplyStateV2(msg,false);else{netApplyState(msg,false);netLastStateAt=performance.now();}
  }else if(msg.t==="chat"){ /* 收到真人聊天（房主轉發） */
    var cf=(msg.faction>=0&&msg.faction<FACTIONS.length)?msg.faction:-1;
    var ctext2=String(msg.text||"").slice(0,80);
    chatLine("公頻","world",titleTagFrom(!!msg.vvip,msg.vip)+String(msg.name||"真人玩家").slice(0,8),
      cf>=0?FACTIONS[cf].color:null,ctext2,"world",true); /* 真人公頻優先顯示，所有人都看得到 */
    var sender=units.filter(function(o){return o.human&&o.name===msg.name;})[0];
    if(sender){sender.vipLv=Math.max(sender.vipLv||0,Math.max(0,Math.min(10,Math.floor(Number(msg.vip)||0))));
      sender.vvip=!!msg.vvip||sender.vvip;sender.vip=sender.vipLv>0;
      sender.bubble=ctext2.length>20?ctext2.slice(0,20)+"…":ctext2;sender.bubbleT=3.6;sender.bubbleKind="world";}
  }else if(msg.t==="full"){
    netWaiting=true; /* 不斷線：排隊等待遞補，有人離開自動中途加入 */
    feed("🌐 真人已滿 20/20，你排在等待遞補第 "+(msg.wait||1)+" 位 — 有人離開就自動中途加入，先看戰況不用重整");
    updateNetLabel();
  }
}
function netClientOnClose(){
  if(netRole!=="client")return;
  var rank=netMyRank(); /* 加入順序：1=下一位接管主機，其餘依序等接管者上線後重連 */
  netMigrateRank=rank;netMigrating=true;netMigrateAt=Date.now();
  netRole="solo";netConn=null;netHumans=1;netTries=0;
  try{if(netPeer)netPeer.destroy();}catch(e){}
  netPeer=null;
  units.forEach(function(u){if(u!==player&&(u.human||u.isPlayer)){u.isPlayer=false;u.human=false;u.netId=null;u.name=freshBotName(u);}}); /* 其他真人位先由電腦補回，你還在場上對局繼續 */
  netWaiting=false;netPing=0;
  var delay=(rank<=1?700:700+(rank-1)*3500)+Math.floor(Math.random()*(rank<=1?300:900)); /* 隨機抖動：所有人不同時重連塞車 */
  feed(rank<=1
    ?"🌐 「"+netServerName()+"」主機離線 — 你是下一位，自動接管伺服器主機中，其他真人將自動重連回原位置"
    :"🌐 「"+netServerName()+"」主機離線 — 依加入順序由下一位真人接管主機，你將在約 "+Math.ceil(delay/1000)+" 秒後自動重連回原位置，對局接續同一局");
  updateNetLabel("🌐 「"+netServerName()+"」主機離線，自動接管／重連中…");
  setTimeout(function(){
    if(!joined||netRole!=="solo"||netPeer)return;
    if(rank<=1)netStart(); /* 接管者：先搶主機身分（搶不到代表主機已回來，自動改連入） */
    else if(typeof Peer!=="undefined")netJoinHost(); /* 其他人：連入接管者，逾時才自己開線 */
    else netStart();
  },delay);
}
setInterval(function(){ /* 客戶端看門狗：主機沒訊號或權威時鐘凍結（切背景/當機）就啟動接管，不用重整 */
  if(netRole!=="client"||!joined||netWaiting||document.hidden)return;
  if(netLastStateAt&&performance.now()-netLastStateAt>15000){ /* 15秒沒訊號才接管：短暫卡頓/切一下視窗不誤判斷線 */
    feed("🌐 「"+netServerName()+"」主機無訊號 — 啟動自動接管／重連");
    netClientOnClose();return;
  }
  if(netFrozenSince&&Date.now()-netFrozenSince>25000){
    feed("🌐 「"+netServerName()+"」主機凍結（可能切到背景）— 啟動自動接管／重連");
    netClientOnClose();
  }
},1000);
document.addEventListener("visibilitychange",function(){
  if(!document.hidden){netLastStateAt=performance.now();netFrozenSince=Date.now();} /* 回到前景先給主機恢復時間，不誤判 */
});
 (function netSyncLoop(){ /* 房主同步：精簡封包可提高頻率（100/125/160ms）更跟手；切背景降頻但不斷線，中途加入照常 */
  var peers=netRole==="host"?Object.keys(netPeers).length:0;
  setTimeout(netSyncLoop,document.hidden?1000:(typeof QUALITY!=="undefined"&&QUALITY.fps<34)?200:peers<=2?100:peers<=5?125:160); /* 主機掉幀先降同步頻率保流暢 */
  if(netRole==="host"&&running)netBroadcast();
})();
setInterval(function(){if(netRole==="client"&&netConn&&netConn.open)netSend({t:"ping",at:Date.now(),ping:netPing,jitter:netJitter});},1500); /* 延遲/抖動測量＋回報主機做自適應同步 */
var netLastInput={x:0,y:0,t:0},netInputSeq=0;
setInterval(function(){ /* 客戶端送出移動操作：沒移動就不送（每500ms心跳一次） */
  if(netRole!=="client"||!running||!player)return;
  var nx=Math.round(player.x),ny=Math.round(player.y),now2=Date.now();
  if(Math.abs(nx-netLastInput.x)<3&&Math.abs(ny-netLastInput.y)<3&&now2-netLastInput.t<400)return; /* 微移不送，省頻寬不爆P */
  netLastInput={x:nx,y:ny,t:now2};
  netSend({t:"input",seq:++netInputSeq,x:nx,y:ny,face:Math.round(player.face*100)/100,dir:player.dir,moving:player.moving?1:0});
},60); /* 輸入60ms送出更跟手，沒移動不送（心跳約0.5秒） */
function netProbeServer(idx,done){ /* 探測單線：線上真人數/場次/階段/主機名，或尚無主機 */
  var info=netServerInfo[idx];
  if(info.state!=="online")info.state="checking";
  renderServerPick();
  netLoadPeer().then(function(){
    if(joined||netRole!=="solo"||document.hidden){if(done)done();return;}
    var pp;try{pp=new Peer(netPeerOpts());}catch(e){info.state="unknown";renderServerPick();if(done)done();return;}
    var finished=false,opened=false;
    function fin(state){
      if(finished)return;finished=true;
      try{pp.destroy();}catch(e){}
      if(state){info.state=state;info.at=Date.now();
        if(state==="empty"){info.humans=0;info.hostName="";
          if(idx===netServerIdx&&!joined)lobbyInfoText="";}}
      renderServerPick();if(done)done();
    }
    setTimeout(function(){fin(opened?"empty":"unknown");},5000);
    pp.on("open",function(){
      opened=true;
      var c;try{c=pp.connect(NET_SERVERS[idx].hostId,{reliable:true});}catch(e){fin("empty");return;}
      c.on("open",function(){try{c.send({t:"probe"});}catch(e){}});
      c.on("data",function(msg){
        if(msg&&msg.t==="info"){
          info.state="online";
          info.humans=clamp(Math.floor(Number(msg.humans)||1),1,TOTAL_UNITS);
          info.match=Math.max(1,Math.floor(Number(msg.match)||1));
          info.phase=msg.phase===2?2:1;
          info.holder=(msg.holder>=0&&msg.holder<FACTIONS.length)?Math.floor(msg.holder):-1;
          info.hostName=String(msg.hostName||"").replace(/[<>&"']/g,"").slice(0,8);
          info.at=Date.now();
          if(idx===netServerIdx&&!joined){
            lobbyInfoText="👥 上線人數：真人 "+info.humans+" 人";
            var el=$("connStatus");if(el)el.textContent="● "+lobbyInfoText;
          }
          fin(null);
        }
      });
      c.on("error",function(){fin("empty");});
    });
    pp.on("error",function(){fin(opened?"empty":"unknown");});
  }).catch(function(){info.state="unknown";renderServerPick();if(done)done();});
}
function netProbeAll(force){ /* 大廳探測唯一伺服器（只有一條連線不搶效能），結果顯示在伺服器面板 */
  if(joined||netRole!=="solo"||document.hidden||netProbing||window.__introOpen)return;
  netProbing=true;
  var idx=0;
  (function next(){
    if(idx>=NET_SERVERS.length||joined||netRole!=="solo"){netProbing=false;renderServerPick();return;}
    netProbeServer(idx++,next);
  })();
}
function netProbe(){if(typeof LAGGOV!=="undefined"&&LAGGOV.level>=1&&typeof joined!=="undefined"&&joined)return;netProbeAll(false);} /* 🚦防LAG：對局中暫停大廳探測連線 */
var serverRefreshBtn=$("serverRefresh");
if(serverRefreshBtn)serverRefreshBtn.addEventListener("click",function(){netProbeAll(true);});
setTimeout(function(){netProbeAll(true);},8000); /* 探測延後：先讓開場/進場不卡，之後照常顯示伺服器戰況 */
setInterval(netProbe,60000); /* 大廳探測每分鐘一次就夠，不一直開連線 */
/* ================= 🛡️ 線上GM：斷線重連守護 =================
   所有斷線情境自動處理、不用重整：斷網→電腦補位守護、恢復自動重連回原位；
   信令斷線→自動恢復不掉主機身分；連線半開失效→主動切換重連；
   配對死路（錯誤路徑沒排重試）→守護定時以退避＋抖動重試，尊重主機接管順序不搶位。 */
var gmRetryAt=0,gmBackoff=3000,gmSigRetryAt=0,gmOffline=false,gmLastFeedAt=0,gmFedReconnect=false;
function gmFeed(msg){var now=Date.now();if(now-gmLastFeedAt<4000)return;gmLastFeedAt=now;feed(msg);}
function gmStatusText(){
  if(navigator.onLine===false)return"網路中斷守護中（電腦補位、恢復自動重連回原位置）";
  if(!joined)return"守護中（進場後斷線自動重連回原位置、主機離線依序接管）";
  if(netMigrating)return"主機接管／重連中…（對局接續同一局）";
  if(netRole==="host")return"守護中（你是主機、信令斷線自動恢復、幽靈占位自動釋放）";
  if(netRole==="client")return"守護中（已連線"+(netPing?"、延遲"+netPing+"ms":"")+"、斷線自動重連回原位置、GM本人在場巡邏）";
  return"自動重連中…（優先回原位置，不用重整）";}
function gmKickReconnect(){ /* 網路恢復/回前景/頁面還原：立刻嘗試，不等定時器 */
  if(!joined)return;gmRetryAt=0;
  if(netPeer&&netPeer.disconnected&&!netPeer.destroyed){try{netPeer.reconnect();}catch(e){}}
  else if(netRole==="solo"&&!netPeer&&!netMigrating)netStart();}
addEventListener("online",function(){gmOffline=false;netLastStateAt=performance.now();netFrozenSince=Date.now();
  if(joined){feed("🛡️ 線上GM：網路已恢復，自動重連回原位置（不用重整）");gmKickReconnect();}
  else setTimeout(function(){if(typeof netProbeAll==="function")netProbeAll(true);},600);});
addEventListener("offline",function(){if(gmOffline)return;gmOffline=true;
  if(joined){feed("🛡️ 線上GM：網路中斷 — 電腦先補位守護你的位置，網路恢復自動重連回原位，進度先存本機");
    updateNetLabel("🌐 "+netServerName()+" · 網路中斷 · 線上GM守護中，恢復自動重連");}
  try{autoSaveAll("斷線",true);}catch(e){}});
addEventListener("pageshow",function(e){if(e.persisted){netLastStateAt=performance.now();netFrozenSince=Date.now();gmKickReconnect();}});
document.addEventListener("visibilitychange",function(){
  if(!document.hidden){netLastStateAt=performance.now();netFrozenSince=Date.now();gmKickReconnect();}});
setInterval(function(){ /* 線上GM守護巡邏：每2.5秒檢查一次連線健康 */
  if(netRole==="host"||netRole==="client"){gmBackoff=3000;gmFedReconnect=false;}
  if(!joined||navigator.onLine===false)return;
  var now=Date.now();
  if(netPeer&&netPeer.disconnected&&!netPeer.destroyed){
    netSigReconnect();return;} /* 信令退避恢復、不洗版：已連上的對局不受影響 */
  if(netRole==="client"&&netConn&&!netConn.open&&!netWaiting&&!document.hidden
     &&netLastStateAt&&performance.now()-netLastStateAt>6000){
    gmFeed("🛡️ 線上GM：連線已失效，自動重連回原位置");netClientOnClose();return;}
  if(netRole!=="solo"||netPeer)return;
  if(netMigrating&&now<netMigrateAt+700+Math.max(0,netMigrateRank-1)*3500+5000)return; /* 尊重接管順序，不搶主機 */
  if(now<gmRetryAt)return;
  gmRetryAt=now+gmBackoff+Math.random()*1200; /* 退避＋抖動：不塞車、不打爆信令 */
  gmBackoff=Math.min(20000,gmBackoff*1.6);
  if(!gmFedReconnect){gmFedReconnect=true;gmFeed("🛡️ 線上GM：自動重連「"+netServerName()+"」中，優先回原位置（電腦先補位、對局照常打）…");} /* 只提醒一次，不一直跳斷線訊息 */
  netStart();
},2500);
addEventListener("beforeunload",function(){
  try{if(netConn)netConn.close();}catch(e){}
  try{if(netPeer)netPeer.destroy();}catch(e){}
});


/* ================= 🛡️ 線上GM本人進場：巡邏守護亞丁 =================
   GM 不再只是系統訊息：金甲 GM 本人常駐戰場巡邏（主村→村莊→獵場→城門→王座），
   玩家在公頻喊「GM」或問問題，GM 會瞬移到身邊回覆並施放聖光祝福
   （周圍所有血盟一起補血＋BUFF，公平不偏袒）；真人半血撤退快撐不住時 GM 主動趕去救援，
   電腦卡住不動 GM 巡檢發現會把他送回村莊。連線時由主機同步 GM 位置給所有真人。 */
var GM={x:0,y:0,tx:0,ty:0,walk:0,face:Math.PI/2,dir:1,moving:false,bubble:"",bubbleT:0,
  think:0,idleT:0,patrolIdx:0,tipIdx:0,tipT:50,blessCd:0,askCd:{},netX:null,netY:null,netMoving:false,welcomed:false};
(function(){try{GM.x=MAIN_VILLAGE.x;GM.y=MAIN_VILLAGE.y+150;GM.tx=GM.x;GM.ty=GM.y;}catch(e){}})();
var GM_TIPS=[
 "殘血會跑：電腦血剩三分之一才逃跑、玩家半血自動撤退，邊跑邊補血，回到72%再戰，手動移動可接管。",
 "玩家最高100級、50級開始難練；電腦最高100級、50級開始難練；每輪全員1級重升，只有金幣一直存在，裝備與其他設施歸0。",
 "有任何問題在公頻喊「GM」，我會瞬移到你身邊回覆＋聖光祝福。",
 "按 K 開日週月任務一鍵領獎；B 商店只有抽獎箱；H 回捲瞬間滿血。",
 "連線品質已強化：自適應同步、抖動緩衝、斷線自動重連回原位置，不用重整。",
 "武器+7、防具+6起步，重覆裝備自動強化到+100，每升一級固定成功間隔一直變長、+7後失敗固定累積會爆掉。",
 "打破守護塔才掉皇冠，守護塔在中庭；再打破中庭守護塔掉皇冠即可再奪冠，不需殺君主。",
 "分級維修：小問題我在遊戲裡直接修好，大問題自動送後臺維修佇列，設定（O鍵）看得到巡檢狀態。"];
function gmSay(text,bubbleOnly){
  GM.bubble=text.length>24?text.slice(0,24)+"…":text;GM.bubbleT=4.6;
  if(bubbleOnly)return;
  chatLine("GM","sys","🛡️ 線上GM","#ffd75e",text,"sys");
  if(netRole==="host")netBroadcastChat({t:"chat",name:"🛡️ 線上GM",faction:-1,text:text,ch:"world"},null);
}
function gmTeleport(x,y,why){
  fx({type:"pillar",x:GM.x,y:GM.y,life:1.1,color:"#ffd75e"});
  GM.x=clamp(x,60,WORLD.w-60);GM.y=clamp(y,60,WORLD.h-60);GM.tx=GM.x;GM.ty=GM.y;GM.moving=false;
  fx({type:"pillar",x:GM.x,y:GM.y,life:1.4,color:"#ffd75e"});
  fx({type:"ring",x:GM.x,y:GM.y,r:110,life:.9,color:"#ffd75e"});
  burst(GM.x,GM.y,"#ffd75e",36,220,{vz:220,r:4.6});
  if(why)addFloater(GM.x,GM.y,why,"#ffd75e",16,52);
}
function gmBless(cx,cy,label){ /* 聖光祝福：範圍內所有血盟一起補（公平），不打人、不偏袒 */
  if(GM.blessCd>0)return false;
  GM.blessCd=18;
  fx({type:"ring",x:cx,y:cy,r:340,life:1.2,color:"#ffd75e"});
  fx({type:"pillar",x:cx,y:cy,life:1.6,color:"#fff3c4"});
  burst(cx,cy,"#ffd75e",52,300,{vz:260,r:5});
  var n=0;
  units.forEach(function(o){
    if(!o.alive||Math.hypot(o.x-cx,o.y-cy)>340)return;
    heal(o,Math.max(240,o.maxHp*.30));
    applyBuffDef(o,buffDefOf("buffDef"),8);applyBuffDef(o,buffDefOf("buffRegen"),10);
    applyBuffDef(o,buffDefOf("speedBuff"),6);n++;
  });
  if(n)feed("🛡️ 線上GM聖光祝福"+(label?"（"+label+"）":"")+"：周圍 "+n+" 名角色一起補血＋守護/再生/疾風 BUFF");
  return n>0;
}
function gmAnswer(text){
  var t=String(text||"").toLowerCase();
  if(/卡|lag|延遲|fps|頓/.test(t))return "連線與效能我盯著：自適應同步＋抖動緩衝已啟用，解析度固定不跳動，掉幀只收粒子/背景程式保流暢；若還卡，點視窗時背景會自動降幀，先保移動戰鬥。";
  if(/斷線|連線|重連|掉線|主機/.test(t))return "斷線不用重整：我會自動重連回你原位置，主機離線依加入順序接管，電腦先補位守護你的位置。";
  if(/半血|撤退|逃跑|會跑|回血/.test(t))return "殘血會跑：電腦血剩三分之一（33%）才逃跑，玩家血剩50%自動撤退，邊跑邊補血喝藥，回到72%再戰；手動移動隨時接管，H回捲瞬間滿血。";
  if(/轉生|1轉|一轉|循環|等級|200|滿級/.test(t))return "玩家最高100級、50級開始難練；電腦最高100級、50級開始難練；每輪全員1級重升，只有金幣一直存在，裝備與其他設施歸0。";
  if(/強化|裝備|\+100|武器|防具/.test(t))return "武器+7、防具+6起步；撿到重覆裝備自動強化到+100，每升一級固定成功間隔一直變長，+7後失敗固定累積會爆掉不掉級。每件武器裝備都附加固定能力值（不隨機）：武器=暴擊率/攻擊速度/移動速度、盔甲=閃避/魔力上限/移動速度、副手=閃避/暴擊率/魔力上限、飾品=魔力上限/暴擊率/攻擊速度；普通~優秀1條、稀有~史詩2條、傳說~神話3條，數值依品質固定2%/3%/5%/6%/7%/9%（魔力上限+20/+40/+60/+80/+95/+115），同部位同品質永遠一樣。";
  if(/盟屋|主村|亞丁/.test(t))return "主村連著主城一起隨機；只有主村能買盟屋，買了盟屋按回捲直接回主村，盟屋每輪歸0要用保留金幣重買。";
  if(/王冠|皇冠|守護塔|城門|奪冠/.test(t))return "城堡打掉重做：外城左側右側兩邊城門、內城一個城門、守護塔在中庭，打破中庭守護塔掉皇冠可奪，不需再殺君主，奪冠王族頭上金色大皇冠會旋轉；王座旁是反王與魔女守塔干擾；有玩家加入就從打怪時間開始，只有一般攻城兩台攻城車、有三名玩家變大攻城四台攻城車，分攻外城左門與右門。";
  if(/任務|簽到|成就|領獎/.test(t))return "按 K 開日週月任務，一鍵領取全部獎勵；每日簽到、成就稱號、排行榜都在裡面。";
  if(/vvip|vip|贊助|商城|公頻|稱號/.test(t))return "公頻所有人都看得到（真人訊息不會被電腦彈幕擠掉，等待遞補也收到）；在商城買神武得永久👑VVIP稱號；贊助創作者依累計符元從👑VIP1升級到VIP10（VIP等級難度增加十倍：累計10符元VIP1、累計500符元VIP10滿級，已取得的永久等級不降），稱號顯示在名牌、公頻與左上狀態。"+vipRewardTableText()+(vipRewardText()?"你目前"+vipRewardText():"")+"現在是六組隊伍、共30人，BUFF全隊共享。";
  if(/魔法|技能|商店|十階/.test(t))return "B開商店只有抽獎箱：金幣隨機抽裝備／技能書（魔法師一到十階、妖精/黑妖地水火風、王族騎士技能）／藥水／強化，抽不到神武；神武只有商城用現金買、永久保留，買商城得👑VVIP稱號。";
  if(/藥水/.test(t))return "每輪100瓶藥水，半血撤退時邊跑邊自動喝；商店可再買藥水包。";
  if(/建議|bug|異常|維修|問題|修/.test(t))return "收到，我是線上GM本人：小問題我直接在遊戲裡修好，大問題自動送後臺維修佇列（U鍵共創「問題回報」看得到，作者後臺修）；建議也按 U 提，熱門優先製作，有任何問題都可再喊我。";
  if(/gm|管理員|客服|幫助|help|怎麼玩/.test(t))return "我在場巡邏守護亞丁：喊我問題我會瞬移過來回覆＋聖光祝福；全自動戰鬥不用按鍵，半血自動撤退回血。";
  return null;
}
function gmOnChat(text,asker){ /* 玩家喊GM/提問：GM瞬移到身邊回覆＋祝福（每人冷卻45秒防洗版） */
  if(netRole==="client")return; /* 客戶端由主機的GM回應並廣播 */
  var ans=gmAnswer(text);
  if(!ans)return;
  var key=asker?(asker.name||asker.id):"me",now=Date.now();
  if(now-(GM.askCd[key]||0)<45000)return;
  GM.askCd[key]=now;
  setTimeout(function(){
    if(asker&&asker.alive)gmTeleport(asker.x+90,asker.y+40,"🛡️ 線上GM到場");
    gmSay((asker?"「"+asker.name+"」":"")+ans);
    if(asker&&asker.alive)gmBless(asker.x,asker.y,"回應玩家");
  },650);
}
function gmWelcome(){
  if(netRole==="client")return;
  if(player&&player.alive)gmTeleport(player.x+110,player.y+50,"🛡️ 線上GM到場");
  gmSay("歡迎來到亞丁！我是線上GM本人，常駐戰場巡邏守護——半血自動撤退回血、最高100級不再轉生循環；有問題公頻喊「GM」，我馬上到。");
  GM.welcomed=true;
}
function gmPatrolPoint(){
  var pts=[];
  if(phase===2){
    pts.push({x:GATE.x,y:GATE.y+240},{x:INNER_GATE.x,y:INNER_GATE.y+200},
      {x:THRONE.x-260,y:KING_HOME.y+90},{x:MAIN_VILLAGE.x,y:MAIN_VILLAGE.y+150});
  }else{
    pts.push({x:MAIN_VILLAGE.x,y:MAIN_VILLAGE.y+150});
    HUNT_ZONES.slice(0,6).forEach(function(z){pts.push({x:z.x,y:z.y});});
  }
  VILLAGES.forEach(function(v){pts.push({x:v.x,y:v.y+120});});
  GM.patrolIdx=(GM.patrolIdx+1)%pts.length;
  return pts[GM.patrolIdx];
}
function updateGM(dt){
  if(GM.bubbleT>0)GM.bubbleT-=dt;
  if(GM.blessCd>0)GM.blessCd-=dt;
  if(netRole==="client"){ /* 客戶端：跟隨主機同步的GM位置平滑移動 */
    if(GM.netX!=null){
      var k=1-Math.exp(-dt*7);
      GM.x+=(GM.netX-GM.x)*k;GM.y+=(GM.netY-GM.y)*k;
      GM.moving=!!GM.netMoving;
      if(GM.moving)GM.walk+=dt*9;
    }
    return;
  }
  GM.think-=dt;
  if(GM.think<=0){
    GM.think=1;
    /* 真人半血撤退快撐不住：GM主動趕去救援祝福 */
    var rescue=null;
    units.forEach(function(o){
      if(o.alive&&(o.isPlayer||o.human)&&o.fleeing&&o.hp<o.maxHp*.34&&!inSafe(o.x,o.y))rescue=o;
    });
    if(rescue&&GM.blessCd<=0){
      gmTeleport(rescue.x+90,rescue.y+40,"🛡️ GM救援");
      gmSay("「"+rescue.name+"」撐住！半血撤退我來掩護，聖光祝福補血，回到72%再戰！");
      gmBless(rescue.x,rescue.y,"救援撤退玩家");
      GM.idleT=4;
    }else if(GM.idleT<=0&&Math.hypot(GM.tx-GM.x,GM.ty-GM.y)<70){
      var pt=gmPatrolPoint();GM.tx=pt.x;GM.ty=pt.y;GM.idleT=rand(2.5,5);
    }
    /* 巡檢：電腦卡住不動（想去遠處卻原地不動12秒）送回村莊 */
    units.forEach(function(o){
      if(!o.alive||o.isPlayer||o.human||inSafe(o.x,o.y))return;
      if(o._gmX===undefined){o._gmX=o.x;o._gmY=o.y;o._gmT=0;return;}
      if(Math.hypot(o.x-o._gmX,o.y-o._gmY)>26){o._gmX=o.x;o._gmY=o.y;o._gmT=0;return;}
      o._gmT+=1;
      var wantFar=Math.hypot((o.tx||o.x)-o.x,(o.ty||o.y)-o.y)>320;
      if(o._gmT>=12&&wantFar&&!o.target&&!o.objTarget){
        var sp=FACTIONS[o.faction].spawn;
        o.x=sp.x+rand(-60,60);o.y=sp.y+rand(-40,40);o.vx=0;o.vy=0;o.fleeing=false;
        o._gmX=o.x;o._gmY=o.y;o._gmT=0;
        feed("🛡️ 線上GM巡檢："+FACTIONS[o.faction].name+"「"+o.name+"」卡住不動，已送回村莊重新出戰");
      }
    });
    if(joined){ /* 定期小提示（不洗版） */
      GM.tipT-=1;
      if(GM.tipT<=0){GM.tipT=80;gmSay(GM_TIPS[GM.tipIdx++%GM_TIPS.length]);}
    }
  }
  if(GM.idleT>0){GM.idleT-=dt;GM.moving=false;return;}
  var dx=GM.tx-GM.x,dy=GM.ty-GM.y,d=Math.hypot(dx,dy);
  if(d<26){GM.moving=false;return;}
  var spd=360; /* GM巡邏飛行：比所有職業快，穿牆巡視不參戰 */
  GM.x+=dx/d*Math.min(d,spd*dt);GM.y+=dy/d*Math.min(d,spd*dt);
  GM.face=Math.atan2(dy,dx);GM.dir=dx<0?-1:1;GM.moving=true;GM.walk+=dt*10;
}
function drawGM2D(now){ /* 2D備援畫面：金甲GM＋光圈＋名牌泡泡 */
  if(typeof GM==="undefined")return;
  var c=iso(GM.x,GM.y),bob=10+Math.sin(now*2.6)*3;
  groundEllipse(GM.x,GM.y,40+Math.sin(now*4)*4,null,"rgba(255,215,94,.9)",3.4);
  drawCharacter(ctx,{cls:"prince",faction:4,x:c.x,y:c.y-bob,s:1.3,flip:GM.dir<0,flash:false,bob:0,walk:GM.walk,moving:GM.moving,swing:0});
  ctx.font="900 15px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
  ctx.strokeStyle="rgba(0,0,0,.9)";ctx.lineWidth=3;
  ctx.strokeText("🛡️ 線上GM",c.x,c.y-150-bob);
  ctx.fillStyle="#ffd75e";ctx.fillText("🛡️ 線上GM",c.x,c.y-150-bob);
  if(GM.bubbleT>0&&GM.bubble){
    ctx.font="700 12.5px 'Noto Sans TC',sans-serif";
    var bw=Math.min(240,ctx.measureText(GM.bubble).width+20);
    ctx.fillStyle="rgba(12,10,14,.9)";rrPath(ctx,c.x-bw/2,c.y-182-bob,bw,22,10);ctx.fill();
    ctx.strokeStyle="#ffd75e";ctx.lineWidth=1.5;rrPath(ctx,c.x-bw/2,c.y-182-bob,bw,22,10);ctx.stroke();
    ctx.fillStyle="#fff7dd";ctx.fillText(GM.bubble,c.x,c.y-167-bob,bw-12);
  }
}

/* ================= 選單 ================= */
/* ===== 玩家自選血盟：大廳六支任選（先選血盟再選職業）、結算可換盟；選擇自動記住 ===== */
var factionBtns=[],repickFactionBtns=[];
function buildFactionPick(elId,arr){
  var box=$(elId);if(!box)return;
  FACTIONS.forEach(function(f,i){
    var b=document.createElement("button");
    b.type="button";b.className="factionBtn";b.setAttribute("aria-pressed","false");
    b.title="自選血盟：加入"+f.name+"，出生／重生／回捲回"+VILLAGES[i].name+"（"+f.side+"）";
    b.innerHTML='<i style="background:'+f.color+'"></i><span class="ftxt">'+f.icon+" "+f.name+'<span class="fvil">🏠 '+VILLAGES[i].name+"</span></span>";
    b.addEventListener("click",function(){pickFaction(i);});
    box.appendChild(b);arr.push(b);
  });
}
function syncFactionPickUI(){
  if(typeof factionBtns==="undefined"||!factionBtns)return;
  [factionBtns,repickFactionBtns].forEach(function(arr){
    arr.forEach(function(b,i){var on=i===selectedFaction;
      b.classList.toggle("sel",on);b.setAttribute("aria-pressed",on?"true":"false");});
  });
}
function pickFaction(i){ /* 自選血盟：立即生效並記住；結算時選＝下一輪換盟（連線同步給房主） */
  if(!(i>=0&&i<FACTIONS.length))return;
  selectedFaction=i;factionPickedByUser=true;
  try{GAME_SETTINGS.faction=i;}catch(e){}
  syncFactionPickUI();
  try{redrawClassCards();}catch(e){}
  try{renderLobby();}catch(e){}
  setTimeout(function(){try{autoSaveAll("設定",true);}catch(e){}},0); /* 存檔不卡選血盟點按 */
  if(joined&&matchState==="settlement"){
    feed("🛡️ 下一輪自選血盟："+FACTIONS[i].icon+" "+FACTIONS[i].name+"（🏠"+VILLAGES[i].name+"）— 再點職業立即進入，或等倒數結束自動以此血盟出戰");
    if(typeof netRole!=="undefined"&&netRole==="client")netSend({t:"repick",cls:pendingClass||selectedClass,faction:i});
  }
}
buildFactionPick("factionPick",factionBtns);
buildFactionPick("repickFactionPick",repickFactionBtns);
syncFactionPickUI();
var pick=$("classPick"),classCanvases={};
Object.keys(CLASSES).forEach(function(key){
  var c=CLASSES[key],b=document.createElement("button");
  b.type="button";b.className="classCard"+(key===selectedClass?" sel":"");
  b.innerHTML='<canvas width="104" height="124"></canvas><div class="cname">'+c.name+'</div>'+
    '<div class="role">'+c.role+'</div><p>'+c.desc+'</p>'+
    '<div class="stat">HP '+c.hp+' · 攻擊 '+c.dmg+' · 射程 '+c.range+(c.range>100?"（遠程）":"（近戰·貼身才打）")+(c.crit?' · 暴擊'+Math.round(c.crit*100)+'%':'')+(c.dodge?' · 閃避'+Math.round(c.dodge*100)+'%':'')+'<br>'+
    '自動技能：'+c.s1.name+' / '+c.s2.name+'</div>';
  var _lastPickAt=0;
  var pickJoin=function(){
    var _nowPick=Date.now();if(_nowPick-_lastPickAt<800)return;_lastPickAt=_nowPick; /* 放開＋click 只進場一次 */
    selectedClass=key;classPickedByUser=true;
    setTimeout(function(){try{autoSaveAll("設定",true);}catch(e){}},0); /* 存檔延到進場後，點職業立刻進場不卡、存檔失敗也不擋 */
    try{
      pick.querySelectorAll(".classCard").forEach(function(el){el.classList.remove("sel");});
      b.classList.add("sel");
      syncEnterBtn();
    }catch(e){}
    joinGame(); /* 修進場卡住：點職業直接進場，不先重建即將隱藏的大廳 */ /* 點選職業立即加入並從打怪時間開始；連線配對在背景進行，有真人對局房主也會重開回打怪同步全員 */
  };
  b.addEventListener("click",pickJoin);
  var _dx=0,_dy=0,_dt=0;
  b.addEventListener("pointerdown",function(e){_dx=e.clientX;_dy=e.clientY;_dt=Date.now();});
  b.addEventListener("pointerup",function(e){
    if(Date.now()-_dt<900&&Math.abs(e.clientX-_dx)<16&&Math.abs(e.clientY-_dy)<16)pickJoin();
  }); /* 觸控放開即進場，不等可能被吞掉的 click；滑動捲大廳不誤觸 */
  pick.appendChild(b);
  classCanvases[key]=b.querySelector("canvas");
});
function redrawClassCards(){
  var _ld=document.getElementById("classLoading");if(_ld)_ld.remove(); /* 職業卡片已就緒，收起載入提示 */
  Object.keys(classCanvases).forEach(function(key){
    var cv=classCanvases[key],sc=cv.getContext("2d");
    sc.clearRect(0,0,cv.width,cv.height);
    sc.fillStyle="rgba(0,0,0,.4)";
    sc.beginPath();sc.ellipse(52,116,30,8,0,0,7);sc.fill();
    drawCharacter(sc,{cls:key,faction:selectedFaction,x:52,y:121,s:.82,
      flip:false,flash:false,bob:0,walk:0,moving:false,swing:0});
  });
}
redrawClassCards();
var enterBtn=$("enterGameBtn");
function syncEnterBtn(){if(enterBtn)enterBtn.textContent="▶ 進入遊戲（"+CLASSES[selectedClass].name+"）";}
/* 選角色畫面不再有直接進場按鈕：點選角色卡片（選完角色）才正式進入遊戲 */
syncEnterBtn();
/* ===== 結算時重新選職業：選完直接進入下一輪，倒數結束沒選沿用上一輪 ===== */
var repickCanvases={},repickCards={};
Object.keys(CLASSES).forEach(function(key){
  var c=CLASSES[key],b=document.createElement("button");
  b.type="button";b.className="classCard";
  b.innerHTML='<canvas width="104" height="124"></canvas><div class="cname">'+c.icon+" "+c.name+'</div><div class="role">'+c.role+'</div>';
  b.addEventListener("click",function(){repickClass(key);});
  $("repickPick").appendChild(b);
  repickCanvases[key]=b.querySelector("canvas");repickCards[key]=b;
});
function repickClass(key){
  if(matchState!=="settlement")return;
  pendingClass=key;classPickedByUser=true;
  
  feed("🎭 已選「"+FACTIONS[selectedFaction].name+"」"+CLASSES[key].name+"，立即進入下一輪");
  if(netRole==="client"){ /* 請房主以自選血盟＋新職業立即開始下一輪 */
    netSend({t:"repick",cls:key,faction:selectedFaction});
    netSend({t:"restart"});
  }else startNextMatch(); /* 選完直接進入下一輪，不等倒數 */
}
function syncRepickUI(){
  var cur=pendingClass||selectedClass;
  Object.keys(repickCards).forEach(function(k){repickCards[k].classList.toggle("sel",k===cur);});
  var hint=$("repickHint");
  syncFactionPickUI();
  if(hint)hint.textContent=
    "先自選血盟（可換盟，目前："+FACTIONS[selectedFaction].icon+" "+FACTIONS[selectedFaction].name+"），再點任一職業立即以該血盟＋職業進入下一輪；不選職業則倒數結束自動以自選血盟＋上一輪角色「"+CLASSES[selectedClass].name+"」進入";
  if(repickDrawnFor!==matchNo){repickDrawnFor=matchNo;
    Object.keys(repickCanvases).forEach(function(key){
      var cv=repickCanvases[key],sc=cv.getContext("2d");
      sc.clearRect(0,0,cv.width,cv.height);
      sc.fillStyle="rgba(0,0,0,.4)";sc.beginPath();sc.ellipse(52,116,30,8,0,0,7);sc.fill();
      drawCharacter(sc,{cls:key,faction:player?player.faction:selectedFaction,x:52,y:121,s:.82,flip:false,flash:false,bob:0,walk:0,moving:false,swing:0});
    });
  }
}
/* ===== 直接出征：不用創房間，玩家自選血盟，空位由電腦補滿 ===== */
function playerSlotIndex(){
  var tc=teamComp(selectedFaction);
  for(var i=0;i<tc.length;i++)if(tc[i]===selectedClass)return i;
  return 1; /* 所選職業不在本組三人組成：換掉第二位，君主位保留給電腦 */
}
function renderLobby(){
  syncFactionPickUI();
  var af=$("assignedFaction");
  if(af)af.innerHTML='你自選的血盟：<b style="color:'+FACTIONS[selectedFaction].color+'">'+FACTIONS[selectedFaction].icon+' '+FACTIONS[selectedFaction].name+'</b> · 村莊：<b style="color:'+FACTIONS[selectedFaction].color+'">🏠 '+VILLAGES[selectedFaction].name+'</b>（出生／重生／回血，點上方血盟可改選）';
  var st=$("connStatus");
  if(st)st.textContent="👥 上線人數：真人 "+(joined?matchHumanCount():((netServerInfo[netServerIdx]&&netServerInfo[netServerIdx].state==="online")?netServerInfo[netServerIdx].humans:0))+" 人"; /* 只顯示上線人數 */
  updateLiveStatus();
  var cl=$("careerLine");
  if(joined&&player)playerSave=sanitizeProg(player);
  if(cl)cl.textContent="🌟 每輪 Lv.1 開始、最高100級封頂（不再有1轉和循環）· 🪙金幣 "+(playerSave.gold||0)+" · 📚已學技能 "+(playerSave.skills||[]).length+" 招 · 真人經驗/金幣 2 倍，只有金幣跨輪保留，技能/裝備每輪歸0並自動同步（🔄 不用同步碼，記錄自動同步在網站上，空間／網站／itch.io 同一份）· 血盟總金幣達8000自動買盟屋"+
    (myCareer.matches?("｜🏆 累計戰績：勝場 "+myCareer.wins+" · 奪冠 "+myCareer.captures+" · 擊殺 "+myCareer.kills+"（共 "+myCareer.matches+" 輪）"):"");
}
$("playerName").addEventListener("input",function(){renderLobby();
  clearTimeout(window._nameSaveT);window._nameSaveT=setTimeout(function(){autoSaveAll("設定",true);},800);}); /* 名稱自動存檔 */
renderLobby();

function boostJoinLevel(u){
  /* 全部一級開始：中途加入也從 Lv.1 上場，不補等級（只有金幣保留、裝備/技能每輪歸0） */
  u.level=1;u.xp=0;u.rebirth=0;u.loop=0;
  recalcStats(u);
  if(!u.alive){var f=FACTIONS[u.faction];u.x=f.spawn.x+rand(-76,76);u.y=f.spawn.y+rand(-46,46);}
  u.alive=true;u.respawn=0;u.hp=u.maxHp;u.mp=u.maxMp;
}
function joinGame(){
  if(joined){ /* 已進場但大廳還擋著（上次進場中途出錯）：再點一次直接關大廳進畫面，永遠不卡死 */
    try{hideWin();$("hud").style.display="block";paused=false;running=true;}catch(e){}
    return;
  }
  if(!CLASSES[selectedClass])selectedClass="prince"; /* 舊存檔/同步帶入無效職業時自動修正，不擋進場 */
  if(!(selectedFaction>=0&&selectedFaction<FACTIONS.length))selectedFaction=0;
  /* ♾️ 有玩家加入就從打怪時間開始：任何時間、任何階段（打怪／攻城／雙城對戰／結算，含凌晨後臺維修時段）
     點職業立即加入，整輪重開回打怪3分鐘（全員回村Lv.1、只留金幣與永久神武），不擋、不等。
     一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人；背景配對到已有真人對局時，房主收到新玩家加入也會重開回打怪並同步全員。 */
  var unit=null;
  function pick(f){return units.filter(function(u){return !u.isPlayer&&!u.human&&f(u);})[0]||null;}
  var wantFaction=selectedFaction;
  unit=pick(function(u){return u.faction===selectedFaction&&u.cls===selectedClass;})||
       pick(function(u){return u.faction===selectedFaction;}); /* 自選血盟優先：該盟沒有所選職業組成，就把該盟電腦位轉成所選職業，絕不改派別的血盟 */
  if(!unit){ /* 自選血盟兩個位置全被真人占了，才改加入其他血盟（下方會提示） */
    unit=pick(function(u){return u.cls===selectedClass;})||pick(function(){return true;});
    if(unit&&unit.cls!==selectedClass){unit.cls=selectedClass;recalcStats(unit);unit.hp=unit.maxHp;unit.mp=unit.maxMp;}
  }
  if(!unit){try{setupGame();}catch(e){} /* 對局資料異常時重建一場再找位置，不讓玩家進不去 */
    unit=pick(function(u){return u.cls===selectedClass;})||pick(function(){return true;});
    if(unit&&unit.cls!==selectedClass){unit.cls=selectedClass;try{recalcStats(unit);}catch(e){}}}
  if(!unit)return;
  joined=true;hasPlayed=true;window.__isJoined=true;window.__pendingJoin=false;
  if(typeof window.__ensure3D==="function")setTimeout(window.__ensure3D,1600); /* 先進畫面、HUD先出來，3D場景稍後空閒時在背景建，不卡進場那一下 */
  player=unit;unit.isPlayer=true;unit.human=true;unit.name=getPlayerName();
  unit.kills=0;unit.mobKills=0;unit.sharedXpTotal=0; /* 個人戰績與共享經驗從加入這一刻起算 */
  selectedFaction=unit.faction; /* 職業與血盟以使用者選擇為準，不被電腦位覆蓋 */
  if(unit.faction!==wantFaction)setTimeout(function(){feed("🛡️ 你自選的"+FACTIONS[wantFaction].name+"真人已滿（5/5），本次改加入"+FACTIONS[unit.faction].name+"；結算時可再自選血盟換盟");},600);
  if(unit.cls!==selectedClass){unit.cls=selectedClass;recalcStats(unit);}
  unit.level=1;unit.xp=0;unit.rebirth=0;unit.loop=0; /* 全部一級開始：下一輪循環等級消失重打 */
  unit.equip={weapon:null,armor:null,offhand:null,accessory:null}; /* 裝備消失：不繼承電腦位裝備、也不帶上一輪裝備 */
  unit.gold=playerSave.gold||0; /* 只有金幣跨輪保留 */
  unit.skills=[]; /* 有玩家加入就從打怪時間開始：技能/裝備一律歸0重打（永久神武除外） */
  playerSave={level:1,xp:0,rebirth:0,loop:0,gold:unit.gold,skills:[],equip:null};
  applyMyTitles(unit);restorePermWeapon(unit); /* 只有現金神武永久穿回；商城VVIP／贊助VIP等級稱號帶回 */
  recalcStats(unit);
  try{boostJoinLevel(unit);}catch(e){unit.alive=true;unit.hp=unit.maxHp;unit.mp=unit.maxMp;} /* 一級開始，滿血滿魔直接上場 */
  /* 有玩家加入就從打怪時間開始：整輪重開（結算/攻城/雙城對戰中加入也一樣，直接回打怪3:00） */
  if(restartRoundForJoin(getPlayerName()))unit=player; /* setupGame已重建單位：改指新玩家單位 */
  playerSaveMatch=matchNo;
  potions=potionStartCount();claimVipGifts(false); /* 加入給 100 瓶藥水＋VIP/VVIP專屬加瓶，未領禮包補發，從打怪時間開始 */
  paused=false;running=true;matchJoinedAt=Date.now();
  $("hud").style.display="block";
  hideWin(); /* 先離開大廳進畫面：連線/音樂/音效/公告都在背景慢慢來，任何一個出錯都不擋進場 */
  try{refreshPlayerUI();}catch(e){}
  window.__idleRun(function(){try{renderLobby();}catch(e){}},6000,0,"lobby-render"); /* 修進場卡住：大廳已隱藏，不在點按當下重建大廳DOM */
  try{var p=iso(player.x,player.y);cam.x=p.x;cam.y=p.y;}catch(e){}
  setTimeout(function(){try{netStart();}catch(e){}},2500); /* 修進場卡住：先進畫面能動，2.5秒後背景連線配對（PeerJS下載/連線不凍進場） */
  setTimeout(function(){try{if(typeof syncNow==="function")syncNow("online");}catch(e){}},9000); /* 雲端同步9秒後背景補，不跟3D/音樂/連線同時搶 */
  setTimeout(function(){try{syncPhaseMusic();}catch(e){}try{sfxInit();}catch(e){}},900); /* 依目前階段播音樂＋解鎖音效（進場畫面先出來） */
  var _joinFx=function(){  try{
    feed("🪟 視窗介面全回來（任務/地圖/血條/商店/魔法欄）＋🔍解析度固定不跳動（設定O鍵可改）＋⚡硬體加速關（同步呈現不閃爍）");
    feed("👥 已加入並從打怪時間開始（"+FACTIONS[player.faction].name+" "+CLASSES[player.cls].name+"，🪙金幣"+(player.gold||0)+"、🧪藥水"+potions+"瓶）：不用按鍵，角色自動打怪、圍攻BOSS、撿穿裝備、重覆強化到+100、二十格魔法與BUFF自動施放、半血撤退邊跑邊喝 — 打怪3分鐘後接"+siegeScaleText()+"（一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人），掛機看戰鬥即可；📜回捲不讀秒、🗺M世界地圖、🧸T變身卡");
    setTimeout(gmWelcome,1400); /* 🛡️ 線上GM本人到場迎接 */
  }catch(e){try{hideWin();}catch(e2){}} /* 公告出錯也確保已離開大廳 */
  try{updateHUD(true);}catch(e){}
  };
  setTimeout(_joinFx,450); /* 修進場卡住：先讓HUD與戰場畫面出來，歡迎提示450ms後再跑，不凍點職業那一下（打怪開始公告/過場已由restartRoundForJoin發出） */
}
window.__joinGameReady=function(){return false;}; /* 不提供自動進場：必須選完角色才正式進入遊戲 */
$("startBtn2").addEventListener("click",skipSettlement); /* 不按也會在倒數結束自動開始下一輪 */
/* 多人連線：打開頁面先還原世界進度並依真實時間追趕（電腦24H自動循環，沒真人也照打）；
   選職業任何時間加入換掉一個電腦位，有玩家加入就從打怪時間開始；一般攻城3分鐘、有三名玩家變大攻城5分鐘、電腦會自己打怪打人。 */
/* ===== 🛠 分級維修：小問題在遊戲裡修、大問題在後臺修 =====
   每 4 秒巡檢分流：
   ① 小問題（遊戲內即修、不中斷戰鬥）：角色/怪物位置與血魔異常、等級金幣異常、
      城門/守護塔狀態不一致、王冠持有者/稅率/金庫異常、計時 NaN、暫停卡住、
      粒子/特效/掉落爆量、畫布尺寸歸零、音效被系統暫停、陣亡復活計時卡住。
   ② 大問題（自動送後臺維修佇列）：同一小問題反覆修不好、程式錯誤反覆發生、
      主迴圈/繪圖反覆異常、人數異常持續、計時凍結、驅動反覆重置、省電畫質仍嚴重掉幀、
      UI 自動修復修不掉、素材載入失敗。維修單以「🛠️ 問題回報」簽名送進玩家共創
      後臺佇列（免費雲端中繼、作者查看修復）；離線先排隊、連上自動補送；
      同一問題以編號去重、不重複送單，改投一票表示又發生。 */
var gmFixCount=0;
var REPAIR={small:0,patrols:0,big:0,sent:0,queued:0,log:[],queue:[],sentKeys:{},
  errCount:{},fixStreak:{},lastFeedAt:0,processing:false,retryAt:0,
  _unitBad:0,_fpsBad:0,_uiBad:0,_playerBad:0,_tLeft:null,_tSince:0,_stepErr:0,_drawErr:0,_audioAt:0};
function repairCode(key){var h=0,i;key=String(key);
  for(i=0;i<key.length;i++)h=((h<<5)-h+key.charCodeAt(i))|0;
  return "R-"+(h>>>0).toString(36).toUpperCase().slice(-6);}
function repairLog(kind,text){
  REPAIR.log.unshift(new Date().toLocaleTimeString("zh-TW",{hour12:false})+" "+kind+" "+text);
  if(REPAIR.log.length>14)REPAIR.log.length=14;
  repairRender();}
function repairDiag(){
  var fps=(typeof PERF!=="undefined"&&PERF.frameEma)?Math.round(1000/Math.max(1,PERF.frameEma)):0;
  return "唯一一局·"+(matchState==="settlement"?"結算":postSiege?"雙城對戰":phase===1?"打怪":"攻城")+
    "·"+(joined?"已加入":"大廳")+"·連線"+(typeof netRole!=="undefined"?netRole:"solo")+
    "·人數"+units.length+"·FPS"+fps+"·畫質"+["高","中","低","省電"][QUALITY.tier]+
    "·GPU "+(typeof SYS!=="undefined"?SYS.gpu:"?")+"·"+(typeof SYS!=="undefined"?SYS.os+"/"+SYS.browser:"")+
    "·螢幕"+innerWidth+"×"+innerHeight;}
function repairStatusText(){
  var wait=REPAIR.queue.filter(function(r){return r.state!=="sent"&&r.state!=="already";}).length;
  return "🛠 分級維修：小問題在遊戲裡自動修（已巡檢 "+REPAIR.patrols+" 次、遊戲內修復 "+REPAIR.small+" 類次）"+
    "；大問題在後臺修（維修單 "+REPAIR.big+" 件：已送後臺佇列 "+REPAIR.sent+" 件"+
    (wait?"、待送 "+wait+" 件（離線排隊、連上自動補送）":"")+"）"+
    "\n巡檢範圍：角色/怪物/城門/守護塔/計時/粒子/畫布/音效小問題即修；反覆異常、程式錯誤、人數或計時凍結等大問題自動開維修單。";}
function repairRender(){
  var el=document.getElementById("repairStatus");
  if(el){var t=repairStatusText();if(el.textContent!==t)el.textContent=t;}
  var lg=document.getElementById("repairLog");
  if(lg){var lt=REPAIR.log.join("\n");if(lg.textContent!==lt)lg.textContent=lt;}}
function repairReportText(){
  return "🛠 攻城經典天堂（國際版）維修報告\n"+repairStatusText()+
    "\n診斷："+repairDiag()+
    "\n系統："+(typeof sysText==="function"?sysText():"")+
    "\n最近紀錄：\n"+(REPAIR.log.join("\n")||"（尚無異常）")+
    "\n後臺維修佇列在遊戲內 🤝 玩家共創「🛠️ 問題回報」（U 鍵）。";}
function repairEscalate(key,title,detail){ /* 大問題：開維修單送後臺佇列（去重＋限流） */
  if(REPAIR.sentKeys[key])return false;
  REPAIR.sentKeys[key]=1;REPAIR.big++;
  var rec={key:key,code:repairCode(key),title:title,detail:detail,at:Date.now(),state:"queued",tries:0};
  REPAIR.queue.push(rec);REPAIR.queued++;
  repairLog("🗂️ 後臺維修單","["+rec.code+"] "+title+"（排隊送出中）");
  if(joined&&typeof feed==="function")
    feed("🗂️ 大問題已開後臺維修單 ["+rec.code+"] "+title+" — 遊戲內先穩住繼續打，作者後臺修（U鍵共創「問題回報」看佇列）");
  repairProcessQueue();
  return true;}
function repairProcessQueue(){
  if(REPAIR.processing)return;
  if(joined&&typeof window.__bgBusy==="function"&&window.__bgBusy()){
    window.__idleRun(function(){repairProcessQueue();},10000,0,"repair-publish");return;} /* 修進場卡住：正卡時維修單不載程式庫/不連中繼，排空閒佇列後臺慢慢送 */
  var rec=null,i;
  for(i=0;i<REPAIR.queue.length;i++)
    if(REPAIR.queue[i].state==="queued"||REPAIR.queue[i].state==="retry"){rec=REPAIR.queue[i];break;}
  if(!rec){repairRender();return;}
  if(Date.now()<REPAIR.retryAt){setTimeout(repairProcessQueue,REPAIR.retryAt-Date.now()+500);return;}
  REPAIR.processing=true;rec.tries++;
  coEnsureLib().then(function(){
    if(!coIdentity())throw new Error("identity");
    try{coLoadLocal();}catch(e){}
    var exist=null;
    (coSugs||[]).forEach(function(sg){if(sg.title&&sg.title.indexOf(rec.code)>=0)exist=sg;});
    if(exist){ /* 後臺已有同一張維修單：不重複送，投一票表示又發生 */
      rec.state="already";REPAIR.sent++;
      repairLog("🗂️ 後臺已有維修單","["+rec.code+"] "+rec.title+"（已投一票表示又發生）");
      var v=coSign("vote",{ref:exist.id,on:1});
      try{coIngest(v);coRebuild();coSaveCache();}catch(e){}
      return coPublish(v);}
    var ev=coSign("sug",{cat:"bug",
      title:("【後臺維修 "+rec.code+"】"+rec.title).slice(0,60),
      body:(rec.detail+"｜自動維修系統開單：小問題已先在遊戲內修復/穩住，此為反覆或嚴重異常，請作者後臺修。診斷："+repairDiag()).slice(0,380),
      name:"自動維修系統"});
    try{coIngest(ev);coRebuild();coSaveCache();}catch(e){}
    return coPublish(ev).then(function(ok){
      rec.state=ok>0?"sent":"queued-backend"; /* 0=中繼連不上，已存本機待送佇列、連上自動補送 */
      if(ok>0)REPAIR.sent++;
      repairLog(ok>0?"✅ 已送後臺佇列":"○ 後臺待送",
        "["+rec.code+"] "+rec.title+(ok>0?"（作者可在共創「問題回報」查看）":"（離線排隊、連上自動補送）"));
      return ok;});
  }).catch(function(){ /* 連線程式庫載入失敗：本機保留維修單，稍後重試，不假裝已送出 */
    rec.state="retry";
    REPAIR.retryAt=Date.now()+Math.min(300000,30000*rec.tries);
    repairLog("○ 維修單待送","["+rec.code+"] "+rec.title+"（連線程式庫暫時載入不了，"+Math.round((REPAIR.retryAt-Date.now())/1000)+" 秒後自動重試；設定可複製報告）");
  }).then(function(){
    REPAIR.processing=false;repairRender();
    if(REPAIR.queue.some(function(r){return r.state==="queued";}))
      setTimeout(repairProcessQueue,15000); /* 多張維修單間隔送，不塞爆中繼 */
  });}
function repairNoteError(kind,msg,src){ /* 程式錯誤分級：偶發先遊戲內穩住，反覆發生才開後臺單 */
  msg=String(msg||"unknown").replace(/\s+/g," ").slice(0,140);
  if(/ResizeObserver loop|NotAllowedError|AbortError/.test(msg))return; /* 已知無害：版面觀察/自動播放被擋/主動取消 */
  var key=kind+":"+msg.replace(/\d+/g,"#");
  var n=(REPAIR.errCount[key]=(REPAIR.errCount[key]||0)+1);
  var netLike=/Failed to fetch|NetworkError|Load failed|network/i.test(msg);
  if(n===1)repairLog("🛠 遊戲內穩住",kind+"："+msg+"（偶發先略過、遊戲繼續，反覆發生自動送後臺）");
  if(n>=(netLike?8:2))
    repairEscalate("err:"+key,"程式錯誤反覆發生："+msg.slice(0,60),
      kind+" 已發生 "+n+" 次"+(src?"，來源 "+src:"")+"，訊息："+msg);}
addEventListener("error",function(e){
  try{
    var t=e&&e.target;
    if(t&&t!==window&&t.tagName&&/SCRIPT|IMG|AUDIO|LINK/.test(t.tagName)){
      var url=String(t.src||t.href||"").split("?")[0].split("/").pop();
      if(url)repairNoteError("素材載入失敗",t.tagName.toLowerCase()+" "+url,url);
      return;}
    if(e&&e.message&&!/chrome-extension|moz-extension/.test(String(e.filename||"")))
      repairNoteError("程式錯誤",e.message,
        e.filename?String(e.filename).split("?")[0].split("/").pop()+":"+(e.lineno||0):"");
  }catch(err){}},true);
addEventListener("unhandledrejection",function(e){
  try{var r=e&&e.reason;
    repairNoteError("非同步錯誤",(r&&(r.message||r.name))||String(r||"unknown"),"");
  }catch(err){}});
function repairSmall(){ /* 小問題：遊戲內即修，回傳本次修復類別 */
  var fixed=[];
  function mark(label){if(fixed.indexOf(label)<0)fixed.push(label);}
  (units||[]).forEach(function(u){
    if(!(u.faction>=0&&u.faction<FACTIONS.length)){u.faction=0;mark("角色血盟");}
    if(!isFinite(u.x)||!isFinite(u.y)){var sp=FACTIONS[u.faction].spawn;u.x=sp.x;u.y=sp.y;mark("角色位置");}
    else if(u.x<26||u.x>WORLD.w-26||u.y<26||u.y>WORLD.h-26){
      u.x=clamp(u.x,26,WORLD.w-26);u.y=clamp(u.y,26,WORLD.h-26);mark("角色出界");}
    if(!isFinite(u.maxHp)||u.maxHp<=0||!isFinite(u.maxMp)||u.maxMp<=0){
      try{recalcStats(u);}catch(e){u.maxHp=u.maxHp>0?u.maxHp:100;u.maxMp=u.maxMp>0?u.maxMp:50;}
      if(!isFinite(u.hp))u.hp=u.maxHp;if(!isFinite(u.mp))u.mp=u.maxMp;mark("角色血魔上限");}
    if(!isFinite(u.hp)){u.hp=u.alive?u.maxHp:0;mark("角色血量");}
    if(!isFinite(u.mp)){u.mp=u.maxMp;mark("角色魔力");}
    if(u.hp>u.maxHp){u.hp=u.maxHp;mark("角色血量超上限");}
    if(u.mp>u.maxMp){u.mp=u.maxMp;mark("角色魔力超上限");}
    if(u.alive&&u.hp<=0){u.hp=1;mark("角色血量");}
    if(!isFinite(u.level)||u.level<1||u.level>100){
      u.level=clamp(Math.round(u.level)||1,1,100);mark("角色等級");}
    if(!isFinite(u.gold)||u.gold<0){u.gold=0;mark("角色金幣");}
    if(!isFinite(u.respawn)||u.respawn<0||u.respawn>60){
      u.respawn=clamp(Number(u.respawn)||0,0,60);mark("復活計時");}
    if(!u.alive&&matchState==="playing"&&u.respawn<=0){u.respawn=3;mark("陣亡卡住");}
  });
  (monsters||[]).forEach(function(m){
    if(!isFinite(m.x)||!isFinite(m.y)||!isFinite(m.hp)){
      m.alive=false;m.hp=0;m.respawnT=Math.max(m.respawnT||0,3);mark("怪物狀態");}
    else if(m.alive&&m.hp<=0){m.alive=false;m.respawnT=m.isBoss?9999:9;mark("怪物死亡狀態");}
    else if(m.maxHp>0&&m.hp>m.maxHp){m.hp=m.maxHp;mark("怪物血量超上限");}
  });
  GATE_OBJS.concat(INNER_OBJS).forEach(function(o){
    if(!isFinite(o.hp)){o.hp=o.maxHp;o.broken=false;o.alive=true;syncGateState();mark(o.name);}
    else if(o.hp>o.maxHp){o.hp=o.maxHp;syncGateState();mark(o.name+"血量超上限");}
    else if(o.hp<=0&&!o.broken){o.hp=0;o.broken=true;o.alive=false;syncGateState();mark(o.name+"破門狀態");}
    else if(o.broken&&o.hp>0){o.hp=0;o.alive=false;syncGateState();mark(o.name+"破門狀態");}
  });
  if(!isFinite(towerHp)){towerHp=crownDropped?0:TOWER_MAX;mark("守護塔");}
  else if(towerHp>TOWER_MAX){towerHp=TOWER_MAX;mark("守護塔血量超上限");}
  else if(towerHp<=0&&!crownDropped){towerHp=0;crownDropped=true;mark("守護塔掉冠狀態");}
  if(!(crownHolder===-1||(crownHolder>=0&&crownHolder<FACTIONS.length))){
    crownHolder=-1;mark("王冠持有者");}
  if(CASTLE_TAX_RATES.indexOf(castleTaxRate)<0){castleTaxRate=.10;mark("城堡稅率");}
  if(!isFinite(castleTreasury)||castleTreasury<0){castleTreasury=0;mark("城堡金庫");}
  if(phase!==1&&phase!==2){phase=elapsed>=HUNT_TIME?2:1;mark("對局階段");}
  if(!isFinite(timeLeft)){ /* 計時 NaN 不歸零觸發誤結算：依已進行時間/階段估回 */
    timeLeft=isFinite(elapsed)?clamp(GAME_TIME-elapsed,1,MAX_GAME_TIME)
      :(phase===1?SIEGE_TIME+POST_TIME+HUNT_TIME/2:POST_TIME+SIEGE_TIME/2);
    mark("對局計時");}
  else if(timeLeft<0||timeLeft>MAX_GAME_TIME){timeLeft=clamp(timeLeft,0,MAX_GAME_TIME);mark("對局計時超界");}
  if(matchState==="settlement"&&(!isFinite(settleLeft)||settleLeft<0)){
    settleLeft=SETTLE_TIME;mark("結算倒數");}
  if(!isFinite(speed)||speed<1||speed>4){speed=1;mark("遊戲速度");}
  var _panelOpen=false;
  try{var _lp=document.getElementById("lwPanel"),_hp=document.getElementById("hnPanel"),_wm=document.getElementById("worldMap");
    _panelOpen=!!((_lp&&_lp.classList.contains("on"))||(_hp&&_hp.classList.contains("on"))||(_wm&&!_wm.hidden));}catch(e){}
  if(paused&&joined&&matchState==="playing"&&!winOpen&&!_panelOpen&&
     (typeof netRole==="undefined"||netRole!=="client")){paused=false;mark("暫停卡住");}
  [["particles",particles,220,120],["effects",effects,160,90],
   ["floaters",floaters,120,70],["projectiles",projectiles,320,200],
   ["drops",drops,320,220]].forEach(function(it){
    if(it[1]&&it[1].length>it[2]){it[1].length=it[3];mark(it[0]+"爆量清理");}});
  if(canvas&&innerWidth&&innerHeight&&(canvas.width<2||canvas.height<2)){
    try{resize();mark("畫布尺寸");}catch(e){}}
  if(joined&&!document.hidden&&typeof sfxCtx!=="undefined"&&sfxCtx&&
     sfxCtx.state==="suspended"&&Date.now()-REPAIR._audioAt>30000){
    REPAIR._audioAt=Date.now();
    try{var pr=sfxCtx.resume();if(pr&&pr.catch)pr.catch(function(){});
      mark("音效被系統暫停");}catch(e){}}
  return fixed;}
function repairPatrol(manual){
  REPAIR.patrols++;
  var fixed=[];
  try{fixed=repairSmall();}catch(e){repairNoteError("巡檢修復",e&&e.message,"repairSmall");}
  if(fixed.length){
    gmFixCount++;REPAIR.small+=fixed.length;
    repairLog("🛠 遊戲內修復",fixed.join("、")+"異常已自動修復，遊戲繼續");
    if(joined&&typeof feed==="function"&&(manual||Date.now()-REPAIR.lastFeedAt>45000)){
      REPAIR.lastFeedAt=Date.now();
      feed("🛡️ 線上GM小問題遊戲內修復："+fixed.slice(0,3).join("、")+"已自動修好，繼續打（第"+gmFixCount+"次巡檢修復）");}
  }else if(manual){
    repairLog("🛠 立即巡檢","未發現小問題，狀態正常");
    if(joined&&typeof feed==="function")feed("🛡️ 線上GM立即巡檢完成：小問題未發現，狀態正常");}
  /* 同一小問題反覆修不好（連續 6 次巡檢≈24 秒）→ 升級大問題送後臺 */
  var seen={};
  fixed.forEach(function(label){
    seen[label]=1;
    REPAIR.fixStreak[label]=(REPAIR.fixStreak[label]||0)+1;
    if(REPAIR.fixStreak[label]>=6)
      repairEscalate("repeat:"+label,"「"+label+"」反覆異常修不好",
        "遊戲內已連續修復 "+REPAIR.fixStreak[label]+" 次巡檢仍反覆發生，疑似根源問題，請作者後臺修。");
  });
  Object.keys(REPAIR.fixStreak).forEach(function(k){if(!seen[k])REPAIR.fixStreak[k]=0;});
  /* 大問題判定：主迴圈/繪圖反覆異常 */
  try{
    var se=(typeof loop!=="undefined"&&loop._stepErr)||0,de=(typeof loop!=="undefined"&&loop._drawErr)||0;
    if(se-REPAIR._stepErr>=15||se>=40)
      repairEscalate("loop-step","主迴圈反覆異常（已略過 "+se+" 幀）",
        "遊戲邏輯步進反覆出錯、靠略過異常幀維持不黑屏，請作者後臺查根源。");
    if(de-REPAIR._drawErr>=15||de>=40)
      repairEscalate("loop-draw","繪圖反覆異常（已退2D "+de+" 次）",
        "3D/2D 繪圖反覆出錯、靠退回 2D 維持不黑屏，請作者後臺查根源。");
    REPAIR._stepErr=se;REPAIR._drawErr=de;
  }catch(e){}
  /* 大問題判定：人數異常持續（只記錄開單，不重開對局打斷玩家） */
  if(matchState==="playing"&&units.length&&units.length!==TOTAL_UNITS){
    if(++REPAIR._unitBad>=3)
      repairEscalate("units-count","參戰人數異常："+units.length+"/"+TOTAL_UNITS,
        "六組每組五人共 30 人應恆定，實際 "+units.length+" 人持續 12 秒以上，遊戲內不重開對局，請作者後臺修。");
  }else REPAIR._unitBad=0;
  if(joined&&player&&units.indexOf(player)<0){
    if(++REPAIR._playerBad>=2)
      repairEscalate("player-missing","玩家角色不在參戰名單",
        "已加入但玩家角色不在 units 名單持續 8 秒以上，請作者後臺修。");
  }else REPAIR._playerBad=0;
  /* 大問題判定：計時凍結（非暫停/非維修/非背景卻不推進） */
  if(running&&!paused&&!document.hidden&&!MAINT.active&&matchState==="playing"){
    if(REPAIR._tLeft===null||Math.abs(timeLeft-REPAIR._tLeft)>.01){
      REPAIR._tLeft=timeLeft;REPAIR._tSince=Date.now();}
    else if(Date.now()-REPAIR._tSince>32000)
      repairEscalate("timer-frozen","對局計時凍結在 "+Math.round(timeLeft)+" 秒",
        "非暫停、非維修、非背景下計時 32 秒未推進，請作者後臺修。");
  }else{REPAIR._tLeft=null;REPAIR._tSince=Date.now();}
  /* 大問題判定：顯示驅動反覆重置 */
  if(typeof SYS!=="undefined"&&SYS.ctxLost>=3)
    repairEscalate("ctx-lost","顯示驅動反覆重置 "+SYS.ctxLost+" 次",
      "WebGL context 反覆遺失、已退 2D/降畫質穩住，GPU "+SYS.gpu+"，請作者後臺評估渲染負載。");
  /* 大問題判定：已降到省電畫質仍嚴重掉幀 */
  if(joined&&typeof PERF!=="undefined"&&PERF.frames>240&&PERF.frameEma>50&&QUALITY.tier>=3){
    if(++REPAIR._fpsBad>=3)
      repairEscalate("fps-low","省電畫質仍嚴重掉幀（Frame "+PERF.frameEma.toFixed(0)+"ms）",
        "已自動降至省電畫質仍持續掉幀，瓶頸 "+(typeof sysBottleneck==="function"?sysBottleneck():"?")+"，請作者後臺優化。");
  }else REPAIR._fpsBad=0;
  /* 大問題判定：UI 自動修復修不掉 */
  if(window.__UI_FIX&&window.__UI_FIX.remaining>0){
    if(++REPAIR._uiBad>=5)
      repairEscalate("ui-layout","UI 版面修不掉（剩 "+window.__UI_FIX.remaining+" 處）",
        "視窗 "+innerWidth+"×"+innerHeight+"，UI 自動測量修復後仍剩 "+
        ((window.__UI_FIX.rest||[]).join("、")||"版面異常")+"，請作者後臺修版面。");
  }else REPAIR._uiBad=0;
  if(REPAIR.queue.some(function(r){return r.state==="retry";}))repairProcessQueue();
  repairRender();
  return fixed;}
REPAIR.patrol=repairPatrol;REPAIR.escalate=repairEscalate;REPAIR.reportText=repairReportText;
REPAIR.text=function(short){
  var wait=REPAIR.queue.filter(function(r){return r.state!=="sent"&&r.state!=="already";}).length;
  if(short)return " · 🛠小修"+REPAIR.small+"/後臺"+REPAIR.big+(wait?"(待送"+wait+")":"");
  return " · 🛠 小問題遊戲內修 "+REPAIR.small+" 類次 · 大問題後臺單 "+REPAIR.big+" 件"+
    (wait?"（待送 "+wait+"）":"✓");};
window.__REPAIR=REPAIR;
setInterval(function(){ /* 🛠 後臺慢慢修：巡檢排空閒時段，不跟遊戲幀搶主執行緒（逾時3.5秒保證執行） */
  window.__idleRun(function(){try{repairPatrol(false);}catch(e){}},3500,0,"repair-patrol");},4000);
setTimeout(function(){window.__idleRun(function(){try{repairPatrol(false);}catch(e){}},3500,0,"repair-patrol");},1500);
document.addEventListener("visibilitychange",function(){
  if(!document.hidden){REPAIR._tLeft=null;REPAIR._tSince=Date.now();}});
addEventListener("online",function(){REPAIR.retryAt=0;repairProcessQueue();});
(function(){ /* 設定視窗：立即巡檢／後臺佇列／複製報告 */
  var nowBtn=document.getElementById("repairNowBtn"),
      qBtn=document.getElementById("repairQueueBtn"),
      cBtn=document.getElementById("repairCopyBtn");
  if(nowBtn)nowBtn.addEventListener("click",function(){
    repairPatrol(true);
    try{if(window.__UI_FIX)window.__UI_FIX.measure(true);}catch(e){}
    try{if(typeof sysCheck==="function")sysCheck();}catch(e){}
    repairRender();});
  if(qBtn)qBtn.addEventListener("click",function(){
    coFilter="bug";openCoCreate();
    try{coRenderChips();coRender();}catch(e){}});
  if(cBtn)cBtn.addEventListener("click",function(){
    var text=repairReportText();
    function done(){repairLog("📋 維修報告","已複製，可貼給作者後臺修");repairRender();}
    if(navigator.clipboard&&navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done).catch(function(){fallback();});
    else fallback();
    function fallback(){
      var ta=document.createElement("textarea");ta.value=text;
      ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);
      ta.select();try{if(document.execCommand("copy"))done();}catch(e){}
      document.body.removeChild(ta);}});
  repairRender();
})();
setupGame();running=true;paused=false;
restoreMatchLocal(); /* 本機保留的上一輪：接續同一局，不重開 */
setTimeout(function(){if(!window.__syncStarted)fetchMatchCloud();},25000); /* 修登入卡住：雲端拉取等按進入遊戲後（見 __onIntroClose），登入畫面不搶網路 */
var vilIso=iso(VILLAGES[selectedFaction].x,VILLAGES[selectedFaction].y-30);cam.x=vilIso.x;cam.y=vilIso.y;
renderLobby();renderServerPick();showWin("winWait");syncSettingBtns();updateHUD(true);updateLiveStatus();
MAINT.booted=true;maintTick(); /* 🛠️ 開機後啟用維修切換：開頁在維修中顯示倒數，06:00 自動循環下一輪 */
if(GAME_SETTINGS.questOpen===false)setLeftPanel("questTrack","questClose","questShow",false);
if(GAME_SETTINGS.barsOpen===false)setLeftPanel("playerBars","playerBarsClose","playerBarsShow",false);
autoSaveAll("開啟遊戲",false);autoAllowWakeLock(); /* 開啟即自動存檔一次＋自動允許防熄屏 */
setTimeout(function(){if(!window.__syncStarted){window.__syncStarted=true;syncInit();}},25000); /* 修登入卡住：同步等按進入遊戲後才開始，登入不載同步程式庫/不連中繼 */
window.__pendingJoin=false; /* 選完角色才正式進入遊戲：載入完成不自動進場，等玩家點選角色 */
