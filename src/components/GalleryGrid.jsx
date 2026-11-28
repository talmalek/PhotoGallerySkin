import React, { useEffect, useRef, useState, useMemo, useCallback, memo } from 'react';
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
const ZipperCard = memo(function ZipperCard({ photo, globalIdx, colIdx, measuredRatio, onMeasureRatio, colWidth, setActivePhoto, prefersReducedMotion }) {
  const cardRef = useRef(null);
  const [realAspectRatio, setRealAspectRatio] = useState(measuredRatio || photo.aspectRatio || '4/3');

  useEffect(() => {
    const nextRatio = measuredRatio || photo.aspectRatio;
    if (nextRatio) {
      setRealAspectRatio(nextRatio);
    }
  }, [measuredRatio, photo.aspectRatio]);

  const handleImageLoad = (e) => {
    const nw = e.target.naturalWidth;
    const nh = e.target.naturalHeight;
    if (nw > 0 && nh > 0) {
      setRealAspectRatio(`${nw}/${nh}`);
      onMeasureRatio?.(photo.id, nw, nh);
    }
  };

  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start end', 'end end']
  });

  // Column-based entrance direction logic
  const initialX = colIdx === 0 ? -125 : colIdx === 2 ? 125 : 0;
  const initialY = colIdx === 1 ? 55 : 35; // Middle column glides up vertically

  // Continuous 2-way scrubbed transforms (settles completely before bottom of page)
  const x = useTransform(scrollYProgress, [0, 1], [initialX, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [initialY, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [0, 1]);

  const isLcpCandidate = globalIdx === 0;
  const isBelowFold = globalIdx >= 6;
  const estimatedBlockSize = Math.max(120, Math.round((colWidth || 420) * getAspectRatioHeight(realAspectRatio)));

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
              containIntrinsicSize: `auto none auto ${estimatedBlockSize}px`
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
 * Compute total normalized height of a column given its item heights and inter-card gap ratio.
 */
function calcColumnHeight(items, gapRatio) {
  if (items.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    total += items[i].h;
  }
  return total + (items.length - 1) * gapRatio;
}

/**
 * Shortest-column distribution followed by a bottom-edge balancing pass.
 * Preserves natural reading order for the body of the grid while eliminating
 * large empty gaps at the bottom of Matrix columns.
 */
function distributeBalancedColumns(entries, numCols, gapRatio) {
  const cols = Array.from({ length: numCols }, () => ({
    items: [],
    height: 0
  }));

  if (numCols <= 1 || entries.length === 0) {
    if (numCols === 1) {
      cols[0].items = entries.map((e) => ({ ...e, colIdx: 0 }));
    }
    return cols.map((c) => c.items);
  }

  // Pass 1: Greedy shortest-column placement
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    let minColIdx = 0;
    let minHeight = cols[0].height;
    for (let c = 1; c < numCols; c++) {
      if (cols[c].height < minHeight) {
        minHeight = cols[c].height;
        minColIdx = c;
      }
    }
    const added = entry.h + (cols[minColIdx].items.length > 0 ? gapRatio : 0);
    cols[minColIdx].items.push({ ...entry, colIdx: minColIdx });
    cols[minColIdx].height += added;
  }

  // Pass 2: Local bottom-edge refinement (move or swap among bottom 2 items)
  const getSpread = (heights) => {
    let minH = heights[0];
    let maxH = heights[0];
    for (let c = 1; c < heights.length; c++) {
      if (heights[c] < minH) minH = heights[c];
      if (heights[c] > maxH) maxH = heights[c];
    }
    return maxH - minH;
  };

  for (let iter = 0; iter < 24; iter++) {
    let tallestIdx = 0;
    let shortestIdx = 0;
    for (let c = 1; c < numCols; c++) {
      if (cols[c].height > cols[tallestIdx].height) tallestIdx = c;
      if (cols[c].height < cols[shortestIdx].height) shortestIdx = c;
    }

    const currentHeights = cols.map((c) => c.height);
    const currentSpread = currentHeights[tallestIdx] - currentHeights[shortestIdx];
    if (currentSpread <= 0.05) break;

    let bestAction = null;
    let bestSpread = currentSpread - 0.015;

    // Candidate A: Move the last item of the tallest column to the shortest column
    const tallestItems = cols[tallestIdx].items;
    if (tallestItems.length > 1) {
      const lastItem = tallestItems[tallestItems.length - 1];
      const nextHeights = currentHeights.slice();
      nextHeights[tallestIdx] -= lastItem.h + gapRatio;
      nextHeights[shortestIdx] += lastItem.h + (cols[shortestIdx].items.length > 0 ? gapRatio : 0);
      const nextSpread = getSpread(nextHeights);
      if (nextSpread < bestSpread) {
        bestSpread = nextSpread;
        bestAction = { type: 'move', from: tallestIdx, to: shortestIdx };
      }
    }

    // Candidate B: Swap one of the bottom 2 items of the tallest column with one of the bottom 2 items of another column
    const tStart = Math.max(0, tallestItems.length - 2);
    for (let c = 0; c < numCols; c++) {
      if (c === tallestIdx) continue;
      const otherItems = cols[c].items;
      const oStart = Math.max(0, otherItems.length - 2);
      for (let ti = tStart; ti < tallestItems.length; ti++) {
        for (let oi = oStart; oi < otherItems.length; oi++) {
          const delta = tallestItems[ti].h - otherItems[oi].h;
          if (delta <= 0) continue;
          const nextHeights = currentHeights.slice();
          nextHeights[tallestIdx] -= delta;
          nextHeights[c] += delta;
          const nextSpread = getSpread(nextHeights);
          if (nextSpread < bestSpread) {
            bestSpread = nextSpread;
            bestAction = { type: 'swap', colA: tallestIdx, idxA: ti, colB: c, idxB: oi };
          }
        }
      }
    }

    if (!bestAction) break;

    if (bestAction.type === 'move') {
      const moved = cols[bestAction.from].items.pop();
      moved.colIdx = bestAction.to;
      cols[bestAction.to].items.push(moved);
      cols[bestAction.from].height = calcColumnHeight(cols[bestAction.from].items, gapRatio);
      cols[bestAction.to].height = calcColumnHeight(cols[bestAction.to].items, gapRatio);
    } else {
      const itemA = cols[bestAction.colA].items[bestAction.idxA];
      const itemB = cols[bestAction.colB].items[bestAction.idxB];
      itemA.colIdx = bestAction.colB;
      itemB.colIdx = bestAction.colA;
      cols[bestAction.colA].items[bestAction.idxA] = itemB;
      cols[bestAction.colB].items[bestAction.idxB] = itemA;
      cols[bestAction.colA].height = calcColumnHeight(cols[bestAction.colA].items, gapRatio);
      cols[bestAction.colB].height = calcColumnHeight(cols[bestAction.colB].items, gapRatio);
    }
  }

  return cols.map((c) => c.items);
}

/**
 * MatrixCard Component (Matrix View - Native Engine Offscreen Pruning, Progressive Loading & Starfield Repulsion)
 * Uses content-visibility: auto for instant browser offscreen pruning, preserving zero GPU memory bloat.
 * Loads fast, aspect-ratio-preserving 320px (_n) image instantly, upgrading to 640px (_z) HD on hover.
 */
const MatrixCard = memo(function MatrixCard({
  photo,
  globalIdx,
  measuredRatio,
  onMeasureRatio,
  colWidth,
  skipEntrance,
  cursorX,
  cursorY,
  setActivePhoto,
  prefersReducedMotion
}) {
  const cardRef = useRef(null);
  const isInView = useInView(cardRef, { margin: '200px 0px 200px 0px' });
  const [isHovered, setIsHovered] = useState(false);
  const [realAspectRatio, setRealAspectRatio] = useState(measuredRatio || photo.aspectRatio || '4/3');

  useEffect(() => {
    const nextRatio = measuredRatio || photo.aspectRatio;
    if (nextRatio) {
      setRealAspectRatio(nextRatio);
    }
  }, [measuredRatio, photo.aspectRatio]);

  const handleImageLoad = (e) => {
    const nw = e.target.naturalWidth;
    const nh = e.target.naturalHeight;
    if (nw > 0 && nh > 0) {
      setRealAspectRatio(`${nw}/${nh}`);
      onMeasureRatio?.(photo.id, nw, nh);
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
  const estimatedBlockSize = Math.max(80, Math.round((colWidth || 240) * getAspectRatioHeight(realAspectRatio)));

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
      initial={prefersReducedMotion || skipEntrance ? false : { opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: prefersReducedMotion || skipEntrance ? 0 : Math.min((globalIdx % 12) * 0.03, 0.36) }}
      style={{
        x: prefersReducedMotion ? 0 : shiftX,
        y: prefersReducedMotion ? 0 : shiftY,
        ...(isBelowFold && !isHovered
          ? {
              contentVisibility: 'auto',
              containIntrinsicSize: `auto none auto ${estimatedBlockSize}px`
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
  const peaks = [-10, 10, -7, 7, -8, 8];
  const peak = peaks[colIdx % peaks.length];
  const y = useTransform(scrollYProgress, [0, 0.5, 1], [0, peak, 0]);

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
 * Column Parallax Container for Masonry View (3-column Zipper Parallax converging flush at top & bottom)
 */
function ZipperColumnContainer({ colIdx, children, scrollYProgress, prefersReducedMotion }) {
  const peaks = [
    -48, // Column 0 slides UP mid-scroll, converges to 0 at edges
    48,  // Column 1 slides DOWN mid-scroll, converges to 0 at edges
    -36  // Column 2 slides UP mid-scroll, converges to 0 at edges
  ];
  const peak = peaks[colIdx % peaks.length];
  const y = useTransform(scrollYProgress, [0, 0.5, 1], [0, peak, 0]);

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

  // Scroll Progress relative to Gallery Section (reaches 1.0 when section bottom reaches viewport bottom)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end end']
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

  // Dynamic measured aspect ratios (self-heals stale/missing metadata such as cached 4/3 Google Photos)
  const [measuredRatios, setMeasuredRatios] = useState({});
  const measuredRef = useRef({});
  const pendingRatiosRef = useRef({});
  const flushTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    };
  }, []);

  const photoAspectLookup = useMemo(() => {
    const map = new Map();
    paginatedPhotos.forEach((p) => map.set(p.id, p.aspectRatio || '4/3'));
    return map;
  }, [paginatedPhotos]);

  const handleMeasureRatio = useCallback((photoId, nw, nh) => {
    if (!photoId || nw <= 0 || nh <= 0) return;
    const actualH = nh / nw;
    const knownStr = pendingRatiosRef.current[photoId] || measuredRef.current[photoId] || photoAspectLookup.get(photoId);
    const knownH = getAspectRatioHeight(knownStr);
    if (Math.abs(actualH - knownH) / Math.max(knownH, 0.01) < 0.04) return;

    pendingRatiosRef.current[photoId] = `${nw}/${nh}`;
    if (!flushTimerRef.current) {
      flushTimerRef.current = setTimeout(() => {
        flushTimerRef.current = null;
        const batch = pendingRatiosRef.current;
        pendingRatiosRef.current = {};
        if (Object.keys(batch).length === 0) return;
        measuredRef.current = { ...measuredRef.current, ...batch };
        setMeasuredRatios((prev) => ({ ...prev, ...batch }));
      }, 120);
    }
  }, [photoAspectLookup]);

  // Exact column width and normalized gap ratio for Matrix view
  const { matrixColWidth, matrixGapRatio } = useMemo(() => {
    const padX = windowWidth >= 640 ? 64 : 32;
    const gapPx = windowWidth >= 640 ? 20 : 16;
    const innerWidth = Math.max(280, Math.min(windowWidth, 1600) - padX);
    const colWidth = Math.max(110, (innerWidth - gapPx * (matrixCols - 1)) / matrixCols);
    return { matrixColWidth: colWidth, matrixGapRatio: gapPx / colWidth };
  }, [windowWidth, matrixCols]);

  // Bottom-balanced column distribution for Matrix View
  const matrixColumns = useMemo(() => {
    if (viewMode !== 'grid') return Array.from({ length: matrixCols }, () => []);
    const entries = paginatedPhotos.map((photo, idx) => {
      const globalIdx = (currentPage - 1) * activePageSize + idx;
      const ratioStr = measuredRatios[photo.id] || photo.aspectRatio;
      return { photo, globalIdx, h: getAspectRatioHeight(ratioStr) };
    });
    return distributeBalancedColumns(entries, matrixCols, matrixGapRatio);
  }, [paginatedPhotos, matrixCols, matrixGapRatio, currentPage, activePageSize, viewMode, measuredRatios]);

  // Exact column width and normalized gap ratio for Masonry view
  const { masonryColWidth, masonryGapRatio } = useMemo(() => {
    const padX = windowWidth >= 1024 ? 32 : windowWidth >= 640 ? 28 : 16;
    const gapPx = windowWidth >= 1024 ? 14 : windowWidth >= 640 ? 12 : 10;
    const innerWidth = Math.max(280, Math.min(windowWidth, 1920) - padX);
    const colWidth = Math.max(160, (innerWidth - gapPx * (masonryCols - 1)) / masonryCols);
    return { masonryColWidth: colWidth, masonryGapRatio: gapPx / colWidth };
  }, [windowWidth, masonryCols]);

  const masonryColumns = useMemo(() => {
    if (viewMode === 'grid') return Array.from({ length: masonryCols }, () => []);
    const entries = paginatedPhotos.map((photo, idx) => {
      const globalIdx = (currentPage - 1) * activePageSize + idx;
      const ratioStr = measuredRatios[photo.id] || photo.aspectRatio;
      return { photo, globalIdx, h: getAspectRatioHeight(ratioStr) };
    });
    return distributeBalancedColumns(entries, masonryCols, masonryGapRatio);
  }, [paginatedPhotos, masonryCols, masonryGapRatio, currentPage, activePageSize, viewMode, measuredRatios]);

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
    const hasMeasured = Object.keys(measuredRatios).length > 0;
    return (
      <section
        ref={sectionRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="max-w-[1600px] mx-auto px-4 sm:px-8 py-8 relative min-h-[50vh]"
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
                  measuredRatio={measuredRatios[photo.id]}
                  onMeasureRatio={handleMeasureRatio}
                  colWidth={matrixColWidth}
                  skipEntrance={hasMeasured}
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
    <section ref={sectionRef} className="max-w-[1920px] mx-auto px-2 sm:px-3.5 lg:px-4 py-4 min-h-[50vh]">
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
                measuredRatio={measuredRatios[photo.id]}
                onMeasureRatio={handleMeasureRatio}
                colWidth={masonryColWidth}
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
