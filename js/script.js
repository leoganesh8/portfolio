// ===== Clean URL Canonicalization on Production & Active Nav Highlighting =====
(function () {
  const host = window.location.hostname;
  if (host === "g1scale.com" || host === "www.g1scale.com") {
    const pathname = window.location.pathname;
    let cleanPath = pathname;
    if (pathname === "/index.html" || pathname === "/index") {
      cleanPath = "/";
    } else if (pathname.endsWith(".html")) {
      cleanPath = pathname.slice(0, -5);
    }
    if (cleanPath !== pathname) {
      try {
        window.history.replaceState(null, "", cleanPath + window.location.search + window.location.hash);
      } catch (e) {}
    }
  }

  function normalizeRoute(href) {
    if (!href) return "/";
    const pathOnly = href.split("?")[0].split("#")[0];
    if (pathOnly === "" || pathOnly === "/" || pathOnly === "/index" || pathOnly === "/index.html" || pathOnly === "index.html") {
      return "/";
    }
    return pathOnly.replace(/\.html$/i, "").replace(/\/+$/, "") || "/";
  }

  const currentRoute = normalizeRoute(window.location.pathname);
  document.querySelectorAll(".nav-links > li > a, .mobile-menu-links a").forEach((link) => {
    const linkRoute = normalizeRoute(link.getAttribute("href"));
    const isMatch = linkRoute === currentRoute;
    link.classList.toggle("active", isMatch);
    if (isMatch) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
})();

// ===== Light / Dark Mode toggle with localStorage persistence =====
const themeToggleBtn = document.getElementById("theme-toggle");

function syncThemeToggleUI(isDark) {
  if (!themeToggleBtn) return;
  themeToggleBtn.setAttribute("aria-pressed", String(isDark));
  themeToggleBtn.setAttribute(
    "title",
    isDark ? "Switch to Light Mode" : "Switch to Dark Mode"
  );
}

syncThemeToggleUI(document.documentElement.getAttribute("data-theme") === "dark");

requestAnimationFrame(() => {
  document.documentElement.classList.add("theme-ready");
});

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const isCurrentlyDark = document.documentElement.getAttribute("data-theme") === "dark";
    const nextTheme = isCurrentlyDark ? "light" : "dark";
    if (nextTheme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try {
      localStorage.setItem("g1_theme", nextTheme);
    } catch (e) {}
    syncThemeToggleUI(nextTheme === "dark");
  });
}

// ===== Navbar scroll elevation =====
const mainNav = document.querySelector(".nav");
if (mainNav) {
  const onScrollNav = () => {
    mainNav.classList.toggle("scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();
}

// ===== Mobile navigation toggle =====
const navToggle = document.querySelector(".nav-toggle");
const mobileMenu = document.querySelector(".mobile-menu");

if (navToggle && mobileMenu) {
  function setMenuOpen(isOpen) {
    navToggle.classList.toggle("is-open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
    mobileMenu.classList.toggle("open", isOpen);
    mobileMenu.setAttribute("aria-hidden", String(!isOpen));
  }

  navToggle.addEventListener("click", () => {
    setMenuOpen(!mobileMenu.classList.contains("open"));
  });

  mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mobileMenu.classList.contains("open")) {
      setMenuOpen(false);
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 860 && mobileMenu.classList.contains("open")) {
      setMenuOpen(false);
    }
  });
}

// ===== Blur-to-Sharp Single-Trigger Scroll Reveal =====
const revealEls = document.querySelectorAll(".reveal");

function triggerAboveFoldReveals() {
  revealEls.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.classList.add("in-view");
    }
  });
}

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
  );

  revealEls.forEach((el) => revealObserver.observe(el));
  requestAnimationFrame(triggerAboveFoldReveals);
} else {
  revealEls.forEach((el) => el.classList.add("in-view"));
}

