const N = board.nodes,
  adj = Object.fromEntries(Object.keys(N).map((k) => [k, []]));
for (let [a, b] of board.edges) {
  adj[a].push(b);
  adj[b].push(a);
}
const homes = ["snow", "forest", "valley", "crystal"],
  roles = ["santa", ...homes],
  home = (k) => (k == "santa" ? "center" : k),
  names = {
    santa: "圣诞老人",
    snow: "风雪原",
    forest: "迷雾林",
    valley: "山涧谷",
    crystal: "紫晶崖",
    center: "圣诞工坊",
  },
  events = {
    freeze: ["冻结", "停一次"],
    fog: ["迷路", "下次沿来路返回"],
    slip: ["滑倒", "退一格"],
    fall: ["坠崖", "退两格"],
    spring: ["精灵泉水", "再走一格"],
    carriage: ["神秘马车", "再掷一次"],
    rainbow: ["彩虹小桥", "可直接回家"],
    bell: ["守家铃", "保护至下次行动"],
  };
function routes(start, d, lost) {
  let out = [];
  function walk(path) {
    let last = path[path.length - 1],
      stop = path.length > d;
    if (
      stop ||
      (path.length > 1 && homes.includes(last)) ||
      (lost && last == "center")
    )
      out.push(path);
    if (stop || (lost && out.length)) return;
    for (let k of adj[last])
      if (!path.includes(k) && (!lost || path.length > 1 || k == lost))
        walk([...path, k]);
  }
  walk([start]);
  return out;
}
function game(labels = [], rng = Math.random) {
  const shuffle = (a) => {
    let b = [...a];
    return a.map(() => b.splice(Math.floor(rng() * b.length), 1)[0]);
  };
  let order = shuffle(roles);
  return {
    order,
    q: [...order],
    phase: "rank",
    turn: 0,
    round: 1,
    log: [],
    deck: [],
    P: Object.fromEntries(
      order.map((k, i) => [
        k,
        {
          label: labels[i] || "玩家 " + (i + 1),
          pos: home(k),
          old: k == "santa" ? 0 : 2,
          new: k == "santa" ? 6 : 0,
          carry: false,
          guard: k != "santa",
          rank: [],
        },
      ]),
    ),
  };
}
const active = (s) => s.q[0] || s.order[s.turn],
  road = (k) => !names[k],
  occupied = (s, x) => road(x) && roles.some((k) => s.P[k].pos == x);
