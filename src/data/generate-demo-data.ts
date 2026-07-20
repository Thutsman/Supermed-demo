import { BRANCHES, type Alert, type AppState, type Batch, type Branch, type Customer, type DemoData, type Employee, type Medicine, type MedicineCategory, type PurchaseOrder, type StockAdjustment, type StockTransfer, type Supplier, type SupplierInvoice, type Transaction } from '@/domain/types'
import { addDays, createSeededRandom, pick, randomFloat, randomInt, toIso, uniqueId } from '@/lib/random'

const DEMO_VERSION = 2
const SEED = 20260719

const MEDICINE_NAMES = [
  'Panado', 'Amoxicillin', 'Voltaren', 'Paracetamol', 'Vitamin C', 'Ibuprofen', 'Augmentin',
  'Metformin', 'Amlodipine', 'Losartan', 'Omeprazole', 'Azithromycin', 'Cetirizine', 'Loratadine',
  'Salbutamol Inhaler', 'Insulin Glargine', 'Warfarin', 'Atorvastatin', 'Simvastatin', 'Aspirin',
  'Co-Amoxiclav', 'Doxycycline', 'Ciprofloxacin', 'Fluconazole', 'Prednisone', 'Hydrocortisone Cream',
  'Betadine', 'Dettol Antiseptic', 'Folic Acid', 'Calcium + D3', 'Omega 3', 'Multivitamin Adult',
  'Prenatal Vitamins', 'Baby Nappy Rash Cream', 'Infant Paracetamol', 'Rehydration Salts', 'ORS Sachets',
  'Glucose Monitor Strips', 'Blood Pressure Cuff', 'Digital Thermometer', 'Face Mask Box', 'Hand Sanitizer',
  'Sunscreen SPF50', 'Moisturizing Lotion', 'Anti-Dandruff Shampoo', 'Antacid Tablets', 'Loperamide',
  'ORS Pediatric', 'Zinc Tablets', 'Iron Supplement', 'Magnesium Citrate', 'Probiotic Capsules',
  'Eye Drops Lubricant', 'Chloramphenicol Eye Ointment', 'Clotrimazole Cream', 'Miconazole Gel',
  'Hydrogen Peroxide', 'Bandage Roll', 'Elastic Plaster', 'Surgical Gloves', 'Cotton Wool',
  'Pregnancy Test Kit', 'HIV Self Test', 'Malaria Rapid Test', 'Glucose Test Strips', 'Nebulizer Solution',
  'Ventolin Nebules', 'Budesonide Inhaler', 'Montelukast', 'Levothyroxine', 'Metoprolol', 'Bisoprolol',
  'Enalapril', 'Hydrochlorothiazide', 'Glibenclamide', 'Gliclazide', 'Sitagliptin', 'Insulin Aspart',
  'Tramadol', 'Codeine Phosphate', 'Morphine SR', 'Diazepam', 'Clonazepam', 'Sertraline', 'Fluoxetine',
  'Amitriptyline', 'Risperidone', 'Olanzapine', 'Allopurinol', 'Colchicine', 'Methotrexate',
  'Tamoxifen', 'Finasteride', 'Tamsulosin', 'Sildenafil', 'Tadalafil', 'Orlistat', 'Liraglutide',
  'Melatonin', 'Diphenhydramine', 'Promethazine', 'Domperidone', 'Metoclopramide', 'Lansoprazole',
  'Esomeprazole', 'Ranitidine', 'Sucralfate', 'Lactulose', 'Bisacodyl', 'Senokot', 'Movicol',
  'Chlorpheniramine', 'Phenylephrine', 'Guaifenesin', 'Dextromethorphan', 'Benzyl Benzoate Lotion',
  'Permethrin Cream', 'Albendazole', 'Mebendazole', 'Praziquantel', 'Artemether Lumefantrine',
  'Quinine Sulphate', 'Chloroquine', 'Coartem Pediatric', 'Ceftriaxone Injection', 'Gentamicin Injection',
  'Normal Saline 500ml', 'Ringers Lactate', 'Dextrose 5%', 'Adrenaline Ampoule', 'Atropine Injection',
  'Hydralazine', 'Nifedipine', 'Labetalol', 'Magnesium Sulphate', 'Oxytocin Injection', 'Misoprostol',
  'Ferrous Sulphate', 'Vitamin B Complex', 'Vitamin B12 Injection', 'Thiamine', 'Potassium Chloride',
  'Sodium Bicarbonate', 'Activated Charcoal', 'Naloxone', 'Flumazenil', 'Acetylcysteine', 'Saline Nasal Spray',
  'Beclomethasone Nasal', 'Fluticasone Nasal', 'Hydrocortisone Injection', 'Dexamethasone', 'Prednisolone',
  'Methylprednisolone', 'Triamcinolone Cream', 'Mupirocin Ointment', 'Fusidic Acid Cream', 'Silver Sulphadiazine',
  'Burn Gel Dressing', 'Wound Spray', 'Antiseptic Wipes', 'Alcohol Swabs', 'Insulin Syringes', 'Lancets Box',
  'Sharps Container', 'Compression Stockings', 'Crutches Pair', 'Walker Frame', 'Wheelchair Cushion',
  'Pulse Oximeter', 'Nebulizer Machine', 'Hot Water Bottle', 'Ice Pack Reusable', 'First Aid Kit',
]

