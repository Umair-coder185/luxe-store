import jwt from "jsonwebtoken";
import env from "@/config/env.js";

const ORDER_CONFIRMATION_ISSUER = "capsule-hub";
const ORDER_CONFIRMATION_AUDIENCE = "capsule-hub:order-confirmation";

/**
 * Signs a short-lived, order-scoped token stored exclusively in an HttpOnly cookie.
 * Prevents predictable orderNumber enumeration while avoiding localStorage exposure.
 *
 * @param {{ orderId: string, orderNumber: string, userId?: string|null }} payload
 * @param {{ secret?: string, expiresIn?: string|number }} [options]
 */
export function signOrderConfirmationToken(
  { orderId, orderNumber, userId = null },
  options = {}
) {
  return jwt.sign(
    {
      purpose: "order_confirmation",
      orderId: String(orderId),
      orderNumber: String(orderNumber),
      userId: userId ? String(userId) : null,
    },
    options.secret || env.jwt.accessSecret,
    {
      algorithm: "HS256",
      expiresIn: options.expiresIn || "1h",
      issuer: ORDER_CONFIRMATION_ISSUER,
      audience: ORDER_CONFIRMATION_AUDIENCE,
    }
  );
}

/**
 * Verifies an order confirmation token from the HttpOnly cookie.
 * Returns decoded payload on success or null on failure/expiration.
 *
 * @param {string} token
 * @param {{ secret?: string }} [options]
 */
export function verifyOrderConfirmationToken(token, options = {}) {
  if (!token || typeof token !== "string") {
    return null;
  }
  try {
    const decoded = jwt.verify(token, options.secret || env.jwt.accessSecret, {
      algorithms: ["HS256"],
      issuer: ORDER_CONFIRMATION_ISSUER,
      audience: ORDER_CONFIRMATION_AUDIENCE,
    });
    if (
      !decoded ||
      decoded.purpose !== "order_confirmation" ||
      !decoded.orderId ||
      !decoded.orderNumber
    ) {
      return null;
    }
    return {
      orderId: String(decoded.orderId),
      orderNumber: String(decoded.orderNumber),
      userId: decoded.userId ? String(decoded.userId) : null,
    };
  } catch {
    return null;
  }
}

