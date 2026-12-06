export function track(name:string, params:Record<string,string|number|boolean>={}) {
  if (typeof window === 'undefined') return;
  const gtag=(window as any).gtag;
  if (typeof gtag === 'function') gtag('event',name,params);
}
