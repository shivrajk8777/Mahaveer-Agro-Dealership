import { connectToDatabase } from '../src/lib/mongoose.js';
import Enquiry from '../src/models/Enquiry.js';
import Product from '../src/models/Product.js';

async function migrateEnquiryProductNames() {
    try {
        console.log('🔄 Connecting to MongoDB...');
        await connectToDatabase();
        console.log('✅ Connected to MongoDB\n');

        // Get all enquiries
        console.log('📋 Fetching enquiries...');
        const enquiries = await Enquiry.find({}).lean();
        console.log(`Found ${enquiries.length} enquiries\n`);

        let updatedCount = 0;
        let skippedCount = 0;
        let errorCount = 0;

        for (const enquiry of enquiries) {
            try {
                if (!enquiry.products || enquiry.products.length === 0) {
                    console.log(`⏭️  Skipping enquiry ${enquiry.enquiryNumber} - No products`);
                    skippedCount++;
                    continue;
                }

                let needsUpdate = false;
                const updatedProducts = [];

                for (const productEntry of enquiry.products) {
                    // Check if productName already exists
                    if (productEntry.productName) {
                        updatedProducts.push(productEntry);
                        continue;
                    }

                    // Fetch product details
                    const product = await Product.findById(productEntry.product);

                    if (product) {
                        updatedProducts.push({
                            ...productEntry,
                            productName: product.name, // Add product name
                        });
                        needsUpdate = true;
                        console.log(`  ✓ Added product name: "${product.name}" for enquiry ${enquiry.enquiryNumber}`);
                    } else {
                        console.log(`  ⚠️  Product not found for ID: ${productEntry.product} in enquiry ${enquiry.enquiryNumber}`);
                        updatedProducts.push(productEntry);
                    }
                }

                // Update enquiry if needed
                if (needsUpdate) {
                    await Enquiry.findByIdAndUpdate(
                        enquiry._id,
                        { $set: { products: updatedProducts } }
                    );
                    updatedCount++;
                    console.log(`✅ Updated enquiry ${enquiry.enquiryNumber}\n`);
                } else {
                    console.log(`⏭️  Skipping enquiry ${enquiry.enquiryNumber} - Already has product names\n`);
                    skippedCount++;
                }
            } catch (error) {
                console.error(`❌ Error processing enquiry ${enquiry.enquiryNumber}:`, error.message);
                errorCount++;
            }
        }

        console.log('\n' + '='.repeat(50));
        console.log('📊 Migration Summary:');
        console.log('='.repeat(50));
        console.log(`Total enquiries processed: ${enquiries.length}`);
        console.log(`✅ Successfully updated: ${updatedCount}`);
        console.log(`⏭️  Skipped (no update needed): ${skippedCount}`);
        console.log(`❌ Errors: ${errorCount}`);
        console.log('='.repeat(50));

    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    } finally {
        console.log('\n✅ Migration completed!');
        process.exit(0);
    }
}

// Run migration
console.log('🚀 Starting Enquiry Product Name Migration Script...\n');
migrateEnquiryProductNames();
