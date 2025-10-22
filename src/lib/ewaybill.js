/**
 * E-Way Bill API Integration
 * Based on official E-Way Bill GST API documentation
 * https://docs.ewaybillgst.gov.in/apidocs/index.html
 */

const EWAY_BILL_BASE_URL = process.env.EWAY_BILL_BASE_URL || 'https://api.ewaybillgst.gov.in';
const EWAY_BILL_USERNAME = process.env.EWAY_BILL_USERNAME;
const EWAY_BILL_PASSWORD = process.env.EWAY_BILL_PASSWORD;
const EWAY_BILL_GSTIN = process.env.EWAY_BILL_GSTIN;

/**
 * Authenticate and get auth token
 */
export async function authenticateEwayBill() {
  try {
    const response = await fetch(`${EWAY_BILL_BASE_URL}/authenticate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: EWAY_BILL_USERNAME,
        password: EWAY_BILL_PASSWORD,
        gstin: EWAY_BILL_GSTIN
      })
    });

    const data = await response.json();
    
    if (data.status === 1) {
      return {
        success: true,
        authToken: data.auth_token,
        sek: data.sek // Session Encryption Key
      };
    } else {
      return {
        success: false,
        error: data.message || 'Authentication failed'
      };
    }
  } catch (error) {
    console.error('E-way bill authentication error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Generate E-way bill
 */
export async function generateEwayBill(authToken, ewayBillData) {
  try {
    const response = await fetch(`${EWAY_BILL_BASE_URL}/GenerateEwayBill`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'username': EWAY_BILL_USERNAME,
        'password': EWAY_BILL_PASSWORD,
        'gstin': EWAY_BILL_GSTIN,
        'authtoken': authToken
      },
      body: JSON.stringify(ewayBillData)
    });

    const data = await response.json();
    
    if (data.status === 1) {
      return {
        success: true,
        ewbNo: data.ewayBillNo,
        ewbDate: data.ewayBillDate,
        validUpto: data.validUpto
      };
    } else {
      return {
        success: false,
        error: data.message || 'E-way bill generation failed'
      };
    }
  } catch (error) {
    console.error('E-way bill generation error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get E-way bill by number
 */
export async function getEwayBillByNumber(authToken, ewbNo) {
  try {
    const response = await fetch(`${EWAY_BILL_BASE_URL}/GetEwayBill?ewbNo=${ewbNo}`, {
      method: 'GET',
      headers: {
        'username': EWAY_BILL_USERNAME,
        'password': EWAY_BILL_PASSWORD,
        'gstin': EWAY_BILL_GSTIN,
        'authtoken': authToken
      }
    });

    const data = await response.json();
    
    if (data.status === 1) {
      return {
        success: true,
        data: data
      };
    } else {
      return {
        success: false,
        error: data.message || 'Failed to fetch E-way bill'
      };
    }
  } catch (error) {
    console.error('E-way bill fetch error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Cancel E-way bill
 */
export async function cancelEwayBill(authToken, ewbNo, cancelRsnCode, cancelRmrk) {
  try {
    const response = await fetch(`${EWAY_BILL_BASE_URL}/CancelEwayBill`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'username': EWAY_BILL_USERNAME,
        'password': EWAY_BILL_PASSWORD,
        'gstin': EWAY_BILL_GSTIN,
        'authtoken': authToken
      },
      body: JSON.stringify({
        ewbNo: ewbNo,
        cancelRsnCode: cancelRsnCode, // 1-Duplicate, 2-Order Cancelled, 3-Data Entry Mistake, 4-Others
        cancelRmrk: cancelRmrk
      })
    });

    const data = await response.json();
    
    if (data.status === 1) {
      return {
        success: true,
        cancelDate: data.cancelDate
      };
    } else {
      return {
        success: false,
        error: data.message || 'E-way bill cancellation failed'
      };
    }
  } catch (error) {
    console.error('E-way bill cancellation error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Update vehicle number in E-way bill
 */
export async function updateVehicleNumber(authToken, ewbNo, vehicleNo, fromPlace, fromState, reasonCode, reasonRem, transDocNo, transDocDate, transMode) {
  try {
    const response = await fetch(`${EWAY_BILL_BASE_URL}/UpdateVehicleNumber`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'username': EWAY_BILL_USERNAME,
        'password': EWAY_BILL_PASSWORD,
        'gstin': EWAY_BILL_GSTIN,
        'authtoken': authToken
      },
      body: JSON.stringify({
        ewbNo: ewbNo,
        vehicleNo: vehicleNo,
        fromPlace: fromPlace,
        fromState: fromState,
        reasonCode: reasonCode, // 1-Breakdown, 2-Transhipment, 3-Others, 4-First Time
        reasonRem: reasonRem,
        transDocNo: transDocNo,
        transDocDate: transDocDate,
        transMode: transMode // 1-Road, 2-Rail, 3-Air, 4-Ship
      })
    });

    const data = await response.json();
    
    if (data.status === 1) {
      return {
        success: true,
        validUpto: data.validUpto
      };
    } else {
      return {
        success: false,
        error: data.message || 'Vehicle update failed'
      };
    }
  } catch (error) {
    console.error('Vehicle update error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Format order data for E-way bill generation
 */
export function formatOrderForEwayBill(order, dealer, dispatchDetails, companyDetails) {
  // Calculate totals
  const taxableAmount = order.items.reduce((sum, item) => {
    const itemTotal = item.totalPrice;
    const taxRate = item.gstRate || 18;
    const taxableValue = itemTotal / (1 + (taxRate / 100));
    return sum + taxableValue;
  }, 0);

  const cgstValue = order.items.reduce((sum, item) => {
    const itemTotal = item.totalPrice;
    const taxRate = item.gstRate || 18;
    const taxableValue = itemTotal / (1 + (taxRate / 100));
    return sum + (taxableValue * (taxRate / 2) / 100);
  }, 0);

  const sgstValue = cgstValue; // For intra-state
  const igstValue = 0; // For inter-state (calculate based on state)
  const totalValue = taxableAmount + cgstValue + sgstValue + igstValue;

  // Determine if inter-state or intra-state
  const isInterState = dealer.state !== companyDetails.state;

  return {
    supplyType: 'O', // Outward
    subSupplyType: '1', // Supply
    subSupplyDesc: '',
    docType: 'INV', // Invoice
    docNo: order.orderId,
    docDate: new Date().toISOString().split('T')[0].split('-').reverse().join('/'), // DD/MM/YYYY
    fromGstin: companyDetails.gstin,
    fromTrdName: companyDetails.name,
    fromAddr1: companyDetails.address1,
    fromAddr2: companyDetails.address2 || '',
    fromPlace: companyDetails.city,
    fromPincode: companyDetails.pincode,
    fromStateCode: companyDetails.stateCode,
    actFromStateCode: companyDetails.stateCode,
    toGstin: dealer.gstin,
    toTrdName: dealer.company || dealer.name,
    toAddr1: dealer.address || '',
    toAddr2: dealer.address2 || '',
    toPlace: dealer.city,
    toPincode: dealer.pincode,
    toStateCode: dealer.stateCode,
    actToStateCode: dealer.stateCode,
    transactionType: '1', // Regular
    otherValue: 0,
    totalValue: Math.round(totalValue),
    cgstValue: isInterState ? 0 : Math.round(cgstValue),
    sgstValue: isInterState ? 0 : Math.round(sgstValue),
    igstValue: isInterState ? Math.round(cgstValue + sgstValue) : 0,
    cessValue: 0,
    cessNonAdvolValue: 0,
    totInvValue: Math.round(totalValue),
    transporterId: companyDetails.transporterId || '',
    transporterName: dispatchDetails.transportName,
    transDocNo: dispatchDetails.lrNumber || '',
    transMode: '1', // 1-Road, 2-Rail, 3-Air, 4-Ship
    transDistance: dispatchDetails.distance || '100',
    transDocDate: new Date().toISOString().split('T')[0].split('-').reverse().join('/'),
    vehicleNo: dispatchDetails.vehicleNumber.replace(/[^A-Z0-9]/g, ''),
    vehicleType: 'R', // Regular
    itemList: order.items.map((item, index) => {
      const itemTotal = item.totalPrice;
      const taxRate = item.gstRate || 18;
      const taxableValue = itemTotal / (1 + (taxRate / 100));
      
      return {
        productName: item.productName,
        productDesc: item.productName,
        hsnCode: item.hsnCode || '84369900',
        quantity: item.quantity,
        qtyUnit: 'NOS', // Numbers/Units
        cgstRate: isInterState ? 0 : (taxRate / 2),
        sgstRate: isInterState ? 0 : (taxRate / 2),
        igstRate: isInterState ? taxRate : 0,
        cessRate: 0,
        cessNonadvol: 0,
        taxableAmount: Math.round(taxableValue)
      };
    })
  };
}

