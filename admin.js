const db = window.supabase.createClient(window.BINJO_SUPABASE_URL, window.BINJO_SUPABASE_KEY);
const $ = id => document.getElementById(id);
let editingId = null;
let currentImageUrl = "";
const say = (id,msg) => { $(id).textContent = msg || ""; };
function escapeHtml(value){return String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function resetForm(){editingId=null;currentImageUrl="";$("productForm").reset();$("pActive").checked=true;$("formTitle").textContent="Add a product";$("saveProductBtn").textContent="Save product";$("cancelEditBtn").classList.add("hidden");}
async function uploadPhoto(file){
 if(!file) return currentImageUrl;
 if(!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
 if(file.size>6*1024*1024) throw new Error("Please choose an image smaller than 6 MB.");
 const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");
 const path=Date.now()+"-"+safeName;
 const {error}=await db.storage.from("binjo-products").upload(path,file,{upsert:false,contentType:file.type});
 if(error) throw error;
 const {data}=db.storage.from("binjo-products").getPublicUrl(path);
 return data.publicUrl;
}
async function loadProducts(){
 const target=$("productList");target.textContent="Loading products…";
 const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});
 if(error){target.textContent=error.message;return;}
 if(!data.length){target.textContent="No products yet. Add your first product above.";return;}
 target.innerHTML=data.map(p=>'<div class="item">'+(p.image_url?'<img src="'+escapeHtml(p.image_url)+'" alt="">':'<div style="width:68px;height:68px;background:#eee"></div>')+'<div class="item-main"><strong>'+escapeHtml(p.name)+'</strong><small>'+escapeHtml(p.category)+' · '+(p.price!==null&&p.price!==""?'KSh '+escapeHtml(p.price):'Price on enquiry')+' · '+(p.is_active?'Visible':'Hidden')+'</small></div><div class="item-actions"><button class="btn alt" data-edit="'+p.id+'">Edit</button><button class="btn danger" data-delete="'+p.id+'">Delete</button></div></div>').join("");
}
async function loadEnquiries(){
 const target=$("enquiryList");target.textContent="Loading enquiries…";
 const {data,error}=await db.from("enquiries").select("*").order("created_at",{ascending:false}).limit(100);
 if(error){target.textContent=error.message;return;}
 if(!data.length){target.textContent="No customer enquiries yet.";return;}
 target.innerHTML=data.map(e=>'<div class="enquiry"><strong>'+escapeHtml(e.customer_name||"Customer")+'</strong> <span class="tag">'+escapeHtml(e.status||"new")+'</span><p>'+escapeHtml(e.customer_phone||"No phone")+(e.customer_email?" · "+escapeHtml(e.customer_email):"")+'</p><p>'+escapeHtml(e.message||"")+'</p><small>'+escapeHtml(new Date(e.created_at).toLocaleString())+'</small></div>').join("");
}
async function enterDashboard(user){
 $("loginPanel").classList.add("hidden");$("dashboard").classList.remove("hidden");
 const role=user.app_metadata?.role;
 if(role!=="admin"){ $("dashboard").classList.add("hidden");$("loginPanel").classList.remove("hidden");say("loginStatus","This account is signed in but does not have the admin role. Sign out, then sign in again after the role has been assigned.");return;}
 await Promise.all([loadProducts(),loadEnquiries()]);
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
  const imageUrl=await uploadPhoto($("pImage").files[0]);
  const payload={name:$("pName").value.trim(),category:$("pCategory").value,description:$("pDescription").value.trim(),price:$("pPrice").value===""?null:Number($("pPrice").value),image_url:imageUrl||null,is_active:$("pActive").checked};
  const result=editingId?await db.from("products").update(payload).eq("id",editingId):await db.from("products").insert(payload);
  if(result.error) throw result.error;
  say("productStatus",editingId?"Product updated successfully.":"Product added successfully.");resetForm();await loadProducts();
 }catch(err){say("productStatus",err.message||"Could not save product.");}
 finally{$("saveProductBtn").disabled=false;}
});
$("cancelEditBtn").addEventListener("click",resetForm);
$("productList").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
 if(edit){const {data,error}=await db.from("products").select("*").eq("id",edit.dataset.edit).single();if(error){say("productStatus",error.message);return;}editingId=data.id;currentImageUrl=data.image_url||"";$("pName").value=data.name;$("pCategory").value=data.category;$("pDescription").value=data.description||"";$("pPrice").value=data.price??"";$("pActive").checked=!!data.is_active;$("pImage").value="";$("formTitle").textContent="Edit product";$("saveProductBtn").textContent="Update product";$("cancelEditBtn").classList.remove("hidden");window.scrollTo({top:0,behavior:"smooth"});}
 if(del&&confirm("Delete this product?")){const {error}=await db.from("products").delete().eq("id",del.dataset.delete);if(error)say("productStatus",error.message);else{say("productStatus","Product deleted.");await loadProducts();}}
});
$("refreshProducts").addEventListener("click",loadProducts);$("refreshEnquiries").addEventListener("click",loadEnquiries);
(async()=>{const {data}=await db.auth.getSession();if(data.session)await enterDashboard(data.session.user);})();
