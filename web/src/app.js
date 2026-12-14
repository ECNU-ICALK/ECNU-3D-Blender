import { directory } from './directory';
import { campus, colleges, lane, roots, names, views, rooms as exhibits, intros, places } from './config';
import { interiors } from './interior';
import { course, clamp, dist, wrap } from './path';
import { height } from './heights';
import { renderer, unpack } from './renderer';
import { mapTools } from './map';
const $ = (s) => document.getElementById(s),
  on = (s, f) => ($(s).onclick = f),
  PI = Math.PI;
const ic = {
  blocks: 'M3 21V7h8v14M11 3h9v18M1 21h22M6 11h2M6 15h2M14 7h3M14 11h3M14 15h3',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M12 7a3 3 0 1 0 .01 0',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  album: 'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1zM3 17l6-6 5 5 3-3 4 4M15 7a1.5 1.5 0 1 0 .01 0',
  help: 'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 2.7q-1 .5-1 2M12 17h.01',
  hide: 'M3 3l18 18M8 6C5 7 3 10 2 12q5 8 13 6M10 5q7-1 12 7l-3 4M9 10a3 3 0 0 0 5 5',
  eye: 'M2 12Q12-2 22 12 12 26 2 12M12 8a4 4 0 1 0 .01 0',
  full: 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6',
  pano: 'M2 7c4 4 16 4 20 0v10c-4 3-16 3-20 0zM5 4q7-2 14 0M12 14v7m-3-3 3 3 3-3',
  play: 'M6 4l14 8-14 8z',
  pause: 'M7 5v14m10-14v14',
  mouse: 'M12 2a7 7 0 0 1 7 7v6a7 7 0 0 1-14 0V9a7 7 0 0 1 7-7zm0 5v4',
  x: 'M6 6l12 12M18 6 6 18',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  in: 'M13 4h7v16h-7M3 12h12m-5-5 5 5-5 5',
  back: 'M20 12H4m6-6-6 6 6 6',
  dir: 'M12 2L3 21l9-4 9 4z',
};
const icon = (n, css = '') =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" style="' + css + '"><path d="' + ic[n] + '"/></svg>';
document
  .querySelectorAll('[data-icon]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
const data = JSON.parse($('store').textContent);
$('store').remove();
let inside = 0,
  local = null;
const rooms = interiors(data);
const stage = $('world'),
  board = mapTools(data);
const groups = [
  lane.concat([76, 44, 45, 46, 60]),
  [74, ...campus, 50, 52, 58, 32, 54],
  [18, 19, 20, 15, 16, 17, 40, 41, 42, 43],
];
const regions = [
  [0, '中山北路正门'],
  [18, '东门拱下'],
  [33, '华夏路'],
  [96, '大草坪南侧'],
  [172, '华夏路东段'],
  [201, '赤水桥'],
  [234, '林荫道'],
  [280, '办公楼前'],
  [350, '华夏路西段'],
  [389, '丽虹桥'],
  [432, '校训碑前'],
  [474, '理科三馆旁'],
  [560, '理科大楼转角'],
  [605, '理科大楼东侧'],
  [664, '理科大楼'],
  [692, '大阶梯'],
  [706, '理科大楼入口'],
];
const marks = [
  [25, '东门拱下'],
  [139, '大草坪'],
  [218.8, '赤水桥'],
  [288.3, '右转绕过绿岛'],
  [315.7, '办公楼'],
  [411.4, '丽虹桥'],
  [454.2, '校训碑前向右'],
  [576.2, '右转向北'],
  [673.7, '左转上台阶'],
  [694.7, '大阶梯'],
  [714.336, '学院所在的理科大楼'],
];
const angle = (id) => Math.atan2(data.cam[id][4], data.cam[id][5]),
  tilt = (id) => Math.asin(data.cam[id][6]);
const walk = { x: data.route[0][0], y: data.route[0][1], z: 1.685, yaw: angle(61), pitch: tilt(61), fov: 61 };
let pan = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 58 },
  id = 0,
  group = 0,
  request = 0,
  changing = false,
  cam = walk;
let r,
  road,
  ready = false,
  dirty = true,
  auto = false,
  speed = 1,
  ss = 0,
  goals = [],
  looking = 0,
  keys = new Set(),
  joy = [0, 0],
  pointer = null,
  pad = -1,
  toastId = 0,
  overlay = '',
  last = 0,
  visible = true,
  wayDir = 0,
  refreshUI = 0;
function note(txt, ms = 2400) {
  clearTimeout(toastId);
  $('toast').textContent = txt;
  $('toast').hidden = false;
  toastId = setTimeout(() => ($('toast').hidden = true), ms);
}
let visiting = null,
  overhead = null;
const indexBook = directory({
  modal,
  map: data.map,
  album: data.album,
  openPlace: arrive,
  panorama() {
    close();
    beginWalk();
  },
});
function dismissVisit() {
  visiting = null;
  overhead = null;
  $('browse').hidden = true;
  document.body.classList.remove('orbiting');
}
function arrive(a, above) {
  if (!a.walk) return;
  let [x, y, dx, dy, pitch] = a.walk;
  const ok = (x, y) =>
    road.landing(x, y) &&
    road.open(x + 0.14, y) &&
    road.open(x - 0.14, y) &&
    road.open(x, y + 0.14) &&
    road.open(x, y - 0.14);
  if (!ok(x, y)) {
    outer: for (let r = 0.25; r < 18; r += 0.45)
      for (let j = 0; j < 6.28; j += 0.33)
        if (ok(x + Math.sin(j) * r, y + Math.cos(j) * r)) {
          x += Math.sin(j) * r;
          y += Math.cos(j) * r;
          break outer;
        }
  }
  if (!ok(x, y)) {
    note('当前位置不可通行，请从附近道路出发');
    return;
  }
  stop();
  selected = true;
  arrival = false;
  trail = [];
  setIndoor(0);
  leave();
  visiting = a;
  Object.assign(walk, { x, y, z: height(x, y) + 1.62, yaw: vector(x, y, dx, dy), pitch, fov: 58 });
  if (above) {
    overhead = { a, az: vector(x, y, a.x, a.y), rise: 0.77, fov: 52 };
    document.body.classList.add('orbiting');
  }
  $('browse').hidden = false;
  $('buildingName').textContent = a.name;
  $('flipView').textContent = above ? '落地步行' : '环绕俯瞰';
  $('hint').style.opacity = 0;
  $('toast').hidden = true;
  dirty = true;
  info();
}
function flyCam() {
  const { a, az, rise, fov } = overhead;
  const d = Math.max(27, a.r * 1.18),
    h = Math.min(a.h, 86);
  const z = Math.max(23, h + d * rise + 7);
  return {
    x: a.x - d * Math.sin(az),
    y: a.y - d * Math.cos(az),
    z,
    yaw: az,
    pitch: Math.atan2(h * 0.4 - z, d),
    fov,
  };
}
on('directory', () => indexBook.show());
on('buildingName', () => indexBook.show(visiting));
on('buildingPrev', () => indexBook.step(-1, !!overhead));
on('buildingNext', () => indexBook.step(1, !!overhead));
on('flipView', () => arrive(visiting, !overhead));
on('unfocus', () => {
  dismissVisit();
  dirty = true;
  info();
});

