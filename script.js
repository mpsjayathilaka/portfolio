document.addEventListener('DOMContentLoaded', () => {
  // 1. Sticky Header State
  const header = document.querySelector('.site-header');
  if (header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });
  }

  // 2. Mobile Navigation Drawer
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 3. Live SMPTE Timecode in Hero Program Monitor (rAF, 60fps smooth)
  const tcEl = document.getElementById('live-tc');
  if (tcEl) {
    const start = performance.now();
    const baseSeconds = 14;
    const pad = (n) => String(n).padStart(2, '0');
    const tickTC = (now) => {
      const elapsed = (now - start) / 1000 + baseSeconds;
      const hrs = Math.floor(elapsed / 3600) % 24;
      const mins = Math.floor((elapsed % 3600) / 60);
      const secs = Math.floor(elapsed % 60);
      const frames = Math.floor((elapsed % 1) * 60);
      tcEl.textContent = `${pad(hrs)}:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
      requestAnimationFrame(tickTC);
    };
    requestAnimationFrame(tickTC);
  }

  // 4. Generate Waveform Bars for Sticky Bottom NLE Timeline
  const waveformEl = document.getElementById('timeline-waveform');
  if (waveformEl) {
    const barCount = 96;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < barCount; i++) {
      const bar = document.createElement('span');
      bar.className = 'wf-bar';
      const h = 22 + Math.round(Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.17)) * 72);
      bar.style.height = `${h}%`;
      frag.appendChild(bar);
    }
    waveformEl.appendChild(frag);
  }

  // 5. Interactive Sticky Bottom NLE Timeline Playhead & Scrubbing
  const playhead = document.getElementById('nle-playhead');
  const fill = document.getElementById('nle-fill');
  const scrollTc = document.getElementById('scroll-tc');
  const track = document.getElementById('nle-track');
  const markerBtns = document.querySelectorAll('.marker-btn');

  let ticking = false;
  const pad = (n) => String(n).padStart(2, '0');

  const updateTimeline = () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
    const pct = (progress * 100).toFixed(2);

    if (playhead) playhead.style.left = `${pct}%`;
    if (fill) fill.style.width = `${pct}%`;

    if (scrollTc) {
      // Map page scroll to a 00:04:00:00 timeline duration
      const totalSec = progress * 240;
      const mins = Math.floor(totalSec / 60);
      const secs = Math.floor(totalSec % 60);
      const frames = Math.floor((totalSec % 1) * 24);
      scrollTc.textContent = `00:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
    }

    // Highlight active chapter marker
    let currentId = '';
    markerBtns.forEach((btn) => {
      const targetId = btn.dataset.target;
      const sec = targetId ? document.getElementById(targetId) : null;
      if (sec) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.45) {
          currentId = targetId;
        }
      }
    });
    markerBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.target === currentId);
    });

    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateTimeline);
      ticking = true;
    }
  }, { passive: true });

  updateTimeline();

  // Click on timeline track to scrub to position
  if (track) {
    track.addEventListener('click', (e) => {
      const rect = track.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: ratio * docHeight, behavior: 'smooth' });
    });
  }

  // Click chapter markers to jump smoothly
  markerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // 6. Categorized Filter Tabs (supports multiple independent filter groups)
  document.querySelectorAll('[data-filter-group]').forEach((group) => {
    const groupName = group.dataset.filterGroup;
    const tabs = group.querySelectorAll('.filter-tab');
    const cards = document.querySelectorAll(`[data-card-group="${groupName}"]`);

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const filter = tab.dataset.filter;
        if (filter === 'jump-reels') {
          const reels = document.getElementById('reels');
          if (reels) reels.scrollIntoView({ behavior: 'smooth' });
          return;
        }
        tabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');

        cards.forEach((card) => {
          const cats = (card.dataset.category || '').split(' ');
          const match = filter === 'all' || cats.includes(filter);
          card.classList.toggle('hidden', !match);
        });
      });
    });
  });

  // 7. Scroll Reveal (IntersectionObserver)
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    reveals.forEach((el) => obs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }
});
