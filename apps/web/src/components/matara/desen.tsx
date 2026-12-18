import s from "./matara.module.css";

/** Bordo kartların arkasındaki ince çizgi deseni: mahzen kemerleri, kadeh ve üzüm. Yalnız süs. */
export function MahzenDesen({ className = "" }: { className?: string }) {
  return (
    <svg className={`${s.desen} ${className}`} viewBox="0 0 240 180" aria-hidden focusable="false" preserveAspectRatio="xMaxYMax meet">
      <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
        {/* mahzen kemerleri */}
        <path d="M-10 182V120a70 70 0 0 1 140 0v62" opacity=".55" />
        <path d="M8 182V122a52 52 0 0 1 104 0v60" opacity=".4" />
        <path d="M26 182V124a34 34 0 0 1 68 0v58" opacity=".3" />
        {/* kadeh */}
        <path d="M160 34h52c0 34-8 54-26 58-18-4-26-24-26-58Z" strokeWidth="1.4" />
        <path d="M163 54c8 3 17 3 23 0s15-3 23 0" opacity=".8" />
        <path d="M186 92v46M168 140c6-3 30-3 36 0" strokeWidth="1.4" />
        {/* üzüm salkımı */}
        <g opacity=".75">
          <path d="M136 22c4-6 10-8 16-6" />
          <circle cx="132" cy="30" r="5" />
          <circle cx="143" cy="31" r="5" />
          <circle cx="137.5" cy="40" r="5" />
          <circle cx="127" cy="40" r="5" />
          <circle cx="148" cy="41" r="5" />
          <circle cx="132" cy="49.5" r="5" />
          <circle cx="143" cy="50" r="5" />
          <circle cx="137.5" cy="59" r="5" />
        </g>
      </g>
    </svg>
  );
}