function resetInput() {
  fingers.clear();
  keys.clear();
  joy = [0, 0];
  pointer = null;
  pad = -1;
  $('pad').firstElementChild.style.transform = '';
}
function release() {
  if (document.pointerLockElement) document.exitPointerLock();
  resetInput();
}
function hud() {
  dirty = true;
  visible = !visible;
  $('hud').hidden = !visible;
  $('restore').hidden = visible || matchMedia('(pointer:fine)').matches;
  $('restore').style.opacity = '.34';
  $('hint').style.opacity = 0;
}
on('hide', () => {
  hud();
  $('restore').hidden = false;
});
on('restore', hud);
function stop() {
  auto = false;
  leavingAt = 0;
  $('auto').classList.remove('playing');
  $('auto').innerHTML = icon('play') + '自动带路';
  dirty = true;
}
// 从当前位置接入路线。遇到遮挡时，尝试按之前的脚印退回主路。
function start() {
  dismissVisit();
  if (id || changing || inside) return;
  if (auto) {
    stop();
    return;
  }
  const to = road.near(walk.x, walk.y);
  if (arrival || dist(walk.x, walk.y, ...road.pos(road.total)) < 0.35) {
    visit();
    return;
  }
  goals = to.d > 0.0001 ? road.join(walk.x, walk.y) : [];
  if (!goals && trail.length && road.clear(walk.x, walk.y, ...trail.at(-1))) {
    const back = road.near(...trail[0]);
    if (back.d < 0.15) {
      goals = trail.slice().reverse();
      to.s = back.s;
    }
  }
  if (!goals) {
    goals = [];
    const point = road.exit(walk.x, walk.y);
    const shift = point
      ? '<button id="nearRoad" class="select">切换到约 ' +
        Math.ceil(dist(walk.x, walk.y, ...point)) +
        ' 米外再带路</button>'
      : '';
    modal(
      'blocked',
      '未找到接回主路的通路',
      '<p>这个位置可能与主路隔着水面、围墙或狭窄通道。可自行走到附近开阔处再试，或从中山北路正门重新出发。</p><div class="row"><button id="keepWalking">留在这里</button>' +
        shift +
        '<button id="tryGate">从正门出发</button><button id="directVisit">直接参观学院</button></div>',
    );
    on('keepWalking', close);
    if (point)
      on('nearRoad', () => {
        close();
        trail = [];
        arrival = false;
        [walk.x, walk.y] = point;
        walk.z = height(...point) + 1.62;
        walk.pitch = 0.02;
        dirty = true;
        info();
        start();
      });
    on('tryGate', () => {
      close();
      beginWalk();
    });
    on('directVisit', () => {
      close();
      visit();
    });
    return;
  }
  // 从远处接入时，实际抵达的路段可能与直线距离最近的路段不同。
  ss = goals.length ? road.near(...goals.at(-1)).s : to.s;
  auto = true;
  looking = 0;
  $('hint').style.opacity = 0;
  $('auto').classList.add('playing');
  $('auto').innerHTML = icon('pause') + '暂停带路';
  dirty = true;
  note(goals.length ? '正在走回主路 · 移动即可接管' : '开始带路 · 移动可随时接管', 1800);
}
on('auto', start);
on('speed', () => {
  speed = speed == 1 ? 2 : speed == 2 ? 4 : 1;
  $('speed').textContent = speed + '×';
  note('带路速度 ' + speed + '×', 1200);
});
const vector = (x, y, a, b) => Math.atan2(a - x, b - y);
function info() {
  if (inside) {
    $('heading').textContent = names[inside];
    $('mode').textContent = '室内行走';
    $('distance').textContent = inside >= 40 ? '科研设备局部' : '理科大楼 · B 区';
    $('direction').innerHTML = icon('back') + '返回校园原位';
    return;
  }
  const q = road.near(walk.x, walk.y),
    s = q.s;
  const done = (arrival = dist(walk.x, walk.y, ...road.pos(road.total)) < (auto ? 0.12 : 3.95));
  $('arrived').hidden = !done || !!id;
  if (done) {
    $('auto').innerHTML = icon('in') + '进入学院';
  } else if (!auto && $('auto').textContent.includes('进入学院')) stop();
  const mk = marks.find((m) => m[0] > s + 1.3) || marks.at(-1);
  const dest =
    auto && goals.length
      ? goals[0]
      : q.d > 5
        ? [q.x, q.y]
        : road.pos(Math.min(s + Math.max(4, q.d * 2 + 4), road.total));
  wayDir = done ? angle(73) : vector(walk.x, walk.y, ...dest);
  const localPlace = visiting && dist(walk.x, walk.y, ...visiting.walk) < 38;
  $('heading').textContent = localPlace
    ? visiting.name
    : q.d > 44
      ? '校园漫游'
      : regions.filter((a) => a[0] <= s).at(-1)[1];
  $('mode').textContent = done ? '已抵达' : auto ? (goals.length ? '返回主路' : '自动带路') : '自由行走';
  $('distance').textContent = done
    ? '计算机科学与技术学院'
    : q.d > 6
      ? '距主路约 ' + Math.round(q.d) + ' m'
      : Math.round(s) + ' / 714 m';
  $('direction').innerHTML =
    icon(done ? 'in' : 'dir', 'transform:rotate(' + wrap(wayDir - walk.yaw) + 'rad)') +
    (done
      ? '查看学院室内全景'
      : q.d > 5
        ? '转向步行路线'
        : mk[1] + '　' + Math.max(1, Math.round(mk[0] - s)) + ' m');
  $('progress').style.width = (100 * s) / road.total + '%';
  $('room').hidden = s < 658 || q.d > 48;
  $('room').lastChild.textContent = '双塔全景';
  board.map($('radar'), walk, false, null, auto ? goals : null);
}
let trail = [];
function remember() {
  const current = road.near(walk.x, walk.y);
  if (current.d < 0.12 && road.clear(walk.x, walk.y, current.x, current.y)) {
    trail = [[current.x, current.y]];
    return;
  }
  const last = trail.at(-1);
  if (last && dist(...last, walk.x, walk.y) < 0.119) return;
  if (trail.length >= 2 && road.clear(...trail.at(-2), walk.x, walk.y)) trail.pop();
  trail.push([walk.x, walk.y]);
}
// 把位移拆成小步，每次分别测试前方和两个轴向，允许沿墙面滑行。
function move(dx, dy) {
  if (!trail.length) remember();

  let n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.065));
  dx /= n;
  dy /= n;
  for (let i = 0; i < n; i++) {
    let x = walk.x,
      y = walk.y;
    if (road.can(x, y, x + dx, y + dy)) {
      walk.x += dx;
      walk.y += dy;
    } else if (Math.abs(dx) > 0.00001 && road.can(x, y, x + dx, y)) walk.x += dx;
    else if (Math.abs(dy) > 0.00001 && road.can(x, y, x, y + dy)) walk.y += dy;
    else {
      break;
    }
    remember();
  }
}
// 按里程推进自动带路，鼠标拖动时暂时让出相机朝向。
function follow(dt, t) {
  let remaining = 3.6 * speed * dt;
  while (remaining > 0.00001 && auto) {
    let d = Math.min(remaining, 0.06),
      target = goals[0],
      x,
      y;
    if (target) {
      let ahead = dist(walk.x, walk.y, ...target);
      if (ahead <= d) {
        [x, y] = goals.shift();
        d = ahead;
      } else {
        x = walk.x + ((target[0] - walk.x) * d) / ahead;
        y = walk.y + ((target[1] - walk.y) * d) / ahead;
      }
    } else {
      ss = Math.min(road.total, ss + d);
      [x, y] = road.pos(ss);
    }
    if (!road.can(walk.x, walk.y, x, y)) {
      stop();
      note('前面有障碍，请绕开后继续');
      break;
    }
    walk.x = x;
    walk.y = y;
    remaining -= d;
    if (target) remember();
    else trail = [];
    if (ss >= road.total && !goals.length) {
      stop();
      note('已到理科大楼 · 计算机科学与技术学院所在楼宇', 3400);
    }
  }
  if (looking < t && pointer === null) {
    let goal = goals[0] || road.pos(ss + 5.5),
      direction = ss > road.total - 0.6 && !goals.length ? angle(73) : vector(walk.x, walk.y, ...goal);
    let pitch =
      0.035 +
      0.17 * clamp((29 - ss) / 22, 0, 1) +
      0.15 * clamp(1 - Math.abs(ss - 669) / 48, 0, 1) +
      0.245 * clamp(1 - Math.abs(ss - 695) / 14, 0, 1);
    let k = 1 - Math.exp(-dt * Math.min(3.65 * speed, 9));
    walk.yaw += k * wrap(direction - walk.yaw);
    walk.pitch += (pitch - walk.pitch) * k;
  }
  dirty = true;
}
function adjust(dx, dy) {
  if (overhead) {
    overhead.az -= dx * 0.006;
    overhead.rise = clamp(overhead.rise - dy * 0.005, 0.2, 2.1);
    dirty = true;
    return;
  }
  cam.yaw -= (dx * cam.fov * PI) / (180 * innerHeight);
  cam.pitch = clamp(cam.pitch + (dy * cam.fov * PI) / (180 * innerHeight), -1.43, 1.47);
  dirty = true;
  looking = performance.now() + 2900;
}
const has = (k) => (keys.has(k) ? 1 : 0);
let lifeTime = 0,
  lastFilm = 0,
  pausedLife = false;