// ===== Desktop Navbar Dropdown keyboard Escape & accessibility =====
const navDropdownWrap = document.querySelector(".nav-dropdown-wrap");
if (navDropdownWrap) {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navDropdownWrap.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  });
}

// ===== Animated stat counters (trigger once) =====
const counters = document.querySelectorAll("[data-count]");

function animateCounter(el) {
  const target = parseInt(el.dataset.count, 10);
  const suffix = el.dataset.suffix || "";
  const duration = 1100;
  const start = performance.now();

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

if (counters.length) {
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.4 }
  );

  counters.forEach((el) => counterObserver.observe(el));
}

// ===== Portfolio Masonry Layout (preserves exact order & uncropped aspect ratio) =====
const portfolioGrid = document.querySelector(".portfolio-grid");
const portfolioCards = document.querySelectorAll(".portfolio-grid .work-card");

function getGapSize() {
  return window.innerWidth <= 960 ? 18 : 24;
}

function layoutMasonry() {
  if (!portfolioGrid) return;

  if (window.innerWidth <= 640) {
    portfolioGrid.classList.remove("masonry-active");
    portfolioCards.forEach((card) => {
      card.style.gridRowEnd = "";
    });
    return;
  }

  portfolioGrid.classList.add("masonry-active");
  const gap = getGapSize();

  portfolioCards.forEach((card) => {
    if (card.classList.contains("hidden-card")) {
      card.style.gridRowEnd = "";
      return;
    }
    card.style.gridRowEnd = "auto";
    const height = Math.ceil(card.getBoundingClientRect().height);
    if (height > 0) {
      card.style.gridRowEnd = `span ${height + gap}`;
    }
  });
}

if (portfolioGrid) {
  // Recalculate masonry as images and videos load metadata
  portfolioGrid.querySelectorAll("img").forEach((img) => {
    if (!img.complete) {
      img.addEventListener("load", layoutMasonry, { once: true });
      img.addEventListener("error", layoutMasonry, { once: true });
    }
  });
  portfolioGrid.querySelectorAll("video").forEach((vid) => {
    const media = vid.closest(".work-media");
    if (vid.readyState >= 1) {
      media?.classList.add("video-ready");
    } else {
      vid.addEventListener("loadedmetadata", () => {
        media?.classList.add("video-ready");
        layoutMasonry();
      }, { once: true });
    }
  });
  if ("ResizeObserver" in window) {
    let resizeRaf = null;
    const cardObserver = new ResizeObserver(() => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(layoutMasonry);
    });
    portfolioCards.forEach((card) => cardObserver.observe(card));
  }
  window.addEventListener("load", layoutMasonry);
  window.addEventListener("resize", layoutMasonry);
}

// ===== Dotted-Matrix Glow Wave Loader (Images, Videos & Lightbox) =====
function ensureMatrixLoader(container) {
  if (!container || container.querySelector(":scope > .media-matrix-loader")) return;
  const loader = document.createElement("div");
  loader.className = "media-matrix-loader";
  loader.setAttribute("aria-hidden", "true");
  container.appendChild(loader);
}

function initImageLoaders() {
  const trackedImages = document.querySelectorAll(".work-media img, .hero-preview-thumb img");

  trackedImages.forEach((img) => {
    const container = img.closest(".work-media, .hero-preview-thumb");
    if (!container) return;

    if (container.classList.contains("work-media")) {
      container.classList.add("has-img");
    }

    if (img.complete && img.naturalWidth > 0) {
      container.classList.remove("is-loading");
      container.classList.add("media-loaded");
    } else {
      ensureMatrixLoader(container);
      container.classList.add("is-loading");
      const markLoaded = () => {
        container.classList.remove("is-loading");
        container.classList.add("media-loaded");
        if (typeof layoutMasonry === "function") {
          layoutMasonry();
        }
      };
      img.addEventListener("load", markLoaded, { once: true });
      img.addEventListener("error", markLoaded, { once: true });
    }
  });
}

