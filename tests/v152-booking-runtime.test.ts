import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {db} from '../src/lib/db.ts';
import {submitServiceInquiry,transitionServiceInquiry} from '../src/lib/booking-commerce.ts';
const customer={id:'service-customer',name:'Fixture Customer',email:'fixture@invalid.example',role:'customer'};
const seller={id:'supplier-user',name:'Fixture Supplier',role:'vendor',vendorId:'supplier-'+randomUUID()};
function serviceFixture(){
 const id=randomUUID();
 db.prepare('INSERT INTO vendors (id,userId,businessName,category,city,area,phone,whatsapp,verified,createdAt) VALUES (?,?,?,?,?,?,?,?,1,?)').run(seller.vendorId,seller.id,'Service Fixture','venue','Karachi','Unknown','','',new Date().toISOString());
 db.prepare("INSERT INTO listings (id,vendorId,vendorName,vendorWhatsapp,vendorVerified,isDemo,title,category,eventCategories,city,area,price,priceUnit,pricingType,images,description,features,tags,status,createdAt) VALUES (?,?,?,?,1,0,?,?,?,?,?,?,?,?,?,?,?,?,'published',?)").run(id,seller.vendorId,'Service Fixture','','Event service fixture','venue','[]','Karachi','Unknown',2500,'per event','book','[]','Test service supplier','[]','[]',new Date().toISOString());
 return id;
}
test('real quote lifecycle locks seller quote and inserts one unpaid invoice',()=>{
 const id=serviceFixture(),key=randomUUID();
 const enquiry={itemId:id,eventDate:'2030-04-10',guestsCount:100,idempotencyKey:key,notes:'Fixture details'};
 const created=submitServiceInquiry(customer,enquiry);
 assert.equal(submitServiceInquiry(customer,enquiry).replayed,true);
 assert.throws(()=>transitionServiceInquiry(customer,created.id,{status:'vendor_responded',quotationAmount:25000}),/Supplier permission/);
 const response=transitionServiceInquiry(seller,created.id,{status:'vendor_responded',quotationAmount:18000,quotationNotes:'Full setup'});
 assert.equal((response as any).quotationAmount,18000);
 const accepted=transitionServiceInquiry(customer,created.id,{status:'confirmed'});
 assert.equal((accepted as any).totalAmount,18000);
 assert.equal((accepted as any).paidAmount,0);
 const invoice=db.prepare("SELECT * FROM invoices WHERE orderId=? AND orderType='booking'").get(created.id) as any;
 assert.equal(invoice.totalAmount,18000);assert.equal(invoice.paidAmount,0);
 assert.throws(()=>transitionServiceInquiry(customer,created.id,{status:'confirmed'}),/Invalid booking/);
 assert.equal((db.prepare("SELECT count(*) AS n FROM invoices WHERE orderId=?").get(created.id) as any).n,1);
});
