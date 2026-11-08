'use server';

import { cookies } from 'next/headers';
import env from '@/config/env';
import { COOKIES, COOKIE_CONFIG } from '@/constants/cookies';
import { requireAuthSC } from '@/lib/auth/guards';
import { signOrderConfirmationToken } from '@/lib/auth/orderConfirmationCookie';
import { checkoutCartRequestSchema } from '@/lib/validation/checkout';
import { validateCheckoutCart } from '@/lib/queries/checkout/validateCheckoutCart';
import { createOrder } from '@/lib/mutations/order/createOrder';

export async function validateCheckoutAction(cartPayload) {
  // Validate the incoming payload shape and ObjectIds strictly (supports both guest and registered checkout)
  // Rejects client-submitted price, paymentStatus, status, total, userId, or malformed cart items
  const parsed = checkoutCartRequestSchema.safeParse(cartPayload);
  
  if (!parsed.success) {
    return {
      isValid: false,
      items: [],
      subtotal: 0,
      errors: [{ type: 'invalid_request', message: 'Invalid cart payload' }],
    };
  }

  // Pass safe DTO to the pure query layer for authoritative server-side price, promotion, and stock validation
  try {
    const result = await validateCheckoutCart(parsed.data.items);
    return result;
  } catch (err) {
    console.error("Checkout validation error:", err);
    return {
      isValid: false,
      items: [],
      subtotal: 0,
      errors: [{ type: 'server_error', message: 'An internal error occurred during checkout validation' }],
    };
  }
}

export async function createOrderAction(checkoutPayload) {
  let sessionUser = null;
  try {
    const { user, error } = await requireAuthSC();
    if (!error && user) {
      sessionUser = user;
    }
  } catch {
    sessionUser = null;
  }

  try {
    const result = await createOrder({
      payload: checkoutPayload,
      sessionUser,
    });

    if (!result.success) {
      return {
        success: false,
        code: result.code || 'ORDER_ERROR',
        message: result.message || 'Unable to place order request.',
        errors: result.errors || null,
      };
    }

    // Issue scoped HttpOnly confirmation cookie so the confirmation page can be viewed securely
    // without exposing private tokens in localStorage or allowing orderNumber enumeration
    try {
      const token = signOrderConfirmationToken({
        orderId: result.order._id,
        orderNumber: result.order.orderNumber,
        userId: result.order.user,
      });

      const cookieStore = await cookies();
      cookieStore.set(COOKIES.ORDER_CONFIRMATION, token, {
        ...COOKIE_CONFIG.ORDER_CONFIRMATION,
        secure: env.isDev ? false : COOKIE_CONFIG.ORDER_CONFIRMATION.secure,
      });
    } catch (cookieErr) {
      console.error('Failed to set order confirmation cookie:', cookieErr);
    }

    return {
      success: true,
      duplicate: Boolean(result.duplicate),
      orderNumber: result.order.orderNumber,
    };
  } catch (err) {
    console.error('Order creation action error:', err);
    return {
      success: false,
      code: 'SERVER_ERROR',
      message: 'An unexpected error occurred while submitting your order request.',
    };
  }
}