const SUPPLIER_NAMES = [
  'MedSupply Zimbabwe', 'PharmaLink Africa', 'HealthCore Distributors', 'Zenith Medical', 'CarePlus Wholesale',
  'Global Pharma Imports', 'Safemed Logistics', 'PrimeRx Suppliers', 'BioHealth Trading', 'NovaMed Distribution',
  'TrustPharm Supplies', 'Elite Healthcare', 'Summit Pharmaceuticals', 'BlueCross Medical', 'GreenLeaf Pharma',
  'Metro Drug Wholesalers', 'Continental Health', 'Apex Medical', 'Unity Pharmaceuticals', 'BrightMed Imports',
  'Horizon Healthcare', 'MediTrust Africa', 'PharmaDirect', 'Wellness Wholesale', 'CoreMed Distribution',
  'National Drug Company', 'Allied Pharma', 'Sterling Medical', 'VitalCare Supplies', 'Regent Pharmaceuticals',
]

const FIRST_NAMES = ['Tendai', 'Rudo', 'Kuda', 'Tatenda', 'Nyasha', 'Farai', 'Tinashe', 'Chipo', 'Brian', 'Sarah', 'John', 'Grace', 'Michael', 'Patience', 'David', 'Linda', 'Peter', 'Mercy', 'James', 'Faith']
const LAST_NAMES = ['Moyo', 'Ncube', 'Dube', 'Sibanda', 'Ndlovu', 'Chikwanha', 'Mutasa', 'Gumbo', 'Makoni', 'Chirwa', 'Banda', 'Phiri', 'Tembo', 'Zulu', 'Khumalo']

const CATEGORIES: MedicineCategory[] = ['OTC', 'Prescription', 'Baby', 'Cosmetics', 'Medical Equipment', 'Vitamins']

function categoryForMedicine(name: string, random: () => number): MedicineCategory {
  const lower = name.toLowerCase()
  if (lower.includes('baby') || lower.includes('infant') || lower.includes('prenatal') || lower.includes('pediatric')) return 'Baby'
  if (lower.includes('vitamin') || lower.includes('omega') || lower.includes('folic') || lower.includes('iron') || lower.includes('calcium') || lower.includes('probiotic') || lower.includes('zinc')) return 'Vitamins'
  if (lower.includes('cream') || lower.includes('lotion') || lower.includes('shampoo') || lower.includes('sunscreen') || lower.includes('moistur')) return 'Cosmetics'
  if (lower.includes('monitor') || lower.includes('thermometer') || lower.includes('wheelchair') || lower.includes('nebulizer') || lower.includes('crutches') || lower.includes('oximeter') || lower.includes('strips') || lower.includes('kit') || lower.includes('machine') || lower.includes('container')) return 'Medical Equipment'
  if (['morphine', 'tramadol', 'codeine', 'diazepam', 'clonazepam', 'warfarin', 'insulin', 'amoxicillin', 'augmentin', 'atorvastatin', 'metformin', 'amlodipine', 'losartan', 'sertraline', 'fluoxetine', 'methotrexate', 'tamoxifen', 'liraglutide', 'prednisone', 'ceftriaxone'].some((term) => lower.includes(term))) return 'Prescription'
  if (random() > 0.55) return 'OTC'
  return pick(random, CATEGORIES)
}

function buildBranches(): Branch[] {
  return BRANCHES.map((branch, index) => ({
    ...branch,
    managerId: uniqueId('emp', index + 1),
    phone: `+263 77 ${100 + index}${200 + index}${300 + index}${400 + index}`,
    targetDailySales: [16500, 14200, 13800, 15100][index]!,
  }))
}

