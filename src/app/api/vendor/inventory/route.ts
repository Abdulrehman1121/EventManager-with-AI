import {NextRequest,NextResponse} from 'next/server';
import {getSessionUser} from '@/lib/auth';
import {db} from '@/lib/db';
import {setVendorStock,} from '@/lib/vendor-inventory';
import {ensureCommerceSchema,CommerceError} from '@/lib/commerce';
import {checkMutationOrigin} from '@/lib/request-security';
export async function GET(req:NextRequest){
 try{
  const user=await getSessionUser(req);
  if(!user?.vendorId) return NextResponse.json({success:false,error:'Vendor account required'},{status:403});
  ensureCommerceSchema();
  const rows=db.prepare(`SELECT l.*,s.available,s.depositPerUnit FROM listings l JOIN vendors v ON v.id=l.vendorId LEFT JOIN commerce_stock s ON s.listingId=l.id WHERE v.id=? AND v.userId=? ORDER BY l.createdAt DESC`).all(user.vendorId,user.id);
  return NextResponse.json({success:true,listings:rows});
 }catch{return NextResponse.json({success:false,error:'Inventory query failed'},{status:500});}
}
export async function PATCH(req:NextRequest){
 if(!checkMutationOrigin(req)) return NextResponse.json({success:false,error:'Invalid request origin'},{status:403});
 try{
  const user=await getSessionUser(req);
  if(!user) return NextResponse.json({success:false,error:'Authentication required'},{status:401});
  const body=await req.json();
  const result=setVendorStock(user,body.listingId,body.quantity,body.depositPerUnit);
  return NextResponse.json({success:true,stock:result});
 }catch(e:any){return NextResponse.json({success:false,error:e instanceof CommerceError?e.message:'Inventory update failed'},{status:e instanceof CommerceError?e.status:500});}
}
