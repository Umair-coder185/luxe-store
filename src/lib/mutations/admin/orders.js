import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import mongoose from 'mongoose';
import { releaseReservationsForOrder } from '@/lib/mutations/order/inventoryReservation';

const ALLOWED_TRANSITIONS = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export async function updateOrderStatus(id, { status, note }) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { error: 'Invalid order ID', status: 400 };
  }

  await dbConnect();
  
  // Use a transaction or optimistic concurrency if extremely high volume,
  // but for admin panel fetching the current doc and saving is standard.
  const order = await Order.findById(id);
  
  if (!order) {
    return { error: 'Order not found', status: 404 };
  }

  const currentStatus = order.status;
  const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];
  
  if (!allowedNext.includes(status)) {
    return { 
      error: `Invalid transition. Cannot move from '${currentStatus}' to '${status}'`, 
      status: 409 
    };
  }

  // Prevent unpaid orders from being accidentally marked as shipped or delivered
  if (
    (status === 'shipped' || status === 'delivered') &&
    order.paymentStatus !== 'paid'
  ) {
    return {
      error: `Cannot mark an unpaid order as '${status}'. Payment must be verified ('paid') before shipping or delivery.`,
      status: 409,
    };
  }
  
  order.status = status;
  order.statusHistory.push({
    status,
    changedAt: new Date(),
    note: note || undefined,
  });
  
  await order.save();

  if (status === 'cancelled') {
    await releaseReservationsForOrder(order._id, 'order_cancelled');
  }
  
  return { success: true, order: order.toObject() };
}