function buildEmployees(branches: Branch[], random: () => number): Employee[] {
  const roles = ['Pharmacist', 'Dispenser', 'Cashier', 'Store Manager', 'Inventory Clerk']
  return Array.from({ length: 20 }, (_, index) => {
    const branch = branches[index % branches.length]!
    return {
      id: uniqueId('emp', index + 1),
      name: `${pick(random, FIRST_NAMES)} ${pick(random, LAST_NAMES)}`,
      role: index < 4 ? 'Store Manager' : pick(random, roles),
      branchId: branch.id,
      email: `staff${index + 1}@supermed.co.zw`,
    }
  })
}

function buildSuppliers(random: () => number): Supplier[] {
  return SUPPLIER_NAMES.map((name, index) => ({
    id: uniqueId('sup', index + 1),
    name,
    contact: `${pick(random, FIRST_NAMES)} ${pick(random, LAST_NAMES)}`,
    email: `${name.split(' ')[0]!.toLowerCase()}@supplier.co.zw`,
    phone: `+263 24 ${200 + index}${100 + index}`,
    averageDeliveryDays: randomInt(random, 2, 9),
    lateDeliveries: randomInt(random, 0, 12),
    score: randomInt(random, 72, 99),
    categories: Array.from(new Set(Array.from({ length: 3 }, () => pick(random, CATEGORIES)))),
  }))
}

function buildMedicines(random: () => number): Medicine[] {
  return MEDICINE_NAMES.slice(0, 150).map((name, index) => {
    const category = categoryForMedicine(name, random)
    const cost = randomFloat(random, 0.8, 85)
    const markup = category === 'Prescription' ? randomFloat(random, 1.18, 1.42) : randomFloat(random, 1.25, 1.65)
    const controlled = ['morphine', 'tramadol', 'codeine', 'diazepam', 'clonazepam'].some((term) => name.toLowerCase().includes(term))
    return {
      id: uniqueId('med', index + 1),
      name,
      genericName: name.split(' ')[0]!,
      sku: `SM-${(index + 1).toString().padStart(4, '0')}`,
      barcode: `${620000000000 + index}`,
      category,
      unit: category === 'Medical Equipment' ? 'unit' : category === 'Baby' ? 'pack' : 'box',
      costPrice: Number(cost.toFixed(2)),
      sellPrice: Number((cost * markup).toFixed(2)),
      reorderLevel: randomInt(random, 8, 35),
      isControlled: controlled,
      requiresPrescription: category === 'Prescription' || controlled,
    }
  })
}

function buildCustomers(branches: Branch[], random: () => number): Customer[] {
  return Array.from({ length: 200 }, (_, index) => {
    const branch = branches[index % branches.length]!
    const visits = randomInt(random, 1, 28)
    return {
      id: uniqueId('cus', index + 1),
      name: `${pick(random, FIRST_NAMES)} ${pick(random, LAST_NAMES)}`,
      phone: `+263 77 ${randomInt(random, 100, 999)}${randomInt(random, 100, 999)}`,
      email: `customer${index + 1}@email.com`,
      medicalAid: random() > 0.55 ? pick(random, ['CIMAS', 'PSMAS', 'First Mutual', 'Econet Health']) : undefined,
      branchId: branch.id,
      totalVisits: visits,
      lifetimeValue: randomFloat(random, 45, 2400),
    }
  })
}

function buildBatches(medicines: Medicine[], branches: Branch[], suppliers: Supplier[], random: () => number, anchor: Date): Batch[] {
  const now = anchor
  const batches: Batch[] = []
  let counter = 1

  for (const medicine of medicines) {
    for (const branch of branches) {
      const batchCount = random() > 0.82 ? 2 : 1
      for (let batchIndex = 0; batchIndex < batchCount; batchIndex += 1) {
        const expiryDays = randomInt(random, 15, 540)
        const quantity = randomInt(random, 0, 180)
        batches.push({
          id: uniqueId('bat', counter++),
          medicineId: medicine.id,
          branchId: branch.id,
          batchNumber: `BN-${medicine.sku.slice(-4)}-${batchIndex + 1}`,
          quantity,
          expiryDate: toIso(addDays(now, expiryDays)),
          receivedDate: toIso(addDays(now, -randomInt(random, 5, 120))),
          supplierId: pick(random, suppliers).id,
        })
      }
    }
  }

  return batches
}

