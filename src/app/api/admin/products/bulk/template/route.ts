import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const HEADERS = [
  'name',
  'sku',
  'manufacturer',
  'category',
  'partNumber',
  'oemNumber',
  'productType',
  'condition',
  'yearFrom',
  'yearTo',
  'originalPrice',
  'sellingPrice',
  'stockQuantity',
  'warrantyInfo',
  'description',
  'imageUrl',
  'status',
];

const SAMPLE_ROWS = [
  {
    name: 'Suzuki Swift Air Filter Element',
    sku: 'SELI-BULK-SZ01',
    manufacturer: 'SUZUKI',
    category: 'Engine and Mechanical',
    partNumber: '13780-52R00',
    oemNumber: '13780-52R00-000',
    productType: 'GENUINE',
    condition: 'NEW',
    yearFrom: 2018,
    yearTo: 2024,
    originalPrice: 28,
    sellingPrice: 22,
    stockQuantity: 30,
    warrantyInfo: '6-Month Warranty',
    description: 'Genuine Suzuki paper air intake filter element for Swift ZC83S K12M engine.',
    imageUrl: '/images/cat-maintenance.png',
    status: 'PUBLISHED',
  },
  {
    name: 'BYD Atto 3 Cabin Air Filter',
    sku: 'SELI-BULK-BYD01',
    manufacturer: 'BYD',
    category: 'Interior and Accessories',
    partNumber: 'SC2E-8121100',
    oemNumber: 'SC2E-8121100-A',
    productType: 'OEM',
    condition: 'NEW',
    yearFrom: 2022,
    yearTo: 2025,
    originalPrice: 32,
    sellingPrice: 25,
    stockQuantity: 40,
    warrantyInfo: '6-Month Warranty',
    description: 'Activated carbon PM2.5 cabin filter for BYD Atto 3 / Yuan Plus.',
    imageUrl: '/images/cat-interior.png',
    status: 'DRAFT',
  },
];

export async function GET(req: Request) {
  const { errorResponse } = await requireAdmin('products.manage');
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const format = (searchParams.get('format') || 'xlsx').toLowerCase();

  const ws = XLSX.utils.json_to_sheet(SAMPLE_ROWS, { header: HEADERS });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'SpareParts');

  if (format === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(ws);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="seli-spare-parts-template.csv"',
      },
    });
  }

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="seli-spare-parts-template.xlsx"',
    },
  });
}
