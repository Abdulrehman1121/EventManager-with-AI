import {randomUUID} from 'node:crypto';
import {db} from './db.ts';
import {ensureCommerceSchema,CommerceError} from './commerce.ts';

/** Inventory counts represent *uncommitted* buy units or rental capacity. */
export function setVendorStock(actor:{id:string;vendorId?:string|null},listingId:string,quantity:number,depositPerUnit?:number) {
 if(!actor?.id||!actor.vendorId) throw new CommerceError('Approved vendor account required',403);
 if(typeof listingId!=='string'||!listingId||!Number.isSafeInteger(quantity)||quantity<0||quantity>100000) throw new CommerceError('Valid listing and quantity required');
 if(depositPerUnit!==undefined&&(!Number.isFinite(depositPerUnit)||depositPerUnit<0||depositPerUnit>1e10)) throw new CommerceError('Invalid refundable deposit');
 ensureCommerceSchema();db.exec('BEGIN IMMEDIATE');
 try{
  const listing=db.prepare('SELECT l.id,l.pricingType,l.status FROM listings l JOIN vendors v ON v.id=l.vendorId WHERE l.id=? AND v.id=? AND v.userId=?').get(listingId,actor.vendorId,actor.id) as any;
  if(!listing||!['buy','rent'].includes(listing.pricingType)) throw new CommerceError('Vendor inventory not accessible',403);
  if(listing.pricingType==='rent') {
   const rows=db.prepare("SELECT quantity,startDate,endDate FROM rentals WHERE itemId=? AND rentalStatus IN ('pending','confirmed','active','overdue')").all(listingId) as any[];
   const points: {d:string;n:number}[]=[];
   for(const row of rows) {
    const end=new Date(Date.parse(row.endDate+'T00:00:00Z')+86400000).toISOString().slice(0,10);
    points.push({d:row.startDate,n:Number(row.quantity)},{d:end,n:-Number(row.quantity)});
   }
   points.sort((a,b)=>a.d.localeCompare(b.d)||a.n-b.n);
   let current=0;
   for(const p of points){current+=p.n;if(current>quantity) throw new CommerceError('Existing rental reservations exceed proposed capacity',409);}
  }
  const row=db.prepare('SELECT depositPerUnit FROM commerce_stock WHERE listingId=?').get(listingId) as any;
  const deposit=depositPerUnit===undefined?Number(row?.depositPerUnit||0):Math.round(depositPerUnit*100)/100;
  db.prepare('INSERT INTO commerce_stock (listingId,available,depositPerUnit,updatedAt) VALUES (?,?,?,?) ON CONFLICT(listingId) DO UPDATE SET available=excluded.available,depositPerUnit=excluded.depositPerUnit,updatedAt=excluded.updatedAt').run(listingId,quantity,deposit,new Date().toISOString());
  db.prepare('INSERT INTO audit_logs (id,userId,userName,action,targetType,targetId,details,ipAddress,createdAt) VALUES (?,?,?,?,?,?,?,NULL,?)').run(randomUUID(),actor.id,'Vendor','VENDOR_STOCK_CONFIRMATION','listing',listingId,JSON.stringify({quantity,deposit}),new Date().toISOString());
  db.exec('COMMIT');return {listingId,quantity,depositPerUnit:deposit};
 }catch(e){db.exec('ROLLBACK');throw e;}
}
