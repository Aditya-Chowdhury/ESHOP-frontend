import React,{useState,useEffect} from 'react';
import {Link,useParams,useNavigate} from 'react-router-dom';
import Icon from '../components/Icon';
import {Btn,ActionLink,Heading,Resource,Empty,Badge,Field,Modal,ProductImage,Pager,Rating,Loading} from '../components/UI';
import {useShop,useResource,useAction} from '../lib/state';
import {api,query,money,dateText,paymentName,label} from '../lib/api';
import {OrderProgress} from './Checkout';
const PAGE_SIZE=20;
function usePaged(path){const [page,setPage]=useState(1);const resource=useResource(path?`${path}${path.includes('?')?'&':'?'}page=${page}&limit=${PAGE_SIZE}`:null,[]);return {resource,page,setPage};}
function Paged({data,children}){const {resource,page,setPage}=data;return <><Resource resource={resource}>{rows=>children(rows)}</Resource>{!resource.error&&!resource.loading&&<Pager page={page} setPage={setPage} hasNext={resource.data.length===PAGE_SIZE}/>}</>}
function Table({columns,rows,keyOf=r=>r.id,empty='No records found'}){return rows?.length?<div className="table-scroll"><table className="data-table"><thead><tr>{columns.map(c=><th key={c[0]}>{c[0]}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={keyOf(r)??i}>{columns.map(c=><td key={c[0]}>{typeof c[1]==='function'?c[1](r):r[c[1]]??'—'}</td>)}</tr>)}</tbody></table></div>:<Empty title={empty} description="Records will appear here as your marketplace grows."/>}
function StatCards({stats,metrics}){return <div className="stats-grid">{metrics.map(([k,title,icon,type,caption],i)=><article className="stat-card panel" key={k}><span className={`stat-icon tone-${i%6}`}><Icon name={icon} size={24}/></span><span>{title}</span><strong>{type==='money'?money(stats[k]):Number(stats[k]||0).toLocaleString('en-BD')}</strong><small>{caption}</small></article>)}</div>}
export function SellerHome(){const stats=useResource('/seller/stats'),orders=useResource('/seller/orders?limit=5',[]),{user}=useShop();return <><Heading eyebrow="SELLER CENTER" title={`Welcome, ${user.fullName?.split(' ')[0]||'Seller'}`} subtitle="Manage your catalog and monitor your business."><ActionLink to="/seller/products/new" icon="plus">New product</ActionLink></Heading><div className="workspace-banner"><div><span className="eyebrow">YOUR BUSINESS AT A GLANCE</span><h2>Make your next great sale.</h2><p>Keep listings up to date, add beautiful images, and stay on top of stock.</p><ActionLink to="/seller/products" variant="light" icon="box">Manage products</ActionLink></div><Icon name="store" size={110}/></div><Resource resource={stats}>{data=><StatCards stats={data} metrics={[["totalProducts","Active catalog","box",null,"Excludes inactive products"],["totalOrders","Orders with your products","cart",null,"All matching orders"],["totalRevenue","Delivered COD sales","wallet","money","Gross item value, not profit"],["simulatedRevenue","Delivered demo sales","chart","money","Simulation only"]]}/>}</Resource><section className="panel"><div className="section-heading"><h2>Recent order items</h2><Link to="/seller/orders" className="more-link">All orders <Icon name="arrow"/></Link></div><Resource resource={orders}>{rows=><Table rows={rows} keyOf={r=>r.order_item_id} columns={sellerOrderColumns}/>}</Resource></section></>}
const sellerOrderColumns=[['Order',r=>`#${r.order_id}`],['Product','name'],['Qty','quantity'],['Subtotal',r=>money(r.subtotal)],['Status',r=><Badge value={r.status}/>],['Payment',r=><Badge value={r.payment_status||'not set'}/>],['Date',r=>dateText(r.created_at)]];
export function SellerOrders(){const data=usePaged('/seller/orders');return <><Heading eyebrow="SELLER CENTER" title="Orders" subtitle="Only your own order items are visible. The admin handles order fulfillment."/><section className="panel"><Paged data={data}>{rows=><Table rows={rows} keyOf={r=>r.order_item_id} columns={sellerOrderColumns}/>}</Paged></section></>}
function moderationLocked(product) {
    return ['blocked', 'requested'].includes(product.moderation_status);
}

