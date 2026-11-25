import React, { useEffect, useRef, useState, useMemo, memo } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValue, useInView, useReducedMotion } from 'framer-motion';
import { Eye, ExternalLink, Calendar, Maximize2, Loader2, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { useFlickr } from '../context/FlickrContext';

/**
 * Responsive Window Width Hook (Throttled)
 */
function useWindowWidth() {
  const [width, setWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  useEffect(() => {
    let timeoutId = null;
    const handleResize = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => setWidth(window.innerWidth), 100);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);
  return width;
}

/**
 * Ambient Starfield Particle Canvas (Matrix View Background ONLY)
 * Lightweight, 120 FPS canvas particle background
 */
function StarfieldCanvas({ cursorX, cursorY }) {
  const { darkMode } = useFlickr();
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId = null;
    let isSkipped = false;

    const handleResize = () => {
      if (!canvas) return;
      canvas.width = canvas.offsetWidth || (typeof window !== 'undefined' ? window.innerWidth : 1200);
      canvas.height = canvas.offsetHeight || (typeof window !== 'undefined' ? window.innerHeight : 800);
    };

    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });

    const count = darkMode ? 110 : 65;
    const stars = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * (darkMode ? 2.2 : 1.5) + 0.6,
      opacity: Math.random() * (darkMode ? 0.6 : 0.3) + (darkMode ? 0.2 : 0.1),
      speed: Math.random() * 0.0003 + 0.0001,
      layer: Math.floor(Math.random() * 3) + 1,
      isGold: Math.random() > 0.4
    }));

    const render = () => {
      if (isSkipped || document.hidden) {
        animationFrameId = null;
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = cursorX ? cursorX.get() : -9999;
      const cy = cursorY ? cursorY.get() : -9999;
      const mx = cx !== -9999 ? (cx / (canvas.width || 1200) - 0.5) * 18 : 0;
      const my = cy !== -9999 ? (cy / (canvas.height || 800) - 0.5) * 18 : 0;

      stars.forEach((star) => {
        star.y -= star.speed;
        if (star.y < 0) star.y = 1;

        const px = (star.x * canvas.width) + (mx * star.layer);
        const py = (star.y * canvas.height) + (my * star.layer);

        ctx.beginPath();
        ctx.arc(px, py, star.size, 0, Math.PI * 2);

        if (darkMode) {
          ctx.fillStyle = star.isGold
            ? `rgba(251, 191, 36, ${star.opacity})`
            : `rgba(255, 255, 255, ${star.opacity * 1.2})`;
        } else {
          ctx.fillStyle = `rgba(217, 119, 6, ${star.opacity * 0.7})`;
        }
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    const startAnimation = () => {
      if (animationFrameId === null && !isSkipped && !document.hidden) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const stopAnimation = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAnimation();
      } else {
        startAnimation();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Pause background rAF loop when browser skips off-screen rendering
    const supportsContentVisibility = 'contentVisibility' in document.documentElement.style;
    let observer = null;
    const handleContentVisibilityChange = (event) => {
      isSkipped = Boolean(event.skipped);
      if (isSkipped) {
        stopAnimation();
      } else {
        startAnimation();
      }
    };

    if (supportsContentVisibility) {
      canvas.addEventListener('contentvisibilityautostatechange', handleContentVisibilityChange);
    } else if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          isSkipped = !visible;
          if (isSkipped) {
            stopAnimation();
          } else {
            startAnimation();
          }
        },
        { rootMargin: '200px' }
      );
      observer.observe(canvas);
    }

    startAnimation();
    return () => {
      stopAnimation();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (supportsContentVisibility) {
        canvas.removeEventListener('contentvisibilityautostatechange', handleContentVisibilityChange);
      }
      if (observer) observer.disconnect();
    };
  }, [cursorX, cursorY, darkMode]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        contentVisibility: 'auto',
        containIntrinsicSize: 'auto none auto 500px'
      }}
      className={`absolute inset-0 w-full h-full pointer-events-none z-0 transition-opacity duration-700 ${
        darkMode ? 'opacity-80' : 'opacity-35'
      }`}
    />
  );
}

function isGooglePhoto(photo) {
  return (
    photo?.source === 'google' ||
    photo?.id?.startsWith('gphoto_') ||
    (photo?.link || '').includes('google') ||
    (photo?.link || '').includes('goo.gl')
  );
}

