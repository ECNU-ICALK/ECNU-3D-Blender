(() => {
  const dialog = document.querySelector('#finder');
  const input = dialog.querySelector('#query');
  const results = dialog.querySelector('#results');
  const feedback = dialog.querySelector('#feedback');
  const popular = ['中山北路正门', '丽虹桥北岸', '群贤堂', '理科大楼', '计算机楼', '图书馆'];
  const resources = [
    ['三代人，一本书', '那扇门 · 下课以后 · 《离散数学》与教师讨论班', './cs-class/?spot=books', '影片片段', '师生'],
    ['分布式量子计算', '前版 · 沙行勉、诸葛晴凤等的量子线路映射', './cs-short/?spot=quantum', '影片片段', 'DQTetris'],
    ['快速磁共振成像', '第 26 版 · 磁共振图像重建', './cs-short/?spot=mri', '影片片段', 'MRI'],
    ['手机长焦与三维重建', '前版 · 林绍辉团队、谭鑫团队的研究', './cs-short/?spot=vision', '影片片段', '抓拍'],
    ['贺樑老师团队与 EduChat', '从数学馆到理科大楼 · 教育大模型', './csfilm/?spot=educhat', '影片片段', '贺梁'],
    ['八盏灯实验', 'EduChat · 试试二进制', './csfilm/#educhat', '互动实验'],
    ['相册翻页', '合影里少了一个人 · Blender 第 08 景', 'https://github.com/ECNU-ICALK/ECNU-3D-Blender/tree/main/witness/learn3d', '制作教程', '翻页'],
    ['Blender 工程与源码', '下载校园底模、动画和学习工程', '#downloads', '资源下载', 'blender'],
    ['全部版本', '从建模试稿到影片成片，按制作阶段浏览', './archive/', '创作档案', '历史版本']
  ].map(([title, detail, url, label, alias]) => ({title, detail, url, label, aliases: alias ? [alias] : []}));
  for (const link of document.querySelectorAll('a.watch')) {
    resources.push({title: link.dataset.title, detail: link.dataset.keywords || '校园放映室',
      url: link.href, label: '在线播放', aliases: link.getAttribute('href')==='./cs-class/' ? ['华师大计算机历史','学科史短版'] : []});
  }

  let places, loading = false;
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s·《》]/g, '');
  function rank(item, query) {
    const title = normalize(item.title);
    const aliases = item.aliases.map(normalize);
    if (title === query) return 0;
    if (aliases.includes(query)) return 1;
    if (title.includes(query)) return 2;
    if (aliases.some(name => name.includes(query))) return 3;
    if (normalize(item.detail).includes(query) || normalize(item.section || '').includes(query)) return 4;
    return Infinity;
  }

  function render() {
    const q = normalize(input.value);
    const entries = places || [];
    const hits = q
      ? entries.concat(resources).map(item => ({item, score: rank(item, q)}))
          .filter(hit => Number.isFinite(hit.score)).sort((a,b) => a.score-b.score).map(hit => hit.item)
      : popular.map(title => entries.find(item => item.title === title)).filter(Boolean);
    const message = loading ? '正在读取地点…' : !places ? '地点索引暂时无法加载，重新打开可重试。' : '';
    if (q && hits.length) feedback.textContent = message + '找到 ' + hits.length + ' 项';
    else feedback.textContent = message || (q ? '未找到结果，试试楼名、院系或片名。' : '常用地点');
    const fragment = document.createDocumentFragment();
    for (const item of hits) {
      const link = document.createElement('a');
      link.href = item.url;
      const info = document.createElement('span');
      const name = document.createElement('strong');
      name.textContent = item.title;
      const detail = document.createElement('small');
      const alias = q && item.aliases.find(a => normalize(a).includes(q) && !normalize(item.detail).includes(normalize(a)));
      detail.textContent = alias && !normalize(item.title).includes(q) ? alias + ' · ' + item.detail : item.detail;
      const kind = document.createElement('em');
      kind.textContent = item.label || (item.url.startsWith('./lesson/') ? '三维视角' : '资料索引');
      info.append(name, detail);
      link.append(info, kind);
      fragment.append(link);
    }
    results.replaceChildren(fragment);
    results.scrollTop = 0;
  }

  async function open() {
    if (dialog.open) return;
    dialog.showModal();
    input.focus();
    input.select();
    if (places || loading) return render();
    loading = true;
    render();
    try {
      const response = await fetch('./home/places.json');
      if (response.ok) places = await response.json();
    } catch { /* Film and download links remain searchable offline. */ }
    loading = false;
    render();
  }

  document.querySelectorAll('[data-search]').forEach(button => button.addEventListener('click', open));
  // The README links directly to the search dialog.
  function fromLink() {
    if (location.hash === '#search') open();
  }
  dialog.addEventListener('close', () => {
    if (location.hash === '#search') history.replaceState(null, '', location.pathname + location.search);
  });
  addEventListener('hashchange', fromLink);
  fromLink();
  document.addEventListener('keydown', event => {
    if (event.isComposing || event.defaultPrevented || dialog.open || event.altKey ||
        event.target.matches('input, textarea, select, [contenteditable]')) return;
    const command = event.ctrlKey || event.metaKey;
    if (command ? event.key.toLowerCase() === 'k' : event.key === '/') {
      event.preventDefault();
      open();
    }
  });
  input.addEventListener('input', render);
  dialog.addEventListener('click', event => {
    const term = event.target.closest('[data-term]');
    if (term) {
      input.value = term.dataset.term;
      input.focus();
      render();
    } else if (event.target.closest('[data-close], a')) dialog.close();
    else if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
  });
  dialog.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
      return;
    }
    const current = event.target;
    if (current !== input && !results.contains(current)) return;
    if (event.key === 'Enter' && current === input) {
      event.preventDefault();
      results.querySelector('a')?.click();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const down = event.key === 'ArrowDown';
      const next = current === input ? (down ? results.firstElementChild : results.lastElementChild)
        : (down ? current.nextElementSibling : current.previousElementSibling);
      (next || input).focus();
    }
  });
})();
