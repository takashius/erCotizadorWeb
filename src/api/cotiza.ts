import {
  useQuery,
  UseQueryResult,
  useMutation,
  UseMutationResult
} from '@tanstack/react-query'
import ERDEAxios from './ERDEAxios'
import {
  Quotation,
  QuotationDetail,
  DashboardFilters,
  DashboardResponse,
  ReportFilters,
  ReportPdfOptions,
  ReportResponse,
  FiscalBookFilters,
  FiscalBookType,
  FiscalBooksResponse
} from '../types'

const buildReportParams = (
  filters: ReportFilters,
  pdfOptions?: ReportPdfOptions
): Record<string, string> => {
  const params: Record<string, string> = {}
  if (filters.startDate) params.startDate = filters.startDate
  if (filters.endDate) params.endDate = filters.endDate
  if (filters.status && filters.status !== 'all') params.status = filters.status
  if (filters.customer && filters.customer !== 'all') params.customer = filters.customer
  if (filters.docType && filters.docType !== 'all') params.docType = filters.docType
  if (filters.paymentStatus && filters.paymentStatus !== 'all') {
    params.paymentStatus = filters.paymentStatus
  }
  if (filters.product && filters.product !== 'all') params.product = filters.product
  if (filters.ivaFilter && filters.ivaFilter !== 'all') params.ivaFilter = filters.ivaFilter
  if (filters.minAmount !== undefined && filters.minAmount !== null) {
    params.minAmount = String(filters.minAmount)
  }
  if (filters.maxAmount !== undefined && filters.maxAmount !== null) {
    params.maxAmount = String(filters.maxAmount)
  }
  if (pdfOptions) {
    params.reportType = pdfOptions.reportType
    params.language = pdfOptions.language
    params.orientation = pdfOptions.orientation
    params.includeItems = String(pdfOptions.includeItems)
    params.showLocalCurrency = String(pdfOptions.showLocalCurrency)
  }
  return params
}

export const useCotizaList = (): UseQueryResult<Quotation[], Error> => {
  return useQuery<Quotation[], Error>({
    queryKey: ['cotizaList'],
    retry: false,
    queryFn: async () => {
      const response = await ERDEAxios.get<Quotation[]>('/cotiza')
      return response.data as Quotation[]
    }
  })
}

export const useCotizaDashboard = (
  filters: DashboardFilters
): UseQueryResult<DashboardResponse, Error> => {
  return useQuery<DashboardResponse, Error>({
    queryKey: ['cotizaDashboard', filters],
    retry: false,
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (filters.startDate) params.startDate = filters.startDate
      if (filters.endDate) params.endDate = filters.endDate
      if (filters.status && filters.status !== 'all') params.status = filters.status
      if (filters.customer && filters.customer !== 'all') params.customer = filters.customer
      const response = await ERDEAxios.get<DashboardResponse>('/cotiza/dashboard', {
        params
      })
      return response.data
    }
  })
}

export const useCotizaReport = (
  filters: ReportFilters
): UseQueryResult<ReportResponse, Error> => {
  return useQuery<ReportResponse, Error>({
    queryKey: ['cotizaReport', filters],
    retry: false,
    queryFn: async () => {
      const params = buildReportParams(filters)
      const response = await ERDEAxios.get<ReportResponse>('/cotiza/reports', {
        params
      })
      return response.data
    }
  })
}

const downloadReportPDF = async ({
  filters,
  pdfOptions
}: {
  filters: ReportFilters
  pdfOptions: ReportPdfOptions
}): Promise<void> => {
  try {
    localStorage.setItem('responseType', 'blob')
    const params = buildReportParams(filters, pdfOptions)
    const response = await ERDEAxios.get('/cotiza/reports/pdf', {
      params,
      responseType: 'blob'
    })

    const today = new Date().toISOString().slice(0, 10)
    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `reporte_${pdfOptions.reportType}_${today}.pdf`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  } finally {
    localStorage.removeItem('responseType')
  }
}

export const useDownloadReportPDF = (): UseMutationResult<
  void,
  Error,
  { filters: ReportFilters; pdfOptions: ReportPdfOptions },
  unknown
> => {
  return useMutation<
    void,
    Error,
    { filters: ReportFilters; pdfOptions: ReportPdfOptions },
    unknown
  >({
    mutationFn: downloadReportPDF
  })
}

