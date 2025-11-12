# E-Way Bill Integration - Complete Implementation Guide

## 📋 Overview

Complete E-way Bill integration with official GST E-way Bill API for automatic generation, cancellation, and vehicle updates during product dispatch.

## 🎯 Features Implemented

### ✅ Core Features

1. **Auto E-way Bill Generation**
   - Automatic generation during dispatch
   - Integration with official GST portal API
   - Real-time validation and error handling

2. **Manual E-way Bill Entry**
   - Option for pre-generated E-way bills
   - Fallback for offline generation

3. **E-way Bill Management**
   - Cancel E-way bills with reason codes
   - Update vehicle numbers
   - Track validity periods

4. **Data Storage**
   - E-way bill number
   - Generation date
   - Validity period
   - Cancellation details

## 📁 Files Created/Modified

### New Files

1. **`src/lib/ewaybill.js`** - E-way Bill utility functions
   - `authenticateEwayBill()` - Get auth token
   - `generateEwayBill()` - Generate E-way bill
   - `getEwayBillByNumber()` - Fetch E-way bill details
   - `cancelEwayBill()` - Cancel E-way bill
   - `updateVehicleNumber()` - Update vehicle details
   - `formatOrderForEwayBill()` - Format order data for API

2. **`src/app/api/ewaybill/generate/route.js`** - E-way bill generation API
   - Authenticates with GST portal
   - Formats order data
   - Generates E-way bill
   - Updates order with E-way bill details

3. **`src/app/api/ewaybill/cancel/route.js`** - E-way bill cancellation API
   - Cancel with reason codes
   - Update order status
   - Track cancellation date

4. **`src/app/api/ewaybill/update-vehicle/route.js`** - Vehicle update API
   - Update vehicle number
   - Extend validity if needed
   - Track vehicle changes

5. **`EWAYBILL_ENV_SETUP.md`** - Environment setup guide
6. **`EWAYBILL_IMPLEMENTATION.md`** - This file

### Modified Files

1. **`src/models/Order.js`**
   - Added `dispatchDetails` field
   - Added E-way bill fields (`ewayBillNo`, `ewayBillDate`, `ewayBillValidUpto`)
   - Added cancellation fields

2. **`src/models/Dealer.js`**
   - Added `stateCode` field for E-way bill
   - Added `address2` field
   - Added `gstin` alias for `gst` field

3. **`src/app/(admin)/order/dispatch-now/page.js`**
   - Added E-way bill UI section
   - Added auto-generation checkbox
   - Added LR number and distance fields
   - Integrated E-way bill generation in dispatch flow
   - Added loading states for E-way bill generation

## 🔧 Setup Instructions

### Step 1: Environment Variables

Add to your `.env.local`:

```env
# E-Way Bill API
EWAY_BILL_BASE_URL=https://api.ewaybillgst.gov.in
EWAY_BILL_USERNAME=your_username
EWAY_BILL_PASSWORD=your_password
EWAY_BILL_GSTIN=your_gstin

# Company Details
COMPANY_GSTIN=29AABCT1332L000
COMPANY_NAME=Mahaveer Agro Dealership
COMPANY_ADDRESS1=Industrial Area, Phase 1
COMPANY_ADDRESS2=Near ABC Market
COMPANY_CITY=Bangalore
COMPANY_STATE=Karnataka
COMPANY_STATE_CODE=29
COMPANY_PINCODE=560001
COMPANY_TRANSPORTER_ID=
```

### Step 2: Get E-way Bill API Credentials

1. Register at https://ewaybillgst.gov.in
2. Enable API access under Registration > For GSP
3. Get Username and Password

### Step 3: Update Dealer Data

Ensure dealers have required fields:
- `gstin` or `gst` (GSTIN number)
- `stateCode` (e.g., '29' for Karnataka)
- `pincode`
- `city`
- `state`

### Step 4: Update Product Data

