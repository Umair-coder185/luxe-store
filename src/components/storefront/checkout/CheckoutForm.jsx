import { useState } from 'react';
import Link from 'next/link';
import {
  checkoutContactSchema,
  checkoutShippingAddressSchema,
} from '@/lib/validation/checkout';
import ShippingAddress from './ShippingAddress';

export default function CheckoutForm({
  user = null,
  onSubmit,
  disabled,
  isSubmitting = false,
}) {
  const isGuest = !user;
  const savedAddresses = user?.addresses || [];
  const defaultAddress =
    savedAddresses.find((addr) => addr.isDefault) || savedAddresses[0] || {};

  const userFullName = [user?.firstName, user?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  const defaultAddressFullName =
    defaultAddress.fullName?.trim() ||
    [defaultAddress.firstName, defaultAddress.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();

  const [contact, setContact] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || defaultAddress.phone || '',
  });

  const [address, setAddress] = useState({
    fullName: userFullName || defaultAddressFullName || '',
    street: defaultAddress.street || defaultAddress.address || '',
    addressLine2: defaultAddress.addressLine2 || '',
    city: defaultAddress.city || '',
    state: defaultAddress.state || defaultAddress.province || '',
    zip: defaultAddress.zip || defaultAddress.postalCode || '',
    country: defaultAddress.country || 'United States',
  });

  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};

    const contactResult = checkoutContactSchema.safeParse(contact);
    if (!contactResult.success) {
      const fieldErrors = contactResult.error.flatten().fieldErrors;
      if (fieldErrors.firstName?.[0]) newErrors.firstName = fieldErrors.firstName[0];
      if (fieldErrors.lastName?.[0]) newErrors.lastName = fieldErrors.lastName[0];
      if (fieldErrors.email?.[0]) newErrors.email = fieldErrors.email[0];
      if (fieldErrors.phone?.[0]) newErrors.phone = fieldErrors.phone[0];
    }

    const addressResult = checkoutShippingAddressSchema.safeParse(address);
    if (!addressResult.success) {
      const fieldErrors = addressResult.error.flatten().fieldErrors;
      if (fieldErrors.fullName?.[0]) newErrors.addressFullName = fieldErrors.fullName[0];
      if (fieldErrors.street?.[0]) newErrors.street = fieldErrors.street[0];
      if (fieldErrors.addressLine2?.[0]) newErrors.addressLine2 = fieldErrors.addressLine2[0];
      if (fieldErrors.city?.[0]) newErrors.city = fieldErrors.city[0];
      if (fieldErrors.state?.[0]) newErrors.state = fieldErrors.state[0];
      if (fieldErrors.zip?.[0]) newErrors.zip = fieldErrors.zip[0];
      if (fieldErrors.country?.[0]) newErrors.country = fieldErrors.country[0];
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return null;
    }

    return {
      contact: contactResult.data,
      address: addressResult.data,
    };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validatedData = validate();
    if (validatedData) {
      onSubmit(validatedData);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-12 bg-white p-6 sm:p-8 rounded-sm shadow-sm border border-neutral-100">
      {/* Contact Information */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-xl font-medium text-neutral-900">Contact Information</h2>
          {isGuest && (
            <p className="text-sm text-neutral-600">
              Already have an account?{' '}
              <Link
                href="/sign-in?redirectTo=/checkout"
                className="font-medium text-neutral-900 underline underline-offset-4 hover:text-neutral-700 transition-colors"
              >
                Sign in
              </Link>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="firstName" className="block text-sm font-medium text-neutral-700 mb-1">First Name</label>
            <input 
              type="text" 
              id="firstName" 
              name="firstName"
              value={contact.firstName}
              onChange={(e) => setContact({ ...contact, firstName: e.target.value })}
              className={`w-full border ${errors.firstName ? 'border-red-500' : 'border-neutral-300'} px-4 py-3 rounded-sm focus:outline-none focus:ring-1 focus:ring-neutral-900`}
            />
            {errors.firstName && <p className="mt-1 text-xs text-red-600">{errors.firstName}</p>}
          </div>
          <div>
            <label htmlFor="lastName" className="block text-sm font-medium text-neutral-700 mb-1">Last Name</label>
            <input 
              type="text" 
              id="lastName" 
              name="lastName"
              value={contact.lastName}
              onChange={(e) => setContact({ ...contact, lastName: e.target.value })}
              className={`w-full border ${errors.lastName ? 'border-red-500' : 'border-neutral-300'} px-4 py-3 rounded-sm focus:outline-none focus:ring-1 focus:ring-neutral-900`}
            />
            {errors.lastName && <p className="mt-1 text-xs text-red-600">{errors.lastName}</p>}
          </div>
          <div className="md:col-span-2">
            <label htmlFor="email" className="block text-sm font-medium text-neutral-700 mb-1">Email Address</label>
            <input 
              type="email" 
              id="email" 
              name="email"
              value={contact.email}
              onChange={(e) => setContact({ ...contact, email: e.target.value })}
              placeholder="you@example.com"
              className={`w-full border ${errors.email ? 'border-red-500' : 'border-neutral-300'} px-4 py-3 rounded-sm focus:outline-none focus:ring-1 focus:ring-neutral-900 ${user?.email ? 'bg-neutral-50 text-neutral-600' : 'bg-white'}`}
              disabled={Boolean(user?.email)}
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            {user?.email ? (
              <p className="mt-1 text-xs text-neutral-500">Email is linked to your account.</p>
            ) : (
              <p className="mt-1 text-xs text-neutral-500">Order confirmation and updates will be sent to this email.</p>
            )}
          </div>
          <div className="md:col-span-2">
            <label htmlFor="phone" className="block text-sm font-medium text-neutral-700 mb-1">Phone Number</label>
            <input 
              type="tel" 
              id="phone" 
              name="phone"
              value={contact.phone}
              onChange={(e) => setContact({ ...contact, phone: e.target.value })}
              placeholder="+1 (555) 000-0000"
              className={`w-full border ${errors.phone ? 'border-red-500' : 'border-neutral-300'} px-4 py-3 rounded-sm focus:outline-none focus:ring-1 focus:ring-neutral-900`}
            />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
          </div>
        </div>
      </section>

      <section>
        <ShippingAddress 
          address={address} 
          onChange={setAddress} 
          errors={{
            fullName: errors.addressFullName,
            street: errors.street,
            addressLine2: errors.addressLine2,
            city: errors.city,
            state: errors.state,
            zip: errors.zip,
            country: errors.country,
          }} 
        />
      </section>

      <div className="pt-8 border-t border-neutral-200">
        <button 
          type="submit" 
          disabled={disabled || isSubmitting}
          className="w-full bg-neutral-900 text-white px-6 py-4 text-sm font-medium tracking-wide hover:bg-neutral-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Submitting Order Request...' : 'Place Order Request'}
        </button>
      </div>
    </form>
  );
}

