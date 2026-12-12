'use strict';
// Coordinates are in metres. +Z is down the route, +Y is up.
const PI = Math.PI,
  TAU = PI * 2,
  sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b)),
  lerp = (a, b, t) => a + (b - a) * t;
const damp = (x, y, s, dt) => lerp(x, y, 1 - Math.exp(-s * dt));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const angleDiff = (a) => Math.atan2(sin(a), cos(a));
const pad = (n) => String(n).padStart(2, '0'),
  clock = (t) => pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t % 60));
function rng(s) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function point(x, y, z) {
  return { x, y, z };
}
function offset(p, x, y, z) {
  return point(p.x + x, p.y + y, p.z + z);
}
function dir(yaw, pitch) {
  return point(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
}
function along(p, v, t) {
  return point(p.x + v.x * t, p.y + v.y * t, p.z + v.z * t);
}

const chapters = [
  ['风暴登陆', 'LANDFALL', '北纬 64° 12′　·　浮港', '17:42', '穿过装卸区，接通一号升降机。'],
  ['冷却回路', 'COLD START', '海平面下 18 米　·　泵站', '17:47', '让停摆的海水泵重新运转。'],
  ['天线之海', 'WHITE NOISE', '风暴眼　·　阵列桥', '17:52', '寻找那段不断重复的求救信号。'],
  ['水下花园', 'THE GARDEN', '海平面下 86 米　·　生态舱', '17:57', '前往被隔离的深潜实验室。'],
  ['深渊来电', 'THE CALL', '海平面下 212 米　·　声井', '18:02', '把救生潜舱送上发射轨道。'],
  ['最后的潮汐', 'LAST LIGHT', '日落　·　弧光塔', '18:07', '解除封锁，为幸存者点亮航标。'],
];
// A, B, C and D follow the objective string. Lowercase letters are physical props.
// l link, f fracture, t tune, g hold, e escort, b boss, r run.
const route = [
  [
    '北堤',
    'pier',
    'll',
    '回收员，能听见吗？我是引航员岚。沿着青色航标走，我来带你进站。',
    '...m... .c...h. .A..pp. ...s... k...c.. ..h...m .p...k. ....B.. ..c....',
  ],
  [
    '装卸栈桥',
    'cargo',
    'ffl',
    '这些装卸机原本只搬集装箱。昨晚以后，它们就开始攻击所有靠岸的船。',
    '.c...c. ....k.. .A..c.. .h....m ..c.p.. ...h..B mc...c. ..k.... ..C..s. .c...c.',
  ],
  [
    '船坞控制室',
    'bay',
    'ltl',
    '有个发信器藏在潮位表的频段里。调准三次，就能截获它。',
    '..h.h.. .p...A. .p.c... ...m.k. .B....p ..h.h.. k...c.. ..p...m ....C..',
  ],
  [
    '下潜闸',
    'pier',
    'lg',
    '听，六下短音，一下长音。这是老式的潜水员求救码。别让闸门掉电。',
    '.h...c. ..A.... s...pp. ..c.... .k..h.m ...B... ..h.h.. c.....c .p.m.p. .......',
  ],
  [
    '盐雾长廊',
    'pump',
    'lfl',
    '水已经漫到第三层。得先让这条管线泄压，才能打开下一道舱门。',
    '.p...p. ..k..A. .p..sp. .p.m.p. ...B... .p.h.p. .p...p. mk...k. .C..p.. ...h...',
  ],
  [
    '双涡轮',
    'pump',
    'ftf',
    '两台水泵没有同步。清除结晶，跟着节拍，把它们调到同一个频率。',
    '..s.s.. .p...p. .p...p. A..h..m .k...k. ...B... .p...p. .p...p. m..c..C ..s.s..',
  ],
  [
    '检修轨',
    'bay',
    'ee',
    '我把熔芯放在这辆小车上了。它靠你的感应场供电，别离得太远。',
    '.h...h. .k...c. m.p.p.. ..h.... .p.A.k. .c...c. ....h.m k...s.. .c...p. ...B...',
  ],
  [
    '低压总管',
    'pump',
    'flg',
    '恢复供电后，下面的人就能多撑一会儿。准备好，电流会引来更多机器。',
    '.k...h. .pp..A. ....c.. m.s.... .h..pp. .B...m. ...h... .p...p. ..k.k.. ...C... .s...s.',
  ],
  [
    '外环风桥',
    'bridge',
    'lff',
    '我们上来了。看海面，所有浮标都在朝一个方向闪。',
    '...h... .c....m ....A.. .p...p. ...s... k....B. ..c.... .h...k. m...p.. .C...h. ...s...',
  ],
  [
    '信标林',
    'array',
    'tlt',
    '那不是录音。每隔六十秒，末尾的敲击声就会快一点。有人还活着。',
    '.s...s. ..k.h.. .A...s. ..s.... h...s.m ...B... m.s...h ....s.. .s...C. ..h.k.. .s...s.',
  ],
  [
    '断裂带',
    'bridge',
    'frl',
    '风向变了！桥尾正在灌水。穿过白色信标，冲到另一端的隔水板。',
    '..h.h.. A...s.. .p...p. ...k..m .h..... .....h. c..B... .k..p.. ..s...m .h...k. ....C.. .c...c.',
  ],
  [
    '阵列天台',
    'array',
    'lb',
    '那台浮吊把信号压住了。它有三段外壳。避开脉冲，等它的内核亮起来。',
    '.s...s. ..h.... .A..k.. ....... m.c.c.m .h...h. ....... .s.B.s. ....... .k...k. ..h.h..',
  ],
  [
    '加压舱',
    'lab',
    'ltl',
    '听得见吗？我是林，生态组。我们十二个人在六号舱，有两个孩子。空气只够再撑一小会。',
    '.v...v. .h..k.. ....A.. .v..vv. ..m.... .B..k.. ..vv... m....v. .k...C. ..h.h..',
  ],
  [
    '藻池',
    'garden',
    'fff',
    '我把应急灯接在藻池上了。你看到绿色的光，就知道我们走过这里。',
    '.v...v. .v...A. ...v... .h.v.hm ..k.... ...B.v. .v...v. .v.h... m...k.. .C...v. ..v.v..',
  ],
  [
    '观察廊',
    'lab',
    'eg',
    '这些样本箱里装着整座站的种子。让车先过去，我来接管通风。',
    '.v...k. ..h.... m...vv. .p....h ..v..A. .v..... ...h..m .k...v. ..h.h.. ...B... .v...v.',
  ],
  [
    '休眠库',
    'garden',
    'tfg',
    '我找到人员清单了。失联名单上其实有十三个人。林，你现在在哪儿？',
    '.v...v. .A.k.v. ..h.... .v...h. ...m... ..k.B.. .v...v. m..h... .k...k. ...C... .p...p.',
  ],
  [
    '回声井',
    'deep',
    'flf',
    '我在最底层，手动压着进水阀。我一松手，他们的救生舱就会被淹没。',
    '.p...p. ....k.A .p...p. .p.h.p. m.....k ...B... .p...p. .p.c.p. k.....m .C..h.. ..s.s..',
  ],
  [
    '海床隧道',
    'deep',
    'ee',
    '把这枚液压锁送到阀门。它可以替林扛住水压。小车就交给你了。',
    '.s...s. ..h.h.. .p...p. mk..... ....h.. .p.A.p. .c...s. ..h...m ....k.. .s...p. ...B...',
  ],
  [
    '第十三人',
    'pump',
    'tlg',
    '锁紧了。你听见了吗？那是我第一次能把手从这里拿开。谢谢你。',
    '..p.p.. .A...h. ...k..m .p...p. ..h.... k...B.. .s...p. ...m... .k...k. ...C... .h...h.',
  ],
  [
    '紧急上浮',
    'deep',
    'lrrl',
    '十三人都上来了。救生舱正在上浮！这里快塌了，沿着疏散灯跑，别回头。',
    '.p...p. .k..A.. ..h.... m...h.. ..B..p. .k...s. ...p... .h...k. .....C. ..s...m .p..h.. ...D...',
  ],
  [
    '浮冰码头',
    'pier',
    'flt',
    '救生舱浮出水面了，但导航屏一片漆黑。我们离暗礁还有两海里。',
    '.c...s. ....k.. .A..c.. ..h...m .c...c. ...B... h...k.. ..s...m .c..h.. .....C. ..h.h..',
  ],
  [
    '发射台',
    'array',
    'ffg',
    '机器控制了最后一组塔台。我来帮你争取时间，守住天线。',
    '.s...s. .h..k.. .....A. .s.s... m...h.. .B...s. ..k...m .h...k. ...C... .s...s. ..h.h..',
  ],
  [
    '塔冠',
    'crown',
    'lb',
    '就差这盏灯了。海上所有的机器都在往你那边去。我们等你发信号。',
    '..s.s.. .h...k. ....A.. m.c...m .....c. .h...h. ...B... .k...k. ....... .s...s. ..h.h..',
  ],
  [
    '归航',
    'crown',
    'ltl',
    '机器停下了。我们能看见天空，西边有一道光。岚，能给我们一个方向吗？',
    '..h.h.. .A...s. ....... .s...m. ...B... .k...k. ....... .s...s. ....... ...C... .......',
  ],
];
const communications = route.map((r, id) => [+[12, 13, 14, 16, 18, 20, 23].includes(id), r[3]]);
communications.push([1, '我看到你们的灯了。下次见面，换我带你看海。']);
// Mid-sector transmissions follow the first milestone. Keep these in route order.
communications.push(
  [0, '收到！下一座控制台在堤岸那头。干扰波能帮你找到机器。'],
  [0, '结晶里也有信号。看来整座站都在转发同一段声音。'],
  [0, '指针进到绿色区域就确认。别急，错过了还有下一轮。'],
  [0, '我小时候也学过这串求救码。没想到真有用上的一天。'],
  [0, '水压表动了。把剩下的结晶清掉，管道就不会再裂了。'],
  [0, '听，右边那台水泵已经转起来了。还差一点。'],
  [0, '电量稳定。等你回到车边，它就会继续前进。'],
  [0, '水位开始下降了！下面有几个舱室，刚刚重新亮起了灯。'],
  [0, '母船就在雪幕后面。风太大了，我们只能靠你把信号送出来。'],
  [0, '我把接收器连到你的耳机上了。靠近天线，再试一次。'],
  [0, '桥面在抖。看好前面的疏散灯，一口气冲过去！'],
  [0, '它在给自己充能。护航机还在的时候，内核会被屏障包住。'],
  [1, '孩子们在数你经过的灯。一盏，两盏。我们知道你在往这边来。'],
  [1, '这些藻类能循环空气。断电以后，全靠它们撑到现在。'],
  [1, '最大的箱子里是小麦。每年的第一片叶子，都是在这里长出来的。'],
  [0, '林？我在六号舱的名单里找不到你的名字。收到请回答。'],
  [1, '不用派人下来。我只需要一个能扣住阀门的东西。'],
  [0, '听见了吧，林？我们来接你。最后一个人也不能落下。'],
  [1, '我到升降机了。刚才一直没敢告诉你，我其实很怕黑。'],
  [0, '别往两边看，跟着灯走！最后一道闸门还等着你。'],
  [1, '今天我才知道，原来风吹过舷窗，是这个声音。'],
  [0, '发射台已经能收到母船的信号。再坚持一会儿！'],
  [0, '最后一台主机就在塔顶。等你回来，我请你喝咖啡。'],
  [0, '往西看，林。再过一会儿，你就能看见我们了。']
);
const tasks = {
  l: ['接通控制台', '靠近后按 E 接通'],
  f: ['击碎琥珀色结晶', '瞄准发光结晶开火'],
  t: ['校准频率', '在控制台按 E 开始校准'],
  g: ['守住信标', '进入光环维持连接'],
  e: ['护送运输车', '留在运输车附近供电'],
  b: ['摧毁失控主机', '清除护航机，攻击亮起的内核'],
  r: ['穿越疏散灯', '赶在涌水之前抵达光环'],
  x: ['抵达出口', '穿过开启的舱门'],
  k: ['清除失控机器', 'Q 释放干扰波，可短暂瘫痪机器'],
};
const themes = {
  pier: [5.1, 8.4, 0],
  cargo: [5.4, 8.0, 0],
  bay: [4.6, 7.8, 10],
  pump: [4.3, 7.6, 12],
  bridge: [3.85, 9.5, 0],
  array: [5.7, 8.5, 0],
  lab: [4.25, 7.2, 7],
  garden: [4.8, 8.1, 10],
  deep: [3.9, 8.4, 9],
  crown: [6.1, 8.6, 0],
};
function makeMap(index) {
  const [title, zone, sequence, voice, layout] = route[index],
    chapter = index >> 2;
  const [sx, sz, roof] = themes[zone],
    rows = layout.split(' '),
    width = sx * 7,
    length = sz * (rows.length + 1.45);
  const blocks = [],
    items = [],
    nodes = [],
    random = rng(index * 3151 + 9);
  function block(x, z, w, d, h, kind, y = 0) {
    const b = { x, y, z, w, d, h, kind, id: blocks.length };
    blocks.push(b);
    return b;
  }
  rows.forEach((row, i) => {
    if (row.length !== 7) throw Error(title + ': ' + row);
    [...row].forEach((v, j) => {
      const x = (j - 3) * sx,
        z = sz * (i + 1.25);
      if (v === '.') return;
      if (v === 'm') {
        items.push({ ...point(x, 0.85, z), used: false });
        return;
      }
      if ('ABCD'.includes(v)) {
        const n = 'ABCD'.indexOf(v),
          kind = sequence[n];
        nodes[n] = { ...point(x, kind === 'f' ? 2 : 1.34, z), kind, hp: 100, progress: 0, complete: false };
        if ('ltf'.includes(kind)) block(x, z, 1.4, 1.08, 1.16, 'panel');
        return;
      }
      const high = random() < 0.35;
      const [w, d, h] = {
        c: [2.88, 6.28, high ? 5.58 : 2.79],
        h: [sx * 0.91, 1.48, 1.1],
        p: [sx * 0.79, sz * 0.58, roof ? roof : 5.7],
        s: [2.12, 2.12, roof || 10.7],
        k: [2.5, 2.48, high ? 2.95 : 1.49],
        v: [sx * 0.74, sz * 0.63, roof - 0.7],
      }[v];
      block(x, z, w, d, h, v);
    });
  });
  if (nodes.length !== sequence.length) throw Error('Missing goal: ' + title);
  // Fixtures have collision and participate in path finding like the structural props.
  const dimensions = {
    2: [0.77, 0.99, 0.77],
    3: [0.68, 1.04, 0.68],
    4: [1.71, 1.18, 1.14],
    5: [1.14, 1.36, 0.74],
    6: [0.91, 1.86, 0.74],
    7: [1.56, 1.89, 0.74],
    8: [0.84, 1.06, 0.73],
    9: [0.87, 0.81, 1.81],
    10: [1.52, 1.76, 1.05],
    14: [0.76, 0.67, 1.04],
    15: [0.46, 0.67, 0.28],
  };
  const lab = zone === 'lab' || zone === 'garden';
  function fixture(x, z, id) {
    const [w, h, d] = dimensions[id];
    if (abs(x) + w * 0.5 > width * 0.5 - 0.42) return;
    if (blocks.some((b) => abs(b.x - x) < (b.w + w) * 0.5 + 0.19 && abs(b.z - z) < (b.d + d) * 0.5 + 0.19))
      return;
    if ([...items, ...nodes].some((q) => distance(q, { x, z }) < 3.6)) return;
    Object.assign(block(x, z, w, d, h, 'fixture'), { fixture: id, lab });
  }
  const pairs = lab
    ? [
        [10, 14],
        [7, 10],
      ]
    : roof
      ? [
          [6, 5],
          [10, 4],
          [7, 2],
          [5, 6],
        ]
      : [
          [2, 4],
          [9, 3],
          [4, 6],
          [7, 2],
        ];
  const [left, right] = pairs[index % pairs.length];
  fixture(-4.7, 8.45, left);
  fixture(5.35, 9.2, right);
  if (!roof && left === 2) {
    fixture(-5.67, 8.85, 3);
    fixture(-4.13, 7.74, 15);
  }
  for (let k = 0; k < 3; k++) {
    const s = (index + k) % 2 ? -1 : 1,
      x = s * (width * 0.5 - 1.64),
      z = length * (0.28 + 0.257 * k);
    fixture(x, z, (lab ? [7, 10, 14] : roof ? [5, 6, 8] : [9, 3, 4])[k]);
    if (!roof) fixture(x - s * 1.36, z - 0.22, 2);
  }
  const exit = point(0, 1.5, length - 0.5);
  return {
    chapter,
    index,
    title,
    zone,
    sequence,
    voice,
    width,
    length,
    sx,
    sz,
    roof,
    blocks,
    nodes,
    items,
    exit,
    random,
  };
}