function bindVideoBufferEvents(vid, container) {
  if (!vid || !container || vid.dataset.bufferBound === "true") return;
  vid.dataset.bufferBound = "true";
  ensureMatrixLoader(container);

  const showBuffer = () => {
    container.classList.add("is-buffering", "is-loading");
  };
  const hideBuffer = () => {
    container.classList.remove("is-buffering", "is-loading");
  };

  vid.addEventListener("loadstart", showBuffer);
  vid.addEventListener("waiting", showBuffer);
  vid.addEventListener("stalled", showBuffer);

  vid.addEventListener("canplay", hideBuffer);
  vid.addEventListener("playing", hideBuffer);
  vid.addEventListener("loadeddata", hideBuffer);
  vid.addEventListener("error", hideBuffer);
  vid.addEventListener("pause", hideBuffer);
  vid.addEventListener("ended", hideBuffer);

  if (vid.readyState >= 2) {
    hideBuffer();
  }
}

initImageLoaders();

document.querySelectorAll(".video-tile-media video").forEach((vid) => {
  const container = vid.closest(".video-tile-media");
  if (container) bindVideoBufferEvents(vid, container);
});

// ===== Lazy-load videos only near viewport or active filter =====
const lazyVideos = Array.from(document.querySelectorAll("video[data-src]"));

function activateVideo(vid) {
  if (!vid || !vid.dataset.src || vid.getAttribute("src")) return;
  vid.src = vid.dataset.src;
  vid.preload = "metadata";
  const media = vid.closest(".work-media");
  if (vid.readyState >= 1) {
    media?.classList.add("video-ready");
    layoutMasonry();
  } else {
    vid.addEventListener("loadedmetadata", () => {
      media?.classList.add("video-ready");
      layoutMasonry();
    }, { once: true });
  }
}

function checkVisibleVideos() {
  lazyVideos.forEach((vid) => {
    if (vid.getAttribute("src")) return;
    const card = vid.closest(".work-card");
    if (card && card.classList.contains("hidden-card")) return;
    const rect = vid.getBoundingClientRect();
    if (rect.top < window.innerHeight + 350 && rect.bottom > -350) {
      activateVideo(vid);
    }
  });
}

if (lazyVideos.length) {
  if ("IntersectionObserver" in window) {
    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const vid = entry.target;
            const card = vid.closest(".work-card");
            if (card && card.classList.contains("hidden-card")) return;
            activateVideo(vid);
            videoObserver.unobserve(vid);
          }
        });
      },
      { rootMargin: "350px 0px" }
    );
    lazyVideos.forEach((vid) => videoObserver.observe(vid));
  } else {
    lazyVideos.forEach(activateVideo);
  }
}

// ===== Portfolio page: curated filter tabs, "See More Work", & mobile scroll cues =====
const filterTabs = document.querySelectorAll(".filter-tab");
const filterBarWrap = document.getElementById("filter-bar-wrap");
const filterTabsTrack = document.querySelector(".filter-tabs");
const filterScrollStage = document.querySelector(".filter-scroll-stage");
const filterScrollPrev = document.querySelector(".filter-scroll-prev");
const filterScrollNext = document.querySelector(".filter-scroll-next");
const portfolioMoreWrap = document.getElementById("portfolio-more-wrap");
const seeMoreBtn = document.getElementById("btn-see-more");
const seeMoreCount = seeMoreBtn?.querySelector(".see-more-count");

