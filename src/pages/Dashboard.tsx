import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import dayjs, { Dayjs } from 'dayjs'
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Dropdown,
  Empty,
  Input,
  Progress,
  Row,
  Segmented,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tabs,
  Tag,
  Tooltip as AntTooltip,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { MenuProps } from 'antd'
import {
  ClearOutlined,
  DollarOutlined,
  DownloadOutlined,
  EyeOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  FundOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  WalletOutlined
} from '@ant-design/icons'
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip
} from 'chart.js'
import type { ChartData, ChartOptions } from 'chart.js'
import { Chart, Doughnut } from 'react-chartjs-2'
import { useCotizaDashboard, useDownloadPDF } from '../api/cotiza'
import type {
  DashboardCategoryFlow,
  DashboardFilters,
  DashboardQuotationRow,
  DashboardStatusBucket,
  DashboardTopCustomer,
  DashboardTopProduct
} from '../types'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  LineElement,
  LineController,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const { RangePicker } = DatePicker
const { Text } = Typography

const STATUS_TAG_COLOR: Record<DashboardStatusBucket['status'], string> = {
  open: 'blue',
  close: 'cyan',
  done: 'green',
  cancelled: 'red'
}

const STATUS_CHART_COLOR: Record<DashboardStatusBucket['status'], string> = {
  open: '#2563eb',
  close: '#0891b2',
  done: '#16a34a',
  cancelled: '#dc2626'
}

const PAYMENT_TAG_COLOR: Record<DashboardQuotationRow['paymentStatus'], string> = {
  paid: 'green',
  partial: 'orange',
  unpaid: 'default'
}

const formatMoney = (value: number, symbol: string): string => {
  const formatted = Number(value || 0).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return `${symbol} ${formatted}`
}

const formatMonthLabel = (monthKey: string, lang: string): string => {
  const [year, month] = monthKey.split('-').map(Number)
  if (!year || !month) return monthKey
  const date = new Date(year, month - 1, 1)
  return date.toLocaleDateString(lang.startsWith('en') ? 'en-US' : 'es-VE', {
    month: 'short',
    year: '2-digit'
  })
}

