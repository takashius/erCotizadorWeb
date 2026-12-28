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
  Empty,
  InputNumber,
  Progress,
  Row,
  Segmented,
  Select,
  Space,
  Spin,
  Statistic,
  Switch,
  Table,
  Tag,
  Typography,
  message
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  AccountBookOutlined,
  AuditOutlined,
  ClearOutlined,
  ClockCircleOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  FundOutlined,
  ReloadOutlined,
  ShoppingOutlined,
  TeamOutlined
} from '@ant-design/icons'
import { useCotizaReport, useDownloadReportPDF } from '../api/cotiza'
import type {
  ReportCustomerRow,
  ReportFilters,
  ReportPdfOptions,
  ReportProductRow,
  ReportQuotationRow,
  ReportType
} from '../types'

const { RangePicker } = DatePicker
const { Text } = Typography

type DatePreset = 'today' | 'last7' | 'thisMonth' | 'prevMonth' | 'quarter' | 'year' | 'all' | 'custom'

const STATUS_TAG_COLOR: Record<ReportQuotationRow['status'], string> = {
  open: 'blue',
  close: 'cyan',
  done: 'green',
  cancelled: 'red'
}

const PAYMENT_TAG_COLOR: Record<ReportQuotationRow['paymentStatus'], string> = {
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

const formatLocalBs = (value: number): string => {
  const formatted = Number(value || 0).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return `Bs ${formatted}`
}

const REPORT_TEMPLATES: Array<{
  key: ReportType
  icon: React.ReactNode
  accent: string
}> = [
  { key: 'general', icon: <FileTextOutlined />, accent: 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/50' },
  { key: 'fiscal', icon: <AuditOutlined />, accent: 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/50' },
  { key: 'receivables', icon: <ClockCircleOutlined />, accent: 'border-red-500 bg-red-50/70 dark:bg-red-950/50' },
  { key: 'byCustomer', icon: <TeamOutlined />, accent: 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50' },
  { key: 'byProduct', icon: <ShoppingOutlined />, accent: 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/50' },
  { key: 'cashflow', icon: <FundOutlined />, accent: 'border-green-500 bg-green-50/70 dark:bg-green-950/50' }
]

const Reports: React.FC = () => {
  const { t, i18n } = useTranslation()
  const [messageApi, contextHolder] = message.useMessage()

  const [reportType, setReportType] = useState<ReportType>('general')
  const [preset, setPreset] = useState<DatePreset>('all')
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [customerFilter, setCustomerFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [docTypeFilter, setDocTypeFilter] = useState<'all' | 'invoiced' | 'quotesOnly'>('all')
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'partial' | 'unpaid'>('all')
  const [productFilter, setProductFilter] = useState<string>('all')
  const [ivaFilter, setIvaFilter] = useState<'all' | 'withIva' | 'exemptOnly'>('all')
  const [minAmount, setMinAmount] = useState<number | null>(null)
  const [maxAmount, setMaxAmount] = useState<number | null>(null)

  const [pdfLanguage, setPdfLanguage] = useState<'es' | 'en'>(
    i18n.language.startsWith('en') ? 'en' : 'es'
  )
  const [pdfOrientation, setPdfOrientation] = useState<'landscape' | 'portrait'>('landscape')
  const [includeItems, setIncludeItems] = useState<boolean>(false)
  const [showLocalCurrency, setShowLocalCurrency] = useState<boolean>(false)

  const filters: ReportFilters = useMemo(
    () => ({
      startDate: dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD') : undefined,
      endDate: dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD') : undefined,
      customer: customerFilter,
      status: statusFilter,
      docType: docTypeFilter,
      paymentStatus: paymentFilter,
      product: productFilter,
      ivaFilter,
      minAmount: minAmount ?? undefined,
      maxAmount: maxAmount ?? undefined
    }),
    [
      dateRange,
      customerFilter,
      statusFilter,
      docTypeFilter,
      paymentFilter,
      productFilter,
      ivaFilter,
      minAmount,
      maxAmount
    ]
  )

  const { data, isLoading, isFetching, error, refetch } = useCotizaReport(filters)
  const downloadPdfMutation = useDownloadReportPDF()

  const currency = '$'

  const applyPreset = (next: DatePreset) => {
    setPreset(next)
    const today = dayjs()
    switch (next) {
      case 'today':
        setDateRange([today, today])
        break
      case 'last7':
        setDateRange([today.subtract(7, 'day'), today])
        break
      case 'thisMonth':
        setDateRange([today.startOf('month'), today])
        break
      case 'prevMonth': {
        const prev = today.subtract(1, 'month')
        setDateRange([prev.startOf('month'), prev.endOf('month')])
        break
      }
      case 'quarter':
        setDateRange([today.subtract(3, 'month'), today])
        break
      case 'year':
        setDateRange([today.startOf('year'), today])
        break
      case 'all':
        setDateRange(null)
        break
      default:
        break
    }
  }

  const handleClearFilters = () => {
    setPreset('all')
    setDateRange(null)
    setCustomerFilter('all')
    setStatusFilter('all')
    setDocTypeFilter('all')
    setPaymentFilter('all')
    setProductFilter('all')
    setIvaFilter('all')
    setMinAmount(null)
    setMaxAmount(null)
  }

  const handleExportPdf = () => {
    const pdfOptions: ReportPdfOptions = {
      reportType,
      language: pdfLanguage,
      orientation: pdfOrientation,
      includeItems,
      showLocalCurrency
    }
    downloadPdfMutation.mutate(
      { filters, pdfOptions },
      {
        onSuccess: () => {
          messageApi.success(t('reports.exportSuccess'))
        },
        onError: () => {
          messageApi.error(t('reports.exportError'))
        }
      }
    )
  }

  // Columns per report type
  const generalColumns: ColumnsType<ReportQuotationRow> = useMemo(() => {
    const base: ColumnsType<ReportQuotationRow> = [
      {
        title: t('dashboard.tables.number'),
        key: 'number',
        width: 95,
        render: (_, r) => <span className="font-semibold">#{r.number || r.sequence}</span>
      },
      { title: t('dashboard.tables.date'), dataIndex: 'date', key: 'date', width: 105 },
      {
        title: t('dashboard.tables.titleColumn'),
        dataIndex: 'title',
        key: 'title',
        render: (title: string, r) => (
          <Link to={`/quotation/${r._id}`} className="font-medium hover:underline">
            {title}
          </Link>
        )
      },
      {
        title: t('dashboard.tables.customer'),
        key: 'customer',
        render: (_, r) =>
          r.customer ? (
            <Link to={`/client/${r.customer._id}`} className="hover:underline">
              {`${r.customer.name} ${r.customer.lastname}`.trim()}
            </Link>
          ) : (
            '-'
          )
      },
      {
        title: t('dashboard.tables.status'),
        dataIndex: 'status',
        key: 'status',
        render: (s: ReportQuotationRow['status']) => (
          <Tag color={STATUS_TAG_COLOR[s]}>{t(`dashboard.status.${s}`)}</Tag>
        )
      },
      {
        title: t('dashboard.tables.subtotal'),
        dataIndex: 'subtotal',
        key: 'subtotal',
        align: 'right',
        render: (v: number) => formatMoney(v, currency)
      },
      {
        title: t('dashboard.tables.iva'),
        dataIndex: 'totalIva',
        key: 'totalIva',
        align: 'right',
        render: (v: number) => formatMoney(v, currency)
      },
      {
        title: t('dashboard.tables.total'),
        dataIndex: 'grandTotal',
        key: 'grandTotal',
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
        dataIndex: 'pendingBalance',
        key: 'pendingBalance',
        align: 'right',
        render: (v: number) => (
          <span className={v > 0 ? 'text-amber-600 font-medium' : 'text-gray-400'}>
            {formatMoney(v, currency)}
          </span>
        )
      }
    ]
    if (showLocalCurrency) {
      base.push({
        title: t('reports.preview.localTotal'),
        dataIndex: 'totalLocal',
        key: 'totalLocal',
        align: 'right',
        render: (v: number) => (v > 0 ? formatLocalBs(v) : '-')
      })
    }
    return base
  }, [currency, showLocalCurrency, t])

  const fiscalColumns: ColumnsType<ReportQuotationRow> = useMemo(
    () => [
      {
        title: t('dashboard.tables.number'),
        key: 'number',
        width: 90,
        render: (_, r) => <span className="font-semibold">#{r.number || r.sequence}</span>
      },
      { title: t('dashboard.tables.date'), dataIndex: 'date', key: 'date', width: 105 },
      {
        title: 'RIF',
        key: 'rif',
        width: 120,
        render: (_, r) => r.customer?.rif || '-'
      },
      {
        title: t('dashboard.tables.customer'),
        key: 'customer',
        render: (_, r) =>
          r.customer ? `${r.customer.name} ${r.customer.lastname}`.trim() : '-'
      },
      {
        title: t('dashboard.kpi.exemptBase'),
        dataIndex: 'exemptBase',
        key: 'exemptBase',
        align: 'right',
        render: (v: number) => formatMoney(v, currency)
      },
      {
        title: t('dashboard.kpi.taxableBase'),
        dataIndex: 'taxableBase',
        key: 'taxableBase',
        align: 'right',
        render: (v: number) => formatMoney(v, currency)
      },
      {
        title: `${t('dashboard.tables.iva')} (${data?.company.iva ?? 16}%)`,
        dataIndex: 'totalIva',
        key: 'totalIva',
        align: 'right',
        render: (v: number) => <span className="text-amber-600 font-medium">{formatMoney(v, currency)}</span>
      },
      {
        title: t('dashboard.tables.discount'),
        dataIndex: 'discountAmount',
        key: 'discountAmount',
        align: 'right',
        render: (v: number) => (v > 0 ? `-${formatMoney(v, currency)}` : '-')
      },
      {
        title: t('dashboard.tables.total'),
        dataIndex: 'grandTotal',
        key: 'grandTotal',
        align: 'right',
        render: (v: number) => <span className="font-semibold">{formatMoney(v, currency)}</span>
      },
      {
        title: t('dashboard.tables.rate'),
        dataIndex: 'rate',
        key: 'rate',
        align: 'right',
        render: (v: number) => (v > 0 ? v.toFixed(2) : '-')
      },
      {
        title: t('reports.preview.localTotal'),
        dataIndex: 'totalLocal',
        key: 'totalLocal',
        align: 'right',
        render: (v: number) => (v > 0 ? formatLocalBs(v) : '-')
      }
    ],
    [currency, data?.company.iva, t]
  )

  const receivablesColumns: ColumnsType<ReportQuotationRow> = useMemo(
    () => [
      {
        title: t('dashboard.tables.number'),
        key: 'number',
        width: 90,
        render: (_, r) => <span className="font-semibold">#{r.number || r.sequence}</span>
      },
      { title: t('dashboard.tables.date'), dataIndex: 'date', key: 'date', width: 105 },
      {
        title: t('reports.aging.days'),
        dataIndex: 'daysSinceIssue',
        key: 'daysSinceIssue',
        align: 'center',
        width: 95,
        render: (days: number) => (
          <Tag color={days > 90 ? 'red' : days > 60 ? 'volcano' : days > 30 ? 'orange' : 'blue'}>
            {days}d
          </Tag>
        )
      },
      {
        title: t('dashboard.tables.customer'),
        key: 'customer',
        render: (_, r) =>
          r.customer ? (
            <Link to={`/client/${r.customer._id}`} className="font-medium hover:underline">
              {`${r.customer.name} ${r.customer.lastname}`.trim()}
            </Link>
          ) : (
            '-'
          )
      },
      {
        title: t('dashboard.tables.titleColumn'),
        dataIndex: 'title',
        key: 'title',
        render: (title: string, r) => (
          <Link to={`/quotation/${r._id}`} className="hover:underline">
            {title}
          </Link>
        )
      },
      {
        title: t('dashboard.tables.payment'),
        dataIndex: 'paymentStatus',
        key: 'paymentStatus',
        render: (ps: ReportQuotationRow['paymentStatus']) => (
          <Tag color={PAYMENT_TAG_COLOR[ps]}>{t(`dashboard.paymentStatus.${ps}`)}</Tag>
        )
      },
      {
        title: t('dashboard.tables.total'),
        dataIndex: 'grandTotal',
        key: 'grandTotal',
        align: 'right',
        render: (v: number) => formatMoney(v, currency)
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
        dataIndex: 'pendingBalance',
        key: 'pendingBalance',
        align: 'right',
        render: (v: number) => (
          <span className="text-red-600 font-semibold">{formatMoney(v, currency)}</span>
        )
      }
    ],
    [currency, t]
  )

  const customerColumns: ColumnsType<ReportCustomerRow> = useMemo(
    () => [
      {
        title: t('dashboard.tables.customer'),
        key: 'customer',
        render: (_, r) => (
          <Link to={`/client/${r._id}`} className="font-medium hover:underline">
            {`${r.name} ${r.lastname}`.trim() || r.title}
          </Link>
        )
      },
      { title: 'RIF', dataIndex: 'rif', key: 'rif', render: (v: string) => v || '-' },
      { title: t('dashboard.tables.docs'), dataIndex: 'count', key: 'count', align: 'right' },
      {
        title: t('dashboard.tables.subtotal'),
        dataIndex: 'subtotal',
        key: 'subtotal',
        align: 'right',
        render: (v: number) => formatMoney(v, currency)
      },
      {
        title: t('dashboard.tables.iva'),
        dataIndex: 'totalIva',
        key: 'totalIva',
        align: 'right',
        render: (v: number) => formatMoney(v, currency)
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
        title: t('reports.preview.share'),
        dataIndex: 'share',
        key: 'share',
        width: 120,
        render: (pct: number) => <Progress percent={pct} size="small" />
      }
    ],
    [currency, t]
  )

  const productColumns: ColumnsType<ReportProductRow> = useMemo(
    () => [
      {
        title: t('dashboard.tables.product'),
        dataIndex: 'name',
        key: 'name',
        render: (name: string, r) => (
          <Space size={6}>
            <span className="font-medium">{name}</span>
            {r.withIva && <Tag color="blue">{t('ProductList.ivaYes')}</Tag>}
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
      },
      {
        title: t('reports.preview.share'),
        dataIndex: 'share',
        key: 'share',
        width: 130,
        render: (pct: number) => <Progress percent={pct} size="small" />
      }
    ],
    [currency, t]
  )

  const cashflowColumns: ColumnsType<ReportQuotationRow> = useMemo(
    () => [
      {
        title: t('dashboard.tables.number'),
        key: 'number',
        width: 90,
        render: (_, r) => <span className="font-semibold">#{r.number || r.sequence}</span>
      },
      { title: t('dashboard.tables.date'), dataIndex: 'date', key: 'date', width: 105 },
      {
        title: t('dashboard.tables.titleColumn'),
        dataIndex: 'title',
        key: 'title',
        render: (title: string, r) => (
          <Link to={`/quotation/${r._id}`} className="font-medium hover:underline">
            {title}
          </Link>
        )
      },
      {
        title: t('dashboard.tables.customer'),
        key: 'customer',
        render: (_, r) =>
          r.customer ? `${r.customer.name} ${r.customer.lastname}`.trim() : '-'
      },
      {
        title: t('dashboard.tables.total'),
        dataIndex: 'grandTotal',
        key: 'grandTotal',
        align: 'right',
        render: (v: number) => formatMoney(v, currency)
      },
      {
        title: t('dashboard.tables.collected'),
        dataIndex: 'collected',
        key: 'collected',
        align: 'right',
        render: (v: number) => <span className="text-green-600">{formatMoney(v, currency)}</span>
      },
      {
        title: t('reports.preview.expenses'),
        dataIndex: 'expenses',
        key: 'expenses',
        align: 'right',
        render: (v: number) => <span className="text-red-600">{formatMoney(v, currency)}</span>
      },
      {
        title: t('reports.preview.netMargin'),
        dataIndex: 'netProfit',
        key: 'netProfit',
        align: 'right',
        render: (v: number) => (
          <span className={v >= 0 ? 'text-green-700 font-semibold' : 'text-red-700 font-semibold'}>
            {formatMoney(v, currency)}
          </span>
        )
      },
      {
        title: t('reports.preview.marginPct'),
        key: 'marginPct',
        align: 'right',
        render: (_, r) => {
          const pct = r.collected > 0 ? ((r.netProfit / r.collected) * 100).toFixed(1) : '0.0'
          return `${pct}%`
        }
      }
    ],
    [currency, t]
  )

  const recordCount = useMemo(() => {
    if (!data) return 0
    switch (reportType) {
      case 'receivables':
        return data.receivables.length
      case 'byCustomer':
        return data.byCustomer.length
      case 'byProduct':
        return data.byProduct.length
      default:
        return data.quotations.length
    }
  }, [data, reportType])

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
      {contextHolder}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 m-0 flex items-center gap-2">
            <AccountBookOutlined />
            {t('reports.title')}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 m-0">{t('reports.subtitle')}</p>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()}>
            {t('dashboard.filters.refresh')}
          </Button>
          <Button
            type="primary"
            size="large"
            icon={<FilePdfOutlined />}
            loading={downloadPdfMutation.isPending}
            onClick={handleExportPdf}
          >
            {t('reports.exportPdf')}
          </Button>
        </Space>
      </div>

      {/* Template Selector */}
      <Card size="small" title={t('reports.selectTemplate')} className="shadow-sm">
        <Row gutter={[12, 12]}>
          {REPORT_TEMPLATES.map((tpl) => {
            const active = reportType === tpl.key
            return (
              <Col xs={24} sm={12} lg={8} xl={4} key={tpl.key}>
                <button
                  type="button"
                  onClick={() => setReportType(tpl.key)}
                  className={`w-full text-left p-3 rounded-lg border-2 transition cursor-pointer ${
                    active
                      ? `${tpl.accent} shadow-sm`
                      : 'border-gray-200 hover:border-gray-300 bg-white dark:bg-gray-800 dark:border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-gray-800 dark:text-gray-100 text-sm">
                    <span className="text-base">{tpl.icon}</span>
                    <span>{t(`reports.templates.${tpl.key}.title`)}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 mb-0 leading-snug">
                    {t(`reports.templates.${tpl.key}.desc`)}
                  </p>
                </button>
              </Col>
            )
          })}
        </Row>
      </Card>

      {/* Filters & PDF Options */}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={17}>
          <Card
            size="small"
            title={t('reports.filtersTitle')}
            className="shadow-sm h-full"
            extra={
              <Button size="small" icon={<ClearOutlined />} onClick={handleClearFilters}>
                {t('dashboard.filters.clear')}
              </Button>
            }
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Segmented
                  size="small"
                  value={preset}
                  onChange={(v) => applyPreset(v as DatePreset)}
                  options={[
                    { label: t('reports.presets.today'), value: 'today' },
                    { label: t('reports.presets.last7'), value: 'last7' },
                    { label: t('reports.presets.thisMonth'), value: 'thisMonth' },
                    { label: t('reports.presets.prevMonth'), value: 'prevMonth' },
                    { label: t('reports.presets.thisQuarter'), value: 'quarter' },
                    { label: t('reports.presets.thisYear'), value: 'year' },
                    { label: t('reports.presets.all'), value: 'all' }
                  ]}
                />
                <RangePicker
                  value={dateRange}
                  onChange={(vals) => {
                    setDateRange(vals)
                    setPreset(vals ? 'custom' : 'all')
                  }}
                  format="DD/MM/YYYY"
                />
              </div>

              <Row gutter={[10, 10]}>
                <Col xs={24} sm={12} md={8}>
                  <Text type="secondary" className="text-xs block mb-1">
                    {t('dashboard.filters.customer')}
                  </Text>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    value={customerFilter}
                    onChange={setCustomerFilter}
                    className="w-full"
                    options={[
                      { value: 'all', label: t('dashboard.filters.allCustomers') },
                      ...(data?.customersList || []).map((c) => ({
                        value: c._id,
                        label: `${c.name} ${c.lastname}`.trim() || c.title
                      }))
                    ]}
                  />
                </Col>

                <Col xs={24} sm={12} md={8}>
                  <Text type="secondary" className="text-xs block mb-1">
                    {t('reports.filters.product')}
                  </Text>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    value={productFilter}
                    onChange={setProductFilter}
                    className="w-full"
                    options={[
                      { value: 'all', label: t('reports.filters.allProducts') },
                      ...(data?.productsList || []).map((p) => ({
                        value: p._id,
                        label: p.name
                      }))
                    ]}
                  />
                </Col>

                <Col xs={24} sm={12} md={8}>
                  <Text type="secondary" className="text-xs block mb-1">
                    {t('dashboard.filters.status')}
                  </Text>
                  <Select
                    value={statusFilter}
                    onChange={setStatusFilter}
                    className="w-full"
                    options={[
                      { value: 'all', label: t('dashboard.filters.allStatuses') },
                      { value: 'open', label: t('dashboard.status.open') },
                      { value: 'close', label: t('dashboard.status.close') },
                      { value: 'done', label: t('dashboard.status.done') },
                      { value: 'cancelled', label: t('dashboard.status.cancelled') }
                    ]}
                  />
                </Col>

                <Col xs={24} sm={12} md={6}>
                  <Text type="secondary" className="text-xs block mb-1">
                    {t('reports.filters.docType')}
                  </Text>
                  <Select
                    value={docTypeFilter}
                    onChange={setDocTypeFilter}
                    className="w-full"
                    options={[
                      { value: 'all', label: t('reports.filters.allDocs') },
                      { value: 'invoiced', label: t('reports.filters.invoiced') },
                      { value: 'quotesOnly', label: t('reports.filters.quotesOnly') }
                    ]}
                  />
                </Col>

                <Col xs={24} sm={12} md={6}>
                  <Text type="secondary" className="text-xs block mb-1">
                    {t('dashboard.tables.payment')}
                  </Text>
                  <Select
                    value={paymentFilter}
                    onChange={setPaymentFilter}
                    className="w-full"
                    options={[
                      { value: 'all', label: t('dashboard.paymentStatus.all') },
                      { value: 'paid', label: t('dashboard.paymentStatus.paid') },
                      { value: 'partial', label: t('dashboard.paymentStatus.partial') },
                      { value: 'unpaid', label: t('dashboard.paymentStatus.unpaid') }
                    ]}
                  />
                </Col>

                <Col xs={24} sm={12} md={6}>
                  <Text type="secondary" className="text-xs block mb-1">
                    {t('reports.filters.ivaFilter')}
                  </Text>
                  <Select
                    value={ivaFilter}
                    onChange={setIvaFilter}
                    className="w-full"
                    options={[
                      { value: 'all', label: t('reports.filters.allIva') },
                      { value: 'withIva', label: t('reports.filters.withIva') },
                      { value: 'exemptOnly', label: t('reports.filters.exemptOnly') }
                    ]}
                  />
                </Col>

                <Col xs={12} sm={6} md={3}>
                  <Text type="secondary" className="text-xs block mb-1">
                    {t('reports.filters.minAmount')}
                  </Text>
                  <InputNumber
                    min={0}
                    value={minAmount}
                    onChange={(v) => setMinAmount(v)}
                    className="w-full"
                    placeholder="0"
                  />
                </Col>

                <Col xs={12} sm={6} md={3}>
                  <Text type="secondary" className="text-xs block mb-1">
                    {t('reports.filters.maxAmount')}
                  </Text>
                  <InputNumber
                    min={0}
                    value={maxAmount}
                    onChange={(v) => setMaxAmount(v)}
                    className="w-full"
                    placeholder="∞"
                  />
                </Col>
              </Row>
            </div>
          </Card>
        </Col>

        <Col xs={24} xl={7}>
          <Card size="small" title={t('reports.pdfOptionsTitle')} className="shadow-sm h-full">
            <div className="space-y-3">
              <div>
                <Text type="secondary" className="text-xs block mb-1">
                  {t('reports.pdf.language')}
                </Text>
                <Segmented
                  block
                  value={pdfLanguage}
                  onChange={(v) => setPdfLanguage(v as 'es' | 'en')}
                  options={[
                    { label: t('reports.pdf.spanish'), value: 'es' },
                    { label: t('reports.pdf.english'), value: 'en' }
                  ]}
                />
              </div>

              <div>
                <Text type="secondary" className="text-xs block mb-1">
                  {t('reports.pdf.orientation')}
                </Text>
                <Segmented
                  block
                  value={pdfOrientation}
                  onChange={(v) => setPdfOrientation(v as 'landscape' | 'portrait')}
                  options={[
                    { label: t('reports.pdf.landscape'), value: 'landscape' },
                    { label: t('reports.pdf.portrait'), value: 'portrait' }
                  ]}
                />
              </div>

              {reportType === 'general' && (
                <>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-gray-700 dark:text-gray-300">
                      {t('reports.pdf.includeItems')}
                    </span>
                    <Switch size="small" checked={includeItems} onChange={setIncludeItems} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-700 dark:text-gray-300">
                      {t('reports.pdf.showLocalCurrency')}
                    </span>
                    <Switch
                      size="small"
                      checked={showLocalCurrency}
                      onChange={setShowLocalCurrency}
                    />
                  </div>
                </>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {/* Preview Section */}
      {isLoading ? (
        <div className="flex justify-center items-center py-16">
          <Spin size="large" />
        </div>
      ) : (
        <>
          {/* Summary KPI Strip */}
          <Row gutter={[12, 12]}>
            <Col xs={12} sm={8} lg={4}>
              <Card size="small" className="shadow-sm">
                <Statistic
                  title={t('dashboard.kpi.quotationsCount')}
                  value={summary?.totalQuotations || 0}
                />
              </Card>
            </Col>
            <Col xs={12} sm={8} lg={5}>
              <Card size="small" className="shadow-sm">
                <Statistic
                  title={t('dashboard.kpi.subtotal')}
                  value={summary?.subtotalAmount || 0}
                  precision={2}
                  suffix={currency}
                />
              </Card>
            </Col>
            <Col xs={12} sm={8} lg={5}>
              <Card size="small" className="shadow-sm">
                <Statistic
                  title={`${t('dashboard.kpi.totalIva')} (${data?.company.iva ?? 16}%)`}
                  value={summary?.totalIva || 0}
                  precision={2}
                  suffix={currency}
                  valueStyle={{ color: '#d97706' }}
                />
              </Card>
            </Col>
            <Col xs={12} sm={12} lg={5}>
              <Card size="small" className="shadow-sm">
                <Statistic
                  title={t('dashboard.kpi.totalQuoted')}
                  value={summary?.totalQuoted || 0}
                  precision={2}
                  suffix={currency}
                  valueStyle={{ color: '#2563eb' }}
                />
              </Card>
            </Col>
            <Col xs={12} sm={12} lg={5}>
              <Card size="small" className="shadow-sm">
                <Statistic
                  title={t('dashboard.kpi.pending')}
                  value={summary?.collection.pendingCollection || 0}
                  precision={2}
                  suffix={currency}
                  valueStyle={{ color: '#dc2626' }}
                />
              </Card>
            </Col>
          </Row>

          {/* Aging Buckets when Receivables template is active */}
          {reportType === 'receivables' && data?.agingBuckets && (
            <Row gutter={[12, 12]}>
              {(
                [
                  { key: 'b0_30', color: '#2563eb' },
                  { key: 'b31_60', color: '#d97706' },
                  { key: 'b61_90', color: '#ea580c' },
                  { key: 'b90plus', color: '#dc2626' }
                ] as const
              ).map((b) => {
                const bucket = data.agingBuckets[b.key]
                return (
                  <Col xs={12} md={6} key={b.key}>
                    <Card size="small" className="shadow-sm">
                      <Statistic
                        title={`${t(`reports.aging.${b.key}`)} (${bucket.count})`}
                        value={bucket.amount}
                        precision={2}
                        suffix={currency}
                        valueStyle={{ color: b.color }}
                      />
                    </Card>
                  </Col>
                )
              })}
            </Row>
          )}

          {/* Live Preview Table */}
          <Card
            size="small"
            className="shadow-sm dashboard-section"
            title={
              <Space>
                <span>{t('reports.preview.title')}</span>
                <Tag color="blue">{t(`reports.templates.${reportType}.title`)}</Tag>
                <Tag>
                  {recordCount} {t('reports.preview.records')}
                </Tag>
              </Space>
            }
          >
            {reportType === 'general' && (
              <Table
                size="small"
                rowKey="_id"
                columns={generalColumns}
                dataSource={data?.quotations || []}
                scroll={{ x: 1100 }}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
                expandable={
                  includeItems
                    ? {
                        expandedRowRender: (record) => (
                          <div className="pl-4 py-1 space-y-1 text-xs text-gray-600">
                            {record.products.map((p, idx) => (
                              <div key={`${record._id}-p-${idx}`} className="flex justify-between max-w-2xl">
                                <span>
                                  <strong>{p.amount}x</strong> {p.name}{' '}
                                  {p.iva && <Tag color="blue">IVA</Tag>}
                                </span>
                                <span>
                                  {formatMoney(p.price, currency)} c/u ={' '}
                                  <strong>{formatMoney(p.price * p.amount, currency)}</strong>
                                </span>
                              </div>
                            ))}
                          </div>
                        ),
                        rowExpandable: (record) => record.products.length > 0
                      }
                    : undefined
                }
              />
            )}

            {reportType === 'fiscal' && (
              <Table
                size="small"
                rowKey="_id"
                columns={fiscalColumns}
                dataSource={data?.quotations || []}
                scroll={{ x: 1150 }}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
              />
            )}

            {reportType === 'receivables' && (
              <Table
                size="small"
                rowKey="_id"
                columns={receivablesColumns}
                dataSource={data?.receivables || []}
                scroll={{ x: 1000 }}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
              />
            )}

            {reportType === 'byCustomer' && (
              <Table
                size="small"
                rowKey="_id"
                columns={customerColumns}
                dataSource={data?.byCustomer || []}
                scroll={{ x: 950 }}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
              />
            )}

            {reportType === 'byProduct' && (
              <Table
                size="small"
                rowKey={(r) => r.masterId || r.name}
                columns={productColumns}
                dataSource={data?.byProduct || []}
                scroll={{ x: 750 }}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
              />
            )}

            {reportType === 'cashflow' && (
              <Table
                size="small"
                rowKey="_id"
                columns={cashflowColumns}
                dataSource={data?.quotations || []}
                scroll={{ x: 1050 }}
                pagination={{ pageSize: 15, showSizeChanger: true }}
                locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
              />
            )}
          </Card>
        </>
      )}
    </div>
  )
}

export default Reports
