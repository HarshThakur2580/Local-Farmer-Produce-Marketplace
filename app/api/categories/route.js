import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Category from '@/models/Category';
import Product from '@/models/Product';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await dbConnect();
    const [categoryDocs, productDocs] = await Promise.all([
      Category.find({ status: 'Active' }).sort({ name: 1 }).lean(),
      Product.find({ status: 'active' }).select('category').lean(),
    ]);

    const countsByLower = new Map();
    for (const p of productDocs) {
      const key = (p.category || '').trim().toLowerCase();
      if (!key) continue;
      countsByLower.set(key, (countsByLower.get(key) || 0) + 1);
    }

    const byLower = new Map();
    for (const cat of categoryDocs) {
      const key = cat.name.trim().toLowerCase();
      byLower.set(key, {
        id: cat._id.toString(),
        name: cat.name,
        slug: cat.slug,
        description: cat.description || '',
        productsCount: countsByLower.get(key) || 0,
      });
    }

    for (const p of productDocs) {
      const raw = (p.category || '').trim();
      const key = raw.toLowerCase();
      if (!key || byLower.has(key)) continue;
      const slug = key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'general';
      byLower.set(key, {
        id: `derived-${slug}`,
        name: raw,
        slug,
        description: '',
        productsCount: countsByLower.get(key) || 0,
      });
    }

    const categories = Array.from(byLower.values()).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    );

    return NextResponse.json({ categories });
  } catch (error) {
    console.error('Categories fetch error:', error);
    return NextResponse.json({ message: 'Unable to load categories.' }, { status: 500 });
  }
}