const escapeCsv = (value: string | number): string => {
  const str = String(value ?? '')
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

type DatePreset = '30d' | 'quarter' | 'year' | 'all' | 'custom'

const Dashboard: React.FC = () => {
  const { t, i18n } = useTranslation()

  const [preset, setPreset] = useState<DatePreset>('all')
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [customerFilter, setCustomerFilter] = useState<string>('all')
  const [chartMode, setChartMode] = useState<'amounts' | 'volume'>('amounts')
  const [detailSearch, setDetailSearch] = useState<string>('')
  const [paymentFilter, setPaymentFilter] = useState<string>('all')
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const filters: DashboardFilters = useMemo(
    () => ({
      startDate: dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD') : undefined,
      endDate: dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD') : undefined,
      status: statusFilter,
      customer: customerFilter
    }),
    [dateRange, statusFilter, customerFilter]
  )

  const { data, isLoading, isFetching, error, refetch } = useCotizaDashboard(filters)
  const downloadMutation = useDownloadPDF()

  const currency = '$'

  const applyPreset = (nextPreset: DatePreset) => {
    setPreset(nextPreset)
    const today = dayjs()
    if (nextPreset === '30d') {
      setDateRange([today.subtract(30, 'day'), today])
    } else if (nextPreset === 'quarter') {
      setDateRange([today.subtract(3, 'month'), today])
    } else if (nextPreset === 'year') {
      setDateRange([today.startOf('year'), today])
    } else if (nextPreset === 'all') {
      setDateRange(null)
    }
  }

  const handleClearFilters = () => {
    setPreset('all')
    setDateRange(null)
    setStatusFilter('all')
    setCustomerFilter('all')
    setDetailSearch('')
    setPaymentFilter('all')
  }

  const handleDownloadPDF = (id: string, number: number, type: string) => {
    setDownloadingId(id)
    downloadMutation.mutate(
      { id, number: String(number), type },
      {
        onSettled: () => setDownloadingId(null)
      }
    )
  }

  const filteredQuotations = useMemo(() => {
    if (!data?.quotations) return []
    const query = detailSearch.trim().toLowerCase()
    return data.quotations.filter((row) => {
      if (paymentFilter !== 'all' && row.paymentStatus !== paymentFilter) {
        return false
      }
      if (!query) return true
      const customerFull = row.customer
        ? `${row.customer.name} ${row.customer.lastname} ${row.customer.title} ${row.customer.rif}`.toLowerCase()
        : ''
      return (
        row.title.toLowerCase().includes(query) ||
        String(row.number).includes(query) ||
        String(row.sequence).includes(query) ||
        customerFull.includes(query)
      )
    })
  }, [data?.quotations, detailSearch, paymentFilter])

  const handleExportCsv = () => {
    if (!filteredQuotations.length) return
    const headers = [
      t('dashboard.tables.number'),
      t('dashboard.tables.titleColumn'),
      t('dashboard.tables.customer'),
      'RIF',
      t('dashboard.tables.date'),
      t('dashboard.tables.status'),
      t('dashboard.tables.subtotal'),
      t('dashboard.tables.discount'),
      t('dashboard.tables.iva'),
      t('dashboard.tables.total'),
      t('dashboard.tables.collected'),
      t('dashboard.tables.pending'),
      t('dashboard.tables.payment'),
      t('dashboard.tables.rate')
    ]
    const rows = filteredQuotations.map((q) => [
      q.number || q.sequence,
      q.title,
      q.customer ? `${q.customer.name} ${q.customer.lastname}`.trim() : '',
      q.customer?.rif || '',
      q.date,
      t(`dashboard.status.${q.status}`),
      q.subtotal.toFixed(2),
      q.discountAmount.toFixed(2),
      q.totalIva.toFixed(2),
      q.grandTotal.toFixed(2),
      q.collected.toFixed(2),
      q.pendingBalance.toFixed(2),
      t(`dashboard.paymentStatus.${q.paymentStatus}`),
      q.rate.toFixed(2)
    ])
    const csvContent = [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) => r.map(escapeCsv).join(','))
    ].join('\n')
    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `dashboard_cotizaciones_${dayjs().format('YYYY-MM-DD')}.csv`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  }

  // Monthly chart data
  const monthlyChartData: ChartData<'bar' | 'line', number[], string> = useMemo(() => {
    const points = data?.monthlyTrend || []
    const labels = points.map((p) => formatMonthLabel(p.month, i18n.language))

    if (chartMode === 'amounts') {
      return {
        labels,
        datasets: [
          {
            type: 'bar' as const,
            label: t('dashboard.charts.quotedSeries'),
            data: points.map((p) => p.total),
            backgroundColor: 'rgba(37, 99, 235, 0.75)',
            borderColor: '#2563eb',
            borderWidth: 1,
            borderRadius: 4
          },
          {
            type: 'bar' as const,
            label: t('dashboard.charts.incomeSeries'),
            data: points.map((p) => p.income),
            backgroundColor: 'rgba(22, 163, 74, 0.75)',
            borderColor: '#16a34a',
            borderWidth: 1,
            borderRadius: 4
          },
          {
            type: 'bar' as const,
            label: t('dashboard.charts.expenseSeries'),
            data: points.map((p) => p.expense),
            backgroundColor: 'rgba(220, 38, 38, 0.7)',
            borderColor: '#dc2626',
            borderWidth: 1,
            borderRadius: 4
          },
          {
            type: 'line' as const,
            label: t('dashboard.charts.ivaSeries'),
            data: points.map((p) => p.totalIva),
            borderColor: '#d97706',
            backgroundColor: 'rgba(217, 119, 6, 0.15)',
            tension: 0.3,
            pointRadius: 3,
            fill: false
          }
        ]
      }
    }

    return {
      labels,
      datasets: [
        {
          type: 'bar' as const,
          label: t('dashboard.charts.quotationsSeries'),
          data: points.map((p) => p.count),
          backgroundColor: 'rgba(79, 70, 229, 0.75)',
          borderColor: '#4f46e5',
          borderWidth: 1,
          borderRadius: 4,
          yAxisID: 'y'
        },
        {
          type: 'bar' as const,
          label: t('dashboard.charts.invoicedSeries'),
          data: points.map((p) => p.invoicedCount),
          backgroundColor: 'rgba(13, 148, 136, 0.75)',
          borderColor: '#0d9488',
          borderWidth: 1,
          borderRadius: 4,
          yAxisID: 'y'
        },
        {
          type: 'line' as const,
          label: t('dashboard.charts.avgRateSeries'),
          data: points.map((p) => p.avgRate),
          borderColor: '#ea580c',
          backgroundColor: 'rgba(234, 88, 12, 0.15)',
          tension: 0.3,
          pointRadius: 3,
          yAxisID: 'y1'
        }
      ]
    }
  }, [data?.monthlyTrend, chartMode, i18n.language, t])

  const monthlyChartOptions: ChartOptions<'bar' | 'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          position: 'bottom'
        }
      },
      scales:
        chartMode === 'amounts'
          ? {
              y: {
                beginAtZero: true
              }
            }
          : {
              y: {
                beginAtZero: true,
                position: 'left',
                ticks: { precision: 0 }
              },
              y1: {
                beginAtZero: true,
                position: 'right',
                grid: { drawOnChartArea: false }
              }
            }
    }),
    [chartMode]
  )

  const statusDoughnutData: ChartData<'doughnut', number[], string> = useMemo(() => {
    const buckets = (data?.byStatus || []).filter((b) => b.count > 0)
    return {
      labels: buckets.map((b) => t(`dashboard.status.${b.status}`)),
      datasets: [
        {
          data: buckets.map((b) => b.count),
          backgroundColor: buckets.map((b) => STATUS_CHART_COLOR[b.status]),
          borderWidth: 2,
          borderColor: '#ffffff'
        }
      ]
    }
  }, [data?.byStatus, t])

  const statusColumns: ColumnsType<DashboardStatusBucket> = [
    {
      title: t('dashboard.tables.status'),
      dataIndex: 'status',
      key: 'status',
      render: (status: DashboardStatusBucket['status']) => (
        <Tag color={STATUS_TAG_COLOR[status]}>{t(`dashboard.status.${status}`)}</Tag>
      )
    },
    {
      title: t('dashboard.tables.count'),
      dataIndex: 'count',
      key: 'count',
      align: 'right'
    },
    {
      title: t('dashboard.tables.share'),
      dataIndex: 'percentage',
      key: 'percentage',
      align: 'right',
      render: (v: number) => `${v}%`
    },
    {
      title: t('dashboard.tables.total'),
      dataIndex: 'total',
      key: 'total',
      align: 'right',
      render: (v: number) => <span className="font-medium">{formatMoney(v, currency)}</span>
    }
  ]

  const customerColumns: ColumnsType<DashboardTopCustomer> = [
    {
      title: t('dashboard.tables.customer'),
      key: 'customer',
      render: (_, record) => (
        <div>
          <Link to={`/client/${record._id}`} className="font-medium hover:underline">
            {`${record.name} ${record.lastname}`.trim() || record.title}
          </Link>
          {record.rif && (
            <div className="text-xs text-gray-500">
              {record.title ? `${record.title} · ` : ''}
              {record.rif}
            </div>
          )}
        </div>
      )
    },
    {
      title: t('dashboard.tables.docs'),
      dataIndex: 'count',
      key: 'count',
      align: 'center',
      width: 65
    },
    {
      title: t('dashboard.tables.total'),
      dataIndex: 'total',
      key: 'total',
      align: 'right',
      render: (v: number) => <span className="font-semibold">{formatMoney(v, currency)}</span>
    },
    {
      title: t('dashboard.tables.collected'),
      dataIndex: 'collected',
      key: 'collected',
      align: 'right',
      render: (v: number) => <span className="text-green-600">{formatMoney(v, currency)}</span>
    },
    {
      title: t('dashboard.tables.pending'),
      dataIndex: 'pending',
      key: 'pending',
      align: 'right',
      render: (v: number) => (
        <span className={v > 0 ? 'text-amber-600 font-medium' : 'text-gray-400'}>
          {formatMoney(v, currency)}
        </span>
      )
    },
    {
      title: t('dashboard.tables.progress'),
      key: 'progress',
      width: 110,
      render: (_, record) => {
        const pct =
          record.total > 0 ? Math.min(100, Math.round((record.collected / record.total) * 100)) : 0
        return <Progress percent={pct} size="small" />
      }
    }
  ]

  const productColumns: ColumnsType<DashboardTopProduct> = [
    {
      title: t('dashboard.tables.product'),
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record) => (
        <Space size={6}>
          <span className="font-medium">{name}</span>
          {record.withIva && <Tag color="blue">{t('ProductList.ivaYes')}</Tag>}
        </Space>
      )
    },
    {
      title: t('dashboard.tables.units'),
      dataIndex: 'quantitySold',
      key: 'quantitySold',
      align: 'right'
    },
    {
      title: t('dashboard.tables.appearances'),
      dataIndex: 'occurrences',
      key: 'occurrences',
      align: 'right'
    },
    {
      title: t('dashboard.tables.avgPrice'),
      dataIndex: 'avgPrice',
      key: 'avgPrice',
      align: 'right',
      render: (v: number) => formatMoney(v, currency)
    },
    {
      title: t('dashboard.tables.revenue'),
      dataIndex: 'revenue',
      key: 'revenue',
      align: 'right',
      render: (v: number) => <span className="font-semibold">{formatMoney(v, currency)}</span>
    }
  ]

  const categoryFlowColumns: ColumnsType<DashboardCategoryFlow> = [
    {
      title: t('dashboard.tables.category'),
      dataIndex: 'category',
      key: 'category',
      render: (name: string) => <span className="font-medium">{name}</span>
    },
    {
      title: t('dashboard.tables.type'),
      dataIndex: 'type',
      key: 'type',
      render: (type: DashboardCategoryFlow['type']) => (
        <Tag color={type === 'income' ? 'green' : 'red'}>
          {type === 'income' ? t('dashboard.tables.income') : t('dashboard.tables.expense')}
        </Tag>
      )
    },
    {
      title: t('dashboard.tables.records'),
      dataIndex: 'count',
      key: 'count',
      align: 'right'
    },
    {
      title: t('dashboard.tables.amount'),
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      render: (v: number, record) => (
        <span className={record.type === 'income' ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
          {formatMoney(v, currency)}
        </span>
      )
    }
  ]

  const detailColumns: ColumnsType<DashboardQuotationRow> = [
    {
      title: t('dashboard.tables.number'),
      key: 'number',
      width: 100,
      sorter: (a, b) => (a.number || a.sequence) - (b.number || b.sequence),
      render: (_, record) => (
        <div>
          <div className="font-semibold">#{record.number || record.sequence}</div>
          {record.number > 0 && record.sequence > 0 && record.number !== record.sequence && (
            <div className="text-xs text-gray-400">Seq {record.sequence}</div>
          )}
        </div>
      )
    },
    {
      title: t('dashboard.tables.titleColumn'),
      dataIndex: 'title',
      key: 'title',
      width: 220,
      render: (title: string, record) => (
        <div>
          <Link to={`/quotation/${record._id}`} className="font-medium hover:underline">
            {title}
          </Link>
          <div className="text-xs text-gray-500">
            {record.productsCount} {t('dashboard.tables.items')} ({record.itemsQuantity})
          </div>
        </div>
      )
    },
    {
      title: t('dashboard.tables.customer'),
      key: 'customer',
      width: 190,
      render: (_, record) =>
        record.customer ? (
          <div>
            <Link to={`/client/${record.customer._id}`} className="hover:underline">
              {`${record.customer.name} ${record.customer.lastname}`.trim()}
            </Link>
            {record.customer.rif && (
              <div className="text-xs text-gray-500">{record.customer.rif}</div>
            )}
          </div>
        ) : (
          '-'
        )
    },
    {
      title: t('dashboard.tables.date'),
      dataIndex: 'date',
      key: 'date',
      width: 110,
      sorter: (a, b) => a.isoDate.localeCompare(b.isoDate)
    },
    {
      title: t('dashboard.tables.status'),
      dataIndex: 'status',
      key: 'status',
      width: 115,
      render: (status: DashboardQuotationRow['status']) => (
        <Tag color={STATUS_TAG_COLOR[status]}>{t(`dashboard.status.${status}`)}</Tag>
      )
    },
    {
      title: t('dashboard.tables.subtotal'),
      dataIndex: 'subtotal',
      key: 'subtotal',
      align: 'right',
      width: 120,
      sorter: (a, b) => a.subtotal - b.subtotal,
      render: (v: number) => formatMoney(v, currency)
    },
    {
      title: t('dashboard.tables.iva'),
      dataIndex: 'totalIva',
      key: 'totalIva',
      align: 'right',
      width: 110,
      sorter: (a, b) => a.totalIva - b.totalIva,
      render: (v: number) => formatMoney(v, currency)
    },
    {
      title: t('dashboard.tables.discount'),
      dataIndex: 'discountAmount',
      key: 'discountAmount',
      align: 'right',
      width: 105,
      render: (v: number) => (v > 0 ? `-${formatMoney(v, currency)}` : '-')
    },
    {
      title: t('dashboard.tables.total'),
      dataIndex: 'grandTotal',
      key: 'grandTotal',
      align: 'right',
      width: 130,
      sorter: (a, b) => a.grandTotal - b.grandTotal,
      render: (v: number) => <span className="font-semibold">{formatMoney(v, currency)}</span>
    },
    {
      title: t('dashboard.tables.collected'),
      dataIndex: 'collected',
      key: 'collected',
      align: 'right',
      width: 120,
      sorter: (a, b) => a.collected - b.collected,
      render: (v: number) => (
        <span className={v > 0 ? 'text-green-600 font-medium' : 'text-gray-400'}>
          {formatMoney(v, currency)}
        </span>
      )
    },
    {
      title: t('dashboard.tables.pending'),
      dataIndex: 'pendingBalance',
      key: 'pendingBalance',
      align: 'right',
      width: 120,
      sorter: (a, b) => a.pendingBalance - b.pendingBalance,
      render: (v: number) => (
        <span className={v > 0 ? 'text-amber-600 font-medium' : 'text-gray-400'}>
          {formatMoney(v, currency)}
        </span>
      )
    },
    {
      title: t('dashboard.tables.payment'),
      dataIndex: 'paymentStatus',
      key: 'paymentStatus',
      width: 110,
      render: (ps: DashboardQuotationRow['paymentStatus']) => (
        <Tag color={PAYMENT_TAG_COLOR[ps]}>{t(`dashboard.paymentStatus.${ps}`)}</Tag>
      )
    },
    {
      title: t('dashboard.tables.rate'),
      dataIndex: 'rate',
      key: 'rate',
      align: 'right',
      width: 95,
      render: (v: number) => (v > 0 ? v.toFixed(2) : '-')
    },
    {
      title: t('dashboard.tables.actions'),
      key: 'actions',
      fixed: 'right',
      width: 105,
      render: (_, record) => {
        const pdfItems: MenuProps['items'] = [
          {
            key: 'factura',
            label: t('home.invoice'),
            onClick: () => handleDownloadPDF(record._id, record.number || record.sequence, 'factura')
          },
          {
            key: 'forma-libre',
            label: t('home.freeFormat'),
            onClick: () =>
              handleDownloadPDF(record._id, record.number || record.sequence, 'forma-libre')
          },
          {
            key: 'presupuesto',
            label: t('dashboard.tables.budgetPdf'),
            onClick: () =>
              handleDownloadPDF(record._id, record.number || record.sequence, 'presupuesto')
          }
        ]
        return (
          <Space size={4}>
            <AntTooltip title={t('dashboard.tables.viewDetail')}>
              <Link to={`/quotation/${record._id}`}>
                <Button size="small" type="primary" icon={<EyeOutlined />} />
              </Link>
            </AntTooltip>
            <Dropdown menu={{ items: pdfItems }} trigger={['click']}>
              <Button
                size="small"
                icon={<FilePdfOutlined />}
                loading={downloadingId === record._id && downloadMutation.isPending}
              />
            </Dropdown>
          </Space>
        )
      }
    }
  ]

  const displayedTotals = useMemo(() => {
    return filteredQuotations.reduce(
      (acc, q) => {
        acc.subtotal += q.subtotal
        acc.iva += q.totalIva
        acc.discount += q.discountAmount
        acc.total += q.grandTotal
        acc.collected += q.collected
        acc.pending += q.pendingBalance
        return acc
      },
      { subtotal: 0, iva: 0, discount: 0, total: 0, collected: 0, pending: 0 }
    )
  }, [filteredQuotations])

  if (error) {
    return (
      <div className="p-4">
        <Alert
          type="error"
          showIcon
          message={error.message}
          action={
            <Button size="small" onClick={() => refetch()}>
              {t('dashboard.filters.refresh')}
            </Button>
          }
        />
      </div>
    )
  }

  const summary = data?.summary

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 m-0">
            {t('dashboard.title')}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 m-0">
            {t('dashboard.subtitle')}
          </p>
        </div>
        {data?.company && (
          <Space wrap>
            {data.company.name && <Tag color="geekblue">{data.company.name}</Tag>}
            <Tag color="blue">
              {t('dashboard.ivaLabel')}: {data.company.iva}%
            </Tag>
            <Tag color="purple">
              {t('dashboard.correlative')}: #{data.company.correlatives?.invoice ?? 0}
            </Tag>
            <Button
              icon={<DownloadOutlined />}
              onClick={handleExportCsv}
              disabled={!filteredQuotations.length}
            >
              {t('dashboard.filters.exportCsv')}
            </Button>
            <Button
              icon={<ReloadOutlined />}
              loading={isFetching}
              onClick={() => refetch()}
            >
              {t('dashboard.filters.refresh')}
            </Button>
          </Space>
        )}
      </div>

      {/* Filter Bar */}
      <Card size="small" className="shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            value={preset}
            onChange={(val) => applyPreset(val as DatePreset)}
            options={[
              { label: t('dashboard.filters.last30Days'), value: '30d' },
              { label: t('dashboard.filters.thisQuarter'), value: 'quarter' },
              { label: t('dashboard.filters.thisYear'), value: 'year' },
              { label: t('dashboard.filters.allTime'), value: 'all' }
            ]}
          />
          <RangePicker
            value={dateRange}
            onChange={(values) => {
              setDateRange(values)
              setPreset(values ? 'custom' : 'all')
            }}
            format="DD/MM/YYYY"
            className="w-full sm:w-auto"
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            className="w-full sm:w-44"
            options={[
              { value: 'all', label: t('dashboard.filters.allStatuses') },
              { value: 'open', label: t('dashboard.status.open') },
              { value: 'close', label: t('dashboard.status.close') },
              { value: 'done', label: t('dashboard.status.done') },
              { value: 'cancelled', label: t('dashboard.status.cancelled') }
            ]}
          />
          <Select
            showSearch
            optionFilterProp="label"
            value={customerFilter}
            onChange={setCustomerFilter}
            className="w-full sm:w-56"
            options={[
              { value: 'all', label: t('dashboard.filters.allCustomers') },
              ...(data?.customersList || []).map((c) => ({
                value: c._id,
                label: `${c.name} ${c.lastname}`.trim() || c.title
              }))
            ]}
          />
          <Button icon={<ClearOutlined />} onClick={handleClearFilters}>
            {t('dashboard.filters.clear')}
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Spin size="large" />
        </div>
      ) : (
        <>
          {/* Row 1: Primary KPI Cards */}
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} xl={6}>
              <Card className="h-full shadow-sm">
                <Statistic
                  title={t('dashboard.kpi.totalQuoted')}
                  value={summary?.totalQuoted || 0}
                  precision={2}
                  prefix={<DollarOutlined className="text-blue-600" />}
                  suffix={<span className="text-sm text-gray-500">{currency}</span>}
                />
                <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700 flex justify-between text-xs text-gray-500">
                  <span>{t('dashboard.kpi.invoicedAmount')}:</span>
                  <span className="font-semibold text-gray-700 dark:text-gray-200">
                    {formatMoney(summary?.totalInvoicedAmount || 0, currency)}
                  </span>
                </div>
              </Card>
            </Col>

            <Col xs={24} sm={12} xl={6}>
              <Card className="h-full shadow-sm">
                <Statistic
                  title={t('dashboard.kpi.quotationsCount')}
                  value={summary?.totalQuotations || 0}
                  prefix={<FileTextOutlined className="text-indigo-600" />}
                />
                <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700 flex flex-wrap gap-2 justify-between text-xs text-gray-500">
                  <span>
                    {t('dashboard.kpi.invoicedDocs')}:{' '}
                    <strong className="text-green-600">{summary?.invoicedCount || 0}</strong>
                  </span>
                  <span>
                    {t('dashboard.kpi.openDocs')}:{' '}
                    <strong className="text-blue-600">{summary?.openCount || 0}</strong>
                  </span>
                  <span>
                    {t('dashboard.kpi.conversionRate')}:{' '}
                    <strong className="text-gray-700 dark:text-gray-200">{summary?.conversionRate || 0}%</strong>
                  </span>
                </div>
              </Card>
            </Col>

            <Col xs={24} sm={12} xl={6}>
              <Card className="h-full shadow-sm">
                <Statistic
                  title={t('dashboard.kpi.collection')}
                  value={summary?.collection.linkedIncome || 0}
                  precision={2}
                  prefix={<WalletOutlined className="text-green-600" />}
                  suffix={<span className="text-sm text-gray-500">{currency}</span>}
                />
                <div className="mt-2">
                  <Progress
                    percent={Math.min(100, Math.round(summary?.collection.collectionRate || 0))}
                    size="small"
                    status="active"
                  />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>{t('dashboard.kpi.pending')}:</span>
                    <span className="font-semibold text-amber-600">
                      {formatMoney(summary?.collection.pendingCollection || 0, currency)}
                    </span>
                  </div>
                </div>
              </Card>
            </Col>

            <Col xs={24} sm={12} xl={6}>
              <Card className="h-full shadow-sm">
                <Statistic
                  title={t('dashboard.kpi.averageTicket')}
                  value={summary?.averageTicket || 0}
                  precision={2}
                  prefix={<FundOutlined className="text-teal-600" />}
                  suffix={<span className="text-sm text-gray-500">{currency}</span>}
                />
                <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700 flex flex-wrap gap-2 justify-between text-xs text-gray-500">
                  <span>
                    <TeamOutlined className="mr-1" />
                    {t('dashboard.kpi.uniqueCustomers')}:{' '}
                    <strong className="text-gray-700 dark:text-gray-200">{summary?.uniqueCustomers || 0}</strong>
                  </span>
                  <span>
                    {t('dashboard.kpi.latestRate')}:{' '}
                    <strong className="text-gray-700 dark:text-gray-200">
                      {summary?.latestRate ? summary.latestRate.toFixed(2) : '-'}
                    </strong>
                  </span>
                </div>
              </Card>
            </Col>
          </Row>

          {/* Row 2: Fiscal & Cash Flow Breakdown Strip */}
          <Card size="small" className="shadow-sm">
            <Row gutter={[12, 12]}>
              <Col xs={12} sm={8} lg={3}>
                <Text type="secondary" className="text-xs block">
                  {t('dashboard.kpi.subtotal')}
                </Text>
                <span className="text-sm font-semibold">
                  {formatMoney(summary?.subtotalAmount || 0, currency)}
                </span>
              </Col>
              <Col xs={12} sm={8} lg={3}>
                <Text type="secondary" className="text-xs block">
                  {t('dashboard.kpi.taxableBase')}
                </Text>
                <span className="text-sm font-semibold">
                  {formatMoney(summary?.taxableBase || 0, currency)}
                </span>
              </Col>
              <Col xs={12} sm={8} lg={3}>
                <Text type="secondary" className="text-xs block">
                  {t('dashboard.kpi.exemptBase')}
                </Text>
                <span className="text-sm font-semibold">
                  {formatMoney(summary?.exemptBase || 0, currency)}
                </span>
              </Col>
              <Col xs={12} sm={8} lg={3}>
                <Text type="secondary" className="text-xs block">
                  {t('dashboard.kpi.totalIva')}
                </Text>
                <span className="text-sm font-semibold text-amber-600">
                  {formatMoney(summary?.totalIva || 0, currency)}
                </span>
              </Col>
              <Col xs={12} sm={8} lg={3}>
                <Text type="secondary" className="text-xs block">
                  {t('dashboard.kpi.totalDiscounts')}
                </Text>
                <span className="text-sm font-semibold text-purple-600">
                  {formatMoney(summary?.totalDiscounts || 0, currency)}
                </span>
              </Col>
              <Col xs={12} sm={8} lg={3}>
                <Text type="secondary" className="text-xs block">
                  {t('dashboard.kpi.totalIncome')}
                </Text>
                <span className="text-sm font-semibold text-green-600">
                  {formatMoney(summary?.collection.totalIncome || 0, currency)}
                </span>
              </Col>
              <Col xs={12} sm={8} lg={3}>
                <Text type="secondary" className="text-xs block">
                  {t('dashboard.kpi.totalExpense')}
                </Text>
                <span className="text-sm font-semibold text-red-600">
                  {formatMoney(summary?.collection.totalExpense || 0, currency)}
                </span>
              </Col>
              <Col xs={12} sm={8} lg={3}>
                <Text type="secondary" className="text-xs block">
                  {t('dashboard.kpi.netCashFlow')}
                </Text>
                <span
                  className={`text-sm font-bold ${
                    (summary?.collection.netCashFlow || 0) >= 0
                      ? 'text-green-700'
                      : 'text-red-700'
                  }`}
                >
                  {formatMoney(summary?.collection.netCashFlow || 0, currency)}
                </span>
              </Col>
            </Row>
          </Card>

          {/* Row 3: Charts */}
          <Row gutter={[16, 16]} className="dashboard-section">
            <Col xs={24} lg={15}>
              <Card
                title={t('dashboard.charts.monthlyTitle')}
                className="h-full shadow-sm"
                extra={
                  <Segmented
                    size="small"
                    value={chartMode}
                    onChange={(v) => setChartMode(v as 'amounts' | 'volume')}
                    options={[
                      { label: t('dashboard.charts.modeAmounts'), value: 'amounts' },
                      { label: t('dashboard.charts.modeVolume'), value: 'volume' }
                    ]}
                  />
                }
              >
                {data?.monthlyTrend && data.monthlyTrend.length > 0 ? (
                  <div className="h-80">
                    <Chart type="bar" data={monthlyChartData} options={monthlyChartOptions} />
                  </div>
                ) : (
                  <Empty description={t('dashboard.charts.noData')} />
                )}
              </Card>
            </Col>

            <Col xs={24} lg={9}>
              <Card title={t('dashboard.charts.statusDistribution')} className="h-full shadow-sm">
                {data?.summary.totalQuotations ? (
                  <div className="space-y-4">
                    <div className="h-44 flex justify-center">
                      <Doughnut
                        data={statusDoughnutData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { position: 'right' }
                          }
                        }}
                      />
                    </div>
                    <Table
                      size="small"
                      pagination={false}
                      rowKey="status"
                      columns={statusColumns}
                      dataSource={data.byStatus}
                    />
                  </div>
                ) : (
                  <Empty description={t('dashboard.charts.noData')} />
                )}
              </Card>
            </Col>
          </Row>

          {/* Row 4: Top Customers & Top Products / Cash Flow Categories */}
          <Row gutter={[16, 16]} className="dashboard-section">
            <Col xs={24} xl={13}>
              <Card title={t('dashboard.tables.topCustomers')} className="h-full shadow-sm">
                <Table
                  size="small"
                  rowKey="_id"
                  columns={customerColumns}
                  dataSource={data?.topCustomers || []}
                  pagination={{ pageSize: 5, hideOnSinglePage: true }}
                  scroll={{ x: 560 }}
                  locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
                />
              </Card>
            </Col>

            <Col xs={24} xl={11}>
              <Card className="h-full shadow-sm">
                <Tabs
                  defaultActiveKey="products"
                  items={[
                    {
                      key: 'products',
                      label: t('dashboard.tables.topProducts'),
                      children: (
                        <Table
                          size="small"
                          rowKey={(r) => r.masterId || r.name}
                          columns={productColumns}
                          dataSource={data?.topProducts || []}
                          pagination={{ pageSize: 5, hideOnSinglePage: true }}
                          scroll={{ x: 460 }}
                          locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
                        />
                      )
                    },
                    {
                      key: 'categories',
                      label: t('dashboard.tables.moneyFlowCategories'),
                      children: (
                        <Table
                          size="small"
                          rowKey={(r) => `${r.type}-${r.category}`}
                          columns={categoryFlowColumns}
                          dataSource={data?.moneyFlowByCategory || []}
                          pagination={{ pageSize: 5, hideOnSinglePage: true }}
                          scroll={{ x: 380 }}
                          locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
                        />
                      )
                    }
                  ]}
                />
              </Card>
            </Col>
          </Row>

          {/* Row 5: Detailed Quotations & Invoices Table */}
          <Card
            title={
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-1">
                <span>
                  {t('dashboard.tables.detailTitle')} ({filteredQuotations.length})
                </span>
                <Space wrap>
                  <Input
                    allowClear
                    placeholder={t('dashboard.tables.searchDetail')}
                    prefix={<SearchOutlined />}
                    value={detailSearch}
                    onChange={(e) => setDetailSearch(e.target.value)}
                    className="w-60"
                  />
                  <Select
                    value={paymentFilter}
                    onChange={setPaymentFilter}
                    className="w-40"
                    options={[
                      { value: 'all', label: t('dashboard.paymentStatus.all') },
                      { value: 'paid', label: t('dashboard.paymentStatus.paid') },
                      { value: 'partial', label: t('dashboard.paymentStatus.partial') },
                      { value: 'unpaid', label: t('dashboard.paymentStatus.unpaid') }
                    ]}
                  />
                </Space>
              </div>
            }
            className="shadow-sm dashboard-section"
          >
            <Table
              size="small"
              rowKey="_id"
              columns={detailColumns}
              dataSource={filteredQuotations}
              scroll={{ x: 1350 }}
              pagination={{ pageSize: 10, showSizeChanger: true }}
              locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
              summary={() =>
                filteredQuotations.length > 0 ? (
                  <Table.Summary fixed>
                    <Table.Summary.Row className="font-semibold bg-gray-50 dark:bg-gray-800">
                      <Table.Summary.Cell index={0} colSpan={5}>
                        {t('dashboard.tables.summaryTotal')} ({filteredQuotations.length})
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={5} align="right">
                        {formatMoney(displayedTotals.subtotal, currency)}
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={6} align="right">
                        {formatMoney(displayedTotals.iva, currency)}
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={7} align="right">
                        {displayedTotals.discount > 0
                          ? `-${formatMoney(displayedTotals.discount, currency)}`
                          : '-'}
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={8} align="right">
                        {formatMoney(displayedTotals.total, currency)}
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={9} align="right">
                        <span className="text-green-600">
                          {formatMoney(displayedTotals.collected, currency)}
                        </span>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={10} align="right">
                        <span className="text-amber-600">
                          {formatMoney(displayedTotals.pending, currency)}
                        </span>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={11} colSpan={3} />
                    </Table.Summary.Row>
                  </Table.Summary>
                ) : null
              }
            />
          </Card>
        </>
      )}
    </div>
  )
}

export default Dashboard
