import places from './atlas.json';

// 地址记录独立于模型轮廓。同一建筑可以对应多个院系，未定位的单位没有三维跳转。
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const link = (url, text) =>
  /^https:\/\//.test(url || '')
    ? '<a target="_blank" rel="noopener" href="' + esc(url) + '">' + esc(text) + ' ↗</a>'
    : '';
const norm = (s) => s.toLowerCase().replace(/[\s·、（()）]/g, '');
const official = 'https://lxs.ecnu.edu.cn/3f/46/c47490a671558/page.htm';
// 简称只用于检索，完整单位名称和证据仍以每条记录为准。
const aliases = [
  ['计算机科学与技术学院', '计算机学院 计科 计院 B112 B504'],
  ['心理与认知科学学院', '心理学院'],
  ['数据科学与工程学院', '数据学院'],
  ['化学与分子工程学院', '化学学院'],
  ['经济与管理学院', '经管学院'],
  ['地理科学学院', '地理学院'],
  ['软件工程学院', '软件学院'],
  ['政治与国际关系学院', '国关学院'],
  ['体育与健康学院', '体育学院'],
];
const labels = places.map((a) => {
  const extra = aliases
    .filter(([name]) => a.units.some((u) => u.unit.includes(name)))
    .map(([, alias]) => alias);
  return [a.name, a.alias || '', a.area, ...a.units.map((u) => u.unit), ...extra].filter(Boolean).map(norm);
});
const visible = places.filter((a) => a.section !== '其他轮廓');
export function directory({ modal, openPlace, map, panorama, album }) {
  const img = new Image();
  img.src = 'data:image/svg+xml;base64,' + map;
  let filter = '常用',
    query = '',
    current = places.find((a) => a.name === '文科大楼'),
    matched = [],
    tour = [],
    activeTourItem = null;
  const sections = ['常用', '教学科研', '场馆服务', '校园生活', '户外景观', '其余条目'];
  function show(start) {
    if (start) {
      filter = '常用';
      query = '';
      current = start;
      if (start.section === '其他轮廓') filter = '其余条目';
    }
    modal(
      'directory',
      '楼宇与院系',
      `
  <div class="finder">
    <section class="shelf">
      <input id="lookup" type="search" placeholder="搜楼名、学院、设施或编号" aria-label="查询全校楼宇和院系" autocomplete="off"/>
      <div id="categories">${sections.map((s, i) => '<button data-category="' + i + '">' + s + '</button>').join('')}</div>
      <div id="resultCount"></div><div id="addresses"></div>
    </section>
    <section id="brief"></section>
  </div>`,
    );
    const field = $('lookup');
    field.value = query;
    function select(a) {
      current = a;
      for (let el of $('addresses').children) el.classList.toggle('picked', el.dataset.item === a?.key);
      const brief = $('brief');
      brief.scrollTop = 0;
      if (!a) {
        brief.innerHTML = '<div class="noHits">没有找到匹配项。<br>可以试试“心理”“教育”或“河西”。</div>';
        return;
      }
      const units = a.units
        .map(
          (u) =>
            '<section><strong>' +
            esc(u.unit) +
            '</strong> ' +
            link(u.url, '来源') +
            '<p>' +
            esc(u.note) +
            '</p></section>',
        )
        .join('');
      const ground = a.walk ? '<button class="select" id="atGround">到这里步行　→</button>' : '';
      const air = a.walk ? '<button id="atAir">环绕俯瞰</button>' : '';
      const go = a.name === '理科大楼' ? '<button id="atCS">从正门去计算机学院</button>' : '';
      const preview = album[a.key];
      const picture = preview
        ? '<figure><img alt="' +
          esc(a.name) +
          '模型预览" src="data:image/jpeg;base64,' +
          preview +
          '"><figcaption>模型预览</figcaption></figure>'
        : '';
      const mapWidth = preview ? 504 : 1032;
      const header = a.walk
        ? '<div class="siteView">' +
          picture +
          '<canvas id="location" width="' +
          mapWidth +
          '" height="315" aria-label="楼宇在校园中的位置及起点"></canvas></div>'
        : '';
      brief.innerHTML =
        '<div class="keyline">' +
        esc(a.area) +
        '　/　' +
        esc(a.class) +
        (a.tag ? '　/　校图 ' + esc(a.tag) : '') +
        '</div><h3>' +
        esc(a.name) +
        '</h3>' +
        header +
        '<div class="choices">' +
        ground +
        air +
        go +
        '</div><p>' +
        esc(a.notes) +
        '</p>' +
        (units ? '<h4>院系、设施与活动记录</h4>' + units : '') +
        '<div class="footnote">' +
        [
          link(a.ref, '场景依据'),
          a.walk ? link(official, '校方地图') : '',
          a.poly ? link('https://www.openstreetmap.org/' + (a.osm || 'way') + '/' + a.key, '建筑轮廓') : '',
        ]
          .filter(Boolean)
          .join('　') +
        '</div>' +
        '<p class="sourceHint">建筑名称与使用单位分列。标记参考不同年份的公开资料，尺寸与外观有估算。地图 © OpenStreetMap contributors。</p>';
      if (a.walk) {
        const canvas = $('location');
        const paint = () => draw(canvas, a);
        if (img.complete && img.naturalWidth) paint();
        else img.onload = paint;
        $('atGround').onclick = () => goTo(a, false);
        $('atAir').onclick = () => goTo(a, true);
      }
      if ($('atCS')) $('atCS').onclick = panorama;
    }
    function render() {
      const q = norm(query);
      const list = $('addresses');
      const code = /^\d{1,2}$/.test(q) ? q.padStart(2, '0') : q;
      const exact = (a) => norm(a.tag) === code || norm(a.key) === q;
      const rank = (a) =>
        exact(a) || norm(a.name) === q
          ? 0
          : norm(a.name).startsWith(q)
            ? 1
            : norm(a.name).includes(q)
              ? 2
              : norm(a.alias || '').includes(q)
                ? 3
                : 4;
      matched = places.filter((a, i) =>
        q
          ? exact(a) || labels[i].some((text) => text.includes(q))
          : filter === '常用'
            ? visible.includes(a)
            : filter === '其余条目'
              ? ['其他轮廓', '校图标记', '待定位'].includes(a.section)
              : a.section === filter,
      );
      if (q) matched.sort((a, b) => rank(a) - rank(b));
      for (const [j, b] of [...$('categories').children].entries())
        b.classList.toggle('picked', !q && sections[j] === filter);
      $('resultCount').textContent =
        matched.length + ' 个条目' + (q ? '  ·  搜索全部区域' : '  ·  选择后查看位置与资料');
      list.replaceChildren();
      matched.forEach((a) => {
        const b = document.createElement('button');
        b.dataset.item = a.key;
        const match = q && a.units.find((v) => norm(v.unit).includes(q));
        b.innerHTML =
          '<i>' +
          esc(a.tag || '·') +
          '</i><span>' +
          esc(a.name) +
          '<small>' +
          esc(match?.unit || a.area + ' / ' + a.class) +
          '</small></span><b>›</b>';
        b.onclick = () => select(a);
        list.append(b);
      });
      select(matched.includes(current) ? current : matched[0]);
      const active = list.querySelector('.picked');
      list.scrollTop = active ? Math.max(0, active.offsetTop - list.clientHeight * 0.35) : 0;
    }
    field.oninput = () => {
      query = field.value;
      current = null;
      render();
    };
    field.onkeydown = (e) => {
      if (e.key === 'Enter' && current?.walk && !e.isComposing) goTo(current, false);
    };
    [...$('categories').children].forEach(
      (b, j) =>
        (b.onclick = () => {
          filter = sections[j];
          query = field.value = '';
          render();
        }),
    );
    render();
  }
  function draw(canvas, a) {
    const c = canvas.getContext('2d'),
      W = canvas.width,
      H = canvas.height;
    c.fillStyle = '#e0e9e4';
    c.fillRect(0, 0, W, H);
    const inset = W < 600 ? 123 : 194;
    const [x, y, u, v] = a.walk;
    const scale = Math.min(
      (W - inset - 32) / (Math.max(Math.abs(x - a.x), a.r * 0.56, 42) * 2.25),
      H / (Math.max(Math.abs(y - a.y), a.r * 0.56, 42) * 2.25),
    );
    const screen = (x, y) => [(W - inset) * 0.5 + (x - a.x) * scale, H * 0.5 + (a.y - y) * scale];
    c.drawImage(img, ...screen(-370, 550), 900 * scale, 1200 * scale);
    if (a.poly) {
      c.beginPath();
      for (let p of a.poly) c.lineTo(...screen(...p));
      c.closePath();
      c.fillStyle = 'rgba(148,41,58,.71)';
      c.fill();
      c.strokeStyle = '#881a35';
      c.lineWidth = 4;
      c.stroke();
    } else {
      c.beginPath();
      c.arc(...screen(a.x, a.y), 16, 0, 7);
      c.fillStyle = '#992743';
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = '#fff';
      c.stroke();
    }

    c.save();
    c.translate(...screen(x, y));
    c.rotate(Math.atan2(u - x, v - y));
    c.beginPath();
    c.moveTo(0, -21);
    c.lineTo(14, 14);
    c.lineTo(0, 9);
    c.lineTo(-14, 14);
    c.closePath();
    c.fillStyle = '#175456';
    c.fill();
    c.strokeStyle = 'white';
    c.lineWidth = 4;
    c.stroke();
    c.restore();
    // 右上方总图保留全校方位，左侧局部显示对应的楼体及观察方向。
    c.fillStyle = '#fff';
    c.beginPath();
    const q = (inset - 16) / 900;
    const left = W - inset - 4;
    c.roundRect(left - 7, 11, inset - 2, q * 1200 + 14, 12);
    c.fill();
    c.drawImage(img, left, 18, 900 * q, 1200 * q);
    c.beginPath();
    c.arc(left + (a.x + 370) * q, 18 + (550 - a.y) * q, 9, 0, 7);
    c.fillStyle = '#aa2342';
    c.fill();
    c.strokeStyle = 'white';
    c.lineWidth = 3;
    c.stroke();
  }
  function goTo(a, fly) {
    current = activeTourItem = a;
    tour = matched.filter((v) => v.walk);
    if (tour.length < 2) tour = (a.section === '其他轮廓' ? places : visible).filter((v) => v.walk);
    openPlace(a, fly);
  }
  function step(delta, fly) {
    if (!tour.length) return;
    current = activeTourItem = tour[(tour.indexOf(activeTourItem) + tour.length + delta) % tour.length];
    openPlace(current, fly);
  }
  return { show, step, places };
}
