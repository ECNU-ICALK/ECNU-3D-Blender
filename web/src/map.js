const segs = [
  [61, '东门', 398, 90, 7, -33],
  [64, '大草坪', 289, 59, 5, -41],
  [65, '赤水桥', 212, 36, 5, 37],
  [66, '办公楼', 124, 23, -5, -32],
  [67, '丽虹桥', 42, -10, 16, 39],
  [68, '校训碑', -7, -22, -21, -33],
  [70, '转弯处', -114, -26, -3, 38],
  [73, '理科大楼', -178, 58, 11, -36],
];
export function mapTools(data) {
  const img = new Image();
  img.src = 'data:image/svg+xml;base64,' + data.map;
  function connector(ctx, walk, path, u, v, width) {
    if (!path?.length) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(u(walk.x), v(walk.y));
    for (const [x, y] of path) ctx.lineTo(u(x), v(y));
    ctx.strokeStyle = 'white';
    ctx.lineWidth = width + 4;
    ctx.stroke();
    ctx.strokeStyle = '#08716b';
    ctx.lineWidth = width;
    ctx.setLineDash([2 * width, width]);
    ctx.stroke();
    ctx.restore();
  }
  function map(canvas, walk, wide = false, panCam = null, path = null) {
    const ctx = canvas.getContext('2d'),
      w = canvas.width,
      h = canvas.height;
    const z = wide ? w / 680 : w / 143;
    const u = (x) => (wide ? (x + 220) * z : w * 0.5 + (x - walk.x) * z);
    const v = (y) => (wide ? (210 - y) * z : h * 0.5 - (y - walk.y) * z);
    const route = data.route;
    ctx.fillStyle = '#dae5db';
    ctx.fillRect(0, 0, w, h);
    if (img.complete && img.naturalWidth) ctx.drawImage(img, u(-370), v(550), 900 * z, 1200 * z);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let [x, y] of route) ctx.lineTo(u(x), v(y));
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = wide ? 14 : 13;
    ctx.stroke();
    ctx.strokeStyle = '#9f3549';
    ctx.lineWidth = 7;
    ctx.stroke();
    connector(ctx, walk, path, u, v, 7);
    const marker = (x, y, r, c) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = wide ? 4 : 3;
      ctx.strokeStyle = 'white';
      ctx.stroke();
    };
    for (let i = 61; i <= 73; i++) {
      const [, x, y] = data.cam[i];
      marker(u(x), v(y), wide ? 10 : 8, '#9f3549');
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (wide) {
      for (let [, txt, x, y, dx, dy] of segs) {
        let a = u(x + dx),
          b = v(y - dy);
        ctx.beginPath();
        ctx.moveTo(u(x), v(y));
        ctx.lineTo(a, b);
        ctx.strokeStyle = '#68283b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.font = '600 29px system-ui';
        let d = ctx.measureText(txt).width + 36;
        ctx.fillStyle = 'rgba(255,255,252,.98)';
        ctx.beginPath();
        ctx.roundRect(a - d / 2, b - 25, d, 50, 16);
        ctx.fill();
        ctx.fillStyle = '#242b28';
        ctx.fillText(txt, a, b);
      }
      ctx.font = '600 24px system-ui';
      ctx.fillStyle = '#516d67';
      ctx.fillText('华 夏 路', u(188), v(67));
      ctx.fillStyle = '#477584';
      ctx.fillText('丽 娃 河', u(7), v(115));
      ctx.fillStyle = '#344942';
      ctx.fillText('100 m', u(360), v(-94));
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#344942';
      ctx.beginPath();
      ctx.moveTo(u(310), v(-104));
      ctx.lineTo(u(310), v(-110));
      ctx.lineTo(u(410), v(-110));
      ctx.lineTo(u(410), v(-104));
      ctx.stroke();
    }
    const px = u(walk.x),
      py = v(walk.y);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(walk.yaw);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, wide ? 70 : 118, -2.21, -0.93);
    ctx.closePath();
    let grad = ctx.createLinearGradient(0, 0, 0, wide ? -86 : -123);
    grad.addColorStop(0, '#115f86ae');
    grad.addColorStop(1, '#115f8600');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(17, 18);
    ctx.lineTo(0, 11);
    ctx.lineTo(-17, 18);
    ctx.closePath();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'white';
    ctx.stroke();
    ctx.fillStyle = '#15648b';
    ctx.fill();
    ctx.restore();
    if (panCam) marker(u(panCam[1]), v(panCam[2]), 14, '#ec9a32');
    ctx.font = 'bold ' + (wide ? 31 : 32) + 'px system-ui';
    ctx.fillStyle = '#223e32';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffffffdd';
    ctx.strokeText('N', wide ? w - 51 : w * 0.5, wide ? 53 : 32);
    ctx.fillText('N', wide ? w - 51 : w * 0.5, wide ? 53 : 32);
  }
  function clicked(e, cv) {
    let rect = cv.getBoundingClientRect(),
      x = ((e.clientX - rect.left) / rect.width) * 680 - 220,
      y = 210 - ((e.clientY - rect.top) / rect.height) * 340;
    for (let [id, , u, v, dx, dy] of segs)
      if (Math.abs(x - u - dx) < 24 && Math.abs(y - v + dy) < 12) return id;
    let best = 19,
      res = 0;
    for (let id = 61; id <= 73; id++) {
      const [, u, v] = data.cam[id],
        d = Math.hypot(u - x, v - y);
      if (d < best) {
        best = d;
        res = id;
      }
    }
    return res;
  }
  function campus(cv, walk, path = null) {
    const g = cv.getContext('2d');
    g.setTransform(2, 0, 0, 2, 740, 1100);
    if (img.complete) g.drawImage(img, -370, -550, 900, 1200);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    for (const [x, y] of data.route) g.lineTo(x, -y);
    g.strokeStyle = '#fff';
    g.lineWidth = 10;
    g.stroke();
    g.strokeStyle = '#a12942';
    g.lineWidth = 5;
    g.stroke();
    connector(
      g,
      walk,
      path,
      (x) => x,
      (y) => -y,
      5,
    );
    g.textAlign = 'center';
    g.font = 'bold 23px system-ui';
    for (const [txt, x, y] of [
      ['群贤堂', 289, 180],
      ['中山北路正门', 394, 75],
      ['图书馆', 79, 144],
      ['共青场', -108, 151],
      ['理科大楼', -200, 82],
      ['大学生活动中心', -11, 334],
      ['体育馆', 367, 23],
      ['丽娃河', 22, -121],
      ['N ↑', 481, 488],
    ]) {
      g.strokeStyle = '#fffcf3';
      g.lineWidth = 6;
      g.strokeText(txt, x, -y);
      g.fillStyle = '#243d34';
      g.fillText(txt, x, -y);
    }
    g.fillStyle = '#006f99';
    g.strokeStyle = 'white';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(walk.x, -walk.y, 10, 0, 2 * Math.PI);
    g.fill();
    g.stroke();
  }
  return { map, clicked, img, campus };
}
