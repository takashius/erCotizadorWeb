export interface Created {
  user: string
  date: string
}

export interface CreatedExtend {
  user: User
  date: string
}

export interface Customer {
  _id: string
  name: string
  lastname: string
}

export interface Quotation {
  created: Created
  _id: string
  title: string
  description: string
  status: string
  number: number
  sequence: number
  amount: number
  date: string
  company: string
  customer: Customer
  rate: number
  discount: number
  typeDiscount: string
}

export interface User {
  _id: string
  name: string
  lastname: string
}

export interface Address {
  title: string
  city: string
  line1: string
  line2?: string
  zip: string
  default: boolean
  _id: string
}

export interface Product {
  master: string
  name: string
  description: string
  price: number
  amount: number
  iva: boolean
  _id: string
}

export interface CustomerDetail {
  _id: string
  title: string
  name: string
  lastname: string
  rif: string
  email: string
  phone: string
  addresses: Address[]
}

export interface QuotationDetail {
  created: {
    user: User
    date: string
  }
  _id: string
  title: string
  description: string
  status: string
  number: number
  sequence: number
  amount: number
  date: string
  company: Company
  customer: CustomerDetail
  rate: number
  discount: number
  typeDiscount: string
  products: Product[]
  totalIva: number
  total: number
}

export interface Client {
  created: CreatedExtend
  _id: string
  title: string
  name: string
  lastname: string
  rif: string
  email: string
  company: string
  addresses: Address[]
  active: boolean
}

export interface ClientForm {
  title: string
  name: string
  lastname: string
  rif: string
  email: string
  phone: string
  address: {
    title: string
    city: string
    line1: string
    line2?: string
    zip: string
  }
}

export interface Account {
  address?: string | undefined
  bio: string | undefined
  _id?: string
  name: string | undefined
  lastName: string | undefined
  photo?: string
  banner?: string
  phone: string | undefined
  email?: string
  date?: string
  companys?: CompanyAccount[]
  role?: Role[]
}

export interface LoginResponse {
  _id: string
  name: string
  lastName: string
  photo: string
  email: string
  date: string
  token: string
}

export interface ClientListResponse {
  results: Client[]
  totalCustomers: number
  totalPages: number
  currentPage: number
  next: string | null
}

export interface EditClientForm {
  id: string
  title: string
  name: string
  lastname: string
  rif: string
  email: string
  phone: string
}

export interface AddressForm {
  id: string
  _id?: string
  idAddress?: string
  title: string
  city: string
  line1: string
  line2: string
  zip: string
  default?: boolean
}

export interface Product {
  _id?: string
  id?: string
  name: string
  price: number
  iva: boolean
}

export interface ProductListResponse {
  results: Product[]
  totalProducts: number
  totalPages: number
  currentPage: number
  next: string | null
}

export interface Company {
  _id?: string
  id?: string
  name?: string
  description?: string
  email?: string
  phone?: string
  rif?: string
  address?: string
  banner?: string
  currencySymbol?: string
  currencyRate?: string
  iva?: number
  logo?: string
  logoAlpha?: string
  configMail?: ConfigMail
  colors?: Colors
  configPdf?: ConfigPDF
  pdf?: ConfigPDF
  correlatives?: Correlative
}

export interface ConfigMail {
  colors: Colors
  textBody: string
}

export interface Colors {
  id?: string
  background: string
  primary: string
  secundary: string
  title: string
}

export interface ConfigPDF {
  id?: string
  logo: Logo
  logoAlpha: Logo
  language?: 'en' | 'es'
  footer?: FooterPdf
}

export interface FooterPdf {
  show: boolean
  text: string
}

export interface Correlative {
  manageInvoiceCorrelative: boolean
  invoice: number
}

// Tipos necesarios para moneyFlow
export interface MoneyFlowFiscal {
  documentType?: 'factura' | 'nota_debito' | 'nota_credito'
  invoiceNumber?: string
  controlNumber?: string
  affectedInvoice?: string
  counterpartyName?: string
  counterpartyRif?: string
  exemptAmount?: number
  taxableBase?: number
  ivaRate?: number
  ivaAmount?: number
  ivaRetention?: number
  retentionVoucher?: string
  rate?: number
  currency?: '$' | 'Bs' | '€'
}

