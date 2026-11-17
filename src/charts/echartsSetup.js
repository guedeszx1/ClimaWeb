import * as echarts from 'echarts/core'
import {
  BarChart,
  LineChart,
  BoxplotChart,
  HeatmapChart,
  CustomChart
} from 'echarts/charts'
import {
  GridComponent,
  PolarComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  MarkAreaComponent,
  MarkLineComponent,
  VisualMapComponent,
  TitleComponent
} from 'echarts/components'
import { SVGRenderer, CanvasRenderer } from 'echarts/renderers'

echarts.use([
  BarChart,
  LineChart,
  BoxplotChart,
  HeatmapChart,
  CustomChart,
  GridComponent,
  PolarComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  MarkAreaComponent,
  MarkLineComponent,
  VisualMapComponent,
  TitleComponent,
  SVGRenderer,
  CanvasRenderer
])

export default echarts
