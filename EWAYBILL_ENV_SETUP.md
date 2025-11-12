# E-Way Bill Integration - Environment Setup

## Required Environment Variables

Add these to your `.env.local` file:

```env
# E-Way Bill GST API Configuration
# Get credentials from https://ewaybillgst.gov.in
EWAY_BILL_BASE_URL=https://api.ewaybillgst.gov.in
EWAY_BILL_USERNAME=your_ewaybill_username
EWAY_BILL_PASSWORD=your_ewaybill_password
EWAY_BILL_GSTIN=your_company_gstin

# Company Details (for E-way Bill and Invoices)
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

## How to Get E-Way Bill API Credentials

1. **Register on E-Way Bill Portal**
   - Visit: https://ewaybillgst.gov.in
   - Register using your GSTIN

2. **Enable API Access**
   - Go to Registration > For GSP
   - Register as API user
   - Get Username and Password for API access

3. **Get API Documentation**
   - Full API docs: https://docs.ewaybillgst.gov.in/apidocs/index.html

4. **Testing**
   - Use sandbox URL for testing: `https://sandbox.ewaybillgst.gov.in`
   - Use production URL for live: `https://api.ewaybillgst.gov.in`

## State Codes Reference

Common state codes for reference:

| State | Code |
|-------|------|
| Karnataka | 29 |
| Maharashtra | 27 |
| Tamil Nadu | 33 |
| Gujarat | 24 |
| Delhi | 07 |
| Uttar Pradesh | 09 |
| West Bengal | 19 |
| Rajasthan | 08 |

Full list: https://www.gst.gov.in/help/statecode

## Features Implemented

### 1. Auto E-way Bill Generation
- Automatically generates E-way bill when dispatching products
- Uses official GST E-way Bill API
- Stores E-way bill number, date, and validity

### 2. Manual E-way Bill Entry
- Option to manually enter E-way bill if already generated
- Useful for offline E-way bill generation

### 3. E-way Bill Details Stored
- E-way Bill Number
- E-way Bill Date
- Valid Upto Date
- Cancellation details (if cancelled)

### 4. API Endpoints

#### Generate E-way Bill
```javascript
POST /api/ewaybill/generate
Headers: {
  Authorization: Bearer <token>
}
Body: {
  orderId: "ORD-123456",
  dispatchDetails: {
    transportName: "ABC Transport",
    driverName: "John Doe",
    driverMobile: "9876543210",
    vehicleNumber: "KA01AB1234",
    lrNumber: "LR123",
    distance: "150"
  }
}
```

#### Cancel E-way Bill
```javascript
POST /api/ewaybill/cancel
Headers: {
  Authorization: Bearer <token>
}
Body: {
  orderId: "ORD-123456",
  ewbNo: "123456789012",
  cancelReason: 2, // 1-Duplicate, 2-Order Cancelled, 3-Data Entry Mistake, 4-Others
  cancelRemarks: "Order cancelled by customer"
}
```

#### Update Vehicle Number
```javascript
POST /api/ewaybill/update-vehicle
Headers: {
  Authorization: Bearer <token>
}
Body: {
  orderId: "ORD-123456",
  ewbNo: "123456789012",
  vehicleNo: "KA01AB5678",
  fromPlace: "Bangalore",
  fromState: "29",
  reasonCode: 1, // 1-Breakdown, 2-Transhipment, 3-Others, 4-First Time
  reasonRem: "Vehicle breakdown",
  transDocNo: "LR124",
  transDocDate: "01/01/2024",
  transMode: "1" // 1-Road, 2-Rail, 3-Air, 4-Ship
}
```

## Important Notes

1. **E-way Bill Validity**
   - Based on distance
   - < 100 km: 1 day
   - Every additional 100 km: 1 additional day

2. **Mandatory Requirements**
   - Required for goods value > ₹50,000
   - Must be generated before dispatch
   - Vehicle number must be valid

3. **Cancellation Rules**
   - Can cancel within 24 hours
   - Proper reason code required
   - Cannot cancel after validity expires

4. **Data Requirements**
   - Accurate GSTIN of buyer and seller
   - Correct HSN codes for products
   - Valid vehicle number format

## Troubleshooting

### Authentication Failed
- Check EWAY_BILL_USERNAME and EWAY_BILL_PASSWORD
- Verify GSTIN is correct
- Ensure API access is enabled on portal

### Generation Failed
- Verify all product HSN codes are valid
- Check dealer GSTIN format
- Ensure state codes are correct
- Validate invoice number format

### Network Errors
- Check EWAY_BILL_BASE_URL
- Verify internet connectivity
- Check if E-way bill portal is down

## Security Best Practices

1. Never commit `.env.local` to version control
2. Use strong passwords for E-way bill API
3. Rotate credentials periodically
4. Monitor API usage for unauthorized access
5. Keep API credentials secure