export interface MoneyFlow {
  created: CreatedExtend
  _id: string
  title: string
  amount: number
  type: 'income' | 'expense'
  category: MoneyFlowCategory
  company: string
  cotiza?: {
    _id: string
    title: string
    number: number
    sequence: number
  } | string
  date?: string
  includeInBook?: boolean
  fiscal?: MoneyFlowFiscal
}

export interface MoneyFlowCategory {
  _id?: string
  name: string
}

export interface NewMoneyFlow {
  title: string
  amount: number
  type: 'income' | 'expense'
  category: string
  cotiza?: string
  date?: string
  includeInBook?: boolean
  fiscal?: MoneyFlowFiscal
}

export interface UpdateMoneyFlow extends NewMoneyFlow {
  id: string
}

export interface MoneyFlowFilters {
  startDate?: string
  endDate?: string
  type?: 'all' | 'income' | 'expense'
  category?: string
  onlyFiscal?: boolean
  search?: string
}

export interface CounterpartyOption {
  name: string
  rif: string
}

export interface DashboardFilters {
  startDate?: string
  endDate?: string
  status?: string
  customer?: string
}

export interface DashboardStatusBucket {
  status: 'open' | 'close' | 'done' | 'cancelled'
  count: number
  subtotal: number
  totalIva: number
  total: number
  percentage: number
}

export interface DashboardMonthlyPoint {
  month: string
  count: number
  invoicedCount: number
  subtotal: number
  totalIva: number
  total: number
  income: number
  expense: number
  netFlow: number
  avgRate: number
}

export interface DashboardTopCustomer {
  _id: string
  title: string
  name: string
  lastname: string
  rif: string
  email: string
  count: number
  subtotal: number
  totalIva: number
  total: number
  collected: number
  pending: number
  lastDate: string
}

export interface DashboardTopProduct {
  masterId: string | null
  name: string
  quantitySold: number
  occurrences: number
  revenue: number
  avgPrice: number
  withIva: boolean
}

export interface DashboardCategoryFlow {
  category: string
  type: 'income' | 'expense'
  amount: number
  count: number
}

export interface DashboardQuotationRow {
  _id: string
  title: string
  status: 'open' | 'close' | 'done' | 'cancelled'
  number: number
  sequence: number
  date: string
  isoDate: string
  rate: number
  discount: number
  typeDiscount: 'percentage' | 'fixed'
  discountAmount: number
  subtotal: number
  taxableBase: number
  exemptBase: number
  totalIva: number
  grandTotal: number
  totalLocal: number
  collected: number
  expenses: number
  pendingBalance: number
  netProfit: number
  paymentStatus: 'paid' | 'partial' | 'unpaid'
  productsCount: number
  itemsQuantity: number
  customer: {
    _id: string
    title: string
    name: string
    lastname: string
    rif: string
  } | null
  createdBy: string
}

export interface DashboardCustomerOption {
  _id: string
  title: string
  name: string
  lastname: string
}

export interface DashboardResponse {
  company: {
    name: string
    currencySymbol: string
    currencyRate: string
    iva: number
    correlatives: {
      manageInvoiceCorrelative: boolean
      invoice: number
    }
  }
  summary: {
    totalQuotations: number
    invoicedCount: number
    openCount: number
    closeCount: number
    doneCount: number
    cancelledCount: number
    conversionRate: number
    subtotalAmount: number
    taxableBase: number
    exemptBase: number
    totalIva: number
    totalDiscounts: number
    totalQuoted: number
    totalInvoicedAmount: number
    averageTicket: number
    averageRate: number
    latestRate: number
    totalProductsSold: number
    uniqueCustomers: number
    collection: {
      totalIncome: number
      totalExpense: number
      netCashFlow: number
      linkedIncome: number
      linkedExpense: number
      pendingCollection: number
      collectionRate: number
    }
  }
  byStatus: DashboardStatusBucket[]
  monthlyTrend: DashboardMonthlyPoint[]
  topCustomers: DashboardTopCustomer[]
  topProducts: DashboardTopProduct[]
  moneyFlowByCategory: DashboardCategoryFlow[]
  quotations: DashboardQuotationRow[]
  customersList: DashboardCustomerOption[]
}

export type ReportType =
  | 'general'
  | 'fiscal'
  | 'receivables'
  | 'byCustomer'
  | 'byProduct'
  | 'cashflow'

