import { db } from './db.ts';

export interface CategoryAttributeDef {
  key: string;
  label: string;
  labelUrdu?: string;
  type: 'text' | 'number' | 'boolean' | 'select' | 'multiselect';
  required?: boolean;
  options?: string[];
  unit?: string;
  placeholder?: string;
}

export interface SubCategoryDef {
  code: string;
  name: string;
  nameUrdu: string;
  description: string;
}

export interface MainCategoryDef {
  code: string;
  name: string;
  nameUrdu: string;
  description: string;
  icon: string;
  displayOrder: number;
  subcategories: SubCategoryDef[];
  attributeSchema: CategoryAttributeDef[];
}

export const COMPLETE_TAXONOMY: MainCategoryDef[] = [
  {
    code: 'venue',
    name: 'Venues & Spaces',
    nameUrdu: 'بینکوئٹ و مارکی اور مقامات',
    description: 'Marquees, banquet halls, farmhouses, wedding lawns, hotel ballrooms, rooftops, and gathering spaces.',
    icon: 'Building',
    displayOrder: 1,
    subcategories: [
      { code: 'marquee', name: 'Luxury Marquees', nameUrdu: 'لگژری مارکیز', description: 'Air-conditioned marquees with custom interior setups' },
      { code: 'banquet_hall', name: 'Banquet Halls', nameUrdu: 'بینکوئٹ ہالز', description: 'Indoor banquet facilities with catering support' },
      { code: 'farmhouse', name: 'Farmhouses & Lawns', nameUrdu: 'فارم ہاؤس و لانز', description: 'Open-air private farmhouses and pools for family events' },
      { code: 'hotel_ballroom', name: 'Hotel Ballrooms', nameUrdu: 'ہوٹل بال رومز', description: '5-star and boutique hotel event spaces' },
      { code: 'community_center', name: 'Community Halls', nameUrdu: 'کمیونٹی ہالز', description: 'Affordable civic and community gathering spaces' },
      { code: 'rooftop', name: 'Rooftops & Terraces', nameUrdu: 'چھت و اوپن ایئر مقامات', description: 'Scenic rooftop venues for dholkis and dinner parties' },
    ],
    attributeSchema: [
      { key: 'guestCapacity', label: 'Maximum Guest Capacity', type: 'number', required: true, unit: 'guests' },
      { key: 'minGuests', label: 'Minimum Guests Required', type: 'number', required: false, unit: 'guests' },
      { key: 'hallCount', label: 'Number of Segregated Halls', type: 'number', required: false },
      { key: 'parkingCapacity', label: 'Parking Capacity', type: 'number', unit: 'cars' },
      { key: 'airConditioning', label: 'Climate Control (Central AC / Heating)', type: 'boolean', required: true },
      { key: 'generatorBackup', label: '100% Uninterrupted Generator Backup', type: 'boolean', required: true },
      { key: 'venueType', label: 'Venue Environment', type: 'select', options: ['Indoor (AC)', 'Outdoor Lawn', 'Covered Semi-Outdoor', 'Rooftop'] },
      { key: 'cateringPolicy', label: 'Catering Policy', type: 'select', options: ['In-House Catering Mandatory', 'Outside Approved Caterers Allowed', 'Bring Your Own Caterer'] },
      { key: 'stageIncluded', label: 'Basic Carpeted Stage Included', type: 'boolean' },
      { key: 'bridalRoom', label: 'Dedicated Bridal Dressing Suite', type: 'boolean' },
    ],
  },
  {
    code: 'catering',
    name: 'Catering & Food',
    nameUrdu: 'کیٹرنگ، پکوان و دیگیں',
    description: 'Full-service catering, shahi daigs, biryani, live BBQ counters, Pakistani buffets, and desserts.',
    icon: 'UtensilsCrossed',
    displayOrder: 2,
    subcategories: [
      { code: 'full_catering', name: 'Full-Service Event Buffets', nameUrdu: 'مکمل بوفے کیٹرنگ', description: 'Multi-course menus with fine dining service' },
      { code: 'daig_service', name: 'Traditional Shahi Daigs', nameUrdu: 'دیگیں و روایتی پکوان', description: 'Specialized 10kg/12kg daigs for biryani, qorma & pulao' },
      { code: 'live_bbq', name: 'Live BBQ & Tikka Stalls', nameUrdu: 'لائیو بار بی کیو کاؤنٹرز', description: 'On-site live charcoal grilling stations' },
      { code: 'dessert_mithai', name: 'Desserts, Mithai & Cakes', nameUrdu: 'مٹھائیاں، کیک و میٹھا', description: 'Traditional kheer, gulab jamun, wedding cakes and tea setups' },
      { code: 'serving_staff', name: 'Waiters & Service Crews', nameUrdu: 'ویٹرز و سروس اسٹاف', description: 'Uniformed professional waiters and busser teams' },
    ],
    attributeSchema: [
      { key: 'pricePerHead', label: 'Price Per Head', type: 'number', unit: 'PKR' },
      { key: 'pricePerDegh', label: 'Price Per Degh', type: 'number', unit: 'PKR' },
      { key: 'minOrderPax', label: 'Minimum Headcount Order', type: 'number', unit: 'pax' },
      { key: 'cuisineTypes', label: 'Cuisine Specialties', type: 'multiselect', options: ['Mughlai & Shahi', 'Karachi Biryani', 'Lahori Karahi', 'Continental & Chinese', 'Live BBQ', 'Vegetarian'] },
      { key: 'crockeryIncluded', label: 'Fine Bone China & Cutlery Included', type: 'boolean' },
      { key: 'serversIncluded', label: 'Uniformed Waitstaff Included', type: 'boolean' },
      { key: 'chaatStallsAvailable', label: 'Live Chaat / Gol Gappa Stalls Available', type: 'boolean' },
    ],
  },
  {
    code: 'decor',
    name: 'Event Decoration',
    nameUrdu: 'ڈیکوریشن، اسٹیج و پھول',
    description: 'Bespoke bridal stages, imported flower arrangements, floral arches, mehndi setups, and thematic lighting.',
    icon: 'Sparkles',
    displayOrder: 3,
    subcategories: [
      { code: 'bridal_stage', name: 'Bridal Stage Setups', nameUrdu: 'عروسی اسٹیج ڈیکوریشن', description: 'Grand wedding reception backdrops and sofa arrangements' },
      { code: 'floral_decor', name: 'Fresh Floral Decor', nameUrdu: 'تازہ پھولوں کی آرائش', description: 'Imported cut roses, lilies, and fragrant marigold arches' },
      { code: 'mehndi_theme', name: 'Mehndi & Mayun Decors', nameUrdu: 'مہندی و مایوں تھیمز', description: 'Vibrant yellow, marigold, genda phool and swing setups' },
      { code: 'entrance_arch', name: 'Entrance Pathways & Tunnels', nameUrdu: 'داخلی راستے و محراب', description: 'Fairy light walkways, floral tunnels, and welcome boards' },
      { code: 'table_centerpieces', name: 'Guest Table Centerpieces', nameUrdu: 'مہمانوں کے ٹیبل سنٹر پیس', description: 'Candelabras, floral globes, and customized table runners' },
    ],
    attributeSchema: [
      { key: 'stageWidth', label: 'Stage Dimensions / Width', type: 'text', placeholder: 'e.g. 24ft x 12ft' },
      { key: 'flowerType', label: 'Floral Quality', type: 'select', options: ['100% Fresh Local & Imported Flowers', 'Hybrid (Fresh & High-Grade Silk)', 'Pure Silk / Artificial'] },
      { key: 'customBackdropIncluded', label: 'Custom Fabric or Wooden CNC Backdrop', type: 'boolean' },
      { key: 'lightingRigIncluded', label: 'Warm Spotlight & Stage Illumination Included', type: 'boolean' },
      { key: 'setupLeadHours', label: 'Setup Preparation Time Needed', type: 'number', unit: 'hours' },
    ],
  },
  {
    code: 'furniture',
    name: 'Furniture & Equipment Rentals',
    nameUrdu: 'فرنیچر، شامیانہ و آلات کرایہ',
    description: 'Chairs, VIP luxury sofas, banqueting tables, carpets, shamianas, tents, heaters, coolers, and generators.',
    icon: 'Armchair',
    displayOrder: 4,
    subcategories: [
      { code: 'chairs_seating', name: 'Chairs & Banquet Seating', nameUrdu: 'کرسیاں و صوفے', description: 'Chiavari, Dior, acrylic chairs and VIP banquet couches' },
      { code: 'shamiana_tents', name: 'Shamianas, Canopies & Tents', nameUrdu: 'شامیانے، قناتیں و ٹینٹس', description: 'Waterproof marquee tents, curtains and fabric canopies' },
      { code: 'tables_carpeting', name: 'Dining Tables & Red Carpets', nameUrdu: 'میزیں و قالین', description: 'Round banquet tables, buffet counters, and aisle runners' },
      { code: 'cooling_heating', name: 'Generators, ACs & Patio Heaters', nameUrdu: 'جنریٹر، اے سی و ہیٹرز', description: 'Silent diesel power plants, mist fans, and gas patio heaters' },
      { code: 'catering_crockery', name: 'Chafing Dishes & Serving Ware', nameUrdu: 'کھانے کے برتن و کٹلری', description: 'Roll-top chafers, soup tureens, melamine and bone china' },
    ],
    attributeSchema: [
      { key: 'rentalDuration', label: 'Standard Rental Period', type: 'select', options: ['Single Event / 12 Hours', '24 Hours', 'Weekend Package', 'Weekly'] },
      { key: 'securityDeposit', label: 'Refundable Security Deposit', type: 'number', unit: 'PKR', required: true },
      { key: 'deliveryPickupIncluded', label: 'Transport Loading & Unloading Included', type: 'boolean' },
      { key: 'minimumQuantity', label: 'Minimum Rental Quantity', type: 'number' },
      { key: 'conditionRating', label: 'Equipment Condition', type: 'select', options: ['Brand New / Mint', 'A-Grade Refurbished', 'Standard Commercial'] },
    ],
  },
  {
    code: 'sound',
    name: 'Lighting, Sound & AV',
    nameUrdu: 'لائٹنگ، ساؤنڈ سسٹم و ایل ای ڈی',
    description: 'Concert sound systems, wireless mics, moving head lights, ambient fairy lights, LED video walls, and DJ mixers.',
    icon: 'Speaker',
    displayOrder: 5,
    subcategories: [
      { code: 'pa_sound', name: 'PA & Concert Sound Systems', nameUrdu: 'ساؤنڈ سسٹمز و اسپیکرز', description: 'JBL / RCF line arrays, subwoofers and wireless microphones' },
      { code: 'led_screens', name: 'SMD & LED Video Walls', nameUrdu: 'ایل ای ڈی اسکرینز', description: 'High-pitch P2/P3 SMD video displays for live relays' },
      { code: 'stage_lighting', name: 'Architectural & Stage Lights', nameUrdu: 'اسٹیج لائٹس و ایل ای ڈی فکسچرز', description: 'Sharpies, beam moving heads, parcans, and follow spots' },
      { code: 'fairy_ambient', name: 'Ambient Tree & Fairy Lights', nameUrdu: 'فیری لائٹس و قمقمے', description: 'Warm yellow fairy light curtains and garden illumination' },
    ],
    attributeSchema: [
      { key: 'soundCoveragePax', label: 'Sound Audience Capacity', type: 'number', unit: 'pax' },
      { key: 'technicianIncluded', label: 'On-Site Sound Engineer Included', type: 'boolean', required: true },
      { key: 'wirelessMicCount', label: 'Number of Cordless Microphones', type: 'number' },
      { key: 'powerRequirements', label: 'Power Draw (KVA/Amps Required)', type: 'text' },
    ],
  },
  {
    code: 'photography',
    name: 'Photography & Videography',
    nameUrdu: 'فوٹوگرافی و ویڈیوگرافی',
    description: 'Candid wedding photography, cinematic highlight films, drone aerial coverage, and customized luxury albums.',
    icon: 'Camera',
    displayOrder: 6,
    subcategories: [
      { code: 'wedding_photo', name: 'Barat & Walima Coverage', nameUrdu: 'شادی کی روایتی و کینڈڈ فوٹوگرافی', description: 'Dedicated couple portraits and ceremony highlights' },
      { code: 'cinematic_film', name: 'Cinematic Teasers & Films', nameUrdu: 'سینیمیٹک ہائی لائٹس و موویز', description: '4K stabilized films with color grading and musical score' },
      { code: 'drone_aerial', name: 'Drone Aerial Cinematography', nameUrdu: 'ڈرون کیمرہ کوریج', description: 'Permitted outdoor aerial drone venue sweeps' },
      { code: 'photobooth', name: 'Instant Photo Booths', nameUrdu: 'انسٹنٹ فوٹو بوتھ', description: 'Fun instant printed magnet strips with props' },
    ],
    attributeSchema: [
      { key: 'coverageHours', label: 'Coverage Duration Per Function', type: 'number', unit: 'hours', required: true },
      { key: 'teamCrewSize', label: 'Number of Shooters / Cinematographers', type: 'number', required: true },
      { key: 'editedPhotosCount', label: 'Guaranteed Edited High-Res Photos', type: 'number' },
      { key: 'luxuryAlbumIncluded', label: 'Storybook Flush-Mount Album Included', type: 'boolean' },
      { key: 'deliveryTimeframeWeeks', label: 'Final Master Delivery Timeline', type: 'number', unit: 'weeks' },
    ],
  },
  {
    code: 'dress',
    name: 'Bridal & Groom Fashion',
    nameUrdu: 'عروسی لباس، شیروانی و فیشن',
    description: 'Designer bridal lehengas, maxis, hand-embroidered sherwanis, waistcoats, bespoke suits, and affordable rentals.',
    icon: 'Shirt',
    displayOrder: 7,
    subcategories: [
      { code: 'bridal_lehenga', name: 'Bridal Lehengas & Maxis', nameUrdu: 'عروسی لہنگے و میکسی', description: 'Zardozi, dabka, and tilla hand-crafted bridal wear' },
      { code: 'groom_sherwani', name: 'Groom Sherwanis & Turbans', nameUrdu: 'دولہا کی شیروانی و کلا', description: 'Bespoke raw silk sherwanis, turbans, and khussas' },
      { code: 'formal_partywear', name: 'Formal Party Wear & Sarees', nameUrdu: 'پارٹی ویئر و ساڑھی', description: 'Designer chiffon, velvet, and organza evening ensembles' },
      { code: 'dress_rental', name: 'Designer Dress Rentals (3-5 Days)', nameUrdu: 'لباس کرایہ پر (تین تا پانچ دن)', description: 'Pristine dry-cleaned designer replicas for rental' },
    ],
    attributeSchema: [
      { key: 'availableForRent', label: 'Available for Rental', type: 'boolean' },
      { key: 'availableForBuy', label: 'Available for Purchase / Custom Order', type: 'boolean' },
      { key: 'sizeChart', label: 'Available Ready Sizes', type: 'multiselect', options: ['XS', 'Small', 'Medium', 'Large', 'XL', 'Custom Stitched'] },
      { key: 'fabricType', label: 'Fabric Composition', type: 'text', placeholder: 'e.g. Pure Tissue Silk, Raw Silk, Chiffon' },
      { key: 'embroideryWork', label: 'Work Detailing', type: 'text', placeholder: 'e.g. Hand Dabka, Nakshi, Swarovskis' },
      { key: 'alterationIncluded', label: 'Complementary Custom Alterations Included', type: 'boolean' },
    ],
  },
  {
    code: 'salon',
    name: 'Beauty & Personal Care',
    nameUrdu: 'میک اپ، بیوٹی سیلون و مہندی',
    description: 'Bridal signature makeup, airbrush makeup, party glam, mehndi artists, hair styling, and groom grooming.',
    icon: 'Sparkle',
    displayOrder: 8,
    subcategories: [
      { code: 'bridal_makeup', name: 'Signature Bridal Makeovers', nameUrdu: 'برائیڈل میک اپ سگنیچر', description: 'High-definition bridal makeup with lashes, hair and dupatta setting' },
      { code: 'party_makeup', name: 'Party & Engagement Looks', nameUrdu: 'پارٹی و منگنی میک اپ', description: 'Soft glam party makeup for family and bridesmaids' },
      { code: 'mehndi_artist', name: 'Bridal Mehndi Artists', nameUrdu: 'مہندی آرٹسٹ', description: 'Organic dark-stain intricate Arabic, Rajasthani and bridal henna' },
      { code: 'groom_salon', name: 'Groom Grooming & Styling', nameUrdu: 'دولہا کا گرومنگ سیلون', description: 'Facials, beard sculpting, hair styling, and event day prep' },
    ],
    attributeSchema: [
      { key: 'makeupBrandUsed', label: 'Cosmetic Brands Used', type: 'text', placeholder: 'e.g. MAC, NARS, Charlotte Tilbury, Huda Beauty' },
      { key: 'lashesDupattaIncluded', label: '3D Mink Lashes & Dupatta Setting Included', type: 'boolean', required: true },
      { key: 'onLocationAvailable', label: 'On-Location Venue/Home Service Available', type: 'boolean' },
      { key: 'trialAvailable', label: 'Pre-Wedding Makeup Trial Available', type: 'boolean' },
    ],
  },
  {
    code: 'jewellery',
    name: 'Jewellery & Accessories',
    nameUrdu: 'زیورات، جیولری و اشیاء',
    description: 'Bridal jewellery sets, gold-plated Kundan, Polki, zircon sets, rental jewellery, bangles, and bridal clutches.',
    icon: 'Gem',
    displayOrder: 9,
    subcategories: [
      { code: 'bridal_sets', name: 'Full Bridal Sets', nameUrdu: 'مکمل برائیڈل جیولری سیٹ', description: 'Choker, necklace, jhumkas, matha patti, nath and rings' },
      { code: 'jewellery_rental', name: 'Bridal Jewellery Rentals', nameUrdu: 'زیورات کرایہ پر', description: 'Premium Kundan & Polki sets for 3-day events' },
      { code: 'accessories_clutches', name: 'Clutches & Khussas', nameUrdu: 'کلچ، پرس و کھسے', description: 'Embroidered bridal clutches, batwas, and traditional footwear' },
    ],
    attributeSchema: [
      { key: 'materialComposition', label: 'Material & Plating', type: 'select', options: ['24K Gold Plated Brass', 'Silver (Chandi) 925', 'Semi-Precious Stones & Kundan', 'High-Grade Zircon'] },
      { key: 'rentalAvailable', label: 'Available for Rental', type: 'boolean' },
      { key: 'rentalDeposit', label: 'Security Deposit for Rental', type: 'number', unit: 'PKR' },
    ],
  },
  {
    code: 'invitations',
    name: 'Invitations & Printing',
    nameUrdu: 'کارڈز، پرنٹنگ و ڈیجیٹل دعوے',
    description: 'Laser-cut wedding cards, velvet boxed invitations, digital animated video invites, banners, and welcome boards.',
    icon: 'MailOpen',
    displayOrder: 10,
    subcategories: [
      { code: 'physical_cards', name: 'Luxury Printed Cards', nameUrdu: 'روایتی و لگژری شادی کارڈز', description: 'Gold foil, acrylic, velvet boxes, and handmade paper' },
      { code: 'digital_invites', name: 'WhatsApp & Digital Video Invites', nameUrdu: 'ڈیجیٹل ویڈیو کارڈز', description: 'Animated motion graphics with RSVP tracking links' },
      { code: 'signage_boards', name: 'Welcome Boards & Signage', nameUrdu: 'ویلکم بورڈز و بینرز', description: 'Easel stands, acrylic mirrors, and personalized calligraphy' },
    ],
    attributeSchema: [
      { key: 'minOrderCards', label: 'Minimum Card Order Quantity', type: 'number', unit: 'cards' },
      { key: 'printingTechnique', label: 'Printing Technique', type: 'select', options: ['Hot Foil Stamping', 'UV Embossed Print', 'Laser-Cut Acrylic', 'Digital Offset'] },
      { key: 'turnaroundDays', label: 'Turnaround Production Days', type: 'number', unit: 'days' },
    ],
  },
  {
    code: 'gifts_favors',
    name: 'Gifts & Favors',
    nameUrdu: 'شادی کے تحائف و فیور باکسز',
    description: 'Customized wedding favors, bidh boxes, luxury mithai packaging, corporate hampers, and personalized souvenirs.',
    icon: 'Gift',
    displayOrder: 11,
    subcategories: [
      { code: 'bidh_boxes', name: 'Wedding Bidh & Favor Boxes', nameUrdu: 'نکاح کی بدھ و تحائف', description: 'Dry fruit pouches, embroidered potli bags, and brass favors' },
      { code: 'mithai_boxes', name: 'Customized Mithai Packaging', nameUrdu: 'مٹھائی باکسز', description: 'Branded velvet and rigid gift boxes with personalized crests' },
      { code: 'corporate_hampers', name: 'Corporate Gift Hampers', nameUrdu: 'کارپوریٹ تحفے کے ہیمپرز', description: 'Curated executive gift boxes with company branding' },
    ],
    attributeSchema: [
      { key: 'minOrderUnits', label: 'Minimum Order Quantity', type: 'number', unit: 'units' },
      { key: 'customBrandingAvailable', label: 'Custom Names / Logo Printing Included', type: 'boolean' },
    ],
  },
  {
    code: 'transport',
    name: 'Transportation & Logistics',
    nameUrdu: 'گاڑیاں، ٹرانسپورٹ و بارات لاجسٹکس',
    description: 'Decorated wedding cars, luxury sedans, SUVs, coasters, buses for guest convoys, and protocol vans.',
    icon: 'Car',
    displayOrder: 12,
    subcategories: [
      { code: 'wedding_cars', name: 'Decorated Bridal Cars', nameUrdu: 'سجی ہوئی شادی کی کار', description: 'Mercedes, Audi, Prado, and Civic with floral decoration' },
      { code: 'guest_coasters', name: 'Barat Buses & Coasters', nameUrdu: 'بارات کوسٹرز و بسیں', description: 'Air-conditioned 29-seater and 50-seater buses for guests' },
      { code: 'vintage_cars', name: 'Vintage & Classic Cars', nameUrdu: 'کلاسک و پرانی کاریں', description: 'Classic Rolls Royce and vintage convertibles for royal grand entry' },
    ],
    attributeSchema: [
      { key: 'driverIncluded', label: 'Uniformed Driver Included', type: 'boolean', required: true },
      { key: 'fuelPolicy', label: 'Fuel Arrangement', type: 'select', options: ['Included for Standard City Limits', 'Customer Pays Actual Fuel', 'Fixed Mileage Package'] },
      { key: 'rentalDurationHours', label: 'Package Hours', type: 'number', unit: 'hours', required: true },
      { key: 'floralDecorIncluded', label: 'Fresh Flower Car Decoration Included', type: 'boolean' },
    ],
  },
  {
    code: 'planners_staffing',
    name: 'Event Planners & Staffing',
    nameUrdu: 'ایونٹ پلانرز و مین پاور سروسز',
    description: 'Turnkey wedding planners, day-of coordinators, hostess teams, bouncers, security, valet parking, and cleaning staff.',
    icon: 'Users',
    displayOrder: 13,
    subcategories: [
      { code: 'wedding_planners', name: 'Turnkey Wedding Planners', nameUrdu: 'مکمل شادی پلانرز', description: 'End-to-end design, vendor contracting, and execution' },
      { code: 'day_coordinators', name: 'Day-Of Coordinators', nameUrdu: 'دن کی کوآرڈینیشن', description: 'On-ground timeline management and protocol handling' },
      { code: 'security_valet', name: 'Valet Parking & Security', nameUrdu: 'ویلٹ پارکنگ و سکیورٹی', description: 'Trained drivers, traffic wardens, and licensed security guards' },
    ],
    attributeSchema: [
      { key: 'plannerScope', label: 'Engagement Model', type: 'select', options: ['Full Turnkey Planning', 'Partial Vendor Management', 'Day-Of Coordination Only'] },
      { key: 'experienceYears', label: 'Years of Experience', type: 'number', unit: 'years' },
    ],
  },
  {
    code: 'entertainment',
    name: 'Entertainment & Performances',
    nameUrdu: 'تفریح، قوالی، بینڈ و پرفارمنس',
    description: 'Permitted traditional dhol players, sufi qawwals, wedding emcees, instrument players, and live sound entertainment.',
    icon: 'Music',
    displayOrder: 14,
    subcategories: [
      { code: 'dhol_players', name: 'Traditional Dhol Teams', nameUrdu: 'روایتی ڈھول پلیئرز', description: 'Energetic Punjabi and Kashmiri dhol players for grand baraat' },
      { code: 'sufi_qawwali', name: 'Sufi Qawwali Ensembles', nameUrdu: 'صوفیانہ قوالی گروپ', description: 'Renowned qawwali singers with full musical troupe' },
      { code: 'hosts_emcees', name: 'Event Anchors & Hosts', nameUrdu: 'میزبان و اینکرز', description: 'Bilingual Urdu and English emcees for corporate & receptions' },
    ],
    attributeSchema: [
      { key: 'performanceHours', label: 'Performance Duration', type: 'number', unit: 'hours', required: true },
      { key: 'troupeSize', label: 'Number of Performers / Musicians', type: 'number' },
    ],
  },
  {
    code: 'celebrations',
    name: 'Birthday & Family Celebrations',
    nameUrdu: 'سالگرہ، فیملی پارٹیز و بیلون ڈیکور',
    description: 'Themed kids birthdays, balloon installations, custom cartoon cakes, magician shows, and family celebration packages.',
    icon: 'Cake',
    displayOrder: 15,
    subcategories: [
      { code: 'balloon_decor', name: 'Organic Balloon Garlands & Arches', nameUrdu: 'غباروں کی سجاوٹ', description: 'Pastel and metallic balloon rings with personalized backdrops' },
      { code: 'custom_cakes', name: 'Custom Fondant Cakes', nameUrdu: 'کسٹم فونڈنٹ کیک', description: 'Multi-tier thematic birthday cakes with custom toppers' },
      { code: 'party_supplies', name: 'Theme Tableware & Cutouts', nameUrdu: 'پارٹی سپلائیز و کٹ آؤٹس', description: 'Custom cups, party hats, eye masks, and goodie boxes' },
    ],
    attributeSchema: [
      { key: 'themeCustomization', label: 'Custom Character Theme Supported', type: 'boolean' },
      { key: 'cakeWeightLbs', label: 'Cake Weight (if included)', type: 'number', unit: 'lbs' },
    ],
  },
  {
    code: 'corporate_services',
    name: 'Corporate Events & Expos',
    nameUrdu: 'کارپوریٹ سیمینار، کانفرنس و نمائش',
    description: 'Conferences, business exhibitions, annual galas, trade booths, digital registration desks, and corporate staging.',
    icon: 'Briefcase',
    displayOrder: 16,
    subcategories: [
      { code: 'conference_av', name: 'Conference Projection & Microphones', nameUrdu: 'کانفرنس آلات', description: 'Podium mics, laser projectors, and translation headsets' },
      { code: 'expo_booths', name: 'Exhibition Shell Schemes & Booths', nameUrdu: 'نمائش بوتھ و اسٹالز', description: 'Custom octanorm and wooden exhibition stall fabrication' },
      { code: 'corporate_catering', name: 'Executive Hi-Tea & Lunches', nameUrdu: 'کارپوریٹ ہائی ٹی و لنچ', description: 'Individual box lunches and executive hot buffet setups' },
    ],
    attributeSchema: [
      { key: 'delegateCapacity', label: 'Capacity of Delegates Handled', type: 'number', unit: 'delegates' },
      { key: 'invoiceWithNTN', label: 'Corporate Tax Invoice with NTN Provided', type: 'boolean', required: true },
    ],
  },
  {
    code: 'religious_services',
    name: 'Religious & Community Events',
    nameUrdu: 'محافل، میلاد و دینی اجتماعات',
    description: 'Milad-un-Nabi, Quran Khwani, Iftar drives, community langar catering, and sound setups for religious majalis.',
    icon: 'Moon',
    displayOrder: 17,
    subcategories: [
      { code: 'milad_decor', name: 'Milad Stage & Green Carpet Setups', nameUrdu: 'محفل میلاد اسٹیج و قالین', description: 'Clean white sheets, bolsters (gaw-takiya), and floral centerpieces' },
      { code: 'langar_catering', name: 'Niaz & Tabarruk Daigs', nameUrdu: 'نیاز، لنگر و تبرک', description: 'Hygienic bulk packing of haleem, biryani, and zarda' },
      { code: 'religious_sound', name: 'Echo-Clear PA & Speaker Setups', nameUrdu: 'نعت و خطابات ساؤنڈ سسٹم', description: 'Feedback-free amplification for outdoor and indoor recitations' },
    ],
    attributeSchema: [
      { key: 'sanitaryStandards', label: 'Food Preparation Halal & Strict Hygiene Certified', type: 'boolean', required: true },
      { key: 'seatingType', label: 'Seating Style', type: 'select', options: ['Floor Carpeted with Bolsters', 'Mixed Chair & Floor', 'Standard Chairs'] },
    ],
  },
  {
    code: 'funeral_service',
    name: 'Janazah & Memorial Services',
    nameUrdu: 'خدمتِ جنازہ، تدفین و سوئم',
    description: 'Respectfully organized funeral tents, seating, chilled bottled water, mortuary ambulance transport, and soyem arrangements.',
    icon: 'HeartHandshake',
    displayOrder: 18,
    subcategories: [
      { code: 'tent_seating', name: 'Immediate Janazah Tents & Seating', nameUrdu: 'تعزیت ٹینٹ و کرسیاں', description: 'Rapid delivery of respectful white tents, chairs, and carpets' },
      { code: 'transport_ambulance', name: 'Ambulance & Janazah Vans', nameUrdu: 'جنازہ ایمبولینس و وین', description: 'Respectful mortuary transit to graveyards and ancestral grounds' },
      { code: 'soyem_food', name: 'Soyem & Chehlum Simple Meals', nameUrdu: 'سوئم کا سادہ طعام', description: 'Dignified daal-chawal or simple pulao packages for mourning families' },
    ],
    attributeSchema: [
      { key: 'rapidDeploymentHours', label: 'Emergency Setup Lead Time', type: 'number', unit: 'hours', required: true },
      { key: 'respectfulNonCommercial', label: 'Strict Protocol for Dignity & Solemnity', type: 'boolean', required: true },
    ],
  },
  {
    code: 'seasonal_outdoor',
    name: 'Seasonal & Outdoor Events',
    nameUrdu: 'اسکول فنکشنز، اسپورٹس ڈے و فیسٹیولز',
    description: 'School sports day setups, annual functions, food festivals, weather protection shamianas, and portable restrooms.',
    icon: 'Tent',
    displayOrder: 19,
    subcategories: [
      { code: 'sports_day', name: 'Sports Day & Ground Markings', nameUrdu: 'اسپورٹس ڈے ٹینٹ و مارکنگز', description: 'Track markings, podiums, winner ribbons, and guest sunshades' },
      { code: 'festival_stalls', name: 'Mela & Food Festival Stalls', nameUrdu: 'میلہ و فوڈ اسٹالز', description: 'Wooden counters, branded canopies, and temporary power stations' },
    ],
    attributeSchema: [
      { key: 'weatherProofing', label: 'Rain & Wind Resistance Rating', type: 'text' },
    ],
  },
  {
    code: 'event_tech',
    name: 'Digital & Event Technology',
    nameUrdu: 'ڈیجیٹل دعوت نامے و رجسٹریشن سسٹم',
    description: 'Custom event RSVP portals, QR code check-in kiosks, digital guest book displays, and hybrid live streaming.',
    icon: 'QrCode',
    displayOrder: 20,
    subcategories: [
      { code: 'rsvp_web', name: 'Custom Wedding Websites & RSVP', nameUrdu: 'شادی کی ویب سائٹ و آر ایس وی پی', description: 'Personalized modern landing page with Google Maps & schedule' },
      { code: 'qr_checkin', name: 'QR-Code Guest Desk & Badge Printing', nameUrdu: 'کیو آر کوڈ گیسٹ چیک ان', description: 'Instant badge check-in scanners to eliminate entrance congestion' },
      { code: 'live_stream', name: 'Overseas Family 4K Live Streaming', nameUrdu: 'اوورسیز لائیو اسٹریمنگ', description: 'Private secure YouTube/Vimeo HD stream for relatives abroad' },
    ],
    attributeSchema: [
      { key: 'hostingDurationMonths', label: 'Website Active Duration', type: 'number', unit: 'months' },
      { key: 'multiDeviceResponsive', label: 'Mobile, Tablet & Desktop Responsive', type: 'boolean', required: true },
    ],
  },
  {
    code: 'custom_services',
    name: 'Custom & Specialty Services',
    nameUrdu: 'خصوصی و دیگر کسٹم خدمات',
    description: 'Cold fire pyro entries, customized floral chadar for bride, customized fireworks (where permitted), and niche services.',
    icon: 'Wand2',
    displayOrder: 21,
    subcategories: [
      { code: 'pyro_effects', name: 'Cold Fire & Dry Ice Entry Clouds', nameUrdu: 'کولڈ فائر و ڈرائی آئس اسموک', description: 'Smoke-free indoor cold spark machines and dense cloud entry' },
      { code: 'floral_chadar', name: 'Handcrafted Bridal Chadars', nameUrdu: 'برائیڈل پھولوں کی چادر', description: 'Fresh floral chadar carried above the bride during grand arrival' },
    ],
    attributeSchema: [
      { key: 'safetyPermitsVerified', label: 'Strict Indoor Safety Compliance Verified', type: 'boolean', required: true },
    ],
  },
];

