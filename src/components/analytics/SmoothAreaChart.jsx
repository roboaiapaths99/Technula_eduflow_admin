import React, { useEffect, useMemo, useState } from 'react';

function computeAdaptiveBounds(values) {
  if (!values.length) return { yMin: 0, yMax: 100, ticks: [100, 50, 0] };
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = rawMax - rawMin;

  let yMin;
  let yMax;
  if (span < 4) {
    const center = (rawMin + rawMax) / 2;
    yMin = Math.max(0, Math.floor((center - 10) / 5) * 5);
    yMax = Math.min(100, Math.ceil((center + 10) / 5) * 5);
  } else {
    const pad = Math.max(5, Math.round(span * 0.25));
    yMin = Math.max(0, Math.floor((rawMin - pad) / 5) * 5);
    yMax = Math.min(100, Math.ceil((rawMax + pad) / 5) * 5);
  }

  if (yMax - yMin < 15) {
    if (yMax <= 85) yMax = Math.min(100, yMin + 20);
    else yMin = Math.max(0, yMax - 20);
  }

  const mid = Math.round((yMin + yMax) / 2);
  return { yMin, yMax, ticks: [yMax, mid, yMin] };
}

/**
 * Fritsch-Carlson monotone cubic Bezier SVG path builder.
 * Prevents artificial peaks or overshoot beyond recorded values.
 */
function buildMonotonePath(coords) {
  const n = coords.length;
  if (n === 0) return '';
  if (n === 1) return `M ${coords[0].x},${coords[0].y}`;
  if (n === 2) {
    const p0 = coords[0];
    const p1 = coords[1];
    const dx = (p1.x - p0.x) * 0.45;
    return `M ${p0.x},${p0.y} C ${p0.x + dx},${p0.y} ${p1.x - dx},${p1.y} ${p1.x},${p1.y}`;
  }

  const dxs = [];
  const ms = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = coords[i + 1].x - coords[i].x || 1;
    const dy = coords[i + 1].y - coords[i].y;
    dxs.push(dx);
    ms.push(dy / dx);
  }

  const tangents = [ms[0]];
  for (let i = 0; i < dxs.length - 1; i++) {
    if (ms[i] * ms[i + 1] <= 0) {
      tangents.push(0);
    } else {
      const common = dxs[i] + dxs[i + 1];
      tangents.push((3 * common) / ((common + dxs[i + 1]) / ms[i] + (common + dxs[i]) / ms[i + 1]));
    }
  }
  tangents.push(ms[ms.length - 1]);

  for (let i = 0; i < ms.length; i++) {
    if (ms[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / ms[i];
      const b = tangents[i + 1] / ms[i];
      const s = a * a + b * b;
      if (s > 9) {
        const tau = 3 / Math.sqrt(s);
        tangents[i] = tau * a * ms[i];
        tangents[i + 1] = tau * b * ms[i];
      }
    }
  }

  let d = `M ${coords[0].x.toFixed(2)},${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const h = (p1.x - p0.x) / 3;
    const cp1x = p0.x + h;
    const cp1y = p0.y + tangents[i] * h;
    const cp2x = p1.x - h;
    const cp2y = p1.y - tangents[i + 1] * h;
    d += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}`;
  }
  return d;
}

