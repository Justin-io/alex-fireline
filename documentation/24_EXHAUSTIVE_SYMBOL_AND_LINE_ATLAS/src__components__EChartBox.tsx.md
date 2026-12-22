# Line-by-Line Atlas: `src/components/EChartBox.tsx`

- **File**: [`src/components/EChartBox.tsx`](../../src/components/EChartBox.tsx)
- **Total Lines**: `74`
- **Imports**: `2` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import { useEffect, useRef } from "react";`
- `L2–L2`: `import * as echarts from "echarts";`

## Types, Interfaces & Enums
### interface `EChartBoxProps` (`L4–L9`)
- **Body (4 lines)**: `option: echarts.EChartsCoreOption;`, `height?: number;`, `dark: boolean;`, `className?: string;`

## Function, Class & Component Breakdown
### export function `EChartBox` (`L11–L11`, 1 lines)
```ts
export function EChartBox({ option, height = 240, dark, className = "" }: EChartBoxProps)
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import { useEffect, useRef } from "react";
   2 | import * as echarts from "echarts";
   3 | 
   4 | interface EChartBoxProps {
   5 |   option: echarts.EChartsCoreOption;
   6 |   height?: number;
   7 |   dark: boolean;
   8 |   className?: string;
   9 | }
  10 | 
  11 | export function EChartBox({ option, height = 240, dark, className = "" }: EChartBoxProps) {
  12 |   const hostRef = useRef<HTMLDivElement>(null);
  13 |   const instanceRef = useRef<echarts.ECharts | null>(null);
  14 | 
  15 |   useEffect(() => {
  16 |     const el = hostRef.current;
  17 |     if (!el) return;
  18 |     const chart = echarts.init(el, undefined, { renderer: "canvas" });
  19 |     instanceRef.current = chart;
  20 | 
  21 |     const ro = new ResizeObserver(() => {
  22 |       chart.resize();
  23 |     });
  24 |     ro.observe(el);
  25 | 
  26 |     return () => {
  27 |       ro.disconnect();
  28 |       chart.dispose();
  29 |       instanceRef.current = null;
  30 |     };
  31 |   }, []);
  32 | 
  33 |   useEffect(() => {
  34 |     const chart = instanceRef.current;
  35 |     if (!chart) return;
  36 |     const textColor = dark ? "#848d82" : "#565f55";
  37 |     const splitLineColor = dark ? "#242923" : "#dfe2db";
  38 |     const baseOption: echarts.EChartsCoreOption = {
  39 |       backgroundColor: "transparent",
  40 |       textStyle: { fontFamily: "Inter, system-ui, sans-serif", color: textColor },
  41 |       tooltip: {
  42 |         backgroundColor: dark ? "#101210" : "#ffffff",
  43 |         borderColor: dark ? "#394038" : "#c5cac0",
  44 |         textStyle: { color: dark ? "#f4f4f0" : "#0a0b0a", fontSize: 12 },
  45 |         ...(typeof option.tooltip === "object" ? option.tooltip : {}),
  46 |       },
  47 |       ...option,
  48 |       xAxis: Array.isArray(option.xAxis)
  49 |         ? option.xAxis
  50 |         : option.xAxis
  51 |           ? {
  52 |               axisLabel: { color: textColor, fontSize: 11 },
  53 |               axisLine: { lineStyle: { color: splitLineColor } },
  54 |               splitLine: { lineStyle: { color: splitLineColor } },
  55 |               ...(option.xAxis as Record<string, unknown>),
  56 |             }
  57 |           : undefined,
  58 |       yAxis: Array.isArray(option.yAxis)
  59 |         ? option.yAxis
  60 |         : option.yAxis
  61 |           ? {
  62 |               axisLabel: { color: textColor, fontSize: 11 },
  63 |               axisLine: { lineStyle: { color: splitLineColor } },
  64 |               splitLine: { lineStyle: { color: splitLineColor } },
  65 |               ...(option.yAxis as Record<string, unknown>),
  66 |             }
  67 |           : undefined,
  68 |     };
  69 |     chart.setOption(baseOption, { notMerge: true });
  70 |   }, [option, dark]);
  71 | 
  72 |   return <div ref={hostRef} style={{ height }} className={`w-full ${className}`} />;
  73 | }
  74 | 
```