function loop(t) {
  let dt = Math.min(0.1, (t - last) * 0.001);
  last = t;
  if (ready && !overlay && !document.hidden && !changing) {
    if (overhead) {
      const a = has('KeyD') + has('ArrowRight') - has('KeyA') - has('ArrowLeft');
      const b = has('KeyS') + has('ArrowDown') - has('KeyW') - has('ArrowUp');
      if (a || b) {
        overhead.az += a * dt * 0.8;
        overhead.rise = clamp(overhead.rise + b * dt, 0.2, 2.1);
        dirty = true;
      }
    } else if (!id) {
      let f = Math.max(has('KeyW'), has('ArrowUp')) - Math.max(has('KeyS'), has('ArrowDown')) - joy[1],
        s = has('KeyD') - has('KeyA') + joy[0];
      let turn = has('ArrowRight') - has('ArrowLeft'),
        look = has('KeyE') - has('KeyQ');
      if (turn || look) {
        cam.yaw += turn * dt * 1.67;
        cam.pitch = clamp(cam.pitch + look * dt * 1.25, -1.42, 1.44);
        dirty = true;
        looking = t + 2700;
      }
      if (Math.abs(f) + Math.abs(s) > 0.006) {
        if (auto) stop();
        const step =
            (dt * (inside ? 0.56 : 1) * (has('ShiftLeft') || has('ShiftRight') ? 7.3 : 3.18)) /
            Math.max(1, Math.hypot(f, s)),
          sn = Math.sin(cam.yaw),
          cs = Math.cos(cam.yaw);
        if (inside) rooms.slide(inside, local, step * (f * sn + s * cs), step * (f * cs - s * sn));
        else move(step * (f * sn + s * cs), step * (f * cs - s * sn));
        dirty = true;
        $('hint').style.opacity = 0;
      }
      // The approach starts on the pavement, with the bus on the street behind the gate.
      if (auto && leavingAt > t && pointer === null && looking < t && !pausedLife) {
        const u = lifeTime;
        const toGate = clamp((u - 1.65) / 3.45, 0, 1),
          k = toGate * toGate * (3 - 2 * toGate);
        walk.yaw = (0.44 + 0.22 * Math.min(u, 2.55)) * (1 - k) + angle(61) * k;
        walk.pitch = -0.02 + 0.22 * k;
        walk.fov = 56 + 5 * k;
        dirty = true;
      }
      if (auto && t > leavingAt) follow(dt, t);
      walk.z = height(walk.x, walk.y) + 1.62;
    }
    const animated = !id && !inside && !pausedLife;
    if (animated) {
      lifeTime += dt;
      r.time(lifeTime);
    }
    if (dirty || (animated && t - lastFilm > 30)) {
      lastFilm = t;
      if (!id && dirty && (t - refreshUI > 75 || !auto)) {
        info();
        refreshUI = t;
      }
      r.draw(overhead ? flyCam() : cam, !!id);
      if (id) project();
      dirty = false;
    }
  }
  requestAnimationFrame(loop);
}
function nearest() {
  if (inside) return inside;
  let id = 61,
    d = 1e6;
  for (let n of groups[0]) {
    const [, x, y] = data.cam[n],
      v = dist(walk.x, walk.y, x, y);
    if (v < d) {
      d = v;
      id = n;
    }
  }
  return id;
}
function setIndoor(n) {
  inside = n;
  $('nextRoom').hidden = !n;
  $('nextRoom').textContent = roots(n) === 43 ? '完成参观' : '下一站 →';
  $('outside').hidden = !n;
  document.body.classList.toggle('interior', !!inside);
  $('panoButton').innerHTML =
    icon('pano') + (inside ? '室内全景' : '沿线全景') + ' <kbd class="desk" style="background:#0001">P</kbd>';
}
function home() {
  setIndoor(0);
  if (selected) leave();
  else view(74);
}
// 室内场景按照片单独建立。保留室外坐标供返回时使用。
async function enter() {
  const n = id,
    seq = ++request;
  changing = true;
  release();
  try {
    let room = await rooms.enter(n);
    if (seq !== request) return;
    local = { ...room, yaw: angle(n) + pan.yaw, pitch: pan.pitch, fov: 63 };
    setIndoor(n);
    leave();
    note('独立室内场景 · 可在房间内自由走动', 1800);
  } catch (e) {
    console.error(e);
    note('无法进入此场景，请切换其他视角');
  } finally {
    if (seq === request) changing = false;
  }
}
on('outside', home);
on('toRoom', enter);
function leave(jump = false) {
  dismissVisit();
  if (id && !changing) dissolve();
  nodes = [];
  $('pins').replaceChildren();
  $('labelsBtn').hidden = true;
  document.body.classList.remove('panoramic');
  request++;
  changing = false;
  r.picture(0);
  if (jump && lane.includes(id)) {
    setIndoor(0);
    const [, x, y] = data.cam[id],
      p = road.near(x, y);
    trail = [];
    walk.x = p.x;
    walk.y = p.y;
    walk.yaw = angle(id) + pan.yaw;
    walk.pitch = pan.pitch;
    walk.z = height(walk.x, walk.y) + 1.62;
  }
  id = 0;
  cam = inside ? local : walk;
  phase(inside ? 2 : 1);
  release();
  close();
  $('panels').hidden = true;
  $('foot').hidden = $('progress').hidden = $('pad').hidden = false;
  dirty = true;
  info();
}
function returnStart() {
  lifeTime = 0;
  r.time(0);
  stop();
  trail = [];
  selected = true;
  arrival = false;
  setIndoor(0);
  leave();
  $('toast').hidden = true;
  Object.assign(walk, {
    x: data.route[0][0],
    y: data.route[0][1],
    yaw: angle(61),
    pitch: tilt(61),
    fov: 61,
    z: 1.685,
  });
  dirty = true;
  info();
}
let selected = false,
  marked = new Set(),
  seenRooms = new Set(),
  arrival = false,
  leavingAt = 0;
