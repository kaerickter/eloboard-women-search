(() => {
  function setupTournamentMenu() {
    const link = document.querySelector('.site-nav a.cup-tab[href$="jungman-cup.html"]');
    if (!link) return;
    const nav = link.closest('.site-nav');
    const wrapper = document.createElement('div');
    wrapper.className = 'tournament-menu';
    link.before(wrapper);
    wrapper.append(link);

    const isCupPage = location.pathname.endsWith('/jungman-cup.html');
    const isBracketPage = location.pathname.endsWith('/tournament-bracket.html');
    link.textContent = '대회';
    link.href = './new-dream-cup.html';
    link.setAttribute('aria-haspopup', 'true');
    link.setAttribute('aria-expanded', 'false');
    if (isCupPage) link.removeAttribute('aria-current');
    if (isBracketPage || location.pathname.endsWith('/new-dream-cup.html')) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    }

    const submenu = document.createElement('div');
    submenu.className = 'tournament-submenu';
    submenu.setAttribute('aria-label', '대회 하위 메뉴');
    const pages = [
      ['new-dream-cup.html', '판타지유배 뉴드림컵'],
      ['jungman-cup.html', 'K-중만컵'],
      ['tournament-bracket.html', '대진표']
    ];
    submenu.style.minWidth = 'max-content';
    for (const [file, title] of pages) {
      const item = document.createElement('a');
      item.href = './' + file;
      item.textContent = title;
      if (location.pathname.endsWith('/' + file)) {
        item.className = 'is-current';
        item.setAttribute('aria-current', 'page');
      }
      submenu.append(item);
    }
    wrapper.append(submenu);
    const open = () => {
      // 스크롤 가능한 메뉴에서는 overflow를 바꾸지 않고 버튼 아래에 표시한다.
      if (nav.scrollWidth > nav.clientWidth) {
        if (submenu.showPopover && !submenu.matches(':popover-open')) {
          submenu.popover = 'manual';
          submenu.showPopover();
        }
        const rect = link.getBoundingClientRect();
        const zoom = rect.width / link.offsetWidth || 1;
        Object.assign(submenu.style, {position:'fixed', margin:'0',bottom:'auto', top:(rect.bottom / zoom - 2)+'px',
          right:'auto', display:'grid', gap:'4px'});
        const width = submenu.getBoundingClientRect().width;
        submenu.style.left = Math.max(0, Math.min(innerWidth - width, rect.right - width)) / zoom + 'px';
      } else {
        submenu.style.cssText = 'min-width:max-content;display:grid;gap:4px';
        nav.classList.add('tournament-nav-open');
      }
      link.setAttribute('aria-expanded','true');
    };
    const close = () => {
      if (submenu.hidePopover && submenu.matches(':popover-open')) submenu.hidePopover();
      submenu.removeAttribute('popover');
      nav.classList.remove('tournament-nav-open');
      submenu.style.display = 'none';
      link.setAttribute('aria-expanded','false');
    };
    link.addEventListener('click', event => {
      if (matchMedia('(hover: none)').matches) {
        event.preventDefault();
        open();
      }
    });
    document.addEventListener('pointerdown', event => {
      if (!wrapper.contains(event.target) && link.getAttribute('aria-expanded')==='true') close();
    });
    wrapper.addEventListener('mouseenter',open);
    wrapper.addEventListener('mouseleave',() => {
      if (!matchMedia('(hover: none)').matches) close();
    });
    wrapper.addEventListener('focusin',() => {
      if(link.getAttribute('aria-expanded')!=='true') open();
    });
    wrapper.addEventListener('focusout', () => window.setTimeout(() => {
      if (!wrapper.contains(document.activeElement)) close();
    }, 0));
    wrapper.addEventListener('keydown', event => {
      if (event.key === 'Escape') { link.focus(); close(); }
    });
  }

  function setupCalculatorMenu() {
    const link = document.querySelector('.site-nav a.site-tab[href$="match-scoreboard.html"]');
    if (!link || link.closest('.calculator-menu')) return;
    const nav = link.closest('.site-nav');
    const wrapper = document.createElement('div');
    wrapper.className = 'tournament-menu calculator-menu';
    link.before(wrapper);
    wrapper.append(link);

    const isFundingPage = location.pathname.endsWith('/funding-distributor.html');
    const isIntensePage = location.pathname.endsWith('/pubg-intense.html');
    if (isFundingPage || isIntensePage) {
      link.classList.add('active');
      link.removeAttribute('aria-current');
    }
    link.setAttribute('aria-haspopup', 'true');
    link.setAttribute('aria-expanded', 'false');

    const submenu = document.createElement('div');
    submenu.className = 'tournament-submenu calculator-submenu';
    submenu.setAttribute('aria-label', '점수계산기 하위 메뉴');
    submenu.innerHTML = '<a href="./match-scoreboard.html">점수계산기</a><a href="./pubg-intense.html">배그 인텐스모드</a>';
    const current = submenu.querySelector(isIntensePage ? 'a:last-child' : 'a:first-child');
    if (link.classList.contains('active') && !isFundingPage) {
      current.classList.add('is-current');
      current.setAttribute('aria-current', 'page');
    }
    wrapper.append(submenu);
    const open = () => { nav.classList.add('tournament-nav-open'); link.setAttribute('aria-expanded', 'true'); };
    const close = () => { nav.classList.remove('tournament-nav-open'); link.setAttribute('aria-expanded', 'false'); };
    wrapper.addEventListener('mouseenter', open);
    wrapper.addEventListener('mouseleave', close);
    wrapper.addEventListener('focusin', open);
    wrapper.addEventListener('focusout', () => window.setTimeout(() => {
      if (!wrapper.contains(document.activeElement)) close();
    }, 0));
    wrapper.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { close(); link.focus(); }
    });
  }

  function setupBroadcastMenu() {
    const nav = document.querySelector('.site-nav');
    if (!nav || nav.querySelector('a[href="/solo/"]')) return;
    const link = document.createElement('a');
    link.className = 'site-tab';
    link.href = '/solo/';
    link.textContent = '이아깽 방송기록 🔒';
    nav.append(link);
  }

  const css = document.createElement('link');
  css.rel = 'stylesheet';
    css.href = './tournament-nav.css?v=20261210-hide-matchup-university';
  document.head.append(css);
  function setupMenus() {
    setupTournamentMenu(); setupCalculatorMenu(); setupBroadcastMenu();
    const nav=document.querySelector('.site-nav');
    if(nav && !nav.querySelector('a[href="/starwave/"]')){
      const link=document.createElement('a');
      link.href='/starwave/'; link.className='site-tab'; link.textContent='별풍선 집계 🔒';
      nav.append(link);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupMenus);
  else setupMenus();
})();