Ensure products have:
- `hsnCode` (HSN/SAC code)
- `gst` (GST rate in percentage)

## 🚀 Usage Flow

### Dispatch with E-way Bill

1. **Navigate to Dispatch Page**
   ```
   Order > Accept Order Requests > Approve Order > Dispatch Now
   ```

2. **Fill Dispatch Details**
   - Transport name
   - Driver name & mobile
   - Vehicle number
   - LR number (optional)
   - Distance in KM

3. **E-way Bill Options**
   
   **Option A: Auto-Generate**
   - Check "Auto-generate E-way Bill"
   - System generates on dispatch
   - Shows E-way bill number and validity
   
   **Option B: Manual Entry**
   - Uncheck auto-generate
   - Enter pre-generated E-way bill number

4. **Dispatch**
   - Click "Dispatch Now"
   - E-way bill generated (if auto-generate)
   - Order dispatched with E-way bill

### E-way Bill Data Flow

```mermaid
graph TD
    A[Admin fills dispatch form] --> B{Auto-generate E-way bill?}
    B -->|Yes| C[Call /api/ewaybill/generate]
    B -->|No| D[Use manual E-way bill number]
    C --> E[Authenticate with GST portal]
    E --> F[Format order data]
    F --> G[Generate E-way bill]
    G --> H{Success?}
    H -->|Yes| I[Store E-way bill details]
    H -->|No| J[Show error, allow continue]
    I --> K[Dispatch order]
    D --> K
    J --> K
    K --> L[Update order status]
```

## 📊 Database Schema

### Order Model Updates

```javascript
{
  // Existing fields...
  
  dispatchDetails: {
    transportName: String,
    driverName: String,
    driverMobile: String,
    vehicleNumber: String,
    lrNumber: String,
    distance: String,
    productSerials: [{
      serial: String,
      productId: ObjectId,
      productName: String
    }]
  },
  
  ewayBillNo: String,
  ewayBillDate: String,
  ewayBillValidUpto: String,
  ewayBillCancelled: Boolean,
  ewayBillCancelDate: String,
  ewayBillCancelReason: String
}
```

### Dealer Model Updates

```javascript
{
  // Existing fields...
  
  address2: String,
  stateCode: String, // e.g., '29'
  gstin: String      // Alias for gst
}
```

## 🔌 API Endpoints

### 1. Generate E-way Bill

**POST** `/api/ewaybill/generate`

```javascript
// Request
{
  "orderId": "ORD-123456",
  "dispatchDetails": {
    "transportName": "ABC Transport",
    "driverName": "John Doe",
    "driverMobile": "9876543210",
    "vehicleNumber": "KA01AB1234",
    "lrNumber": "LR123",
    "distance": "150"
  }
}

// Response
{
  "success": true,
  "message": "E-way bill generated successfully",
  "ewayBill": {
    "ewbNo": "123456789012",
    "ewbDate": "01/01/2024",
    "validUpto": "02/01/2024"
  }
}
```

### 2. Cancel E-way Bill

**POST** `/api/ewaybill/cancel`

```javascript
// Request
{
  "orderId": "ORD-123456",
  "ewbNo": "123456789012",
  "cancelReason": 2, // 1-Duplicate, 2-Order Cancelled, 3-Data Entry Mistake, 4-Others
  "cancelRemarks": "Order cancelled"
}

// Response
{
  "success": true,
  "message": "E-way bill cancelled successfully",
  "cancelDate": "01/01/2024"
}
```

### 3. Update Vehicle Number

**POST** `/api/ewaybill/update-vehicle`

```javascript
// Request
{
  "orderId": "ORD-123456",
  "ewbNo": "123456789012",
  "vehicleNo": "KA01AB5678",
  "fromPlace": "Bangalore",
  "fromState": "29",
  "reasonCode": 1, // 1-Breakdown, 2-Transhipment, 3-Others, 4-First Time
  "reasonRem": "Vehicle breakdown",
  "transDocNo": "LR124",
  "transDocDate": "01/01/2024",
  "transMode": "1" // 1-Road, 2-Rail, 3-Air, 4-Ship
}

// Response
{
  "success": true,
  "message": "Vehicle updated successfully",
  "validUpto": "02/01/2024"
}
```

