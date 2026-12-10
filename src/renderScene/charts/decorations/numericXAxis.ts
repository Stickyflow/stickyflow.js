import type { Chart } from '../../../model/chart';
import type { RenderNode } from '../../scene';
import { chartText, chartTicks, mapChartValue } from '../primitives';
import { type ChartLayout, xLabelOffset } from './layout';

// A line chart puts its values one step apart from the start of the axis, so a tick there names the category of its value.
function tickText(chart: Chart, tick: number): string {
  const categories =
    chart.chartType === 'line' ? (chart.config as { categories?: string[] } | undefined)?.categories : undefined;
  const at = (tick - chart.axisX.min) / chart.axisX.step;
  return (categories && Number.isInteger(at) && categories[at]) || String(tick);
}

export function buildNumericXAxisTicks(chart: Chart, layout: ChartLayout, order: number): RenderNode[] {
  return chartTicks(chart.axisX).map((tick, index) => {
    const x = layout.plot.x + mapChartValue(tick, chart.axisX, layout.plot.width);
    return chartText({
      role: 'axis',
      id: `chart-x-tick-${chart.id}-${tick}`,
      order: order + index,
      bounds: layout.bounds,
      frame: { x: x - 20, y: layout.plot.y + layout.plot.height + 10 + xLabelOffset(chart), width: 40, height: 18 },
      text: tickText(chart, tick),
      chart,
      align: 'center',
    });
  });
}
