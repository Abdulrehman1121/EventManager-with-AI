export type UserRole = 'customer' | 'vendor' | 'admin' | 'super_admin';

export type EventCategory =
  | 'wedding'
  | 'birthday'
  | 'corporate'
  | 'funeral'
  | 'religious'
  | 'anniversary'
  | 'aqeeqah'
  | 'exhibition'
  | 'family'
  | 'custom';

export type ServiceType = 'venue' | 'catering' | 'dress' | 'furniture' | 'decor' | 'photography' | 'transport' | 'salon' | 'sound' | 'funeral_service';

export type PricingType = 'rent' | 'buy' | 'book' | 'quote';

export interface Vendor {
  id: string;
  name: string;
  businessName: string;
  category: ServiceType;
  city: string;
  area: string;
  rating: number;
  reviewCount: number;
  phone: string;
  whatsapp: string;
  verified: boolean;
  avatar: string;
  coverImage: string;
  bio: string;
  joinedYear: number;
  badge?: string;
  responseRate: string;
  isDemo?: boolean;
}

export interface MarketplaceItem {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorRating: number;
  vendorWhatsapp: string;
  vendorVerified: boolean;
  isDemo?: boolean;
  title: string;
  titleUrdu: string;
  category: ServiceType;
  eventCategories: EventCategory[];
  city: string;
  area: string;
  price: number;
  originalPrice?: number;
  priceUnit: string; // e.g., 'per day', 'per head', 'per hour', 'fixed package', 'per degh'
  pricingType: PricingType; // 'rent' | 'buy' | 'book' | 'quote'
  rating: number;
  reviewCount: number;
  images: string[];
  description: string;
  descriptionUrdu: string;
  features: string[];
  capacity?: number;
  minimumOrder?: string;
  deliveryAvailable?: boolean;
  isPopular?: boolean;
  badge?: string;
  tags: string[]; // Roman Urdu and English keywords e.g. ["shadi hall", "banquet", "gulshan"]
}

export interface PlanCostItem {
  category: string;
  name: string;
  vendorName?: string;
  estimatedCost: number;
  notes: string;
}

export interface AIPackageTier {
  name: string;
  tagline: string;
  totalCost: number;
  perPersonCost: number;
  features: string[];
  costBreakdown: PlanCostItem[];
  recommendedVendorIds: string[];
}

export interface CategoryPlanRecommendation {
  categoryId: ServiceType;
  categoryName: string;
  categoryNameUrdu?: string;
  allocatedBudget: number;
  suggestedPercentage: number;
  vendors: MarketplaceItem[];
  selectedVendorId?: string;
  notes?: string;
}

export interface AIEventPlan {
  id: string;
  title: string;
  eventType: string;
  city: string;
  guests: number;
  budgetPKR: number;
  date?: string;
  summary: string;
  summaryUrdu?: string;
  packages: {
    economy: AIPackageTier;
    balanced: AIPackageTier;
    premium: AIPackageTier;
  };
  categoryRecommendations?: CategoryPlanRecommendation[];
  timelineChecklist: {
    phase: string;
    items: string[];
  }[];
  budgetTips: string[];
  generatedAt: string;
}

export type BookingStatus =
  | 'inquiry_submitted'
  | 'vendor_responded'
  | 'customer_accepted'
  | 'confirmed'
  | 'completed'
  | 'declined'
  | 'cancelled'
  | 'expired';

export interface Booking {
  id: string;
  customerId?: string;
  vendorId?: string;
  itemId: string;
  itemTitle: string;
  category: ServiceType;
  vendorName: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  eventDate: string;
  guestsCount?: number;
  totalAmount: number;
  advanceRequired?: number;
  paidAmount: number;
  status: BookingStatus;
  quotationAmount?: number | null;
  quotationNotes?: string | null;
  paymentMethod: 'JazzCash' | 'EasyPaisa' | 'Bank Transfer (Raast)' | 'Cash on Event';
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  type: PricingType;
  rentalPeriodDays?: number;
  createdAt: string;
  updatedAt?: string;
  notes?: string;
}

