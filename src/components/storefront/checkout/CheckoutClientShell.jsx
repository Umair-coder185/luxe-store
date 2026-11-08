'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useCartStore, { selectCartItems, selectCartHasHydrated } from '@/stores/storefront/cartStore';
import {
  validateCheckoutAction,
  createOrderAction,
} from '@/app/(storefront)/checkout/actions';
import { checkoutFormSchema } from '@/lib/validation/checkout';
import CheckoutForm from './CheckoutForm';
import OrderSummary from './OrderSummary';

function createClientIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `chk_${crypto.randomUUID()}`;
  }
  return `chk_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export default function CheckoutClientShell({ user = null }) {
  const router = useRouter();
  const isHydrated = useCartStore(selectCartHasHydrated);
  const items = useCartStore(selectCartItems);
  const clearCart = useCartStore((state) => state.clearCart);
  
  const [validationState, setValidationState] = useState({
    payloadKey: null,
    result: null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  
  // Track the previous payload string to avoid unnecessary re-validations
  const prevPayloadRef = useRef(null);
  const idempotencyKeyRef = useRef(null);

  const payloadItems = items.map((item) => ({
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
  }));
  const payloadString = JSON.stringify(payloadItems);

  const isValidating =
    items.length > 0 && validationState.payloadKey !== payloadString;
  const validationResult = validationState.result;

  useEffect(() => {
    if (!isHydrated || items.length === 0) return;

    // Prevent validation loops by comparing with the previous stringified payload
    if (prevPayloadRef.current === payloadString) {
      return;
    }
    
    prevPayloadRef.current = payloadString;
    idempotencyKeyRef.current = createClientIdempotencyKey();

    const currentPayloadItems = JSON.parse(payloadString);

    validateCheckoutAction({ items: currentPayloadItems })
      .then((result) => {
        setValidationState({
          payloadKey: payloadString,
          result,
        });
      })
      .catch((err) => {
        console.error(err);
        setValidationState({
          payloadKey: payloadString,
          result: {
            isValid: false,
            errors: [{ type: 'network_error', message: 'Failed to validate cart.' }],
          },
        });
      });
  }, [isHydrated, items.length, payloadString]);

  const handleCheckoutSubmit = async (data) => {
    if (isSubmitting || isRedirecting) return;

    const parsed = checkoutFormSchema.safeParse(data);
    if (!parsed.success) {
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createClientIdempotencyKey();
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await createOrderAction({
        contact: parsed.data.contact,
        address: parsed.data.address,
        items: payloadItems,
        idempotencyKey: idempotencyKeyRef.current,
      });

      if (!response?.success) {
        setSubmitError(
          response?.message || 'Unable to submit order request. Please try again.'
        );
        idempotencyKeyRef.current = createClientIdempotencyKey();

        if (
          response?.code === 'OUT_OF_STOCK' ||
          response?.code === 'INSUFFICIENT_STOCK' ||
          response?.code === 'PRODUCT_UNAVAILABLE' ||
          response?.code === 'INVALID_VARIANT'
        ) {
          const refreshed = await validateCheckoutAction({ items: payloadItems });
          setValidationState({
            payloadKey: payloadString,
            result: refreshed,
          });
        }

        setIsSubmitting(false);
        return;
      }

      setIsRedirecting(true);
      clearCart();
      router.push(
        `/checkout/confirmation?order=${encodeURIComponent(response.orderNumber)}`
      );
    } catch (err) {
      console.error(err);
      setSubmitError('A network error occurred. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (!isHydrated || isValidating || isRedirecting) {
    return (
      <div className="animate-pulse">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
          <div className="flex-1 h-96 bg-neutral-200 rounded-sm"></div>
          <div className="w-full lg:w-[420px] h-96 bg-neutral-200 rounded-sm"></div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-20 bg-white shadow-sm rounded-sm border border-neutral-100">
        <h2 className="text-2xl font-light text-neutral-900 mb-4">Your cart is empty</h2>
        <p className="text-neutral-500 mb-8">You need items in your cart to proceed to checkout.</p>
        <Link 
          href="/products" 
          className="inline-flex items-center justify-center bg-neutral-900 text-white px-8 py-3 text-sm font-medium tracking-wide hover:bg-neutral-800 transition-colors"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">
      <div className="flex-1 w-full">
        {submitError && (
          <div className="mb-8 p-6 bg-red-50 text-red-900 border border-red-100 rounded-sm" role="alert">
            <h3 className="text-base font-medium mb-1">Unable to Complete Order Request</h3>
            <p className="text-sm">{submitError}</p>
          </div>
        )}

        {validationResult && !validationResult.isValid && (
          <div className="mb-8 p-6 bg-red-50 text-red-900 border border-red-100 rounded-sm">
            <h3 className="text-lg font-medium mb-4">Please review your cart</h3>
            <p className="text-sm mb-6">Some items in your cart are no longer available or have changed. Please return to your cart to update them.</p>
            <Link 
              href="/cart" 
              className="inline-flex items-center justify-center bg-red-900 text-white px-6 py-3 text-sm font-medium tracking-wide hover:bg-red-800 transition-colors"
            >
              Return to Cart
            </Link>
          </div>
        )}

        <div className={(!validationResult || !validationResult.isValid) ? "opacity-50 pointer-events-none" : ""}>
          <CheckoutForm 
            user={user} 
            onSubmit={handleCheckoutSubmit} 
            disabled={!validationResult || !validationResult.isValid || isSubmitting}
            isSubmitting={isSubmitting}
          />
        </div>
      </div>
      
      <div className="w-full lg:w-[420px] flex-shrink-0">
        <OrderSummary validationResult={validationResult} />
      </div>
    </div>
  );
}
