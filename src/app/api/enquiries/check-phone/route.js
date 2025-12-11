import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Enquiry from '@/models/Enquiry';
import EnquiryCustomer from '@/models/EnquiryCustomer';
import { verifyJwt } from '@/lib/jwt';

// GET - Check if phone number has existing enquiry
export async function GET(request) {
    try {
        await connectToDatabase();

        const auth = request.headers.get('authorization') || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;

        if (!token) {
            return NextResponse.json(
                { success: false, message: 'Access token required' },
                { status: 401 }
            );
        }

        const decoded = await verifyJwt(token);
        if (!decoded || !decoded.id) {
            return NextResponse.json(
                { success: false, message: 'Invalid or expired token' },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(request.url);
        const phone = searchParams.get('phone');

        if (!phone) {
            return NextResponse.json(
                { success: false, message: 'Phone number is required' },
                { status: 400 }
            );
        }

        // Check if phone number has existing enquiry
        const existingEnquiry = await Enquiry.findOne({
            phone: phone.trim(),
            isActive: true
        }).populate('assignedTo', 'firstName lastName email');

        // Check if customer exists in EnquiryCustomer collection
        const existingCustomer = await EnquiryCustomer.findOne({
            phone: phone.trim(),
            isActive: true
        }).populate('assignedEmployee', 'firstName lastName email');

        // If no enquiry and no customer exists, phone is available
        if (!existingEnquiry && !existingCustomer) {
            return NextResponse.json({
                success: true,
                exists: false,
                message: 'Phone number is available'
            }, { status: 200 });
        }

        // If enquiry exists
        if (existingEnquiry) {
            let message = 'इस number से enquiry already created है';
            let assignedEmployeeName = null;

            if (existingEnquiry.assignedTo) {
                assignedEmployeeName = `${existingEnquiry.assignedTo.firstName} ${existingEnquiry.assignedTo.lastName}`;

                // Check if assigned to different employee
                if (existingEnquiry.assignedTo._id.toString() !== decoded.id) {
                    message = `ये customer पहले से ${assignedEmployeeName} को assigned है`;
                }
            }

            return NextResponse.json({
                success: true,
                exists: true,
                hasEnquiry: true,
                message: message,
                enquiry: {
                    enquiryNumber: existingEnquiry.enquiryNumber,
                    name: existingEnquiry.name,
                    assignedTo: assignedEmployeeName
                }
            }, { status: 200 });
        }

        // If only customer exists (no enquiry yet)
        if (existingCustomer) {
            let message = 'इस number का customer पहले से exist करता है';
            let assignedEmployeeName = null;

            if (existingCustomer.assignedEmployee) {
                assignedEmployeeName = `${existingCustomer.assignedEmployee.firstName} ${existingCustomer.assignedEmployee.lastName}`;

                // Check if assigned to different employee
                if (existingCustomer.assignedEmployee._id.toString() !== decoded.id) {
                    message = `ये customer पहले से ${assignedEmployeeName} को assigned है`;
                }
            }

            return NextResponse.json({
                success: true,
                exists: true,
                hasEnquiry: false,
                message: message,
                customer: {
                    name: existingCustomer.name,
                    assignedTo: assignedEmployeeName
                }
            }, { status: 200 });
        }

        return NextResponse.json({
            success: true,
            exists: false,
            message: 'Phone number is available'
        }, { status: 200 });

    } catch (error) {
        console.error('GET /api/enquiries/check-phone error:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to check phone number' },
            { status: 500 }
        );
    }
}
