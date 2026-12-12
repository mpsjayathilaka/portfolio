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

  // 3. Live SMPTE Timecode in Hero Program Monitor (rAF 60fps)
  const tcEl = document.getElementById('live-tc');
  const pad = (n) => String(n).padStart(2, '0');
  if (tcEl) {
    const start = performance.now();
    const baseSeconds = 14;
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

  // 4. Full-Screen Scroll-Scrubbed HTML5 Canvas Engine (144 frames)
  const canvas = document.getElementById('bg-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d', { alpha: false });
    const TOTAL_FRAMES = 144;
    const frames = new Array(TOTAL_FRAMES);
    let loadedCount = 0;
    let currentFrame = 0;
    let targetFrame = 0;
    let lastDrawn = -1;

    const preloader = document.getElementById('preloader');
    const loaderPct = document.getElementById('loader-pct');
    const loaderFill = document.getElementById('loader-bar-fill');
    const loaderFrames = document.getElementById('loader-frames');

    const framePath = (idx) => `frames/frame_${String(idx + 1).padStart(4, '0')}.jpg`;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      lastDrawn = -1;
      drawFrame(Math.round(currentFrame));
    };

    // Exact object-fit: cover math — zero stretching on any aspect ratio
    const drawFrame = (index) => {
      const idx = Math.min(TOTAL_FRAMES - 1, Math.max(0, index));
      const img = frames[idx];
      if (!img || !img.complete || img.naturalWidth === 0) return;
      if (idx === lastDrawn) return;

      const cw = canvas.width;
      const ch = canvas.height;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;

      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;

      ctx.drawImage(img, dx, dy, dw, dh);
      lastDrawn = idx;
    };

    const dismissPreloader = () => {
      if (preloader && !preloader.classList.contains('done')) {
        preloader.classList.add('done');
      }
    };

    // Preload all 144 frames cleanly with progress indicator
    const onFrameSettled = () => {
      loadedCount++;
      const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
      if (loaderPct) loaderPct.textContent = `${pct}%`;
      if (loaderFill) loaderFill.style.width = `${pct}%`;
      if (loaderFrames) loaderFrames.textContent = `FRAME ${String(loadedCount).padStart(3, '0')} / ${TOTAL_FRAMES}`;

      if (loadedCount === 1) {
        drawFrame(0);
      }
      if (loadedCount >= TOTAL_FRAMES) {
        drawFrame(Math.round(targetFrame));
        setTimeout(dismissPreloader, 180);
      }
    };

    for (let i = 0; i < TOTAL_FRAMES; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = onFrameSettled;
      img.onerror = onFrameSettled;
      img.src = framePath(i);
      frames[i] = img;
    }

    // Safety fallback so slow connections never trap the user on the preloader
    setTimeout(dismissPreloader, 4500);

    // Exact scroll-to-frame mapping: ends on frame_0144.jpg precisely at footer bottom
    const computeTargetFrame = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      targetFrame = progress * (TOTAL_FRAMES - 1);
    };

    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('scroll', computeTargetFrame, { passive: true });
    resizeCanvas();
    computeTargetFrame();

    // Smooth rAF scrub loop
    const renderLoop = () => {
      currentFrame += (targetFrame - currentFrame) * 0.18;
      if (Math.abs(targetFrame - currentFrame) < 0.05) {
        currentFrame = targetFrame;
      }
      const rounded = Math.round(currentFrame);
      if (rounded !== lastDrawn) {
        drawFrame(rounded);
      }
      requestAnimationFrame(renderLoop);
    };
    requestAnimationFrame(renderLoop);
  }

  // 5. Generate Waveform Bars for Sticky Bottom NLE Timeline
  const waveformEl = document.getElementById('timeline-waveform');
  if (waveformEl) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 96; i++) {
      const bar = document.createElement('span');
      bar.className = 'wf-bar';
      const h = 22 + Math.round(Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.17)) * 72);
      bar.style.height = `${h}%`;
      frag.appendChild(bar);
    }
    waveformEl.appendChild(frag);
  }

  // 6. Sticky NLE Timeline Playhead & Chapter Markers
  const playhead = document.getElementById('nle-playhead');
  const fill = document.getElementById('nle-fill');
  const scrollTc = document.getElementById('scroll-tc');
  const track = document.getElementById('nle-track');
  const markerBtns = document.querySelectorAll('.marker-btn');

  let tlTicking = false;
  const updateTimeline = () => {
    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / docHeight));
    const pct = (progress * 100).toFixed(2);

    if (playhead) playhead.style.left = `${pct}%`;
    if (fill) fill.style.width = `${pct}%`;

    if (scrollTc) {
      // Exact 8-second sequence timecode (00:00:00:00 -> 00:00:07:23)
      const totalSec = progress * 8;
      const secs = Math.min(7, Math.floor(totalSec));
      const frames = Math.min(23, Math.floor((totalSec % 1) * 24));
      scrollTc.textContent = `00:00:${pad(secs)}:${pad(frames)}`;
    }

    let currentId = '';
    markerBtns.forEach((btn) => {
      const id = btn.dataset.target;
      const sec = id ? document.getElementById(id) : null;
      if (sec && sec.getBoundingClientRect().top <= window.innerHeight * 0.45) {
        currentId = id;
      }
    });
    markerBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.target === currentId);
    });

    tlTicking = false;
  };

  window.addEventListener('scroll', () => {
    if (!tlTicking) {
      requestAnimationFrame(updateTimeline);
      tlTicking = true;
    }
  }, { passive: true });

  updateTimeline();

  if (track) {
    track.addEventListener('click', (e) => {
      const rect = track.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: ratio * docHeight, behavior: 'smooth' });
    });
  }

  markerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // 7. Categorized Filter Tabs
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

  // 8. Scroll Reveal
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
