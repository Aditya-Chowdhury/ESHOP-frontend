export const TOKEN_KEY = 'eshop.session';
export const DEMO_PAYMENTS = import.meta.env?.VITE_DEMO_PAYMENTS === 'true';
export class ApiError extends Error {constructor(message,status){super(message);this.name='ApiError';this.status=status;}}
export function query(params={}) {
  const q=new URLSearchParams(); Object.entries(params).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!==''&&v!==false)q.set(k,String(v));});
  return q.size ? `?${q}` : '';
}
export async function api(path,{method='GET',body,auth=true,signal}={}) {
  const headers={Accept:'application/json'};
  const token=auth ? sessionStorage.getItem(TOKEN_KEY) : null;
  if(token)headers.Authorization=`Bearer ${token}`;
  const multipart=body instanceof FormData;
  if(body!==undefined&&!multipart)headers['Content-Type']='application/json';
  let response;
  try {response=await fetch(`/api${path}`,{method,headers,signal,body:body===undefined?undefined:multipart?body:JSON.stringify(body)});}
  catch(e){if(e.name==='AbortError')throw e;throw new ApiError('Cannot reach the server. Make sure the ESHOP backend is running.',0);}
  const raw=await response.text();let data;
  try{data=raw?JSON.parse(raw):null;}catch{throw new ApiError('Unexpected server response. Check your backend and Vite proxy.',response.status);}
  if(!response.ok){
    // A wrong current password is not a reason to invalidate a valid login.
    if(response.status===401&&token&&(path!=='/auth/password'||data?.message!=='Incorrect current password'))window.dispatchEvent(new Event('eshop:expired'));
    throw new ApiError(data?.message||`Request failed (${response.status})`,response.status);
  }
  return data;
}
export const money = (value) => `৳${Number(value||0).toLocaleString('en-BD',{minimumFractionDigits:0,maximumFractionDigits:2})}`;
export const dateText = (value) => value ? new Date(value).toLocaleDateString('en-BD',{day:'numeric',month:'short',year:'numeric'}) : '—';
export const label = (value) => String(value||'not set').replaceAll('_',' ').replace(/^./,s=>s.toUpperCase());
export function imageUrl(value){
  if(typeof value!=='string'||!value)return null;
  if(/^\/uploads\/[a-zA-Z0-9._-]+$/.test(value))return value;
  try{const url=new URL(value);if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)return url.href;}catch{}
  return null;
}
export const paymentName = (v) => ({cod:'Cash on delivery',Bkash:'bKash (demo)',Nagad:'Nagad (demo)',Rocket:'Rocket (demo)'})[v] || label(v);
