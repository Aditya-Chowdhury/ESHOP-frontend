import test from 'node:test';
import assert from 'node:assert/strict';
import {api,query,imageUrl,paymentName,money,TOKEN_KEY,ApiError} from '../src/lib/api.js';
let token='test-token';
globalThis.sessionStorage={getItem:k=>k===TOKEN_KEY?token:null};
globalThis.window=new EventTarget();
test('Query omits empty filters, preserves zero and encodes values',()=>{
 assert.equal(query({search:'phone & case',brand:'',inStock:false,minPrice:0,page:1}),'?search=phone+%26+case&minPrice=0&page=1');
 assert.equal(query({inStock:true}),'?inStock=true');
});
test('Safe uploaded and HTTP(S) image URLs only',()=>{
 assert.equal(imageUrl('/uploads/product.png'),'/uploads/product.png');
 assert.equal(imageUrl('https://example.com/image.jpg'),'https://example.com/image.jpg');
 for(const bad of ['javascript:alert(1)','//example.com/image','/uploads/../secret','https://user:pass@example.com/a.png','data:image/svg+xml,x','/api/auth/profile'])assert.equal(imageUrl(bad),null);
});
test('BDT currency and payment method labels',()=>{
 assert.equal(money('2500.50'),'৳2,500.5');assert.equal(paymentName('cod'),'Cash on delivery');assert.match(paymentName('Bkash'),/demo/);
});
test('Authenticated JSON calls use correct API prefix and token',async()=>{
 globalThis.fetch=async(url,options)=>{assert.equal(url,'/api/cart/add');assert.equal(options.method,'POST');assert.equal(options.headers.Authorization,'Bearer test-token');assert.equal(options.headers['Content-Type'],'application/json');assert.deepEqual(JSON.parse(options.body),{product_id:2,quantity:1});return new Response('{"message":"OK"}',{status:201});};
 assert.deepEqual(await api('/cart/add',{method:'POST',body:{product_id:2,quantity:1}}),{message:'OK'});
});
test('Public login does not send existing session token',async()=>{
 globalThis.fetch=async(url,o)=>{assert.equal(o.headers.Authorization,undefined);return new Response('{"token":"new-token"}');};
 await api('/auth/login',{method:'POST',auth:false,body:{email:'buyer@example.com',password:'sample password'}});
});
test('Multipart file uploads preserve browser boundary generation',async()=>{
 const body=new FormData();body.append('image',new Blob(['x'],{type:'image/png'}),'p.png');
 globalThis.fetch=async(url,o)=>{assert.equal(url,'/api/products/3/images');assert.equal(o.body,body);assert.equal(o.headers['Content-Type'],undefined);return new Response('{"imageId":1}',{status:201});};
 await api('/products/3/images',{method:'POST',body});
});
test('Authorization expiry emits an event; incorrect current password does not',async()=>{
 let events=0;const listener=()=>events++;window.addEventListener('eshop:expired',listener);
 globalThis.fetch=async()=>new Response('{"message":"Invalid or Expired Token"}',{status:401});
 await assert.rejects(api('/cart'),{status:401,message:'Invalid or Expired Token'});assert.equal(events,1);
 globalThis.fetch=async()=>new Response('{"message":"Incorrect current password"}',{status:401});
 await assert.rejects(api('/auth/password',{method:'PATCH',body:{}}),{status:401});assert.equal(events,1);window.removeEventListener('eshop:expired',listener);
});
test('HTTP errors preserve backend message and status',async()=>{
 globalThis.fetch=async()=>new Response('{"message":"Insufficient stock"}',{status:409});await assert.rejects(api('/orders',{method:'POST',body:{address_id:1}}),{status:409,message:'Insufficient stock'});
});
test('Unexpected HTML and network failure show readable errors',async()=>{
 globalThis.fetch=async()=>new Response('<html>Bad gateway</html>',{status:502});await assert.rejects(api('/products'),{status:502,message:'Unexpected server response. Check your backend and Vite proxy.'});
 globalThis.fetch=async()=>{throw new TypeError('Failed to fetch');};await assert.rejects(api('/products'),{status:0,message:'Cannot reach the server. Make sure the ESHOP backend is running.'});
});
