const $ = (id) => document.getElementById(id),
  img = (k) => '<img src="assets/Christmas/' + k + '.png" alt="">',
  btn = (a, t, c = "") =>
    '<button class="' + c + '" onclick="run(\'' + a + "')\">" + t + "</button>",
  esc = (t) =>
    t
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
let s = JSON.parse(localStorage.xmas13 || "null"),
  idx = -1,
  busy = false,
  audio,
  quiet = localStorage.quiet13 == "1",
  reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
// Earlier saves have no mode flag. Keep the board and resume as player one.
if (
  s &&
  !s.winner &&
  !s.human &&
  (s.mode !== "group" || location.search.includes("solo=1"))
) {
  s.human = roles.find((j) => s.P[j].label === "玩家 1") || "santa";
  s.mode = "solo";
  localStorage.xmas13 = JSON.stringify(s);
}
function mute() {
  quiet = !quiet;
  if (!quiet) {
    tone(660);
    tone(990, 0.15);
  } else audio?.suspend().catch(() => {});
  localStorage.quiet13 = +quiet;
  silence();
}
function silence() {
  $("sound").textContent = "音效" + (quiet ? "关" : "开");
}
silence();
function unlock() {
  if (quiet) return;
  try {
    if (!audio) {
      if (navigator.audioSession)
        try {
          navigator.audioSession.type = "playback";
        } catch {}
      audio = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch {}
}
for (let type of ["touchend", "click", "keydown"])
  document.addEventListener(type, unlock, true);
function tone(f, delay = 0) {
  unlock();
  if (quiet || !audio) return;
  let t = audio.currentTime + delay,
    o = audio.createOscillator(),
    g = audio.createGain();
  o.frequency.value = f;
  o.connect(g);
  g.connect(audio.destination);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
  o.start(t);
  o.stop(t + 0.36);
}
function popup(t) {
  document.querySelector("article").innerHTML = t;
  modal.showModal();
  modal.scrollTop = 0;
}
function showRules() {
  popup(
    '<h2>游戏规则 · 1.3</h2><p class="gold">单风险地图 · 住宅可提前停 · 随机订单</p><h3>路上抢礼</h3><p>同一路格相遇，后到者可以礼让退一格，退路被占时必须挑战。挑战正反面各一半。只有随身礼物参与判定，住宅库存不算持礼。</p><p>空手住户赢圣诞老人，抢到一件，双方留在原格。工坊即时补货，不影响订单。老人赢则住户回家。</p><p>空手住户抢赢先到的持礼住户，礼物转手，双方留下。持礼者后到挑战空手住户，输则只交出礼物，双方留在原格，赢则对方回家。</p><p>两人都空手或都有礼物，输家回家。持礼住户遇圣诞老人也按双方有礼处理。多人同格按老人、风雪原、迷雾林、山涧谷、紫晶崖顺序选首位对手。</p><h3>运回入库</h3><p>最多携带一件，回到自家才计分。被撞回家、过桥回家也能入库。住宅偷礼仍直接计入家中。家中满三件立即获胜。</p><img src="assets/r0.png"><h3>事件与住宅</h3><p>冻结停一次；迷路下次沿来路返回，至中心或住宅即停；滑倒退一格；坠崖退两格；泉水前进一步；马车立即加骰；彩虹桥可回家；守家铃保护自家至下次行动或被撞回家。一次行动最多触发一个事件。</p><p>主人在家或有铃防偷，不挡送礼。外出无铃且有礼物时，其他住户停在这里可偷一件，成功可回家或留下。老人送达后先检查收件人是否获胜，再收一件旧礼，未满六件免费回中心。</p>',
  );
}
function historyBox() {
  popup(
    "<h2>本局记录</h2>" +
      btn("reset", "重新开始") +
      s.log
        .slice()
        .reverse()
        .map((t) => "<p>" + t + "</p>")
        .join(""),
  );
}
const detail = [
  "下次行动跳过，随后恢复",
  "下次沿箭头返回，到中心或住宅即停",
  "沿来路退一步",
  "沿来路退两步，可越过起点",
  "沿前进方向再走一步",
  "立即再掷，不再触发图标",
  "可回家或留在桥上，老人回中心",
  "保护自家直到下次行动或被撞回家，老人无效",
];
$("legend").innerHTML =
  "<h2>地图事件</h2>" +
  Object.entries(events)
    .map(
      ([t, [l, v]], i) =>
        '<button class="event" title="' +
        detail[i] +
        '" onfocus="mark(' +
        i +
        ')" onmouseenter="mark(' +
        i +
        ')" onmouseleave="mark(-1)" onblur="mark(-1)" onclick="mark(' +
        i +
        ')">' +
        img(t) +
        "<b>" +
        l +
        "</b><span>" +
        v +
        "</span></button>",
    )
    .join("");
function mark(i) {
  paint(i);
  $("hint")?.remove();
  if (i >= 0)
    $("map").insertAdjacentHTML(
      "beforeend",
      '<div id=hint class=target style="position:absolute;bottom:8%;left:10%;width:80%;pointer-events:none">' +
        detail[i] +
        "</div>",
    );
}
for (let id of ["players", "orders", "legend"]) {
  let el = $(id);
  el.classList.add("fold");
  el.onclick = (e) => {
    if (e.target.closest("h2")) el.classList.toggle("fold");
  };
}
const title = (a, b = "") => "<h2>" + a + "<span>" + b + "</span></h2>",
  dest = (path) => path[path.length - 1],
  target = () => s?.deck[6 - s.P.santa.new];
function describe(path) {
  let x = dest(path),
    n = s.d - path.length + 1,
    t = N[x].type;
  let dx = N[x].x - N[path[0]].x,
    dy = N[x].y - N[path[0]].y;
  return (
    (dy < 0 ? "上" : dy ? "下" : "") +
    (dx < 0 ? "左" : dx ? "右" : "") +
    " · " +
    (names[x] || events[t]?.[0] || "普通格") +
    (n ? " 放弃" + n + "步" : "") +
    (occupied(s, x) ? " 有人" : "") +
    (events[t] && !s.bonus ? " " + events[t][1] : "")
  );
}
function choose(i) {
  if (bot() || s?.phase != "pick") return;
  idx = +i;
  $("paths").value = i;
  $("go").disabled = false;
  paint();
}
function paint(mark = -1) {
  let h = "",
    add = (x, str, dx = 0, dy = 0) =>
      (h +=
        '<g transform="translate(' +
        (N[x].x + dx) +
        " " +
        (N[x].y + dy) +
        ')">' +
        str +
        "</g>"),
    pic = (k, w) =>
      '<image href="assets/Christmas/' +
      k +
      '.png" x="' +
      -w / 2 +
      '" y="' +
      -w / 2 +
      '" width="' +
      w +
      '" height="' +
      w +
      '"/>';
  for (let [x, n] of Object.entries(N))
    if (mark >= 0 && n.type == Object.keys(events)[mark])
      add(x, '<circle r="56" fill="none" stroke="#fff071" stroke-width="12"/>');
  if (target())
    add(
      target(),
      '<rect width="76" height="52" rx="8" fill="#fff5cf" stroke="#b22b24" stroke-width="6"/><path d="M0 0L38 32L76 0" fill="none" stroke="#b22b24" stroke-width="6"/>',
      -38,
      N[target()].y > 800 ? 94 : -145,
    );
  if (s)
    for (let k of s.order) {
      let p = s.P[k],
        x = p.pos,
        group = roles.filter((j) => s.P[j].pos == x),
        multi = group.length > 1,
        w = multi
          ? road(x)
            ? 40
            : group.length <= 2
              ? 80
              : 60
          : road(x)
            ? 70
            : 108;
      if (p.bell) add(k, pic("bell", 79), 78, -39);
      if (p.lost) {
        let a = N[x],
          b = N[p.lost];
        add(
          x,
          '<path transform="rotate(' +
            (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI +
            ')" d="M35 -12H85V-29L120 0L85 29V12H35Z" fill="gold" stroke="#752018" stroke-width="5"/>',
        );
      }
      let j = group.indexOf(k);
      const angle =
        (2 * Math.PI * j) / group.length -
        (group.length === 2 ? 0 : Math.PI / 2);
      const radius = multi ? (road(x) ? 21 : group.length === 2 ? 42 : 54) : 0;
      add(
        x,
        '<g data-piece="' +
          k +
          '" class="' +
          (active(s) == k ? "move" : "") +
          '"><circle r="' +
          w / 2 +
          '" fill="' +
          (p.freeze ? "#89ddff" : "#103838") +
          '" stroke="' +
          (active(s) == k ? "#ffcf5e" : "#fff9e6") +
          '" stroke-width="6"/>' +
          pic(k, w) +
          (p.carry
            ? '<image class="parcelBadge" href="assets/parcel.svg" x="' +
              w * 0.14 +
              '" y="' +
              -w * 0.93 +
              '" width="52" height="52"/>'
            : "") +
          "</g>",
        radius * Math.cos(angle),
        radius * Math.sin(angle),
      );
    }
  if (s?.phase == "pick") {
    let path = s.paths[idx];
    if (path)
      h +=
        '<polyline points="' +
        path.map((x) => N[x].x + "," + N[x].y).join(" ") +
        '" stroke="#ce3928" stroke-width="14" fill="none"/>';
    function dot(i, c) {
      return (
        '<circle r="' +
        (c ? 48 : 29) +
        '" ' +
        c +
        '/><text pointer-events="none" text-anchor="middle" y="16" fill="white" font-size="48" font-weight="bold">' +
        i +
        "</text>"
      );
    }
    path?.slice(1, -1).forEach((x, i) => add(x, dot(i + 1, 'fill="#ba3229"')));
    s.paths.forEach((r, i) =>
      add(
        dest(r),
        dot(
          r.length - 1,
          'class="hit" tabindex="0" role="button" aria-label="' +
            describe(r) +
            '" onmouseenter="if(idx!=' +
            i +
            "&&matchMedia(' (hover:hover)').matches)choose(" +
            i +
            ')" onclick="choose(' +
            i +
            ")\" onkeydown=\"if(event.key==='Enter')choose(" +
            i +
            ')" ' +
            (i == idx ? 'style="fill:#c63735"' : ""),
        ),
      ),
    );
  }
  $("layer").innerHTML = h;
}
function bot() {
  return s?.human && !s.winner && active(s) !== s.human;
}
function schedule() {
  if (!bot()) return;
  const state = s;
  if (s.phase === "pick") {
    idx = computerPath(s);
    paint();
  }
  function play() {
    if (s !== state || !bot()) return;
    if (busy || modal.open || document.hidden) {
      setTimeout(play, 250);
      return;
    }
    run(computerAction(s), true);
  }
  setTimeout(play, reduce ? 100 : 450);
}
function render() {
  let k = s && active(s),
    g = s || game(),
    { P, phase, order } = g,
    p = P[k],
    to = target(),
    count = 6 - P.santa.new;
  $("round").textContent =
    (s ? "第 " + s.round + " 轮" : "准备中") +
    (innerWidth > 650
      ? s?.human
        ? " · 单人模式"
        : s
          ? " · 五人对战"
          : ""
      : "");
  $("players").innerHTML =
    title("玩家进度", "全员可见") +
    (s ? order : roles)
      .map((j) => {
        let u = P[j],
          a = j == "santa",
          v = a ? u.old : u.new,
          m = a ? 6 : 3,
          b = j == k && !g.winner,
          l = s?.human
            ? s.human === j
              ? "你"
              : "电脑"
            : esc(s ? u.label : "待分配");
        return (
          '<div class="row ' +
          (b ? "current" : "") +
          '">' +
          img(j) +
          "<div class=info><div class=between><b>" +
          names[j] +
          '</b><small title="' +
          l +
          '">' +
          l +
          '</small></div><div class="between gold">' +
          (b ? "行动中 " : "") +
          ([
            u.carry ? "运送中 1 " : "",
            u.bell ? "铃铛保护" : "",
            u.freeze ? "冻结" : "",
            u.lost ? "迷路" : "",
          ].join("") || (u.pos == home(j) ? "在家" : "外出")) +
          (s && phase == "rank" ? " " + u.rank.join("/") : "") +
          '</div><div class="between muted">' +
          (a ? "已回收" : "新礼物") +
          " " +
          v +
          "/" +
          m +
          "<span>" +
          (a ? "背包 " + u.new : "旧礼 " + u.old) +
          "</span></div><div class=bar>" +
          Array.from(
            { length: m },
            (_, i) => '<i class="' + (i < v ? "full" : "") + '"></i>',
          ).join("") +
          "</div></div></div>"
        );
      })
      .join("");
  $("orders").innerHTML =
    title("送礼订单", "已送 " + count + " / 6") +
    "<div class=cards>" +
    Array.from({ length: 6 }, (_, i) =>
      i < count
        ? "<b class=gold>✓</b>"
        : i == count && to
          ? "<b class=gold>" + img(to) + "</b>"
          : "<b>?</b>",
    ).join("") +
    "</div><p>" +
    (g.winner
      ? "本局结束"
      : to
        ? names[to] +
          (P[to].bell
            ? "已开启守家铃，可以送礼，暂时不能偷礼。"
            : P[to].pos == to
              ? "主人在家，可以送礼。"
              : "主人外出，送达后回收旧礼。")
        : "排定行动顺序后，翻开首张订单。") +
    "</p>";
  let t =
    title("选择玩法", "本地游戏") +
    '<select id=mode aria-label="游戏模式" onchange="solo.hidden=this.selectedIndex===1;group.hidden=!solo.hidden"><option value=solo>单人模式 · 对战四位电脑</option><option value=group>五人同屏 · 轮流操作</option></select><div id=solo><label>你的角色<select id=role>' +
    roles
      .map((j) => '<option value="' + j + '">' + names[j] + "</option>")
      .join("") +
    '<option value="">随机角色</option></select></label><p>只需操作自己的角色，其余四位自动行动。</p></div><div id=group hidden>' +
    "<div class=target>" +
    img("santa") +
    "冬青圣诞夜</div><p>五人轮流操作，随机分配角色。掷骰决定先后顺序。</p><details><summary>编辑五位玩家昵称</summary>" +
    roles
      .map((_, i) => '<input maxlength=18 placeholder="玩家 ' + (i + 1) + '">')
      .join("") +
    "</details></div>" +
    btn("start", "开始游戏", "primary");
  if (s) {
    let roll = btn("roll", "掷骰子", "primary");
    t =
      title(phase == "rank" ? "掷骰排顺序" : "轮到你了", names[k]) +
      "<div class=target>" +
      img(phase == "rank" || p.carry ? k : to || k) +
      "<div>" +
      (phase == "rank"
        ? esc(p.label)
        : p.carry
          ? "运送中 · 回家入库"
          : "送往" + (names[to] || "住宅")) +
      "</div></div>";
    if (phase == "rank")
      t +=
        (p.rank.length ? "同点重掷 · " : "点数高者先行 · ") + names[k] + roll;
    if (phase == "roll" || phase == "extra")
      t +=
        (p.lost
          ? "迷路，沿箭头自动返回"
          : s.bonus
            ? "马车加骰，本次不触发图标"
            : k == "santa"
              ? "掷骰后选择路线，送达后回中心。"
              : p.carry
                ? "携礼 1 件，回到自家才计分。"
                : "收集 3 件新礼物，外出可偷礼。") +
        roll +
        (p.guard && p.pos == k && p.new && !s.bonus
          ? btn("guard", "留在家里 · 剩 1 次")
          : "");
    if (phase == "pick")
      t =
        title("掷出 " + s.d + " 点", names[k]) +
        '请选择落点，确认前可改选<select id=paths onchange="choose(this.value)"><option disabled selected>点击棋盘或在这里选择</option>' +
        s.paths
          .map(
            (r, i) =>
              '<option value="' +
              i +
              '">' +
              (i + 1) +
              ". " +
              describe(r) +
              "</option>",
          )
          .join("") +
        "</select><button class=primary id=go disabled onclick=\"run('move')\">确认移动</button>";
    if (phase === "meet") {
      const blocked = occupied(s, s.back),
        risk = p.carry && outcome(s, false).take;
      t =
        title(
          names[k] + "遇到" + names[s.other],
          p.carry ? "持礼 1 件" : "挑战各半",
        ) +
        '<div class="duel"><div>赢 · ' +
        outcome(s, true).text +
        '</div><div class="gold">输 · ' +
        outcome(s, false).text +
        "</div></div>" +
        (blocked
          ? "<small>退路被占，只能挑战</small>"
          : btn(
              "yield",
              p.carry ? "礼让 · 保礼退一格" : "礼让 · 退一格",
              risk ? "primary" : "",
            )) +
        btn("coin", "抛硬币 · 挑战", risk && !blocked ? "" : "primary");
    }
    if (["visit", "bridge"].includes(phase))
      t +=
        (phase == "visit" ? "偷礼成功" : "彩虹小桥") +
        btn("home", "直接回家", "primary") +
        btn("stay", "留在原地");
    if (bot()) {
      const step = {
        rank: "掷骰排顺序",
        roll: "准备行动",
        pick: "掷出 " + s.d + " 点 · 选择路线",
        extra: "马车加骰",
        meet: "处理相遇",
        bridge: "经过彩虹小桥",
        visit: "偷礼成功",
      };
      t =
        title("电脑行动中", names[k]) +
        "<div class=target>" +
        img(k) +
        names[k] +
        "</div><div>" +
        step[phase] +
        "</div>";
    }
    if (s.human && !s.winner && phase !== "meet")
      t +=
        "<small class=gold>你是" +
        names[s.human] +
        " · " +
        (s.human === "santa" ? "回收 6 件旧礼物" : "集齐 3 件新礼物") +
        "</small>";
    if (g.winner)
      t = title(names[g.winner] + "获胜") + btn("reset", "再来一局", "primary");
    t +=
      "<div class=foot><p aria-live=polite>" +
      (g.log[g.log.length - 1] || "等待第一位玩家掷骰") +
      '</p><button class=link onclick="historyBox()">本局记录 · ' +
      g.log.length +
      " 条 ›</button></div>";
  }
  $("mini").innerHTML =
    '<button onclick="panel(0)" class="scores">' +
    (s ? order : roles)
      .map(
        (j) =>
          '<span class="' +
          (j === k ? "now" : "") +
          '">' +
          img(j) +
          (P[j].carry
            ? '<img class="cargo" src="assets/parcel.svg" alt="携带一件">'
            : "") +
          (j === "santa" ? P[j].old + "/6" : P[j].new + "/3") +
          "</span>",
      )
      .join("") +
    '</button><button onclick="panel(1)">订单 ' +
    count +
    "/6<br>" +
    (names[to] || "待翻开") +
    '</button><button onclick="panel(2)">地图<br>事件</button>';
  $("action").innerHTML = t;
  if (s && !s.winner)
    $("action").insertAdjacentHTML(
      "beforeend",
      btn("reset", "切换模式 / 重新开始", "link"),
    );
  paint();
}
const wait = (n) => new Promise((r) => setTimeout(r, reduce ? 30 : n));
function panel(i) {
  if (i === 2)
    return popup(
      "<h2>地图事件</h2>" +
        Object.entries(events)
          .map(
            ([key, [name]], j) =>
              '<div class="row">' +
              img(key) +
              "<div><b>" +
              name +
              "</b><br>" +
              detail[j] +
              "</div></div>",
          )
          .join(""),
    );
  popup($(i ? "orders" : "players").innerHTML);
}
async function run(a, automatic = false) {
  if (bot() && !automatic && a !== "reset") return;
  if (busy) return;
  if (a == "reset") {
    if (confirm("结束当前对局并重新开局？")) {
      modal.close();
      localStorage.removeItem("xmas13");
      s = null;
      render();
    }
    return;
  }
  busy = true;
  tone(440);
  let old = s,
    k = s && active(s),
    n =
      a == "start"
        ? game(
            [...document.querySelectorAll("input")].map((e) => e.value.trim()),
          )
        : act(s, a, idx);
  if (a === "start") n.mode = $("mode").value;
  if (a === "start" && n.mode === "solo") {
    n.human = $("role").value || n.order[0];
    for (let j of roles) n.P[j].label = j === n.human ? "你" : "电脑";
  }
  localStorage.xmas13 = JSON.stringify(n);
  $("action")
    .querySelectorAll("button:not(.link),select")
    .forEach((el) => (el.disabled = true));
  if (a == "roll" || a == "coin") {
    let el = document.createElement("div");
    el.className = "dice";
    if (a == "coin") {
      el.style.cssText = "background:#edc76e;border-radius:50%";
      el.textContent = n.head ? "赢" : "输";
    } else
      for (let j of [
        [],
        [4],
        [0, 8],
        [0, 4, 8],
        [0, 2, 6, 8],
        [0, 2, 4, 6, 8],
        [0, 2, 3, 5, 6, 8],
      ][n.d])
        el.innerHTML +=
          '<i style="left:' +
          (15 + (j % 3) * 28) +
          "%;top:" +
          (15 + Math.floor(j / 3) * 28) +
          '%"></i>';
    $("map").append(el);
    if (a === "roll") {
      let label = document.createElement("b");
      label.textContent = names[k] + " · " + n.d + " 点";
      el.append(label);
      await wait(950);
      tone(700);
      await wait(1150);
    } else await wait(1250);
    el.remove();
    tone(a == "coin" ? 1100 : 560);
  }
  if (n.steps?.length) {
    old.phase = "walk";
    const landing = s.paths[idx][s.paths[idx].length - 1],
      ev = N[landing].type;
    for (let [i, x] of n.steps.entries()) {
      old.P[k].pos = x;
      paint();
      if (old.P[k].carry && !reduce)
        $("layer")
          .querySelector('[data-piece="' + k + '"] .parcelBadge')
          ?.animate(
            [
              { transform: "translateY(0)" },
              { transform: "translateY(-18px)" },
              { transform: "translateY(0)" },
            ],
            155,
          );
      tone(330);
      await wait(i >= s.paths[idx].length - 1 ? 310 : 160);
      if (i === s.paths[idx].length - 2 && events[ev] && !s.bonus)
        await scene(ev, k, x);
    }
    if (n.fx) {
      let [u, v] = n.fx;
      async function fly(from, to, color) {
        let A = N[home(from)],
          B = N[home(to)];
        let el = document.createElement("div");
        el.style.cssText =
          "position:absolute;width:6%;height:6%;background:linear-gradient(90deg,transparent 42%,gold 42% 58%,transparent 58%),linear-gradient(transparent 22%,gold 22% 38%,transparent 38%)," +
          color +
          ";border:2px solid white;border-radius:12%";
        $("map").append(el);
        await el.animate(
          [A, { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 - 200 }, B].map(
            ({ x, y }) => ({ left: x / 16 - 3 + "%", top: y / 16 - 3 + "%" }),
          ),
          reduce ? 10 : 460,
        ).finished;
        el.remove();
        tone(880);
      }
      await fly(u, v, "#cf3131");
      if (u == "santa" && n.P.santa.old > old.P.santa.old)
        await fly(v, u, "#916331");
    }
  }
  if (n.parcel) await showParcel(n.parcel);
  s = n;
  idx = -1;
  render();
  if (a == "move" && s.phase == "roll") tone(720);
  if (s.winner) {
    particles(true);
    tone(1046);
    popup(
      "<h2>" +
        names[s.winner] +
        " · " +
        esc(s.P[s.winner].label) +
        " 获胜</h2><p>第 " +
        s.round +
        " 轮 · " +
        (s.winner == "santa" ? "回收 6 件旧礼物" : "家中集齐 3 件新礼物") +
        "</p>" +
        $("players").innerHTML +
        $("action").innerHTML,
    );
  }
  await wait(280);
  busy = false;
  if (bot()) return schedule();
  if (s.phase == "pick" && s.paths.length == 1) {
    choose(0);
    $("go").textContent = "唯一合法路线 · 自动移动";
    await wait(450);
    if (s === n) run("move");
  }
}
render();
if (bot()) schedule();
else if (s?.phase == "pick" && s.paths.length == 1) {
  choose(0);
  run("move");
}

function particles(win = false) {
  if (reduce) return;
  for (let i = 0; i < (win ? 65 : 45); i++) {
    let e = document.createElement("i"),
      x = Math.random() * 100;
    e.style.cssText =
      "position:fixed;top:-12px;pointer-events:none;left:" +
      x +
      "%;width:" +
      (win ? 8 : 3) +
      "px;height:" +
      (win ? 12 : 3) +
      "px;background:" +
      (win ? ["gold", "salmon", "mintcream"][i % 3] : "#fff7") +
      ";border-radius:" +
      (win ? 1 : 50) +
      "%;z-index:" +
      (win ? 5 : -1);
    (win ? modal : document.body).append(e);
    e.animate(
      [
        { transform: "translateY(0)" },
        { transform: "translate(30px,110vh) rotate(450deg)" },
      ],
      {
        duration: win ? 1500 : 8000 + Math.random() * 8000,
        delay: win ? 0 : -Math.random() * 8000,
        iterations: win ? 1 : Infinity,
      },
    ).onfinish = () => e.remove();
  }
}
particles();
async function scene(ev, k, x) {
  const point = N[x],
    wrap = document.createElement("div");
  const [name, effect] = events[ev],
    r = Object.keys(events).indexOf(ev);
  const colors = [
    "#b5efff",
    "#e2f7f0",
    "#ffcf87",
    "#daaeff",
    "#72fff2",
    "#ffe38b",
    "#ffb8cd",
    "#ffdb68",
  ];
  wrap.className = "scene " + ev;
  wrap.style.setProperty("--hue", colors[r]);
  const msg =
    ev === "bell" && k === "santa" ? "圣诞老人不受守家铃保护" : effect;
  wrap.innerHTML =
    '<div class="burst">' +
    img(ev) +
    '</div><div class="caption">' +
    img(ev) +
    "<div><b>" +
    name +
    "</b><br>" +
    names[k] +
    " · " +
    msg +
    "</div></div>";
  const orb = wrap.firstChild;
  orb.style.left = point.x / 16 + "%";
  orb.style.top = point.y / 16 + "%";
  wrap.lastChild.style[point.y > 800 ? "top" : "bottom"] = "12%";
  $("map").append(wrap);
  const pitches = [
    [1050, 1320, 1570],
    [490, 460, 392],
    [740, 554, 370],
    [440, 330, 220],
    [660, 880, 1320],
    [523, 659, 784],
    [523, 784, 1046],
    [988, 1480, 988],
  ];
  pitches[r].forEach((f, i) => tone(f, i * 0.14));
  if (!reduce) {
    for (let i = 0; i < 14; i++) {
      let dot = document.createElement("i"),
        a = (i * Math.PI) / 7,
        dx = Math.cos(a) * 112,
        dy = Math.sin(a) * 112;
      if (ev === "fog") {
        dx = (i % 2 ? 1 : -1) * 110;
        dy = i * 11 - 76;
      }
      if (ev === "spring") {
        dx = (i - 7) * 12;
        dy = -160 + Math.abs(i - 7) * 10;
      }
      if (ev === "fall") dy += 120;
      if (ev === "slip" || ev === "carriage") {
        dx = -160;
        dy = (i - 7) * 8;
      }
      orb.append(dot);
      dot.animate(
        [
          { opacity: 0 },
          { opacity: 1, offset: 0.22 },
          {
            opacity: 0,
            transform: "translate(" + dx + "%," + dy + "%) scale(1.4)",
          },
        ],
        { duration: 850, delay: i * 24 },
      );
    }
    let end = ev === "bell" && k !== "santa" ? N[k] : point;
    let travel = {
      slip: "translateX(-70%) rotate(-40deg)",
      fall: "translateY(85%) scale(.2)",
      carriage: "translateX(140%)",
      spring: "translateY(-80%)",
      fog: "translateX(-40%)",
      freeze: "scale(1.4)",
      rainbow: "translateY(-60%)",
      bell: "rotate(25deg)",
    };
    orb.animate(
      [
        { opacity: 0, transform: "scale(.3)" },
        { opacity: 1, transform: "scale(1.1)", offset: 0.27 },
        { opacity: 1, transform: "scale(1)", offset: 0.52 },
        {
          opacity: 0,
          left: end.x / 16 + "%",
          top: end.y / 16 + "%",
          transform: travel[ev],
        },
      ],
      { duration: 1190, fill: "forwards" },
    );
  }
  await new Promise((done) => setTimeout(done, reduce ? 550 : 1300));
  wrap.remove();
}

const theme = $("theme"),
  musicButton = $("music");
let musicEnabled = localStorage.music13 !== "off";
theme.volume = 0.52;
function musicStatus() {
  const playing = !theme.paused;
  musicButton.textContent = playing
    ? "音乐开"
    : musicEnabled
      ? "放音乐"
      : "音乐关";
  musicButton.setAttribute("aria-pressed", String(playing));
  musicButton.setAttribute(
    "aria-label",
    playing ? "关闭背景音乐" : "播放背景音乐《冬青工坊》",
  );
}
function startMusic() {
  if (!musicEnabled || document.hidden || !theme.paused) return;
  if (navigator.audioSession)
    try {
      navigator.audioSession.type = "playback";
    } catch {}
  theme.play().catch(musicStatus);
}
musicButton.onclick = () => {
  musicEnabled = theme.paused;
  localStorage.music13 = musicEnabled ? "on" : "off";
  if (musicEnabled) startMusic();
  else theme.pause();
  musicStatus();
};
for (const event of ["playing", "pause", "error"])
  theme.addEventListener(event, musicStatus);
for (const event of ["touchend", "click", "keydown"])
  document.addEventListener(
    event,
    (e) => {
      if (!musicButton.contains(e.target)) startMusic();
    },
    true,
  );
document.addEventListener("visibilitychange", () =>
  document.hidden ? theme.pause() : startMusic(),
);
window.addEventListener("pageshow", startMusic);
musicStatus();
startMusic();

function sizeAction() {
  const el = $("action");
  el.classList.remove("tight");
  if (
    document.documentElement.classList.contains("phone") &&
    el.scrollHeight > el.clientHeight + 1
  )
    el.classList.add("tight");
}
new MutationObserver(sizeAction).observe($("action"), { childList: true });
window.addEventListener("resize", sizeAction);
document.addEventListener("toggle", sizeAction, true);
sizeAction();
async function showParcel(fx) {
  const node = document.createElement("div");
  node.className = "ship";
  const dest = N[fx.to],
    bank = fx.kind === "bank";
  function point(k) {
    let x = N[s.P[k].pos],
      piece = $("layer").querySelector('[data-piece="' + k + '"]');
    let t = piece?.parentElement.transform.baseVal.getItem(0).matrix;
    return t ? { x: t.e, y: t.f } : x;
  }
  const a = bank ? point(fx.to) : point(fx.from),
    b = bank ? dest : point(fx.to);
  node.innerHTML =
    '<div class="caption"><img src="assets/parcel.svg"><div><b>' +
    names[fx.to] +
    " · " +
    (bank ? "礼物入库" : "抢到礼物") +
    "</b><br><span>" +
    (bank ? "家中礼物 +1" : "携带 1 件，回家后计分") +
    "</span></div></div>";
  node.firstChild.style[b.y > 800 ? "top" : "bottom"] = "10%";
  $("map").append(node);
  async function arc(start, end, deposit) {
    let gift = document.createElement("img");
    gift.src = "assets/parcel.svg";
    gift.className = "flight";
    node.append(gift);
    let bend = (start.y + end.y) / 2 + (end.y < 340 ? 280 : -280);
    const keys = Array.from({ length: 25 }, (_, i) => {
      let u = i / 24,
        v = 1 - u;
      return {
        left: (start.x * v + end.x * u) / 16 + "%",
        top: (start.y * v * v + 2 * bend * u * v + end.y * u * u) / 16 + "%",
        transform:
          "rotate(" +
          Math.sin(u * Math.PI * 2) * 18 +
          "deg) scale(" +
          (deposit ? 1.1 - u * 0.92 : 0.48 + Math.sin(Math.PI * u) * 0.72) +
          ")",
      };
    });
    tone(590);
    tone(880, 0.14);
    if (!reduce)
      await gift.animate(keys, {
        duration: 720,
        easing: "ease-in-out",
        fill: "forwards",
      }).finished;
    gift.remove();
  }
  await arc(a, b, bank);
  if (bank && !reduce) {
    const ring = document.createElement("i");
    ring.style.cssText =
      "position:absolute;border:4px solid #ffdf85;border-radius:100%;width:12%;aspect-ratio:1;translate:-50% -50%;left:" +
      b.x / 16 +
      "%;top:" +
      b.y / 16 +
      "%";
    node.append(ring);
    ring.animate(
      [{ transform: "scale(.4)" }, { transform: "scale(1.8)", opacity: 0 }],
      420,
    );
    tone(1175);
  }
  if (fx.refill) {
    node.querySelector("span").textContent = "工坊补货 +1 · 订单不变";
    await arc(N.center, a, false);
  }
  await new Promise((done) => setTimeout(done, reduce ? 650 : 450));
  node.remove();
}
