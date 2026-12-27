const db = window.supabase.createClient(window.BINJO_SUPABASE_URL, window.BINJO_SUPABASE_KEY);
const $ = id => document.getElementById(id);
let editingId = null;
let currentImageUrl = "";
let currentPrintDesigns = [];
let currentColourVariants = [];
const say = (id,msg) => { $(id).textContent = msg || ""; };
function escapeHtml(value){return String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function resetForm(){editingId=null;currentImageUrl="";currentPrintDesigns=[];currentColourVariants=[];$("productForm").reset();$("existingPrintDesigns").innerHTML="";$("printDesignPreview").innerHTML="";$("colourVariantRows").innerHTML="";$("savedColourVariants").innerHTML="";$("pActive").checked=true;$("pStock").value="in_stock";$("formTitle").textContent="Add a product";$("saveProductBtn").textContent="Save product";$("cancelEditBtn").classList.add("hidden");}
async function optimiseImage(file){
 if(!file || !file.type.startsWith("image/")) throw new Error("Please choose an image file.");
 if(file.size>6*1024*1024) throw new Error("Please choose an image smaller than 6 MB.");
 try{
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  if(scale===1 && file.size<350*1024){bitmap.close();return file;}
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d",{alpha:true});
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",0.82));
  if(!blob) return file;
  return new File([blob],file.name.replace(/\\.[^.]+$/,"")+".webp",{type:"image/webp",lastModified:Date.now()});
 }catch(_){return file;}
}
async function uploadPhoto(file){
 if(!file) return currentImageUrl;
 const optimised=await optimiseImage(file);
 const safeName=optimised.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");
 const path=Date.now()+"-"+Math.random().toString(36).slice(2,8)+"-"+safeName;
 const {error}=await db.storage.from("binjo-products").upload(path,optimised,{upsert:false,contentType:optimised.type});
 if(error) throw error;
 const {data}=db.storage.from("binjo-products").getPublicUrl(path);
 return data.publicUrl;
}
async function mapWithLimit(items,limit,worker){
 const results=new Array(items.length);let next=0;
 const runners=Array.from({length:Math.min(limit,items.length)},async()=>{
  while(next<items.length){const index=next++;results[index]=await worker(items[index],index);}
 });
 await Promise.all(runners);return results;
}
function renderPrintDesigns(){
 const existing=$("existingPrintDesigns");
 existing.innerHTML=currentPrintDesigns.length?'<p class="muted">Saved print designs (kept when you update this product):</p>'+currentPrintDesigns.map((d,i)=>'<span class="print-design-thumb"><img src="'+escapeHtml(d.image_url)+'" alt="Design '+(i+1)+'"><small>Design '+(i+1)+'</small></span>').join(""):"";
 const files=Array.from($("pPrintDesigns").files||[]);
 $("printDesignPreview").innerHTML=files.map((file,i)=>'<span class="print-design-thumb"><img src="'+URL.createObjectURL(file)+'" alt="Design '+(currentPrintDesigns.length+i+1)+'"><small>Design '+(currentPrintDesigns.length+i+1)+'</small></span>').join("");
}
$("pPrintDesigns").addEventListener("change",renderPrintDesigns);

function addColourVariantRow(){
 const row=document.createElement("div");row.className="colour-upload-row";
 row.innerHTML='<div class="field"><label>Colour name</label><input class="colour-variant-name" maxlength="40" placeholder="e.g. Orange" required></div><div class="field"><label>Photo for this colour</label><input class="colour-variant-file" type="file" accept="image/*" required></div><button class="btn danger colour-row-remove" type="button">Remove</button>';
 $("colourVariantRows").appendChild(row);
 row.querySelector(".colour-row-remove").addEventListener("click",()=>row.remove());
}
function renderSavedColourVariants(){
 $("savedColourVariants").innerHTML=currentColourVariants.length?'<p class="muted">Saved colour photos (kept when you update this product):</p>'+currentColourVariants.map(v=>'<span class="print-design-thumb"><img src="'+escapeHtml(v.image_url)+'" alt="'+escapeHtml(v.name)+'"><small>'+escapeHtml(v.name)+'</small></span>').join(""):"";
}
window.addColourVariantRow = addColourVariantRow;
async function uploadColourVariants(){
 const rows=Array.from($("colourVariantRows").querySelectorAll(".colour-upload-row"));
 const entries=rows.map(row=>({name:row.querySelector(".colour-variant-name").value.trim(),file:row.querySelector(".colour-variant-file").files[0]}));
 if(entries.some(item=>!item.name||!item.file))throw new Error("For every new colour, enter its name and choose its matching photo.");
 return mapWithLimit(entries,3,async item=>({name:item.name,image_url:await uploadPhoto(item.file)}));
}
async function uploadPrintDesigns(files){
 const selected=Array.from(files||[]);
 return mapWithLimit(selected,3,async(file,index)=>({name:"Design "+(currentPrintDesigns.length+index+1),image_url:await uploadPhoto(file)}));
}
async function loadProducts(){
 const target=$("productList");target.textContent="Loading products…";
 const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});
 if(error){target.textContent=error.message;return;}
 if(!data.length){target.textContent="No products yet. Add your first product above.";return;}
 target.innerHTML=data.map(p=>'<div class="item">'+(p.image_url?'<img src="'+escapeHtml(p.image_url)+'" alt="">':'<div style="width:68px;height:68px;background:#eee"></div>')+'<div class="item-main"><strong>'+escapeHtml(p.name)+'</strong><small>'+escapeHtml(p.category)+' · '+(p.price!==null&&p.price!==""?'KSh '+escapeHtml(p.price):'Price on enquiry')+' · '+(p.is_active?'Visible':'Hidden')+' · '+(p.stock_status==='sold_out'?'Sold out':'In stock')+(Array.isArray(p.colour_variants)&&p.colour_variants.length?' · Colours: '+escapeHtml(p.colour_variants.map(v=>v.name).join(', ')):'')+'</small></div><div class="item-actions"><button class="btn alt" data-edit="'+p.id+'">Edit</button><button class="btn danger" data-delete="'+p.id+'">Delete</button></div></div>').join("");
}
async function loadEnquiries(){
 const target=$("enquiryList");target.textContent="Loading enquiries…";
 const {data,error}=await db.from("enquiries").select("*").order("created_at",{ascending:false}).limit(100);
 if(error){target.textContent=error.message;return;}
 if(!data.length){target.textContent="No customer enquiries yet.";return;}
 target.innerHTML=data.map(e=>'<div class="enquiry"><strong>'+escapeHtml(e.customer_name||"Customer")+'</strong> <span class="tag">'+escapeHtml(e.status||"new")+'</span><p>'+escapeHtml(e.customer_phone||"No phone")+(e.customer_email?" · "+escapeHtml(e.customer_email):"")+'</p><p>'+escapeHtml(e.message||"")+'</p><small>'+escapeHtml(new Date(e.created_at).toLocaleString())+'</small></div>').join("");
}
async function loadOrders(){
 const target=$("orderList");target.textContent="Loading orders…";
 const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(200);
 if(error){target.textContent=error.message+" — Run the BINJO orders SQL setup in Supabase first.";return;}
 if(!data.length){target.textContent="No website orders yet.";return;}
 const statuses=["new","confirmed","preparing","dispatched","completed","cancelled"];
 const statusLabels={new:"Received",confirmed:"Confirmed",preparing:"Preparing",dispatched:"Dispatched",completed:"Completed",cancelled:"Cancelled"};
 target.innerHTML=data.map(o=>{
  const items=Array.isArray(o.items)?o.items:[];
  const lines=items.map(item=>escapeHtml(item.name)+(item.colour?" — Colour: "+escapeHtml(item.colour):"")+(item.print_design?" — Print: "+escapeHtml(item.print_design):"")+" × "+Number(item.quantity||0)).join("<br>");
  return '<article class="enquiry order-card"><div class="section-head"><div><strong>'+escapeHtml(o.customer_name)+'</strong> <span class="tag">'+escapeHtml(o.tracking_code || o.id.slice(0,13).toUpperCase())+'</span></div><strong>'+escapeHtml(statusLabels[o.status]||o.status)+'</strong></div><p><b>Phone:</b> '+escapeHtml(o.customer_phone)+' · <b>Delivery:</b> '+escapeHtml(o.delivery_location)+'</p><p><b>Items:</b><br>'+lines+'</p>'+(o.notes?'<p><b>Notes:</b> '+escapeHtml(o.notes)+'</p>':'')+'<small>'+escapeHtml(new Date(o.created_at).toLocaleString())+'</small><div class="order-status-control"><label for="status-'+o.id+'">Update status</label><select id="status-'+o.id+'" data-order-status="'+o.id+'">'+statuses.map(s=>'<option value="'+s+'" '+(s===o.status?'selected':'')+'>'+(statusLabels[s]||s)+'</option>').join("")+'</select></div></article>';
 }).join("");
}
$("orderList").addEventListener("change",async e=>{
 const select=e.target.closest("[data-order-status]");if(!select)return;
 select.disabled=true;
 const {error}=await db.from("orders").update({status:select.value}).eq("id",select.dataset.orderStatus);
 select.disabled=false;
 if(error){say("orderStatusMessage","Could not update order: "+error.message);return;}
 say("orderStatusMessage","Order status updated.");await loadOrders();
});
async function enterDashboard(user){
 $("loginPanel").classList.add("hidden");$("dashboard").classList.remove("hidden");
 const role=user.app_metadata?.role;
 if(role!=="admin"){ $("dashboard").classList.add("hidden");$("loginPanel").classList.remove("hidden");say("loginStatus","This account is signed in but does not have the admin role. Sign out, then sign in again after the role has been assigned.");return;}
 await Promise.all([loadProducts(),loadEnquiries(),loadOrders()]);
}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();say("loginStatus","Signing in…");
 const {data,error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
 if(error){say("loginStatus",error.message);return;}
 await enterDashboard(data.user);
});
$("logoutBtn").addEventListener("click",async()=>{await db.auth.signOut();$("dashboard").classList.add("hidden");$("loginPanel").classList.remove("hidden");say("loginStatus","You have signed out.");});
$("productForm").addEventListener("submit",async e=>{
 e.preventDefault();$("saveProductBtn").disabled=true;say("productStatus","Saving product…");
 try{
  say("productStatus","Preparing and uploading photos…");
  const [imageUrl,newPrintDesigns,newColourVariants]=await Promise.all([
   uploadPhoto($("pImage").files[0]),
   uploadPrintDesigns($("pPrintDesigns").files),
   uploadColourVariants()
  ]);
  const payload={name:$("pName").value.trim(),category:$("pCategory").value,description:$("pDescription").value.trim(),price:$("pPrice").value===""?null:Number($("pPrice").value),image_url:imageUrl||null,is_active:$("pActive").checked,stock_status:$("pStock").value,available_colours:"",colour_variants:currentColourVariants.concat(newColourVariants),print_designs:currentPrintDesigns.concat(newPrintDesigns)};
  const result=editingId?await db.from("products").update(payload).eq("id",editingId):await db.from("products").insert(payload);
  if(result.error) throw result.error;
  say("productStatus",editingId?"Product updated successfully.":"Product added successfully.");resetForm();await loadProducts();
 }catch(err){say("productStatus",err.message||"Could not save product.");}
 finally{$("saveProductBtn").disabled=false;}
});
$("cancelEditBtn").addEventListener("click",resetForm);
$("productList").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
 if(edit){const {data,error}=await db.from("products").select("*").eq("id",edit.dataset.edit).single();if(error){say("productStatus",error.message);return;}editingId=data.id;currentImageUrl=data.image_url||"";$("pName").value=data.name;$("pCategory").value=data.category;$("pDescription").value=data.description||"";$("pPrice").value=data.price??"";$("pActive").checked=!!data.is_active;$("pStock").value=data.stock_status||"in_stock";currentColourVariants=Array.isArray(data.colour_variants)?data.colour_variants:[];renderSavedColourVariants();$("colourVariantRows").innerHTML="";currentPrintDesigns=Array.isArray(data.print_designs)?data.print_designs.map((d,i)=>({...d,name:"Design "+(i+1)})):[];$("pImage").value="";$("pPrintDesigns").value="";renderPrintDesigns();$("formTitle").textContent="Edit product";$("saveProductBtn").textContent="Update product";$("cancelEditBtn").classList.remove("hidden");window.scrollTo({top:0,behavior:"smooth"});}
 if(del&&confirm("Delete this product?")){const {error}=await db.from("products").delete().eq("id",del.dataset.delete);if(error)say("productStatus",error.message);else{say("productStatus","Product deleted.");await loadProducts();}}
});
$("refreshProducts").addEventListener("click",loadProducts);$("refreshEnquiries").addEventListener("click",loadEnquiries);$("refreshOrders").addEventListener("click",loadOrders);
(async()=>{const {data}=await db.auth.getSession();if(data.session)await enterDashboard(data.session.user);})();