// Helper to seed or synchronize the complete taxonomy table into SQLite
export function ensureTaxonomySeeded(): void {
  try {
    const existingCount = (db.prepare('SELECT COUNT(*) as count FROM category_taxonomies').get() as any)?.count || 0;
    if (existingCount >= COMPLETE_TAXONOMY.length) {
      return;
    }

    const insertStmt = db.prepare(`
      INSERT OR REPLACE INTO category_taxonomies (
        id, code, name, nameUrdu, description, parentId, icon, attributesSchemaJson, displayOrder, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    for (const cat of COMPLETE_TAXONOMY) {
      insertStmt.run(
        `cat-${cat.code}`,
        cat.code,
        cat.name,
        cat.nameUrdu,
        cat.description,
        null,
        cat.icon,
        JSON.stringify(cat.attributeSchema),
        cat.displayOrder
      );

      // Seed subcategories with parentId
      for (const sub of cat.subcategories) {
        insertStmt.run(
          `sub-${cat.code}-${sub.code}`,
          `${cat.code}__${sub.code}`,
          sub.name,
          sub.nameUrdu,
          sub.description,
          `cat-${cat.code}`,
          cat.icon,
          JSON.stringify([]),
          cat.displayOrder
        );
      }
    }
  } catch (err: any) {
    console.error('Error seeding category taxonomy:', err.message);
  }
}

// Canonical category resolution
export function getTaxonomyCategory(codeOrAlias: string): MainCategoryDef | undefined {
  if (!codeOrAlias) return undefined;
  const clean = codeOrAlias.trim().toLowerCase();

  // Direct code match
  const direct = COMPLETE_TAXONOMY.find((c) => c.code === clean);
  if (direct) return direct;

  // Common aliases
  const aliasMap: Record<string, string> = {
    hall: 'venue',
    marquee: 'venue',
    banquet: 'venue',
    farmhouse: 'venue',
    lawn: 'venue',
    food: 'catering',
    degh: 'catering',
    biryani: 'catering',
    flowers: 'decor',
    flower: 'decor',
    floral: 'decor',
    stage: 'decor',
    tent: 'furniture',
    shamiana: 'furniture',
    chairs: 'furniture',
    av: 'sound',
    dj: 'sound',
    lights: 'sound',
    lighting: 'sound',
    photo: 'photography',
    video: 'photography',
    drone: 'photography',
    lehenga: 'dress',
    sherwani: 'dress',
    attire: 'dress',
    fashion: 'dress',
    makeup: 'salon',
    beauty: 'salon',
    henna: 'salon',
    mehndi: 'salon',
    jewelry: 'jewellery',
    jewels: 'jewellery',
    kundan: 'jewellery',
    invitation: 'invitations',
    cards: 'invitations',
    car: 'transport',
    cars: 'transport',
    limo: 'transport',
    planner: 'planners_staffing',
    staff: 'planners_staffing',
    qawwali: 'entertainment',
    dhol: 'entertainment',
    birthday: 'celebrations',
    balloons: 'celebrations',
    corporate: 'corporate_services',
    conference: 'corporate_services',
    expo: 'corporate_services',
    milad: 'religious_services',
    quran: 'religious_services',
    janazah: 'funeral_service',
    mayyat: 'funeral_service',
    funeral: 'funeral_service',
    rsvp: 'event_tech',
  };

  const resolvedCode = aliasMap[clean];
  if (resolvedCode) {
    return COMPLETE_TAXONOMY.find((c) => c.code === resolvedCode);
  }

  return undefined;
}