export default function SmoothAreaChart({
  data = [],
  color = '#6550D9',
  height = 175,
  unitSuffix = '%',
  emptyText = 'No trend data available yet',
  detailFormatter,
}) {
  const [selectedIdx, setSelectedIdx] = useState(data.length ? data.length - 1 : null);

  useEffect(() => {
    setSelectedIdx(data.length ? data.length - 1 : null);
  }, [data.length]);

  const width = 460;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const baselineY = padTop + innerH;

  const values = useMemo(() => data.map((d) => Number(d?.value || 0)), [data]);
  const { yMin, yMax, ticks } = useMemo(() => computeAdaptiveBounds(values), [values]);

  const coords = useMemo(() => {
    if (!data.length) return [];
    const range = yMax - yMin || 1;
    return data.map((d, idx) => {
      const x = data.length === 1 ? padLeft + innerW / 2 : padLeft + (idx / (data.length - 1)) * innerW;
      const clamped = Math.max(yMin, Math.min(yMax, Number(d.value || 0)));
      const y = padTop + innerH * (1 - (clamped - yMin) / range);
      return { x, y, item: d, idx };
    });
  }, [data, yMin, yMax, innerW, innerH]);

  if (!data || data.length === 0) {
    return (
      <div style={{
        height: 120,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f8fafc',
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        fontSize: 12.5,
        color: '#64748b',
        fontWeight: 600,
      }}>
        {emptyText}
      </div>
    );
  }

  const gradId = `area-grad-${color.replace('#', '')}-${data.length}`;
  const pathD = buildMonotonePath(coords);
  const areaD = coords.length >= 2
    ? `${pathD} L ${coords[coords.length - 1].x.toFixed(2)},${baselineY} L ${coords[0].x.toFixed(2)},${baselineY} Z`
    : '';
  const activeItem = selectedIdx !== null && data[selectedIdx] ? data[selectedIdx] : null;

  return (
    <div style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.24" />
            <stop offset="70%" stopColor={color} stopOpacity="0.08" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const norm = (tick - yMin) / (yMax - yMin || 1);
          const y = padTop + innerH * (1 - norm);
          return (
            <g key={tick}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e8ecf4" strokeWidth="1" strokeDasharray="3 3" />
              <text x={padLeft - 8} y={y + 3.5} textAnchor="end" fontSize="10" fontWeight="600" fill="#64748b">
                {tick}{unitSuffix}
              </text>
            </g>
          );
        })}

        {coords.length === 1 && (
          <rect
            x={coords[0].x - 16}
            y={coords[0].y}
            width={32}
            height={Math.max(4, baselineY - coords[0].y)}
            rx={6}
            fill={color}
            fillOpacity="0.16"
          />
        )}

        {areaD && <path d={areaD} fill={`url(#${gradId})`} />}
        {coords.length >= 2 && (
          <path d={pathD} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        )}

        {coords.map(({ x, y, item, idx }) => {
          const isSel = selectedIdx === idx;
          const shortLbl = String(item.label || '').length > 12
            ? `${String(item.label).slice(0, 11)}…`
            : String(item.label || '');
          return (
            <g key={idx} style={{ cursor: 'pointer' }} onClick={() => setSelectedIdx(idx)}>
              <text
                x={x}
                y={Math.max(12, y - 10)}
                textAnchor="middle"
                fontSize={isSel ? '11' : '10'}
                fontWeight={isSel ? '800' : '700'}
                fill={isSel ? color : '#14243D'}
              >
                {Math.round(Number(item.value || 0))}{unitSuffix}
              </text>
              <circle
                cx={x}
                cy={y}
                r={isSel ? 5.5 : 4}
                fill="#FFFFFF"
                stroke={color}
                strokeWidth="2.5"
              />
              <text
                x={x}
                y={height - 6}
                textAnchor="middle"
                fontSize="10"
                fontWeight={isSel ? '700' : '600'}
                fill={isSel ? color : '#64748B'}
              >
                {shortLbl}
              </text>
            </g>
          );
        })}
      </svg>

      {activeItem && (
        <div style={{
          marginTop: 6,
          padding: '6px 10px',
          borderRadius: 8,
          background: `${color}10`,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
          fontWeight: 600,
          color: '#14243D',
        }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, flexShrink: 0 }} />
          <span>
            {detailFormatter
              ? detailFormatter(activeItem)
              : `${activeItem.label}: ${activeItem.value}${unitSuffix}${activeItem.student_count ? ` (${activeItem.student_count} students)` : ''}${activeItem.date ? ` • ${activeItem.date}` : ''}`}
          </span>
        </div>
      )}
    </div>
  );
}
