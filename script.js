// BINJO Home & Beyond — catalogue starter.
// Replace sample products with verified supplier products and photos.
// Set the WhatsApp number in international format, without + or spaces (Kenya: 2547XXXXXXXX).
const WHATSAPP_NUMBER = "254715388640";
const db = window.supabase.createClient(window.BINJO_SUPABASE_URL, window.BINJO_SUPABASE_KEY);
let products = [
  {name:"Everyday Duvet Set",category:"Bedroom",description:"A cosy bedroom refresh. Ask about available sizes and colours.",label:"Bedroom edit",image:""},
  {name:"Soft Touch Bedsheet Set",category:"Bedroom",description:"A practical staple for a fresh, comfortable bed.",label:"Bedroom edit",image:""},
  {name:"Quilted Bed Cover",category:"Bedroom",description:"An easy finishing layer for your bedroom.",label:"Bedroom edit",image:""},
  {name:"Stretch Sofa Cover",category:"Living Room",description:"A simple way to refresh and protect your sofa.",label:"Living room edit",image:""},
  {name:"Decorative Cushion Covers",category:"Living Room",description:"Small details to bring a room together.",label:"Living room edit",image:""},
  {name:"Dining Chair Covers",category:"Living Room",description:"A neat update for dining chairs.",label:"Living room edit",image:""},
  {name:"Cotton Towel Set",category:"Bathroom",description:"Everyday towels for bathroom comfort.",label:"Bathroom edit",image:""},
  {name:"Bathroom Mat Set",category:"Bathroom",description:"A practical finishing touch for your bathroom.",label:"Bathroom edit",image:""},
  {name:"Kitchen Storage Set",category:"Kitchen & Dining",description:"Keep everyday kitchen essentials organised.",label:"Kitchen edit",image:""},
  {name:"Table Placemat Set",category:"Kitchen & Dining",description:"A considered detail for everyday dining.",label:"Kitchen edit",image:""},
  {name:"Hard-Shell Suitcase",category:"Travel",description:"Ask about cabin, medium and large sizes.",label:"Travel edit",image:""},
  {name:"Travel Organiser Set",category:"Travel",description:"Keep travel essentials neatly arranged.",label:"Travel edit",image:""},
  {name:"Laundry Basket",category:"Home Organisation",description:"A useful everyday home organiser.",label:"Organisation edit",image:""},
  {name:"Wardrobe Organiser",category:"Home Organisation",description:"Make better use of your storage space.",label:"Organisation edit",image:""}
];
let activeCategory = "All";
const grid = document.getElementById("productGrid");
const search = document.getElementById("searchInput");
const toast = document.getElementById("toast");
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(function(){ toast.classList.remove("show"); }, 2600);
}
function openWhatsApp(message) {
  if (WHATSAPP_NUMBER.indexOf("X") !== -1) {
    showToast("Add your real WhatsApp Business number in script.js before publishing.");
    return;
  }
  window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message), "_blank", "noopener");
}
function renderProducts() {
  const term = search.value.trim().toLowerCase();
  const shown = products.filter(function(p) {
    return (activeCategory === "All" || p.category === activeCategory) &&
      (p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term));
  });
  grid.innerHTML = shown.map(function(p) {
    const index = products.indexOf(p);
    const art = p.image ? '<img src="' + p.image + '" alt="' + p.name + '" loading="lazy">' : '<span class="product-placeholder">B.</span>';
    return '<article class="product-card"><div class="product-art">' + art + '</div><div class="product-info"><span class="product-category">' + p.label + '</span><h3>' + p.name + '</h3><p>' + p.description + '</p><div class="product-actions"><span class="muted">' + (p.price !== null && p.price !== undefined && p.price !== "" ? "KSh " + p.price : "Price on enquiry") + '</span><button class="enquire" data-product="' + index + '">Enquire ↗</button></div></div></article>';
  }).join("");
  if (!shown.length) grid.innerHTML = '<p class="muted">No products match your search. Try another word or collection.</p>';
}
grid.addEventListener("click", function(e) {
  const btn = e.target.closest("[data-product]");
  if (!btn) return;
  const p = products[Number(btn.dataset.product)];
  openWhatsApp("Hello BINJO Home & Beyond, I'm interested in: " + p.name + ". Please confirm the current price, availability, photos and delivery options.");
});
document.getElementById("filters").addEventListener("click", function(e) {
  const btn = e.target.closest("[data-filter]");
  if (!btn) return;
  activeCategory = btn.dataset.filter;
  document.querySelectorAll(".filter").forEach(function(b){ b.classList.toggle("active", b === btn); });
  renderProducts();
});
document.querySelectorAll(".category-card").forEach(function(btn) {
  btn.addEventListener("click", function() {
    activeCategory = btn.dataset.category;
    document.querySelectorAll(".filter").forEach(function(b){ b.classList.toggle("active", b.dataset.filter === activeCategory); });
    document.getElementById("shop").scrollIntoView({behavior:"smooth"});
    renderProducts();
  });
});
search.addEventListener("input", renderProducts);
document.getElementById("contactWhatsApp").addEventListener("click", function(e) {
  e.preventDefault();
  openWhatsApp("Hello BINJO Home & Beyond, please share your latest product catalogue.");
});
document.getElementById("year").textContent = new Date().getFullYear();
const menuToggle = document.getElementById("menuToggle");
menuToggle.addEventListener("click", function() {
  const nav = document.getElementById("mainNav");
  nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", nav.classList.contains("open"));
});
document.querySelectorAll("#mainNav a").forEach(function(a) {
  a.addEventListener("click", function(){ document.getElementById("mainNav").classList.remove("open"); });
});
renderProducts();
(async function loadLiveCatalogue(){
  const {data,error}=await db.from("products").select("id,name,category,description,price,image_url,is_active").eq("is_active",true).order("created_at",{ascending:false});
  if(error){console.warn("BINJO catalogue could not be refreshed from Supabase:",error.message);return;}
  if(data && data.length){
    products=data.map(function(p){return {id:p.id,name:p.name,category:p.category,description:p.description||"",label:p.category+" edit",image:p.image_url||"",price:p.price};});
    renderProducts();
  }
})();

