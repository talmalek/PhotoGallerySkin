import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Camera,
  Calendar,
  Tag,
  Info,
  Sliders,
  Aperture,
  Zap,
  Disc,
  Clock,
  Sparkles,
  Layers,
  ZoomIn,
  ZoomOut,
  Play,
  Video
} from 'lucide-react';
import { useFlickr } from '../context/FlickrContext';
import { fetchPhotoExif } from '../services/flickrService';
import Tooltip from './Tooltip';

export default function LightboxModal() {
  const { activePhoto, setActivePhoto, navigateLightbox, photos, apiKey } = useFlickr();
  const [isZoomed, setIsZoomed] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [exifData, setExifData] = useState(null);
  const [exifLoading, setExifLoading] = useState(false);
  const [hoverZone, setHoverZone] = useState(null);
  const stageRef = useRef(null);

  // Load EXIF data whenever activePhoto changes
  useEffect(() => {
    if (!activePhoto) {
      setShowMetadata(false);
      setHoverZone(null);
      return;
    }
    setImageLoaded(false);
    setIsZoomed(false);

    let isMounted = true;
    setExifLoading(true);

    fetchPhotoExif(activePhoto.id, apiKey).then((data) => {
      if (isMounted) {
        setExifData(data);
        setExifLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [activePhoto, apiKey]);

  // Lock body scroll while lightbox is open
  useEffect(() => {
    if (!activePhoto) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activePhoto]);

  // Keyboard Navigation
  useEffect(() => {
    function handleKeyDown(e) {
      if (!activePhoto) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
      if (e.key === 'Escape') {
        if (isZoomed) {
          setIsZoomed(false);
        } else {
          setActivePhoto(null);
        }
      }
      if (e.key === 'ArrowRight') {
        navigateLightbox('next');
        setIsZoomed(false);
      }
      if (e.key === 'ArrowLeft') {
        navigateLightbox('prev');
        setIsZoomed(false);
      }
      if ((e.key === 'i' || e.key === 'I') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setShowMetadata((prev) => !prev);
      }
      if ((e.key === 'z' || e.key === 'Z') && !activePhoto.isVideo && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setIsZoomed((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePhoto, isZoomed, navigateLightbox, setActivePhoto]);

  if (!activePhoto) return null;

  const currentIndex = photos.findIndex(p => p.id === activePhoto.id);
  const totalPhotos = photos.length;
  const isGooglePhoto =
    activePhoto.source === 'google' ||
    activePhoto.id?.startsWith('gphoto_') ||
    (activePhoto.link || '').includes('google') ||
    (activePhoto.link || '').includes('goo.gl');
  const openSourceLabel = isGooglePhoto ? 'Open on Google Photos' : 'Open on Flickr';

  const descriptionText = activePhoto.description || 'Captured moment by Tal Malek.';
  const rtlCount = (descriptionText.match(/[\u0590-\u05FF\u0600-\u06FF]/g) || []).length;
  const ltrCount = (descriptionText.match(/[A-Za-z]/g) || []).length;
  const descriptionDir = rtlCount > ltrCount ? 'rtl' : 'ltr';

  const toggleZoom = (e) => {
    e.stopPropagation();
    setIsZoomed((prev) => {
      const next = !prev;
      if (next) setHoverZone(null);
      return next;
    });
  };

  const handleStageMouseMove = (e) => {
    if (isZoomed || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX <= 0.25) {
      if (hoverZone !== 'left') setHoverZone('left');
    } else if (relX >= 0.75) {
      if (hoverZone !== 'right') setHoverZone('right');
    } else if (hoverZone !== null) {
      setHoverZone(null);
    }
  };

  return (
    <AnimatePresence>
      {/* Blurred Background Backdrop */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={activePhoto.title || 'Photo viewer'}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => {
          if (isZoomed) {
            setIsZoomed(false);
          } else {
            setActivePhoto(null);
          }
        }}
        className={`fixed inset-0 z-50 bg-neutral-950/90 backdrop-blur-3xl flex items-center justify-center overflow-hidden overscroll-contain transition-colors ${
          isZoomed ? 'p-0 cursor-zoom-out' : 'p-2 sm:p-3 cursor-zoom-in'
        }`}
      >
        {/* Top Control Header */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-2.5 left-3 right-3 sm:top-3 sm:left-4 sm:right-4 z-50 flex items-center justify-between pointer-events-auto"
        >
          <div className="flex items-center gap-3">
            <span className="px-3.5 py-1.5 rounded-full bg-white/90 text-neutral-900 text-xs font-mono font-bold shadow-lg border border-white/40 flex items-center gap-1.5">
              <span>{currentIndex >= 0 ? `${currentIndex + 1} / ${totalPhotos}` : 'Media'}</span>
              {activePhoto.isVideo && (
                <span className="ml-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <Play className="w-2.5 h-2.5 fill-white text-white" />
                  <span>{activePhoto.duration || 'VIDEO'}</span>
                </span>
              )}
            </span>
            <h2 className="text-sm sm:text-base font-bold text-white truncate max-w-md hidden sm:block">
              {activePhoto.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Magnifier Zoom Button (Images Only) */}
            {!activePhoto.isVideo && (
              <Tooltip label={isZoomed ? 'Fit Screen (Z)' : 'Full Screen (Z)'} position="bottom">
                <button
                  type="button"
                  onClick={toggleZoom}
                  aria-label={isZoomed ? 'Zoom out to fit screen' : 'Zoom in to full screen'}
                  className="p-2.5 rounded-2xl bg-white/90 hover:bg-white text-neutral-900 border border-white/40 shadow-lg transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-mono font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  {isZoomed ? (
                    <>
                      <ZoomOut className="w-4 h-4 text-amber-600 stroke-[2.5]" aria-hidden="true" />
                      <span className="hidden sm:inline">Fit Screen (-)</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="w-4 h-4 text-amber-600 stroke-[2.5]" aria-hidden="true" />
                      <span className="hidden sm:inline">Full Screen (+)</span>
                    </>
                  )}
                </button>
              </Tooltip>
            )}

            <Tooltip label={showMetadata ? 'Hide EXIF (I)' : 'EXIF Camera Specs (I)'} position="bottom">
              <button
                type="button"
                onClick={() => setShowMetadata(!showMetadata)}
                aria-pressed={showMetadata}
                aria-label="Toggle EXIF camera data"
                className={`p-2.5 rounded-2xl border transition-colors cursor-pointer shadow-lg flex items-center gap-1.5 text-xs font-mono font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  showMetadata ? 'bg-amber-500 text-neutral-950 border-amber-400' : 'bg-white/90 text-neutral-800 border-white/40 hover:bg-white'
                }`}
              >
                <Info className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">EXIF Info</span>
              </button>
            </Tooltip>

            <Tooltip label={openSourceLabel} position="bottom" align="right">
              <a
                href={activePhoto.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={openSourceLabel}
                className="p-2.5 rounded-2xl bg-white/90 text-neutral-800 hover:text-amber-800 border border-white/40 shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 inline-flex items-center justify-center"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </Tooltip>

            <Tooltip label="Close (Esc)" position="bottom" align="right">
              <button
                type="button"
                onClick={() => setActivePhoto(null)}
                aria-label="Close viewer"
                className="p-2.5 rounded-2xl bg-white text-neutral-900 hover:bg-neutral-100 shadow-xl border border-white/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </Tooltip>
          </div>
        </div>

        {/* Responsive Stage Row: Full-Bleed Media Stage + Non-Overlapping EXIF Drawer */}
        <div
          className={
            isZoomed
              ? 'fixed inset-0 z-40 flex items-center justify-center pointer-events-none'
              : 'w-full h-full pt-12 pb-1 flex items-center justify-center gap-3 pointer-events-none'
          }
        >
          {/* Center Image / Video Container */}
          <div
            ref={stageRef}
            onMouseMove={handleStageMouseMove}
            onMouseLeave={() => setHoverZone(null)}
            onClick={() => {
              if (isZoomed) {
                setIsZoomed(false);
              } else {
                setActivePhoto(null);
              }
            }}
            className={
              isZoomed
                ? 'w-full h-full flex items-center justify-center pointer-events-auto'
                : 'relative flex-1 min-w-0 h-full flex items-center justify-center pointer-events-auto'
            }
          >
            {currentIndex > 0 && !isZoomed && (
              <button
                type="button"
                aria-label="Previous photo"
                title="Previous (Left Arrow)"
                onClick={(e) => {
                  e.stopPropagation();
                  navigateLightbox('prev');
                  setIsZoomed(false);
                }}
                className={`absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-white/90 hover:bg-white text-neutral-900 border border-white/60 shadow-xl transition-opacity duration-200 cursor-pointer backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  hoverZone === 'left'
                    ? 'opacity-100 pointer-events-auto'
                    : 'opacity-0 pointer-events-none focus-visible:opacity-100 focus-visible:pointer-events-auto'
                }`}
              >
                <ChevronLeft className="w-6 h-6" aria-hidden="true" />
              </button>
            )}

            {currentIndex < totalPhotos - 1 && !isZoomed && (
              <button
                type="button"
                aria-label="Next photo"
                title="Next (Right Arrow)"
                onClick={(e) => {
                  e.stopPropagation();
                  navigateLightbox('next');
                  setIsZoomed(false);
                }}
                className={`absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-white/90 hover:bg-white text-neutral-900 border border-white/60 shadow-xl transition-opacity duration-200 cursor-pointer backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  hoverZone === 'right'
                    ? 'opacity-100 pointer-events-auto'
                    : 'opacity-0 pointer-events-none focus-visible:opacity-100 focus-visible:pointer-events-auto'
                }`}
              >
                <ChevronRight className="w-6 h-6" aria-hidden="true" />
              </button>
            )}

            {activePhoto.isVideo ? (
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                className="pointer-events-auto relative w-full h-full flex items-center justify-center"
                onClick={(e) => e.stopPropagation()}
              >
                {!imageLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-xl z-10 pointer-events-none">
                    <div className="w-12 h-12 rounded-full border-3 border-emerald-400 border-t-transparent animate-spin" />
                  </div>
                )}

                <video
                  key={activePhoto.videoUrl}
                  src={activePhoto.videoUrl}
                  poster={activePhoto.largeUrl || activePhoto.mediumUrl || activePhoto.thumbUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  referrerPolicy="no-referrer"
                  onLoadedData={() => setImageLoaded(true)}
                  onError={(e) => {
                    if (activePhoto.videoFallbackUrl && e.target.src !== activePhoto.videoFallbackUrl) {
                      e.target.src = activePhoto.videoFallbackUrl;
                    }
                  }}
                  className="max-h-full max-w-full w-full h-full rounded-xl bg-black object-contain"
                />
              </motion.div>
            ) : (
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                className={`pointer-events-auto relative flex items-center justify-center ${
                  isZoomed
                    ? 'w-screen h-screen max-w-none max-h-none p-0 cursor-zoom-out'
                    : 'w-full h-full cursor-zoom-in'
                }`}
                onClick={toggleZoom}
              >
                {!imageLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-12 h-12 rounded-full border-3 border-amber-400 border-t-transparent animate-spin" />
                  </div>
                )}

                <img
                  src={isZoomed ? (activePhoto.fullUrl || activePhoto.largeUrl) : (activePhoto.largeUrl || activePhoto.mediumUrl)}
                  alt={activePhoto.title}
                  referrerPolicy="no-referrer"
                  onLoad={() => setImageLoaded(true)}
                  className={`object-contain ${
                    isZoomed
                      ? 'w-full h-full max-w-none max-h-none rounded-none'
                      : 'w-full h-full rounded-xl'
                  }`}
                />
              </motion.div>
            )}
          </div>

          {/* Detailed EXIF Metadata Sidebar Drawer (Inline Split on Desktop, Overlay on Mobile) */}
          <AnimatePresence>
            {showMetadata && !isZoomed && (
              <motion.div
                initial={{ opacity: 0, x: 48 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 48 }}
                transition={{ duration: 0.25 }}
                onClick={(e) => e.stopPropagation()}
                className="fixed inset-x-3 top-14 bottom-3 lg:static lg:inset-auto lg:w-[340px] xl:w-[360px] lg:shrink-0 lg:h-[calc(100vh-4.25rem)] rounded-3xl bg-white/95 dark:bg-[#101014]/95 text-neutral-900 dark:text-[#F2F0EC] backdrop-blur-2xl p-6 border border-gray-200 dark:border-white/12 shadow-2xl z-50 overflow-y-auto overscroll-contain pointer-events-auto flex flex-col justify-between"
              >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-200 dark:border-white/10 pb-4 mb-4">
                  <span className="text-xs font-mono uppercase tracking-widest text-amber-700 dark:text-[#C89D5C] font-bold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-[#C89D5C]" aria-hidden="true" />
                    {activePhoto.isVideo ? 'Video Media Specs' : 'EXIF Camera Specs'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowMetadata(false)}
                    className="text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white text-xs font-mono cursor-pointer rounded px-1.5 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    Hide
                  </button>
                </div>

                <h3 className="text-xl font-bold text-neutral-900 dark:text-[#F2F0EC] mb-3 leading-tight">
                  {activePhoto.title}
                </h3>

                {/* Photo Description Card */}
                <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-[#C89D5C]/10 border border-amber-200/80 dark:border-[#C89D5C]/25 mb-5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-[#C89D5C] font-bold block mb-1.5">
                    Description
                  </span>
                  <p
                    dir={descriptionDir}
                    className={`text-xs sm:text-[13px] text-neutral-800 dark:text-neutral-200 leading-relaxed whitespace-pre-line break-words ${
                      descriptionDir === 'rtl' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {descriptionText}
                  </p>
                </div>

                {/* Video Media Specs Section */}
                {activePhoto.isVideo && (
                  <div className="space-y-3 mb-6">
                    <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <span className="text-[10px] font-mono uppercase text-emerald-700 dark:text-emerald-400 font-bold block mb-1">
                        Playback Stream
                      </span>
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                        <Video className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                        <span>720p HD MP4 (H.264)</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                      <div className="p-3 rounded-xl bg-neutral-100 dark:bg-[#18181F] border border-neutral-200 dark:border-white/10">
                        <span className="text-neutral-500 dark:text-neutral-400 block text-[10px] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> DURATION
                        </span>
                        <span className="text-neutral-900 dark:text-[#F2F0EC] font-bold mt-1 block">
                          {activePhoto.duration || '0:06'}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-neutral-100 dark:bg-[#18181F] border border-neutral-200 dark:border-white/10">
                        <span className="text-neutral-500 dark:text-neutral-400 block text-[10px] flex items-center gap-1">
                          <Play className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> MODE
                        </span>
                        <span className="text-neutral-900 dark:text-[#F2F0EC] font-bold mt-1 block">
                          Autoplay Loop
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Detailed EXIF Grid */}
                {!activePhoto.isVideo && exifData && (
                  <div className="space-y-4">
                    {/* Camera Body */}
                    <div className="p-3.5 rounded-2xl bg-neutral-100 dark:bg-[#18181F] border border-neutral-200 dark:border-white/10">
                      <span className="text-[10px] font-mono uppercase text-neutral-500 dark:text-neutral-400 block mb-1">
                        Camera Body
                      </span>
                      <div className="flex items-center gap-2 text-sm font-bold text-neutral-900 dark:text-[#F2F0EC]">
                        <Camera className="w-4 h-4 text-amber-600 dark:text-[#C89D5C] shrink-0" aria-hidden="true" />
                        <span>{exifData.camera}</span>
                      </div>
                    </div>

                    {/* Lens Spec */}
                    <div className="p-3.5 rounded-2xl bg-neutral-100 dark:bg-[#18181F] border border-neutral-200 dark:border-white/10">
                      <span className="text-[10px] font-mono uppercase text-neutral-500 dark:text-neutral-400 block mb-1">
                        Lens &amp; Optics
                      </span>
                      <div className="flex items-center gap-2 text-sm font-bold text-neutral-900 dark:text-[#F2F0EC]">
                        <Disc className="w-4 h-4 text-amber-600 dark:text-[#C89D5C] shrink-0" aria-hidden="true" />
                        <span>{exifData.lens}</span>
                      </div>
                    </div>

                    {/* Technical Exposure Metrics Grid */}
                    <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                      <div className="p-3 rounded-xl bg-neutral-100 dark:bg-[#18181F] border border-neutral-200 dark:border-white/10">
                        <span className="text-neutral-500 dark:text-neutral-400 block text-[10px] flex items-center gap-1">
                          <Layers className="w-3 h-3 text-amber-600 dark:text-[#C89D5C]" aria-hidden="true" /> FOCAL DISTANCE
                        </span>
                        <span className="text-neutral-900 dark:text-[#F2F0EC] font-bold mt-1 block">
                          {exifData.focalLength}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-neutral-100 dark:bg-[#18181F] border border-neutral-200 dark:border-white/10">
                        <span className="text-neutral-500 dark:text-neutral-400 block text-[10px] flex items-center gap-1">
                          <Aperture className="w-3 h-3 text-amber-600 dark:text-[#C89D5C]" aria-hidden="true" /> APERTURE
                        </span>
                        <span className="text-neutral-900 dark:text-[#F2F0EC] font-bold mt-1 block">
                          {exifData.aperture}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-neutral-100 dark:bg-[#18181F] border border-neutral-200 dark:border-white/10">
                        <span className="text-neutral-500 dark:text-neutral-400 block text-[10px] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-600 dark:text-[#C89D5C]" aria-hidden="true" /> SHUTTER SPEED
                        </span>
                        <span className="text-neutral-900 dark:text-[#F2F0EC] font-bold mt-1 block">
                          {exifData.shutterSpeed}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-neutral-100 dark:bg-[#18181F] border border-neutral-200 dark:border-white/10">
                        <span className="text-neutral-500 dark:text-neutral-400 block text-[10px] flex items-center gap-1">
                          <Sliders className="w-3 h-3 text-amber-600 dark:text-[#C89D5C]" aria-hidden="true" /> ISO
                        </span>
                        <span className="text-neutral-900 dark:text-[#F2F0EC] font-bold mt-1 block">
                          {exifData.iso}
                        </span>
                      </div>
                    </div>

                    {/* Additional Technical Attributes */}
                    <div className="p-3 rounded-xl bg-neutral-100 dark:bg-[#18181F] border border-neutral-200 dark:border-white/10 text-xs font-mono space-y-1.5 text-neutral-700 dark:text-neutral-300">
                      <div className="flex justify-between">
                        <span className="text-neutral-500 dark:text-neutral-400">EXPOSURE MODE:</span>
                        <span className="font-semibold">{exifData.exposureProgram}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500 dark:text-neutral-400">FLASH:</span>
                        <span className="font-semibold">{exifData.flash}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500 dark:text-neutral-400">DATE TAKEN:</span>
                        <span className="font-semibold">{activePhoto.dateTaken}</span>
                      </div>
                    </div>

                    {/* Tags */}
                    {activePhoto.tags.length > 0 && (
                      <div>
                        <span className="text-[10px] font-mono uppercase text-neutral-500 dark:text-neutral-400 block mb-2">
                          Tags &amp; Keywords
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {activePhoto.tags.map((tag, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-[#18181F] text-neutral-700 dark:text-neutral-300 text-xs border border-neutral-200 dark:border-white/10 font-mono"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="pt-6 border-t border-gray-200 dark:border-white/10">
                <a
                  href={activePhoto.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-neutral-900 dark:bg-[#C89D5C] hover:bg-neutral-800 dark:hover:bg-[#FFB35C] text-white dark:text-neutral-950 font-bold text-sm transition-colors shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <span>{openSourceLabel}</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
