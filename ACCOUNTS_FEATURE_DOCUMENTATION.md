# Accounts Management System - Documentation

## Overview
A comprehensive accounting system has been implemented to track all incoming and outgoing money for the admin. This system allows tracking of income and expenses with detailed categorization, reporting, and analytics.

## Features Implemented

### 1. **Transaction Model** (`src/models/Transaction.js`)
- Auto-generated transaction IDs (format: `TXN-XXXXXX`)
- Support for two transaction types: `income` and `expense`
- Flexible categorization system
- Multiple payment methods (cash, bank transfer, UPI, cheque, card, other)
- File attachments support (receipts, invoices, etc.)
- Reference number tracking
- Transaction date tracking
- Soft delete functionality
- Audit trail (created by, updated by)

### 2. **API Routes**

#### Main Transactions API (`/api/transactions`)
- **GET**: Fetch all transactions with filters
  - Pagination support
  - Search by transaction ID, description, category, reference number
  - Filter by type (income/expense)
  - Filter by category
  - Filter by payment method
  - Date range filtering
  - Returns transaction summary (total income, total expense, balance)

- **POST**: Create new transaction
  - Supports both JSON and FormData (for file uploads)
  - Multiple file attachments support
  - Auto-upload to Cloudinary

#### Single Transaction API (`/api/transactions/[id]`)
- **GET**: Fetch single transaction details
- **PUT**: Update transaction
  - Support for adding/removing attachments
  - Maintains existing attachments
- **DELETE**: Soft delete transaction

#### Statistics API (`/api/transactions/stats`)
- **GET**: Get comprehensive statistics
  - Overall income/expense summary
  - Category-wise breakdown (income and expense)
  - Payment method breakdown
  - Monthly trend analysis (last 6 months)
  - Date range filtering support

### 3. **Frontend Pages**

#### All Transactions Page (`/accounts`)
- Display all transactions in a table format
- Summary cards showing:
  - Total Income (with transaction count)
  - Total Expense (with transaction count)
  - Net Balance
- Advanced filtering:
  - Search transactions
  - Filter by type (income/expense)
  - Date range filtering (start date, end date)
- Pagination support
- Edit and delete actions
- Quick access to Reports and Add Transaction

#### Add Transaction Page (`/accounts/add-transaction`)
- User-friendly form for adding new transactions
- Dynamic category selection based on transaction type
- Income categories:
  - Sales Revenue, Service Income, Interest Income, Commission, Refund, Other Income
- Expense categories:
  - Rent, Utilities, Salaries, Raw Materials, Manufacturing, Transportation, Marketing, Office Supplies, Maintenance, Insurance, Taxes, Other Expense
- Payment method selection
- Transaction date picker (defaults to today)
- Reference number field
- Notes field for additional details
- Multiple file attachments support
- Form validation

#### Edit Transaction Page (`/accounts/edit-transaction/[id]`)
- Edit existing transactions
- View and manage existing attachments
- Add new attachments
- Remove unwanted attachments
- All fields editable
- Form validation

#### Reports Page (`/accounts/reports`)
- Comprehensive financial analytics dashboard
- Date range filtering for custom period analysis
- Summary cards:
  - Total Income with transaction count
  - Total Expense with transaction count
  - Net Balance
  - Total Transactions
- Monthly Trend Table (Last 6 Months):
  - Month-wise income, expense, and net balance
- Category Breakdown:
  - Income by Category (with amount and transaction count)
  - Expenses by Category (with amount and transaction count)
- Payment Method Breakdown:
  - Total amount and transaction count per payment method

### 4. **Navigation Updates**

#### Header/Sidebar Navigation
- New "Accounts" menu item with dropdown:
  - All Transactions
  - Add Transaction
  - Reports
- Icon: Currency symbol (₹) in a circle
- Role-based access:
  - Admin: Full access
  - Dealers/Distributors: Hidden
  - Other roles: Based on permissions

### 5. **Permission System**

#### New Permissions Added to User Model:
- `accounts`: Access to accounts section
- `addTransaction`: Permission to add new transactions

#### How to Grant Permissions:
For users with roles like `subadmin`, `manager`, `manufacturing_plant`, `crm`, or `service_engineer`, update their permissions in the database:

```javascript
{
  permissions: {
    accounts: true,        // Show Accounts menu
    addTransaction: true   // Allow adding transactions
  }
}
```

### 6. **File Upload Integration**
- Integrated with Cloudinary for file storage
- Supports multiple file formats:
  - Images (receipts, invoices)
  - PDF documents
  - Word documents
