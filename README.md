# SELI SUZUKI AND BYD SPARE PARTS

Official full-stack automotive spare parts e-commerce, vehicle information platform, owner administration dashboard, and integrated Telegram Bot control center for **SELI SUZUKI AND BYD SPARE PARTS**.

## Features

- **Official Brand Identity**: Preserves the original red & blue SELI logo with transparent/responsive assets in `public/images/seli-logo-*.png` and `src/app/icon.png`.
- **Suzuki & BYD Vehicle Catalogs**: Dedicated `/suzuki`, `/byd`, `/vehicles`, and `/vehicles/[slug]` pages supporting ICE, Hybrid, PHEV (DM-i), and pure EV (BEV) models with verified battery, motor, range, charging, and chassis specs.
- **8 Expandable Spare-Part Categories & 48 Subcategories**: Engine & Mechanical, Electrical & Electronics, Transmission & Drivetrain, Suspension & Steering, Braking Systems, Body & Exterior, Interior & Accessories, and **BYD Electric Vehicle Components**.
- **Strict Vehicle Compatibility Engine**: Cascades Manufacturer → Model → Year → Generation → Engine/Trim and never claims fitment without a verified database record.
- **Quotation & Price Request System**: Customers upload part photos + vehicle details at `/quotations`; owner responds from `/admin/quotations` or Telegram with priced primary & alternative options; customers accept quotes directly to checkout.
- **Owner Administration Dashboard (`/admin`)**: Dedicated login (`/admin/login`) with optional **TOTP 2FA**, 22-field Spare Part CRUD (Save Draft / Publish, multi-photo & PDF uploads), **Bulk CSV/Excel Import** with column mapping & duplicate SKU preview (`/admin/products/bulk`), Bulk Edit, Categories/Brands, Vehicles, Orders (`READY_FOR_PICKUP` included), Quotations, Content/Testimonials/Banners, Admin Users & Audit Logs, and **JSON Database Backup**.
- **Multi-Language & Multi-Currency**: English (`en`), Amharic (`am`), and Chinese (`zh`) selector + USD, ETB, AED, EUR, and CNY currency conversion.
- **Telegram Bot Integration**: Unified Owner Control Center (14 modules including Add Suzuki/BYD Vehicle, Add Spare Part, Manage Stock/Prices, View/Reply Quotations) and Customer Service Bot (8 modules including Browse Suzuki/BYD, Check Compatibility, Request a Price, Track Order).

## Quick Start (Windows PowerShell)

```powershell
npm.cmd install
npx.cmd prisma generate
npx.cmd prisma db push --skip-generate
npm.cmd run db:seed
npm.cmd run verify
npm.cmd run dev
```

## Development Seed Accounts

- **Owner Dashboard (`/admin/login`)**: `owner@selispareparts.com` / `SeliOwner@2026!`
- **Customer Account (`/auth/login`)**: `customer@selispareparts.com` / `Customer@2026!`
- **Telegram Authorized Owner Numeric ID (Simulator)**: `100000001`

## Production PostgreSQL Deployment

1. Copy `prisma/schema.postgresql.prisma` to `prisma/schema.prisma`.
2. Set `DATABASE_URL` in `.env` to your managed PostgreSQL connection string.
3. Run `npx.cmd prisma generate; npx.cmd prisma db push; npm.cmd run db:seed`.
4. Configure `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, and `TELEGRAM_ADMIN_IDS` (numeric IDs only).
5. Build & start with `npm.cmd run build; npm.cmd run start`.
