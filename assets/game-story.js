/* game-story.js：由 index.html 抽出並以 defer 載入，登入第一關先顯示、主程式隨後解析，避免黑屏。內容與抽出前逐字相同。 */

/* ================= 🦁 紅獅傳說劇情模式（14 章＋圖鑑） =================
   特羅斯王子復國記：每章短對白（改編原創對白）＋一個綁定攻城玩法的目標，
   讀完對白＋完成目標即解鎖下一章並領金幣獎勵；進度存本機、任務追蹤同步顯示。 */
(function(){
"use strict";
var WHO={"賽尼斯":"#e9d5ff","拉斯塔巴德":"#c084fc","阿頓":"#fcd34d","格蘭肯":"#fef08a","特羅斯":"#f87171","杜克德比":"#fca5a5","大汗王":"#fde68a","佳蒂莉":"#fda4af","傑羅亨":"#a78bfa","朱利安":"#bae6fd","班逖生":"#fbbf24","河汀":"#c4b5fd","喬":"#86efac","凱麗絲":"#f0abfc","旁白":"#b3a37e"};
var CH=[
{t:"紅髮獅子的血脈",cast:"杜克德比 · 大汗王 · 佳蒂莉 · 特羅斯",
 nar:"亞坦王國戰火連年，老國王大汗的兒子們相繼戰死沙場。危急之際，一名紅髮騎士橫空出世，結束了長久的戰爭。",
 lines:[["杜克德比","戰爭該結束了。我的劍，只為守護這片土地而揮。"],
 ["大汗王","紅髮的獅子啊，亞坦的未來，就交到你手上了。"],
 ["旁白","杜克德比迎娶佳蒂莉公主、繼承王位，卻在五年後病逝，留下年僅三歲的特羅斯王子。"],
 ["佳蒂莉","特羅斯，記住你父親的紅髮，也記住他的誓言。"],
 ["特羅斯","母后，我長大也要像父王一樣，守護大家！"]],
 obj:"選一個職業加入對局，踏上復國之路",kind:"join"},
{t:"反王登基",cast:"傑羅亨 · 佳蒂莉 · 班逖生 · 特羅斯",
 nar:"葬禮那天暴雨傾盆，杜克德比的堂弟傑羅亨來到城堡。年輕的王妃愛上了這名騎士，王位就此易主。",
 lines:[["傑羅亨","王座空著，總得有人坐。從今天起，亞坦由我來統治。"],
 ["佳蒂莉","特羅斯還小，求你讓他平安長大……"],
 ["傑羅亨","把他送出宮去，別讓我再看見他。"],
 ["旁白","母親忍痛將特羅斯託付給血盟騎士班逖生，藏進深山的農場。"],
 ["班逖生","王子，在我家安心住下。血盟三人，誓死護你周全。"]],
 obj:"野外練功：你的血盟擊殺 10 隻怪物",kind:"mob",need:10},
{t:"月亮騎士朱利安",cast:"朱利安 · 特羅斯 · 班逖生",
 nar:"特羅斯九歲那年，銀髮的精靈騎士朱利安來到農場，帶來魔法師河汀的警告——凶星當空，王子有難。",
 lines:[["朱利安","小王子，我是朱利安。河汀說，今年你會有血光之災。"],
 ["特羅斯","你的頭髮像月光一樣！你真的是騎士嗎？"],
 ["朱利安","是不是騎士，不看外表，看劍指向誰。"],
 ["班逖生","朱利安，你願意成為王子的守護騎士嗎？"],
 ["朱利安","我還沒決定。但若他死在十六歲前，我會很困擾。"]],
 obj:"提升實力：角色升到 Lv.15",kind:"level",need:15},
{t:"黑騎士團夜襲",cast:"班逖生 · 特羅斯 · 朱利安",
 nar:"那一夜，反王的黑騎士團突襲農場。班逖生一家以命相搏，只為護送王子逃出火海。",
 lines:[["班逖生","占遜、阿頓，帶王子走！記住，騎士的血誓一生只有一次！"],
 ["特羅斯","叔叔，不要！我們一起逃！"],
 ["班逖生","朱利安——求你，救救王子！我什麼都願意給你！"],
 ["朱利安","那麼，你的兒子就歸精靈族了。交易成立。"],
 ["旁白","班逖生一家幾乎全滅，唯有阿頓被精靈帶走。九歲的特羅斯，把這份恨刻進了心裡。"]],
 obj:"為班逖生一家報仇：你的血盟擊殺 3 名敵對玩家",kind:"pk",need:3},
{t:"河汀的洞窟",cast:"河汀 · 特羅斯 · 喬",
 nar:"朱利安把特羅斯送到血盟魔法師河汀的洞窟。河汀以血施法，讓王子在水鏡中看見了母親。",
 lines:[["河汀","王子，你的金色眼睛能看穿黑魔法，跟你母親一模一樣。"],
 ["特羅斯","母后……她還記得我嗎？"],
 ["喬","王子你好，我是喬，師父的徒弟！看我把鴿子變兔子！"],
 ["特羅斯","哇，真的變了！……等等，怎麼又變成雞了？"],
 ["喬","嘿嘿，失誤失誤。不過總有一天，我會成為大魔法師的！"]],
 obj:"向河汀學習：學會 1 個技能，或持有 500 金幣（點🛒商店購買）",kind:"learn"},
{t:"魔女凱麗絲",cast:"凱麗絲 · 河汀 · 喬",
 nar:"反王身邊的魔女凱麗絲盯上了河汀。兩名大魔法師隔空鬥法，河汀燃盡法力，只為送出最後的託付。",
 lines:[["凱麗絲","河汀，你活得夠久了。反王的天下，不需要你。"],
 ["河汀","凱麗絲，妳被愛情蒙蔽了雙眼……但我不會讓妳碰王子一根頭髮。"],
 ["凱麗絲","就憑你這副老骨頭？"],
 ["河汀","喬……帶王子走西邊峭壁，找蟾蜍像……金封印、銀封印……保護好他……"],
 ["喬","師父！師父你在哪裡？不要丟下我……"]],
 obj:"突圍黑騎士追兵：你的血盟本輪擊殺 30 隻怪物",kind:"mob",need:30},
{t:"蟾蜍像的封印劍",cast:"特羅斯 · 喬",
 nar:"峭壁盡頭的蟾蜍像中，藏著河汀留給王子的禮物——一把輕如羽毛、利可斷石的封印劍，與兩道封印卷軸。",
 lines:[["特羅斯","這把劍……好輕，卻感覺充滿力量。"],
 ["喬","劍柄的紋章和銀封印一模一樣！這一定是王子的劍！"],
 ["特羅斯","喬，我決定了。我要當王，連叔叔們的份一起活下去。"],
 ["喬","那我陪你！幸運的喬，保證你一路平安！"],
 ["特羅斯","以我的血起誓——我會變強，守護所有愛我的人！"]],
 obj:"取得趁手武器：穿上裝備並強化 +1（撿到重覆裝備自動強化）",kind:"enhance"},
{t:"聲音之島修練",cast:"喬 · 特羅斯 · 朱利安",
 nar:"金封印的地圖指向聲音之島，又名修練之島。星占說，帝王星被凶星壓制的六年，必須隱姓埋名、磨練自己。",
 lines:[["喬","特羅斯，島上的訓練好嚴格，你還撐得住嗎？"],
 ["特羅斯","撐不住也要撐。班逖生叔叔、河汀叔叔都在看著我。"],
 ["朱利安","不錯的眼神。看來，我該認真考慮效忠誰了。"],
 ["特羅斯","朱利安，等我奪回王位，你要當我的第一騎士！"],
 ["朱利安","呵，先活到那一天再說吧，小獅子。"]],
 obj:"修練有成：角色升到 Lv.40",kind:"level",need:40},
{t:"血盟三人再集結",cast:"朱利安 · 喬 · 特羅斯 · 傑羅亨 · 凱麗絲",
 nar:"六年過去，特羅斯長大成人。朱利安、喬與血盟的夥伴們集結在亞坦城外，復國之戰即將打響。",
 lines:[["朱利安","特羅斯，我決定了。我的劍，從今天起為你而揮。"],
 ["喬","我也學會新魔法了！這次保證不變雞！"],
 ["特羅斯","謝謝你們。父王的血盟、叔叔們的犧牲，今天一併討回來！"],
 ["傑羅亨","哼，野小子也敢來攻城？黑騎士團，給我迎戰！"],
 ["凱麗絲","我的王放心，有我在，天下還是你的。"]],
 obj:"復國之戰開打：進入攻城階段（打怪3分後一般攻城3分（有三名玩家變大攻城5分）、結束後雙城對戰3分（兩城互相打、其他血盟兩邊站隊））",kind:"siege"},
{t:"攻破外城門",cast:"特羅斯 · 朱利安 · 喬 · 傑羅亨",
 nar:"復國軍兵臨城下，亞坦城的外城門巍然聳立。特羅斯舉起封印劍，紅髮在風中飛揚。",
 lines:[["特羅斯","全軍聽令——攻破外城門，奪回我們的家！"],
 ["朱利安","弓箭手掩護！騎士團，跟我衝！"],
 ["喬","看我的火焰魔法！……咦，這次真的成功了！"],
 ["傑羅亨","不可能！那小子怎麼會有這種力量！"],
 ["特羅斯","這是血盟三人的力量，你永遠不會懂！"]],
 obj:"攻破外城門（攻城階段全力衝門）",kind:"gate"},
{t:"內城門與黑騎士團",cast:"凱麗絲 · 喬 · 朱利安 · 特羅斯 · 傑羅亨",
 nar:"外城門告破，內城門後就是王座大廳。黑騎士團死守最後一道防線，凱麗絲的黑魔法籠罩全城。",
 lines:[["凱麗絲","到此為止了，小王子。黑魔法會吞噬你們所有人！"],
 ["喬","凱麗絲，師父的仇，今天跟妳算清楚！"],
 ["朱利安","特羅斯，內城門交給我們，你只管往前！"],
 ["特羅斯","大家……活著跟我一起進王座大廳！"],
 ["傑羅亨","來吧，特羅斯。讓我看看紅髮獅子的兒子，有幾分本事！"]],
 obj:"攻破內城門，衝進王座大廳",kind:"inner"},
{t:"紅獅加冕",cast:"傑羅亨 · 特羅斯 · 朱利安 · 旁白",
 nar:"王座大廳中，反王傑羅亨親自守護王冠。特羅斯與他的決戰，決定亞坦的命運。",
 lines:[["傑羅亨","王位是我的！你不過是個被趕出宮的野孩子！"],
 ["特羅斯","王位從來不是搶來的，是守護人民的人才配坐！"],
 ["朱利安","特羅斯，就是現在！"],
 ["特羅斯","父王、班逖生叔叔、河汀叔叔——這一劍，為你們而揮！"],
 ["旁白","反王倒下，特羅斯戴上王冠。紅髮君主登基，亞坦迎來新的黎明。《紅獅傳說》完。"]],
 obj:"打破中庭守護塔掉皇冠可奪、不需再殺君主（你的血盟持有皇冠）",kind:"crown"},
{t:"拉斯塔巴德的暗影",cast:"特羅斯 · 朱利安 · 拉斯塔巴德 · 賽尼斯",
 nar:"加冕之夜，王座大廳的燭火無風自搖。反王雖倒，魔女賽尼斯卻遁入黑暗——她投靠了黑暗妖精的領袖拉斯塔巴德，暗影斥候正從森林深處湧向亞坦。",
 lines:[["賽尼斯","傑羅亨不過是枚棋子。真正的黑暗，才剛要降臨亞坦。"],
 ["拉斯塔巴德","紅髮的小君主，你的王冠……在黑暗中只會更耀眼，也更脆弱。"],
 ["朱利安","特羅斯，黑暗妖精的雙刀快如影。別被他們的斥候包圍。"],
 ["特羅斯","班逖生叔叔用命換來的和平，我不會讓任何人奪走！"],
 ["喬","師父說過，黑暗最怕的不是光，是不肯熄滅的心！"],
 ["特羅斯","全軍戒備——清剿暗影斥候，守護亞坦的黎明！"]],
 obj:"清剿拉斯塔巴德的暗影斥候（野外獵場「傲慢之塔周邊」一帶）：你的血盟本輪擊殺 30 隻怪物",kind:"mob",need:30},
{t:"傲慢之塔與魔女賽尼斯",cast:"特羅斯 · 賽尼斯 · 朱利安 · 喬 · 旁白",
 nar:"賽尼斯登上傲慢之塔，借塔中沉睡的龍之力與格蘭肯的禁忌知識，企圖扭轉敗局。特羅斯率血盟攻入王座大廳，必須先打倒守在王座旁的魔女，斷絕她的黑魔法。",
 lines:[["賽尼斯","傲慢之塔的知識、龍的怒火，都將為我所用！"],
 ["喬","她在借塔的力量治癒反王的殘魂！先打倒她，別讓她施法！"],
 ["朱利安","遠程集火賽尼斯！特羅斯，王座交給你了！"],
 ["特羅斯","賽尼斯，你玩弄人心、踐踏誓約——今天到此為止！"],
 ["賽尼斯","不……格蘭肯啊，為什麼……黑暗……也會輸給一滴血的誓約……"],
 ["旁白","魔女倒下，傲慢之塔的鐘聲響徹亞坦。紅獅的旗幟在晨光中升起，特羅斯的傳說，才正要開始。《紅獅傳說》新篇完。"]],
 obj:"傲慢之塔決戰：本輪打倒王座旁的魔女賽尼斯（先集火她，再打反王傑羅亨）",kind:"witch"}
];
/* 每章補充對白（世界觀擴充：血之誓約、肯恩、賽尼斯、拉斯塔巴德、傲慢之塔、格蘭肯、龍） */
var EXTRA=[
[["旁白","人們說，騎士的血之誓約一生只有一次——血流盡之前，誓言永不消散。"],["杜克德比","亞坦的人民，就是我的血盟。"]],
[["旁白","後人稱傑羅亨為反王，也有人直呼他的本名——肯恩。"],["佳蒂莉","我的孩子……願格蘭肯守護你。"]],
[["朱利安","精靈族不輕易效忠任何人。我的母親是月亮精靈，我的心卻比月光更冷。"],["特羅斯","那等我長大，一定要讓你的心熱起來！"]],
[["阿頓","特羅斯，快跑！別回頭——活下去，替我們看亞坦的春天！"],["旁白","那一夜之後，特羅斯再也沒有真正睡過一個好覺。"]],
[["河汀","血盟三人各守一方：騎士、魔法師、精靈……而你，是我們共同的誓約。"],["喬","王子，龍谷的紅菇有毒，藍莓也有毒，混在一起就沒毒了喔！"]],
[["凱麗絲","賽尼斯那丫頭……哼，反王身邊的黑魔法師，可不只我一個。"],["河汀","黑魔法吞噬人心，凱麗絲，妳遲早會被它吞噬。"]],
[["喬","金封印是地圖，銀封印是王子的命運——師父把一切都算好了。"],["特羅斯","這把劍，就叫它「紅獅之誓」吧。"]],
[["旁白","聲音之島的風，會把修練者的名字吹向大海，也吹回亞坦。"],["朱利安","六年……帝王星的光芒，正在一點一點回來。"]],
[["特羅斯","血盟不是血緣，是願意為彼此流血的人。"],["喬","傲慢之塔和拉斯塔巴德的暗影都在蠢蠢欲動，我們得速戰速決！"]],
[["朱利安","城牆再高，也擋不住回家的心。"],["特羅斯","父王，你看見了嗎？紅獅回來了！"]],
[["凱麗絲","賽尼斯，替我看著王座……別讓那小子碰到王冠！"],["特羅斯","黑魔法再強，也強不過大家的誓約！"]],
[["旁白","然而王座旁的燭火忽然搖曳——魔女賽尼斯的身影，消失在黑暗之中。"],["特羅斯","還沒結束。亞坦的和平，我會守到底。"]]
];
CH.forEach(function(c,i){if(EXTRA[i])c.lines=c.lines.concat(EXTRA[i]);});
/* 人物圖鑑與世界觀圖鑑（改編整理，非原文抄錄） */
var PEOPLE=[
["特羅斯","🦁 紅獅王子 · 亞坦君主","#f87171","紅髮獅子杜克德比之子，金色眼睛繼承自母親佳蒂莉。三歲喪父、幼年流亡，在血盟騎士的守護下長大，以血立誓奪回王位、守護人民。"],
["杜克德比","👑 紅髮的獅子 · 先王","#fca5a5","結束亞坦長久戰爭的傳奇騎士，被大汗王收為義子、迎娶佳蒂莉公主繼承王位。血盟三人誓死效忠的君主，特羅斯的父親。"],
["佳蒂莉","🌸 王妃 · 特羅斯之母","#fda4af","大汗王之女，年少守寡後愛上傑羅亨。為保護年幼的特羅斯，忍痛將他託付給血盟騎士藏匿深山。"],
["傑羅亨（肯恩）","⚫ 反王 · 篡位者","#a78bfa","杜克德比的堂弟，趁先王病逝奪取王位，後人稱反王、黑王。派出黑騎士團追殺特羅斯，是復國之戰的最終敵人，守在王座之下。"],
["朱利安","🌙 月亮騎士 · 精靈騎士","#bae6fd","人與月亮精靈的混血，銀髮美貌、心如月光冰冷。起初不肯效忠任何人，最終被特羅斯的誓約打動，成為他的第一騎士。"],
["班逖生","🛡 義理騎士 · 血盟三人","#fbbf24","收留幼年特羅斯的血盟騎士。黑騎士團夜襲時以全家性命換取王子逃生，用生命詮釋騎士的血之誓約。"],
["河汀","🔮 大魔法師 · 血盟三人","#c4b5fd","活了兩百年的血盟魔法師，以占星預見凶星之災。與魔女凱麗絲鬥法燃盡法力，死前留下封印劍與兩道封印託付喬。"],
["喬","🍀 幸運的魔法學徒","#86efac","河汀的徒弟，天生幸運卻常把咒語念錯（鴿子變兔子再變雞）。陪特羅斯前往聲音之島修練，是王子最忠實的夥伴。"],
["凱麗絲","🪄 魔女 · 反王的黑魔法師","#f0abfc","深愛反王的黑魔法師，隔空鬥法重創河汀。她的黑魔法籠罩亞坦城，是血盟攻城路上的一大阻礙。"],
["賽尼斯","🔮 魔女 · 王座旁的黑魔法師","#e9d5ff","站在王座旁幫助反王的魔女，以黑魔法治癒反王、詛咒闖入者。反王倒下後遁入黑暗，投靠拉斯塔巴德，登傲慢之塔企圖反撲——先集火打倒她！"],
["拉斯塔巴德","🗡 黑暗妖精領袖","#c084fc","黑暗妖精一族的領袖，雙刀如影、行蹤詭秘。賽尼斯遁走後投靠的暗影勢力，其斥候正威脅著剛迎來黎明的亞坦。"],
["阿頓","🏹 班逖生之子","#fcd34d","比特羅斯大一歲的玩伴，黑騎士團夜襲中因父親與精靈的交易獲救，被精靈族帶走，命運成謎。"]];
var WORLD_LORE=[
["亞坦王國","🏰 消失在歷史中的王國","白魔法與黑魔法盛行的時代，龍、騎士、魔法師與精靈共存的亞丁大陸上，曾有一個王國——亞坦。特羅斯的復國之戰，就是要奪回它。"],
["血之誓約","🩸 騎士一生一次的誓言","酒的誓約酒醒就消失，水的誓約乾枯就不存在；唯有血的誓約，要等全身的血流盡才會破解。血盟三人以此誓守護王族遺孤。"],
["血盟三人","⚔️ 守護王子的五名騎士","杜克德比的血盟兄弟：義理騎士班逖生、大魔法師河汀等人，為保護特羅斯相繼犧牲。他們的犧牲，是王子變強的理由。"],
["聲音之島","🏝 修練之島","金封印地圖所指的島嶼。星占說帝王星被凶星壓制的六年必須隱姓埋名，特羅斯與喬在此修練，等待命運之星集結。"],
["黑暗妖精與拉斯塔巴德","🌑 暗影一族","雙刀、毒刃、暗影隱身——黑暗妖精以高速與暴擊聞名。領袖拉斯塔巴德的勢力在森林深處擴張，與賽尼斯結盟威脅亞坦。"],
["傲慢之塔","🗼 禁忌知識之塔","矗立亞丁大陸的巨塔，傳說塔中藏著格蘭肯的禁忌知識與沉睡的龍之力。賽尼斯登塔借力，是紅獅傳說新篇的決戰之地；遊戲野外也有「傲慢之塔周邊」獵場可前往清剿暗影斥候。"],
["格蘭肯","✨ 亞丁大陸的主神","人們信仰的創造之神，王妃為王子祈禱時呼喚的名字。傲慢之塔的禁忌知識據說與格蘭肯有關，覬覦者往往付出代價。"],
["龍","🐉 安塔瑞斯與龍谷","龍谷深處棲息著巨龍，世界王安塔瑞斯更是亞丁大陸的噩夢。喬常去龍谷採紅菇卻從沒見過龍——幸運的人，連龍都躲著他。"],
["奇岩城與王冠","👑 攻城戰的中心","王座大廳中央的王冠是亞坦王權的象徵。打破外城門與內城門、打倒王座旁的反王與魔女賽尼斯，唯有君主摸到王冠才能奪冠稱王。"]];
var KEY="redLionStoryV1";
var st={cur:0,done:[],read:[]};
try{var raw=localStorage.getItem(KEY);if(raw){var d=JSON.parse(raw);
  if(d&&typeof d==="object"){st.cur=Math.max(0,Math.min(CH.length,Math.floor(d.cur)||0));
    st.done=Array.isArray(d.done)?d.done.slice(0,CH.length):[];
    st.read=Array.isArray(d.read)?d.read.slice(0,CH.length):[];}}}catch(e){}
var view=Math.min(st.cur,CH.length-1),lineShown=0,storyReturn="winWait",storyTab="ch";
var autoRead=false,autoTimer=null; /* 連續閱讀：自動逐句、章末自動接下一章 */
function save(){try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}}
function el(id){return document.getElementById(id);}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function myLevel(){var lv=1,rb=0;
  if(typeof player!=="undefined"&&player){lv=player.level||1;rb=player.rebirth||0;}
  else if(typeof playerSave!=="undefined"&&playerSave){lv=playerSave.level||1;rb=playerSave.rebirth||0;}
  return rb>0?200:lv;}
function objState(i){ /* 回傳 {met, prog} */
  var c=CH[i],inGame=(typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player);
  switch(c.kind){
    case "join":return{met:!!inGame,prog:inGame?"已加入對局":"尚未加入（選職業出戰）"};
    case "mob":var m=inGame?mobKills[player.faction]||0:0;return{met:m>=c.need,prog:"血盟擊殺怪物 "+m+" / "+c.need};
    case "pk":var k=inGame?kills[player.faction]||0:0;return{met:k>=c.need,prog:"血盟擊殺敵對玩家 "+k+" / "+c.need};
    case "level":var lv=myLevel();return{met:lv>=c.need,prog:"目前 Lv."+lv+" / Lv."+c.need};
    case "learn":var sk=inGame?(player.skills||[]).length:((typeof playerSave!=="undefined"&&playerSave.skills)||[]).length;
      var gd=inGame?(player.gold||0):((typeof playerSave!=="undefined"&&playerSave.gold)||0);
      return{met:sk>=1||gd>=500,prog:"已學技能 "+sk+" 個 · 金幣 "+gd+" / 500"};
    case "enhance":var best=0;
      if(inGame&&player.equip)["weapon","armor","offhand","accessory"].forEach(function(s2){var it=player.equip[s2];if(it)best=Math.max(best,it.enhance||0);});
      return{met:best>=1,prog:"目前最高裝備強化 +"+best+" / +1"};
    case "siege":return{met:!!(inGame&&phase===2),prog:inGame?(phase===2?"攻城階段進行中！":"野外階段，攻城即將開始"):"尚未加入對局"};
    case "gate":return{met:!!(inGame&&gateBroken),prog:gateBroken?"外城門已攻破！":"外城門尚未攻破"};
    case "inner":return{met:!!(inGame&&innerBroken),prog:innerBroken?"內城門已攻破！":"內城門尚未攻破"};
    case "witch":var wd=!!(inGame&&typeof WITCH!=="undefined"&&WITCH.deadThisMatch);
      return{met:wd,prog:wd?"魔女賽尼斯已被打倒！":(typeof WITCH!=="undefined"&&WITCH.alive?"賽尼斯在王座旁幫助反王，先集火她！":"賽尼斯已遁走，本輪先打反王、下一輪再戰魔女")};
    case "crown":var mine=!!(inGame&&crownHolder===player.faction);
      return{met:mine,prog:mine?"你的血盟持有王冠！":(typeof KING!=="undefined"&&!KING.alive?"反王已倒下，快打守護塔讓王冠掉落！":"反王傑羅亨守在王座下")};
  }
  return{met:false,prog:""};
}
function questLine(){
  if(st.cur>=CH.length)return "🦁 紅獅傳說 14 章全破 · 紅獅加冕、魔女敗退 👑";
  var c=CH[st.cur],o=objState(st.cur);
  return "🦁 紅獅傳說 第"+(st.cur+1)+"章《"+c.t+"》："+c.obj+"（"+o.prog+"）"+(st.read[st.cur]?"":" · 按 L 讀對白");
}
function renderCodex(){
  var box=el("storyCodex");if(!box)return;
  var people=storyTab==="people",data=people?PEOPLE:WORLD_LORE;
  var h='<div class="storyCodexIntro">'+(people?
    "🦁 <b>人物圖鑑</b>：紅獅傳說的主要人物——流亡的特羅斯王子、守護他的血盟騎士、篡位的反王傑羅亨（肯恩），以及魔女賽尼斯與黑暗妖精拉斯塔巴德。":
    "🌍 <b>世界觀圖鑑</b>：亞坦王國、血之誓約、聲音之島、黑暗妖精、傲慢之塔、格蘭肯與龍——改編自申一淑《天堂》原作世界觀，整理為遊戲內圖鑑。")+"</div>";
  h+='<div class="storyCards">'+data.map(function(d){
    return '<div class="storyCard"><h4 style="color:'+(people?d[2]:"#ffe9a8")+'">'+esc(d[0])+'</h4><div class="role">'+esc(d[1])+"</div><p>"+esc(people?d[3]:d[2])+"</p></div>";
  }).join("")+"</div>";
  box.innerHTML=h;
}
function applyTab(){
  [["storyTabCh","ch"],["storyTabPeople","people"],["storyTabWorld","world"]].forEach(function(t){
    var b=el(t[0]);if(b)b.classList.toggle("on",storyTab===t[1]);});
  var chMode=storyTab==="ch";
  ["storyChaps","storyStage","storyNext","storySkip","storyAuto","storyNextCh"].forEach(function(id){
    var n=el(id);if(n)n.style.display=chMode?"":"none";});
  var cx=el("storyCodex");if(cx)cx.style.display=chMode?"none":"block";
  if(!chMode)renderCodex();
}
function render(){
  var prog=el("storyProg");if(!prog)return;
  applyTab();
  var doneN=st.done.filter(Boolean).length;
  prog.textContent=st.cur>=CH.length?
    "👑 14 章全數完成——特羅斯加冕為王、魔女賽尼斯敗退，紅獅傳說完結！可點任一章重溫對白，或看人物／世界觀圖鑑。":
    "進度 "+doneN+" / "+CH.length+" 章 · 目前第 "+(st.cur+1)+" 章《"+CH[st.cur].t+"》· 完成獎勵 🪙"+(200+st.cur*100)+" 金幣";
  var html="";
  CH.forEach(function(c,i){
    var cls="storyChap"+(st.done[i]?" done":i===st.cur?" cur":"")+(i===view?" view":""); /* 14章全部可讀，不鎖章 */
    html+='<button type="button" class="'+cls+'" data-ch="'+i+'">'+
      (st.done[i]?"✓ ":i===st.cur?"▶ ":"📖 ")+"第"+(i+1)+"章<small>"+esc(c.t)+"</small></button>";
  });
  el("storyChaps").innerHTML=html;
  Array.prototype.forEach.call(el("storyChaps").querySelectorAll("[data-ch]"),function(b){
    b.addEventListener("click",function(){view=+b.getAttribute("data-ch");lineShown=st.read[view]?CH[view].lines.length:0;render();});
  });
  var c=CH[view],o=objState(view),isCur=view===st.cur;
  var h="<h3>第"+(view+1)+"章 · "+esc(c.t)+"</h3><div class=\"storyCast\">登場："+esc(c.cast)+"</div>"+
        "<div class=\"storyNar\">"+esc(c.nar)+"</div>";
  for(var i=0;i<Math.min(lineShown,c.lines.length);i++){
    var who=c.lines[i][0];
    h+='<p class="storyLine"><b style="color:'+(WHO[who]||"#ffe9a8")+'">'+esc(who)+"</b>"+esc(c.lines[i][1])+"</p>";
  }
  if(st.cur>=CH.length&&view===CH.length-1&&lineShown>=c.lines.length)
    h+='<div class="storyEnd">👑 紅獅加冕 · 魔女敗退 · 亞坦迎來新的黎明 👑<br>《紅獅傳說》完</div>';
  h+='<div class="storyObj">⚔️ 本章目標：'+esc(c.obj)+"<br>"+
     '<span class="'+(st.read[view]?"ok":"")+'">'+(st.read[view]?"✓":"○")+" 讀完對白</span> · "+
     '<span class="'+(o.met?"ok":"")+'">'+(o.met?"✓":"○")+" 完成目標（"+esc(o.prog)+"）</span>"+
     (st.done[view]?"<br><span class=\"ok\">✓ 本章已完成</span>":isCur?"":"<br>（可先連續閱讀；獎勵進度在第"+(st.cur+1)+"章）")+"</div>";
  el("storyStage").innerHTML=h;
  var nx=el("storyNext");
  if(nx){var left=c.lines.length-lineShown;
    nx.textContent=left>0?"下一句 ▶（剩 "+left+" 句）":(view<CH.length-1?"下一章 ▶":"全劇終 👑");
    nx.disabled=left<=0&&view>=CH.length-1;}
  var sk=el("storySkip");if(sk)sk.disabled=lineShown>=c.lines.length;
  var nc=el("storyNextCh");if(nc)nc.disabled=view>=CH.length-1;
  var au=el("storyAuto");if(au)au.textContent=autoRead?"⏸ 暫停連續閱讀":"▶ 連續閱讀";
}
function completeChapter(i){
  st.done[i]=true;st.cur=i+1;save();
  var reward=200+i*100;
  if(typeof joined!=="undefined"&&joined&&typeof player!=="undefined"&&player&&typeof gainGold==="function")
    gainGold(player,reward,"紅獅傳說第"+(i+1)+"章完成");
  else if(typeof playerSave!=="undefined"){playerSave.gold=(playerSave.gold||0)+reward;
    if(typeof saveProgress==="function")saveProgress(false);}
  if(i+1>=CH.length){
    if(typeof announce==="function")announce("🦁👑 紅獅加冕！《紅獅傳說》14 章全破！","特羅斯打倒反王傑羅亨與魔女賽尼斯、戴上王冠，亞坦迎來新的黎明——獎勵 "+reward+" 金幣",true);
  }else if(typeof announce==="function")
    announce("🦁 紅獅傳說 第"+(i+1)+"章《"+CH[i].t+"》完成！","獎勵 "+reward+" 金幣 · 解鎖第"+(i+2)+"章《"+CH[i+1].t+"》——按 L 讀對白",true);
  if(typeof feed==="function")feed("🦁 紅獅傳說第"+(i+1)+"章完成，獎勵 "+reward+" 金幣"+(i+1<CH.length?"，下一章《"+CH[i+1].t+"》已解鎖（L 鍵）":"，全劇終 👑"));
  if(view===i){view=Math.min(st.cur,CH.length-1);lineShown=st.read[view]?CH[view].lines.length:0;} /* 連續閱讀中不打斷目前章節 */
  if(typeof STORY_QUEST_LINE!=="undefined")STORY_QUEST_LINE=questLine();
  if(typeof winOpen!=="undefined"&&winOpen==="winStory")render();
}
var lastSig="";
function tick(){
  if(typeof STORY_QUEST_LINE!=="undefined")STORY_QUEST_LINE=questLine();
  if(st.cur<CH.length&&st.read[st.cur]&&objState(st.cur).met){completeChapter(st.cur);return;}
  if(typeof winOpen!=="undefined"&&winOpen==="winStory"){
    var sig=st.cur+"|"+view+"|"+lineShown+"|"+objState(view).prog+"|"+(st.read[view]?1:0);
    if(sig!==lastSig){lastSig=sig;render();}
  }
}
window.openStory=function(){
  storyReturn=(typeof winOpen!=="undefined"&&winOpen&&winOpen!=="winStory")?winOpen:
    ((typeof joined!=="undefined"&&joined)?(matchState==="settlement"?"winSettle":"game"):"winWait");
  if(typeof joined!=="undefined"&&joined&&matchState==="playing"){paused=true;if(typeof stopMusic==="function")stopMusic();}
  view=Math.min(st.cur,CH.length-1);lineShown=st.read[view]?CH[view].lines.length:0;
  showWin("winStory");render();
};
window.closeStory=function(){
  if(typeof setAuto==="function")setAuto(false);
  if(storyReturn==="winMenu"&&joined&&matchState==="playing"){showWin("winMenu");if(typeof renderMenuStandings==="function")renderMenuStandings();}
  else if(storyReturn==="winWait"&&!joined){showWin("winWait");if(typeof renderLobby==="function")renderLobby();}
  else if(storyReturn==="winSettle"&&matchState==="settlement"){showWin("winSettle");}
  else{hideWin();paused=false;if(typeof musicOn!=="undefined"&&musicOn&&typeof startMusic==="function")startMusic();}
  if(typeof updateHUD==="function")updateHUD(true);
};
["storyLobbyBtn","storyBtnWait","storyBtnMenu","storyBtnSettle","storyBtn"].forEach(function(id){
  var b=el(id);if(b)b.addEventListener("click",function(){window.openStory();});
});
function advance(){ /* 連續閱讀推進：逐句→章末自動下一章→14章看完停止 */
  if(lineShown<CH[view].lines.length){
    lineShown++;
    if(lineShown>=CH[view].lines.length&&!st.read[view]){st.read[view]=true;save();}
  }else if(view<CH.length-1){
    view++;lineShown=1;
    if(lineShown>=CH[view].lines.length&&!st.read[view]){st.read[view]=true;save();}
  }else{setAuto(false);render();return;}
  render();tick();
  var stage=el("storyStage");if(stage)stage.scrollTop=stage.scrollHeight;
}
function setAuto(on){
  autoRead=!!on;
  if(autoTimer){clearInterval(autoTimer);autoTimer=null;}
  if(autoRead){
    if(view>=CH.length-1&&lineShown>=CH[view].lines.length){view=0;lineShown=0;} /* 看完再按從頭連續看 */
    autoTimer=setInterval(function(){
      if(typeof winOpen==="undefined"||winOpen!=="winStory"||storyTab!=="ch"){setAuto(false);return;}
      advance();
    },2300);
    advance();
  }else render();
}
var nx=el("storyNext");if(nx)nx.addEventListener("click",function(){advance();});
var au=el("storyAuto");if(au)au.addEventListener("click",function(){setAuto(!autoRead);});
var nc=el("storyNextCh");if(nc)nc.addEventListener("click",function(){
  if(view<CH.length-1){view++;lineShown=st.read[view]?CH[view].lines.length:1;render();tick();}
});
var sk=el("storySkip");if(sk)sk.addEventListener("click",function(){
  lineShown=CH[view].lines.length;
  if(!st.read[view]){st.read[view]=true;save();}
  render();tick();
});
[["storyTabCh","ch"],["storyTabPeople","people"],["storyTabWorld","world"]].forEach(function(t){
  var b=el(t[0]);if(b)b.addEventListener("click",function(){storyTab=t[1];render();});
});
var go=el("storyGo");if(go)go.addEventListener("click",function(){window.closeStory();});
var cl=el("storyClose");if(cl)cl.addEventListener("click",function(){window.closeStory();});
if(typeof STORY_QUEST_LINE!=="undefined")STORY_QUEST_LINE=questLine();
setInterval(tick,1500);
})();