- Automatic optimization
- Secure URL generation

## Usage Guide

### For Admins:

1. **Adding a Transaction**:
   - Navigate to Accounts → Add Transaction
   - Select transaction type (Income/Expense)
   - Choose appropriate category
   - Enter amount, description, and other details
   - Optionally attach receipts or documents
   - Submit

2. **Viewing Transactions**:
   - Navigate to Accounts → All Transactions
   - Use filters to find specific transactions
   - View summary cards for quick insights
   - Edit or delete transactions as needed

3. **Analyzing Financial Data**:
   - Navigate to Accounts → Reports
   - Use date range filters for custom period analysis
   - View category-wise breakdowns
   - Check monthly trends
   - Analyze payment method distribution

### For Developers:

#### Adding New Transaction Categories:
Edit the category arrays in:
- `/accounts/add-transaction/page.js`
- `/accounts/edit-transaction/[id]/page.js`

```javascript
const expenseCategories = [
  'Rent', 'Utilities', 'Salaries', 
  // Add new categories here
];
```

#### Extending the API:
The Transaction model supports additional fields:
- `relatedTo`: Link to other entities (order, dealer, customer, product)
- `relatedId`: MongoDB ObjectId of the related entity
- `relatedName`: Name of the related entity

Example use case: Auto-create income transaction when order is marked as paid.

## Security Features

1. **Authentication**: All API routes require valid JWT token
2. **Authorization**: Role-based access control
3. **Soft Delete**: Transactions are never permanently deleted, only marked as inactive
4. **Audit Trail**: All transactions track who created and updated them
5. **Input Validation**: Server-side validation for all required fields

## Database Schema

### Transaction Collection Fields:
- `transactionId`: Auto-generated unique ID
- `type`: income | expense
- `category`: String
- `amount`: Number (min: 0)
- `description`: String (required)
- `paymentMethod`: cash | bank_transfer | upi | cheque | card | other
- `referenceNumber`: String
- `relatedTo`: order | dealer | customer | product | general
- `relatedId`: ObjectId
- `relatedName`: String
- `transactionDate`: Date
- `attachments`: Array of {url, fileName}
- `notes`: String
- `createdBy`: ObjectId (ref: User)
- `updatedBy`: ObjectId (ref: User)
- `isActive`: Boolean
- `createdAt`: Timestamp
- `updatedAt`: Timestamp

### Indexes:
- `transactionId`: Unique index
- `type`: Regular index
- `category`: Regular index
- `transactionDate`: Descending index
- `isActive`: Regular index
- Compound indexes for efficient querying

## Future Enhancements (Suggestions)

1. **Auto-linking with Orders**: Automatically create income transactions when orders are paid
2. **Bank Reconciliation**: Match transactions with bank statements
3. **Budgeting**: Set category-wise budgets and track against them
4. **Export**: Export transactions to Excel/PDF
5. **Charts**: Visual charts for better data visualization
6. **Recurring Transactions**: Set up automatic recurring entries
7. **Multi-currency Support**: Handle different currencies
8. **Tax Calculations**: Automatic tax calculations and reports
9. **Invoice Generation**: Generate invoices from income transactions
10. **Email Notifications**: Alert on large transactions or low balance

## Troubleshooting

### Common Issues:

1. **Transactions not showing up**:
   - Check if user has `accounts` permission enabled
   - Verify JWT token is valid
   - Check if transactions are marked as `isActive: true`

2. **File upload failing**:
   - Verify Cloudinary credentials in environment variables
   - Check file size limits
   - Ensure proper internet connection

3. **Statistics not loading**:
   - Verify date range filters are valid
   - Check if any transactions exist in the selected period
   - Look for console errors

## API Examples

### Create Transaction (cURL):
```bash
curl -X POST https://your-domain.com/api/transactions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "expense",
    "category": "Salaries",
    "amount": 50000,
    "description": "Monthly salary payment",
    "paymentMethod": "bank_transfer",
    "referenceNumber": "TXN123456",
    "transactionDate": "2024-01-15"
  }'
```

### Get Statistics (cURL):
```bash
curl -X GET "https://your-domain.com/api/transactions/stats?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Support

For any issues or questions:
1. Check this documentation
2. Review the code comments in the implementation files
3. Check browser console for error messages
4. Verify API responses in Network tab

---

**Version**: 1.0.0  
**Last Updated**: October 2024  
**Implemented By**: AI Assistant






