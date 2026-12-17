/** Cross-site request forgery barrier for cookie-authenticated JSON mutations. */
export function checkMutationOrigin(request:{headers:{get(name:string):string|null};url:string}):boolean {
 const origin=request.headers.get('origin');
 const production=process.env.NODE_ENV==='production';
 const configured=process.env.PUBLIC_APP_ORIGIN;
 if(production&&!configured) return false;
 if(!origin) return !production; // Browser same-origin mutations send Origin; local fixtures may not.
 let accepted:string;
 try {
  accepted=new URL(configured||request.url).origin;
  const supplied=new URL(origin).origin;
  if(production&&!accepted.startsWith('https://')) return false;
  return supplied===accepted;
 } catch {return false;}
}
