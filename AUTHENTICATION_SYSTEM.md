# Authentication System Documentation

## Overview
The system supports three types of users logging in through the same login page:
1. **Admin/SubAdmin/Manager** - Stored in `User` collection
2. **Dealer/Distributor** - Stored in `User` collection (registered via dealership registration)
3. **Employee** - Stored in `Employee` collection (created by admin)

## User Collections

### User Collection (Admin/Dealer/Distributor)
- **Model:** `User.js`
- **Fields:**
  - `name` - Full name
  - `email` - Unique email (required)
  - `password` - Hashed password
  - `role` - Enum: 'admin', 'dealer', 'distributor', 'subadmin', 'manager', 'manufacturing_plant', 'crm', 'service_engineer'
  - `isActive` - Boolean
  - `permissions` - Object with granular permissions

### Employee Collection
- **Model:** `Employee.js`
- **Fields:**
  - `userName` - Unique username (required)
  - `firstName` - First name (required)
  - `lastName` - Last name (required)
  - `email` - Unique email (required)
  - `password` - Hashed password (required)
  - `phoneNumber` - Optional phone
  - `role` - Reference to EmployeeRole (required)
  - `isActive` - Boolean

### EmployeeRole Collection
- **Model:** `EmployeeRole.js`
- **Fields:**
  - `roleName` - Unique role name
  - `roleDescription` - Role description
  - `websiteUser` - Boolean flag
  - `menuPermissions` - Array of allowed menu values

## Login Flow

### Login Endpoint: `POST /api/auth`
**Input:** `{ email, password }`
- `email` can be actual email OR username (for employees)

**Process:**
1. First checks `User` collection by email
   - If found, validates password
   - Returns token with `userType` = user's role ('admin', 'dealer', 'distributor', etc.)
   
2. If not found in User, checks `Employee` collection by email OR username
   - If found, validates password and checks if active
   - Populates role with menuPermissions
   - Returns token with `userType` = 'employee'

3. If not found in either, returns "Invalid credentials"

**Response:**
```json
{
  "success": true,
  "token": "jwt_token",
  "userType": "admin|dealer|distributor|employee"
}
```

### Token Verification: `GET /api/auth`
**Headers:** `Authorization: Bearer <token>`

**Returns user object with:**
- For Employee: `{ id, email, userName, name, role, userType: 'employee', menuPermissions: [...] }`
- For User: `{ id, email, name, role, userType: 'admin|dealer|distributor', permissions: {...} }`

## Email Uniqueness

**IMPORTANT:** Email must be unique across BOTH collections.

### Employee Creation (`POST /api/employees`)
Validates:
1. Username is unique in Employee collection
2. Email is unique in Employee collection
3. **Email is unique in User collection** (prevents conflicts with admin/dealer/distributor)

### Employee Update (`PUT /api/employees/[id]`)
Validates:
1. Username is unique (excluding current employee)
2. Email is unique in Employee collection (excluding current employee)
3. **Email is unique in User collection** (prevents conflicts)

## Menu Permission System

### For Employees
- Menu access controlled by `EmployeeRole.menuPermissions` array
- Contains menu values like: "Dashboard", "Order.ViewOrderRequests", "Product.AllProduct"
- Header filters menus based on these permissions

### For Admin/Dealer/Distributor
- Menu access controlled by role-based filtering in header.js
- Admin: Access to all admin menus
- Dealer/Distributor: Limited menus based on role and approval status

## Registration Flows

### Admin Registration
- Via seed API: `POST /api/auth/seed`
- Requires `X-Seed-Secret` header
- Creates user in `User` collection with role='admin'

### Dealer/Distributor Registration
- Via public form: `/dealership-registration`
- Multi-step registration with documents
- Creates user in `User` collection with role='dealer' or 'distributor'
- Requires admin approval before full access

### Employee Registration
- Via admin panel: `/employee/employee-list`
- Admin creates employee with:
  - Username (unique)
  - Email (unique across both collections)
  - Password
  - Assigned role (with menu permissions)
- Stored in `Employee` collection

## Login Page

**Location:** `/login`

**Features:**
- Single input field: "Email or Username"
- Accepts:
  - Email for all user types
  - Username for employees only
- Password field
- Automatically determines user type on backend
- Redirects to `/dashboard` on success

## Security Notes

1. All passwords are hashed using bcrypt (10 rounds)
2. JWT tokens expire after 7 days
3. Inactive users cannot login
4. Email uniqueness enforced across both collections
5. Employee accounts can be deactivated (soft delete)
6. Menu permissions prevent unauthorized access

## API Endpoints Summary

### Authentication
- `POST /api/auth` - Login (email/username + password)
- `GET /api/auth` - Verify token and get user info
- `POST /api/auth/seed` - Create admin user (protected)

### Employees
- `GET /api/employees` - List all employees
- `POST /api/employees` - Create employee (validates email uniqueness)
- `PUT /api/employees/[id]` - Update employee (validates email uniqueness)
- `DELETE /api/employees/[id]` - Soft delete employee

### Employee Roles
- `GET /api/employee-roles` - List all roles
- `POST /api/employee-roles` - Create role
- `PUT /api/employee-roles/[id]` - Update role
- `DELETE /api/employee-roles/[id]` - Soft delete role

### Menu Permissions
- `GET /api/menu-permissions` - Get roles with permissions
- `POST /api/menu-permissions` - Update role menu permissions