if (filterTabsTrack && filterScrollStage && filterScrollPrev && filterScrollNext) {
  const updateFilterScrollCues = () => {
    const overflow = filterTabsTrack.scrollWidth - filterTabsTrack.clientWidth;
    const hasOverflow = overflow > 2;
    if (filterBarWrap) {
      filterBarWrap.classList.toggle("has-overflow", hasOverflow);
    }
    if (!hasOverflow) {
      filterScrollStage.classList.remove("can-scroll-left", "can-scroll-right");
      filterScrollPrev.hidden = true;
      filterScrollNext.hidden = true;
      return;
    }
    const canLeft = filterTabsTrack.scrollLeft > 4;
    const canRight = filterTabsTrack.scrollLeft + filterTabsTrack.clientWidth < filterTabsTrack.scrollWidth - 4;
    filterScrollStage.classList.toggle("can-scroll-left", canLeft);
    filterScrollStage.classList.toggle("can-scroll-right", canRight);
    filterScrollPrev.hidden = !canLeft;
    filterScrollNext.hidden = !canRight;
  };

  filterTabsTrack.addEventListener(
    "scroll",
    () => {
      if (filterTabsTrack.scrollLeft > 8 && filterBarWrap) {
        filterBarWrap.classList.add("has-scrolled");
      }
      updateFilterScrollCues();
    },
    { passive: true }
  );

  filterScrollNext.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (filterBarWrap) filterBarWrap.classList.add("has-scrolled");
    filterTabsTrack.scrollBy({ left: 220, behavior: "smooth" });
    setTimeout(updateFilterScrollCues, 380);
  });

  filterScrollPrev.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    filterTabsTrack.scrollBy({ left: -220, behavior: "smooth" });
    setTimeout(updateFilterScrollCues, 380);
  });

  window.addEventListener("resize", updateFilterScrollCues);
  window.addEventListener("load", updateFilterScrollCues);
  requestAnimationFrame(updateFilterScrollCues);
}

if (filterTabs.length) {
  const INITIAL_WORK_LIMIT = 9;
  const WORK_LOAD_STEP = 12;
  let activeFilter = "all";
  let visibleLimit = INITIAL_WORK_LIMIT;

  const applyPortfolioFilter = (preserveShown = false) => {
    let matchIndex = 0;
    let totalMatches = 0;
    let newlyRevealedIndex = 0;

    portfolioCards.forEach((card) => {
      const matches = activeFilter === "all" || card.dataset.category === activeFilter;
      if (!matches) {
        card.classList.remove("shown");
        card.classList.add("hidden-card");
        return;
      }

      totalMatches += 1;
      const shouldShow = matchIndex < visibleLimit;
      matchIndex += 1;

      if (shouldShow) {
        const wasHidden = card.classList.contains("hidden-card");
        card.classList.remove("hidden-card");

        if (!preserveShown || wasHidden) {
          card.classList.remove("shown");
          const delay = Math.min(newlyRevealedIndex * 35, 280);
          newlyRevealedIndex += 1;
          setTimeout(() => card.classList.add("shown"), delay);
        }
      } else {
        card.classList.remove("shown");
        card.classList.add("hidden-card");
      }
    });

    if (portfolioMoreWrap) {
      const remaining = Math.max(0, totalMatches - visibleLimit);
      portfolioMoreWrap.hidden = remaining <= 0;
      if (seeMoreCount) {
        seeMoreCount.textContent = remaining > 0 ? `+${remaining} more` : "";
      }
    }

    requestAnimationFrame(() => {
      layoutMasonry();
      checkVisibleVideos();
    });
  };

  applyPortfolioFilter(false);

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      filterTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      activeFilter = tab.dataset.filter;
      visibleLimit = INITIAL_WORK_LIMIT;
      applyPortfolioFilter(false);

      if (filterTabsTrack && filterTabsTrack.scrollWidth > filterTabsTrack.clientWidth + 2) {
        tab.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    });
  });

  if (seeMoreBtn) {
    seeMoreBtn.addEventListener("click", () => {
      visibleLimit += WORK_LOAD_STEP;
      applyPortfolioFilter(true);
    });
  }
}

// ===== Lightbox (supports single images, multi-image galleries, and video preview) =====
const lightbox = document.querySelector(".lightbox");

