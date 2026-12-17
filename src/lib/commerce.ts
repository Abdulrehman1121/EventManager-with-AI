/** Server-authoritative order creation. Never use client-supplied prices or supplier identity. */
import { randomUUID } from 'node:crypto';
import { db } from './db.ts';

export class CommerceError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status=status; }
}

type Actor = { id:string; name:string; email:string; phone?:string; city?:string; role:string };
type Request = { orderType: 'purchase'|'rental'; itemId:string; quantity?:number; startDate?:string; endDate?:string; deliveryAddress?:string; city?:string; notes?:string; idempotencyKey?:string };
const dateOnly = () => new Date().toISOString().slice(0,10);
const makeId = (prefix:string) => `${prefix}-${randomUUID()}`;
const money = (n:number) => Math.round((n + Number.EPSILON)*100)/100;
function fail(message:string,status=400):never {throw new CommerceError(message,status);}

// Explicit schema extension; existing records are never overwritten or deleted.
export function ensureCommerceSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS commerce_stock (
      listingId TEXT PRIMARY KEY, available INTEGER NOT NULL CHECK(available >= 0),
      depositPerUnit REAL NOT NULL DEFAULT 0 CHECK(depositPerUnit >= 0),
      updatedAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS commerce_idempotency (
      customerId TEXT NOT NULL, requestKey TEXT NOT NULL,
      fingerprint TEXT NOT NULL, orderType TEXT NOT NULL, orderId TEXT NOT NULL, invoiceId TEXT NOT NULL,
      PRIMARY KEY(customerId, requestKey)
    );
    CREATE INDEX IF NOT EXISTS commerce_purchases_item ON purchases(itemId,orderStatus);
    CREATE INDEX IF NOT EXISTS commerce_rentals_item_dates ON rentals(itemId,startDate,endDate,rentalStatus);
  `);
}

function invoice(input:{type:'purchase'|'rental';orderId:string;orderNumber:string;user:Actor;listing:any;address:string;quantity:number;unitPrice:number;subtotal:number;deposit:number;description:string;dueDate:string;invoiceId:string}) {
 const {type,orderId,orderNumber,user,listing,address,quantity,unitPrice,subtotal,deposit,description,dueDate,invoiceId}=input;
 const total=money(subtotal+deposit);
 const items=[{name:listing.title,quantity,unitPrice,total:subtotal,description}];
 if(deposit) items.push({name:'Refundable security deposit',quantity:1,unitPrice:deposit,total:deposit,description:'Refundable after satisfactory return'});
 db.prepare(`INSERT INTO invoices (
 id,invoiceNumber,orderType,orderId,orderReference,customerId,customerName,customerEmail,customerPhone,customerAddress,
 vendorId,vendorName,vendorPhone,vendorAddress,issueDate,dueDate,itemsJson,
 subtotal,deliveryCharges,taxes,platformFee,discount,securityDeposit,totalAmount,paidAmount,balanceDue,paymentStatus,paymentMethod,terms,createdAt
 ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, ?,0,0,0,0,?,?,0,?,'unpaid','Offline transfer','Payment instructions are provided separately. Payment is unverified until reviewed by authorized finance staff.',?)`).run(
 invoiceId,makeId('MEH-INV'),type,orderId,orderNumber,user.id,user.name,user.email,user.phone||'',address,
 listing.vendorId,listing.vendorName,'','',dateOnly(),dueDate,JSON.stringify(items),subtotal,deposit,total,total,dateOnly());
}

/** Single SQLite write transaction ensures stock, overlap, idempotency and invoice are atomic. */
export function createCommerceOrder(user:Actor, request:Request) {
 if(!user?.id || user.role === 'admin' || user.role === 'super_admin') fail('Customer account required',403);
 if(!['purchase','rental'].includes(request.orderType)) fail('Unsupported transaction type');
 if(typeof request.itemId !== 'string' || !request.itemId) fail('Listing required');
 if(!Number.isSafeInteger(request.quantity) || (request.quantity||0)<1 || (request.quantity||0)>1000) fail('Quantity must be a positive integer');
 const quantity=request.quantity!;
 const key=request.idempotencyKey;
 if(typeof key !== 'string' || key.length<12 || key.length>128) fail('Idempotency key required (12-128 characters)');
 const address=String(request.deliveryAddress||'').trim();
 if(address.length<5 || address.length>500) fail('Valid delivery address required');
 const isRental=request.orderType==='rental';
 const start=String(request.startDate||'');const end=String(request.endDate||'');
 let days=1;
 if(isRental) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)) fail('Valid rental dates required');
  const a=Date.parse(start+'T00:00:00Z'),b=Date.parse(end+'T00:00:00Z');
  if(!Number.isFinite(a)||!Number.isFinite(b)||start!==new Date(a).toISOString().slice(0,10)||end!==new Date(b).toISOString().slice(0,10)||a<Date.parse(dateOnly()+'T00:00:00Z')||b<a) fail('Invalid rental period');
  days=Math.round((b-a)/86400000)+1;
  if(days>365) fail('Rental period too long');
 }
 const fingerprint=JSON.stringify({type:request.orderType,itemId:request.itemId,quantity,start:isRental?start:null,end:isRental?end:null,address});
 ensureCommerceSchema();
 db.exec('BEGIN IMMEDIATE');
 try {
  const previous=db.prepare('SELECT * FROM commerce_idempotency WHERE customerId=? AND requestKey=?').get(user.id,key) as any;
  if(previous) {
   if(previous.fingerprint!==fingerprint) fail('Idempotency key was used with different order details',409);
   db.exec('COMMIT');return {orderId:previous.orderId,invoiceId:previous.invoiceId,orderType:previous.orderType,replayed:true};
  }
  const listing=db.prepare(`SELECT l.* FROM listings l JOIN vendors v ON v.id=l.vendorId WHERE l.id=? AND l.status='published' AND l.isDemo=0 AND l.vendorVerified=1 AND v.verified=1`).get(request.itemId) as any;
  if(!listing) fail('Listing is not available for orders',404);
  if(listing.pricingType!==(isRental?'rent':'buy')) fail('Listing does not support this transaction');
  const price=Number(listing.price);
  if(!Number.isFinite(price)||price<=0) fail('Listing has no verified price');
  const stock=db.prepare('SELECT * FROM commerce_stock WHERE listingId=?').get(listing.id) as any;
  if(!stock) fail('Vendor has not confirmed available inventory',409);
  if(quantity>stock.available) fail('Insufficient inventory',409);
  if(isRental) {
   const occupied=db.prepare(`SELECT COALESCE(SUM(quantity),0) AS used FROM rentals WHERE itemId=? AND rentalStatus IN ('pending','confirmed','active','overdue') AND startDate<=? AND endDate>=?`).get(listing.id,end,start) as any;
   if(quantity+Number(occupied.used)>stock.available) fail('Rental dates are fully reserved',409);
  } else {
   const updated=db.prepare('UPDATE commerce_stock SET available=available-?,updatedAt=? WHERE listingId=? AND available>=?').run(quantity,dateOnly(),listing.id,quantity);
   if(updated.changes!==1) fail('Inventory changed, please retry',409);
  }
  const orderId=makeId(isRental?'rnt':'pur');const invoiceId=makeId('inv');const number=makeId(isRental?'MEH-RNT':'MEH-PUR');
  const subtotal=money(price*quantity*days);const deposit=isRental?money(Number(stock.depositPerUnit||0)*quantity):0;
  if(isRental) {
   db.prepare(`INSERT INTO rentals (id,rentalNumber,customerId,customerName,customerEmail,customerPhone,vendorId,vendorName,itemId,itemTitle,itemImage,category,quantity,dailyRate,durationDays,startDate,endDate,totalAmount,securityDeposit,deliveryAddress,city,rentalStatus,paymentStatus,returnDeadline,invoiceId,notes,createdAt,updatedAt)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending','unpaid',?,?,?,?,?)`).run(orderId,number,user.id,user.name,user.email,user.phone||'',listing.vendorId,listing.vendorName,listing.id,listing.title,'',listing.category,quantity,price,days,start,end,subtotal,deposit,address,listing.city,end+' 12:00',invoiceId,String(request.notes||'').slice(0,2000),dateOnly(),dateOnly());
  } else {
   db.prepare(`INSERT INTO purchases (id,orderNumber,customerId,customerName,customerEmail,customerPhone,vendorId,vendorName,itemId,itemTitle,itemImage,category,quantity,unitPrice,totalPrice,deliveryAddress,city,orderStatus,paymentMethod,paymentStatus,invoiceId,notes,createdAt,updatedAt)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending','Offline transfer','unpaid',?,?,?,?)`).run(orderId,number,user.id,user.name,user.email,user.phone||'',listing.vendorId,listing.vendorName,listing.id,listing.title,'',listing.category,quantity,price,subtotal,address,listing.city,invoiceId,String(request.notes||'').slice(0,2000),dateOnly(),dateOnly());
  }
  invoice({type:request.orderType,orderId,orderNumber:number,user,listing,address,quantity,unitPrice:isRental?price*days:price,subtotal,deposit,description:isRental?`Rental ${start} through ${end}`:'Marketplace purchase',dueDate:isRental?start:dateOnly(),invoiceId});
  db.prepare('INSERT INTO commerce_idempotency (customerId,requestKey,fingerprint,orderType,orderId,invoiceId) VALUES (?,?,?,?,?,?)').run(user.id,key,fingerprint,request.orderType,orderId,invoiceId);
  db.exec('COMMIT');return {orderId,invoiceId,orderNumber:number,orderType:request.orderType,total:money(subtotal+deposit),paid:0,replayed:false};
 } catch(err) {db.exec('ROLLBACK');throw err;}
}