export interface ReportFilters {
  startDate?: string
  endDate?: string
  status?: string
  customer?: string
  docType?: 'all' | 'invoiced' | 'quotesOnly'
  paymentStatus?: 'all' | 'paid' | 'partial' | 'unpaid'
  product?: string
  ivaFilter?: 'all' | 'withIva' | 'exemptOnly'
  minAmount?: number
  maxAmount?: number
}

export interface ReportPdfOptions {
  reportType: ReportType
  language: 'es' | 'en'
  orientation: 'landscape' | 'portrait'
  includeItems: boolean
  showLocalCurrency: boolean
}

export interface ReportQuotationProduct {
  name: string
  price: number
  amount: number
  iva: boolean
}

export interface ReportQuotationRow extends DashboardQuotationRow {
  daysSinceIssue: number
  products: ReportQuotationProduct[]
}

export interface ReportCustomerRow {
  _id: string
  title: string
  name: string
  lastname: string
  rif: string
  email: string
  count: number
  subtotal: number
  totalIva: number
  total: number
  collected: number
  pending: number
  share: number
}

export interface ReportProductRow extends DashboardTopProduct {
  share: number
}

export interface ReportAgingBucket {
  count: number
  amount: number
}

export interface ReportResponse {
  company: {
    name: string
    rif: string
    address: string
    phone: string
    email: string
    logo: string
    currencySymbol: string
    currencyRate: string
    iva: number
    pdfLanguage: 'es' | 'en'
  }
  appliedFilters: {
    startDate: string | null
    endDate: string | null
    status: string
    customer: string
    customerName: string | null
    docType: string
    paymentStatus: string
    product: string
    productName: string | null
    ivaFilter: string
    minAmount: number | null
    maxAmount: number | null
  }
  summary: {
    totalQuotations: number
    invoicedCount: number
    subtotalAmount: number
    taxableBase: number
    exemptBase: number
    totalIva: number
    totalDiscounts: number
    totalQuoted: number
    averageRate: number
    collection: {
      linkedIncome: number
      linkedExpense: number
      pendingCollection: number
      netMargin: number
      collectionRate: number
    }
  }
  agingBuckets: {
    b0_30: ReportAgingBucket
    b31_60: ReportAgingBucket
    b61_90: ReportAgingBucket
    b90plus: ReportAgingBucket
  }
  quotations: ReportQuotationRow[]
  receivables: ReportQuotationRow[]
  byCustomer: ReportCustomerRow[]
  byProduct: ReportProductRow[]
  customersList: DashboardCustomerOption[]
  productsList: Array<{ _id: string; name: string }>
}

export type FiscalBookType = 'sales' | 'purchases' | 'both'

export interface FiscalBookFilters {
  month?: number
  year?: number
  startDate?: string
  endDate?: string
  currencyMode?: 'base' | 'Bs'
  includeCancelled?: boolean
}

export interface FiscalBookEntry {
  operationNumber: number
  source: 'cotiza' | 'moneyFlow'
  sourceId: string
  date: string
  rif: string
  counterpartyName: string
  documentType: 'factura' | 'nota_debito' | 'nota_credito' | 'anulada'
  invoiceNumber: string
  controlNumber: string
  affectedInvoice: string
  totalWithIva: number
  exemptAmount: number
  taxableBase: number
  ivaRate: number
  ivaAmount: number
  ivaRetention: number
  retentionVoucher: string
  rate: number
}

export interface FiscalBookTotals {
  totalWithIva: number
  exemptAmount: number
  taxableBase: number
  ivaAmount: number
  ivaRetention: number
}

export interface FiscalBooksResponse {
  company: {
    name: string
    rif: string
    address: string
    phone: string
    email: string
    logo: string
    iva: number
    currencySymbol: string
  }
  period: {
    label: string
    startDate: string | null
    endDate: string | null
  }
  displayCurrency: string
  currencyMode: 'base' | 'Bs'
  missingRateCount: number
  sales: {
    rows: FiscalBookEntry[]
    totals: FiscalBookTotals
  }
  purchases: {
    rows: FiscalBookEntry[]
    totals: FiscalBookTotals
  }
  fiscalSummary: {
    debitFiscal: number
    creditFiscal: number
    salesRetention: number
    purchasesRetention: number
    netVatPayable: number
  }
}
