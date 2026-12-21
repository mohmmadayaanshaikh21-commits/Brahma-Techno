/**
 * Central Business Configuration for BRAHMA TECHNO
 */
export interface BusinessOwner {
  id: 'yash' | 'ojus';
  name: string;
  displayName: string;
  initials: string;
  role: string;
  phoneDisplay: string;
  whatsappNumber: string;
}

export const BUSINESS_OWNERS: readonly BusinessOwner[] = [
  {
    id: 'yash',
    name: 'Yash Bajaj',
    displayName: 'Mr. Yash Bajaj',
    initials: 'YB',
    role: 'Business Owner',
    phoneDisplay: '+91 98194 83989',
    whatsappNumber: '919819483989',
  },
  {
    id: 'ojus',
    name: 'Ojus Arora',
    displayName: 'Mr. Ojus Arora',
    initials: 'OA',
    role: 'Business Owner',
    phoneDisplay: '+91 74000 61186',
    whatsappNumber: '917400061186',
  },
] as const;

export const BUSINESS_CONFIG = {
  businessName: 'BRAHMA TECHNO',
  brandName: 'BRAHMA TECHNO',
  businessTitleCase: 'Brahma Techno',
  ownerName: BUSINESS_OWNERS[0].name,
  ownerDisplay: BUSINESS_OWNERS[0].displayName,
  owners: BUSINESS_OWNERS,
  businessType: 'Trader / Wholesaler / Distributor',
  tagline: 'Your Trusted Partner for Quality Computing Solutions',

  // Primary WhatsApp & Contact
  whatsappNumber: BUSINESS_OWNERS[0].whatsappNumber,
  whatsappDisplay: BUSINESS_OWNERS[0].phoneDisplay,

  // Official Business Email
  email: 'Brahmatechno.co@gmail.com',

  // Official Business Location & Address
  city: 'Mumbai',
  state: 'Maharashtra',
  country: 'India',
  address:
    'Unit No 234, 2nd Floor, A Wing of Shanti Industrial Estate, Brahma Techno, Sarojini Naidu Road, Mulund West, Mumbai, Maharashtra 400080.',
  shortLocation: 'Mulund West, Mumbai, Maharashtra',

  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(
      'Unit No 234, 2nd Floor, A Wing of Shanti Industrial Estate, Brahma Techno, Sarojini Naidu Road, Mulund West, Mumbai, Maharashtra 400080'
    ),

  businessCategories: [
    'Laptops',
    'Refurbished Laptops',
    'Desktop Computers',
    'Computer Accessories',
    'IT Solutions',
  ] as const,

  popularBrands: ['Dell', 'HP', 'Lenovo', 'ASUS', 'Acer'] as const,
} as const;