export interface PaymentRecord {
  id: string;
  orderType: 'booking' | 'purchase' | 'rental';
  orderId: string;
  invoiceId?: string | null;
  amount: number;
  paymentMethod: string;
  transactionReference: string;
  isDemo: boolean;
  status: 'pending' | 'verified' | 'rejected' | 'refunded';
  recordedBy: string;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  notes?: string;
  createdAt: string;
}

export interface Guest {
  id: string;
  eventId: string;
  name: string;
  phone: string;
  relation: string;
  side: 'groom' | 'bride' | 'family' | 'friend' | 'colleague' | 'general';
  rsvpStatus: 'confirmed' | 'declined' | 'pending';
  totalPax: number;
  tableOrSeat?: string;
}

export interface ChecklistItem {
  id: string;
  eventId: string;
  task: string;
  taskUrdu?: string;
  category: string;
  dueDate: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low';
}

export interface EventProject {
  id: string;
  title: string;
  category: EventCategory;
  city: string;
  eventDate: string;
  totalBudget: number;
  spentBudget: number;
  guestCount: number;
  status: 'planning' | 'booked' | 'in_progress' | 'completed';
}

export type PurchaseOrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface PurchaseOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  vendorId: string;
  vendorName: string;
  itemId: string;
  itemTitle: string;
  itemImage?: string;
  category: ServiceType;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  deliveryAddress: string;
  city: string;
  orderStatus: PurchaseOrderStatus;
  paymentMethod: string;
  paymentStatus: 'unpaid' | 'paid' | 'refunded';
  trackingNumber?: string;
  invoiceId?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type RentalOrderStatus = 'pending' | 'confirmed' | 'active' | 'returned' | 'overdue' | 'cancelled';

export interface RentalOrder {
  id: string;
  rentalNumber: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  vendorId: string;
  vendorName: string;
  itemId: string;
  itemTitle: string;
  itemImage?: string;
  category: ServiceType;
  quantity: number;
  dailyRate: number;
  durationDays: number;
  startDate: string;
  endDate: string;
  totalAmount: number;
  securityDeposit: number;
  deliveryAddress: string;
  city: string;
  rentalStatus: RentalOrderStatus;
  paymentStatus: 'unpaid' | 'deposit_paid' | 'paid' | 'refunded';
  returnDeadline: string;
  damageNotes?: string;
  invoiceId?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface InvoiceItem {
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
  description?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  orderType: 'booking' | 'purchase' | 'rental' | 'quotation';
  orderId: string;
  orderReference: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  customerAddress?: string;
  vendorId: string;
  vendorName: string;
  vendorPhone?: string;
  vendorAddress?: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  deliveryCharges: number;
  taxes: number;
  platformFee: number;
  discount: number;
  securityDeposit: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid' | 'refunded';
  paymentMethod: string;
  terms?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface VendorRegistrationInput {
  businessName: string;
  ownerName: string;
  category: ServiceType;
  city: string;
  areas: string;
  phone: string;
  whatsapp: string;
  businessAddress: string;
  cnicNumber?: string;
  ntnNumber?: string;
  bankAccountTitle?: string;
  bankName?: string;
  accountOrIban?: string;
  bio?: string;
}

export type AdminPermission =
  | 'all'
  | 'manage_users'
  | 'manage_vendors'
  | 'manage_listings'
  | 'manage_bookings'
  | 'manage_orders'
  | 'manage_rentals'
  | 'manage_quotes'
  | 'manage_finances'
  | 'manage_support'
  | 'manage_content'
  | 'manage_team'
  | 'view_audit_logs';

export interface AdminTeamMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'super_admin';
  roleName: string;
  permissions: AdminPermission[];
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface SupportInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  inquiryType: string;
  subject: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved' | 'closed';
  referenceNumber: string;
  createdAt: string;
  assignedAdmin?: string;
  internalNotes?: string;
}

export interface Review {
  id: string;
  targetType: 'vendor' | 'listing';
  targetId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  status: 'published' | 'hidden' | 'flagged';
  createdAt: string;
}

export interface ContentSetting {
  key: string;
  value: string;
  updatedAt: string;
}


