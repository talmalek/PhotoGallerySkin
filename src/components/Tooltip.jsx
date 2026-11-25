import React from 'react';

export default function Tooltip({
  label,
  position = 'bottom',
  align = 'center',
  disabled = false,
  offsetClass = '',
  children
}) {
  const posClasses =
    position === 'top'
      ? 'bottom-full mb-2 translate-y-1 group-hover/tip:translate-y-0 group-has-[:focus-visible]/tip:translate-y-0'
      : position === 'right'
        ? 'left-full top-1/2 -translate-y-1/2 ml-2.5 -translate-x-1 group-hover/tip:translate-x-0 group-has-[:focus-visible]/tip:translate-x-0'
        : 'top-full mt-2 -translate-y-1 group-hover/tip:translate-y-0 group-has-[:focus-visible]/tip:translate-y-0';

  const alignClasses =
    position === 'right'
      ? ''
      : align === 'left'
        ? 'left-0'
        : align === 'right'
          ? 'right-0'
          : 'left-1/2 -translate-x-1/2';

  return (
    <span className="relative inline-flex group/tip">
      {children}
      {!disabled && label && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute ${posClasses} ${alignClasses} ${offsetClass} opacity-0 group-hover/tip:opacity-100 group-has-[:focus-visible]/tip:opacity-100 transition-[opacity,transform] duration-150 delay-150 bg-[#121212]/95 text-[#FAF9F6] dark:bg-[#1A1A22]/95 dark:text-[#F2F0EC] border border-white/10 dark:border-[#FF7A18]/35 shadow-xl rounded-lg px-2.5 py-1 text-[11px] font-mono whitespace-nowrap z-[70]`}
        >
          {label}
        </span>
      )}
    </span>
  );
}
