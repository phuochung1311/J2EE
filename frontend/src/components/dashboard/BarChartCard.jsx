import { useState } from 'react'
import { Card, Empty, Segmented, Table } from 'antd'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'

// Một chuỗi dữ liệu -> một màu (slot 1 của bảng màu), không cần chú thích; tiêu đề thẻ gọi tên chuỗi.
const SERIES = '#2a78d6'
const INK_2 = '#52514e'
const GRID = '#e8e9ee'

function ChartTooltip({ active, payload, label, valueLabel, format }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid #e1e4ec', borderRadius: 8, padding: '8px 12px', boxShadow: '0 4px 14px rgba(20,33,61,.08)', fontSize: 13 }}>
      <div style={{ fontWeight: 600, marginBottom: 2 }}>{label}</div>
      <div style={{ color: INK_2 }}>
        <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: SERIES, marginRight: 6 }} />
        {valueLabel}: <b style={{ color: '#0b0b0b' }}>{format(payload[0].value)}</b>
      </div>
    </div>
  )
}

/**
 * Biểu đồ cột 1 chuỗi kèm chế độ xem bảng (truy cập được khi không xem được màu/biểu đồ).
 * layout="vertical" để vẽ thanh ngang (nhiều nhãn dài như tên môn).
 */
export default function BarChartCard({
  title, extra, data, categoryKey, valueKey, valueLabel, format = (v) => v, layout = 'horizontal',
  height = 280, showLabels = false, domain, emptyText,
}) {
  const { t } = useTranslation()
  const [view, setView] = useState('chart')
  const horizontalBars = layout === 'vertical'
  const hasData = data?.some((d) => d[valueKey] != null)
  // Thang điểm 0-10: vạch chia đều 0, 2, 4, 6, 8, 10
  const ticks = domain && domain[0] === 0 && domain[1] === 10 ? [0, 2, 4, 6, 8, 10] : undefined

  return (
    <Card title={title} extra={<div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      {extra}
      <Segmented size="small" value={view} onChange={setView} options={[{ value: 'chart', label: t('chart.chart') }, { value: 'table', label: t('chart.table') }]} />
    </div>}>
      {!hasData ? <Empty description={emptyText || t('chart.noData')} /> : view === 'table' ? (
        <Table size="small" rowKey={categoryKey} pagination={false} dataSource={data} scroll={{ y: height }}
          columns={[
            { title: horizontalBars ? t('chart.item') : t('chart.group'), dataIndex: categoryKey },
            { title: valueLabel, dataIndex: valueKey, align: 'right', render: (v) => (v == null ? '—' : format(v)) },
          ]} />
      ) : (
        <div role="img" aria-label={`${title}: ${data.map((d) => `${d[categoryKey]} ${d[valueKey] == null ? t('chart.none') : format(d[valueKey])}`).join(', ')}`}>
          <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} layout={layout} margin={{ top: 16, right: horizontalBars ? 40 : 8, bottom: 0, left: horizontalBars ? 8 : -16 }} barCategoryGap="25%">
              <CartesianGrid stroke={GRID} vertical={horizontalBars} horizontal={!horizontalBars} />
              {horizontalBars ? (
                <>
                  <XAxis type="number" domain={domain || [0, 'auto']} ticks={ticks} tick={{ fill: INK_2, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey={categoryKey} width={120} tick={{ fill: INK_2, fontSize: 12 }} axisLine={false} tickLine={false} />
                </>
              ) : (
                <>
                  <XAxis dataKey={categoryKey} tick={{ fill: INK_2, fontSize: 12 }} axisLine={{ stroke: '#c9ccd4' }} tickLine={false} interval={0} />
                  <YAxis domain={domain || [0, 'auto']} ticks={ticks} tick={{ fill: INK_2, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                </>
              )}
              <Tooltip cursor={{ fill: 'rgba(42,120,214,.08)' }} content={<ChartTooltip valueLabel={valueLabel} format={format} />} />
              <Bar dataKey={valueKey} fill={SERIES} maxBarSize={24} radius={horizontalBars ? [0, 4, 4, 0] : [4, 4, 0, 0]} isAnimationActive={false}>
                {showLabels && <LabelList dataKey={valueKey} position={horizontalBars ? 'right' : 'top'} formatter={format} style={{ fill: '#0b0b0b', fontSize: 12 }} />}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  )
}