const buildFiscalBookParams = (
  filters: FiscalBookFilters,
  bookType?: FiscalBookType
): Record<string, string> => {
  const params: Record<string, string> = {}
  if (filters.month && filters.year) {
    params.month = String(filters.month)
    params.year = String(filters.year)
  } else {
    if (filters.startDate) params.startDate = filters.startDate
    if (filters.endDate) params.endDate = filters.endDate
  }
  if (filters.currencyMode) params.currencyMode = filters.currencyMode
  if (filters.includeCancelled !== undefined) {
    params.includeCancelled = String(filters.includeCancelled)
  }
  if (bookType) params.bookType = bookType
  return params
}

export const useFiscalBooks = (
  filters: FiscalBookFilters
): UseQueryResult<FiscalBooksResponse, Error> => {
  return useQuery<FiscalBooksResponse, Error>({
    queryKey: ['fiscalBooks', filters],
    retry: false,
    queryFn: async () => {
      const params = buildFiscalBookParams(filters)
      const response = await ERDEAxios.get<FiscalBooksResponse>('/cotiza/books', { params })
      return response.data
    }
  })
}

const downloadFiscalBook = async ({
  filters,
  bookType,
  format
}: {
  filters: FiscalBookFilters
  bookType: FiscalBookType
  format: 'pdf' | 'excel'
}): Promise<void> => {
  try {
    localStorage.setItem('responseType', 'blob')
    const params = buildFiscalBookParams(filters, bookType)
    const endpoint = format === 'excel' ? '/cotiza/books/excel' : '/cotiza/books/pdf'
    const response = await ERDEAxios.get(endpoint, {
      params,
      responseType: 'blob'
    })

    const periodSlug =
      filters.month && filters.year
        ? `${String(filters.month).padStart(2, '0')}_${filters.year}`
        : new Date().toISOString().slice(0, 10)
    const ext = format === 'excel' ? 'xlsx' : 'pdf'
    const mime =
      format === 'excel'
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : 'application/pdf'
    const blob = new Blob([response.data], { type: mime })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `libro_${bookType}_${periodSlug}.${ext}`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  } finally {
    localStorage.removeItem('responseType')
  }
}

export const useDownloadFiscalBook = (): UseMutationResult<
  void,
  Error,
  { filters: FiscalBookFilters; bookType: FiscalBookType; format: 'pdf' | 'excel' },
  unknown
> => {
  return useMutation<
    void,
    Error,
    { filters: FiscalBookFilters; bookType: FiscalBookType; format: 'pdf' | 'excel' },
    unknown
  >({
    mutationFn: downloadFiscalBook
  })
}

export const useCotizaDetail = (
  id: string
): UseQueryResult<QuotationDetail, Error> => {
  return useQuery<QuotationDetail, Error>({
    queryKey: ['cotizaDetail', id],
    retry: false,
    queryFn: async () => {
      const response = await ERDEAxios.get<QuotationDetail>(`/cotiza/${id}`)
      return response.data as QuotationDetail
    }
  })
}

const downloadPDF = async ({
  id,
  number,
  type
}: {
  id: string
  number: string
  type: string
}) => {
  try {
    localStorage.setItem('responseType', 'blob')

    let endpoint = ''
    switch (type) {
      case 'factura':
        endpoint = `/cotiza/pdf/${id}`
        break
      case 'forma-libre':
        endpoint = `/cotiza/pdflibre/${id}`
        break
      case 'presupuesto':
        endpoint = `/cotiza/pdf/presupuesto/${id}`
        break
    }
    const response = await ERDEAxios.get(endpoint, {
      responseType: 'blob'
    })

    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `cotiza_${number}_${type}.pdf`)
    document.body.appendChild(link)
    link.click()
    link.remove()
  } catch (error) {
    console.error('Error descargando el PDF:', error)
  } finally {
    localStorage.removeItem('responseType')
  }
}

export const useDownloadPDF = (): UseMutationResult<
  void,
  Error,
  { id: string; number: string; type: string },
  unknown
> => {
  return useMutation<
    void,
    Error,
    { id: string; number: string; type: string },
    unknown
  >({
    mutationFn: downloadPDF
  })
}

