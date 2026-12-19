import { useEffect, useRef } from "react";
import * as echarts from "echarts";

interface EChartBoxProps {
  option: echarts.EChartsCoreOption;
  height?: number;
  dark: boolean;
  className?: string;
}

export function EChartBox({ option, height = 240, dark, className = "" }: EChartBoxProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: "canvas" });
    instanceRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.dispose();
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart) return;
    const textColor = dark ? "#848d82" : "#565f55";
    const splitLineColor = dark ? "#242923" : "#dfe2db";
    const baseOption: echarts.EChartsCoreOption = {
      backgroundColor: "transparent",
      textStyle: { fontFamily: "Inter, system-ui, sans-serif", color: textColor },
      tooltip: {
        backgroundColor: dark ? "#101210" : "#ffffff",
        borderColor: dark ? "#394038" : "#c5cac0",
        textStyle: { color: dark ? "#f4f4f0" : "#0a0b0a", fontSize: 12 },
        ...(typeof option.tooltip === "object" ? option.tooltip : {}),
      },
      ...option,
      xAxis: Array.isArray(option.xAxis)
        ? option.xAxis
        : option.xAxis
          ? {
              axisLabel: { color: textColor, fontSize: 11 },
              axisLine: { lineStyle: { color: splitLineColor } },
              splitLine: { lineStyle: { color: splitLineColor } },
              ...(option.xAxis as Record<string, unknown>),
            }
          : undefined,
      yAxis: Array.isArray(option.yAxis)
        ? option.yAxis
        : option.yAxis
          ? {
              axisLabel: { color: textColor, fontSize: 11 },
              axisLine: { lineStyle: { color: splitLineColor } },
              splitLine: { lineStyle: { color: splitLineColor } },
              ...(option.yAxis as Record<string, unknown>),
            }
          : undefined,
    };
    chart.setOption(baseOption, { notMerge: true });
  }, [option, dark]);

  return <div ref={hostRef} style={{ height }} className={`w-full ${className}`} />;
}
