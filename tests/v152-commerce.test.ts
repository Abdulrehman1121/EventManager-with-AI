import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { db } from '../src/lib/db.ts';
import { createCommerceOrder,ensureCommerceSchema,transitionOrder,CommerceError } from '../src/lib/commerce.ts';
import { ensureLedgerSchema,reconcileOfflinePayment } from '../src/lib/reconciliation.ts';

const customer={id:'v152-customer',name:'Test Customer',email:'test@invalid.example',role:'customer',city:'Karachi'};
const vendorId='v152-vendor';
function setup(type:'buy'|'rent') {
 ensureCommerceSchema();ensureLedgerSchema();
 const id=randomUUID();
 db.prepare(`INSERT INTO vendors (id,userId,businessName,category,city,area,phone,whatsapp,verified,createdAt) VALUES (?,?,?,?,?,?,?,?,1,?)`).run(vendorId+id,null,'Fixture Supplier','catering','Karachi','Unknown','','',new Date().toISOString());
 const vid=vendorId+id;
 db.prepare(`INSERT INTO listings (id,vendorId,vendorName,vendorWhatsapp,vendorVerified,isDemo,title,category,eventCategories,city,area,price,priceUnit,pricingType,images,description,features,tags,status,createdAt) VALUES (?,?,?,?,1,0,?,?,?,?,?,?,?,?,?,?,?,?,'published',?)`).run(id,vid,'Fixture Supplier','',type+' fixture','catering','[]','Karachi','Unknown',500,'per day',type,'[]','Test fixture','[]','[]',new Date().toISOString());
 db.prepare('INSERT INTO commerce_stock (listingId,available,depositPerUnit,updatedAt) VALUES (?,?,?,?)').run(id,2,100,new Date().toISOString());
 return id;
}
const request=(itemId:string,orderType:'purchase'|'rental',key:string)=>({itemId,orderType,idempotencyKey:key,quantity:1,deliveryAddress:'Fixture street, Karachi',...(orderType==='rental'?{startDate:'2030-01-10',endDate:'2030-01-12'}:{})});

test('buy reads price from listing, writes invoice and prevents duplicate checkout',()=>{
 const id=setup('buy'),key=randomUUID();
 const result=createCommerceOrder(customer,{...request(id,'purchase',key),unitPrice:1} as any);
 const purchase=db.prepare('SELECT * FROM purchases WHERE id=?').get(result.orderId) as any;
 assert.equal(purchase.unitPrice,500);assert.equal(purchase.paymentStatus,'unpaid');
 assert.equal((db.prepare('SELECT * FROM invoices WHERE id=?').get(result.invoiceId) as any).totalAmount,500);
 assert.equal(createCommerceOrder(customer,request(id,'purchase',key)).replayed,true);
 assert.equal((db.prepare('SELECT available FROM commerce_stock WHERE listingId=?').get(id) as any).available,1);
 assert.throws(()=>createCommerceOrder(customer,{...request(id,'purchase',randomUUID()),quantity:3}),/Insufficient inventory/);
});

test('rentals reserve overlapping quantities and distinguish refundable deposits',()=>{
 const id=setup('rent');
 const a=createCommerceOrder(customer,request(id,'rental',randomUUID()));
 const b=createCommerceOrder(customer,request(id,'rental',randomUUID()));
 assert.equal(a.total,1600);assert.equal(b.total,1600);
 assert.throws(()=>createCommerceOrder(customer,request(id,'rental',randomUUID())),/fully reserved/);
 assert.equal((db.prepare('SELECT paymentStatus FROM rentals WHERE id=?').get(a.orderId) as any).paymentStatus,'unpaid');
});

test('offline proof cannot be independently verified without finance review and audit evidence',()=>{
 const id=setup('buy'),order=createCommerceOrder(customer,request(id,'purchase',randomUUID()));
 const payId=randomUUID();
 db.prepare('INSERT INTO payments (id,orderType,orderId,invoiceId,amount,paymentMethod,transactionReference,isDemo,status,recordedBy,createdAt) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(payId,'purchase',order.orderId,order.invoiceId,250,'Bank transfer',randomUUID(),0,'pending',customer.id,new Date().toISOString());
 assert.throws(()=>reconcileOfflinePayment({id:'finance',name:'Finance'},payId,'verify','short'),/Evidence/);
 assert.equal((db.prepare('SELECT paidAmount FROM invoices WHERE id=?').get(order.invoiceId) as any).paidAmount,0);
 const approved=reconcileOfflinePayment({id:'finance',name:'Finance'},payId,'verify','Bank reconciliation statement #TEST-1');
 assert.equal(approved.verifiedPaid,250);assert.equal(approved.outstanding,250);
 assert.throws(()=>reconcileOfflinePayment({id:'finance',name:'Finance'},payId,'verify','Bank reconciliation statement #TEST-1'),/transition/);
 const refunded=reconcileOfflinePayment({id:'finance',name:'Finance'},payId,'refund','Authorized refund reference TEST-1');
 assert.equal(refunded.verifiedPaid,0);
 assert.equal((db.prepare('SELECT COUNT(*) AS n FROM finance_ledger WHERE paymentId=?').get(payId) as any).n,2);
});

test('purchase fulfillment enforces vendor ownership, state machine and returns cancelled stock',()=>{
 const id=setup('buy'),order=createCommerceOrder(customer,request(id,'purchase',randomUUID()));
 assert.throws(()=>transitionOrder(customer,'purchase',order.orderId,'shipped'),/Invalid order transition/);
 assert.throws(()=>transitionOrder(customer,'purchase',order.orderId,'processing'),/Only the seller/);
 assert.throws(()=>transitionOrder({id:'stranger',role:'vendor',vendorId:'nope'},'purchase',order.orderId,'processing'),/access denied/);
 const cancelled=transitionOrder(customer,'purchase',order.orderId,'cancelled');
 assert.equal(cancelled.status,'cancelled');
 assert.equal((db.prepare('SELECT available FROM commerce_stock WHERE listingId=?').get(id) as any).available,2);
 assert.throws(()=>transitionOrder(customer,'purchase',order.orderId,'cancelled'),/Invalid order transition/);
});