if (lightbox) {
  const lightboxMediaWrap = lightbox.querySelector(".lightbox-media-wrap");
  const lightboxTitle = lightbox.querySelector(".lightbox-title");
  const lightboxDesc = lightbox.querySelector(".lightbox-desc");
  const lightboxCounter = lightbox.querySelector(".lightbox-counter");
  const lightboxClose = lightbox.querySelector(".lightbox-close");
  const lightboxPrev = lightbox.querySelector(".lightbox-prev");
  const lightboxNext = lightbox.querySelector(".lightbox-next");
  const lightboxDots = lightbox.querySelector(".lightbox-dots");

  let galleryItems = [];
  let galleryIndex = 0;

  function renderGalleryItem() {
    const item = galleryItems[galleryIndex];
    if (!item) return;

    if (item.type === "video") {
      lightboxMediaWrap.classList.remove("is-lightbox-img", "media-loaded", "is-loading");
      lightboxMediaWrap.innerHTML = `
      <div class="lightbox-video-container is-buffering is-loading">
        <video src="${item.src}" controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture autoplay playsinline></video>
      </div>`;
      const lbContainer = lightboxMediaWrap.querySelector(".lightbox-video-container");
      const lbVid = lightboxMediaWrap.querySelector("video");
      if (lbVid && lbContainer) {
        bindVideoBufferEvents(lbVid, lbContainer);
        if (lbVid.readyState < 2) {
          lbContainer.classList.add("is-buffering", "is-loading");
        }
        lbVid.addEventListener("contextmenu", (e) => e.preventDefault());
      }
    } else {
      lightboxMediaWrap.classList.add("is-lightbox-img");
      lightboxMediaWrap.classList.remove("media-loaded", "is-loading");
      lightboxMediaWrap.innerHTML = `<img src="${item.src}" alt="${item.alt || ""}">`;
      const lbImg = lightboxMediaWrap.querySelector("img");
      if (lbImg) {
        if (lbImg.complete && lbImg.naturalWidth > 0) {
          lightboxMediaWrap.classList.add("media-loaded");
        } else {
          ensureMatrixLoader(lightboxMediaWrap);
          lightboxMediaWrap.classList.add("is-loading");
          const onImgReady = () => {
            lightboxMediaWrap.classList.remove("is-loading");
            lightboxMediaWrap.classList.add("media-loaded");
          };
          lbImg.addEventListener("load", onImgReady, { once: true });
          lbImg.addEventListener("error", onImgReady, { once: true });
        }
      }
    }

    const multi = galleryItems.length > 1;
    lightboxPrev.style.display = multi ? "flex" : "none";
    lightboxNext.style.display = multi ? "flex" : "none";
    lightboxDots.style.display = multi ? "flex" : "none";
    if (lightboxCounter) {
      lightboxCounter.textContent = multi ? `${galleryIndex + 1} / ${galleryItems.length}` : "";
    }

    if (multi) {
      lightboxDots.innerHTML = galleryItems
        .map((_, i) => `<button type="button" class="dot${i === galleryIndex ? " active" : ""}" aria-label="Slide ${i + 1}"></button>`)
        .join("");

      lightboxDots.querySelectorAll(".dot").forEach((dot, i) => {
        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          galleryIndex = i;
          renderGalleryItem();
        });
      });
    }
  }

  function openLightbox(items, title, desc) {
    if (!items.length) return;
    galleryItems = items;
    galleryIndex = 0;
    renderGalleryItem();
    lightboxTitle.textContent = title;
    lightboxDesc.textContent = desc;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxMediaWrap.classList.remove("is-lightbox-img", "media-loaded", "is-loading", "is-buffering");
    lightboxMediaWrap.innerHTML = "";
    document.body.style.overflow = "";
  }

  // Image & Carousel cards
  document.querySelectorAll(".work-card[data-lightbox='true']").forEach((card) => {
    card.addEventListener("click", () => {
      const galleryAttr = card.dataset.gallery;
      const title = card.querySelector("h4")?.textContent || "";
      const desc = card.querySelector(".work-meta p")?.textContent || "";
      const alt = card.querySelector("img")?.getAttribute("alt") || title;

      const items = galleryAttr
        ? galleryAttr.split(",").map((s) => ({ type: "image", src: s.trim(), alt }))
        : [{ type: "image", src: card.querySelector("img")?.getAttribute("src"), alt }].filter((x) => x.src);

      openLightbox(items, title, desc);
    });
  });

  // Video cards: clicking anywhere on the tile opens in fullscreen Cinema Lightbox
  document.querySelectorAll(".work-card.video-card, [data-video-lightbox='true']").forEach((card) => {
    const videoEl = card.querySelector("video");

    // Desktop hover preview (muted play on hover, pause on leave)
    card.addEventListener("mouseenter", () => {
      if (window.innerWidth > 768 && videoEl) {
        if (!videoEl.src && videoEl.dataset.src) {
          videoEl.src = videoEl.dataset.src;
        }
        videoEl.play().catch(() => {});
      }
    });

    card.addEventListener("mouseleave", () => {
      if (videoEl && !videoEl.paused) {
        videoEl.pause();
      }
    });

    // Click opens Cinema Lightbox
    card.addEventListener("click", () => {
      const src = videoEl?.getAttribute("src") || videoEl?.dataset.src;
      if (!src) return;
      if (videoEl && !videoEl.paused) videoEl.pause();
      const title = card.querySelector("h4")?.textContent || "";
      const desc = card.querySelector(".work-meta p")?.textContent || "";
      openLightbox([{ type: "video", src, alt: title }], title, desc);
    });
  });

  lightboxPrev.addEventListener("click", (e) => {
    e.stopPropagation();
    galleryIndex = (galleryIndex - 1 + galleryItems.length) % galleryItems.length;
    renderGalleryItem();
  });

  lightboxNext.addEventListener("click", (e) => {
    e.stopPropagation();
    galleryIndex = (galleryIndex + 1) % galleryItems.length;
    renderGalleryItem();
  });

  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft" && galleryItems.length > 1) lightboxPrev.click();
    if (e.key === "ArrowRight" && galleryItems.length > 1) lightboxNext.click();
  });
}

