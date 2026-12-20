"use client";

import { ExamResult } from "@/lib/types";

const W = 640;
const H = 210;
const PAD = 42;

export default function TrendChart({ results }: { results: ExamResult[] }) {
  if (results.length < 2) return null;

  const data = [...results].reverse().slice(-20);
  const n = data.length;
  const xStep = (W - PAD * 2) / Math.max(n - 1, 1);

  const points = data.map((r, i) => ({
    x: PAD + i * xStep,
    y: PAD + (1 - r.percentage / 100) * (H - PAD * 2),
    pct: r.percentage,
    label: r.examTitle.replace("Practice Exam ", "#").replace(/Topic \d+:\s*/, "T"),
  }));

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const passY = PAD + (1 - 70 / 100) * (H - PAD * 2);

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-6 overflow-x-auto">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-bold">Score Trend</h3>
        <span className="text-xs text-[color:var(--muted)]">Last {data.length} attempts · 70% pass line</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ minWidth: 420 }}>
        {[0, 25, 50, 75, 100].map((v) => {
          const y = PAD + (1 - v / 100) * (H - PAD * 2);
          return (
            <g key={v}>
              <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="currentColor" strokeOpacity={0.1} />
              <text
                x={PAD - 8}
                y={y + 4}
                textAnchor="end"
                fontSize={10}
                fill="currentColor"
                fillOpacity={0.45}
              >
                {v}%
              </text>
            </g>
          );
        })}

        <line
          x1={PAD}
          y1={passY}
          x2={W - PAD}
          y2={passY}
          stroke="#10b981"
          strokeDasharray="6 4"
          strokeOpacity={0.55}
        />
        <text x={W - PAD + 5} y={passY + 4} fontSize={9} fill="#10b981" fillOpacity={0.85}>
          70%
        </text>

        <polygon
          points={`${points[0].x},${H - PAD} ${polyline} ${points[n - 1].x},${H - PAD}`}
          fill="#ff9900"
          fillOpacity={0.1}
        />

        <polyline
          points={polyline}
          fill="none"
          stroke="#ff9900"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={4} fill="#ff9900" />
            <circle cx={p.x} cy={p.y} r={7} fill="#ff9900" fillOpacity={0.2} />
            <text
              x={p.x}
              y={p.y - 11}
              textAnchor="middle"
              fontSize={10}
              fontWeight="bold"
              fill="currentColor"
              fillOpacity={0.8}
            >
              {Math.round(p.pct)}%
            </text>
            {n <= 15 && (
              <text
                x={p.x}
                y={H - PAD + 16}
                textAnchor="middle"
                fontSize={9}
                fill="currentColor"
                fillOpacity={0.45}
              >
                {p.label.slice(0, 6)}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