/**
 * Dark-Mode Molten Amber / Solar-Eclipse Rim Glow for Hovered Gallery Cards
 */
function CardEclipseGlow({ rounded = 'rounded-xl' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none hidden dark:block absolute inset-0 ${rounded} opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10`}
    >
      {/* Wide atmospheric crimson-orange top-peaked bloom */}
      <div
        className={`absolute -inset-3 ${rounded} blur-[18px]`}
        style={{
          background:
            'radial-gradient(ellipse 85% 55% at 50% 6%, rgba(255,155,40,0.95) 0%, rgba(255,62,0,0.72) 42%, rgba(220,24,0,0.34) 72%, rgba(255,40,0,0.22) 100%)'
        }}
      />
      {/* Tight intense molten flare hugging perimeter */}
      <div
        className={`absolute -inset-[5px] ${rounded} blur-[6px]`}
        style={{
          background:
            'linear-gradient(180deg, rgba(255,220,130,0.95) 0%, rgba(255,105,15,0.85) 28%, rgba(255,58,0,0.55) 68%, rgba(255,90,20,0.75) 100%)'
        }}
      />
      {/* Razor-sharp incandescent filament rim */}
      <div
        className={`absolute -inset-[1.5px] ${rounded}`}
        style={{
          background:
            'linear-gradient(180deg, rgba(255,248,220,1) 0%, rgba(255,132,20,0.95) 22%, rgba(255,64,0,0.78) 65%, rgba(255,115,28,0.9) 100%)'
        }}
      />
    </div>
  );
}

/**
 * ZipperCard Component (Masonry View)
 * Left Column (colIdx 0): arrives from LEFT (-125px -> 0px)
 * Middle Column (colIdx 1): STAYS in middle (0px)
 * Right Column (colIdx 2): arrives from RIGHT (+125px -> 0px)
 * Scrubbed 1-to-1: Scrolling DOWN aligns to position, Scrolling UP returns to original position
 */
const ZipperCard = memo(function ZipperCard({ photo, globalIdx, colIdx, setActivePhoto, prefersReducedMotion }) {
  const cardRef = useRef(null);
  const [realAspectRatio, setRealAspectRatio] = useState(photo.aspectRatio || '4/3');

  useEffect(() => {
    if (photo.aspectRatio) {
      setRealAspectRatio(photo.aspectRatio);
    }
  }, [photo.aspectRatio]);

  const handleImageLoad = (e) => {
    const nw = e.target.naturalWidth;
    const nh = e.target.naturalHeight;
    if (nw > 0 && nh > 0) {
      setRealAspectRatio(`${nw}/${nh}`);
    }
  };

  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start end', 'center center']
  });

  // Column-based entrance direction logic
  const initialX = colIdx === 0 ? -125 : colIdx === 2 ? 125 : 0;
  const initialY = colIdx === 1 ? 55 : 35; // Middle column glides up vertically

  // Continuous 2-way scrubbed transforms
  const x = useTransform(scrollYProgress, [0, 1], [initialX, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [initialY, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [0, 1]);

  const isLcpCandidate = globalIdx === 0;
  const isBelowFold = globalIdx >= 6;

  const handleKeyDown = (e) => {
    if (e.target.closest('a')) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActivePhoto(photo);
    }
  };

  return (
    <motion.div
      ref={cardRef}
      role="button"
      tabIndex={0}
      aria-label={`Open ${photo.title}`}
      onKeyDown={handleKeyDown}
      style={{
        x: prefersReducedMotion ? 0 : x,
        y: prefersReducedMotion ? 0 : y,
        opacity: prefersReducedMotion ? 1 : opacity,
        ...(isBelowFold
          ? {
              contentVisibility: 'auto',
              containIntrinsicSize: 'auto none auto 380px'
            }
          : {})
      }}
      whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
      transition={{ duration: 0.3 }}
      onClick={() => setActivePhoto(photo)}
      className="group relative rounded-xl overflow-visible hover:z-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B38] dark:focus-visible:ring-[#FF8C2A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F6] dark:focus-visible:ring-offset-[#08080A]"
    >
      <CardEclipseGlow rounded="rounded-xl" />
      <div
        className="w-full relative rounded-xl overflow-hidden flex items-center justify-center bg-stone-100 dark:bg-neutral-900 shadow-xs group-hover:shadow-2xl dark:group-hover:shadow-[0_0_28px_rgba(255,72,0,0.35)] border border-stone-200/70 dark:border-neutral-800/80 dark:group-hover:border-transparent transition-colors duration-300"
        style={{ aspectRatio: realAspectRatio }}
      >
        <img
          src={photo.mediumUrl || photo.thumbUrl}
          alt={photo.title}
          loading={isLcpCandidate ? undefined : 'lazy'}
          fetchPriority={isLcpCandidate ? 'high' : undefined}
          referrerPolicy="no-referrer"
          onLoad={handleImageLoad}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
          onError={(e) => {
            e.target.src = photo.thumbUrl;
          }}
        />

        {/* Video Pill Badge */}
        {photo.isVideo && (
          <div className="absolute top-3.5 left-3.5 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/65 backdrop-blur-md text-white text-[11px] font-mono font-medium shadow-md border border-white/15">
            <Play className="w-3 h-3 fill-white text-white" aria-hidden="true" />
            <span>{photo.duration || 'VIDEO'}</span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 p-5 flex flex-col justify-between z-10 text-left">
          <div className="flex justify-end">
            <div className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md text-white border border-white/20 flex items-center justify-center transform -translate-y-1 group-hover:translate-y-0 transition-transform duration-300">
              {photo.isVideo ? (
                <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              )}
            </div>
          </div>

          <div>
            <h3 className="font-editorial text-lg font-medium text-white leading-snug line-clamp-2">
              {photo.title}
            </h3>
            <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-white/75">
              <span className="flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3 h-3 text-[#C89D5C]" aria-hidden="true" />
                {photo.dateTaken}
              </span>
              <a
                href={photo.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-white/90 hover:text-[#C89D5C] flex items-center gap-1 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89D5C]"
                title={isGooglePhoto(photo) ? 'Open on Google Photos' : 'Open on Flickr'}
              >
                <span>{isGooglePhoto(photo) ? 'Google Photos' : 'Flickr'}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

function getAspectRatioHeight(aspectRatioStr) {
  if (!aspectRatioStr) return 0.75;
  const parts = aspectRatioStr.split('/');
  if (parts.length === 2) {
    const w = parseFloat(parts[0]);
    const h = parseFloat(parts[1]);
    if (w > 0 && h > 0) return h / w;
  }
  return 0.75;
}

/**
 * MatrixCard Component (Matrix View - Native Engine Offscreen Pruning, Progressive Loading & Starfield Repulsion)
 * Uses content-visibility: auto for instant browser offscreen pruning, preserving zero GPU memory bloat.
 * Loads fast, aspect-ratio-preserving 320px (_n) image instantly, upgrading to 640px (_z) HD on hover.
 */
const MatrixCard = memo(function MatrixCard({ photo, globalIdx, cursorX, cursorY, setActivePhoto, prefersReducedMotion }) {
  const cardRef = useRef(null);
  const isInView = useInView(cardRef, { margin: '200px 0px 200px 0px' });
  const [isHovered, setIsHovered] = useState(false);
  const [realAspectRatio, setRealAspectRatio] = useState(photo.aspectRatio || '4/3');

  useEffect(() => {
    if (photo.aspectRatio) {
      setRealAspectRatio(photo.aspectRatio);
    }
  }, [photo.aspectRatio]);

  const handleImageLoad = (e) => {
    const nw = e.target.naturalWidth;
    const nh = e.target.naturalHeight;
    if (nw > 0 && nh > 0) {
      setRealAspectRatio(`${nw}/${nh}`);
    }
  };

  // Progressive image resolution sources
  const lowResSrc = photo.small320Url || photo.smallUrl || photo.thumbUrl;
  const highResSrc = photo.thumbUrl || photo.mediumUrl;
  const currentSrc = isHovered ? highResSrc : lowResSrc;

  // Viewport-gated mouse displacement math: skips calculations if offscreen
  const rawShiftX = useTransform(cursorX, (cx) => {
    if (!isInView || cx === -9999 || !cardRef.current) return 0;
    const rect = cardRef.current.getBoundingClientRect();
    const cardCenterX = rect.left + rect.width / 2;
    const dx = cardCenterX - cx;
    const cy = cursorY.get();
    const dy = (rect.top + rect.height / 2) - cy;
    const dist = Math.hypot(dx, dy);
    const radius = 210;

    if (dist < radius && dist > 0) {
      const factor = Math.pow(1 - dist / radius, 2);
      return (dx / dist) * factor * 22;
    }
    return 0;
  });

  const rawShiftY = useTransform(cursorY, (cy) => {
    if (!isInView || cy === -9999 || !cardRef.current) return 0;
    const rect = cardRef.current.getBoundingClientRect();
    const cardCenterY = rect.top + rect.height / 2;
    const cx = cursorX.get();
    const dx = (rect.left + rect.width / 2) - cx;
    const dy = cardCenterY - cy;
    const dist = Math.hypot(dx, dy);
    const radius = 210;

    if (dist < radius && dist > 0) {
      const factor = Math.pow(1 - dist / radius, 2);
      return (dy / dist) * factor * 22;
    }
    return 0;
  });

  // Soft, floating starfield spring physics
  const shiftX = useSpring(rawShiftX, { stiffness: 180, damping: 24 });
  const shiftY = useSpring(rawShiftY, { stiffness: 180, damping: 24 });

  const isLcpCandidate = globalIdx === 0;
  const isBelowFold = globalIdx >= 6;

  const handleKeyDown = (e) => {
    if (e.target.closest('a')) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActivePhoto(photo);
    }
  };

  return (
    <motion.div
      ref={cardRef}
      role="button"
      tabIndex={0}
      aria-label={`Open ${photo.title}`}
      onKeyDown={handleKeyDown}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : Math.min((globalIdx % 12) * 0.03, 0.36) }}
      style={{
        x: prefersReducedMotion ? 0 : shiftX,
        y: prefersReducedMotion ? 0 : shiftY,
        ...(isBelowFold && !isHovered
          ? {
              contentVisibility: 'auto',
              containIntrinsicSize: 'auto none auto 240px'
            }
          : {})
      }}
      whileHover={prefersReducedMotion ? undefined : { scale: 1.05, zIndex: 30 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => setActivePhoto(photo)}
      className="group relative rounded-lg overflow-visible cursor-pointer z-10 will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B38] dark:focus-visible:ring-[#FF8C2A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F6] dark:focus-visible:ring-offset-[#08080A]"
    >
      <CardEclipseGlow rounded="rounded-lg" />
      <div
        className="w-full relative rounded-lg overflow-hidden flex items-center justify-center bg-stone-100 dark:bg-neutral-900 shadow-xs group-hover:shadow-2xl dark:group-hover:shadow-[0_0_24px_rgba(255,72,0,0.35)] border border-stone-200/70 dark:border-neutral-800/80 dark:group-hover:border-transparent transition-colors duration-300"
        style={{ aspectRatio: realAspectRatio }}
      >
        <img
          src={currentSrc}
          alt={photo.title}
          loading={isLcpCandidate ? undefined : 'lazy'}
          fetchPriority={isLcpCandidate ? 'high' : undefined}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={handleImageLoad}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          onError={(e) => {
            e.target.src = photo.thumbUrl;
          }}
        />

        {/* Video Pill Badge */}
        {photo.isVideo && (
          <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md text-white text-[10px] font-mono font-medium shadow-md border border-white/15">
            <Play className="w-2.5 h-2.5 fill-white text-white" />
            <span>{photo.duration || 'VIDEO'}</span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 p-3 flex flex-col justify-between z-10 text-left">
          <div className="flex justify-end">
            <div className="w-7 h-7 rounded-full bg-black/50 backdrop-blur-md text-white border border-white/20 flex items-center justify-center">
              {photo.isVideo ? (
                <Play className="w-3 h-3 text-white fill-white ml-0.5" />
              ) : (
                <Maximize2 className="w-3 h-3 text-white" />
              )}
            </div>
          </div>

          <div>
            <h4 className="font-editorial text-xs sm:text-sm font-medium text-white leading-snug line-clamp-2">
              {photo.title}
            </h4>
            <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-white/75">
              <span className="flex items-center gap-1">
                <Calendar className="w-2.5 h-2.5 text-[#C89D5C]" />
                {photo.dateTaken}
              </span>
              <a
                href={photo.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-white/90 hover:text-[#C89D5C] flex items-center gap-0.5 transition-colors"
                title={isGooglePhoto(photo) ? 'Open on Google Photos' : 'Open on Flickr'}
              >
                <span>{isGooglePhoto(photo) ? 'Google Photos' : 'Flickr'}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

/**
 * Column Parallax Container for Matrix View
 */
function MatrixColumnContainer({ colIdx, children, scrollYProgress, prefersReducedMotion }) {
  const speeds = [
    [0, -12],
    [0, 12],
    [0, -8],
    [0, 8],
    [0, -10],
    [0, 10]
  ];
  const range = speeds[colIdx % speeds.length];
  const y = useTransform(scrollYProgress, [0, 1], range);

  return (
    <motion.div style={prefersReducedMotion ? undefined : { y }} className="flex flex-col gap-4 sm:gap-5">
      {children}
    </motion.div>
  );
}

/**
 * Responsive Page Pagination Controls Component (50 / 100 / 200 photos per page)
 */
function PaginationBar({ currentPage, totalPages, pageSize, setPageSize, setCurrentPage, sectionRef, totalPhotos }) {
  if (totalPhotos <= 50) return null;

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage) return;
    setCurrentPage(newPage);
    if (sectionRef && sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const startIdx = (currentPage - 1) * pageSize + 1;
  const endIdx = Math.min(totalPhotos, currentPage * pageSize);

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav aria-label="Gallery pagination" className="mt-14 mb-6 flex flex-col sm:flex-row items-center justify-between gap-5 py-4 px-5 rounded-xl bg-stone-100/80 dark:bg-neutral-900/80 border border-stone-200/80 dark:border-neutral-800 backdrop-blur-md relative z-20">
      {/* Page Size Selector */}
      <div className="flex items-center gap-2.5">
        <span className="text-[11px] font-mono text-stone-500 dark:text-neutral-400 uppercase tracking-[0.14em]">Per Page</span>
        <div className="flex items-center gap-1 bg-stone-200/60 dark:bg-neutral-800/70 p-0.5 rounded-lg">
          {[50, 100, 200].map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={pageSize === size}
              onClick={() => {
                setPageSize(size);
                if (sectionRef && sectionRef.current) {
                  sectionRef.current.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B38] dark:focus-visible:ring-[#C89D5C] ${
                pageSize === size
                  ? 'bg-[#9A6B38] dark:bg-[#C89D5C] text-white dark:text-neutral-950 shadow-xs font-semibold'
                  : 'text-stone-600 dark:text-neutral-400 hover:text-[#121212] dark:hover:text-white'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Page Info */}
      <div className="text-xs font-mono text-stone-500 dark:text-neutral-400 tabular-nums">
        <span className="text-[#9A6B38] dark:text-[#C89D5C] font-semibold">{startIdx}—{endIdx}</span> / {totalPhotos} Works
      </div>

      {/* Page Navigation Buttons */}
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Previous page"
            className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-stone-700 dark:text-neutral-200 hover:border-[#9A6B38]/50 dark:hover:border-[#C89D5C]/50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors flex items-center gap-1 text-xs font-mono cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B38] dark:focus-visible:ring-[#C89D5C]"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>

          <div className="flex items-center gap-1">
            {pages.map((p) => (
              <button
                key={p}
                type="button"
                aria-label={`Page ${p}`}
                aria-current={currentPage === p ? 'page' : undefined}
                onClick={() => handlePageChange(p)}
                className={`w-8 h-8 rounded-lg text-xs font-mono transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B38] dark:focus-visible:ring-[#C89D5C] ${
                  currentPage === p
                    ? 'bg-[#9A6B38] dark:bg-[#C89D5C] text-white dark:text-neutral-950 font-semibold shadow-xs'
                    : 'bg-white/60 dark:bg-neutral-800/50 text-stone-600 dark:text-neutral-400 hover:bg-stone-200/70 dark:hover:bg-neutral-700'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            aria-label="Next page"
            className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-stone-700 dark:text-neutral-200 hover:border-[#9A6B38]/50 dark:hover:border-[#C89D5C]/50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors flex items-center gap-1 text-xs font-mono cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B38] dark:focus-visible:ring-[#C89D5C]"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  );
}

/**
 * Column Parallax Container for Masonry View (Exact mfrports.com 3-column Zipper Parallax)
 */
function ZipperColumnContainer({ colIdx, children, scrollYProgress, prefersReducedMotion }) {
  const parallaxRanges = [
    [0, -120], // Column 0 slides UP
    [0, 120],  // Column 1 slides DOWN (Zipper Opposite!)
    [0, -90]   // Column 2 slides UP
  ];
  const range = parallaxRanges[colIdx % parallaxRanges.length];
  const y = useTransform(scrollYProgress, [0, 1], range);

  return (
    <motion.div style={prefersReducedMotion ? undefined : { y }} className="flex flex-col gap-2.5 sm:gap-3 lg:gap-3.5">
      {children}
    </motion.div>
  );
}

export default function GalleryGrid() {
  const {
    photos,
    loading,
    setActivePhoto,
    viewMode,
    pageSize,
    setPageSize,
    currentPage,
    setCurrentPage,
    searchQuery,
    setSearchQuery
  } = useFlickr();

  const prefersReducedMotion = useReducedMotion();

  const sectionRef = useRef(null);
  const windowWidth = useWindowWidth();

  // Scroll Progress relative to Gallery Section
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start']
  });

  // Motion values for Matrix View Starfield mouse displacement
  const cursorX = useMotionValue(-9999);
  const cursorY = useMotionValue(-9999);

  const handleMouseMove = (e) => {
    if (viewMode === 'grid') {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
    }
  };

  const handleMouseLeave = () => {
    if (viewMode === 'grid') {
      cursorX.set(-9999);
      cursorY.set(-9999);
    }
  };

  // Responsive column counts
  const matrixCols = useMemo(() => {
    if (windowWidth >= 1536) return 6;
    if (windowWidth >= 1280) return 5;
    if (windowWidth >= 1024) return 4;
    if (windowWidth >= 640) return 3;
    return 2;
  }, [windowWidth]);

  const masonryCols = useMemo(() => {
    if (windowWidth >= 1024) return 3;
    if (windowWidth >= 640) return 2;
    return 1;
  }, [windowWidth]);

  // Page pagination slicing
  const activePageSize = pageSize || 50;
  const totalPages = Math.ceil(photos.length / activePageSize);
  const paginatedPhotos = useMemo(() => {
    const start = (currentPage - 1) * activePageSize;
    return photos.slice(start, start + activePageSize);
  }, [photos, currentPage, activePageSize]);

  // Shortest-Column Height Balancing: preserves native image aspect ratios while filling all columns evenly without gaps
  const matrixColumns = useMemo(() => {
    const cols = Array.from({ length: matrixCols }, () => ({
      items: [],
      height: 0
    }));
    if (viewMode !== 'grid') return cols.map(c => c.items);

    paginatedPhotos.forEach((photo, idx) => {
      const globalIdx = (currentPage - 1) * activePageSize + idx;
      const h = getAspectRatioHeight(photo.aspectRatio);

      let minColIdx = 0;
      let minHeight = cols[0].height;
      for (let c = 1; c < matrixCols; c++) {
        if (cols[c].height < minHeight) {
          minHeight = cols[c].height;
          minColIdx = c;
        }
      }

      cols[minColIdx].items.push({ photo, globalIdx });
      cols[minColIdx].height += h + 0.08;
    });

    return cols.map(c => c.items);
  }, [paginatedPhotos, matrixCols, currentPage, activePageSize, viewMode]);

  const masonryColumns = useMemo(() => {
    const cols = Array.from({ length: masonryCols }, () => ({
      items: [],
      height: 0
    }));
    if (viewMode === 'grid') return cols.map(c => c.items);

    paginatedPhotos.forEach((photo, idx) => {
      const globalIdx = (currentPage - 1) * activePageSize + idx;
      const h = getAspectRatioHeight(photo.aspectRatio);

      let minColIdx = 0;
      let minHeight = cols[0].height;
      for (let c = 1; c < masonryCols; c++) {
        if (cols[c].height < minHeight) {
          minHeight = cols[c].height;
          minColIdx = c;
        }
      }

      cols[minColIdx].items.push({ photo, globalIdx, colIdx: minColIdx });
      cols[minColIdx].height += h + 0.08;
    });

    return cols.map(c => c.items);
  }, [paginatedPhotos, masonryCols, currentPage, activePageSize, viewMode]);

  if (loading && photos.length === 0) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-96 rounded-3xl skeleton-shimmer border border-neutral-200 dark:border-neutral-800" />
        ))}
      </div>
    );
  }

  if (!loading && photos.length === 0) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 py-24 text-center flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-stone-100 dark:bg-neutral-900 flex items-center justify-center mb-4 text-[#9A6B38] dark:text-[#C89D5C] border border-stone-200 dark:border-neutral-800">
          <Eye className="w-8 h-8" aria-hidden="true" />
        </div>
        <h3 className="text-xl font-editorial font-medium text-[#121212] dark:text-[#F2F0EC]">No Photos Found</h3>
        <p className="text-sm text-stone-500 dark:text-neutral-400 mt-2 max-w-md">
          {searchQuery
            ? `No works matched "${searchQuery}" in this collection.`
            : 'Try selecting another album from the collection menu.'}
        </p>
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-5 px-4 py-2 rounded-lg bg-[#9A6B38] dark:bg-[#C89D5C] text-white dark:text-neutral-950 font-mono text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B38] dark:focus-visible:ring-[#C89D5C] focus-visible:ring-offset-2"
          >
            Clear Search
          </button>
        )}
      </div>
    );
  }

  // Render Matrix View
  if (viewMode === 'grid') {
    return (
      <section
        ref={sectionRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="max-w-[1600px] mx-auto px-4 sm:px-8 py-8 relative min-h-screen"
      >
        <StarfieldCanvas cursorX={cursorX} cursorY={cursorY} />

        <div
          className="grid gap-4 sm:gap-5 items-start relative z-10"
          style={{
            gridTemplateColumns: `repeat(${matrixCols}, minmax(0, 1fr))`
          }}
        >
          {matrixColumns.map((colItems, colIdx) => (
            <MatrixColumnContainer
              key={`matrix-col-${colIdx}-${matrixCols}`}
              colIdx={colIdx}
              scrollYProgress={scrollYProgress}
              prefersReducedMotion={prefersReducedMotion}
            >
              {colItems.map(({ photo, globalIdx }) => (
                <MatrixCard
                  key={`matrix-${photo.id}-${globalIdx}`}
                  photo={photo}
                  globalIdx={globalIdx}
                  cursorX={cursorX}
                  cursorY={cursorY}
                  setActivePhoto={setActivePhoto}
                  prefersReducedMotion={prefersReducedMotion}
                />
              ))}
            </MatrixColumnContainer>
          ))}
        </div>

        {/* Pagination Controls */}
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={activePageSize}
          setPageSize={setPageSize}
          setCurrentPage={setCurrentPage}
          sectionRef={sectionRef}
          totalPhotos={photos.length}
        />
      </section>
    );
  }

  // Render Masonry View
  return (
    <section ref={sectionRef} className="max-w-[1920px] mx-auto px-2 sm:px-3.5 lg:px-4 py-4 min-h-screen">
      <div
        className="grid gap-2.5 sm:gap-3 lg:gap-3.5 items-start"
        style={{
          gridTemplateColumns: `repeat(${masonryCols}, minmax(0, 1fr))`
        }}
      >
        {masonryColumns.map((colItems, colIdx) => (
          <ZipperColumnContainer
            key={`masonry-col-${colIdx}-${masonryCols}`}
            colIdx={colIdx}
            scrollYProgress={scrollYProgress}
            prefersReducedMotion={prefersReducedMotion}
          >
            {colItems.map(({ photo, globalIdx, colIdx: itemColIdx }) => (
              <ZipperCard
                key={`zipper-${photo.id}-${globalIdx}`}
                photo={photo}
                globalIdx={globalIdx}
                colIdx={itemColIdx}
                setActivePhoto={setActivePhoto}
                prefersReducedMotion={prefersReducedMotion}
              />
            ))}
          </ZipperColumnContainer>
        ))}
      </div>

      {/* Pagination Controls */}
      <PaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={activePageSize}
        setPageSize={setPageSize}
        setCurrentPage={setCurrentPage}
        sectionRef={sectionRef}
        totalPhotos={photos.length}
      />
    </section>
  );
}
