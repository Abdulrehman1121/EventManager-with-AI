import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {db} from '../src/lib/db.ts';
import {submitVendorListing,approveVendorListing,ensurePublicationSchema} from '../src/lib/publication.ts';
const actor={id:'vendor-user-'+randomUUID(),role:'vendor',vendorId:'vendor-'+randomUUID()};
test('supplier draft must be verified and reviewed before becoming publicly bookable',()=>{
 ensurePublicationSchema();
 db.prepare('INSERT INTO vendors (id,userId,businessName,category,city,area,phone,whatsapp,verified,createdAt) VALUES (?,?,?,?,?,?,?,?,0,?)').run(actor.vendorId,actor.id,'Sample Approved by Tests','catering','Karachi','unknown','','',new Date().toISOString());
 const listed=submitVendorListing(actor,{title:'Fixture catering service',category:'catering',pricingType:'buy',price:750,availableQuantity:3,description:'Authentic supplier entered descriptive text for review',images:[]});
 assert.equal(listed.status,'pending');
 assert.equal((db.prepare('SELECT status FROM listings WHERE id=?').get(listed.listingId) as any).status,'pending');
 assert.throws(()=>approveVendorListing({id:'staff',name:'Staff'},listed.listingId,'Supplier reviewed in test'),/authorization/);
 db.prepare('UPDATE vendors SET verified=1 WHERE id=?').run(actor.vendorId);
 const result=approveVendorListing({id:'staff',name:'Staff'},listed.listingId,'Supplier authorization evidence reviewed');
 assert.equal(result.status,'published');
 assert.throws(()=>approveVendorListing({id:'staff',name:'Staff'},listed.listingId,'Supplier authorization evidence reviewed'),/authorization/);
 assert.equal((db.prepare('SELECT COUNT(*) AS n FROM audit_logs WHERE action=? AND targetId=?').get('PUBLISH_VERIFIED_LISTING',listed.listingId) as any).n,1);
});
test('no published record from unverified claims or unsourced images',()=>{
 assert.throws(()=>submitVendorListing(actor,{title:'Fixture unsourced photograph',category:'catering',pricingType:'buy',price:500,availableQuantity:1,description:'A listing with a copyright-unknown external image',images:['https://example.com/item.jpg']}),/licensing evidence/);
 assert.throws(()=>submitVendorListing(actor,{title:'Fixture unknown category',category:'nonexistent',pricingType:'buy',price:500,availableQuantity:1,description:'The product name is from a supplier'}),/Unknown category/);
});
