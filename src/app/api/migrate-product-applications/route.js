import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Dealer from '@/models/Dealer';
import ProductApplication from '@/models/ProductApplication';

export const dynamic = 'force-dynamic';

// This route is for a one-time migration to populate ProductApplication for existing dealers
export async function POST(request) {
  try {
    await connectToDatabase();

    // Optional: Add authentication/authorization here if this route should only be run by an admin
    // For simplicity, it's open for now, but in production, it should be protected.

    const dealers = await Dealer.find({
      productRange: { $exists: true, $ne: [] }, // Dealers with existing productRange
      approvedProducts: { $exists: false } // Only migrate if approvedProducts doesn't exist yet
    }).populate('productRange').lean();

    let migratedCount = 0;
    let updatedDealerCount = 0;

    for (const dealer of dealers) {
      const newApplications = [];
      const approvedProductIds = [];

      for (const productId of dealer.productRange) {
        // Check if an application already exists to prevent duplicates on re-run
        const existingApplication = await ProductApplication.findOne({
          dealerId: dealer._id,
          productId: productId._id,
          isInitialRegistration: true,
        });

        if (!existingApplication) {
          newApplications.push({
            dealerId: dealer._id,
            productId: productId._id,
            status: 'pending', // All existing products start as pending
            isInitialRegistration: true,
            reviewNotes: 'Migrated from existing productRange - requires admin approval'
          });
        }
        approvedProductIds.push(productId._id);
      }

      if (newApplications.length > 0) {
        await ProductApplication.insertMany(newApplications);
        migratedCount += newApplications.length;
      }

      // Update the dealer's approvedProducts field (empty for now, will be populated when approved)
      await Dealer.findByIdAndUpdate(dealer._id, {
        $set: { approvedProducts: [] }
      });
      updatedDealerCount++;
    }

    return NextResponse.json({
      success: true,
      message: `Migration complete. ${migratedCount} product applications created and ${updatedDealerCount} dealers updated.`,
      migratedCount,
      updatedDealerCount,
    });

  } catch (error) {
    console.error('Migration error:', error);
    return NextResponse.json({ success: false, message: 'Migration failed', error: error.message }, { status: 500 });
  }
}