const createQuotation = async (newQuotation: {
  title: string
  description: string
  number: number
  date: string
  customer: string
}) => {
  const response = await ERDEAxios.post('/cotiza', newQuotation)
  return response.data
}

export const useCreateQuotation = (): UseMutationResult<
  QuotationDetail,
  Error,
  {
    title: string
    description: string
    number: number
    date: string
    customer: string
  },
  unknown
> => {
  return useMutation<
    QuotationDetail,
    Error,
    {
      title: string
      description: string
      number: number
      date: string
      customer: string
    },
    unknown
  >({
    mutationFn: createQuotation
  })
}

const updateQuotation = async (updatedQuotation: {
  id: string
  title: string
  description: string
  number: number
  date: string
  customer: string
  rate?: number
}) => {
  const response = await ERDEAxios.patch(`/cotiza`, updatedQuotation)
  return response.data
}

export const useUpdateQuotation = (): UseMutationResult<
  QuotationDetail,
  Error,
  {
    id: string
    title: string
    description: string
    number: number
    date: string
    customer: string
    rate?: number
  },
  unknown
> => {
  return useMutation<
    QuotationDetail,
    Error,
    {
      id: string
      title: string
      description: string
      number: number
      date: string
      customer: string
      rate?: number
    },
    unknown
  >({
    mutationFn: updateQuotation
  })
}

const addProductToQuotation = async (productDetails: {
  id: string
  master: string
  price: number
  amount: number
}) => {
  const response = await ERDEAxios.post('/cotiza/product', productDetails)
  return response.data
}

export const useAddProductToQuotation = (): UseMutationResult<
  QuotationDetail,
  Error,
  { id: string; master: string; price: number; amount: number },
  unknown
> => {
  return useMutation<
    QuotationDetail,
    Error,
    { id: string; master: string; price: number; amount: number },
    unknown
  >({
    mutationFn: addProductToQuotation
  })
}

const updateProductInQuotation = async (productDetails: {
  idProduct: string
  price: number
  amount: number
  iva: boolean
  id: string
}) => {
  const response = await ERDEAxios.patch('/cotiza/product', productDetails)
  return response.data
}

export const useUpdateProductInQuotation = (): UseMutationResult<
  QuotationDetail,
  Error,
  {
    idProduct: string
    price: number
    amount: number
    iva: boolean
    id: string
  },
  unknown
> => {
  return useMutation<
    QuotationDetail,
    Error,
    {
      idProduct: string
      price: number
      amount: number
      iva: boolean
      id: string
    },
    unknown
  >({
    mutationFn: updateProductInQuotation
  })
}

const deleteProductFromQuotation = async (productDetails: {
  id: string
  idParent: string
}) => {
  const response = await ERDEAxios.delete('/cotiza/product', {
    data: productDetails
  })
  return response.data
}

export const useDeleteProductFromQuotation = (): UseMutationResult<
  QuotationDetail,
  Error,
  { id: string; idParent: string },
  unknown
> => {
  return useMutation<
    QuotationDetail,
    Error,
    { id: string; idParent: string },
    unknown
  >({
    mutationFn: deleteProductFromQuotation
  })
}

const updateRate = async (rateDetails: { id: string }) => {
  const response = await ERDEAxios.patch('/cotiza/updateRate', rateDetails)
  return response.data
}

export const useUpdateRate = (): UseMutationResult<
  QuotationDetail,
  Error,
  { id: string },
  unknown
> => {
  return useMutation<QuotationDetail, Error, { id: string }, unknown>({
    mutationFn: updateRate
  })
}

const sendQuotationByEmail = async (id: string) => {
  const response = await ERDEAxios.get(`/cotiza/send/${id}`)
  return response.data
}

export const useSendQuotationByEmail = (): UseMutationResult<
  QuotationDetail,
  Error,
  string,
  unknown
> => {
  return useMutation<QuotationDetail, Error, string, unknown>({
    mutationFn: sendQuotationByEmail
  })
}

const deleteQuotation = async (id: string) => {
  const response = await ERDEAxios.delete(`/cotiza/${id}`)
  return response.data
}

export const useDeleteQuotation = (): UseMutationResult<
  QuotationDetail,
  Error,
  string,
  unknown
> => {
  return useMutation<QuotationDetail, Error, string, unknown>({
    mutationFn: deleteQuotation
  })
}
