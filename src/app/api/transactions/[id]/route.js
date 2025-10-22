import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Transaction from '@/models/Transaction';
import { verifyJwt } from '@/lib/jwt';
import cloudinary from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

// GET /api/transactions/[id] - Get single transaction
export async function GET(request, { params }) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    const { id } = params;

    const transaction = await Transaction.findById(id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .lean();

    if (!transaction) {
      return NextResponse.json({ success: false, message: 'Transaction not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      transaction
    });

  } catch (err) {
    console.error('Fetch transaction error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// PUT /api/transactions/[id] - Update transaction
export async function PUT(request, { params }) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    const { id } = params;

    // Handle both FormData and JSON
    const contentType = request.headers.get('content-type') || '';
    let updateData;
    let attachmentFiles = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      
      updateData = {
        type: formData.get('type'),
        category: formData.get('category'),
        amount: parseFloat(formData.get('amount')),
        description: formData.get('description'),
        paymentMethod: formData.get('paymentMethod'),
        referenceNumber: formData.get('referenceNumber'),
        relatedTo: formData.get('relatedTo'),
        relatedId: formData.get('relatedId'),
        relatedName: formData.get('relatedName'),
        transactionDate: formData.get('transactionDate'),
        notes: formData.get('notes')
      };

      // Handle new attachments
      const files = formData.getAll('attachments');
      attachmentFiles = files.filter(file => file && file.size > 0);
      
      // Get existing attachments to keep
      const keepAttachments = formData.get('keepAttachments');
      if (keepAttachments) {
        updateData.existingAttachments = JSON.parse(keepAttachments);
      }
    } else {
      updateData = await request.json();
    }

    const transaction = await Transaction.findById(id);
    if (!transaction) {
      return NextResponse.json({ success: false, message: 'Transaction not found' }, { status: 404 });
    }

    // Upload new attachments if provided
    let attachments = updateData.existingAttachments || transaction.attachments || [];
    if (attachmentFiles.length > 0) {
      for (const file of attachmentFiles) {
        try {
          const bytes = await file.arrayBuffer();
          const buffer = Buffer.from(bytes);
          
          const uploadResponse = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
              {
                resource_type: 'auto',
                folder: 'transaction-attachments',
                transformation: [
                  { quality: 'auto' }
                ]
              },
              (error, result) => {
                if (error) reject(error);
                else resolve(result);
              }
            ).end(buffer);
          });

          attachments.push({
            url: uploadResponse.secure_url,
            fileName: file.name
          });
        } catch (uploadError) {
          console.error('Error uploading attachment:', uploadError);
        }
      }
    }

    // Update transaction
    Object.assign(transaction, {
      ...updateData,
      attachments,
      updatedBy: payload.id
    });

    // Remove temporary fields
    delete transaction.existingAttachments;

    await transaction.save();

    const updatedTransaction = await Transaction.findById(id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .lean();

    return NextResponse.json({
      success: true,
      message: 'Transaction updated successfully',
      transaction: updatedTransaction
    });

  } catch (err) {
    console.error('Update transaction error:', err);
    return NextResponse.json({ 
      success: false, 
      message: 'Server error',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    }, { status: 500 });
  }
}

// DELETE /api/transactions/[id] - Delete (soft delete) transaction
export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();

    const auth = request.headers.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    
    if (!token) {
      return NextResponse.json({ success: false, message: 'Authorization token required' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload?.id) {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    const { id } = params;

    const transaction = await Transaction.findById(id);
    if (!transaction) {
      return NextResponse.json({ success: false, message: 'Transaction not found' }, { status: 404 });
    }

    // Soft delete
    transaction.isActive = false;
    transaction.updatedBy = payload.id;
    await transaction.save();

    return NextResponse.json({
      success: true,
      message: 'Transaction deleted successfully'
    });

  } catch (err) {
    console.error('Delete transaction error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}