// ===== Skill meter fill animation (About page, trigger once) =====
const meterFills = document.querySelectorAll(".meter-fill");

if (meterFills.length) {
  const meterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("filled");
          meterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.35 }
  );

  meterFills.forEach((el) => meterObserver.observe(el));
}

// ===== Only one inline video plays at a time =====
const allVideos = document.querySelectorAll("video");
allVideos.forEach((vid) => {
  vid.addEventListener("play", () => {
    allVideos.forEach((other) => {
      if (other !== vid && !other.paused) other.pause();
    });
    // Hide play overlay on this video's container
    vid.closest(".work-media")?.classList.add("is-playing");
  });
  vid.addEventListener("pause", () => {
    vid.closest(".work-media")?.classList.remove("is-playing");
  });
  vid.addEventListener("ended", () => {
    vid.closest(".work-media")?.classList.remove("is-playing");
  });
});

// ===== Content protection — block right-click on images & videos =====
document.addEventListener("contextmenu", (e) => {
  if (
    e.target.tagName === "IMG" ||
    e.target.tagName === "VIDEO" ||
    e.target.closest(".work-media")
  ) {
    e.preventDefault();
  }
});

// Disable native drag on all media
document.querySelectorAll("img, video").forEach((el) => {
  el.addEventListener("dragstart", (e) => e.preventDefault());
});