## 📝 E-way Bill Requirements

### Mandatory Fields

1. **Seller (Company)**
   - GSTIN
   - Legal name
   - Address
   - Pincode
   - State code

2. **Buyer (Dealer)**
   - GSTIN
   - Legal name
   - Address
   - Pincode
   - State code

3. **Products**
   - HSN/SAC code
   - Quantity
   - Taxable value
   - GST rate

4. **Transport**
   - Vehicle number
   - Transport mode (Road/Rail/Air/Ship)
   - Distance

### Validation Rules

- **Value Limit**: Required for goods > ₹50,000
- **Vehicle Format**: Valid vehicle registration number
- **Distance**: Must be specified
- **GSTIN Format**: Valid 15-digit GSTIN
- **HSN Code**: Valid 4/6/8 digit code

## 🔐 Security & Best Practices

1. **Environment Variables**
   - Never commit `.env.local`
   - Use strong passwords
   - Rotate credentials regularly

2. **API Security**
   - All endpoints require admin auth
   - JWT token validation
   - Rate limiting recommended

3. **Error Handling**
   - Graceful degradation
   - Fallback to manual entry
   - Detailed error logging

4. **Data Validation**
   - Validate GSTIN format
   - Check HSN codes
   - Verify state codes
   - Sanitize inputs

## 🐛 Troubleshooting

### Common Issues

1. **Authentication Failed**
   ```
   Error: E-way bill authentication failed
   ```
   **Solution**: Check `EWAY_BILL_USERNAME`, `EWAY_BILL_PASSWORD`, `EWAY_BILL_GSTIN`

2. **Invalid GSTIN**
   ```
   Error: Invalid GSTIN format
   ```
   **Solution**: Ensure dealer has valid 15-digit GSTIN

3. **Missing HSN Code**
   ```
   Error: HSN code required
   ```
   **Solution**: Add HSN code to product master

4. **Invalid State Code**
   ```
   Error: Invalid state code
   ```
   **Solution**: Add state code to dealer (01-37)

5. **Distance Not Specified**
   ```
   Error: Distance required
   ```
   **Solution**: Enter distance in KM in dispatch form

### Testing

**Sandbox Environment**
```env
EWAY_BILL_BASE_URL=https://sandbox.ewaybillgst.gov.in
```

**Test Credentials**: Get from E-way bill portal

## 📚 References

1. **Official API Docs**: https://docs.ewaybillgst.gov.in/apidocs/index.html
2. **E-way Bill Portal**: https://ewaybillgst.gov.in
3. **GST Portal**: https://www.gst.gov.in
4. **State Codes**: https://www.gst.gov.in/help/statecode

## 🎉 Success Indicators

When properly configured, you should see:

1. ✅ E-way bill checkbox in dispatch form
2. ✅ Auto-generation option working
3. ✅ E-way bill number stored in order
4. ✅ Validity date displayed
5. ✅ Manual entry fallback available
6. ✅ Error messages clear and helpful

## 🔄 Future Enhancements

Potential improvements:
- [ ] Bulk E-way bill generation
- [ ] E-way bill print/PDF download
- [ ] Part-B (vehicle) updates
- [ ] Extension of validity
- [ ] Consolidation for multiple invoices
- [ ] E-way bill reports and analytics
- [ ] Integration with other transport modes

## 📞 Support

For issues:
1. Check environment variables
2. Verify dealer/product data
3. Review error logs
4. Check GST portal status
5. Consult official API docs

---

**Implementation Complete** ✨

All E-way bill features are now integrated and ready to use. Follow the setup guide and refer to this documentation for usage.

