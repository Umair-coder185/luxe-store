import mongoose from "mongoose";
const { Schema } = mongoose;

export const RESERVATION_TTL_MS = 30 * 60 * 1000; // 30 minutes default hold for pending order requests

const InventoryReservationSchema = new Schema(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    orderNumber: {
      type: String,
      trim: true,
      default: null,
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
    },
    lineItemId: {
      type: String,
      required: true,
      trim: true,
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variantId: {
      type: Schema.Types.ObjectId,
      default: null,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Reserved quantity must be at least 1"],
    },
    status: {
      type: String,
      enum: ["active", "released", "consumed"],
      default: "active",
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    releasedAt: {
      type: Date,
      default: null,
    },
    releaseReason: {
      type: String,
      trim: true,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.models.InventoryReservation ||
  mongoose.model("InventoryReservation", InventoryReservationSchema);

