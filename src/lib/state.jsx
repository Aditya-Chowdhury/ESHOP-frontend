import React,{createContext,useContext,useState,useEffect,useCallback,useRef} from 'react';
import {api,TOKEN_KEY} from './api';
const Context=createContext(null);
export function ShopProvider({children}) {
 const [user,setUser]=useState(null),[ready,setReady]=useState(false),[cart,setCart]=useState({items:[],totalAmount:0}),[wishlist,setWishlist]=useState([]),[toasts,setToasts]=useState([]);
 const seq=useRef(0),session=useRef(0),timers=useRef(new Map());
 const notify=useCallback((message,type='success')=>{const id=++seq.current;setToasts(t=>[...t.slice(-3),{id,message,type}]);const timer=setTimeout(()=>{setToasts(t=>t.filter(x=>x.id!==id));timers.current.delete(id);},5000);timers.current.set(id,timer);},[]);
 const dismiss=useCallback(id=>{clearTimeout(timers.current.get(id));timers.current.delete(id);setToasts(t=>t.filter(x=>x.id!==id));},[]);
 const logout=useCallback(()=>{session.current++;sessionStorage.removeItem(TOKEN_KEY);setUser(null);setCart({items:[],totalAmount:0});setWishlist([]);setReady(true);},[]);
 const refreshCart=useCallback(async()=>{if(!sessionStorage.getItem(TOKEN_KEY))return;const current=session.current;const data=await api('/cart');if(current===session.current)setCart(data);return data;},[]);
 const refreshWishlist=useCallback(async()=>{if(!sessionStorage.getItem(TOKEN_KEY))return;const current=session.current;const data=await api('/wishlist');if(current===session.current)setWishlist(data);return data;},[]);
 const refreshProfile=useCallback(async()=>{if(!sessionStorage.getItem(TOKEN_KEY))return;const current=session.current;const data=await api('/auth/profile');if(current===session.current)setUser(data.user);return data.user;},[]);
 useEffect(()=>{const expire=()=>{logout();notify('Your session has expired. Please sign in again.','error');};window.addEventListener('eshop:expired',expire);let active=true; if(sessionStorage.getItem(TOKEN_KEY))refreshProfile().catch(e=>{if(e.status!==401)notify(e.message,'error');}).finally(()=>{if(active)setReady(true);});else setReady(true);return()=>{active=false;window.removeEventListener('eshop:expired',expire);};},[logout,notify,refreshProfile]);
 useEffect(()=>{if(user?.id){refreshCart().catch(()=>{});refreshWishlist().catch(()=>{});}},[user?.id,refreshCart,refreshWishlist]);
 const login=async values=>{const data=await api('/auth/login',{method:'POST',body:values,auth:false});session.current++;sessionStorage.setItem(TOKEN_KEY,data.token);setUser(data.user);setReady(true);refreshProfile().catch(()=>{});return data.user;};
 const addCart=async(product_id,quantity=1)=>{const result=await api('/cart/add',{method:'POST',body:{product_id,quantity}});await refreshCart().catch(()=>{});notify(result.message);return result;};
 const toggleWishlist=async(id)=>{const exists=wishlist.some(x=>x.product_id===id);const result=await api(exists?`/wishlist/${id}`:'/wishlist',{method:exists?'DELETE':'POST',body:exists?undefined:{product_id:id}});await refreshWishlist().catch(()=>{});notify(result.message);};
 return <Context.Provider value={{user,ready,login,logout,refreshProfile,cart,wishlist,refreshCart,refreshWishlist,addCart,toggleWishlist,notify,toasts,dismiss}}>{children}</Context.Provider>;
}
export const useShop=()=>useContext(Context);
export function useResource(path,initial=null) {
 const [state,setState]=useState({data:initial,loading:Boolean(path),error:null}),[version,setVersion]=useState(0);
 useEffect(()=>{if(!path){setState({data:initial,loading:false,error:null});return;}const c=new AbortController();setState({data:initial,loading:true,error:null});api(path,{signal:c.signal}).then(data=>{if(!c.signal.aborted)setState({data,loading:false,error:null});}).catch(error=>{if(!c.signal.aborted)setState({data:initial,loading:false,error});});return()=>c.abort();},[path,version]);
 return {...state,reload:()=>setVersion(x=>x+1)};
}
export function useAction(){const [busy,setBusy]=useState(false);const lock=useRef(false);const {notify}=useShop();const run=async fn=>{if(lock.current)return;lock.current=true;setBusy(true);try{return await fn();}catch(e){notify(e.message,'error');}finally{lock.current=false;setBusy(false);}};return {busy,run};}