const heroSlides = Array.from(document.querySelectorAll(".hero-slide"));
const heroDots = Array.from(document.querySelectorAll(".hero-dot"));
const heroTitle = document.getElementById("heroTitle");
const heroDescription = document.getElementById("heroDescription");
let currentHeroSlide = 0;
let heroTimer;
function showHeroSlide(index) {
  currentHeroSlide = (index + heroSlides.length) % heroSlides.length;
  heroSlides.forEach(function(slide,i){ slide.classList.toggle("is-active",i===currentHeroSlide); });
  heroDots.forEach(function(dot,i){ dot.classList.toggle("is-active",i===currentHeroSlide); });
  const active = heroSlides[currentHeroSlide];
  const words = active.dataset.title.split(" ");
  heroTitle.innerHTML = words.length > 1 ? words.slice(0,-1).join(" ") + " <em>" + words[words.length-1] + "</em>" : active.dataset.title;
  heroDescription.textContent = active.dataset.copy;
}
function restartHeroTimer() {
  clearInterval(heroTimer);
  heroTimer = setInterval(function(){showHeroSlide(currentHeroSlide+1);},5000);
}
document.getElementById("heroPrev").addEventListener("click",function(){showHeroSlide(currentHeroSlide-1);restartHeroTimer();});
document.getElementById("heroNext").addEventListener("click",function(){showHeroSlide(currentHeroSlide+1);restartHeroTimer();});
heroDots.forEach(function(dot){dot.addEventListener("click",function(){showHeroSlide(Number(dot.dataset.slide));restartHeroTimer();});});
showHeroSlide(0);
restartHeroTimer();