const statusFlow:Record<string,Record<string,string[]>>={
 purchase:{pending:['processing','cancelled'],processing:['shipped','cancelled'],shipped:['delivered'],delivered:[],cancelled:[]},
 rental:{pending:['confirmed','cancelled'],confirmed:['active','cancelled'],active:['returned','overdue'],overdue:['returned'],returned:[],cancelled:[]},
};
/** Only the actual customer may cancel, and only the approved vendor may fulfill. */
export function transitionOrder(actor:{id:string;role:string;vendorId?:string|null;permissions?:string[]},type:'purchase'|'rental',id:string,status:string,damageNotes?:string) {
 const table=type==='purchase'?'purchases':type==='rental'?'rentals':null;
 if(!table||typeof id!=='string'||!id) throw new CommerceError('Unknown order type');
 db.exec('BEGIN IMMEDIATE');
 try {
  const order=db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(id) as any;
  if(!order) throw new CommerceError('Order not found',404);
  const customer=order.customerId===actor.id;
  const seller=!!actor.vendorId && order.vendorId===actor.vendorId;
  // Callers must verify administrative permission at the API boundary.
  const finance=actor.role==='super_admin'||(actor.role==='admin'&&(actor.permissions?.includes('manage_finances') || actor.permissions?.includes('manage_orders') || actor.permissions?.includes('manage_rentals') || actor.permissions?.includes('all')));
  if(!customer&&!seller&&!finance) throw new CommerceError('Order access denied',403);
  const statusCol=type==='purchase'?'orderStatus':'rentalStatus';
  const current=String(order[statusCol]);
  if(!statusFlow[type][current]?.includes(status)) throw new CommerceError('Invalid order transition',409);
  if(customer&&status!=='cancelled'&&!seller&&!finance) throw new CommerceError('Only the seller may fulfill an order',403);
  if(status==='cancelled' && customer && current!=='pending' && current!=='confirmed') throw new CommerceError('Seller intervention required to cancel processed order',403);
  const now=dateOnly();
  if(type==='purchase') {
   db.prepare('UPDATE purchases SET orderStatus=?,updatedAt=? WHERE id=?').run(status,now,id);
   if(status==='cancelled') {
    ensureCommerceSchema();
    db.prepare('UPDATE commerce_stock SET available=available+?,updatedAt=? WHERE listingId=?').run(order.quantity,now,order.itemId);
   }
  } else {
   if(damageNotes!==undefined && (status!=='returned'||(!seller&&!finance))) throw new CommerceError('Only supplier may document return damage',403);
   if(damageNotes!==undefined) db.prepare('UPDATE rentals SET rentalStatus=?,damageNotes=?,updatedAt=? WHERE id=?').run(status,String(damageNotes).slice(0,2000),now,id);
   else db.prepare('UPDATE rentals SET rentalStatus=?,updatedAt=? WHERE id=?').run(status,now,id);
  }
  db.prepare('INSERT INTO audit_logs (id,userId,userName,action,targetType,targetId,details,ipAddress,createdAt) VALUES (?,?,?,?,?,?,?,NULL,?)').run(randomUUID(),actor.id,'Order actor','ORDER_STATUS_CHANGE',type,id,`${current} -> ${status}`,new Date().toISOString());
  db.exec('COMMIT');return {type,id,previousStatus:current,status};
 } catch(e){db.exec('ROLLBACK');throw e;}
}