let pinsOn = true,
  nodes = [],
  chapter = 0,
  opening = true;
const routes = [74, ...campus, 90],
  phaseBtns = Array.from(document.querySelectorAll('#journey button'));
function phase(i) {
  chapter = i;
  document.body.dataset.step = i;
  phaseBtns.forEach((b, j) => {
    b.classList.toggle('current', j === i);
    b.setAttribute('aria-current', j === i ? 'step' : 'false');
  });
  $('arrived').hidden = i !== 1 || id !== 0 || !arrival;
}
function dissolve() {
  if (!ready || opening || changing || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const f = $('dissolve');
  r.draw(overhead ? flyCam() : cam, !!id);
  f.width = stage.width;
  f.height = stage.height;
  f.getContext('2d').drawImage(stage, 0, 0);
  f.getAnimations().forEach((a) => a.cancel());
  f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-in-out' });
}
function pin(label, index, code, dp, dx, dy, tap) {
  const el = document.createElement('div');
  el.className = 'point' + (code === 90 ? ' dest' : marked.has(code) ? ' visited' : '');
  el.innerHTML =
    '<i class="leader"></i><i class="anchor"></i><button data-pin="' +
    code +
    '" aria-label="' +
    label +
    '"><b>' +
    index +
    '</b>' +
    label +
    '<span>' +
    (typeof code === 'string' ? '+' : '›') +
    '</span></button>';
  const btn = el.lastElementChild;
  btn.onclick = tap;
  el.querySelector('.anchor').onclick = tap;
  $('pins').append(el);
  nodes.push({ el, btn, ray: dp, dx, dy, code });
}
// 将校园世界坐标或室内图上的标记转换为从全景中心发出的方向。
function putPins() {
  $('pins').replaceChildren();
  nodes = [];
  if (id === 74 || id === 75) {
    const [, x, y, z] = data.cam[id],
      base = angle(id);
    for (const [n, [a, b, c], dx, dy] of places) {
      if (n === id || (id === 75 && n === 61)) continue;
      let yaw = vector(x, y, a, b) - base,
        pitch = Math.atan2(c - z, dist(x, y, a, b)),
        cs = Math.cos(pitch);
      pin(
        n === 61 ? '中山北路正门' : names[n],
        n === 90 ? '终' : n === 61 ? '起' : String(campus.indexOf(n) + 1).padStart(2, '0'),
        n,
        [Math.sin(yaw) * cs, Math.cos(yaw) * cs, Math.sin(pitch)],
        dx,
        dy,
        () => choose(n),
      );
    }
  } else if (exhibits[id]) {
    const room = exhibits[id],
      v = tilt(id),
      k = 2 * Math.tan((PI * 63) / 360);
    room.tags.forEach(([x, y], i) => {
      const u = (x - 0.5) * 1.6 * k,
        h = (0.5 - y) * k;
      pin(
        room.detail[i][0],
        i + 1,
        'info' + i,
        [u, Math.cos(v) - h * Math.sin(v), Math.sin(v) + h * Math.cos(v)],
        0,
        -44,
        () => facility(i),
      );
    });
  }
  $('labelsBtn').hidden = !nodes.length;
  $('pins').hidden = !pinsOn;
  for (const t of nodes) {
    t.w = t.btn.offsetWidth;
    t.h = t.btn.offsetHeight;
  }
}
on('labelsBtn', () => {
  pinsOn = !pinsOn;
  $('labelsBtn').classList.toggle('off', !pinsOn);
  putPins();
  dirty = true;
});
// 把方向投影到屏幕，再避开顶栏、底栏及已经放好的其他标记。
function project() {
  if (!nodes.length || !pinsOn || !id || !visible) return;
  const W = innerWidth,
    H = innerHeight,
    small = W <= 840;
  const cutoff = $('panels').getBoundingClientRect().top - 6;
  const top =
    Math.max($('header').getBoundingClientRect().bottom, $('journey').getBoundingClientRect().bottom) + 8;
  const fov =
    W < H
      ? Math.min(108, (360 / PI) * Math.atan(Math.tan((pan.fov * PI) / 360) * Math.min(1.72, H / W)))
      : pan.fov;
  const f = (H * 0.5) / Math.tan((fov * PI) / 360),
    c = Math.cos(pan.yaw),
    s = Math.sin(pan.yaw),
    v = Math.cos(pan.pitch),
    d = Math.sin(pan.pitch);
  const used = [],
    targets = [];
  for (let t of nodes) {
    let [x, y, z] = t.ray,
      h = x * s + y * c,
      q = h * v + z * d,
      a = W / 2 + (f * (x * c - y * s)) / q,
      b = H / 2 - (f * (z * v - h * d)) / q;
    if (q <= 0 || a < 4 || a > W - 4 || b < top - 36 || b > cutoff + (group === 2 ? H * 0.15 : 48)) {
      t.el.hidden = true;
      continue;
    }
    targets.push({ a, b, t });
  }
  for (let { a, b, t } of targets) {
    const w = t.w / 2 || 48,
      h = t.h / 2 || 16,
      dd = small ? 0.71 : 1;
    let sol = null,
      score = 1e12;
    const trials = [[t.dx * dd, t.dy * dd]];
    for (let R of [48, 74, 102, 133, 162])
      for (let j = 0; j < 16; j++) {
        let r = (j / 8) * PI;
        trials.push([Math.cos(r) * R * dd, Math.sin(r) * R * dd]);
      }
    for (let [dx, dy] of trials) {
      let x = clamp(a + dx, w + 7, W - w - 7),
        y = clamp(b + dy, top + h, cutoff - h);
      if (top + h > cutoff - h) continue;
      if (Math.abs(x - a) < w + 3 && Math.abs(y - b) < h + 4) continue;
      if (used.some((o) => Math.abs(o.x - x) < o.w + w + 6 && Math.abs(o.y - y) < o.h + h + 5)) continue;
      let cost = dist(a, b, x, y) * 0.49 + dist(x, y, a + t.dx * dd, b + t.dy * dd);
      for (let g of targets)
        if (g.t !== t && Math.abs(x - g.a) < w + 4 && Math.abs(y - g.b) < h + 5) cost += 110;
      if (cost < score) {
        score = cost;
        sol = [x, y];
      }
    }
    if (!sol) {
      t.el.hidden = true;
      continue;
    }
    let [x, y] = sol;
    used.push({ x, y, w, h });
    t.el.hidden = false;
    t.el.style.transform = 'translate(' + a + 'px,' + b + 'px)';
    let ln = t.el.firstElementChild;
    ln.style.width = Math.hypot(y - b, x - a) + 'px';
    ln.style.transform = 'rotate(' + Math.atan2(y - b, x - a) + 'rad)';
    t.btn.style.left = x - a + 'px';
    t.btn.style.top = y - b + 'px';
  }
}
function facility(i = -1) {
  const p = roots(id || inside),
    m = exhibits[p];
  if (!m) return;
  modal(
    'facilities',
    m.title,
    '<p>' +
      m.summary +
      '</p>' +
      m.detail
        .map(
          ([label, text], j) =>
            '<div class="feature ' +
            (j === i ? 'pick' : '') +
            '"><h3>' +
            label +
            '</h3><p>' +
            text +
            '</p></div>',
        )
        .join('') +
      '<p class="boundary">' +
      (p >= 40
        ? '依据公开照片重建的设备局部，未确认具体房号。'
        : '该房间按照片独立重建，桌椅布置可能随活动调整。') +
      '</p><p>' +
      link(m.src, '校方介绍 ↗') +
      '　' +
      link(data.indoorRef[id || inside], '参考实拍 ↗') +
      '</p><div class="row"><button id="backScene">继续环视</button><button class="select" id="facNext">' +
      (p === 43 ? '返回校园鸟瞰' : '下一站 · ' + names[colleges[colleges.indexOf(p) + 1]]) +
      '</button></div>',
  );
  on('backScene', close);
  on('facNext', () => {
    close();
    nextFacility();
  });
}
function nextFacility() {
  let p = roots(id || inside),
    idx = colleges.indexOf(p);
  if (inside) setIndoor(0);
  if (idx < 0 || idx === 4) view(74);
  else view(colleges[idx + 1]);
}
function beginWalk() {
  if (changing) return;
  selected = true;
  arrival = false;
  returnStart();
  speed = 2;
  $('speed').textContent = '2×';
  pausedLife = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  leavingAt = performance.now() + (calm ? 0 : 5300);
  start();
  if (!calm) {
    walk.yaw = 0.44;
    walk.pitch = -0.02;
    walk.fov = 56;
  }
  note('中山北路 · 正门外　　拖动环视，按空格可暂停带路', 4200);
}
function visit() {
  if (inside) setIndoor(0);
  view(18);
}
function arriveMessage() {
  if (arrival || inside || seenRooms.size > 0) {
    visit();
    return;
  }
  modal(
    'enter',
    '计算机科学与技术学院',
    '<p>学院位于理科大楼。选中理科大楼后，从中山北路正门连续步行约 714 米，抵达玻璃门前会出现“进入计算机学院”。</p><p>参观点包括 B112、B504、场景重建平台、双臂工作台和实验教学中心。室内以公开照片为依据，各场景独立展示。</p><div class="row"><button id="beginWalk" class="select">从正门出发</button>' +
      (selected ? '<button id="resumeHere">从当前位置带路</button>' : '') +
      '<button id="shortcut">直接预览设施</button></div>',
  );
  on('beginWalk', () => {
    close();
    beginWalk();
  });
  if (selected)
    on('resumeHere', () => {
      close();
      if (id) leave();
      if (!auto) start();
    });
  on('shortcut', () => {
    close();
    visit();
  });
}
function choose(n) {
  if (changing) return;
  if (n === 90) {
    beginWalk();
    return;
  }
  if (inside) setIndoor(0);
  view(n);
}
phaseBtns[0].onclick = () => choose(74);
phaseBtns[1].onclick = () => {
  if ((id && chapter === 0) || !selected) beginWalk();
  else {
    if (inside) setIndoor(0);
    if (id) leave();
    if (!arrival && !auto) start();
    if (arrival) note('已抵达理科大楼，可进入学院参观');
  }
};
phaseBtns[2].onclick = () => {
  if (chapter === 2) {
    if (!id) view(inside);
    else facility();
  } else arriveMessage();
};
on('overview', () => choose(74));
on('visit', visit);
on('explain', () => facility());
on('nextRoom', nextFacility);
function next(i) {
  const p = roots(id);
  if (group === 1) {
    if (id === 74) {
      const n = campus.find((j) => !marked.has(j)) || 90;
      choose(i > 0 ? n : 56);
    } else {
      let j = campus.indexOf(p) + i;
      choose(campus[j] || 74);
    }
  } else if (group === 2) {
    let j = colleges.indexOf(p) + i;
    if (j >= colleges.length) choose(74);
    else if (j < 0) choose(43);
    else view(colleges[j]);
  } else {
    let j = lane.indexOf(p) + i;
    if (i > 0 && p === 73 && arrival) {
      visit();
      return;
    }
    view(lane[(j + lane.length) % lane.length]);
  }
}
on('forward', () => next(1));
function drawStrip(items, selectedId, previous) {
  const strip = $('strip');
  if (strip.dataset.g !== String(group)) {
    strip.dataset.g = String(group);
    strip.innerHTML = items
      .map(
        (n) =>
          '<button data-view="' +
          n +
          '" aria-label="' +
          names[n] +
          '" style="background-image:linear-gradient(transparent 58%,#050d1460),url(data:image/jpeg;base64,' +
          data.sm[n === 90 ? 76 : n] +
          ')"><b></b><span>' +
          names[n] +
          '</span></button>',
      )
      .join('');
    strip.querySelectorAll('button').forEach((b) => (b.onclick = () => choose(+b.dataset.view)));
  }
  strip.querySelectorAll('button').forEach((b, j) => {
    let n = +b.dataset.view,
      done = group === 1 ? marked.has(n) : group === 2 && seenRooms.has(n);
    b.classList.toggle('active', n === selectedId);
    b.classList.toggle('seen', done && n !== selectedId);
    b.firstElementChild.textContent =
      n === 90
        ? '目的地'
        : n === 74
          ? '◎'
          : done && n !== selectedId
            ? '✓'
            : String(group === 1 ? j : j + 1).padStart(2, '0');
  });
  const active = strip.querySelector('.active');
  if (active)
    active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: previous ? 'smooth' : 'instant' });
}
function panel(n, previous) {
  const p = roots(n),
    land = group === 1,
    room = group === 2,
    route = group === 0,
    main = land ? routes : room ? colleges : lane;
  const ix = main.indexOf(p),
    m = exhibits[p],
    complete = marked.size === campus.length;
  if (land && p !== 74) marked.add(p);
  if (room) seenRooms.add(p);
  phase(land ? 0 : room ? 2 : 1);
  document.body.classList.add('panoramic');
  $('foot').hidden = $('progress').hidden = $('pad').hidden = true;
  $('panels').hidden = false;
  $('pk').textContent = land
    ? '中北校区　/　360° 模型全景　·　' + marked.size + ' / 7 已看'
    : room
      ? '计算机科学与技术学院　/　' + (ix + 1) + ' · 5　' + m.tag
      : '沿途模型全景　/　' + (ix + 1) + ' · ' + lane.length;
  $('title').textContent =
    land && p === 74
      ? '华东师范大学 · 中北校区'
      : room
        ? m.title
        : n === 61
          ? '中山北路正门'
          : n === 73
            ? '理科大楼入口'
            : names[n];
  $('pHint').textContent = room
    ? m.summary
    : land && p === 74 && complete
      ? '七处地标已看完。选中理科大楼，沿华夏路走到计算机学院。'
      : intros[n] || intros[p] || '拖动环视，滚轮缩放。选择“从这里走”进入步行场景。';
  $('overview').hidden = !land || p === 74 || p === 56;
  $('toRoom').hidden = $('explain').hidden = !room;
  $('here').hidden = !route || !lane.includes(n);
  $('exit').hidden = !route && !room && !(land && selected);
  $('exit').textContent = land
    ? '回到步行'
    : room
      ? inside
        ? '返回室内'
        : arrival
          ? '返回楼前'
          : selected
            ? '回到步行'
            : '回到鸟瞰'
      : selected
        ? '返回原位'
        : '回到鸟瞰';
  $('forward').hidden = route && !(p === 73 && arrival);
  let go = land
    ? id === 74
      ? campus.find((j) => !marked.has(j)) || 90
      : campus[campus.indexOf(p) + 1] || 74
    : colleges[ix + 1] || 74;
  let action =
    go === 90
      ? '选中理科大楼'
      : go === 74
        ? room
          ? '完成参观'
          : '返回鸟瞰，选目的地'
        : id === 74 && marked.size === 0
          ? '逐点参观'
          : go === 43
            ? '下一站 · 实验中心'
            : '下一站 · ' + names[go].replace(' 会议室', '');
  $('forward').innerHTML = (route ? '进入计算机学院' : action) + ' <span>→</span>';
  $('forward').classList.toggle('dest', go === 90);
  const alt = views[p] || [];
  $('tabs').scrollLeft = 0;
  $('tabs').innerHTML =
    alt.length > 1
      ? alt
          .map(
            (i, j) =>
              '<button class="' +
              (i === id ? 'current' : '') +
              '" data-angle="' +
              i +
              '">' +
              (!j ? '主视角' : names[i]) +
              '</button>',
          )
          .join('')
      : '<span class="legend">' +
        (land
          ? '校园地标　·　点击标记或缩略图'
          : room
            ? '独立重建　·　点标记看设施说明'
            : '沿线视角　·　拖动环视') +
        '</span>';
  $('tabs')
    .querySelectorAll('button')
    .forEach((b) => (b.onclick = () => view(+b.dataset.angle)));
  drawStrip(main, p, previous);
  putPins();
}
async function view(n) {
  if (!data.panos[n]) return;
  dismissVisit();
  let seq = ++request;
  release();
  stop();
  close();
  changing = true;
  let busy = setTimeout(() => note('打开全景…', 1800), 650);
  try {
    if (
      !(await r.picture(n, () => {
        if (ready && !opening) {
          changing = false;
          dissolve();
          changing = true;
        }
      })) ||
      seq !== request
    )
      return;
    const last = id,
      prev = group;
    id = n;
    group = groups.findIndex((g) => g.includes(n));
    pan.yaw = 0;
    pan.pitch = tilt(n) + ({ 74: -0.027, 75: -0.07, 76: -0.07 }[n] || 0);
    pan.fov = { 74: 59, 75: 60, 76: 50, 28: 39, 49: 46, 51: 53, 53: 44, 57: 48, 56: 55 }[n] || 58;
    cam = pan;
    panel(n, !!last && prev === group);
    $('toast').hidden = true;
    dirty = true;
  } catch (e) {
    console.error(e);
    note('全景加载失败，可按 P 重试');
  } finally {
    clearTimeout(busy);
    if (seq === request) changing = false;
  }
}
function quitPano() {
  if (!selected && !inside) {
    if (id === 74) {
      pan.yaw = 0;
      pan.pitch = tilt(74) - 0.027;
      pan.fov = 59;
      dirty = true;
    } else view(74);
    return;
  }
  leave();
}
on('panoButton', () => view(nearest()));
on('prev', () => next(-1));
on('next', () => next(1));
on('exit', quitPano);
on('here', () => {
  selected = true;
  leave(true);
});
on('room', () => view(76));
on('direction', () => {
  if (inside) {
    home();
    return;
  }
  if (arrival) visit();
  else {
    walk.yaw = wayDir;
    walk.pitch = 0.04;
    dirty = true;
  }
});
$('strip').onwheel = (e) => {
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
    $('strip').scrollLeft += e.deltaY;
    e.preventDefault();
  }
};
function close() {
  overlay = '';
  $('dim').hidden = true;
  resetInput();
  dirty = true;
}
function modal(k, title, body) {
  release();
  overlay = k;
  $('panel').classList.toggle('big', k === 'map' || k === 'directory');
  $('panel').classList.toggle('directory', k === 'directory');
  $('mt').textContent = title;
  $('content').innerHTML = body;
  $('dim').hidden = false;
  $('panel').scrollTop = 0;
}
on('close', close);
on('dim', (e) => {
  if (e.target === $('dim')) close();
});
const link = (url, name) => '<a rel="noopener" href="' + url + '" target="_blank">' + name + '</a>';
function routePoint(n) {
  close();
  if (chapter === 0 && n >= 70) {
    beginWalk();
    return;
  }
  choose(n);
}
function showMap() {
  if (overlay === 'map') {
    close();
    return;
  }
  modal(
    'map',
    '校园地图',
    '<p>蓝色箭头是你的步行位置，红线为约 714 米的推荐路线。点红点或地名查看全景，切换全校地图可自选起点。</p><canvas id="atlas" width="2040" height="1020"></canvas><p class="credit">校园模型示意图　·　' +
      link('https://www.openstreetmap.org/copyright', '© OpenStreetMap 贡献者') +
      '　·　' +
      link(
        'https://github.com/ECNU-ICALK/ECNU-3D-Blender/raw/refs/heads/main/data/ECNU-Map-ODbL.zip',
        'ODbL 局部坐标数据 ↗',
      ) +
      '</p><div id="places" class="row">' +
      [61, 63, 65, 66, 67, 68, 70, 71, 72, 73]
        .map((n) => '<button data-n="' + n + '">' + names[n] + '</button>')
        .join('') +
      '</div>',
  );
  const cv = $('atlas');
  const places = $('places');
  const swap = document.createElement('button');
  swap.id = 'campusMap';
  swap.textContent = '全校地图 · 自选起点';
  const text = cv.previousElementSibling;
  const intro = text.textContent;
  text.after(swap);
  const atlasButton = document.createElement('button');
  atlasButton.id = 'indexFromMap';
  atlasButton.textContent = '楼宇与院系　↗';
  atlasButton.onclick = () => indexBook.show();
  swap.after(atlasButton);
  const layout = document.createElement('div'),
    picker = document.createElement('aside');
  layout.id = 'campusLayout';
  picker.id = 'campusPlaces';
  cv.before(layout);
  layout.append(cv, picker);
  const walks = [
    ['中山北路', '正门外看公交', 422.45, 97.61, 432, 105, 0.012],
    ['大夏书店', '校门北侧街景', 418, 97, 408, 112, 0.092],
    ['华夏路', '梧桐与骑车人', 341, 73.4, 313, 65.4, 0.043],
    ['大草坪', '朝北看群贤堂', 287, 106, 282, 169, 0.05],
    ['图书馆', '沿河的林荫路', 101, 91, 67, 133, 0.18],
    ['共青场', '田径跑道与双塔', -141, 152, -155, 82, 0.074],
    ['理科大楼', '阶梯旁的赠石', -153.9, 57.38, -156.59, 56.68, -0.09],
    ['南操场', '跑道与看台', -122, -404, -116, -372, 0.014],
  ];
  picker.innerHTML =
    '<h3>从这里出发</h3>' +
    walks
      .map(
        ([name, hint], i) =>
          '<button data-walk="' +
          i +
          '"><span>' +
          name +
          '<small>' +
          hint +
          '</small></span><b>↗</b></button>',
      )
      .join('');
  picker.querySelectorAll('[data-walk]').forEach(
    (button, j) =>
      (button.onclick = () => {
        const [, , x, y, a, b, pitch] = walks[j];
        relocate(x, y, a, b, pitch, j);
      }),
  );
  let whole = road.near(walk.x, walk.y).d > 67;
  function refresh() {
    swap.textContent = whole ? '查看导览路线' : '全校地图 · 自选起点';
    places.hidden = whole;
    picker.hidden = !whole;
    layout.classList.toggle('expanded', whole);
    text.textContent = whole
      ? '点击道路或空地自由行走，也可选择下方地点。蓝点是你的位置，红线通往理科大楼。按 R 回正门。'
      : intro;
    cv.width = whole ? 1800 : 2040;
    cv.height = whole ? 2400 : 1020;
    if (auto && goals.length) text.textContent += ' 绿色虚线表示接回主路的路径。';
    if (whole) board.campus(cv, walk, auto ? goals : null);
    else board.map(cv, walk, true, id && group === 0 ? data.cam[id] : null, auto ? goals : null);
  }
  swap.onclick = () => {
    whole = !whole;
    refresh();
  };
  refresh();
  function relocate(x, y, targetX, targetY, pitch = 0.028, index = -1) {
    for (let d = 0; d <= (index < 0 ? 10 : 16); d += 0.55)
      for (let a = 0; a < 6.28; a += 0.28) {
        const X = x + d * Math.cos(a),
          Y = y + d * Math.sin(a);
        if (
          !road.landing(X, Y) ||
          !road.landing(X + 0.48, Y) ||
          !road.landing(X - 0.48, Y) ||
          !road.landing(X, Y + 0.48) ||
          !road.landing(X, Y - 0.48)
        )
          continue;
        const n = road.near(X, Y);
        let yaw = vector(X, Y, targetX ?? n.x, targetY ?? n.y),
          ok = false;
        for (let off of [0, 0.42, -0.42, 0.94, -0.94, 1.57, -1.57, 2.45, -2.45, 3.14]) {
          if (index >= 0 && Math.abs(off) > 0.42) break;
          if (road.clear(X, Y, X + Math.sin(yaw + off) * 2.1, Y + Math.cos(yaw + off) * 2.1)) {
            yaw += off;
            ok = true;
            break;
          }
        }
        if (!ok) continue;
        stop();
        selected = true;
        setIndoor(0);
        leave();
        trail = [];
        if (index >= 0) {
          lifeTime = [1.56, 0, 1.3, 4, 5, 13, 7, 14][index];
          pausedLife = false;
          r.time(lifeTime);
        }
        Object.assign(walk, { x: X, y: Y, z: height(X, Y) + 1.62, yaw, pitch, fov: index === 6 ? 52 : 61 });
        dirty = true;
        info();
        note('自由行走 · 按 M 选位置，R 回正门');
        return;
      }
    text.textContent = '请点校内道路或空地，避开建筑、水域和围墙。';
  }
  cv.onclick = (e) => {
    if (whole) {
      const b = cv.getBoundingClientRect();
      relocate(((e.clientX - b.left) / b.width) * 900 - 370, 550 - ((e.clientY - b.top) / b.height) * 1200);
      return;
    }
    let n = board.clicked(e, cv);
    if (n) routePoint(n);
  };
  $('places')
    .querySelectorAll('button')
    .forEach((b) => (b.onclick = () => routePoint(+b.dataset.n)));
}
on('mini', showMap);
on('mapBtn', showMap);
function refs(k) {
  if (!k && ((id && group === 2) || (!id && inside))) {
    modal(
      'indoorRef',
      '学院室内实拍',
      '<p>B504 和 B112 按公开照片重建。科研设备只还原可见部分，场景间没有推测的楼内连通关系。</p>' +
        colleges
          .map(
            (i) =>
              '<div class="ref"><strong>' +
              exhibits[i].title +
              '</strong>　' +
              link(data.indoorRef[i], '原图 ↗') +
              '</div>',
          )
          .join('') +
        '<p>图片权利归原作者，查看链接需联网。</p><button id="outRef">沿途实拍依据</button>',
    );
    on('outRef', () => refs('science'));
    return;
  }
  const sets = [
    ['east', '正门'],
    ['avenue', '华夏路'],
    ['bridge', '丽娃河'],
    ['west', '校训碑'],
    ['science', '理科大楼'],
  ];
  const m = id
    ? id === 60 || [44, 45, 46].includes(id)
      ? 61
      : group === 2
        ? 73
        : [54, 56, 75, 32].includes(id)
          ? 67
          : [28, 49, 50, 51, 52, 53, 57, 58, 74].includes(id)
            ? 64
            : id
    : nearest();
  k =
    k ||
    (m <= 62 ? 'east' : m <= 64 || m === 66 ? 'avenue' : m <= 67 ? 'bridge' : m < 70 ? 'west' : 'science');
  let list = data.refs.filter((a) => a.area === k);
  modal(
    'refs',
    '实拍依据',
    '<p>以下 22 张公开图片用于比对建筑、路面和植物。点开原图或报道需联网，权利归原作者。漫游和全景均为三维重建。</p><div class="row" id="reftabs">' +
      sets.map(([s, t]) => '<button class="' + (s === k ? 'select' : '') + '">' + t + '</button>').join('') +
      '</div>' +
      list
        .map(
          (a) =>
            '<div class="ref"><strong>' +
            a.title +
            '</strong><p>' +
            a.detail +
            '</p>' +
            link(a.img, '实拍原图 ↗') +
            link(a.url, '来源页 ↗') +
            '</div>',
        )
        .join('') +
      '<p>建筑位置参照校园地图和道路数据。树木、台阶、铺装和部分外墙按可见特征估算，不代表现场测量成果。' +
      link('https://github.com/ECNU-ICALK/ECNU-3D-Blender/blob/main/docs/LANDMARKS.md', '查看地标图录 ↗') +
      '</p>',
  );
  $('reftabs')
    .querySelectorAll('button')
    .forEach((b, i) => (b.onclick = () => refs(sets[i][0])));
}
on('refs', () => refs());
function help() {
  modal(
    'help',
    '漫游与画质',
    '<p>按 B 查看楼宇与院系，搜索地址后可在楼前步行或拖动俯瞰。按 M 打开校园地图。正门外的公交与校内人流为动画模拟，不代表实时车次和行人。全景为静态模型渲染。</p><p>在校园全景里点开任一标记，或按“逐点参观”依次看七处地标。点红色的“理科大楼”后，从正门以 2 倍速自动出发。可切换 1、2、4 倍速。抵达门口，点“进入计算机学院”，按标记了解设施。</p><div class="bindings"><kbd>W A S D</kbd>前后左右移动　<kbd>Shift</kbd>加速<br><kbd>← →</kbd>转向　<kbd>↑ ↓</kbd>前进后退　<kbd>Q E</kbd>低头抬头<br><kbd>P</kbd>切换全景　<kbd>M</kbd>地图与全校漫游　<kbd>L</kbd>暂停人车　<kbd>R</kbd>回正门<br><kbd>空格</kbd>开始或暂停带路　<kbd>H</kbd>隐藏或显示界面　<kbd>F</kbd>全屏</div><p>按住鼠标拖动环视，滚轮或双指缩放。点击上方的定位标记图标，可隐藏或显示标记。点底部鼠标图标后移动鼠标即可转头，按 Esc 松开。触屏用左下摇杆移动，右侧拖动环视。点击左下方的方向箭头可转向主路。</p><div class="row"><button id="quality">切换到' +
      (r.low ? '高清' : '流畅') +
      '画质</button><button id="restart">回到正门</button><button id="seeIndoor" class="select">学院室内全景</button></div><h3>一路走到理科大楼</h3><p>从中山北路正门沿华夏路过赤水桥，绕过办公楼前的绿岛，经丽虹桥和校训碑走向理科大楼。按 M 后选择“全校地图 · 自选起点”，再点一个地名或可通行的空地，即可到操场、图书馆等区域自由走动。自动带路会先尝试绕开障碍回主路，按移动键即可接管。如被围网隔开，可留在原地或选择切换到附近可接回主路的位置。</p><p>全景中用左右方向键切换，按 P 或 Esc 返回原位，保留步行朝向。“从这里走”会以选中全景的方向回到对应路段。想看近处建筑，可用滚轮放大。</p><h3>计算机科学与技术学院</h3><p>学院位于理科大楼。公开照片不足以核实从玻璃门到教室的路线，B504、B112 和科研设备场景独立展示。打开室内全景后，点“室内自由行走”进入独立房间。“返回校园”会回到你进屋前站的位置。</p><p>步行与全景来自同一个校园项目，地标及室内另有早期机位，开门状态或光照可能有差异。景观、位置和尺度均有估算，仅供漫游体验。</p><p class="credit">' +
      link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors · ODbL') +
      '　' +
      link('https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky', '天空 · Poly Haven CC0') +
      '　Three.js · MIT</p><p class="credit">' +
      link('https://github.com/ECNU-ICALK/ECNU-3D-Blender', 'ECNU-ICALK · 走进中北') +
      '　原创代码 MIT　' +
      link('https://creativecommons.org/licenses/by/4.0/', '原创模型和渲染 CC BY 4.0') +
      '</p>',
  );
  on('quality', () => {
    r.quality();
    close();
    note(r.low ? '已切换至流畅画质' : '已切换至高清画质');
  });
  on('restart', returnStart);
  on('seeIndoor', () => {
    close();
    arriveMessage();
  });
}
on('help', help);
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    note('请使用浏览器的全屏按钮');
  }
}
on('full', fullscreen);
on('lock', async () => {
  try {
    await stage.requestPointerLock();
    note('移动鼠标环视 · Esc 松开');
  } catch {
    note('浏览器未开启跟随模式，可拖动环视');
  }
});
document.onpointerlockchange = () => {
  $('reticle').hidden = !document.pointerLockElement;
  pointer = null;
};
document.onmousemove = (e) => {
  if (document.pointerLockElement) {
    adjust(-e.movementX, -e.movementY);
  }
};
const fingers = new Map();
function span() {
  const [a, b] = [...fingers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
}
stage.onpointerdown = (e) => {
  if (document.pointerLockElement || !ready || fingers.size >= 2) return;
  stage.setPointerCapture(e.pointerId);
  pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
  fingers.set(e.pointerId, pointer);
};
stage.onpointermove = (e) => {
  if (!fingers.has(e.pointerId)) return;
  const pt = fingers.get(e.pointerId),
    before = fingers.size > 1 ? span() : 0;
  if (!before) adjust(e.clientX - pt.x, e.clientY - pt.y);
  pt.x = e.clientX;
  pt.y = e.clientY;
  if (before) {
    const target = overhead || cam;
    target.fov = clamp((target.fov * before) / Math.max(span(), 2), 23, 88);
    dirty = true;
  }
};
stage.onpointercancel =
  stage.onlostpointercapture =
  stage.onpointerup =
    (e) => {
      fingers.delete(e.pointerId);
      pointer = fingers.values().next().value || null;
    };
stage.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (overhead) {
      overhead.fov = clamp(overhead.fov + e.deltaY * 0.04, 21, 78);
      dirty = true;
      return;
    }
    cam.fov = clamp(cam.fov + e.deltaY * 0.039, 23, 88);
    dirty = true;
  },
  { passive: false },
);
const joypad = $('pad');
joypad.onpointerdown = (e) => {
  if (pad >= 0) return;
  pad = e.pointerId;
  joypad.setPointerCapture(pad);
  joypad.onpointermove(e);
  if (auto) stop();
};
joypad.onpointermove = (e) => {
  if (e.pointerId !== pad) return;
  let rc = joypad.getBoundingClientRect(),
    dx = e.clientX - rc.left - 0.5 * rc.width,
    dy = e.clientY - rc.top - 0.5 * rc.height,
    m = Math.max(1, Math.hypot(dx, dy) / 30);
  joy = [dx / m / 30, dy / m / 30];
  joypad.firstElementChild.style.transform = 'translate(' + dx / m + 'px,' + dy / m + 'px)';
};
joypad.onpointerup =
  joypad.onpointercancel =
  joypad.onlostpointercapture =
    (e) => {
      if (pad === e.pointerId) {
        pad = -1;
        joy = [0, 0];
        joypad.firstElementChild.style.transform = '';
      }
    };
