This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started website
update  shivraj web test
First, run the development server:  

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## MongoDB, Mongoose, and Login Setup

This project includes a MongoDB connection via Mongoose and simple JWT-based authentication endpoints compatible with the existing login page at `src/app/login/page.js`.

### 1) Install dependencies

These are already added to `package.json`:

- `mongoose`
- `bcryptjs`
- `jose`

If needed, install manually:

```bash
npm install mongoose bcryptjs jose
```

### 2) Create environment variables

Create a `.env.local` file in the project root with:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority
MONGODB_DB=<db_name>
JWT_SECRET=<your-long-random-secret>
```

Notes:
- Keep `.env.local` private and do not commit it.
- `MONGODB_DB` is optional; if omitted, the database name is taken from the URI.

### 3) Connection helper and models

- Connection helper: `src/lib/mongoose.js`
- User model: `src/models/User.js`

### 4) Auth API routes

- `POST /api/auth` — Login with `{ email, password }`. Returns `{ success, token }`.
- `GET /api/auth` — Validate `Authorization: Bearer <token>`. Returns `{ success, user }`.
- `POST /api/auth/register` — Optional endpoint to create a user. Body: `{ name?, email, password, role? }`.

Example login request:

```bash
curl -X POST http://localhost:3000/api/auth \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"pass123"}'
```

Example token verify:

```bash
curl http://localhost:3000/api/auth \
  -H "Authorization: Bearer <token>"
```

### 5) Seeding a user (optional)

You can quickly create an admin user via the register endpoint:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@example.com","password":"pass123","role":"admin"}'
```

### 6) Start the app

```bash
npm run dev
```

Then open http://localhost:3000/login and log in with your credentials.

### blank push hello
