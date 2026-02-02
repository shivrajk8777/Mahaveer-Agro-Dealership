# Enquiry Product Name Migration Script

This script adds product names to the enquiry products by looking up the product ID.

## What it does:
- Fetches all enquiries from the database
- For each enquiry with products, looks up the product name from the Product collection
- Adds `productName` field to each product entry in the enquiry
- Skips enquiries that already have product names

## Prerequisites:
1. MongoDB connection string in `.env` file (`MONGODB_URI`)
2. Node.js installed

## How to run:

### Step 1: Install dependencies (if not already done)
```bash
npm install
```

### Step 2: Run the migration script
```bash
node scripts/migrate-enquiry-product-names.js
```

## Expected Output:
```
🚀 Starting Enquiry Product Name Migration Script...

🔄 Connecting to MongoDB...
✅ Connected to MongoDB

📋 Fetching enquiries...
Found 150 enquiries

  ✓ Added product name: "Rotavator XYZ" for enquiry ENQ-001
✅ Updated enquiry ENQ-001

  ✓ Added product name: "Plough ABC" for enquiry ENQ-002
✅ Updated enquiry ENQ-002

⏭️  Skipping enquiry ENQ-003 - Already has product names

==================================================
📊 Migration Summary:
==================================================
Total enquiries processed: 150
✅ Successfully updated: 120
⏭️  Skipped (no update needed): 25
❌ Errors: 5
==================================================

🔌 Disconnected from MongoDB
```

## What changed in the database:
- **Enquiry Model**: Added `productName` field to `EnquiryProductSchema`
- **Enquiries Collection**: Each product entry now has the product name stored alongside the product ID

## Benefits:
1. Faster queries - no need to populate/join Product collection every time
2. Historical data preserved - even if product is deleted/renamed, enquiry keeps original name
3. Better performance in enquiry list and reports

## Rollback:
If you need to remove the product names, run:
```javascript
db.enquiries.updateMany(
  {},
  { $unset: { "products.$[].productName": "" } }
)
```

## Notes:
- This script is idempotent - you can run it multiple times safely
- It only updates enquiries that don't already have product names
- Make sure to backup your database before running migrations
