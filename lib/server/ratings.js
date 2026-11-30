import mongoose from 'mongoose';
import Review from '@/models/Review';
import Product from '@/models/Product';
import Farmer from '@/models/Farmer';

export async function recalculateProductAndFarmerRatings(productId, farmerId = null) {
  if (!mongoose.isValidObjectId(productId)) return { rating: 0, reviews: 0 };

  const productObjectId = new mongoose.Types.ObjectId(productId);
  const stats = await Review.aggregate([
    { $match: { productId: productObjectId, status: 'Approved' } },
    { $group: { _id: '$productId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const rating = stats.length ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const reviews = stats.length ? stats[0].count : 0;

  const updatedProduct = await Product.findByIdAndUpdate(
    productObjectId,
    { $set: { rating, reviews } },
    { new: true }
  );

  const targetFarmerId = farmerId || updatedProduct?.farmerId;
  if (targetFarmerId && mongoose.isValidObjectId(targetFarmerId)) {
    const farmerObjectId = new mongoose.Types.ObjectId(targetFarmerId);
    const farmerStats = await Review.aggregate([
      { $match: { farmerId: farmerObjectId, status: 'Approved' } },
      { $group: { _id: '$farmerId', avgRating: { $avg: '$rating' } } },
    ]);
    const farmerRating = farmerStats.length ? Math.round(farmerStats[0].avgRating * 10) / 10 : 0;
    await Farmer.findByIdAndUpdate(farmerObjectId, { $set: { rating: farmerRating } });
  }

  return { rating, reviews };
}
