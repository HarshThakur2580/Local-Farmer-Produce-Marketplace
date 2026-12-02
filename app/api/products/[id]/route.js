import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import Category from '@/models/Category';
import Review from '@/models/Review';
import { getCurrentUser } from '@/lib/server/authSession';

export const dynamic = 'force-dynamic';

async function deleteImageKitFile(fileId) {
  const privateKey = (process.env.IMAGEKIT_PRIVATE_KEY || '').trim();
  if (!fileId || !privateKey) return;
  try {
    const authHeader = Buffer.from(`${privateKey}:`).toString('base64');
    await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Basic ${authHeader}` },
    });
  } catch (err) {
    console.error('ImageKit cleanup error:', err);
  }
}

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ message: 'Product not found.' }, { status: 404 });
  }
  try {
    await dbConnect();
    const product = await Product.findById(id);
    if (!product) return NextResponse.json({ message: 'Product not found.' }, { status: 404 });
    return NextResponse.json({ product: product.toJSON() });
  } catch (error) {
    console.error('Product fetch error:', error);
    return NextResponse.json({ message: 'Unable to load product.' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ message: 'Product not found.' }, { status: 404 });
  }

  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ message: 'Sign in required.' }, { status: 401 });
    if (user.status === 'Suspended') {
      return NextResponse.json({ message: 'Suspended accounts cannot edit listings.' }, { status: 403 });
    }

    await dbConnect();
    const product = await Product.findById(id);
    if (!product) return NextResponse.json({ message: 'Product not found.' }, { status: 404 });

    if (!product.createdBy || product.createdBy.toString() !== user._id.toString()) {
      return NextResponse.json({ message: 'Only the farmer who created this listing can edit it.' }, { status: 403 });
    }

    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : product.name;
    const description = typeof body.description === 'string' ? body.description.trim() : product.description;
    const rawCategory = typeof body.category === 'string' ? body.category.trim() : product.category;
    const unit = typeof body.unit === 'string' ? body.unit.trim() : product.unit;
    const price = body.price !== undefined ? Number(body.price) : product.price;
    const stock = body.stock !== undefined ? Number(body.stock) : product.stock;
    const isOrganic = body.isOrganic !== undefined ? Boolean(body.isOrganic) : product.isOrganic;

    if (name.length < 2 || name.length > 120) {
      return NextResponse.json({ message: 'Product name must be between 2 and 120 characters.' }, { status: 400 });
    }
    if (description.length < 10 || description.length > 1000) {
      return NextResponse.json({ message: 'Description must be at least 10 characters.' }, { status: 400 });
    }
    if (!rawCategory || rawCategory.length > 80 || !unit || unit.length > 40) {
      return NextResponse.json({ message: 'Category and selling unit are required.' }, { status: 400 });
    }
    if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) {
      return NextResponse.json({ message: 'Enter a valid price greater than 0.' }, { status: 400 });
    }
    if (!Number.isInteger(stock) || stock < 0 || stock > 1_000_000) {
      return NextResponse.json({ message: 'Stock must be a whole number of 0 or more.' }, { status: 400 });
    }

    // Match canonical Admin category name case-insensitively
    const slug = rawCategory.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'general';
    const existingCategory = await Category.findOne({
      $or: [
        { slug },
        { name: { $regex: `^${rawCategory.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
      ],
    });
    const canonicalCategory = existingCategory ? existingCategory.name : rawCategory;

    // Handle image change & clean up replaced ImageKit file
    const previousFileId = product.imageFileId || '';
    const nextImage = typeof body.image === 'string' ? body.image.trim() : product.image;
    const nextFileId =
      typeof body.imageFileId === 'string'
        ? body.imageFileId.trim()
        : nextImage === product.image
        ? previousFileId
        : '';

    if (previousFileId && previousFileId !== nextFileId) {
      deleteImageKitFile(previousFileId);
    }

    // Farmers may pause/resume active listings, but cannot self-approve pending/rejected listings
    if (
      (body.status === 'active' || body.status === 'inactive') &&
      (product.status === 'active' || product.status === 'inactive')
    ) {
      product.status = body.status;
    }

    product.name = name;
    product.description = description;
    product.category = canonicalCategory;
    product.unit = unit;
    product.price = price;
    product.stock = stock;
    product.isOrganic = isOrganic;
    product.image = nextImage;
    product.imageFileId = nextFileId;
    await product.save();

    return NextResponse.json({ product: product.toJSON() });
  } catch (error) {
    console.error('Product update error:', error);
    return NextResponse.json({ message: 'Unable to update product.' }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ message: 'Product not found.' }, { status: 404 });
  }

  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ message: 'Sign in required.' }, { status: 401 });

    await dbConnect();
    const product = await Product.findById(id);
    if (!product) return NextResponse.json({ message: 'Product not found.' }, { status: 404 });

    if (!product.createdBy || product.createdBy.toString() !== user._id.toString()) {
      return NextResponse.json({ message: 'Only the farmer who created this listing can delete it.' }, { status: 403 });
    }

    const fileId = product.imageFileId;
    await Product.findByIdAndDelete(product._id);
    await Review.deleteMany({ productId: product._id });
    if (fileId) deleteImageKitFile(fileId);

    return NextResponse.json({ ok: true, id: product._id.toString() });
  } catch (error) {
    console.error('Product delete error:', error);
    return NextResponse.json({ message: 'Unable to delete product.' }, { status: 500 });
  }
}