function ModerationBadge({product}) {
    const badges = {blocked: 'admin_disabled', requested: 'activation_requested'};
    return <Badge value={badges[product.moderation_status] ?? product.status}/>;
}

export function SellerProducts() {
    const data = usePaged('/seller/products');
    const {notify} = useShop();
    const {run, busy} = useAction();

    function action(path, method, body) {
        run(async () => {
            const result = await api(path, {method, body});
            notify(result.message);
            data.resource.reload();
        });
    }

    function visibilityAction(product) {
        const path = `/products/${product.id}`;
        if (product.moderation_status === 'requested') {
            return <span className="muted small">Awaiting admin approval</span>;
        }
        if (product.moderation_status === 'blocked') {
            return <Btn variant="outline" className="small-btn" disabled={busy}
                onClick={() => action(`${path}/request-activation`, 'POST')}>Request activation</Btn>;
        }
        if (product.status === 'inactive') {
            return <Btn variant="outline" className="small-btn" disabled={busy}
                onClick={() => action(path, 'PATCH', {status: 'active'})}>Activate</Btn>;
        }
        return <Btn variant="danger-ghost" className="small-btn" disabled={busy} onClick={() => {
            if (confirm(`Disable ${product.name}? Previous order history will be preserved.`)) action(path, 'DELETE');
        }}>Disable</Btn>;
    }

    return <>
        <Heading eyebrow="SELLER CENTER" title="My products" subtitle="Manage listings, stock, prices and product images.">
            <ActionLink to="/seller/products/new" icon="plus">Add product</ActionLink>
        </Heading>
        <div className="panel">
            <Paged data={data}>{rows => <Table rows={rows} columns={[
                ['Product', product => <div className="table-product">
                    <ProductImage className="mini-image" src={product.image_url} alt={product.name}/>
                    <span><strong>{product.name}</strong><small>#{product.id} · {product.category}</small></span>
                </div>],
                ['Price', product => money(product.price)],
                ['Stock', 'stock'],
                ['Status', product => <ModerationBadge product={product}/>],
                ['Actions', product => <div className="inline-actions">
                    <ActionLink variant="outline" icon="edit" to={`/seller/products/${product.id}/edit`} className="small-btn">Edit</ActionLink>
                    <ActionLink variant="outline" icon="camera" to={`/seller/products/${product.id}/images`} className="small-btn">Images</ActionLink>
                    {visibilityAction(product)}
                </div>]
            ]}/>}</Paged>
        </div>
    </>;
}
// The public detail endpoint cannot read inactive products. Read the seller's own paginated catalog instead.
function useOwnedProduct(id){const [result,setResult]=useState({loading:Boolean(id),error:null,data:null});useEffect(()=>{if(!id){setResult({loading:false,error:null,data:null});return;}let active=true;const controller=new AbortController();setResult({loading:true,error:null,data:null});(async()=>{for(let page=1;page<=100000;page++){const rows=await api(`/seller/products?page=${page}&limit=100`,{signal:controller.signal});if(!active)return;const product=rows.find(r=>String(r.id)===String(id));if(product){setResult({loading:false,error:null,data:product});return;}if(rows.length<100){setResult({loading:false,error:new Error('Product not found in your catalog.'),data:null});return;}}throw new Error('Catalog search limit reached.');})().catch(error=>{if(active)setResult({loading:false,error,data:null});});return()=>{active=false;controller.abort();};},[id]);return result;}
export function SellerProductForm(){const {id}=useParams(),product=useOwnedProduct(id),cats=useResource('/categories',[]),{notify}=useShop(),{busy,run}=useAction(),nav=useNavigate();return <><Heading eyebrow="PRODUCT MANAGEMENT" title={id?'Edit product':'Create a new product'} subtitle="Provide the listing details, then upload product images."><ActionLink to="/seller/products" variant="outline" icon="left">Back to products</ActionLink></Heading><Resource resource={product}>{p=><Resource resource={cats}>{categories=><ProductForm key={id||'new'} initial={p||{}} categories={categories} busy={busy} editing={Boolean(id)} onSave={body=>run(async()=>{const d=await api(id?`/products/${id}`:'/products',{method:id?'PATCH':'POST',body});notify(d.message);nav(id?'/seller/products':`/seller/products/${d.productId}/images`);})}/>}</Resource>}</Resource></>}
function ProductForm({initial, categories, busy, editing, onSave}) {
    const [values, setValues] = useState({
        name: initial.name || '',
        description: initial.description || '',
        brand: initial.brand || '',
        price: initial.price ?? '',
        stock: initial.stock ?? 0,
        category_id: initial.category_id ?? '',
        status: initial.status === 'inactive' ? 'inactive' : 'active'
    });
    const locked = editing && moderationLocked(initial);
    const canEditVisibility = editing && !locked;
    const change = (key, value) => setValues(previous => ({...previous, [key]: value}));

    function submit(event) {
        event.preventDefault();
        const {status, ...body} = values;
        onSave({
            ...body,
            category_id: Number(values.category_id),
            stock: Number(values.stock),
            ...(canEditVisibility ? {status} : {})
        });
    }

    return <form className="editor-layout" onSubmit={submit}>
        <section className="panel form-stack">
            <div><h2>Product information</h2><p className="muted">Clear titles and detailed descriptions help shoppers discover your products.</p></div>
            <Field label="Product name">
                <input required maxLength={255} placeholder="e.g. Wireless headphones" value={values.name} onChange={e => change('name', e.target.value)}/>
            </Field>
            <div className="form-grid">
                <Field label="Category">
                    <select required value={values.category_id} onChange={e => change('category_id', e.target.value)}>
                        <option value="">Select a category</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.parent_id ? '↳ ' : ''}{c.name}</option>)}
                    </select>
                </Field>
                <Field label="Brand (optional)">
                    <input maxLength={100} value={values.brand} onChange={e => change('brand', e.target.value)} placeholder="Brand"/>
                </Field>
            </div>
            <Field label="Description">
                <textarea rows={9} maxLength={15000} value={values.description} onChange={e => change('description', e.target.value)} placeholder="Describe features, specifications, size, materials…"/>
            </Field>
        </section>
        <aside className="panel form-stack">
            <h2>Pricing &amp; inventory</h2>
            <Field label="Price (BDT ৳)">
                <input type="number" min="0" max="99999999.99" step="0.01" required value={values.price} onChange={e => change('price', e.target.value)}/>
            </Field>
            <Field label="Stock quantity">
                <input type="number" min="0" max="2147483647" step="1" required value={values.stock} onChange={e => change('stock', e.target.value)}/>
            </Field>
            {locked && <div className="notice warning">
                <strong>{initial.moderation_status === 'requested' ? 'Awaiting admin approval' : 'Disabled by admin'}</strong>
                <p>You can edit the listing details while it stays hidden. An admin can restore visibility.</p>
            </div>}
            {canEditVisibility && <Field label="Visibility">
                <select value={values.status} onChange={e => change('status', e.target.value)}>
                    <option value="active">Visible (stock determines availability)</option>
                    <option value="inactive">Inactive / hidden</option>
                </select>
            </Field>}
            {!locked && <p className="notice">A product with zero stock is shown as out of stock. Disabled products are hidden from the storefront.</p>}
            <Btn className="full" disabled={busy || !categories.length} type="submit">
                {busy ? 'Saving…' : editing ? 'Save changes' : 'Create & add images'} <Icon name="arrow"/>
            </Btn>
            {!categories.length && <p className="form-error">An administrator must add a category first.</p>}
        </aside>
    </form>;
}
export function SellerImages(){const {id}=useParams(),owned=useOwnedProduct(id),{notify}=useShop(),{run,busy}=useAction();const available=owned.data&&owned.data.status!=='inactive';const images=useResource(available?`/products/${id}/images`:null,[]);const [url,setUrl]=useState(''),[file,setFile]=useState(null),[fileKey,setFileKey]=useState(0);return <><Heading eyebrow="PRODUCT MANAGEMENT" title="Product images" subtitle="Upload JPG, PNG or WebP (up to 5 MB) or add a remote image URL."><ActionLink to="/seller/products" variant="outline" icon="left">Back to products</ActionLink></Heading><Resource resource={owned}>{p=><><div className="panel"><h2>{p.name}</h2>{!available?<div className="notice warning">{moderationLocked(p) ? 'An admin must restore this product before you can manage its images.' : 'This product is inactive. Reactivate it in your catalog to view and manage all images.'}</div>:<><Resource resource={images}>{rows=>rows.length?<div className="image-manager-grid">{rows.map((im,i)=><div className="managed-image" key={im.id}><ProductImage src={im.image_url} alt={`${p.name} image ${i+1}`}/><div><span>{i===0?'Cover image':`Image ${i+1}`}</span><button className="icon-btn danger-text" aria-label="Delete image" disabled={busy} onClick={()=>{if(confirm('Remove this image?'))run(async()=>{const r=await api(`/products/${id}/images/${im.id}`,{method:'DELETE'});notify(r.message);images.reload();});}}><Icon name="trash"/></button></div></div>)}</div>:<Empty icon="camera" title="No images uploaded" description="Add at least one image to improve your product listing."/>}</Resource><div className="upload-grid"><form className="upload-box" onSubmit={e=>{e.preventDefault();if(!file)return;if(file.size>5*1024*1024){notify('Image exceeds 5 MB','error');return;}run(async()=>{const data=new FormData();data.append('image',file);const r=await api(`/products/${id}/images`,{method:'POST',body:data});notify(r.message);setFile(null);setFileKey(n=>n+1);images.reload();});}}><Icon name="camera" size={30}/><h3>Upload a photo</h3><input key={fileKey} required type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files[0]||null)}/><Btn type="submit" disabled={!file||busy}>Upload image</Btn></form><form className="upload-box" onSubmit={e=>{e.preventDefault();run(async()=>{const r=await api(`/products/${id}/images`,{method:'POST',body:{image_url:url}});notify(r.message);setUrl('');images.reload();});}}><Icon name="image" size={30}/><h3>Add from URL</h3><Field label="Image URL"><input type="url" required maxLength={255} value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://example.com/image.jpg"/></Field><Btn type="submit" disabled={busy}>Add image</Btn></form></div></>}</div></>}</Resource></>}
export function AdminHome(){const stats=useResource('/admin/stats'),recent=useResource('/admin/orders?limit=5',[]);return <><Heading eyebrow="ADMIN CONSOLE" title="Marketplace overview" subtitle="Monitor the platform, manage users and keep orders moving."/><div className="workspace-banner admin-banner"><div><span className="eyebrow">MARKETPLACE CONTROL CENTER</span><h2>Everything in your hands.</h2><p>Approve sellers, curate categories, and oversee order fulfillment.</p><ActionLink to="/admin/users" variant="light" icon="user">Manage users</ActionLink></div><Icon name="shield" size={110}/></div><Resource resource={stats}>{data=><StatCards stats={data} metrics={[["totalUsers","Registered users","user",null,"All accounts"],["totalSellers","Approved sellers","store",null,"Seller accounts"],["totalProducts","Visible products","box",null,"Active and out-of-stock"],["totalOrders","Total orders","cart",null,"All order states"],["deliveredCODSales","Delivered COD sales","wallet","money","Gross sales, not profit"],["simulatedPaidAmount","Demo payments","chart","money","No real money"]]}/>}</Resource><div className="panel"><div className="section-heading"><h2>Latest orders</h2><Link to="/admin/orders" className="more-link">Manage orders <Icon name="arrow"/></Link></div><Resource resource={recent}>{rows=><Table rows={rows} columns={adminOrderColumns}/>}</Resource></div></>}
export function AdminUsers(){const data=usePaged('/admin/users'),{notify}=useShop(),{run,busy}=useAction();return <><Heading eyebrow="ADMIN CONSOLE" title="Users & sellers" subtitle="Approve sellers or revoke seller access. Revoking access also hides their products."/><section className="panel"><Paged data={data}>{rows=><Table rows={rows} columns={[
 ['User',r=><div className="table-user"><span className="avatar">{r.fullName?.[0]||'U'}</span><span><strong>{r.fullName}</strong><small>#{r.id} · {r.email}</small></span></div>],['Phone','phone'],['Role',r=><Badge value={r.role}/>],['Joined',r=>dateText(r.created_at)],['Access',r=>r.role==='admin'?<span className="muted">Protected</span>:<Btn variant="outline" className="small-btn" disabled={busy} onClick={()=>{const role=r.role==='seller'?'customer':'seller';if(confirm(`${role==='seller'?'Approve as seller':'Revoke seller access for'} ${r.fullName}?`))run(async()=>{const d=await api(`/admin/users/${r.id}/role`,{method:'PATCH',body:{role}});notify(d.message);data.resource.reload();});}}>{r.role==='seller'?'Revoke seller':'Approve seller'}</Btn>]]}/>}</Paged></section></>}
export function AdminCategories(){const resource=useResource('/categories',[]),{notify}=useShop(),{run,busy}=useAction();const [edit,setEdit]=useState(null);return <><Heading eyebrow="ADMIN CONSOLE" title="Categories" subtitle="Organize products using categories and subcategories."><Btn icon="plus" onClick={()=>setEdit({name:'',parent_id:''})}>New category</Btn></Heading><section className="panel"><Resource resource={resource}>{rows=><Table rows={rows} columns={[
 ['ID','id'],['Category',r=><div className="table-product"><span className="stat-icon tone-0"><Icon name="grid"/></span><strong>{r.name}</strong></div>],['Parent',r=>rows.find(c=>c.id===r.parent_id)?.name||'Main category'],['Actions',r=><div className="inline-actions"><Btn variant="outline" className="small-btn" icon="edit" onClick={()=>setEdit({...r,parent_id:r.parent_id??''})}>Edit</Btn><Btn variant="danger-ghost" className="small-btn" disabled={busy} onClick={()=>{if(confirm(`Delete category ${r.name}?`))run(async()=>{const d=await api(`/categories/${r.id}`,{method:'DELETE'});notify(d.message);resource.reload();});}}>Delete</Btn></div>]]}/>}</Resource></section>{edit&&<Modal title={edit.id?'Edit category':'New category'} onClose={()=>setEdit(null)}><form className="form-stack" onSubmit={e=>{e.preventDefault();run(async()=>{const d=await api(edit.id?`/categories/${edit.id}`:'/categories',{method:edit.id?'PATCH':'POST',body:{name:edit.name,parent_id:edit.parent_id===''?null:Number(edit.parent_id)}});notify(d.message);resource.reload();setEdit(null);});}}><Field label="Category name"><input required maxLength={100} value={edit.name} onChange={e=>setEdit({...edit,name:e.target.value})}/></Field><Field label="Parent category (optional)"><select value={edit.parent_id} onChange={e=>setEdit({...edit,parent_id:e.target.value})}><option value="">Main category</option>{resource.data?.filter(c=>c.id!==edit.id).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Btn type="submit" disabled={busy}>Save category</Btn></form></Modal>}</>}
export function AdminProducts() {
    const data = usePaged('/admin/products');
    const {notify} = useShop();
    const {run, busy} = useAction();

    function action(path, method, prompt, body) {
        if (!confirm(prompt)) return;
        run(async () => {
            const result = await api(path, {method, body});
            notify(result.message);
            data.resource.reload();
        });
    }

    function moderationActions(product) {
        const path = `/admin/products/${product.id}`;
        const visible = product.status !== 'inactive';
        const requested = product.moderation_status === 'requested';

        if (moderationLocked(product)) {
            const prompt = requested ? `Approve activation for ${product.name}?` : `Restore ${product.name}?`;
            return <>
                <Btn variant="outline" className="small-btn" disabled={busy}
                    onClick={() => action(`${path}/activation`, 'PATCH', prompt, {decision: 'approve'})}>
                    {requested ? 'Approve activation' : 'Restore product'}
                </Btn>
                {requested && <Btn variant="danger-ghost" className="small-btn" disabled={busy}
                    onClick={() => action(`${path}/activation`, 'PATCH', `Reject activation for ${product.name}?`, {decision: 'reject'})}>
                    Reject
                </Btn>}
            </>;
        }

        return <>
            {visible && <ActionLink variant="outline" className="small-btn" to={`/products/${product.id}`}>View</ActionLink>}
            <Btn variant="danger-ghost" className="small-btn" disabled={busy}
                onClick={() => action(path, 'DELETE', `Disable ${product.name}?`)}>Disable by admin</Btn>
            {visible && <ActionLink variant="outline" className="small-btn" to={`/admin/reviews/${product.id}`}>Reviews</ActionLink>}
        </>;
    }

    return <>
        <Heading eyebrow="ADMIN CONSOLE" title="Product moderation" subtitle="Manage listings and review seller activation requests."/>
        <section className="panel">
            <Paged data={data}>{rows => <Table rows={rows} columns={[
                ['Product', product => <span><strong>{product.name}</strong><small>#{product.id} · {product.category}</small></span>],
                ['Seller', 'seller'],
                ['Price', product => money(product.price)],
                ['Stock', 'stock'],
                ['Status', product => <ModerationBadge product={product}/>],
                ['Actions', product => <div className="inline-actions">{moderationActions(product)}</div>]
            ]}/>}</Paged>
        </section>
    </>;
}
const adminOrderColumns=[['Order',r=><Link className="table-link" to={`/admin/orders/${r.id}`}>#{r.id}</Link>],['Customer','customer'],['Amount',r=>money(r.total_amount)],['Order status',r=><Badge value={r.status}/>],['Payment',r=><div className="cell-stack"><span>{r.payment_method?paymentName(r.payment_method):'Not selected'}</span>{r.payment_status&&<Badge value={r.payment_status}/>}</div>],['Date',r=>dateText(r.created_at)],['Details',r=><ActionLink variant="outline" className="small-btn" to={`/admin/orders/${r.id}`}>Open</ActionLink>]];
export function AdminOrders(){const data=usePaged('/admin/orders');return <><Heading eyebrow="ADMIN CONSOLE" title="Manage orders" subtitle="Review all customer orders and update fulfillment status."/><section className="panel"><Paged data={data}>{rows=><Table rows={rows} columns={adminOrderColumns}/>}</Paged></section></>}
export function AdminOrderDetail(){const {id}=useParams(),resource=useResource(`/admin/orders/${id}`),{notify}=useShop(),{run,busy}=useAction(),[cash,setCash]=useState(false);useEffect(()=>setCash(false),[id,resource.data?.order?.status]);return <><Heading eyebrow="ORDER MANAGEMENT" title={`Order #${id}`} subtitle="Inspect order details and move the order to the next valid stage."><ActionLink to="/admin/orders" variant="outline" icon="left">All orders</ActionLink></Heading><Resource resource={resource}>{({order,items,payment})=>{const next={pending:'confirmed',confirmed:'shipped',shipped:'delivered'}[order.status];const validPay=payment&&(payment.status==='paid'||(payment.method==='cod'&&payment.status==='pending'));const collect=next==='delivered'&&payment?.method==='cod'&&payment?.status==='pending';function change(status){run(async()=>{const r=await api(`/admin/orders/${id}/status`,{method:'PATCH',body:{status,...(status==='delivered'&&collect?{cashReceived:cash}:{})}});notify(r.message);resource.reload();});}return <><div className="panel"><div className="section-heading"><h2>Order progress</h2><Badge value={order.status}/></div><OrderProgress status={order.status}/></div><div className="editor-layout section-small"><div className="stack"><section className="panel"><h2>Ordered products</h2><Table rows={items} columns={[["Product","name"],["Seller ID","seller_id"],["Quantity","quantity"],["Unit price",r=>money(r.unit_price)],["Subtotal",r=>money(Number(r.unit_price)*r.quantity)]]}/></section><section className="panel"><h2>Delivery information</h2><dl className="info-grid"><div><dt>Customer</dt><dd>{order.customer}</dd></div><div><dt>Phone</dt><dd>{order.phone}</dd></div><div><dt>Address</dt><dd>{order.area}, {order.district}, {order.division}</dd></div><div><dt>Postal code</dt><dd>{order.postal_code||'—'}</dd></div></dl></section></div><aside className="panel form-stack"><h2>Payment & fulfillment</h2><div className="summary-row"><span>Total</span><strong>{money(order.total_amount)}</strong></div>{payment?<><div className="summary-row"><span>Method</span><strong>{paymentName(payment.method)}</strong></div><div className="summary-row"><span>Payment status</span><Badge value={payment.status}/></div><div className="transaction"><small>Reference</small><code>{payment.transaction_id}</code></div></>:<div className="notice warning">Customer has not selected a payment method.</div>}{next&&<>{collect&&<label className="check-field notice"><input type="checkbox" checked={cash} onChange={e=>setCash(e.target.checked)}/> I confirm the cash was collected from the customer.</label>}<Btn disabled={busy||!validPay||(collect&&!cash)} onClick={()=>{if(confirm(`Mark this order as ${next}?`))change(next);}}>Mark {label(next)} <Icon name="check"/></Btn></>}{['pending','confirmed'].includes(order.status)&&payment?.status!=='paid'&&<Btn variant="danger-ghost" disabled={busy} onClick={()=>{if(confirm('Cancel this unpaid order and restore its stock?'))change('cancelled');}}>Cancel order</Btn>}</aside></div></>}}</Resource></>}
export function AdminPayments(){const data=usePaged('/admin/payments');return <><Heading eyebrow="ADMIN CONSOLE" title="Payments" subtitle="Review recorded payments, COD collection status and simulated transactions."/><section className="panel"><Paged data={data}>{rows=><Table rows={rows} columns={[["Payment",r=>`#${r.id}`],["Order",r=><Link className="table-link" to={`/admin/orders/${r.order_id}`}>#{r.order_id}</Link>],["Amount",r=>money(r.amount)],["Method",r=>paymentName(r.method)],["Payment status",r=><Badge value={r.status}/>],["Order status",r=><Badge value={r.order_status}/>],["Reference",r=><code className="ref-code">{r.transaction_id||'—'}</code>]]}/>}</Paged></section><div className="notice warning">Online mobile payment entries are simulations in this MVP; they do not represent actual funds received.</div></>}
export function AdminReviews(){const {id}=useParams(),nav=useNavigate(),products=usePaged('/admin/products'),{notify}=useShop(),{run,busy}=useAction(),[input,setInput]=useState(id||'');useEffect(()=>setInput(id||''),[id]);const reviews=usePaged(id?`/reviews/product/${id}`:null);useEffect(()=>reviews.setPage(1),[id]);return <><Heading eyebrow="ADMIN CONSOLE" title="Review moderation" subtitle="Select a visible product to review and remove inappropriate reviews."/><div className="panel"><form className="inline-form" onSubmit={e=>{e.preventDefault();if(/^\d+$/.test(input))nav(`/admin/reviews/${input}`);}}><Field label="Product ID"><input type="number" min="1" step="1" required value={input} onChange={e=>setInput(e.target.value)} placeholder="Enter product ID"/></Field><Btn type="submit" icon="search">View reviews</Btn></form>{id?<Paged data={reviews}>{rows=><Table rows={rows} columns={[["Customer","fullName"],["Rating",r=><Rating value={r.rating}/>],["Comment","comment"],["Date",r=>dateText(r.created_at)],["Action",r=><Btn variant="danger-ghost" className="small-btn" disabled={busy} onClick={()=>{if(confirm('Remove this review?'))run(async()=>{const d=await api(`/admin/reviews/${r.id}`,{method:'DELETE'});notify(d.message);reviews.resource.reload();});}}>Remove</Btn>]]}/>}</Paged>:<Paged data={products}>{rows=><Table rows={rows.filter(r=>r.status!=='inactive')} columns={[["ID","id"],["Product","name"],["Action",r=><ActionLink to={`/admin/reviews/${r.id}`} variant="outline" className="small-btn">View reviews</ActionLink>]]}/>}</Paged>}</div><p className="muted small">The backend only exposes reviews for visible products; there is no separate admin-wide review listing API.</p></>}
