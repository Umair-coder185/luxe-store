import crypto from "node:crypto";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Brand from "@/models/Brand";
import InventoryReservation from "@/models/InventoryReservation";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { resolvePricingForProducts } from "@/lib/pricing/resolveProductPricing";
import { createOrderRequestSchema } from "@/lib/validation/checkout";
import {
  reserveOrderInventory,
  attachOrderToReservations,
  releaseReservationsByIds,
  buildSkuKey,
} from "./inventoryReservation";

// In-process idempotency serialization lock to prevent race conditions on double-click submissions
const idempotencyLocks = new Map();

async function withIdempotencyLock(key, fn) {
  const prev = idempotencyLocks.get(key) || Promise.resolve();
  let release;
  const next = new Promise((resolve) => {
    release = resolve;
  });
  idempotencyLocks.set(key, prev.then(() => next));
  try {
    await prev;
    return await fn();
  } finally {
    release();
    if (idempotencyLocks.get(key) === next) {
      idempotencyLocks.delete(key);
    }
  }
}

/**
 * Generates a collision-resistant human-readable order number: ORD-YYYYMMDD-XXXXXX
 */
export function generateOrderNumber(now = new Date()) {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ORD-${yyyy}${mm}${dd}-${randomSuffix}`;
}

/**
 * Generates a stable, unique lineItemId for each order item snapshot.
 */
export function generateLineItemId() {
  return `li_${crypto.randomUUID()}`;
}

function extractConditionSnapshot(attributes) {
  if (!attributes) return undefined;
  if (typeof attributes.get === "function") {
    return (
      attributes.get("condition") ||
      attributes.get("Condition") ||
      undefined
    );
  }
  if (typeof attributes === "object") {
    return attributes.condition || attributes.Condition || undefined;
  }
  return undefined;
}

function mergeCartItems(items) {
  const map = new Map();
  for (const item of items) {
    const key = buildSkuKey(item.productId, item.variantId);
    const existing = map.get(key);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      map.set(key, {
        productId: item.productId,
        variantId: item.variantId || null,
        quantity: item.quantity,
      });
    }
  }
  return Array.from(map.values());
}

function buildSubmissionFingerprint({ userId, contactEmail, address, items }) {
  const normalizedItems = [...items]
    .map((i) => `${i.productId}:${i.variantId || "base"}:${i.quantity}`)
    .sort()
    .join("|");
  const raw = [
    userId ? `user:${userId.toString()}` : `guest:${contactEmail}`,
    address.fullName.toLowerCase(),
    address.street.toLowerCase(),
    (address.addressLine2 || "").toLowerCase(),
    address.city.toLowerCase(),
    address.zip.toLowerCase(),
    address.country.toLowerCase(),
    normalizedItems,
  ].join("::");

  return crypto.createHash("sha256").update(raw).digest("hex");
}

function serializeCreatedOrder(orderDoc) {
  const plain =
    typeof orderDoc.toObject === "function" ? orderDoc.toObject() : orderDoc;
  return {
    _id: plain._id.toString(),
    orderNumber: plain.orderNumber,
    user: plain.user ? plain.user.toString() : null,
    contactEmail: plain.contactEmail || null,
    items: (plain.items || []).map((item) => ({
      lineItemId: item.lineItemId,
      product: item.product ? item.product.toString() : null,
      variantId: item.variantId ? item.variantId.toString() : null,
      sku: item.sku || null,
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
    shippingAddress: {
      fullName: plain.shippingAddress.fullName,
      phone: plain.shippingAddress.phone,
      street: plain.shippingAddress.street,
      addressLine2: plain.shippingAddress.addressLine2 || "",
      city: plain.shippingAddress.city,
      state: plain.shippingAddress.state || "",
      zip: plain.shippingAddress.zip,
      country: plain.shippingAddress.country,
    },
    subtotal: plain.subtotal,
    shippingFee: plain.shippingFee,
    tax: plain.tax,
    total: plain.total,
    paymentStatus: plain.paymentStatus,
    status: plain.status,
    createdAt:
      plain.createdAt instanceof Date
        ? plain.createdAt.toISOString()
        : plain.createdAt,
  };
}

/**
 * Authoritative server-side order creation service for both guest and registered customers.
 *
 * @param {object} params
 * @param {object} params.payload - Untrusted checkout payload from client
 * @param {object|null} [params.sessionUser=null] - Verified server session user (or null for guest)
 */
export async function createOrder({ payload, sessionUser = null }) {
  // 1. Strict Zod validation (rejects client-supplied userId, prices, totals, status, paymentStatus)
  const parsed = createOrderRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      code: "VALIDATION_ERROR",
      message: "Please check your checkout details and try again.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  await dbConnect();

  const { contact, address } = parsed.data;
  const mergedItems = mergeCartItems(parsed.data.items);

  // 2. Derive user ownership strictly from authenticated server session (never from client input)
  const orderUserId = sessionUser?._id ? sessionUser._id : null;
  const authoritativeEmail = (
    sessionUser?.email ||
    contact.email ||
    ""
  )
    .trim()
    .toLowerCase();

  // 3. Build deterministic idempotency key to prevent duplicate submissions
  const fingerprint = buildSubmissionFingerprint({
    userId: orderUserId,
    contactEmail: authoritativeEmail,
    address,
    items: mergedItems,
  });
  const effectiveIdempotencyKey = parsed.data.idempotencyKey
    ? `${orderUserId ? orderUserId.toString() : authoritativeEmail}:${parsed.data.idempotencyKey}`
    : `fp:${fingerprint}`;

  return withIdempotencyLock(effectiveIdempotencyKey, async () => {
    // Check if an order already exists for this idempotency key
    // (or identical keyless fingerprint within the last 60 seconds)
    const recentWindow = new Date(Date.now() - 60 * 1000);
    const idempotencyFilter = parsed.data.idempotencyKey
      ? { idempotencyKey: effectiveIdempotencyKey, order: { $ne: null } }
      : {
          idempotencyKey: effectiveIdempotencyKey,
          order: { $ne: null },
          createdAt: { $gte: recentWindow },
        };

    const existingReservation = await InventoryReservation.findOne(
      idempotencyFilter
    )
      .select("order")
      .lean();

    if (existingReservation?.order) {
      const existingOrder = await Order.findById(existingReservation.order).lean();
      if (existingOrder) {
        return {
          success: true,
          duplicate: true,
          order: serializeCreatedOrder(existingOrder),
        };
      }
    }

    // 4. Fetch authoritative Product and Brand records directly from MongoDB
    const productIds = [...new Set(mergedItems.map((i) => i.productId))];
    const products = await Product.find({ _id: { $in: productIds } })
      .populate({ path: "brand", model: Brand, select: "name" })
      .select(
        "_id name slug price compareAtPrice images isActive stock variants brand category collections attributes"
      )
      .lean();

    const pricedProducts = await resolvePricingForProducts(products);
    const productMap = new Map(
      pricedProducts.map((p) => [p._id.toString(), p])
    );

    const orderItems = [];
    const reservationRequestItems = [];
    let subtotal = 0;

    for (const item of mergedItems) {
      const product = productMap.get(item.productId);
      if (!product || !product.isActive) {
        return {
          success: false,
          code: "PRODUCT_UNAVAILABLE",
          message: product
            ? `"${product.name}" is no longer active.`
            : "One or more items in your cart are no longer available.",
        };
      }

      const primaryImage = product.images?.[0]?.url;
      if (!primaryImage) {
        return {
          success: false,
          code: "PRODUCT_INVALID",
          message: `"${product.name}" cannot be ordered at this time.`,
        };
      }

      let selectedVariant = null;
      if (item.variantId) {
        selectedVariant = (product.variants || []).find(
          (v) => v._id.toString() === item.variantId.toString()
        );
        if (!selectedVariant) {
          return {
            success: false,
            code: "INVALID_VARIANT",
            message: `The selected option for "${product.name}" is no longer available.`,
          };
        }
      } else if (product.variants && product.variants.length > 0) {
        return {
          success: false,
          code: "VARIANT_REQUIRED",
          message: `Please select a size or color option for "${product.name}".`,
        };
      }

      const basePrice = Number(product.price);
      const effectivePrice = Number(
        product.pricing?.effectivePrice ?? product.price
      );
      const discountAmount = Math.max(
        0,
        Number((basePrice - effectivePrice).toFixed(2))
      );
      const lineTotal = Number((effectivePrice * item.quantity).toFixed(2));
      const lineItemId = generateLineItemId();

      subtotal = Number((subtotal + lineTotal).toFixed(2));

      const snapshotItem = {
        lineItemId,
        product: product._id,
        name: product.name,
        image: primaryImage,
        price: effectivePrice,
        basePrice,
        discountAmount,
        quantity: item.quantity,
      };

      if (selectedVariant?._id) {
        snapshotItem.variantId = selectedVariant._id;
      }
      if (selectedVariant?.sku) {
        snapshotItem.sku = selectedVariant.sku;
      }
      if (product.brand?.name) {
        snapshotItem.brandName = product.brand.name;
      }
      const conditionSnapshot = extractConditionSnapshot(product.attributes);
      if (conditionSnapshot) {
        snapshotItem.conditionSnapshot = conditionSnapshot;
      }
      if (selectedVariant?.size) {
        snapshotItem.size = selectedVariant.size;
      }
      if (selectedVariant?.color) {
        snapshotItem.color = selectedVariant.color;
      }

      orderItems.push(snapshotItem);
      reservationRequestItems.push({
        lineItemId,
        productId: product._id,
        variantId: selectedVariant?._id || null,
        name: product.name,
        quantity: item.quantity,
      });
    }

    // 5. Reserve inventory atomically without permanently deducting Product.stock
    const reservationResult = await reserveOrderInventory({
      items: reservationRequestItems,
      idempotencyKey: effectiveIdempotencyKey,
    });

    if (!reservationResult.success) {
      return {
        success: false,
        code: reservationResult.error?.code || "INVENTORY_UNAVAILABLE",
        message:
          reservationResult.error?.message ||
          "One or more items in your cart are out of stock.",
      };
    }

    const shippingFee = 0;
    const tax = 0;
    const total = Number((subtotal + shippingFee + tax).toFixed(2));

    const shippingAddressSnapshot = {
      fullName: address.fullName,
      phone: contact.phone,
      street: address.street,
      city: address.city,
      zip: address.zip,
      country: address.country,
    };
    if (address.addressLine2) {
      shippingAddressSnapshot.addressLine2 = address.addressLine2;
    }
    if (address.state) {
      shippingAddressSnapshot.state = address.state;
    }

    // 6. Create Order document with collision-resistant orderNumber retry loop
    let createdOrder = null;
    let lastError = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const orderNumber = generateOrderNumber();
      try {
        createdOrder = await Order.create({
          orderNumber,
          user: orderUserId,
          contactEmail: authoritativeEmail,
          items: orderItems,
          shippingAddress: shippingAddressSnapshot,
          subtotal,
          shippingFee,
          tax,
          total,
          paymentStatus: "pending",
          status: "pending",
          statusHistory: [
            {
              status: "pending",
              changedAt: new Date(),
              note: "Order request received — payment pending verification",
            },
          ],
        });
        break;
      } catch (err) {
        lastError = err;
        // Retry only on duplicate orderNumber collision (E11000)
        const isDuplicateOrderNumber =
          err?.code === 11000 &&
          (err?.keyPattern?.orderNumber ||
            String(err?.message || "").includes("orderNumber"));
        if (!isDuplicateOrderNumber) {
          break;
        }
      }
    }

    if (!createdOrder) {
      await releaseReservationsByIds(
        reservationResult.reservationIds,
        "order_creation_failed"
      );
      console.error("[createOrder] Failed to create order:", lastError);
      return {
        success: false,
        code: "ORDER_CREATION_FAILED",
        message: "Unable to create order request. Please try again.",
      };
    }

    // 7. Attach persisted order reference to the inventory reservations
    await attachOrderToReservations(reservationResult.reservationIds, {
      orderId: createdOrder._id,
      orderNumber: createdOrder.orderNumber,
    });

    // Also record fingerprint alias reservation link if client passed custom idempotencyKey
    try {
      revalidateTag(CACHE_TAGS.DASHBOARD_STATS);
      revalidateTag(CACHE_TAGS.ORDERS);
    } catch {
      // Safe fallback when invoked outside Next.js request context (e.g. automated tests)
    }

    return {
      success: true,
      duplicate: false,
      order: serializeCreatedOrder(createdOrder),
    };
  });
}
