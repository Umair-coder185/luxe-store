import Link from 'next/link';
import { cookies } from 'next/headers';
import { COOKIES } from '@/constants/cookies';
import { requireAuthSC } from '@/lib/auth/guards';
import { getOrderConfirmation } from '@/lib/queries/order/getOrderConfirmation';

export const metadata = {
  title: 'Order Request Confirmation | LUXE',
  description: 'Your LUXE order request confirmation.',
};

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(amount || 0));
}

export default async function OrderConfirmationPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const orderNumber = resolvedParams?.order || '';

  let sessionUser = null;
  try {
    const { user, error } = await requireAuthSC();
    if (!error && user) {
      sessionUser = user;
    }
  } catch {
    sessionUser = null;
  }

  const cookieStore = await cookies();
  const confirmationToken =
    cookieStore.get(COOKIES.ORDER_CONFIRMATION)?.value || null;

  const { authorized, order } = await getOrderConfirmation({
    orderNumber,
    confirmationToken,
    sessionUser,
  });

  if (!authorized || !order) {
    return (
      <div className="bg-neutral-50 min-h-screen py-16 md:py-24">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white p-8 sm:p-12 rounded-sm shadow-sm border border-neutral-200 text-center space-y-6">
            <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
              Order Confirmation
            </p>
            <h1 className="text-2xl sm:text-3xl font-light text-neutral-900">
              Order Details Unavailable
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              For your security, order details can only be viewed by the customer who placed the order during an active confirmation session.
            </p>
            <div className="pt-4 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/products"
                className="inline-flex items-center justify-center bg-neutral-900 text-white px-8 py-3 text-sm font-medium tracking-wide hover:bg-neutral-800 transition-colors"
              >
                Continue Shopping
              </Link>
              {!sessionUser && (
                <Link
                  href="/sign-in"
                  className="inline-flex items-center justify-center border border-neutral-300 text-neutral-900 px-8 py-3 text-sm font-medium tracking-wide hover:bg-neutral-50 transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { shippingAddress } = order;

  return (
    <div className="bg-neutral-50 min-h-screen py-12 md:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header & Mandatory Payment Pending Notice */}
        <div className="bg-white p-6 sm:p-10 rounded-sm shadow-sm border border-neutral-200 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-neutral-100 pb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-neutral-500 mb-2">
                Order Request Received
              </p>
              <h1 className="text-2xl sm:text-3xl font-light text-neutral-900">
                Order #{order.orderNumber}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                Order Status: Pending
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                Payment Status: Pending
              </span>
            </div>
          </div>

          <div
            className="p-4 sm:p-5 bg-amber-50/70 border border-amber-200 rounded-sm text-amber-950"
            role="status"
          >
            <p className="text-sm font-medium leading-relaxed">
              Your order request has been received. Payment is pending. Your order will be confirmed after payment verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 text-sm text-neutral-600">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-900 mb-2">
                Customer Contact
              </h2>
              <p className="text-neutral-800">{shippingAddress.fullName}</p>
              <p>{order.contactEmail}</p>
              {shippingAddress.phone && <p>{shippingAddress.phone}</p>}
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-900 mb-2">
                Shipping Address
              </h2>
              <address className="not-italic space-y-0.5 text-neutral-700">
                <p className="font-medium text-neutral-900">{shippingAddress.fullName}</p>
                <p>{shippingAddress.street}</p>
                {shippingAddress.addressLine2 && <p>{shippingAddress.addressLine2}</p>}
                <p>
                  {shippingAddress.city}
                  {shippingAddress.state ? `, ${shippingAddress.state}` : ''}{' '}
                  {shippingAddress.zip}
                </p>
                <p>{shippingAddress.country}</p>
              </address>
            </div>
          </div>
        </div>

        {/* Ordered Product Summary */}
        <div className="bg-white p-6 sm:p-10 rounded-sm shadow-sm border border-neutral-200 space-y-6">
          <h2 className="text-lg font-medium text-neutral-900 border-b border-neutral-100 pb-4">
            Order Summary
          </h2>

          <ul className="divide-y divide-neutral-100">
            {order.items.map((item) => (
              <li key={item.lineItemId} className="py-4 flex gap-4 items-start">
                <div className="w-16 h-20 bg-neutral-100 flex-shrink-0 overflow-hidden rounded-sm border border-neutral-200">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400">
                      No image
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-4">
                    <div>
                      {item.brandName && (
                        <p className="text-xs uppercase tracking-wider text-neutral-500">
                          {item.brandName}
                        </p>
                      )}
                      <h3 className="text-sm font-medium text-neutral-900">
                        {item.name}
                      </h3>
                    </div>
                    <p className="text-sm font-medium text-neutral-900 whitespace-nowrap">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                  </div>

                  {(item.size || item.color || item.conditionSnapshot) && (
                    <p className="text-xs text-neutral-500 mt-1">
                      {[
                        item.size ? `Size: ${item.size}` : null,
                        item.color ? `Color: ${item.color}` : null,
                        item.conditionSnapshot
                          ? `Condition: ${item.conditionSnapshot}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}

                  <p className="text-xs text-neutral-500 mt-1">
                    Qty {item.quantity} × {formatCurrency(item.price)}
                    {item.discountAmount > 0 && item.basePrice > item.price && (
                      <span className="ml-2 line-through text-neutral-400">
                        {formatCurrency(item.basePrice)}
                      </span>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t border-neutral-200 pt-6 space-y-3 text-sm">
            <div className="flex justify-between text-neutral-600">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-neutral-600">
              <span>Shipping</span>
              <span>
                {order.shippingFee > 0
                  ? formatCurrency(order.shippingFee)
                  : 'Complimentary'}
              </span>
            </div>
            {order.tax > 0 && (
              <div className="flex justify-between text-neutral-600">
                <span>Tax</span>
                <span>{formatCurrency(order.tax)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-medium text-neutral-900 pt-3 border-t border-neutral-200">
              <span>Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>

          <div className="pt-6 border-t border-neutral-100 flex flex-col sm:flex-row gap-4 justify-between items-center">
            <p className="text-xs text-neutral-500">
              Reference your order number <strong className="text-neutral-800">{order.orderNumber}</strong> for any inquiries.
            </p>
            <Link
              href="/products"
              className="inline-flex items-center justify-center bg-neutral-900 text-white px-8 py-3 text-sm font-medium tracking-wide hover:bg-neutral-800 transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

