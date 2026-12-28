import React, { useEffect, useMemo, useState } from 'react'
import dayjs, { Dayjs } from 'dayjs'
import {
  AutoComplete,
  Button,
  Col,
  DatePicker,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Skeleton,
  Switch
} from 'antd'
import { SaveOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import {
  useCreateMoneyFlow,
  useCreateMoneyFlowCategory,
  useMoneyFlowCategories,
  useMoneyFlowCounterparties,
  useUpdateMoneyFlow
} from '../api/moneyFlow'
import { useCotizaList } from '../api/cotiza'
import type { MoneyFlow, MoneyFlowFiscal } from '../types'

interface MoneyFlowFormDrawerProps {
  visible: boolean
  onClose: () => void
  onSubmit: (values: MoneyFlow) => void
  quotationId?: string
  initialValues?: MoneyFlow | null
  defaultType?: 'income' | 'expense'
  defaultIncludeInBook?: boolean
}

interface MoneyFlowFormValues {
  title: string
  amount: number
  type: 'income' | 'expense'
  category: string
  cotiza?: string
  date?: Dayjs
  includeInBook?: boolean
  fiscal?: MoneyFlowFiscal
}

const round2 = (v: number): number => Math.round((v + Number.EPSILON) * 100) / 100

const MoneyFlowFormDrawer: React.FC<MoneyFlowFormDrawerProps> = ({
  visible,
  onClose,
  onSubmit,
  quotationId,
  initialValues,
  defaultType = 'expense',
  defaultIncludeInBook = false
}) => {
  const { t } = useTranslation()
  const [form] = Form.useForm<MoneyFlowFormValues>()
  const createMoneyFlowMutation = useCreateMoneyFlow()
  const updateMoneyFlowMutation = useUpdateMoneyFlow()
  const { data: categories, isLoading, refetch } = useMoneyFlowCategories()
  const { data: counterparties = [] } = useMoneyFlowCounterparties()
  const { data: quotations = [] } = useCotizaList()
  const createCategoryMutation = useCreateMoneyFlowCategory()
  const [newCategory, setNewCategory] = useState<string>('')

  const includeInBook = Form.useWatch('includeInBook', form)
  const docType = Form.useWatch(['fiscal', 'documentType'], form)

  useEffect(() => {
    if (!visible) return
    if (initialValues) {
      const dateSource = initialValues.date || initialValues.created?.date
      const initialCotizaId =
        typeof initialValues.cotiza === 'string'
          ? initialValues.cotiza
          : initialValues.cotiza?._id
      form.setFieldsValue({
        title: initialValues.title,
        amount: initialValues.amount,
        type: initialValues.type,
        category: initialValues.category?._id || '',
        cotiza: quotationId || initialCotizaId || undefined,
        date: dateSource ? dayjs(dateSource) : dayjs(),
        includeInBook: Boolean(initialValues.includeInBook),
        fiscal: {
          documentType: initialValues.fiscal?.documentType || 'factura',
          invoiceNumber: initialValues.fiscal?.invoiceNumber || '',
          controlNumber: initialValues.fiscal?.controlNumber || '',
          affectedInvoice: initialValues.fiscal?.affectedInvoice || '',
          counterpartyName: initialValues.fiscal?.counterpartyName || '',
          counterpartyRif: initialValues.fiscal?.counterpartyRif || '',
          exemptAmount: initialValues.fiscal?.exemptAmount ?? 0,
          taxableBase: initialValues.fiscal?.taxableBase ?? 0,
          ivaRate: initialValues.fiscal?.ivaRate ?? 16,
          ivaAmount: initialValues.fiscal?.ivaAmount ?? 0,
          ivaRetention: initialValues.fiscal?.ivaRetention ?? 0,
          retentionVoucher: initialValues.fiscal?.retentionVoucher || '',
          rate: initialValues.fiscal?.rate ?? 0,
          currency: initialValues.fiscal?.currency || '$'
        }
      })
    } else {
      form.resetFields()
      form.setFieldsValue({
        amount: 0,
        type: defaultType,
        cotiza: quotationId || undefined,
        date: dayjs(),
        includeInBook: defaultIncludeInBook,
        fiscal: {
          documentType: 'factura',
          exemptAmount: 0,
          taxableBase: 0,
          ivaRate: 16,
          ivaAmount: 0,
          ivaRetention: 0,
          rate: 0,
          currency: '$'
        }
      })
    }
  }, [initialValues, visible, form, defaultType, defaultIncludeInBook, quotationId])

  const recalculateTotals = () => {
    const fiscal = form.getFieldValue('fiscal') as MoneyFlowFiscal | undefined
    if (!fiscal) return
    const exempt = Number(fiscal.exemptAmount || 0)
    const taxable = Number(fiscal.taxableBase || 0)
    const ivaRate = Number(fiscal.ivaRate ?? 16)
    const ivaAmount = round2((taxable * ivaRate) / 100)
    const total = round2(exempt + taxable + ivaAmount)

    form.setFieldsValue({
      amount: total,
      fiscal: {
        ...fiscal,
        ivaAmount
      }
    })
  }

  const counterpartyOptions = useMemo(
    () =>
      counterparties.map((cp) => ({
        value: cp.name,
        label: cp.rif ? `${cp.name} (${cp.rif})` : cp.name,
        rif: cp.rif
      })),
    [counterparties]
  )

  const handleSubmit = () => {
    form
      .validateFields()
      .then((values) => {
        const resolvedCotiza = quotationId ?? (values.cotiza || '')
        const payload = {
          title: values.title,
          amount: Number(values.amount || 0),
          type: values.type,
          category: values.category,
          cotiza: resolvedCotiza,
          date: values.date ? values.date.toISOString() : new Date().toISOString(),
          includeInBook: Boolean(values.includeInBook),
          fiscal: values.includeInBook ? values.fiscal : undefined
        }

        if (initialValues && initialValues._id) {
          updateMoneyFlowMutation.mutate(
            { ...payload, id: initialValues._id },
            {
              onSuccess: (data) => {
                onSubmit(data)
                onClose()
              }
            }
          )
        } else {
          createMoneyFlowMutation.mutate(payload, {
            onSuccess: (data) => {
              onSubmit(data)
              onClose()
            }
          })
        }
      })
      .catch((info) => {
        console.log('Validate Failed:', info)
      })
  }

  const handleCreateCategory = () => {
    if (newCategory.trim()) {
      createCategoryMutation.mutate(
        { name: newCategory.trim() },
        {
          onSuccess: (created) => {
            setNewCategory('')
            refetch()
            if (created?._id) {
              form.setFieldsValue({ category: created._id })
            }
          }
        }
      )
    }
  }

  return (
    <Drawer
      title={
        initialValues?._id
          ? t('moneyFlowForm.editMoneyFlow')
          : t('moneyFlowForm.addMoneyFlow')
      }
      width={520}
      onClose={onClose}
      open={visible}
      footer={
        <div className="text-right">
          <Button onClick={onClose} className="mr-2">
            {t('cancelButton')}
          </Button>
          <Button
            onClick={handleSubmit}
            type="primary"
            loading={createMoneyFlowMutation.isPending || updateMoneyFlowMutation.isPending}
          >
            {t('submit')}
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <Skeleton active />
      ) : (
        <Form layout="vertical" form={form}>
          <Form.Item
            name="title"
            label={t('moneyFlowForm.titleLabel')}
            rules={[{ required: true, message: t('moneyFlowForm.titleRequired') }]}
          >
            <Input placeholder={t('moneyFlowForm.titlePlaceholder')} />
          </Form.Item>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="type"
                label={t('moneyFlowForm.typeLabel')}
                rules={[{ required: true, message: t('moneyFlowForm.typeRequired') }]}
              >
                <Select placeholder={t('moneyFlowForm.typePlaceholder')}>
                  <Select.Option value="income">{t('moneyFlowForm.typeIncome')}</Select.Option>
                  <Select.Option value="expense">{t('moneyFlowForm.typeExpense')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item name="date" label={t('moneyFlowForm.dateLabel')}>
                <DatePicker className="w-full" format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="amount"
                label={t('moneyFlowForm.amountLabel')}
                rules={[{ required: true, message: t('moneyFlowForm.amountRequired') }]}
              >
                <InputNumber
                  min={0}
                  step={0.01}
                  className="w-full"
                  placeholder={t('moneyFlowForm.amountPlaceholder')}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                name="category"
                label={t('moneyFlowForm.categoryLabel')}
                rules={[{ required: true, message: t('moneyFlowForm.categoryRequired') }]}
              >
                <Select
                  placeholder={t('moneyFlowForm.categoryPlaceholder')}
                  dropdownRender={(menu) => (
                    <>
                      {menu}
                      <div className="flex flex-nowrap p-2 gap-2">
                        <Input
                          className="flex-auto"
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          placeholder={t('moneyFlowForm.categoryNewPlaceholder')}
                        />
                        <Button
                          type="primary"
                          icon={<SaveOutlined />}
                          loading={createCategoryMutation.isPending}
                          onClick={handleCreateCategory}
                        />
                      </div>
                    </>
                  )}
                >
                  {categories?.map((category) => (
                    <Select.Option key={category._id} value={category._id}>
                      {category.name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          {!quotationId && (
            <Form.Item name="cotiza" label={t('moneyFlowForm.cotizaLabel')}>
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder={t('moneyFlowForm.cotizaPlaceholder')}
                options={quotations.map((q) => {
                  const clientName = q.customer
                    ? `${q.customer.name} ${q.customer.lastname || ''}`.trim()
                    : ''
                  return {
                    value: q._id,
                    label: `#${q.number || q.sequence} — ${q.title}${clientName ? ` (${clientName})` : ''}`
                  }
                })}
              />
            </Form.Item>
          )}

          <div className="flex items-center justify-between bg-blue-50 dark:bg-gray-800 border border-blue-200 dark:border-gray-700 rounded-lg px-3 py-2 mb-3">
            <div>
              <div className="text-sm font-medium text-gray-800 dark:text-gray-100">
                {t('moneyFlowForm.includeInBookLabel')}
              </div>
              <div className="text-xs text-gray-500">
                {t('moneyFlowForm.includeInBookHint')}
              </div>
            </div>
            <Form.Item name="includeInBook" valuePropName="checked" className="m-0">
              <Switch />
            </Form.Item>
          </div>

          {includeInBook && (
            <div className="space-y-1">
              <Divider orientation="left" plain className="my-2">
                {t('moneyFlowForm.fiscalSectionTitle')}
              </Divider>

              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name={['fiscal', 'documentType']}
                    label={t('moneyFlowForm.documentType')}
                  >
                    <Select
                      options={[
                        { value: 'factura', label: t('moneyFlowForm.docFactura') },
                        { value: 'nota_debito', label: t('moneyFlowForm.docNotaDebito') },
                        { value: 'nota_credito', label: t('moneyFlowForm.docNotaCredito') }
                      ]}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name={['fiscal', 'invoiceNumber']}
                    label={t('moneyFlowForm.invoiceNumber')}
                    rules={[
                      {
                        required: Boolean(includeInBook),
                        message: t('moneyFlowForm.invoiceNumberRequired')
                      }
                    ]}
                  >
                    <Input placeholder="00012345" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name={['fiscal', 'controlNumber']}
                    label={t('moneyFlowForm.controlNumber')}
                  >
                    <Input placeholder="00-00012345" />
                  </Form.Item>
                </Col>
                {(docType === 'nota_debito' || docType === 'nota_credito') && (
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name={['fiscal', 'affectedInvoice']}
                      label={t('moneyFlowForm.affectedInvoice')}
                    >
                      <Input placeholder="00012340" />
                    </Form.Item>
                  </Col>
                )}
              </Row>

              <Row gutter={12}>
                <Col xs={24} sm={14}>
                  <Form.Item
                    name={['fiscal', 'counterpartyName']}
                    label={t('moneyFlowForm.counterpartyName')}
                    rules={[
                      {
                        required: Boolean(includeInBook),
                        message: t('moneyFlowForm.counterpartyNameRequired')
                      }
                    ]}
                  >
                    <AutoComplete
                      options={counterpartyOptions}
                      placeholder={t('moneyFlowForm.counterpartyNamePlaceholder')}
                      filterOption={(inputValue, option) =>
                        String(option?.label || '')
                          .toLowerCase()
                          .includes(inputValue.toLowerCase())
                      }
                      onSelect={(_, option) => {
                        if (option?.rif) {
                          form.setFieldValue(['fiscal', 'counterpartyRif'], option.rif)
                        }
                      }}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={10}>
                  <Form.Item
                    name={['fiscal', 'counterpartyRif']}
                    label={t('moneyFlowForm.counterpartyRif')}
                    rules={[
                      {
                        required: Boolean(includeInBook),
                        message: t('moneyFlowForm.counterpartyRifRequired')
                      }
                    ]}
                  >
                    <Input placeholder="J-12345678-9" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={12}>
                <Col xs={12} sm={8}>
                  <Form.Item name={['fiscal', 'currency']} label={t('moneyFlowForm.currency')}>
                    <Select
                      options={[
                        { value: '$', label: 'USD ($)' },
                        { value: 'Bs', label: 'Bolívares (Bs)' },
                        { value: '€', label: 'EUR (€)' }
                      ]}
                    />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={16}>
                  <Form.Item name={['fiscal', 'rate']} label={t('moneyFlowForm.rate')}>
                    <InputNumber min={0} step={0.01} className="w-full" placeholder="0.00" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={12}>
                <Col xs={12} sm={8}>
                  <Form.Item
                    name={['fiscal', 'exemptAmount']}
                    label={t('moneyFlowForm.exemptAmount')}
                  >
                    <InputNumber
                      min={0}
                      step={0.01}
                      className="w-full"
                      onChange={recalculateTotals}
                    />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={8}>
                  <Form.Item
                    name={['fiscal', 'taxableBase']}
                    label={t('moneyFlowForm.taxableBase')}
                  >
                    <InputNumber
                      min={0}
                      step={0.01}
                      className="w-full"
                      onChange={recalculateTotals}
                    />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={8}>
                  <Form.Item name={['fiscal', 'ivaRate']} label={t('moneyFlowForm.ivaRate')}>
                    <Select
                      onChange={recalculateTotals}
                      options={[
                        { value: 16, label: '16%' },
                        { value: 8, label: '8%' },
                        { value: 0, label: '0%' }
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={12}>
                <Col xs={24} sm={8}>
                  <Form.Item name={['fiscal', 'ivaAmount']} label={t('moneyFlowForm.ivaAmount')}>
                    <InputNumber min={0} step={0.01} className="w-full" />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={8}>
                  <Form.Item
                    name={['fiscal', 'ivaRetention']}
                    label={t('moneyFlowForm.ivaRetention')}
                  >
                    <InputNumber min={0} step={0.01} className="w-full" />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={8}>
                  <Form.Item
                    name={['fiscal', 'retentionVoucher']}
                    label={t('moneyFlowForm.retentionVoucher')}
                  >
                    <Input placeholder="20261000001234" />
                  </Form.Item>
                </Col>
              </Row>
            </div>
          )}
        </Form>
      )}
    </Drawer>
  )
}

export default MoneyFlowFormDrawer
