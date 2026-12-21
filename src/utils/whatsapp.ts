import { BUSINESS_CONFIG } from '../config/businessConfig';
import type { EnquiryItemSnapshot, Product } from '../types';
import { formatINR } from './formatters';
import { normalizeIndianMobile } from './validation';

export interface WhatsAppEnquiryPayload {
  enquiryId?: string;
  customerName: string;
  mobileNumber: string;
  items: EnquiryItemSnapshot[];
  estimatedTotal: number;
  notes?: string;
}

export function buildWhatsAppEnquiryMessage(payload: WhatsAppEnquiryPayload): string {
  const cleanMobile = normalizeIndianMobile(payload.mobileNumber);
  const lines: string[] = [
    `Hello ${BUSINESS_CONFIG.businessTitleCase},`,
    `I would like to submit a product enquiry:`,
    '',
  ];

  if (payload.enquiryId) {
    lines.push(`Enquiry Ref: ${payload.enquiryId}`);
  }
  lines.push(`Customer Name: ${payload.customerName.trim()}`);
  lines.push(`Mobile Number: +91 ${cleanMobile}`);
  lines.push('');
  lines.push('Selected Products:');

  payload.items.forEach((item, index) => {
    const pricePart =
      item.unitPrice > 0
        ? `${formatINR(item.unitPrice)} = ${formatINR(item.lineTotal)}`
        : 'Price on enquiry';
    lines.push(
      `${index + 1}. ${item.name} (${item.sku}) — Qty: ${item.quantity}${item.unitPrice > 0 ? ` × ${pricePart}` : ` (${pricePart})`}`
    );
  });

  lines.push('');
  lines.push(
    `Estimated Total: ${payload.estimatedTotal > 0 ? formatINR(payload.estimatedTotal) : 'Price on enquiry'}`
  );

  if (payload.notes && payload.notes.trim().length > 0) {
    lines.push(`Notes: ${payload.notes.trim()}`);
  }

  lines.push('');
  lines.push('Please share current availability and pricing details.');

  return lines.join('\n');
}

export function buildProductWhatsAppMessage(product: Product, quantity = 1): string {
  const priceText = product.price > 0 ? formatINR(product.price) : 'Price on enquiry';
  const lines: string[] = [
    `Hello ${BUSINESS_CONFIG.businessTitleCase},`,
    'Customer Product Enquiry:',
    '',
    `Product Name: ${product.name}`,
    `SKU: ${product.sku}`,
    `Price: ${priceText}`,
    `Availability: ${product.availability}`,
    `Quantity: ${quantity}`,
    '',
    'Please share availability confirmation and pricing details.',
  ];

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  message: string,
  businessPhone: string = BUSINESS_CONFIG.whatsappNumber
): string {
  const digitsOnly = businessPhone.replace(/\D/g, '');
  return `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`;
}
