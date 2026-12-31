(() => {
  const NAV_GROUPS = [
    {
      title: 'Memulai',
      items: [
        { id: 'index', title: 'Beranda', href: './index.html' },
        { id: 'installation', title: 'Instalasi & Setup Awal', href: './installation.html' },
      ],
    },
    {
      title: 'Panduan Operasional',
      items: [
        { id: 'kiosk-mode', title: 'Mode Kiosk & Operator', href: './kiosk-mode.html' },
        { id: 'booth-and-output', title: 'Booth, Filter, Cetak & QR', href: './booth-and-output.html' },
        { id: 'template-editor', title: 'Editor Template & Sync', href: './template-editor.html' },
        { id: 'dash-and-payments', title: 'iBooth Dash, QRIS & Remote', href: './dash-and-payments.html' },
      ],
    },
    {
      title: 'Teknis & Referensi',
      items: [
        { id: 'architecture', title: 'Arsitektur & IPC Bridge', href: './architecture.html' },
        { id: 'api-and-database', title: 'API Dash, Database & Edge', href: './api-and-database.html' },
        { id: 'development', title: 'Pengembangan, Build & CI/CD', href: './development.html' },
        { id: 'security', title: 'Keamanan & Lisensi', href: './security.html' },
      ],
    },
    {
      title: 'Bantuan & Rilis',
      items: [
        { id: 'troubleshooting', title: 'Pemecahan Masalah & FAQ', href: './troubleshooting.html' },
        { id: 'changelog', title: 'Riwayat Rilis', href: './changelog.html' },
      ],
    },
  ];

  const FLAT_NAV = NAV_GROUPS.flatMap((g) => g.items);
  const THEME_STORAGE_KEY = 'ibooth-docs-theme';

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') || 'light';
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
    const sunIcon = document.getElementById('theme-icon-sun');
    const moonIcon = document.getElementById('theme-icon-moon');
    if (sunIcon && moonIcon) {
      sunIcon.style.display = theme === 'dark' ? 'block' : 'none';
      moonIcon.style.display = theme === 'dark' ? 'none' : 'block';
    }
  }

  function renderTopbar() {
    const header = document.createElement('header');
    header.className = 'docs-topbar';
    header.innerHTML = `
      <div class="topbar-left">
        <button type="button" class="menu-toggle" id="sidebar-toggle" aria-label="Buka menu navigasi">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <a href="./index.html" class="brand-link">
          <img src="./assets/ibootlogo-cb.png" alt="iBooth Logo" class="brand-logo brand-logo-light" />
          <img src="./assets/ibootlogo-cw.png" alt="iBooth Logo" class="brand-logo brand-logo-dark" />
          <span>iBooth Kiosk Docs</span>
        </a>
        <span class="version-badge">v1.0.0</span>
      </div>
      <div class="topbar-right">
        <button type="button" class="search-trigger" id="search-open-btn" aria-label="Cari dokumentasi">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <span class="search-label">Cari dokumentasi...</span>
          <span class="kbd-shortcut">Ctrl K</span>
        </button>
        <button type="button" class="icon-btn" id="theme-toggle-btn" aria-label="Ubah tema terang/gelap" title="Ubah tema">
          <svg id="theme-icon-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="display:none"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          <svg id="theme-icon-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </button>
        <a href="https://github.com/anywindo/iBooth-Kiosk" target="_blank" rel="noopener noreferrer" class="icon-btn" aria-label="Repositori GitHub iBooth Kiosk" title="GitHub">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
        </a>
      </div>
    `;
    document.body.prepend(header);
  }

  function renderSidebar(currentPageId) {
    const layout = document.querySelector('.docs-layout');
    if (!layout) return;

    const sidebar = document.createElement('aside');
    sidebar.className = 'docs-sidebar';
    sidebar.id = 'docs-sidebar';
    sidebar.setAttribute('aria-label', 'Navigasi Dokumentasi');

    sidebar.innerHTML = NAV_GROUPS.map(
      (group) => `
      <div class="nav-group">
        <div class="nav-group-title">${group.title}</div>
        <ul class="nav-list">
          ${group.items
            .map(
              (item) => `
            <li>
              <a href="${item.href}" class="nav-link ${item.id === currentPageId ? 'is-active' : ''}">${item.title}</a>
            </li>`
            )
            .join('')}
        </ul>
      </div>`
    ).join('');

    const backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    backdrop.id = 'sidebar-backdrop';

    layout.prepend(backdrop);
    layout.prepend(sidebar);

    const toggle = document.getElementById('sidebar-toggle');
    const closeSidebar = () => {
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
    };
    if (toggle) {
      toggle.addEventListener('click', () => {
        sidebar.classList.toggle('is-open');
        backdrop.classList.toggle('is-open');
      });
    }
    backdrop.addEventListener('click', closeSidebar);
  }

  function renderToc() {
    const shell = document.querySelector('.docs-content-shell');
    const main = document.querySelector('.docs-main');
    if (!shell || !main) return;

    const headings = Array.from(main.querySelectorAll('h2[id], h3[id]'));
    if (headings.length === 0) return;

    const toc = document.createElement('aside');
    toc.className = 'docs-toc';
    toc.setAttribute('aria-label', 'Daftar isi halaman');
    toc.innerHTML = `
      <div class="toc-title">Di Halaman Ini</div>
      <ul class="toc-list">
        ${headings
          .map(
            (h) => `
          <li>
            <a href="#${h.id}" class="toc-link ${h.tagName === 'H3' ? 'is-sub' : ''}" data-toc-id="${h.id}">${h.textContent}</a>
          </li>`
          )
          .join('')}
      </ul>
    `;
    shell.appendChild(toc);

    const tocLinks = new Map(
      Array.from(toc.querySelectorAll('.toc-link')).map((a) => [a.getAttribute('data-toc-id'), a])
    );

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            tocLinks.forEach((link) => link.classList.remove('is-active'));
            const active = tocLinks.get(entry.target.id);
            if (active) active.classList.add('is-active');
          }
        }
      },
      { rootMargin: '-80px 0px -70% 0px', threshold: 0 }
    );
    headings.forEach((h) => observer.observe(h));
  }

  function renderPrevNextAndFooter(currentPageId) {
    const main = document.querySelector('.docs-main');
    if (!main) return;

    const idx = FLAT_NAV.findIndex((item) => item.id === currentPageId);
    if (idx !== -1) {
      const prev = idx > 0 ? FLAT_NAV[idx - 1] : null;
      const next = idx < FLAT_NAV.length - 1 ? FLAT_NAV[idx + 1] : null;
      const nav = document.createElement('nav');
      nav.className = 'prev-next';
      nav.setAttribute('aria-label', 'Navigasi halaman');
      nav.innerHTML = `
        ${
          prev
            ? `<a href="${prev.href}" class="prev-next-card"><span class="prev-next-label">&larr; Sebelumnya</span><span class="prev-next-title">${prev.title}</span></a>`
            : '<div></div>'
        }
        ${
          next
            ? `<a href="${next.href}" class="prev-next-card is-next"><span class="prev-next-label">Berikutnya &rarr;</span><span class="prev-next-title">${next.title}</span></a>`
            : '<div></div>'
        }
      `;
      main.appendChild(nav);
    }

    const footer = document.createElement('footer');
    footer.className = 'docs-footer';
    footer.innerHTML = `
      <span>iBooth Kiosk v1.0.0 &bull; Lisensi AGPL-3.0-only</span>
      <span>Dokumentasi Statis untuk GitHub Pages</span>
    `;
    main.appendChild(footer);
  }

  function enhanceCodeBlocks() {
    document.querySelectorAll('.docs-main pre').forEach((pre) => {
      if (pre.closest('.code-block')) return;
      const lang = pre.getAttribute('data-lang') || 'text';
      const wrapper = document.createElement('div');
      wrapper.className = 'code-block';

      const header = document.createElement('div');
      header.className = 'code-header';
      header.innerHTML = `<span>${lang}</span>`;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'copy-btn';
      copyBtn.textContent = 'Salin';
      copyBtn.addEventListener('click', async () => {
        const text = pre.innerText || pre.textContent || '';
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = 'Tersalin!';
          setTimeout(() => {
            copyBtn.textContent = 'Salin';
          }, 1500);
        } catch {
          copyBtn.textContent = 'Gagal';
        }
      });

      header.appendChild(copyBtn);
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(header);
      wrapper.appendChild(pre);
    });
  }

  function setupSearchModal() {
    const modal = document.createElement('div');
    modal.className = 'search-modal';
    modal.id = 'search-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Pencarian dokumentasi');
    modal.innerHTML = `
      <div class="search-dialog">
        <div class="search-input-wrap">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="search" class="search-input" id="search-modal-input" placeholder="Cari topik, perintah, tabel DB, atau pengaturan..." autocomplete="off" />
          <kbd>ESC</kbd>
        </div>
        <div class="search-results" id="search-results"></div>
      </div>
    `;
    document.body.appendChild(modal);

    const input = document.getElementById('search-modal-input');
    const resultsEl = document.getElementById('search-results');
    let selectedIndex = 0;
    let currentMatches = [];

    function renderResults(query) {
      const index = Array.isArray(window.IBOOTH_SEARCH_INDEX) ? window.IBOOTH_SEARCH_INDEX : [];
      const q = (query || '').trim().toLowerCase();
      if (!q) {
        currentMatches = index.slice(0, 12);
      } else {
        const terms = q.split(/\s+/).filter(Boolean);
        currentMatches = index
          .filter((item) => {
            const haystack = `${item.title} ${item.section} ${item.keywords} ${item.excerpt}`.toLowerCase();
            return terms.every((t) => haystack.includes(t));
          })
          .slice(0, 20);
      }
      selectedIndex = 0;

      if (currentMatches.length === 0) {
        resultsEl.innerHTML = '<div class="search-empty">Tidak ada hasil yang cocok.</div>';
        return;
      }

      resultsEl.innerHTML = currentMatches
        .map(
          (item, i) => `
          <a href="${item.url}" class="search-result-item ${i === 0 ? 'is-selected' : ''}" data-idx="${i}">
            <div class="search-result-meta">${item.page} &rsaquo; ${item.section}</div>
            <div class="search-result-title">${item.title}</div>
            <div class="search-result-excerpt">${item.excerpt}</div>
          </a>`
        )
        .join('');
    }

    function openSearch() {
      modal.classList.add('is-open');
      input.value = '';
      renderResults('');
      setTimeout(() => input.focus(), 20);
    }

    function closeSearch() {
      modal.classList.remove('is-open');
    }

    document.getElementById('search-open-btn')?.addEventListener('click', openSearch);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeSearch();
    });

    input.addEventListener('input', () => renderResults(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSearch();
        return;
      }
      if (currentMatches.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = (selectedIndex + 1) % currentMatches.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = (selectedIndex - 1 + currentMatches.length) % currentMatches.length;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = currentMatches[selectedIndex];
        if (chosen) window.location.href = chosen.url;
        return;
      }
      resultsEl.querySelectorAll('.search-result-item').forEach((el, idx) => {
        el.classList.toggle('is-selected', idx === selectedIndex);
        if (idx === selectedIndex) el.scrollIntoView({ block: 'nearest' });
      });
    });

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (modal.classList.contains('is-open')) closeSearch();
        else openSearch();
      } else if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closeSearch();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const layout = document.querySelector('.docs-layout');
    const currentPageId = layout?.getAttribute('data-page') || 'index';

    renderTopbar();
    setTheme(getTheme());
    document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
      setTheme(getTheme() === 'dark' ? 'light' : 'dark');
    });

    renderSidebar(currentPageId);
    renderToc();
    renderPrevNextAndFooter(currentPageId);
    enhanceCodeBlocks();
    setupSearchModal();
  });
})();
