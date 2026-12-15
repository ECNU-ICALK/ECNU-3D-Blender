(() => {
  const $ = selector => document.querySelector(selector);
  const views = [
    ['river', '丽娃河 · 泛舟读书', '丽娃河上，师生在木船上读书的三维场景'],
    ['gate', '中山北路 · 正门', '中山北路上的华东师范大学校门'],
    ['green', '群贤堂 · 大草坪', '从空中看群贤堂前的大草坪'],
    ['air', '丽娃河两岸 · 校园全景', '俯瞰丽娃河两岸的中北校园']
  ];
  const image = $('#view');
  let current = 0;
  async function change(step) {
    current = (current + views.length + step) % views.length;
    const [key, name, alt] = views[current];
    const photo = new Image();
    photo.src = './home/' + key + '.webp';
    try {
      await photo.decode();
      if (key !== views[current][0]) return;
      image.className = key;
      image.alt = alt;
      image.src = photo.src;
      $('#scene small').textContent = '0' + (current + 1) + ' / 04';
      $('#scene').lastChild.textContent = ' ' + name;
    } catch {
      if (key === views[current][0]) $('#scene').lastChild.textContent = ' 加载失败，请切换景观';
    }
  }
  $('#prev').onclick = () => change(-1);
  $('#next').onclick = () => change(1);
  $('.scenes').hidden = false;

  const tabs = document.querySelectorAll('[data-filter]');
  const movies = document.querySelectorAll('[data-genre]');
  function select(tab) {
    const key = tab.dataset.filter;
    tabs.forEach(button => button.setAttribute('aria-pressed', button === tab));
    for (const movie of movies) movie.hidden = key !== 'all' && !movie.dataset.genre.split(' ').includes(key);
  }
  for (const tab of tabs) tab.onclick = () => select(tab);
  select(tabs[0]);
  $('.filters').hidden = false;
})();
