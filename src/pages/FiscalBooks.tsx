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
  Descriptions,
  Dropdown,
  Empty,
  Row,
  Segmented,
  Space,
  Spin,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
  message
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { MenuProps } from 'antd'
import {
  BookOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  PlusOutlined,
  ReloadOutlined
} from '@ant-design/icons'
import { useDownloadFiscalBook, useFiscalBooks } from '../api/cotiza'
import MoneyFlowFormDrawer from '../components/MoneyFlowFormDrawery'
import type {
  FiscalBookEntry,
  FiscalBookFilters,
  FiscalBookTotals,
  FiscalBookType
} from '../types'

const { RangePicker } = DatePicker

const DOC_TYPE_TAG: Record<
  FiscalBookEntry['documentType'],
  { label: string; color: string }
> = {
  factura: { label: 'FACT', color: 'blue' },
  nota_debito: { label: 'ND', color: 'orange' },
  nota_credito: { label: 'NC', color: 'purple' },
  anulada: { label: 'ANUL', color: 'red' }
}

const fmtNum = (val: number): string =>
  Number(val || 0).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })

const FiscalBooks: React.FC = () => {
  const { t } = useTranslation()
  const [messageApi, contextHolder] = message.useMessage()

  const [periodMode, setPeriodMode] = useState<'month' | 'range'>('month')
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(dayjs())
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [currencyMode, setCurrencyMode] = useState<'Bs' | 'base'>('Bs')
  const [includeCancelled, setIncludeCancelled] = useState<boolean>(true)
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false)

  const filters: FiscalBookFilters = useMemo(() => {
    if (periodMode === 'month') {
      return {
        month: selectedMonth.month() + 1,
        year: selectedMonth.year(),
        currencyMode,
        includeCancelled
      }
    }
    return {
      startDate: dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD') : undefined,
      endDate: dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD') : undefined,
      currencyMode,
      includeCancelled
    }
  }, [periodMode, selectedMonth, dateRange, currencyMode, includeCancelled])

  const { data, isLoading, isFetching, error, refetch } = useFiscalBooks(filters)
  const downloadMutation = useDownloadFiscalBook()

  const curr = data?.displayCurrency || (currencyMode === 'Bs' ? 'Bs' : '$')

  const handleExport = (bookType: FiscalBookType, format: 'pdf' | 'excel') => {
    downloadMutation.mutate(
      { filters, bookType, format },
      {
        onSuccess: () => {
          messageApi.success(t('fiscalBooks.exportSuccess'))
        },
        onError: () => {
          messageApi.error(t('fiscalBooks.exportError'))
        }
      }
    )
  }

  const pdfMenu: MenuProps['items'] = [
    {
      key: 'both',
      label: t('fiscalBooks.exportBoth'),
      onClick: () => handleExport('both', 'pdf')
    },
    {
      key: 'sales',
      label: t('fiscalBooks.salesBook'),
      onClick: () => handleExport('sales', 'pdf')
    },
    {
      key: 'purchases',
      label: t('fiscalBooks.purchasesBook'),
      onClick: () => handleExport('purchases', 'pdf')
    }
  ]

  const excelMenu: MenuProps['items'] = [
    {
      key: 'both',
      label: t('fiscalBooks.exportBoth'),
      onClick: () => handleExport('both', 'excel')
    },
    {
      key: 'sales',
      label: t('fiscalBooks.salesBook'),
      onClick: () => handleExport('sales', 'excel')
    },
    {
      key: 'purchases',
      label: t('fiscalBooks.purchasesBook'),
      onClick: () => handleExport('purchases', 'excel')
    }
  ]

  const buildColumns = (isSales: boolean): ColumnsType<FiscalBookEntry> => [
    {
      title: 'N°',
      dataIndex: 'operationNumber',
      key: 'operationNumber',
      width: 55,
      align: 'center'
    },
    {
      title: t('dashboard.tables.date'),
      dataIndex: 'date',
      key: 'date',
      width: 98
    },
    {
      title: 'RIF',
      dataIndex: 'rif',
      key: 'rif',
      width: 115,
      render: (v: string) => v || '-'
    },
    {
      title: isSales ? t('fiscalBooks.clientName') : t('fiscalBooks.supplierName'),
      dataIndex: 'counterpartyName',
      key: 'counterpartyName',
      width: 210,
      render: (name: string, r) =>
        r.source === 'cotiza' ? (
          <Link to={`/quotation/${r.sourceId}`} className="font-medium hover:underline">
            {name}
          </Link>
        ) : (
          <span className="font-medium">{name}</span>
        )
    },
    {
      title: t('dashboard.tables.type'),
      dataIndex: 'documentType',
      key: 'documentType',
      width: 72,
      align: 'center',
      render: (dt: FiscalBookEntry['documentType']) => {
        const cfg = DOC_TYPE_TAG[dt] || { label: dt, color: 'default' }
        return <Tag color={cfg.color}>{cfg.label}</Tag>
      }
    },
    {
      title: t('fiscalBooks.invoiceNo'),
      dataIndex: 'invoiceNumber',
      key: 'invoiceNumber',
      width: 115
    },
    {
      title: t('fiscalBooks.controlNo'),
      dataIndex: 'controlNumber',
      key: 'controlNumber',
      width: 120
    },
    {
      title: isSales ? t('fiscalBooks.totalSales') : t('fiscalBooks.totalPurchases'),
      dataIndex: 'totalWithIva',
      key: 'totalWithIva',
      align: 'right',
      width: 125,
      render: (v: number) => <span className="font-semibold">{fmtNum(v)}</span>
    },
    {
      title: t('fiscalBooks.exempt'),
      dataIndex: 'exemptAmount',
      key: 'exemptAmount',
      align: 'right',
      width: 110,
      render: (v: number) => fmtNum(v)
    },
    {
      title: t('fiscalBooks.taxableBase'),
      dataIndex: 'taxableBase',
      key: 'taxableBase',
      align: 'right',
      width: 120,
      render: (v: number) => fmtNum(v)
    },
    {
      title: '%',
      dataIndex: 'ivaRate',
      key: 'ivaRate',
      align: 'right',
      width: 58,
      render: (v: number) => `${v}%`
    },
    {
      title: isSales ? t('fiscalBooks.debitFiscal') : t('fiscalBooks.creditFiscal'),
      dataIndex: 'ivaAmount',
      key: 'ivaAmount',
      align: 'right',
      width: 120,
      render: (v: number) => (
        <span className={isSales ? 'text-amber-600 font-medium' : 'text-blue-600 font-medium'}>
          {fmtNum(v)}
        </span>
      )
    },
    {
      title: t('fiscalBooks.ivaRetention'),
      dataIndex: 'ivaRetention',
      key: 'ivaRetention',
      align: 'right',
      width: 110,
      render: (v: number) => (v > 0 ? fmtNum(v) : '-')
    },
    {
      title: t('fiscalBooks.retentionVoucher'),
      dataIndex: 'retentionVoucher',
      key: 'retentionVoucher',
      width: 125,
      render: (v: string) => v || '-'
    }
  ]

  const renderSummaryRow = (totals: FiscalBookTotals, count: number) => (
    <Table.Summary fixed>
      <Table.Summary.Row className="font-semibold bg-gray-50 dark:bg-gray-800">
        <Table.Summary.Cell index={0} colSpan={7}>
          {t('fiscalBooks.totals')} ({count})
        </Table.Summary.Cell>
        <Table.Summary.Cell index={7} align="right">
          {fmtNum(totals.totalWithIva)}
        </Table.Summary.Cell>
        <Table.Summary.Cell index={8} align="right">
          {fmtNum(totals.exemptAmount)}
        </Table.Summary.Cell>
        <Table.Summary.Cell index={9} align="right">
          {fmtNum(totals.taxableBase)}
        </Table.Summary.Cell>
        <Table.Summary.Cell index={10} />
        <Table.Summary.Cell index={11} align="right">
          {fmtNum(totals.ivaAmount)}
        </Table.Summary.Cell>
        <Table.Summary.Cell index={12} align="right">
          {fmtNum(totals.ivaRetention)}
        </Table.Summary.Cell>
        <Table.Summary.Cell index={13} />
      </Table.Summary.Row>
    </Table.Summary>
  )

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

  const fiscalSummary = data?.fiscalSummary

  return (
    <div className="p-4 space-y-4">
      {contextHolder}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 m-0 flex items-center gap-2">
            <BookOutlined />
            {t('fiscalBooks.title')}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 m-0">
            {t('fiscalBooks.subtitle')}
          </p>
        </div>
        <Space wrap>
          <Button
            icon={<PlusOutlined />}
            onClick={() => setDrawerOpen(true)}
          >
            {t('movements.addPurchaseInvoice')}
          </Button>
          <Dropdown menu={{ items: excelMenu }} trigger={['click']}>
            <Button
              icon={<FileExcelOutlined />}
              loading={downloadMutation.isPending}
            >
              {t('fiscalBooks.exportExcel')}
            </Button>
          </Dropdown>
          <Dropdown menu={{ items: pdfMenu }} trigger={['click']}>
            <Button
              type="primary"
              icon={<FilePdfOutlined />}
              loading={downloadMutation.isPending}
            >
              {t('fiscalBooks.exportPdf')}
            </Button>
          </Dropdown>
          <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()} />
        </Space>
      </div>

      {/* Period & Currency Filter Bar */}
      <Card size="small" className="shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            value={periodMode}
            onChange={(v) => setPeriodMode(v as 'month' | 'range')}
            options={[
              { label: t('fiscalBooks.byMonth'), value: 'month' },
              { label: t('fiscalBooks.byRange'), value: 'range' }
            ]}
          />

          {periodMode === 'month' ? (
            <DatePicker
              picker="month"
              allowClear={false}
              value={selectedMonth}
              onChange={(val) => val && setSelectedMonth(val)}
              format="MM/YYYY"
            />
          ) : (
            <RangePicker value={dateRange} onChange={setDateRange} format="DD/MM/YYYY" />
          )}

          <Segmented
            value={currencyMode}
            onChange={(v) => setCurrencyMode(v as 'Bs' | 'base')}
            options={[
              { label: 'Bolívares (Bs - BCV)', value: 'Bs' },
              {
                label: `${t('fiscalBooks.baseCurrency')} (${data?.company.currencySymbol || '$'})`,
                value: 'base'
              }
            ]}
          />

          <Space size={6}>
            <Switch size="small" checked={includeCancelled} onChange={setIncludeCancelled} />
            <span className="text-xs text-gray-600">{t('fiscalBooks.includeCancelled')}</span>
          </Space>
        </div>
      </Card>

      {data && data.missingRateCount > 0 && currencyMode === 'Bs' && (
        <Alert
          type="warning"
          showIcon
          message={t('fiscalBooks.missingRateWarning', { count: data.missingRateCount })}
        />
      )}

      {isLoading ? (
        <div className="flex justify-center items-center py-16">
          <Spin size="large" />
        </div>
      ) : (
        <>
          {/* Summary KPIs */}
          <Row gutter={[12, 12]}>
            <Col xs={12} lg={6}>
              <Card size="small" className="shadow-sm">
                <Statistic
                  title={`${t('fiscalBooks.debitFiscal')} (${data?.sales.rows.length || 0})`}
                  value={fiscalSummary?.debitFiscal || 0}
                  precision={2}
                  suffix={curr}
                  valueStyle={{ color: '#d97706' }}
                />
              </Card>
            </Col>
            <Col xs={12} lg={6}>
              <Card size="small" className="shadow-sm">
                <Statistic
                  title={`${t('fiscalBooks.creditFiscal')} (${data?.purchases.rows.length || 0})`}
                  value={fiscalSummary?.creditFiscal || 0}
                  precision={2}
                  suffix={curr}
                  valueStyle={{ color: '#2563eb' }}
                />
              </Card>
            </Col>
            <Col xs={12} lg={6}>
              <Card size="small" className="shadow-sm">
                <Statistic
                  title={t('fiscalBooks.salesRetention')}
                  value={fiscalSummary?.salesRetention || 0}
                  precision={2}
                  suffix={curr}
                  valueStyle={{ color: '#16a34a' }}
                />
              </Card>
            </Col>
            <Col xs={12} lg={6}>
              <Card size="small" className="shadow-sm">
                <Statistic
                  title={
                    (fiscalSummary?.netVatPayable || 0) >= 0
                      ? t('fiscalBooks.vatPayable')
                      : t('fiscalBooks.vatSurplus')
                  }
                  value={Math.abs(fiscalSummary?.netVatPayable || 0)}
                  precision={2}
                  suffix={curr}
                  valueStyle={{
                    color: (fiscalSummary?.netVatPayable || 0) >= 0 ? '#dc2626' : '#15803d'
                  }}
                />
              </Card>
            </Col>
          </Row>

          {/* Books Tabs */}
          <Card size="small" className="shadow-sm dashboard-section">
            <Tabs
              defaultActiveKey="sales"
              items={[
                {
                  key: 'sales',
                  label: `${t('fiscalBooks.salesBook')} (${data?.sales.rows.length || 0})`,
                  children: (
                    <Table
                      size="small"
                      rowKey={(r) => `${r.source}-${r.sourceId}`}
                      columns={buildColumns(true)}
                      dataSource={data?.sales.rows || []}
                      scroll={{ x: 1450 }}
                      pagination={{ pageSize: 20, showSizeChanger: true }}
                      locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
                      summary={() =>
                        data && data.sales.rows.length > 0
                          ? renderSummaryRow(data.sales.totals, data.sales.rows.length)
                          : null
                      }
                    />
                  )
                },
                {
                  key: 'purchases',
                  label: `${t('fiscalBooks.purchasesBook')} (${data?.purchases.rows.length || 0})`,
                  children: (
                    <Table
                      size="small"
                      rowKey={(r) => `${r.source}-${r.sourceId}`}
                      columns={buildColumns(false)}
                      dataSource={data?.purchases.rows || []}
                      scroll={{ x: 1450 }}
                      pagination={{ pageSize: 20, showSizeChanger: true }}
                      locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
                      summary={() =>
                        data && data.purchases.rows.length > 0
                          ? renderSummaryRow(data.purchases.totals, data.purchases.rows.length)
                          : null
                      }
                    />
                  )
                },
                {
                  key: 'summary',
                  label: t('fiscalBooks.summaryTab'),
                  children: data ? (
                    <Descriptions bordered column={{ xs: 1, md: 2 }} size="small">
                      <Descriptions.Item label={t('fiscalBooks.periodLabel')}>
                        <strong>{data.period.label}</strong> ({curr})
                      </Descriptions.Item>
                      <Descriptions.Item label="RIF">
                        {data.company.rif || '-'} — {data.company.name}
                      </Descriptions.Item>
                      <Descriptions.Item label={t('fiscalBooks.totalSales')}>
                        {curr} {fmtNum(data.sales.totals.totalWithIva)}
                      </Descriptions.Item>
                      <Descriptions.Item label={t('fiscalBooks.totalPurchases')}>
                        {curr} {fmtNum(data.purchases.totals.totalWithIva)}
                      </Descriptions.Item>
                      <Descriptions.Item label={`${t('fiscalBooks.taxableBase')} (${t('fiscalBooks.salesShort')})`}>
                        {curr} {fmtNum(data.sales.totals.taxableBase)}
                      </Descriptions.Item>
                      <Descriptions.Item label={`${t('fiscalBooks.taxableBase')} (${t('fiscalBooks.purchasesShort')})`}>
                        {curr} {fmtNum(data.purchases.totals.taxableBase)}
                      </Descriptions.Item>
                      <Descriptions.Item label={`${t('fiscalBooks.exempt')} (${t('fiscalBooks.salesShort')})`}>
                        {curr} {fmtNum(data.sales.totals.exemptAmount)}
                      </Descriptions.Item>
                      <Descriptions.Item label={`${t('fiscalBooks.exempt')} (${t('fiscalBooks.purchasesShort')})`}>
                        {curr} {fmtNum(data.purchases.totals.exemptAmount)}
                      </Descriptions.Item>
                      <Descriptions.Item label={t('fiscalBooks.debitFiscal')}>
                        <strong className="text-amber-600">
                          {curr} {fmtNum(data.fiscalSummary.debitFiscal)}
                        </strong>
                      </Descriptions.Item>
                      <Descriptions.Item label={t('fiscalBooks.creditFiscal')}>
                        <strong className="text-blue-600">
                          {curr} {fmtNum(data.fiscalSummary.creditFiscal)}
                        </strong>
                      </Descriptions.Item>
                      <Descriptions.Item label={t('fiscalBooks.salesRetention')}>
                        {curr} {fmtNum(data.fiscalSummary.salesRetention)}
                      </Descriptions.Item>
                      <Descriptions.Item label={t('fiscalBooks.purchasesRetention')}>
                        {curr} {fmtNum(data.fiscalSummary.purchasesRetention)}
                      </Descriptions.Item>
                      <Descriptions.Item
                        label={
                          data.fiscalSummary.netVatPayable >= 0
                            ? t('fiscalBooks.vatPayable')
                            : t('fiscalBooks.vatSurplus')
                        }
                        span={2}
                      >
                        <span
                          className={`text-base font-bold ${
                            data.fiscalSummary.netVatPayable >= 0
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}
                        >
                          {curr} {fmtNum(Math.abs(data.fiscalSummary.netVatPayable))}
                        </span>
                      </Descriptions.Item>
                    </Descriptions>
                  ) : null
                }
              ]}
            />
          </Card>
        </>
      )}

      <MoneyFlowFormDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSubmit={() => {
          messageApi.success(t('saveSuccess'))
          refetch()
        }}
        defaultType="expense"
        defaultIncludeInBook
      />
    </div>
  )
}

export default FiscalBooks
