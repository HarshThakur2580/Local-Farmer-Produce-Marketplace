import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Farmer from '@/models/Farmer';
import Product from '@/models/Product';
import { getCurrentUser } from '@/lib/server/authSession';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ message: 'Farmer not found.' }, { status: 404 });

  try {
    await dbConnect();
    const [farmer, products, currentUser] = await Promise.all([
      Farmer.findById(id),
      Product.find({ farmerId: id, status: 'active' }).sort({ createdAt: -1 }),
      getCurrentUser(),
    ]);
    if (!farmer) return NextResponse.json({ message: 'Farmer not found.' }, { status: 404 });
    const isOwner = Boolean(currentUser && farmer.owner && farmer.owner.toString() === currentUser._id.toString());

    return NextResponse.json({
      farmer: { ...farmer.toJSON(), totalProducts: products.length, isOwner },
      products: products.map((product) => product.toJSON()),
    });
  } catch (error) {
    console.error('Farmer detail error:', error);
    return NextResponse.json({ message: 'Unable to load farmer.' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ message: 'Farmer profile not found.' }, { status: 404 });
  }

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: 'Sign in required.' }, { status: 401 });
    }

    await dbConnect();
    const farmer = await Farmer.findById(id);
    if (!farmer) {
      return NextResponse.json({ message: 'Farmer profile not found.' }, { status: 404 });
    }
    if (!farmer.owner || farmer.owner.toString() !== user._id.toString()) {
      return NextResponse.json({ message: 'Only the farm owner can edit this farm profile.' }, { status: 403 });
    }

    const body = await request.json();
    const farmName = typeof body.farmName === 'string' ? body.farmName.trim() : farmer.farmName;
    const location = typeof body.location === 'string' ? body.location.trim() : farmer.location;
    const bio = typeof body.bio === 'string' ? body.bio.trim() : farmer.bio;
    const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : farmer.phone;
    const yearsActive =
      body.yearsActive !== undefined && body.yearsActive !== '' ? Number(body.yearsActive) : farmer.yearsActive;
    const specialties = Array.isArray(body.specialties)
      ? body.specialties.map((s) => String(s).trim()).filter(Boolean).slice(0, 12)
      : typeof body.specialties === 'string'
      ? body.specialties
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 12)
      : farmer.specialties;

    if (farmName.length < 2 || farmName.length > 120) {
      return NextResponse.json({ message: 'Farm name must be between 2 and 120 characters.' }, { status: 400 });
    }
    if (location.length < 2 || location.length > 160) {
      return NextResponse.json({ message: 'Location must be between 2 and 160 characters.' }, { status: 400 });
    }
    if (bio.length < 20 || bio.length > 1500) {
      return NextResponse.json({ message: 'About the Farm bio must be at least 20 characters.' }, { status: 400 });
    }
    if (!Number.isInteger(yearsActive) || yearsActive < 0 || yearsActive > 100) {
      return NextResponse.json({ message: 'Years of experience must be a whole number between 0 and 100.' }, { status: 400 });
    }

    farmer.farmName = farmName;
    farmer.location = location;
    farmer.bio = bio;
    farmer.phone = phone;
    farmer.yearsActive = yearsActive;
    farmer.specialties = specialties;
    await farmer.save();

    // Sync updated farmName and location to this farmer's products
    await Product.updateMany(
      { farmerId: farmer._id },
      { $set: { farmerName: farmer.farmName, location: farmer.location } }
    );

    const activeProductsCount = await Product.countDocuments({ farmerId: farmer._id, status: 'active' });
    return NextResponse.json({
      farmer: { ...farmer.toJSON(), totalProducts: activeProductsCount, isOwner: true },
    });
  } catch (error) {
    console.error('Farmer update error:', error);
    return NextResponse.json({ message: 'Unable to update farm profile.' }, { status: 500 });
  }
}
