import mongoose from "mongoose";
import InventoryReservation, {
  RESERVATION_TTL_MS,
} from "@/models/InventoryReservation";
import Product from "@/models/Product";

// In-process per-SKU serialization queue to complement MongoDB cumulative _id verification
const skuLocks = new Map();

async function withSkuLock(lockKey, fn) {
  const prev = skuLocks.get(lockKey) || Promise.resolve();
  let release;
  const next = new Promise((resolve) => {
    release = resolve;
  });
  skuLocks.set(lockKey, prev.then(() => next));
  try {
    await prev;
    return await fn();
  } finally {
    release();
    if (skuLocks.get(lockKey) === next) {
      skuLocks.delete(lockKey);
    }
  }
}

export function buildSkuKey(productId, variantId = null) {
  return `${productId.toString()}::${variantId ? variantId.toString() : "base"}`;
}

/**
 * Releases all expired active reservations for the given product IDs (or globally if omitted).
 */
export async function releaseExpiredReservations(productIds = null, now = new Date()) {
  const filter = {
    status: "active",
    expiresAt: { $lte: now },
  };
  if (Array.isArray(productIds) && productIds.length > 0) {
    filter.product = { $in: productIds };
  }

  await InventoryReservation.updateMany(filter, {
    $set: {
      status: "released",
      releasedAt: now,
      releaseReason: "expired",
    },
  });
}

/**
 * Returns a Map<skuKey, number> of currently active, non-expired reserved quantities.
 */
export async function getActiveReservedMap(productIds = [], now = new Date()) {
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return new Map();
  }

  await releaseExpiredReservations(productIds, now);

  const activeReservations = await InventoryReservation.find({
    product: { $in: productIds },
    status: "active",
    expiresAt: { $gt: now },
  })
    .select("product variantId quantity")
    .lean();

  const reservedMap = new Map();
  for (const res of activeReservations) {
    const key = buildSkuKey(res.product, res.variantId);
    reservedMap.set(key, (reservedMap.get(key) || 0) + Number(res.quantity || 0));
  }
  return reservedMap;
}

/**
 * Releases specific reservation IDs on rollback or cancellation.
 */
export async function releaseReservationsByIds(
  reservationIds = [],
  reason = "rollback"
) {
  if (!Array.isArray(reservationIds) || reservationIds.length === 0) return;

  await InventoryReservation.updateMany(
    { _id: { $in: reservationIds }, status: "active" },
    {
      $set: {
        status: "released",
        releasedAt: new Date(),
        releaseReason: reason,
      },
    }
  );
}

/**
 * Releases all active reservations associated with a specific Order ID (e.g. when admin cancels an order).
 */
export async function releaseReservationsForOrder(
  orderId,
  reason = "order_cancelled"
) {
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) return;

  await InventoryReservation.updateMany(
    { order: orderId, status: "active" },
    {
      $set: {
        status: "released",
        releasedAt: new Date(),
        releaseReason: reason,
      },
    }
  );
}

/**
 * Links created reservations to the persisted Order document.
 */
export async function attachOrderToReservations(
  reservationIds = [],
  { orderId, orderNumber }
) {
  if (!Array.isArray(reservationIds) || reservationIds.length === 0) return;

  await InventoryReservation.updateMany(
    { _id: { $in: reservationIds }, status: "active" },
    {
      $set: {
        order: orderId,
        orderNumber,
      },
    }
  );
}

/**
 * Reserves inventory for a list of validated order items without permanently deducting Product.stock.
 * Uses:
 * 1. Automatic expiration cleanup of stale reservations.
 * 2. Per-SKU lock + durable InventoryReservation insert.
 * 3. Deterministic cumulative quantity verification ordered by `_id: 1` against authoritative Product/variant stock.
 * 4. Automatic rollback of all reservations in the batch if any item fails.
 */
export async function reserveOrderInventory({
  items,
  idempotencyKey,
  ttlMs = RESERVATION_TTL_MS,
}) {
  const createdReservationIds = [];
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs);

  // Sort items deterministically by SKU key to prevent deadlocks across multi-item orders
  const sortedItems = [...items].sort((a, b) =>
    buildSkuKey(a.productId, a.variantId).localeCompare(
      buildSkuKey(b.productId, b.variantId)
    )
  );

  try {
    for (const item of sortedItems) {
      const skuKey = buildSkuKey(item.productId, item.variantId);

      await withSkuLock(skuKey, async () => {
        const checkTime = new Date();
        await releaseExpiredReservations([item.productId], checkTime);

        // Fetch fresh authoritative product stock directly from MongoDB
        const productDoc = await Product.findById(item.productId)
          .select("_id name isActive stock variants")
          .lean();

        if (!productDoc || !productDoc.isActive) {
          const err = new Error(
            `Product "${item.name || item.productId}" is no longer available`
          );
          err.code = "PRODUCT_UNAVAILABLE";
          err.productId = item.productId;
          err.variantId = item.variantId || null;
          throw err;
        }

        let authoritativeStock = Number(productDoc.stock || 0);
        if (item.variantId) {
          const variant = (productDoc.variants || []).find(
            (v) => v._id.toString() === item.variantId.toString()
          );
          if (!variant) {
            const err = new Error(
              `Selected variant for "${productDoc.name}" is no longer available`
            );
            err.code = "INVALID_VARIANT";
            err.productId = item.productId;
            err.variantId = item.variantId;
            throw err;
          }
          authoritativeStock = Number(variant.stock || 0);
        } else if (productDoc.variants && productDoc.variants.length > 0) {
          const err = new Error(
            `A variant must be selected for "${productDoc.name}"`
          );
          err.code = "VARIANT_REQUIRED";
          err.productId = item.productId;
          err.variantId = null;
          throw err;
        }

        // Insert durable reservation record first
        const reservation = await InventoryReservation.create({
          idempotencyKey,
          lineItemId: item.lineItemId,
          product: item.productId,
          variantId: item.variantId || null,
          quantity: item.quantity,
          status: "active",
          expiresAt,
        });

        createdReservationIds.push(reservation._id);

        // Deterministic verification: sum all active, non-expired reservations for this SKU
        // with _id <= reservation._id. Even across multiple processes without transactions,
        // ObjectId ordering guarantees that at most `authoritativeStock` units can pass this check.
        const activeForSku = await InventoryReservation.find({
          product: item.productId,
          variantId: item.variantId || null,
          status: "active",
          expiresAt: { $gt: checkTime },
          _id: { $lte: reservation._id },
        })
          .select("_id quantity")
          .sort({ _id: 1 })
          .lean();

        const cumulativeReserved = activeForSku.reduce(
          (sum, r) => sum + Number(r.quantity || 0),
          0
        );

        if (cumulativeReserved > authoritativeStock) {
          const availableBeforeThis = Math.max(
            0,
            authoritativeStock - (cumulativeReserved - item.quantity)
          );
          const err = new Error(
            availableBeforeThis <= 0
              ? `"${productDoc.name}" is currently out of stock or reserved by another customer`
              : `Only ${availableBeforeThis} unit(s) of "${productDoc.name}" available`
          );
          err.code =
            availableBeforeThis <= 0 ? "OUT_OF_STOCK" : "INSUFFICIENT_STOCK";
          err.productId = item.productId;
          err.variantId = item.variantId || null;
          throw err;
        }
      });
    }

    return {
      success: true,
      reservationIds: createdReservationIds,
      expiresAt,
    };
  } catch (error) {
    await releaseReservationsByIds(createdReservationIds, "rollback");
    return {
      success: false,
      reservationIds: [],
      error,
    };
  }
}