// ===== Minimalist Project Brief Form -> Formatted WhatsApp & Email =====
const briefForm = document.getElementById("brief-form");
if (briefForm) {
  const briefError = document.getElementById("brief-error");
  const briefEmailFallback = document.getElementById("brief-email-fallback");
  const briefConsent = document.getElementById("brief-consent");

  // Optional query-param service preselection (?service=...)
  try {
    const params = new URLSearchParams(window.location.search);
    const serviceParam = params.get("service");
    if (serviceParam) {
      briefForm.querySelectorAll('input[name="brief_service"]').forEach((cb) => {
        if (cb.value.toLowerCase().includes(serviceParam.toLowerCase())) {
          cb.checked = true;
        }
      });
    }
  } catch (e) {}

  function buildBriefPayload() {
    const name = (document.getElementById("brief-name")?.value || "").trim();
    const email = (document.getElementById("brief-email")?.value || "").trim();
    const whatsapp = (document.getElementById("brief-whatsapp")?.value || "").trim();
    const company = (document.getElementById("brief-company")?.value || "").trim();
    const details = (document.getElementById("brief-details")?.value || "").trim();

    const services = Array.from(
      briefForm.querySelectorAll('input[name="brief_service"]:checked')
    ).map((el) => el.value);

    const lines = [
      "Hi G1Scale, here is my project brief:",
      "",
      `Name: ${name || "-"}`,
      `Brand / Company: ${company || "-"}`,
      `Email: ${email || "-"}`,
      `WhatsApp: ${whatsapp || "-"}`,
      `Services Interested In: ${services.length ? services.join(", ") : "General Inquiry"}`,
      "",
      `Project Details: ${details || "Looking to discuss growth & execution."}`
    ];

    return { name, message: lines.join("\n") };
  }

  function validateBriefForm() {
    const { name, message } = buildBriefPayload();
    if (!name) {
      if (briefError) {
        briefError.textContent = "Please enter your name so we know who to address.";
        briefError.hidden = false;
      }
      document.getElementById("brief-name")?.focus();
      return null;
    }

    if (briefConsent && !briefConsent.checked) {
      if (briefError) {
        briefError.textContent = "Please agree to G1Scale's Privacy Policy and Terms & Conditions to proceed.";
        briefError.hidden = false;
      }
      briefConsent.focus();
      return null;
    }

    if (briefError) {
      briefError.textContent = "";
      briefError.hidden = true;
    }
    return { name, message };
  }

  function syncEmailFallback() {
    if (!briefEmailFallback) return;
    const { name, message } = buildBriefPayload();
    const subject = name ? `Project Brief from ${name} — G1Scale` : "Project Brief — G1Scale";
    briefEmailFallback.href =
      `mailto:ganeshvarma.work@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  }

  briefForm.addEventListener("input", syncEmailFallback);
  briefForm.addEventListener("change", () => {
    syncEmailFallback();
    if (briefError && !briefError.hidden) {
      const hasName = Boolean((document.getElementById("brief-name")?.value || "").trim());
      const hasConsent = !briefConsent || briefConsent.checked;
      if (hasName && hasConsent) {
        briefError.textContent = "";
        briefError.hidden = true;
      }
    }
  });
  syncEmailFallback();

  if (briefEmailFallback) {
    briefEmailFallback.addEventListener("click", (e) => {
      const validated = validateBriefForm();
      if (!validated) {
        e.preventDefault();
        return;
      }
      syncEmailFallback();
    });
  }

  briefForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const validated = validateBriefForm();
    if (!validated) return;

    syncEmailFallback();
    const waUrl = `https://wa.me/918849010733?text=${encodeURIComponent(validated.message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  });
}

// ===== Minimalist AEO FAQ Accordion =====
const faqItems = document.querySelectorAll(".faq-item");
if (faqItems.length) {
  faqItems.forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    const panel = item.querySelector(".faq-panel");
    if (!trigger || !panel) return;

    trigger.addEventListener("click", () => {
      const isOpen = trigger.getAttribute("aria-expanded") === "true";

      faqItems.forEach((other) => {
        if (other === item) return;
        const otherTrigger = other.querySelector(".faq-trigger");
        const otherPanel = other.querySelector(".faq-panel");
        other.classList.remove("is-open");
        if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
        if (otherPanel) otherPanel.hidden = true;
      });

      const nextOpen = !isOpen;
      item.classList.toggle("is-open", nextOpen);
      trigger.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      panel.hidden = !nextOpen;
    });
  });
}
