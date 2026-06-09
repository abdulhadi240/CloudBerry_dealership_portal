'use server'

/* ─── Config ───────────────────────────────────────────────────────── */
const TOKEN       = process.env.ghl_!
const LOCATION_ID = process.env.location_id!
const GHL_BASE    = 'https://services.leadconnectorhq.com'
const PIPELINE_ID = 'CJoZ9jdQk3JIzkywzRfc'           // Sales pipeline
const STAGE_ID    = 'bc07dba3-1c6e-4a85-a31f-6bad14d1efb6' // New Lead stage

const HEADERS = {
  Authorization:  `Bearer ${TOKEN}`,
  Version:        '2021-07-28',
  'Content-Type': 'application/json',
}

/* ─── Custom field IDs ─────────────────────────────────────────────── */
const CF = {
  // Personal
  homePhone:          'bekrqAbAP39PAa5CrCFs',
  dlNumber:           'wKrrT1jBcKhZzwA9muIX',
  dlState:            'SP4UUU17AZgA0IoGpgS7',
  dlIssueDate:        'TY74PavBEmt3mH4Ghc0b',
  dlExpiryDate:       'CpKUt1vNMS6zT376gaHf',
  // Residential
  housingType:        'O4b3qFgjpL6Re8EXaDOW',
  monthlyRent:        'xJUi5Ft8VSBDHVanFOEc',
  yearsAtAddress:     'gbePhKb3Ya1rLXoiN8Vl',
  monthsAtAddress:    'QLCVNgyAiNyTSp74xTJR',
  // Employment
  jobTitle:           'jSl2JHCue2VYuRfVaqC3',
  employerPhone:      'SYvifr6UlGwmRVP314HU',
  monthlyIncome:      'i1vwmOhj2UavUkCVD1bw',
  yearsAtJob:         'CrRxaTFBVS7hdIW2GOz3',
  monthsAtJob:        'tZLsl90vbVoOa6tEvSQt',
  // Consent
  marketingConsent:   'OSZ1hPoTlAyk16kJhFX6',
  nonMktConsent:      'KeyxFrLanD1mrA0zVM1M',
}

// Opportunity-level custom field IDs (vehicle + trade-in details)
const OPP_CF = {
  stockNumber:      'tZvoWRDdiF2ZWPPSwdP8',
  vehicleId:        'HHcjKboxmGkzOIFQymXB',
  downPayment:      'kyGE6lVyXod5C6Qt6hTQ',
  exteriorColor:    'iMBJYPLP1ObsWGk3OO6d',
  interiorColor:    'IHRzEGTXDyx6GyQnOvoN',
  tradeInYear:      'q9A0L6CBvHV6NWjh4tCU',
  tradeInMake:      'r23fTZFXASg114PCaSPE',
  tradeInModel:     'H79kFv78gSUZ8xnvQd9d',
  tradeInMileage:   '8ja0RyLq8pmdrWrhbNwQ',
  tradeInVIN:       'fkZBGpVHx1nJpVdu8Ymf',
  tradeInCondition: 'WUaOjwfw7eHU3JeCuxTg',
}

/* ─── Types ────────────────────────────────────────────────────────── */
interface TradeIn {
  year: string; make: string; model: string
  mileage: string; vin: string; condition: string
}

export interface FormData {
  firstName: string; lastName: string; email: string
  cellPhone: string; homePhone: string; dateOfBirth: string; ssn: string
  driversLicenseNumber: string; driversLicenseState: string
  driversLicenseIssueDate: string; driversLicenseExpiryDate: string
  streetAddress: string; city: string; state: string; zipCode: string
  housingType: string; monthlyRentMortgage: string
  yearsAtAddress: string; monthsAtAddress: string
  previousAddresses: unknown[]
  employerName: string; titlePosition: string; employerPhone: string
  monthlyGrossIncome: string; yearsAtJob: string; monthsAtJob: string
  previousEmployments: unknown[]
  stockNumber: string; vehicleId: string; vehicleYear: string; make: string; model: string
  vehiclePrice: string; downPayment: string; exteriorColor: string; interiorColor: string
  tradeIns: TradeIn[]
  marketingTexts: boolean; nonMarketingTexts: boolean
}

export interface SubmitResult {
  success: boolean
  buyerContactId?: string
  coBuyerContactId?: string
  opportunityId?: string
  error?: string
}

/* ─── Helpers ──────────────────────────────────────────────────────── */
function field(id: string, value: string | number) {
  const v = String(value ?? '').trim()
  return v ? { id, field_value: v } : null
}

function toNumber(s: string): number {
  return parseFloat(s.replace(/[^0-9.]/g, '')) || 0
}

