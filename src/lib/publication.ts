/** Seller-submitted inventory is distinct from web-discovered businesses. */
import { randomUUID } from 'node:crypto';
import { db } from './db.ts';
import { COMPLETE_TAXONOMY } from './taxonomy.ts';
import { ensureCommerceSchema, CommerceError } from './commerce.ts';

export function ensurePublicationSchema() {
 ensureCommerceSchema();
 db.exec(`CREATE TABLE IF NOT EXISTS listing_provenance (
 listingId TEXT PRIMARY KEY, origin TEXT NOT NULL CHECK(origin IN ('vendor_submission','authorized_source')),
 submittedBy TEXT NOT NULL, imagePermission TEXT NOT NULL CHECK(imagePermission IN ('none','licensed')),
 imageEvidence TEXT, approvedBy TEXT, approvedAt TEXT, reviewNotes TEXT,
 createdAt TEXT NOT NULL
 );`);
}
export function submitVendorListing(actor:{id:string;vendorId?:string|null;role:string},input:any) {
 ensurePublicationSchema();
 if(!actor.vendorId||!['vendor','customer'].includes(actor.role)) throw new CommerceError('Vendor association required',403);
 const vendor=db.prepare('SELECT * FROM vendors WHERE id=? AND userId=?').get(actor.vendorId,actor.id) as any;
 if(!vendor) throw new CommerceError('Vendor account not found',403);
 const category=String(input.category||'');
 if(!COMPLETE_TAXONOMY.some(c=>c.code===category)) throw new CommerceError('Unknown category');
 const type=String(input.pricingType||'');if(!['buy','rent','book','quote'].includes(type)) throw new CommerceError('Invalid pricing type');
 const title=String(input.title||'').trim();const description=String(input.description||'').trim();
 if(title.length<5||title.length>160||description.length<15||description.length>5000) throw new CommerceError('Listing title and description required');
 const price=Number(input.price);
 if(type!=='quote'&&(!Number.isFinite(price)||price<=0)) throw new CommerceError('Valid supplier-provided price required');
 const available=Number(input.availableQuantity);
 if(['buy','rent'].includes(type)&&(!Number.isSafeInteger(available)||available<0||available>100000)) throw new CommerceError('Confirmed stock quantity required');
 // Public remote images cannot be marked licensed merely because a seller supplies a URL.
 const images=Array.isArray(input.images)?input.images:[];
 if(images.length && (!Array.isArray(input.imageEvidence)||input.imageEvidence.length!==images.length||input.imageEvidence.some((v:any)=>typeof v!=='string'||v.trim().length<12))) throw new CommerceError('Image licensing evidence required for every image');
 if(images.some((v:any)=>typeof v!=='string'||!v.startsWith('https://'))) throw new CommerceError('Only secure, documented image URLs are accepted');
 const id=`lst-${randomUUID()}`,now=new Date().toISOString();
 db.exec('BEGIN IMMEDIATE');
 try {
  db.prepare(`INSERT INTO listings (id,vendorId,vendorName,vendorWhatsapp,vendorVerified,isDemo,title,category,eventCategories,city,area,price,priceUnit,pricingType,images,description,features,tags,status,createdAt)
  VALUES (?,?,?,?,0,0,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?)`).run(id,vendor.id,vendor.businessName,vendor.whatsapp,title,category,JSON.stringify([]),vendor.city,vendor.area,type==='quote'?0:price,String(input.priceUnit||'per item').slice(0,80),type,JSON.stringify(images),description,JSON.stringify([]),JSON.stringify([]),now);
  if(['buy','rent'].includes(type)) db.prepare('INSERT INTO commerce_stock (listingId,available,depositPerUnit,updatedAt) VALUES (?,?,?,?)').run(id,available,type==='rent'?Math.max(0,Number(input.depositPerUnit)||0):0,now);
  db.prepare('INSERT INTO listing_provenance (listingId,origin,submittedBy,imagePermission,imageEvidence,createdAt) VALUES (?,?,?,?,?,?)').run(id,'vendor_submission',actor.id,images.length?'licensed':'none',images.length?JSON.stringify(input.imageEvidence):null,now);
  db.exec('COMMIT');return {listingId:id,status:'pending'};
 } catch(e){db.exec('ROLLBACK');throw e;}
}
export function approveVendorListing(actor:{id:string;name:string},listingId:string,notes:string) {
 if(!actor.id||!notes||notes.trim().length<10) throw new CommerceError('Reviewer and review evidence required');
 ensurePublicationSchema();db.exec('BEGIN IMMEDIATE');
 try {
  const listing=db.prepare(`SELECT l.*,v.verified AS verified,v.userId AS owner,p.origin,p.imagePermission,p.imageEvidence FROM listings l JOIN vendors v ON v.id=l.vendorId JOIN listing_provenance p ON p.listingId=l.id WHERE l.id=?`).get(listingId) as any;
  if(!listing) throw new CommerceError('Listing provenance missing',404);
  if(listing.status!=='pending'||listing.origin!=='vendor_submission'||listing.verified!==1||!listing.owner) throw new CommerceError('Vendor authorization or review status not satisfied',409);
  const images=JSON.parse(listing.images||'[]');
  if(images.length && (listing.imagePermission!=='licensed'||!listing.imageEvidence)) throw new CommerceError('Image rights unresolved',409);
  if(['buy','rent'].includes(listing.pricingType)) {
   const stock=db.prepare('SELECT available FROM commerce_stock WHERE listingId=?').get(listingId) as any;
   if(!stock||stock.available<1||listing.price<=0) throw new CommerceError('Stock or pricing not confirmed',409);
  }
  db.prepare("UPDATE listings SET status='published',vendorVerified=1 WHERE id=? AND status='pending'").run(listingId);
  db.prepare('UPDATE listing_provenance SET approvedBy=?,approvedAt=?,reviewNotes=? WHERE listingId=?').run(actor.id,new Date().toISOString(),notes.trim(),listingId);
  db.prepare('INSERT INTO audit_logs (id,userId,userName,action,targetType,targetId,details,ipAddress,createdAt) VALUES (?,?,?,?,?,?,?,NULL,?)').run(randomUUID(),actor.id,actor.name,'PUBLISH_VERIFIED_LISTING','listing',listingId,notes.trim(),new Date().toISOString());
  db.exec('COMMIT');return {listingId,status:'published'};
 } catch(e){db.exec('ROLLBACK');throw e;}
}
