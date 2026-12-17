/** Quote and service booking persistence, independent of client price assertions. */
import {randomUUID} from 'node:crypto';
import {db} from './db.ts';
import {CommerceError} from './commerce.ts';
const today=()=>new Date().toISOString().slice(0,10);
export function ensureBookingSchema(){db.exec(`CREATE TABLE IF NOT EXISTS booking_idempotency(
 customerId TEXT NOT NULL,requestKey TEXT NOT NULL,requestFingerprint TEXT NOT NULL,
 bookingId TEXT NOT NULL,PRIMARY KEY(customerId,requestKey)
 );CREATE UNIQUE INDEX IF NOT EXISTS booking_invoice_unique ON invoices(orderType,orderId) WHERE orderType='booking';`);}
function err(message:string,status=400):never{throw new CommerceError(message,status);}
export function submitServiceInquiry(actor:{id:string;name:string;email:string;phone?:string;role:string},body:any){
 if(!actor.id||['admin','super_admin'].includes(actor.role))err('Customer account required',403);
 const itemId=String(body.itemId||''),eventDate=String(body.eventDate||'');
 const eventMillis=Date.parse(eventDate+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)||!Number.isFinite(eventMillis)||new Date(eventMillis).toISOString().slice(0,10)!==eventDate||eventDate<today())err('Future event date required');
 const guests=Number(body.guestsCount||1);
 if(!Number.isSafeInteger(guests)||guests<1||guests>100000)err('Invalid guest count');
 const key=String(body.idempotencyKey||'');if(key.length<12||key.length>128)err('Idempotency key required');
 const notes=String(body.notes||'').slice(0,4000),location=String(body.venueLocation||'').slice(0,255);
 const fingerprint=JSON.stringify({itemId,eventDate,guests,notes,location});
 ensureBookingSchema();db.exec('BEGIN IMMEDIATE');
 try{
  const previous=db.prepare('SELECT * FROM booking_idempotency WHERE customerId=? AND requestKey=?').get(actor.id,key) as any;
  if(previous){if(previous.requestFingerprint!==fingerprint)err('Idempotency key collision',409);db.exec('COMMIT');return {id:previous.bookingId,replayed:true};}
  const item=db.prepare(`SELECT l.* FROM listings l JOIN vendors v ON v.id=l.vendorId WHERE l.id=? AND l.status='published' AND l.isDemo=0 AND l.vendorVerified=1 AND v.verified=1`).get(itemId) as any;
  if(!item||!['book','quote'].includes(item.pricingType))err('Service not bookable',404);
  const price=item.pricingType==='quote'?0:Number(item.price);
  if(!Number.isFinite(price)||price<0)err('Invalid listing price');
  const id=`bk-${randomUUID()}`;
  db.prepare(`INSERT INTO bookings (id,customerId,vendorId,itemId,itemTitle,category,customerName,customerPhone,customerEmail,eventDate,guestsCount,venueLocation,totalAmount,advanceRequired,paidAmount,status,type,quotationAmount,quotationNotes,paymentMethod,paymentStatus,notes,createdAt,updatedAt)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0,0,'inquiry_submitted',?,NULL,NULL,'Offline transfer','unpaid',?,?,?)`).run(id,actor.id,item.vendorId,item.id,item.title,item.category,actor.name,actor.phone||'',actor.email,eventDate,guests,location,price,item.pricingType,notes,today(),today());
  db.prepare('INSERT INTO booking_idempotency (customerId,requestKey,requestFingerprint,bookingId) VALUES (?,?,?,?)').run(actor.id,key,fingerprint,id);
  db.exec('COMMIT');return {id,replayed:false};
 }catch(e){db.exec('ROLLBACK');throw e;}
}
export function transitionServiceInquiry(actor:{id:string;name:string;vendorId?:string|null;role:string;permissions?:string[]},id:string,body:any){
 ensureBookingSchema();db.exec('BEGIN IMMEDIATE');
 try{
  const booking=db.prepare('SELECT * FROM bookings WHERE id=?').get(id) as any;
  if(!booking)err('Booking not found',404);
  const buyer=actor.id===booking.customerId,seller=!!actor.vendorId&&actor.vendorId===booking.vendorId;
  const admin=actor.role==='super_admin'||(actor.role==='admin'&&(actor.permissions?.includes('manage_bookings') || actor.permissions?.includes('all')));
  if(!buyer&&!seller&&!admin)err('Booking access denied',403);
  const target=String(body.status||''),current=booking.status;
  const flows:Record<string,string[]>={inquiry_submitted:['vendor_responded','declined','cancelled'],vendor_responded:['confirmed','declined','cancelled'],confirmed:['completed','cancelled'],completed:[],cancelled:[],declined:[],expired:[]};
  if(!flows[current]?.includes(target))err('Invalid booking state transition',409);
  if(target==='vendor_responded'||target==='declined'||target==='completed') {if(!seller&&!admin)err('Supplier permission required',403);}
  if(target==='confirmed'||target==='cancelled') {if(!buyer&&!admin)err('Customer permission required',403);}
  const date=today();
  if(target==='vendor_responded') {
   const quote=Number(body.quotationAmount);
   if(!Number.isFinite(quote)||quote<=0||quote>1e10)err('Supplier quotation must be positive and finite');
   db.prepare(`UPDATE bookings SET status='vendor_responded',quotationAmount=?,quotationNotes=?,updatedAt=? WHERE id=?`).run(quote,String(body.quotationNotes||body.notes||'').slice(0,2000),date,id);
  } else if(target==='confirmed') {
   const total=Number(booking.quotationAmount);
   if(!Number.isFinite(total)||total<=0)err('Approved supplier quotation required');
   const advance=Math.round(total*.3*100)/100;
   db.prepare(`UPDATE bookings SET status='confirmed',totalAmount=?,advanceRequired=?,paidAmount=0,paymentStatus='unpaid',updatedAt=? WHERE id=?`).run(total,advance,date,id);
   const vendor=db.prepare('SELECT businessName,phone,area FROM vendors WHERE id=?').get(booking.vendorId) as any;
   if(!vendor)err('Supplier no longer available',409);
   const line=[{name:booking.itemTitle,quantity:1,unitPrice:total,total,description:`Service on ${booking.eventDate} for ${booking.guestsCount} guests`}];
   db.prepare(`INSERT INTO invoices (id,invoiceNumber,orderType,orderId,orderReference,customerId,customerName,customerEmail,customerPhone,customerAddress,vendorId,vendorName,vendorPhone,vendorAddress,issueDate,dueDate,itemsJson,subtotal,deliveryCharges,taxes,platformFee,discount,securityDeposit,totalAmount,paidAmount,balanceDue,paymentStatus,paymentMethod,terms,createdAt)
   VALUES (?,?,'booking',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,0,0,0,0,?,0,?,'unpaid','Offline transfer',?,?)`).run(`inv-${randomUUID()}`,`MEH-INV-${randomUUID()}`,id,`BK-${id}`,booking.customerId,booking.customerName,booking.customerEmail||'',booking.customerPhone,booking.venueLocation||'',booking.vendorId,vendor.businessName,vendor.phone,vendor.area,date,booking.eventDate,JSON.stringify(line),total,total,total,`Advance required: PKR ${advance}. Unverified payment; finance review required.`,date);
  } else {
   db.prepare('UPDATE bookings SET status=?,updatedAt=? WHERE id=?').run(target,date,id);
  }
  db.prepare('INSERT INTO audit_logs (id,userId,userName,action,targetType,targetId,details,ipAddress,createdAt) VALUES (?,?,?,?,?,?,?,NULL,?)').run(randomUUID(),actor.id,actor.name,'BOOKING_STATUS_CHANGE','booking',id,`${current} -> ${target}`,new Date().toISOString());
  db.exec('COMMIT');return db.prepare('SELECT * FROM bookings WHERE id=?').get(id);
 }catch(e){db.exec('ROLLBACK');throw e;}
}
