import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {db} from '../src/lib/db.ts';
import {ensureCommerceSchema,createCommerceOrder} from '../src/lib/commerce.ts';
import {setVendorStock} from '../src/lib/vendor-inventory.ts';
const actor={id:randomUUID(),vendorId:randomUUID()};
test('vendor stock is owner-scoped and cannot undercut simultaneous rentals',()=>{
 ensureCommerceSchema();const id=randomUUID();
 db.prepare('INSERT INTO vendors (id,userId,businessName,category,city,area,phone,whatsapp,verified,createdAt) VALUES (?,?,?,?,?,?,?,?,1,?)').run(actor.vendorId,actor.id,'Fixture Rental Provider','furniture','Karachi','Unknown','','',new Date().toISOString());
 db.prepare("INSERT INTO listings (id,vendorId,vendorName,vendorWhatsapp,vendorVerified,isDemo,title,category,eventCategories,city,area,price,priceUnit,pricingType,images,description,features,tags,status,createdAt) VALUES (?,?,?,?,1,0,?,?,?,?,?,?,?,?,?,?,?,?,'published',?)").run(id,actor.vendorId,'Fixture Rental Provider','','Rental fixture title','furniture','[]','Karachi','Unknown',120,'day','rent','[]','Equipment rental','[]','[]',new Date().toISOString());
 assert.throws(()=>setVendorStock({id:'stranger',vendorId:'unknown'},id,3),/not accessible/);
 assert.equal(setVendorStock(actor,id,2,300).quantity,2);
 const user={id:'buyer',name:'Buyer',email:'buyer@invalid.example',role:'customer'};
 const a=createCommerceOrder(user,{orderType:'rental',itemId:id,quantity:2,deliveryAddress:'Karachi address',startDate:'2030-02-01',endDate:'2030-02-03',idempotencyKey:randomUUID()});
 assert.equal(a.total,1320);
 assert.throws(()=>setVendorStock(actor,id,1),/reservations exceed/);
 assert.equal(setVendorStock(actor,id,2).quantity,2);
});
