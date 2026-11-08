import dbConnect from "@/lib/db";
import Order from "@/models/Order";
import { verifyOrderConfirmationToken } from "@/lib/auth/orderConfirmationCookie";

const ORDER_NUMBER_REGEX = /^ORD-\d{8}-[A-Z0-9]{4,12}$/;

/**
 * Retrieves an order confirmation DTO ONLY if the caller is authorized via:
 * 1. A valid, cryptographically signed HttpOnly confirmation token matching the exact orderId & orderNumber, OR
 * 2. An authenticated session whose user._id owns the registered order.
 *
 * Predictable order numbers alone NEVER grant access.
 */
export async function getOrderConfirmation({
  orderNumber,
  confirmationToken = null,
  sessionUser = null,
  tokenOptions = {},
}) {
  if (!orderNumber || typeof orderNumber !== "string") {
    return { authorized: false, reason: "missing_order_number", order: null };
  }

  const normalizedOrderNumber = orderNumber.trim().toUpperCase();
  if (!ORDER_NUMBER_REGEX.test(normalizedOrderNumber)) {
    return { authorized: false, reason: "invalid_order_number", order: null };
  }

  await dbConnect();

  const order = await Order.findOne({ orderNumber: normalizedOrderNumber })
    .populate("user", "firstName lastName email")
    .lean();

  if (!order) {
    return { authorized: false, reason: "not_found", order: null };
  }

  const orderIdStr = order._id.toString();
  const orderOwnerId = order.user
    ? (order.user._id || order.user).toString()
    : null;
  const sessionUserId = sessionUser?._id ? sessionUser._id.toString() : null;

  // Prevent any logged-in user from accessing another registered user's order
  if (orderOwnerId && sessionUserId && sessionUserId !== orderOwnerId) {
    return { authorized: false, reason: "forbidden", order: null };
  }

  let isAuthorized = false;

  // Case 1: Authenticated owner of a registered order
  if (orderOwnerId && sessionUserId && sessionUserId === orderOwnerId) {
    isAuthorized = true;
  }

  // Case 2: Valid, scoped HttpOnly confirmation cookie matching orderId, orderNumber, and user scope
  if (!isAuthorized && confirmationToken) {
    const verified = verifyOrderConfirmationToken(
      confirmationToken,
      tokenOptions
    );
    if (
      verified &&
      verified.orderId === orderIdStr &&
      verified.orderNumber === order.orderNumber &&
      verified.userId === orderOwnerId
    ) {
      isAuthorized = true;
    }
  }

  if (!isAuthorized) {
    return { authorized: false, reason: "unauthorized", order: null };
  }

  return {
    authorized: true,
    reason: null,
    order: {
      _id: orderIdStr,
      orderNumber: order.orderNumber,
      isGuest: !orderOwnerId,
      contactEmail: order.contactEmail || order.user?.email || "",
      status: order.status,
      paymentStatus: order.paymentStatus,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      tax: order.tax,
      total: order.total,
      createdAt:
        order.createdAt instanceof Date
          ? order.createdAt.toISOString()
          : order.createdAt,
      shippingAddress: {
        fullName: order.shippingAddress?.fullName || "",
        phone: order.shippingAddress?.phone || "",
        street: order.shippingAddress?.street || "",
        addressLine2: order.shippingAddress?.addressLine2 || "",
        city: order.shippingAddress?.city || "",
        state: order.shippingAddress?.state || "",
        zip: order.shippingAddress?.zip || "",
        country: order.shippingAddress?.country || "",
      },
      items: (order.items || []).map((item, idx) => ({
        lineItemId: item.lineItemId || `item-${idx}`,
        name: item.name,
        brandName: item.brandName || null,
        conditionSnapshot: item.conditionSnapshot || null,
        image: item.image,
        price: item.price,
        basePrice: item.basePrice ?? item.price,
        discountAmount: item.discountAmount ?? 0,
        quantity: item.quantity,
        size: item.size || null,
        color: item.color || null,
      })),
    },
  };
}

