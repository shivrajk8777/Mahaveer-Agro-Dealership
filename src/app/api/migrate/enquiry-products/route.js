import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongoose";
import Enquiry from "@/models/Enquiry";
import Product from "@/models/Product";
import { verifyJwt } from "@/lib/jwt";

// GET - Migrate enquiry product names
export async function GET(request) {
    try {
        // Verify admin authentication
        // const token = request.headers.get("authorization")?.split(" ")[1];
        // if (!token) {
        //     return NextResponse.json(
        //         { success: false, message: "Unauthorized - No token provided" },
        //         { status: 401 }
        //     );
        // }

        // const decoded = verifyJwt(token);
        // if (!decoded || decoded.role !== "admin") {
        //     return NextResponse.json(
        //         { success: false, message: "Unauthorized - Admin access required" },
        //         { status: 403 }
        //     );
        // }

        await connectToDatabase();

        // Get all enquiries
        const enquiries = await Enquiry.find({}).lean();

        let updatedCount = 0;
        let skippedCount = 0;
        let errorCount = 0;
        const logs = [];

        logs.push(`Found ${enquiries.length} enquiries`);

        for (const enquiry of enquiries) {
            try {
                if (!enquiry.products || enquiry.products.length === 0) {
                    logs.push(`⏭️ Skipping enquiry ${enquiry.enquiryNumber} - No products`);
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
                            productName: product.name,
                        });
                        needsUpdate = true;
                        logs.push(`✓ Added product name: "${product.name}" for enquiry ${enquiry.enquiryNumber}`);
                    } else {
                        logs.push(`⚠️ Product not found for ID: ${productEntry.product} in enquiry ${enquiry.enquiryNumber}`);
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
                    logs.push(`✅ Updated enquiry ${enquiry.enquiryNumber}`);
                } else {
                    logs.push(`⏭️ Skipping enquiry ${enquiry.enquiryNumber} - Already has product names`);
                    skippedCount++;
                }
            } catch (error) {
                logs.push(`❌ Error processing enquiry ${enquiry.enquiryNumber}: ${error.message}`);
                errorCount++;
            }
        }

        return NextResponse.json({
            success: true,
            message: "Migration completed successfully",
            summary: {
                totalProcessed: enquiries.length,
                updated: updatedCount,
                skipped: skippedCount,
                errors: errorCount,
            },
            logs: logs,
        });

    } catch (error) {
        console.error("Migration error:", error);
        return NextResponse.json(
            {
                success: false,
                message: "Migration failed",
                error: error.message
            },
            { status: 500 }
        );
    }
}
