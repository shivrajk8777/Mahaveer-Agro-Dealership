import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import EnquiryCustomer from '@/models/EnquiryCustomer';
import User from '@/models/User';

export async function GET(request) {
    try {
        await connectToDatabase();

        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '100');
        const skip = parseInt(searchParams.get('skip') || '0');

        // Access the raw collection directly
        const oldEnquiriesCollection = mongoose.connection.db.collection('old-enquiries');

        // Fetch batch of legacy enquiries
        const legacyEnquiries = await oldEnquiriesCollection
            .find({})
            .skip(skip)
            .limit(limit)
            .toArray();

        if (!legacyEnquiries || legacyEnquiries.length === 0) {
            return NextResponse.json({
                success: true,
                message: 'No legacy enquiries found to import (check limit/skip)',
                results: { total: 0, created: 0, errors: [] }
            });
        }

        const results = {
            total: legacyEnquiries.length,
            created: 0,
            skipped: 0,
            errors: [],
        };

        // Find the default super admin for assignment if agent not found
        // Trying to find by specific email first, or any admin
        const superAdminEmail = 'jangidrajat0@gmail.com';
        let defaultAssignee = await User.findOne({ email: superAdminEmail });

        if (!defaultAssignee) {
            defaultAssignee = await User.findOne({ role: 'admin' });
        }

        if (!defaultAssignee) {
            return NextResponse.json(
                { success: false, message: 'Default assignee (admin) not found in system.' },
                { status: 500 }
            );
        }

        for (const item of legacyEnquiries) {
            try {
                // Check if enquiry already exists by Enquiry Number (avoid duplicates)
                const existingEnquiry = await Enquiry.findOne({ enquiryNumber: String(item.EnqNo) });
                if (existingEnquiry) {
                    results.skipped++;
                    continue;
                }

                // 1. Resolve Agent
                let assignedToId = defaultAssignee._id;
                if (item.agentEmail) {
                    const agent = await User.findOne({ email: item.agentEmail.trim().toLowerCase() });
                    if (agent) {
                        assignedToId = agent._id;
                    }
                }

                // 2. Resolve/Create Customer
                let customerId = null;
                const phone = item.MobNo ? String(item.MobNo).trim() : null;

                if (phone) {
                    let existingCustomer = await EnquiryCustomer.findOne({ phone: phone });

                    if (existingCustomer) {
                        customerId = existingCustomer._id;
                    } else {
                        // Create new customer
                        const newCustomer = new EnquiryCustomer({
                            name: item.Name || 'Unknown Customer',
                            email: `legacy_${phone}@mahaveeragro.com`, // Placeholder email
                            phone: phone,
                            assignedEmployee: assignedToId,
                            createdBy: defaultAssignee._id,
                            alternativePhone: item.OtherMobNo || null,
                        });

                        await newCustomer.save();
                        customerId = newCustomer._id;
                    }
                } else {
                    results.errors.push(`EnqNo ${item.EnqNo}: Missing Phone Number`);
                    continue;
                }

                // 3. Create Enquiry
                // Map Status
                let status = 'assigned';
                const legacyStatus = item.EnqStatus ? item.EnqStatus.toLowerCase() : '';
                if (legacyStatus.includes('assign')) status = 'assigned';
                else if (legacyStatus.includes('pending')) status = 'pending';
                else if (legacyStatus.includes('process')) status = 'inprocess';
                else if (legacyStatus.includes('done') || legacyStatus.includes('deal')) status = 'deal-done';
                else if (legacyStatus.includes('closed') || legacyStatus.includes('cancel')) status = 'closed';
                else if (legacyStatus.includes('review')) status = 'under-review';

                let modifiedDate = new Date();

                // Helper to parse "Nov 17 2025 11:58AM"
                const parseLegacyDate = (dateStr) => {
                    if (!dateStr) return null;
                    try {
                        // try standard first
                        const stdDate = new Date(dateStr);
                        if (!isNaN(stdDate.getTime())) return stdDate;

                        // Custom parse for "Nov 17 2025 11:58AM"
                        // Regex to match: Month Day Year Hour:MinuteAM/PM
                        const regex = /([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})\s+(\d{1,2}):(\d{2})\s?(AM|PM)/i;
                        const match = dateStr.match(regex);

                        if (match) {
                            const months = {
                                'jan': 0, 'feb': 1, 'mar': 2, 'apr': 3, 'may': 4, 'jun': 5,
                                'jul': 6, 'aug': 7, 'sep': 8, 'oct': 9, 'nov': 10, 'dec': 11
                            };
                            const monthStr = match[1].toLowerCase();
                            const day = parseInt(match[2]);
                            const year = parseInt(match[3]);
                            let hour = parseInt(match[4]);
                            const minute = parseInt(match[5]);
                            const meridiem = match[6].toUpperCase();

                            if (months[monthStr] !== undefined) {
                                if (meridiem === 'PM' && hour < 12) hour += 12;
                                if (meridiem === 'AM' && hour === 12) hour = 0;

                                const d = new Date(year, months[monthStr], day, hour, minute);
                                if (!isNaN(d.getTime())) return d;
                            }
                        }
                        return null;
                    } catch (e) {
                        return null;
                    }
                };

                if (item.ModifiedDate) {
                    const parsed = parseLegacyDate(item.ModifiedDate);
                    if (parsed) {
                        modifiedDate = parsed;
                    } else {
                        console.warn(`Invalid Date format for EnqNo ${item.EnqNo}: ${item.ModifiedDate}, falling back to now.`);
                    }
                }

                const newEnquiry = new Enquiry({
                    enquiryNumber: String(item.EnqNo),
                    name: item.Name || 'Unknown',
                    phone: phone,
                    email: `legacy_${phone}@mahaveeragro.com`, // Dummy email
                    message: item.Msg || item.msg || item.MSG || '',
                    remarks: item.Remarks || item.remarks || item.REMARKS || '',
                    status: status,
                    createdBy: defaultAssignee._id,
                    assignedTo: assignedToId,
                    createdAt: modifiedDate,
                    updatedAt: modifiedDate,
                    isActive: true,
                    products: [],
                    spares: []
                });

                await newEnquiry.save();
                results.created++;

            } catch (err) {
                console.error(`Error importing ${item.EnqNo}:`, err);
                if (err.code === 11000) {
                    results.errors.push(`EnqNo ${item.EnqNo}: Duplicate`);
                } else {
                    results.errors.push(`EnqNo ${item.EnqNo}: ${err.message}`);
                }
            }
        }

        return NextResponse.json({
            success: true,
            results
        });

    } catch (error) {
        console.error('Import API Error:', error);
        return NextResponse.json(
            { success: false, message: 'Server Error during import' },
            { status: 500 }
        );
    }
}