// Preview and resolution share the same outcome table.
function outcome(s, head) {
  const late = active(s),
    first = s.other,
    w = head ? late : first,
    l = head ? first : late;
  const take =
    !s.P[w].carry && w !== "santa" && (l === "santa" || s.P[l].carry);
  const back = !take;
  let text = take
    ? names[w] + "抢得礼物" + "，双方留在原格"
    : names[l] + "回家" + (s.P[l].carry ? "并入库" : "");
  return { w, l, take, back, text };
}
function act(state, a, i = 0, rng = Math.random) {
  let s = JSON.parse(JSON.stringify(state)),
    { P, order, q, phase } = s,
    k = active(s),
    p = P[k],
    log = (t) => s.log.push("第" + s.round + "轮 · " + names[k] + " " + t),
    die = () => 1 + Math.floor(rng() * 6);
  s.steps = [];
  s.fx = null;
  s.parcel = null;
  function deal(n) {
    let b = [...homes];
    while (n--) s.deck.push(b.splice(Math.floor(rng() * b.length), 1)[0]);
  }
  function next() {
    s.phase = "roll";
    s.bonus = false;
    do {
      if (++s.turn == 5) {
        s.turn = 0;
        s.round++;
      }
      let j = active(s),
        u = P[j];
      u.bell = false;
      if (!u.freeze) break;
      u.freeze = false;
      s.log.push("第" + s.round + "轮 · " + names[j] + " 冻结，跳过一次");
    } while (true);
  }
  function win(j) {
    s.winner = j;
    s.phase = "end";
    log(names[j] + " 获胜");
  }
  function deposit(id) {
    const u = P[id];
    if (!u.carry || u.pos !== id) return false;
    u.carry = false;
    u.new++;
    s.parcel = { kind: "bank", to: id };
    s.log.push(
      "第" + s.round + "轮 · " + names[id] + " 运回礼物，家中 " + u.new + "/3",
    );
    if (u.new >= 3) {
      win(id);
      return true;
    }
    return false;
  }
  function settle() {
    if (deposit(k)) return;

    let x = p.pos,
      h = P[x];
    if (h && x != k) {
      if (k == "santa") {
        if (x == s.deck[6 - p.new]) {
          p.new--;
          h.new++;
          log("送礼至" + names[x]);
          s.fx = [k, x];
          if (h.new == 3) return win(x);
          h.old--;
          p.old++;
          log("回收旧礼 " + p.old + "/6，来自" + names[x]);
          if (p.old == 6) return win(k);
          if (p.old == 4) deal(2);
          p.pos = "center";
        } else log("非订单住宅，不交换");
      } else {
        let why =
          h.pos == x
            ? "主人在家"
            : h.bell
              ? "守家铃保护"
              : !h.new
                ? "暂无新礼物"
                : "";
        if (why) log(names[x] + " · " + why + "，未偷到礼物");
        else {
          h.new--;
          p.new++;
          s.fx = [x, k];
          log("从" + names[x] + "偷到一件新礼物");
          if (p.new == 3) return win(k);
          s.phase = "visit";
          return;
        }
      }
    }
    let other =
      carrierAt(s, k, x) || roles.find((j) => j != k && P[j].pos == x);
    if (road(x) && other) {
      s.other = other;
      s.phase = "meet";
      return;
    }
    next();
  }
  if (phase == "rank") {
    s.d = die();
    p.rank.push(s.d);
    q.shift();
    log("排序掷出 " + s.d + " 点");
    if (!q.length) {
      const key = (j) => P[j].rank.join("");
      order.sort((a, b) => key(b).localeCompare(key(a)));
      s.q = order.filter((j) => order.some((l) => j != l && key(j) == key(l)));
      if (!s.q.length) {
        deal(4);
        s.phase = "roll";
      }
    }
  } else if (phase == "roll" || phase == "extra") {
    if (a == "guard" && phase == "roll" && p.guard && p.new && p.pos == k) {
      p.guard = false;
      log("主动守家");
      next();
    } else {
      s.d = die();
      s.paths = routes(p.pos, s.d, p.lost);
      s.phase = "pick";
      log("掷出 " + s.d + " 点");
    }
  } else if (phase == "pick") {
    let path = s.paths[i];
    s.steps = path.slice(1);
    p.pos = path[path.length - 1];
    s.back = path[path.length - 2];
    p.lost = null;
    let t = N[p.pos].type;
    log(
      "走 " +
        s.steps.length +
        " 步至" +
        (names[p.pos] || events[t]?.[0] || "普通格"),
    );
    if (!s.bonus) {
      if (t == "freeze") p.freeze = true;
      if (t == "fog") p.lost = s.back;
      if (t == "bell" && k != "santa") p.bell = true;
      if (t == "rainbow") {
        s.phase = "bridge";
        return s;
      }
      if (t == "carriage") {
        s.bonus = true;
        s.phase = "extra";
        return s;
      }
      if (["spring", "fall", "slip"].includes(t)) {
        let x = p.pos,
          y = t == "spring" ? adj[x].find((z) => z != s.back) : s.back;
        s.steps.push(y);
        s.back = x;
        p.pos = y;
        if (t == "fall") {
          p.pos = adj[y].find((z) => z != x);
          s.back = y;
          s.steps.push(p.pos);
        }
      }
    }
    settle();
  } else if (phase == "meet") {
    if (a == "yield") {
      if (occupied(s, s.back)) return state;
      p.pos = s.back;
      if (p.lost) p.lost = adj[p.pos].find((z) => z != P[s.other].pos);
      log("礼让，退一格");
      if (deposit(k)) return s;
    } else {
      s.head = rng() < 0.5;

      const { w, l, take, back, text } = outcome(s, s.head);
      if (take) {
        P[w].carry = true;
        if (l !== "santa") P[l].carry = false;
        else s.refills = (s.refills || 0) + 1;
        // Workshop replaces the stolen parcel immediately. The order stays unchanged.
        s.parcel = { kind: "take", from: l, to: w, refill: l === "santa" };
      }
      log(
        (s.head ? "正面赢 · " : "反面输 · ") +
          text +
          (s.parcel?.refill ? "，工坊已补货" : ""),
      );
      if (back) {
        Object.assign(P[l], {
          pos: home(l),
          freeze: false,
          lost: null,
          bell: false,
        });
        if (deposit(l)) return s;
      }
    }
    next();
  } else if (["bridge", "visit"].includes(phase)) {
    if (a == "home") p.pos = home(k);
    log(a == "home" ? "返回家中" : "留在原地");
    if (deposit(k)) return s;
    if (phase == "bridge") settle();
    else next();
  }
  return s;
}

