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
  Input,
  Popconfirm,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tag,
  message
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  ClearOutlined,
  DeleteOutlined,
  EditOutlined,
  FileDoneOutlined,
  PlusOutlined,
  SearchOutlined,
  WalletOutlined
} from '@ant-design/icons'
import {
  useDeleteMoneyFlow,
  useMoneyFlowCategories,
  useMoneyFlowList
} from '../api/moneyFlow'
import MoneyFlowFormDrawer from '../components/MoneyFlowFormDrawery'
import type { MoneyFlow, MoneyFlowFilters } from '../types'

const { RangePicker } = DatePicker

const formatMoney = (value: number, symbol = '$'): string => {
  const num = Number(value || 0).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return `${symbol} ${num}`
}

const Movements: React.FC = () => {
  const { t } = useTranslation()
  const [messageApi, contextHolder] = message.useMessage()

  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [onlyFiscal, setOnlyFiscal] = useState<boolean>(false)
  const [searchText, setSearchText] = useState<string>('')

  const [drawerOpen, setDrawerOpen] = useState<boolean>(false)
  const [editingFlow, setEditingFlow] = useState<MoneyFlow | null>(null)
  const [drawerDefaults, setDrawerDefaults] = useState<{
    type: 'income' | 'expense'
    includeInBook: boolean
  }>({ type: 'expense', includeInBook: false })

  const filters: MoneyFlowFilters = useMemo(
    () => ({
      startDate: dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD') : undefined,
      endDate: dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD') : undefined,
      type: typeFilter,
      category: categoryFilter,
      onlyFiscal,
      search: searchText.trim() || undefined
    }),
    [dateRange, typeFilter, categoryFilter, onlyFiscal, searchText]
  )

  const { data: flows = [], isLoading, error, refetch } = useMoneyFlowList(filters)
  const { data: categories = [] } = useMoneyFlowCategories()
  const deleteMutation = useDeleteMoneyFlow()

  const summary = useMemo(() => {
    return flows.reduce(
      (acc, f) => {
        if (f.type === 'income') acc.income += Number(f.amount || 0)
        else acc.expense += Number(f.amount || 0)
        if (f.includeInBook) {
          acc.fiscalCount += 1
          acc.fiscalIva += Number(f.fiscal?.ivaAmount || 0)
        }
        return acc
      },
      { income: 0, expense: 0, fiscalCount: 0, fiscalIva: 0 }
    )
  }, [flows])

  const openCreate = (type: 'income' | 'expense', includeInBook: boolean) => {
    setEditingFlow(null)
    setDrawerDefaults({ type, includeInBook })
    setDrawerOpen(true)
  }

  const openEdit = (record: MoneyFlow) => {
    setEditingFlow(record)
    setDrawerOpen(true)
  }

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        messageApi.success(t('movements.deletedSuccess'))
        refetch()
      }
    })
  }

  const handleClear = () => {
    setDateRange(null)
    setTypeFilter('all')
    setCategoryFilter('all')
    setOnlyFiscal(false)
    setSearchText('')
  }

  const columns: ColumnsType<MoneyFlow> = [
    {
      title: t('dashboard.tables.date'),
      key: 'date',
      width: 105,
      render: (_, r) => {
        const d = r.date || r.created?.date
        return d ? dayjs(d).format('DD/MM/YYYY') : '-'
      }
    },
    {
      title: t('movements.concept'),
      dataIndex: 'title',
      key: 'title',
      render: (title: string, r) => (
        <div>
          <div className="font-medium">{title}</div>
          {r.cotiza && typeof r.cotiza !== 'string' && (
            <Link to={`/quotation/${r.cotiza._id}`} className="text-xs text-blue-600 hover:underline">
              {t('movements.linkedQuote')} #{r.cotiza.number || r.cotiza.sequence} · {r.cotiza.title}
            </Link>
          )}
        </div>
      )
    },
    {
      title: t('dashboard.tables.type'),
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: MoneyFlow['type']) => (
        <Tag color={type === 'income' ? 'green' : 'red'}>
          {type === 'income' ? t('moneyFlowForm.typeIncome') : t('moneyFlowForm.typeExpense')}
        </Tag>
      )
    },
    {
      title: t('moneyFlowForm.categoryLabel'),
      key: 'category',
      render: (_, r) => r.category?.name || '-'
    },
    {
      title: t('movements.fiscalData'),
      key: 'fiscal',
      render: (_, r) =>
        r.includeInBook ? (
          <div className="text-xs">
            <Tag color="geekblue" icon={<FileDoneOutlined />}>
              {r.fiscal?.invoiceNumber || t('movements.fiscalBadge')}
            </Tag>
            {r.fiscal?.counterpartyName && (
              <div className="text-gray-600 mt-0.5">
                {r.fiscal.counterpartyName}
                {r.fiscal.counterpartyRif ? ` (${r.fiscal.counterpartyRif})` : ''}
              </div>
            )}
          </div>
        ) : (
          <span className="text-xs text-gray-400">-</span>
        )
    },
    {
      title: t('dashboard.tables.iva'),
      key: 'iva',
      align: 'right',
      width: 110,
      render: (_, r) =>
        r.includeInBook && r.fiscal?.ivaAmount
          ? formatMoney(r.fiscal.ivaAmount, r.fiscal.currency || '$')
          : '-'
    },
    {
      title: t('incomeExpenses.amount'),
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      width: 125,
      render: (amount: number, r) => (
        <span
          className={
            r.type === 'expense' ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'
          }
        >
          {r.type === 'expense' ? '-' : '+'}
          {formatMoney(amount, r.fiscal?.currency || '$')}
        </span>
      )
    },
    {
      title: t('actions'),
      key: 'actions',
      width: 100,
      render: (_, r) => (
        <Space size={4}>
          <Button size="small" type="primary" icon={<EditOutlined />} onClick={() => openEdit(r)} />
          <Popconfirm
            title={t('incomeExpenses.deleteConfirmTitle')}
            description={t('incomeExpenses.deleteConfirmDescription')}
            onConfirm={() => handleDelete(r._id)}
            okText={t('incomeExpenses.confirmOkText')}
            cancelText={t('incomeExpenses.confirmCancelText')}
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ]

  if (error) {
    return (
      <div className="p-4">
        <Alert type="error" showIcon message={error.message} />
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4">
      {contextHolder}

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 m-0 flex items-center gap-2">
            <WalletOutlined />
            {t('movements.title')}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 m-0">{t('movements.subtitle')}</p>
        </div>
        <Space wrap>
          <Button
            type="primary"
            icon={<FileDoneOutlined />}
            onClick={() => openCreate('expense', true)}
          >
            {t('movements.addPurchaseInvoice')}
          </Button>
          <Button icon={<PlusOutlined />} onClick={() => openCreate('expense', false)}>
            {t('movements.addMovement')}
          </Button>
        </Space>
      </div>

      {/* KPI Summary */}
      <Row gutter={[12, 12]}>
        <Col xs={12} md={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={t('dashboard.kpi.totalIncome')}
              value={summary.income}
              precision={2}
              valueStyle={{ color: '#16a34a' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={t('dashboard.kpi.totalExpense')}
              value={summary.expense}
              precision={2}
              valueStyle={{ color: '#dc2626' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={t('dashboard.kpi.netCashFlow')}
              value={summary.income - summary.expense}
              precision={2}
              valueStyle={{ color: summary.income - summary.expense >= 0 ? '#15803d' : '#b91c1c' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small" className="shadow-sm">
            <Statistic
              title={t('movements.fiscalDocsCount')}
              value={summary.fiscalCount}
              suffix={
                <span className="text-xs text-gray-500">
                  (IVA: {summary.fiscalIva.toFixed(2)})
                </span>
              }
            />
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card size="small" className="shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder={t('movements.searchPlaceholder')}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-full sm:w-64"
          />
          <RangePicker
            value={dateRange}
            onChange={setDateRange}
            format="DD/MM/YYYY"
            className="w-full sm:w-auto"
          />
          <Select
            value={typeFilter}
            onChange={setTypeFilter}
            className="w-36"
            options={[
              { value: 'all', label: t('movements.allTypes') },
              { value: 'income', label: t('moneyFlowForm.typeIncome') },
              { value: 'expense', label: t('moneyFlowForm.typeExpense') }
            ]}
          />
          <Select
            value={categoryFilter}
            onChange={setCategoryFilter}
            className="w-44"
            options={[
              { value: 'all', label: t('movements.allCategories') },
              ...categories.map((c) => ({ value: c._id || '', label: c.name }))
            ]}
          />
          <Space size={6}>
            <Switch size="small" checked={onlyFiscal} onChange={setOnlyFiscal} />
            <span className="text-xs text-gray-600">{t('movements.onlyFiscal')}</span>
          </Space>
          <Button icon={<ClearOutlined />} onClick={handleClear}>
            {t('dashboard.filters.clear')}
          </Button>
        </div>
      </Card>

      {/* Table */}
      <Card size="small" className="shadow-sm">
        <Table
          size="small"
          rowKey="_id"
          loading={isLoading}
          columns={columns}
          dataSource={flows}
          scroll={{ x: 960 }}
          pagination={{ pageSize: 15, showSizeChanger: true }}
          locale={{ emptyText: <Empty description={t('dashboard.charts.noData')} /> }}
        />
      </Card>

      <MoneyFlowFormDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSubmit={() => {
          messageApi.success(t('saveSuccess'))
          refetch()
        }}
        initialValues={editingFlow}
        defaultType={drawerDefaults.type}
        defaultIncludeInBook={drawerDefaults.includeInBook}
      />
    </div>
  )
}

export default Movements
