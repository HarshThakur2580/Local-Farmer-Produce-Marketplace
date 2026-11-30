import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Review from '@/models/Review';
import Product from '@/models/Product';
import { getCurrentUser } from '@/lib/server/authSession';
import { recalculateProductAndFarmerRatings } from '@/lib/server/ratings';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    await dbConnect();
    const query = { status: 'Approved' };
    if (productId) {
      if (!mongoose.isValidObjectId(productId)) {
        return NextResponse.json({ message: 'Invalid product ID.' }, { status: 400 });
      }
      query.productId = productId;
    }

    const reviews = await Review.find(query).sort({ createdAt: -1 }).limit(100);
    return NextResponse.json({
      reviews: reviews.map((r) => r.toJSON()),
    });
  } catch (error) {
    console.error('Reviews fetch error:', error);
    return NextResponse.json({ message: 'Unable to load reviews.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: 'Please sign in to rate products.' }, { status: 401 });
    }
    if (user.status === 'Suspended') {
      return NextResponse.json({ message: 'Suspended accounts cannot submit reviews.' }, { status: 403 });
    }

    const body = await request.json();
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    const rating = Number(body.rating);
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';

    if (!mongoose.isValidObjectId(productId)) {
      return NextResponse.json({ message: 'Invalid product selected.' }, { status: 400 });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ message: 'Please choose a star rating from 1 to 5.' }, { status: 400 });
    }
    if (comment.length < 3 || comment.length > 1000) {
      return NextResponse.json({ message: 'Please write a short review (at least 3 characters).' }, { status: 400 });
    }

    await dbConnect();
    const product = await Product.findById(productId);
    if (!product) {
      return NextResponse.json({ message: 'Product not found.' }, { status: 404 });
    }

    if (product.createdBy && product.createdBy.toString() === user._id.toString()) {
      return NextResponse.json(
        { message: 'You cannot rate your own product listing. Sign in with a customer account to submit ratings.' },
        { status: 403 }
      );
    }

    const review = await Review.findOneAndUpdate(
      { productId: product._id, customerId: user._id },
      {
        $set: {
          productName: product.name,
          farmerId: product.farmerId || null,
          farmerName: product.farmerName || '',
          customerName: user.fullName,
          rating,
          comment,
          status: 'Approved',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const summary = await recalculateProductAndFarmerRatings(product._id, product.farmerId);

    return NextResponse.json(
      {
        review: review.toJSON(),
        rating: summary.rating,
        reviewsCount: summary.reviews,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Review submission error:', error);
    return NextResponse.json({ message: 'Unable to save review.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: 'Sign in to report a review.' }, { status: 401 });
    }

    const body = await request.json();
    const reviewId = typeof body.reviewId === 'string' ? body.reviewId.trim() : '';
    if (!mongoose.isValidObjectId(reviewId)) {
      return NextResponse.json({ message: 'Invalid review ID.' }, { status: 400 });
    }

    await dbConnect();
    const review = await Review.findByIdAndUpdate(
      reviewId,
      { $inc: { reportCount: 1 }, $set: { status: 'Flagged' } },
      { new: true }
    );
    if (!review) {
      return NextResponse.json({ message: 'Review not found.' }, { status: 404 });
    }

    await recalculateProductAndFarmerRatings(review.productId, review.farmerId);
    return NextResponse.json({ review: review.toJSON() });
  } catch (error) {
    console.error('Review report error:', error);
    return NextResponse.json({ message: 'Unable to report review.' }, { status: 500 });
  }
}