function computerAction(s) {
  const k = active(s),
    p = s.P[k],
    order = s.deck[s.P.santa.old];
  switch (s.phase) {
    case "roll":
      return p.guard && p.pos === k && p.new > 0 && (p.new === 2 || order === k)
        ? "guard"
        : "roll";
    case "rank":
    case "extra":
      return "roll";
    case "visit":
      return "home";
    case "bridge":
      if (k !== "santa" && !p.carry && carrierAt(s, k, p.pos)) return "stay";
      return p.carry || k === "santa" || p.new >= 2 ? "home" : "stay";
    case "meet":
      if (k !== "santa" && !p.carry && s.P[s.other].carry) return "coin";
      return !occupied(s, s.back) &&
        !p.freeze &&
        !p.lost &&
        Math.random() < 0.45
        ? "yield"
        : "coin";
    case "pick":
      return "move";
  }
}
function computerPath(s) {
  const k = active(s),
    p = s.P[k],
    order = s.deck[s.P.santa.old];
  let goals =
    k === "santa"
      ? [order]
      : homes.filter(
          (x) => x !== k && s.P[x].new && !s.P[x].bell && s.P[x].pos !== x,
        );
  if (p.carry) goals = [k];
  if (!goals.length) goals = [p.new >= 2 || order === k ? k : order];
  const distance = distances(goals);
  let best = -Infinity,
    index = 0;
  s.paths.forEach((path, i) => {
    let x = path[path.length - 1],
      prev = path[path.length - 2],
      t = s.bonus ? "" : N[x].type;
    if (t === "slip") x = prev;
    if (t === "fall") x = adj[prev].find((y) => y !== x);
    if (t === "spring") x = adj[x].find((y) => y !== prev);
    let score = -distance[x] + Math.random() * 0.7;
    if (goals.includes(x)) score += 9;
    if (t === "freeze" || t === "fog") score -= 3;
    if (t === "carriage") score += 2.4;
    if (t === "bell" && k !== "santa" && p.new) score += 1.5;
    if (occupied(s, x)) score -= 1;
    if (score > best) {
      best = score;
      index = i;
    }
  });
  return chaseRoute(s, k, index);
}
function carrierAt(s, k, x) {
  if (!road(x) || k === "santa" || s.P[k].carry) return null;
  return homes.find((j) => j !== k && s.P[j].pos === x && s.P[j].carry);
}
function afterEvent(s, path) {
  const x = path[path.length - 1],
    prev = path[path.length - 2];
  if (s.bonus) return x;
  switch (N[x].type) {
    case "slip":
      return prev;
    case "fall":
      return adj[prev].find((y) => y !== x);
    case "spring":
      return adj[x].find((y) => y !== prev);
    case "carriage":
      return null;
    default:
      return x;
  }
}
// Choose again after each roll. Only current, publicly visible positions are used.
function chaseRoute(s, k, ordinary) {
  const p = s.P[k];
  if (k === "santa" || p.carry) return ordinary;
  const carriers = homes.filter((j) => s.P[j].carry && road(s.P[j].pos));
  if (!carriers.length) return ordinary;
  const stops = s.paths.map((path) => afterEvent(s, path));
  if (p.new === 2) {
    const victory = stops.findIndex(
      (x) =>
        homes.includes(x) &&
        x !== k &&
        s.P[x].new &&
        !s.P[x].bell &&
        s.P[x].pos !== x,
    );
    if (victory >= 0) return victory;
  }
  const intercept = stops.findIndex((x) => x && carrierAt(s, k, x));
  if (intercept >= 0) return intercept;
  let best = -Infinity,
    choice = ordinary;
  for (const j of carriers) {
    const target = s.P[j],
      d = distances([target.pos]),
      urgent = target.new === 2;
    if (!urgent && d[p.pos] > 6) continue;
    s.paths.forEach((path, i) => {
      const x = stops[i],
        end = path[path.length - 1],
        t = s.bonus ? "" : N[end].type;
      let score = (urgent ? 8 : 0) - d[x || end] + (i === ordinary ? 0.05 : 0);
      if (t === "carriage") score += 1.8;
      if (t === "fog" || t === "freeze") score -= 2;
      if (x && occupied(s, x)) score -= 1;
      if (score > best) {
        best = score;
        choice = i;
      }
    });
  }
  return choice;
}

function distances(goals) {
  const distance = {},
    queue = [...goals];
  for (let x of goals) distance[x] = 0;
  for (let x of queue)
    for (let y of adj[x])
      if (distance[y] === undefined) {
        queue.push(y);
        distance[y] = distance[x] + 1;
      }
  return distance;
}