function buildTransactions(
  medicines: Medicine[],
  branches: Branch[],
  customers: Customer[],
  employees: Employee[],
  random: () => number,
  anchor: Date,
): Transaction[] {
  const now = anchor
  const transactions: Transaction[] = []

  for (let index = 0; index < 2000; index += 1) {
    const branch = branches[index % branches.length]!
    const branchEmployees = employees.filter((employee) => employee.branchId === branch.id)
    const employee = pick(random, branchEmployees.length ? branchEmployees : employees)
    const customer = pick(random, customers)
    const daysAgo = randomInt(random, 0, 120)
    const hour = randomInt(random, 7, 20)
    const minute = randomInt(random, 0, 59)
    const timestamp = new Date(now)
    timestamp.setDate(timestamp.getDate() - daysAgo)
    timestamp.setHours(hour, minute, 0, 0)

    const itemCount = randomInt(random, 1, 5)
    const items = Array.from({ length: itemCount }, () => {
      const medicine = pick(random, medicines)
      const quantity = randomInt(random, 1, 4)
      return {
        medicineId: medicine.id,
        quantity,
        unitPrice: medicine.sellPrice,
        costPrice: medicine.costPrice,
        isPrescription: medicine.requiresPrescription && random() > 0.35,
      }
    })

    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const vatAmount = Number((subtotal * 0.15).toFixed(2))
    const total = Number((subtotal + vatAmount).toFixed(2))
    const prescriptionsFilled = items.filter((item) => item.isPrescription).reduce((sum, item) => sum + item.quantity, 0)

    transactions.push({
      id: uniqueId('txn', index + 1),
      branchId: branch.id,
      customerId: customer.id,
      employeeId: employee.id,
      timestamp: timestamp.toISOString(),
      paymentMethod: pick(random, ['cash', 'card', 'medical_aid'] as const),
      items,
      subtotal,
      vatAmount,
      total,
      prescriptionsFilled,
    })
  }

  return transactions.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

function buildTransfers(medicines: Medicine[], branches: Branch[], random: () => number, anchor: Date): StockTransfer[] {
  const statuses = ['requested', 'pending', 'delivered'] as const
  return Array.from({ length: 24 }, (_, index) => {
    const from = branches[index % branches.length]!
    const to = branches[(index + 1) % branches.length]!
    const requestedAt = addDays(anchor, -randomInt(random, 0, 14))
    return {
      id: uniqueId('trf', index + 1),
      fromBranchId: from.id,
      toBranchId: to.id,
      medicineId: pick(random, medicines).id,
      quantity: randomInt(random, 5, 40),
      status: pick(random, statuses),
      requestedAt: requestedAt.toISOString(),
      updatedAt: addDays(requestedAt, randomInt(random, 0, 3)).toISOString(),
      notes: 'Inter-branch replenishment',
    }
  })
}

function buildPurchaseOrders(medicines: Medicine[], branches: Branch[], suppliers: Supplier[], random: () => number, anchor: Date): PurchaseOrder[] {
  const statuses = ['ordered', 'in_transit', 'received', 'delayed'] as const
  return Array.from({ length: 40 }, (_, index) => {
    const medicine = medicines[index % medicines.length]!
    const orderedAt = addDays(anchor, -randomInt(random, 1, 20))
    const expected = addDays(orderedAt, randomInt(random, 2, 10))
    return {
      id: uniqueId('po', index + 1),
      supplierId: pick(random, suppliers).id,
      branchId: branches[index % branches.length]!.id,
      medicineId: medicine.id,
      quantity: randomInt(random, 20, 200),
      unitCost: medicine.costPrice,
      orderedAt: orderedAt.toISOString(),
      expectedArrival: expected.toISOString(),
      status: pick(random, statuses),
    }
  })
}

function buildAdjustments(medicines: Medicine[], branches: Branch[], random: () => number, anchor: Date): StockAdjustment[] {
  const reasons = ['damaged', 'return', 'correction', 'expired'] as const
  return Array.from({ length: 18 }, (_, index) => ({
    id: uniqueId('adj', index + 1),
    branchId: branches[index % branches.length]!.id,
    medicineId: pick(random, medicines).id,
    quantityChange: -randomInt(random, 1, 12),
    reason: pick(random, reasons),
    notes: 'Recorded stock adjustment',
    createdAt: addDays(anchor, -randomInt(random, 0, 30)).toISOString(),
  }))
}

function atTime(anchor: Date, hours: number, minutes: number): Date {
  const result = new Date(anchor)
  result.setHours(hours, minutes, 0, 0)
  return result
}

function buildAlerts(medicines: Medicine[], branches: Branch[], batches: Batch[], anchor: Date): Alert[] {
  const lowStockMedicines = medicines.filter((medicine) => {
    const total = batches.filter((batch) => batch.medicineId === medicine.id).reduce((sum, batch) => sum + batch.quantity, 0)
    return total <= medicine.reorderLevel
  })

  const expiringSoon = batches.filter((batch) => {
    const days = Math.ceil((new Date(batch.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    return days <= 60 && days > 0
  })

  const alerts: Alert[] = [
    {
      id: 'alert-001',
      severity: 'critical',
      title: `${lowStockMedicines[0]?.name ?? 'Panado'} out of stock`,
      message: 'Immediate reorder required to avoid lost sales.',
      branchId: 'main-street',
      medicineId: lowStockMedicines[0]?.id,
      createdAt: atTime(anchor, 7, 45).toISOString(),
      read: false,
    },
    {
      id: 'alert-002',
      severity: 'warning',
      title: `${Math.min(expiringSoon.length, 12)} medicines expire this month`,
      message: 'Review expiry report and initiate markdown or returns.',
      createdAt: atTime(anchor, 7, 30).toISOString(),
      read: false,
    },
    {
      id: 'alert-003',
      severity: 'success',
      title: 'Hillside exceeded target',
      message: 'Branch surpassed daily sales target by 8%.',
      branchId: 'hillside',
      createdAt: atTime(anchor, 6, 50).toISOString(),
      read: false,
    },
    {
      id: 'alert-004',
      severity: 'info',
      title: 'Supplier order received',
      message: 'MedSupply Zimbabwe delivery posted to Main Street inventory.',
      branchId: 'main-street',
      createdAt: atTime(anchor, 6, 15).toISOString(),
      read: true,
    },
  ]

  lowStockMedicines.slice(1, 6).forEach((medicine, index) => {
    alerts.push({
      id: uniqueId('alert', index + 10),
      severity: 'warning',
      title: `${medicine.name} low stock`,
      message: 'Stock below reorder threshold.',
      medicineId: medicine.id,
      branchId: branches[index % branches.length]!.id,
      createdAt: addDays(anchor, -index).toISOString(),
      read: index % 2 === 0,
    })
  })

  return alerts
}

function buildInvoices(medicines: Medicine[], suppliers: Supplier[], random: () => number, anchor: Date): SupplierInvoice[] {
  return Array.from({ length: 8 }, (_, index) => {
    const supplier = suppliers[index % suppliers.length]!
    const lines = Array.from({ length: randomInt(random, 2, 5) }, (_, lineIndex) => {
      const medicine = medicines[(index * 3 + lineIndex) % medicines.length]!
      return {
        medicineId: medicine.id,
        medicineName: medicine.name,
        batchNumber: `INV-BN-${index + 1}${lineIndex + 1}`,
        quantity: randomInt(random, 10, 80),
        unitCost: medicine.costPrice,
        expiryDate: addDays(anchor, randomInt(random, 120, 420)).toISOString(),
        confidence: randomFloat(random, 0.82, 0.99),
      }
    })
    const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitCost, 0)
    const vatAmount = Number((subtotal * 0.15).toFixed(2))
    return {
      id: uniqueId('inv', index + 1),
      supplierId: supplier.id,
      invoiceNumber: `SUP-${20260700 + index}`,
      invoiceDate: addDays(anchor, -randomInt(random, 1, 45)).toISOString(),
      totalAmount: Number((subtotal + vatAmount).toFixed(2)),
      vatAmount,
      status: index === 1 ? 'duplicate' : index < 3 ? 'posted' : 'pending',
      lines,
    }
  })
}

export function generateDemoData(): DemoData {
  const anchor = new Date()
  const random = createSeededRandom(SEED)
  const branches = buildBranches()
  const employees = buildEmployees(branches, random)
  const suppliers = buildSuppliers(random)
  const medicines = buildMedicines(random)
  const customers = buildCustomers(branches, random)
  const batches = buildBatches(medicines, branches, suppliers, random, anchor)
  const transactions = buildTransactions(medicines, branches, customers, employees, random, anchor)
  const transfers = buildTransfers(medicines, branches, random, anchor)
  const purchaseOrders = buildPurchaseOrders(medicines, branches, suppliers, random, anchor)
  const adjustments = buildAdjustments(medicines, branches, random, anchor)
  const alerts = buildAlerts(medicines, branches, batches, anchor)
  const invoices = buildInvoices(medicines, suppliers, random, anchor)

  return {
    version: DEMO_VERSION,
    generatedAt: anchor.toISOString(),
    branches,
    employees,
    suppliers,
    medicines,
    batches,
    customers,
    transactions,
    transfers,
    purchaseOrders,
    adjustments,
    alerts,
    invoices,
  }
}

export function createDefaultAppState(): AppState {
  return {
    data: generateDemoData(),
    preferences: {
      theme: 'dark',
      selectedBranchId: 'all',
      sidebarCollapsed: false,
      role: 'owner',
    },
  }
}

export const DEMO_DATA_VERSION = DEMO_VERSION