/* ─── GHL: create contact ──────────────────────────────────────────── */
async function createContact(data: FormData): Promise<string> {
  const customFields = [
    // Personal
    field(CF.homePhone,        data.homePhone),
    field(CF.dlNumber,         data.driversLicenseNumber),
    field(CF.dlState,          data.driversLicenseState),
    field(CF.dlIssueDate,      data.driversLicenseIssueDate),
    field(CF.dlExpiryDate,     data.driversLicenseExpiryDate),
    // Residential
    field(CF.housingType,      data.housingType),
    field(CF.monthlyRent,      data.monthlyRentMortgage),
    field(CF.yearsAtAddress,   data.yearsAtAddress),
    field(CF.monthsAtAddress,  data.monthsAtAddress),
    // Employment
    field(CF.jobTitle,         data.titlePosition),
    field(CF.employerPhone,    data.employerPhone),
    field(CF.monthlyIncome,    data.monthlyGrossIncome),
    field(CF.yearsAtJob,       data.yearsAtJob),
    field(CF.monthsAtJob,      data.monthsAtJob),
    // Consent
    field(CF.marketingConsent, data.marketingTexts    ? 'Yes' : 'No'),
    field(CF.nonMktConsent,    data.nonMarketingTexts ? 'Yes' : 'No'),
  ].filter(Boolean)

  const body: Record<string, unknown> = {
    locationId: LOCATION_ID,
    firstName:  data.firstName,
    lastName:   data.lastName,
    email:      data.email,
    phone:      data.cellPhone,
    address1:   data.streetAddress,
    city:       data.city,
    state:      data.state,
    postalCode: data.zipCode,
    companyName: data.employerName,
    customFields,
  }

  if (data.dateOfBirth) body.dateOfBirth = data.dateOfBirth

  const res = await fetch(`${GHL_BASE}/contacts/`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(`Contact creation failed: ${JSON.stringify(err)}`)
  }

  const json = await res.json()
  return json.contact.id as string
}

/* ─── GHL: create opportunity ──────────────────────────────────────── */
async function createOpportunity(contactId: string, data: FormData): Promise<string> {
  const contactName = [data.firstName, data.lastName].filter(Boolean).join(' ')
  const vehicleParts = [data.vehicleYear, data.make, data.model].filter(Boolean)
  const vehicleStr = vehicleParts.join(' ') || 'Auto Loan Application'
  const name = contactName ? `${contactName} - ${vehicleStr}` : vehicleStr
  const price = toNumber(data.vehiclePrice)

  // Build vehicle custom fields
  const customFields = [
    field(OPP_CF.stockNumber,   data.stockNumber),
    field(OPP_CF.vehicleId,     data.vehicleId),
    field(OPP_CF.downPayment,   data.downPayment),
    field(OPP_CF.exteriorColor, data.exteriorColor),
    field(OPP_CF.interiorColor, data.interiorColor),
  ]

  // Append trade-in fields — if multiple trade-ins, only the first is stored
  // per-field; additional ones are appended as "(2) …" notes in the value
  const [ti1, ...rest] = data.tradeIns ?? []
  if (ti1) {
    const suffix = (key: keyof TradeIn) =>
      rest.length
        ? [ti1[key], ...rest.map((t, i) => `(${i + 2}) ${t[key]}`)].join(' | ')
        : ti1[key]
    customFields.push(
      field(OPP_CF.tradeInYear,      suffix('year')),
      field(OPP_CF.tradeInMake,      suffix('make')),
      field(OPP_CF.tradeInModel,     suffix('model')),
      field(OPP_CF.tradeInMileage,   suffix('mileage')),
      field(OPP_CF.tradeInVIN,       suffix('vin')),
      field(OPP_CF.tradeInCondition, suffix('condition')),
    )
  }

  const body = {
    locationId:      LOCATION_ID,
    name,
    pipelineId:      PIPELINE_ID,
    pipelineStageId: STAGE_ID,
    status:          'open',
    monetaryValue:   price,
    contactId,
    customFields:    customFields.filter(Boolean),
  }

  const res = await fetch(`${GHL_BASE}/opportunities/`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(`Opportunity creation failed: ${JSON.stringify(err)}`)
  }

  const json = await res.json()
  return json.opportunity.id as string
}

/* ─── Exported action ──────────────────────────────────────────────── */
export async function submitApplication(payload: {
  buyer: FormData
  coBuyer: FormData
}): Promise<SubmitResult> {
  const { buyer, coBuyer } = payload

  try {
    // 1. Create buyer contact
    const buyerContactId = await createContact(buyer)

    // 2. If vehicle fields filled → create opportunity linked to buyer
    const hasVehicle = Boolean(buyer.make || buyer.model || buyer.vehicleYear)
    let opportunityId: string | undefined
    if (hasVehicle) {
      opportunityId = await createOpportunity(buyerContactId, buyer)
    }

    // 3. Create co-buyer contact only if they filled at least a name or email
    const hasCoBuyer = Boolean(coBuyer.firstName || coBuyer.email || coBuyer.cellPhone)
    let coBuyerContactId: string | undefined
    if (hasCoBuyer) {
      coBuyerContactId = await createContact(coBuyer)
    }

    return { success: true, buyerContactId, opportunityId, coBuyerContactId }
  } catch (err) {
    console.error('[GHL submit]', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Submission failed. Please try again.',
    }
  }
}
