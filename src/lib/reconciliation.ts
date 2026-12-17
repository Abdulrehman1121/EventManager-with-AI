/** Offline financial reconciliation: verified value only comes from finance-approved evidence. */
import { randomUUID } from 'node:crypto';
import { db } from './db.ts';
import { CommerceError } from './commerce.ts';

export function ensureLedgerSchema() {
 db.exec(`CREATE TABLE IF NOT EXISTS finance_ledger (
   id TEXT PRIMARY KEY, paymentId TEXT NOT NULL, orderType TEXT NOT NULL, orderId TEXT NOT NULL,
   eventType TEXT NOT NULL CHECK(eventType IN ('VERIFIED','REJECTED','REFUNDED')),
   amount REAL NOT NULL, actorId TEXT NOT NULL, evidenceReference TEXT NOT NULL,
   occurredAt TEXT NOT NULL, UNIQUE(paymentId,eventType)
 );
 CREATE INDEX IF NOT EXISTS finance_ledger_order ON finance_ledger(orderType,orderId);
 `);
}
const tables:Record<string,string>={booking:'bookings',purchase:'purchases',rental:'rentals'};
export function reconcileOfflinePayment(actor:{id:string,name:string},paymentId:string,action:'verify'|'reject'|'refund',evidenceReference:string) {
 if(!actor?.id) throw new CommerceError('Authorized finance staff required',403);
 if(typeof paymentId!=='string'||!paymentId) throw new CommerceError('Payment ID required');
 if(typeof evidenceReference!=='string'||evidenceReference.trim().length<10||evidenceReference.length>500) throw new CommerceError('Evidence reference required (10-500 characters)');
 if(!['verify','reject','refund'].includes(action)) throw new CommerceError('Unsupported reconciliation action');
 ensureLedgerSchema();
 db.exec('BEGIN IMMEDIATE');
 try {
  const payment=db.prepare('SELECT * FROM payments WHERE id=?').get(paymentId) as any;
  if(!payment) throw new CommerceError('Payment proof not found',404);
  const wanted=action==='verify'?'pending':action==='reject'?'pending':'verified';
  if(payment.status!==wanted) throw new CommerceError('Invalid payment state transition',409);
  const table=tables[payment.orderType];if(!table) throw new CommerceError('Unsupported payment order',400);
  const order=db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(payment.orderId) as any;
  if(!order) throw new CommerceError('Original order missing',409);
  const maximum=payment.orderType==='purchase'?Number(order.totalPrice):Number(order.totalAmount)+(payment.orderType==='rental'?Number(order.securityDeposit||0):0);
  const verified=(db.prepare('SELECT COALESCE(SUM(amount),0) AS amount FROM payments WHERE orderType=? AND orderId=? AND status=?').get(payment.orderType,payment.orderId,'verified') as any).amount as number;
  if(action==='verify' && Number(verified)+Number(payment.amount)>maximum+.001) throw new CommerceError('Verified amounts would exceed agreed total',409);
  const state=action==='verify'?'verified':action==='reject'?'rejected':'refunded';
  db.prepare('UPDATE payments SET status=?,verifiedBy=?,verifiedAt=? WHERE id=?').run(state,actor.id,new Date().toISOString(),paymentId);
  db.prepare('INSERT INTO finance_ledger (id,paymentId,orderType,orderId,eventType,amount,actorId,evidenceReference,occurredAt) VALUES (?,?,?,?,?,?,?,?,?)').run(randomUUID(),payment.id,payment.orderType,payment.orderId,action==='verify'?'VERIFIED':action==='reject'?'REJECTED':'REFUNDED',action==='reject'?0:action==='refund'?-Number(payment.amount):Number(payment.amount),actor.id,evidenceReference.trim(),new Date().toISOString());
  const paid=(db.prepare('SELECT COALESCE(SUM(amount),0) AS amount FROM payments WHERE orderType=? AND orderId=? AND status=?').get(payment.orderType,payment.orderId,'verified') as any).amount as number;
  const due=Math.max(0,Math.round((maximum-paid)*100)/100);
  const status=paid<=0?'unpaid':due<=.001?'paid':'partial';
  const now=new Date().toISOString().slice(0,10);
  if(payment.orderType==='booking') db.prepare('UPDATE bookings SET paidAmount=?,paymentStatus=?,updatedAt=? WHERE id=?').run(paid,status,now,order.id);
  if(payment.orderType==='purchase') db.prepare('UPDATE purchases SET paymentStatus=?,updatedAt=? WHERE id=?').run(status==='paid'?'paid':'unpaid',now,order.id);
  if(payment.orderType==='rental') db.prepare('UPDATE rentals SET paymentStatus=?,updatedAt=? WHERE id=?').run(status==='paid'?'paid':paid>0?'deposit_paid':'unpaid',now,order.id);
  db.prepare('UPDATE invoices SET paidAmount=?,balanceDue=?,paymentStatus=? WHERE orderType=? AND orderId=?').run(paid,due,status,payment.orderType,order.id);
  db.prepare('INSERT INTO audit_logs (id,userId,userName,action,targetType,targetId,details,ipAddress,createdAt) VALUES (?,?,?,?,?,?,?,NULL,?)').run(randomUUID(),actor.id,actor.name,'OFFLINE_PAYMENT_'+action.toUpperCase(),'payment',payment.id,JSON.stringify({evidenceReference:evidenceReference.trim(),amount:payment.amount,paymentId:payment.id}),new Date().toISOString());
  db.exec('COMMIT'); return {paymentId:payment.id,status:state,verifiedPaid:paid,outstanding:due};
 }catch(e){db.exec('ROLLBACK');throw e;}
}
