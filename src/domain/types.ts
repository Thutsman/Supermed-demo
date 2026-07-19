export const BRANCHES = [
  { id: 'main-street', name: 'Main Street', shortName: 'Main St', address: '90 JMN Nkomo St / 8th Avenue' },
  { id: 'bradfield', name: 'Bradfield', shortName: 'Bradfield', address: 'Shop 2 Zonki Izizwe Complex' },
  { id: 'hillside', name: 'Hillside', shortName: 'Hillside', address: '2 Ashurst Road, Hillside Shopping Centre' },
  { id: 'baobab-mall', name: 'Baobab Mall', shortName: 'Baobab', address: 'Shop 1 Baobab Mall, 10th Avenue' },
] as const

export type BranchId = (typeof BRANCHES)[number]['id']

export type MedicineCategory =
  | 'OTC'
  | 'Prescription'
  | 'Baby'
  | 'Cosmetics'
  | 'Medical Equipment'
  | 'Vitamins'

export type PaymentMethod = 'cash' | 'card' | 'medical_aid'
export type TransferStatus = 'requested' | 'pending' | 'delivered'
export type PurchaseOrderStatus = 'ordered' | 'in_transit' | 'received' | 'delayed'
export type AlertSeverity = 'critical' | 'warning' | 'success' | 'info'
export type StockLevel = 'high' | 'medium' | 'low'

export interface Branch {
  id: BranchId
  name: string
  shortName: string
  address: string
  managerId: string
  phone: string
  targetDailySales: number
}

export interface Employee {
  id: string
  name: string
  role: string
  branchId: BranchId
  email: string
}

export interface Supplier {
  id: string
  name: string
  contact: string
  email: string
  phone: string
  averageDeliveryDays: number
  lateDeliveries: number
  score: number
  categories: MedicineCategory[]
}

export interface Medicine {
  id: string
  name: string
  genericName: string
  sku: string
  barcode: string
  category: MedicineCategory
  unit: string
  costPrice: number
  sellPrice: number
  reorderLevel: number
  isControlled: boolean
  requiresPrescription: boolean
}

export interface Batch {
  id: string
  medicineId: string
  branchId: BranchId
  batchNumber: string
  quantity: number
  expiryDate: string
  receivedDate: string
  supplierId: string
}

export interface Customer {
  id: string
  name: string
  phone: string
  email: string
  medicalAid?: string
  branchId: BranchId
  totalVisits: number
  lifetimeValue: number
}

export interface TransactionItem {
  medicineId: string
  quantity: number
  unitPrice: number
  costPrice: number
  isPrescription: boolean
}

export interface Transaction {
  id: string
  branchId: BranchId
  customerId: string
  employeeId: string
  timestamp: string
  paymentMethod: PaymentMethod
  items: TransactionItem[]
  subtotal: number
  vatAmount: number
  total: number
  prescriptionsFilled: number
}

export interface StockTransfer {
  id: string
  fromBranchId: BranchId
  toBranchId: BranchId
  medicineId: string
  quantity: number
  status: TransferStatus
  requestedAt: string
  updatedAt: string
  notes?: string
}

export interface PurchaseOrder {
  id: string
  supplierId: string
  branchId: BranchId
  medicineId: string
  quantity: number
  unitCost: number
  orderedAt: string
  expectedArrival: string
  status: PurchaseOrderStatus
}

export interface StockAdjustment {
  id: string
  branchId: BranchId
  medicineId: string
  quantityChange: number
  reason: 'damaged' | 'return' | 'correction' | 'expired'
  notes: string
  createdAt: string
}

export interface Alert {
  id: string
  severity: AlertSeverity
  title: string
  message: string
  branchId?: BranchId
  medicineId?: string
  createdAt: string
  read: boolean
}

export interface SupplierInvoice {
  id: string
  supplierId: string
  invoiceNumber: string
  invoiceDate: string
  totalAmount: number
  vatAmount: number
  status: 'pending' | 'posted' | 'duplicate'
  lines: SupplierInvoiceLine[]
}

export interface SupplierInvoiceLine {
  medicineId: string
  medicineName: string
  batchNumber: string
  quantity: number
  unitCost: number
  expiryDate: string
  confidence: number
}

export interface DemoData {
  version: number
  generatedAt: string
  branches: Branch[]
  employees: Employee[]
  suppliers: Supplier[]
  medicines: Medicine[]
  batches: Batch[]
  customers: Customer[]
  transactions: Transaction[]
  transfers: StockTransfer[]
  purchaseOrders: PurchaseOrder[]
  adjustments: StockAdjustment[]
  alerts: Alert[]
  invoices: SupplierInvoice[]
}

export type UserRole = 'owner' | 'branch_manager'

export interface AppPreferences {
  theme: 'light' | 'dark' | 'system'
  selectedBranchId: BranchId | 'all'
  sidebarCollapsed: boolean
  role: UserRole
}

export interface AppState {
  data: DemoData
  preferences: AppPreferences
}
