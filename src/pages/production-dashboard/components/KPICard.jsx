import React from "react";
import Icon from "components/AppIcon";

export default function KPICard({ title, value, subtitle, icon, color, trend, trendLabel, onClick }) {
  const colorMap = {
    blue: { bg: "bg-blue-50", icon: "text-blue-600", border: "border-blue-200", badge: "bg-blue-100 text-blue-700" },
    red: { bg: "bg-red-50", icon: "text-red-600", border: "border-red-200", badge: "bg-red-100 text-red-700" },
    green: { bg: "bg-green-50", icon: "text-green-600", border: "border-green-200", badge: "bg-green-100 text-green-700" },
    amber: { bg: "bg-amber-50", icon: "text-amber-600", border: "border-amber-200", badge: "bg-amber-100 text-amber-700" },
    purple: { bg: "bg-purple-50", icon: "text-purple-600", border: "border-purple-200", badge: "bg-purple-100 text-purple-700" },
  };
  const c = colorMap?.[color] || colorMap?.blue;

  return (
    <div
      className={`bg-[var(--color-card)] border ${c?.border} rounded-xl p-4 md:p-5 shadow-sm cursor-pointer hover:shadow-md transition-all duration-200 group`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e?.key === "Enter" && onClick && onClick()}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-caption text-xs text-[var(--color-text-secondary)] uppercase tracking-wider mb-1 truncate">{title}</p>
          <p className="font-heading text-2xl md:text-3xl font-bold text-[var(--color-text-primary)] leading-none">{value}</p>
          {subtitle && <p className="font-caption text-xs text-[var(--color-text-secondary)] mt-1 truncate">{subtitle}</p>}
        </div>
        <div className={`${c?.bg} p-2.5 rounded-lg flex-shrink-0`}>
          <Icon name={icon} size={22} className={c?.icon} strokeWidth={2} />
        </div>
      </div>
      {trend !== undefined && (
        <div className="mt-3 flex items-center gap-1.5">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${c?.badge}`}>
            <Icon name={trend >= 0 ? "TrendingUp" : "TrendingDown"} size={11} strokeWidth={2.5} />
            {Math.abs(trend)}%
          </span>
          {trendLabel && <span className="font-caption text-xs text-[var(--color-text-secondary)]">{trendLabel}</span>}
        </div>
      )}
    </div>
  );
}