window.onkeydown = (e) => {
  if (!ready || e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.code;
  if (k === 'Escape') {
    if (overlay) close();
    else if (overhead) arrive(visiting, false);
    else if (visiting) dismissVisit();
    else if (id || changing) quitPano();
    else if (!visible) hud();
    else if (inside) home();
    else stop();
    return;
  }
  if (e.target instanceof HTMLInputElement) return;
  if (k === 'KeyB' && !e.repeat) {
    if (overlay === 'directory') close();
    else indexBook.show();
    return;
  }
  if (k === 'KeyM' && !e.repeat) {
    showMap();
    return;
  }
  if (overlay === 'map' && k === 'KeyR') {
    returnStart();
    return;
  }
  if (overlay) return;
  if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault();
  keys.add(k);
  if (e.repeat) return;
  switch (k) {
    case 'KeyL':
      pausedLife = !pausedLife;
      note(pausedLife ? '已暂停人车与风景动画' : '已恢复人车与风景动画');
      break;
    case 'KeyR':
      returnStart();
      break;
    case 'KeyH':
      hud();
      break;
    case 'KeyF':
      fullscreen();
      break;
    case 'KeyP':
      id || changing ? quitPano() : view(nearest());
      break;
    case 'Space':
      id ? next(1) : inside ? nextFacility() : start();
      break;
    case 'ArrowRight':
    case 'ArrowLeft':
      if (id) next(k === 'ArrowRight' ? 1 : -1);
      break;
    case 'Slash':
      help();
      break;
  }
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = resetInput;
document.onvisibilitychange = () => {
  resetInput();
  last = performance.now();
  dirty = true;
};
window.onresize = () => {
  if (!ready) return;
  r.size(!!id);
  if (id) putPins();
  dirty = true;
};
board.img.onload = () => (dirty = true);
stage.onwebglcontextlost = (e) => {
  e.preventDefault();
  $('loading').hidden = false;
  $('status').textContent = '显卡连接已中断。请刷新页面后重试。';
};
async function run() {
  road = course(data.route, new Uint8Array(await unpack(data.block)));
  data.block = '';
  r = await renderer(stage, data, road.plant, (s) => ($('status').textContent = s));
  stop();
  info();
  const target = Number(location.hash.slice(1));
  await view(data.panos[target] ? target : 74);
  if (location.search.includes('studio'))
    window.studio = {
      indexBook,
      arrive,
      flyCam,
      road,
      r,
      walk,
      stage,
      frame(x, y, z, yaw, pitch, fov, t) {
        ready = false;
        r.time(t);
        r.draw({ x, y, z, yaw, pitch, fov }, false);
        return stage.toDataURL('image/jpeg', 0.957).split(',')[1];
      },
    };
  ready = true;
  opening = false;
  dirty = true;
  last = performance.now();
  loop(last);
  requestAnimationFrame(() => {
    $('loading').hidden = true;
    dirty = true;
  });
  setTimeout(() => ($('hint').style.opacity = 0), 14500);
}
run().catch((e) => {
  console.error(e);
  $('status').textContent = '场景加载失败，请用开启硬件加速的新版 Chrome 打开此文件。';
});
