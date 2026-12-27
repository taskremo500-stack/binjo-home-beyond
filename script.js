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
let cart = [];
const selectedCardDesigns = {};
const selectedCardColours = {};
const selectedCardImageMode = {};
try { cart = JSON.parse(localStorage.getItem("binjoCart") || "[]"); } catch (_) { cart = []; }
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
function renderCart() {
  const count = cart.reduce(function(total,item){ return total + item.quantity; },0);
  document.getElementById("cartCount").textContent = count;
  document.getElementById("cartCheckout").disabled = cart.length === 0;
  const items = document.getElementById("cartItems");
  if (!cart.length) {
    items.innerHTML = '<p class="muted">Your cart is empty. Browse the collection to add something you love.</p>';
    document.getElementById("cartSummary").textContent = "No products selected yet.";
    return;
  }
  items.innerHTML = cart.map(function(item,index) {
    return '<article class="cart-item"><strong>' + escapeProductText(item.name) + '</strong><span>' + escapeProductText(item.category) + ' · ' + (item.price ? "KSh " + item.price : "Price on enquiry") + (item.colour ? '<br>Colour: ' + escapeProductText(item.colour) : '') + (item.print_design ? '<br>Print: ' + escapeProductText(item.print_design) : '') + '</span><div class="cart-quantity"><button data-cart-action="minus" data-cart-index="' + index + '">−</button><b>' + item.quantity + '</b><button data-cart-action="plus" data-cart-index="' + index + '">+</button><button class="cart-remove" data-cart-action="remove" data-cart-index="' + index + '">Remove</button></div></article>';
  }).join("");
  document.getElementById("cartSummary").textContent = count + " item(s) · Final price and availability will be confirmed by BINJO.";
}
function saveCart() {
  localStorage.setItem("binjoCart", JSON.stringify(cart));
  renderCart();
}
function openCart() {
  document.getElementById("cartDrawer").classList.add("open");
  document.getElementById("cartBackdrop").classList.add("open");
  document.getElementById("cartDrawer").setAttribute("aria-hidden","false");
}
function closeCart() {
  document.getElementById("cartDrawer").classList.remove("open");
  document.getElementById("cartBackdrop").classList.remove("open");
  document.getElementById("cartDrawer").setAttribute("aria-hidden","true");
}
document.getElementById("cartToggle").addEventListener("click",openCart);
document.getElementById("cartClose").addEventListener("click",closeCart);
document.getElementById("cartBackdrop").addEventListener("click",closeCart);
document.getElementById("cartItems").addEventListener("click",function(e) {
  const btn = e.target.closest("[data-cart-action]");
  if (!btn) return;
  const i = Number(btn.dataset.cartIndex);
  if (btn.dataset.cartAction === "plus") cart[i].quantity++;
  if (btn.dataset.cartAction === "minus") cart[i].quantity--;
  if (btn.dataset.cartAction === "remove" || cart[i].quantity <= 0) cart.splice(i,1);
  saveCart();
});
document.getElementById("checkoutForm").addEventListener("submit",async function(e) {
  e.preventDefault();
  if (!cart.length) return;
  const name = document.getElementById("checkoutName").value.trim();
  const phone = document.getElementById("checkoutPhone").value.trim();
  const location = document.getElementById("checkoutLocation").value.trim();
  const notes = document.getElementById("checkoutNotes").value.trim();
  if (!name || !phone || !location) { showToast("Please complete your name, phone and delivery location."); return; }
  const orderId = crypto.randomUUID();
  const trackingAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const trackingRandom = new Uint8Array(6);
  crypto.getRandomValues(trackingRandom);
  const trackingCode = Array.from(trackingRandom,function(value){return trackingAlphabet[value % trackingAlphabet.length];}).join("");
  const orderItems = cart.map(function(item){ return {product_id:item.key || null,name:item.name,category:item.category,colour:item.colour || null,print_design:item.print_design || null,unit_price:item.price || null,quantity:item.quantity}; });
  const totalQuantity = cart.reduce(function(total,item){ return total + item.quantity; },0);
  const orderPayload = {id:orderId,tracking_code:trackingCode,customer_name:name,customer_phone:phone,delivery_location:location,notes:notes || null,items:orderItems,item_count:totalQuantity,status:"new"};
  const orderDate = new Date().toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });
  const itemRows = cart.map(function(item,index){
    const priceText = item.price ? "KSh " + item.price : "Price to be confirmed";
    return (index + 1) + ". " + item.name + (item.colour ? " | Colour: " + item.colour : "") + (item.print_design ? " | Print design: " + item.print_design : "") + " | Qty: " + item.quantity + " | " + priceText;
  });
  const message = [
    "🏡 *BINJO HOME & BEYOND*",
    "_Elevate Your Everyday._",
    "",
    "*NEW WEBSITE ORDER*",
    "────────────────────",
    "*ORDER SUMMARY*",
    "Order reference : *" + trackingCode + "*",
    "Order date      : " + orderDate,
    "Total units     : " + totalQuantity,
    "",
    "*CUSTOMER DETAILS*",
    "Customer name   : " + name,
    "Phone number    : " + phone,
    "Delivery area   : " + location,
    "",
    "*ITEMS ORDERED*",
    itemRows.join("\n"),
    "",
    "*CUSTOMER NOTES*",
    notes || "None",
    "",
    "────────────────────",
    "*BINJO FOLLOW-UP*",
    "Confirm availability, final prices, delivery fee and estimated delivery date.",
    "Update the order status in the admin dashboard."
  ].join("\n");
  const submitButton = document.querySelector("#checkoutForm button[type='submit']");
  if (submitButton) submitButton.disabled = true;
  const whatsappWindow = window.open("about:blank", "_blank");
  try {
    const {error} = await db.from("orders").insert(orderPayload);
    if (error) throw error;
    if (whatsappWindow) whatsappWindow.location.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
    else openWhatsApp(message);
    showToast("Order enquiry saved. Tracking code: " + trackingCode);
  } catch (error) {
    console.error("Could not save order in BINJO:", error);
    const fallbackMessage = message + "\\n\\nPlease note: the website could not save this order automatically. Please confirm receipt with BINJO.";
    if (whatsappWindow) whatsappWindow.location.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(fallbackMessage);
    else openWhatsApp(fallbackMessage);
    showToast("WhatsApp opened, but the order was not saved to the admin dashboard. Please contact BINJO to confirm.");
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});
function escapeProductText(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function(ch) {
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch];
  });
}
function closeProductModal() {
  document.getElementById("productModalBackdrop").classList.remove("open");
  document.getElementById("productModalBackdrop").setAttribute("aria-hidden","true");
}
function showProductDetails(productIndex, preselectedDesignIndex, preselectedColourIndex) {
  const p = products[productIndex];
  if (!p) return;

  const colourVariants = Array.isArray(p.colour_variants) ? p.colour_variants : [];
  const selectedColourIndex = Number.isInteger(preselectedColourIndex) ? preselectedColourIndex : -1;
  const activeColour = selectedColourIndex >= 0 ? colourVariants[selectedColourIndex] : null;
  const activeDesign = Number.isInteger(preselectedDesignIndex) && preselectedDesignIndex >= 0 ? (Array.isArray(p.print_designs) ? p.print_designs[preselectedDesignIndex] : null) : null;
  const modalPhoto = activeDesign ? activeDesign.image_url : activeColour ? activeColour.image_url : p.image;
  const photo = modalPhoto ? '<div class="product-colour-stage"><img class="product-modal-image" id="modalProductImage" src="' + escapeProductText(modalPhoto) + '" alt="' + escapeProductText(p.name) + '"></div>' : '<div class="product-colour-stage product-colour-placeholder"><div class="product-modal-placeholder">BINJO</div></div>';
  const modalColourButtons = colourVariants.length ? '<div class="card-colour-area modal-colour-area"><div class="card-colour-label">Choose a colour</div><div class="card-colour-buttons">' + colourVariants.map(function(v,i){var initials=String(v.name||"").trim();return '<button type="button" class="card-colour-option '+(i===selectedColourIndex?'is-selected':'')+'" data-modal-colour="'+i+'" title="'+escapeProductText(v.name)+'" aria-label="'+escapeProductText(v.name)+'" aria-pressed="'+(i===selectedColourIndex?'true':'false')+'">'+escapeProductText(initials)+'</button>';}).join("")+'</div><small id="modalSelectedColourName">'+(activeColour?escapeProductText(activeColour.name):"Select a colour")+'</small><input type="hidden" id="modalSelectedColourIndex" value="'+selectedColourIndex+'"></div>' : "";
  const inStock = p.stock_status !== "sold_out";
  const stockLabel = inStock ? '<span class="stock-badge in-stock">In stock</span>' : '<span class="stock-badge sold-out">Sold out</span>';
  const printDesigns = Array.isArray(p.print_designs) ? p.print_designs : [];
  const printDesignPicker = printDesigns.length ? '<p class="print-design-heading"><strong>Choose a print design</strong><br><small>Select a design number to preview its photo.</small></p><div class="customer-print-designs">' + printDesigns.map(function(d,i){var designName="Design "+(i+1);return '<button type="button" class="customer-print-design" data-design-index="' + i + '" aria-pressed="false">' + designName + '</button>';}).join("") + '</div><div class="selected-design-preview" id="selectedDesignPreview" aria-live="polite"><span>Select a design to view its photo.</span></div><input type="hidden" id="selectedPrintDesign" value="">' : "";
  document.getElementById("productModalContent").innerHTML =
    '<div class="product-modal-layout"><div class="product-modal-visual">' + photo + modalColourButtons + '</div><div class="product-modal-details"><span class="product-category">' + escapeProductText(p.category) + '</span><h2 id="modalProductName">' + escapeProductText(p.name) + '</h2>' + stockLabel + '<p>' + escapeProductText(p.description || "Ask BINJO for more details about this product.") + '</p>' + printDesignPicker + '<strong class="product-modal-price">' + (p.price !== null && p.price !== undefined && p.price !== "" ? "KSh " + escapeProductText(p.price) : "Price on enquiry") + '</strong><div class="product-modal-actions"><button class="add-to-cart" id="modalAddToCart" type="button" ' + (inStock ? "" : "disabled") + '>' + (inStock ? "Add to cart +" : "Sold out") + '</button><button class="enquire" id="modalEnquire" type="button">Enquire on WhatsApp ↗</button></div><small>Availability is confirmed by BINJO before an order is accepted.</small></div></div>';
  document.querySelectorAll("[data-modal-colour]").forEach(function(button){
    button.addEventListener("click",function(){
      const index=Number(button.dataset.modalColour),variant=colourVariants[index],image=document.getElementById("modalProductImage");
      if(image)image.src=variant.image_url;
      document.querySelectorAll("[data-modal-colour]").forEach(function(other){const chosen=other===button;other.classList.toggle("is-selected",chosen);other.setAttribute("aria-pressed",chosen?"true":"false");});
      document.getElementById("modalSelectedColourName").textContent=variant.name;
      document.getElementById("modalSelectedColourIndex").value=String(index);
    });
  });
  if (printDesigns.length) {
    document.querySelectorAll("[data-design-index]").forEach(function(button) {
      button.addEventListener("click",function() {
        const index=Number(button.dataset.designIndex);
        const design=printDesigns[index];
        document.getElementById("selectedPrintDesign").value=String(index);
        const modalImage=document.getElementById("modalProductImage");if(modalImage){modalImage.src=design.image_url;modalImage.alt=p.name+" - Design "+(index+1);}
        document.querySelectorAll("[data-design-index]").forEach(function(other){other.classList.toggle("is-selected",other===button);other.setAttribute("aria-pressed",other===button?"true":"false");});
        document.getElementById("selectedDesignPreview").innerHTML='<strong>Design '+(index+1)+'</strong><img src="'+escapeProductText(design.image_url)+'" alt="Design '+(index+1)+' preview">';
      });
    });
  }
  if (printDesigns.length && Number.isInteger(preselectedDesignIndex) && preselectedDesignIndex >= 0 && preselectedDesignIndex < printDesigns.length) {
    const presetButton = document.querySelector('#productModalContent [data-design-index="' + preselectedDesignIndex + '"]');
    if (presetButton) presetButton.click();
  }
  if (inStock) document.getElementById("modalAddToCart").addEventListener("click",function() {
    const selectedColourIndexField=document.getElementById("modalSelectedColourIndex");
    const selectedColourVariant=selectedColourIndexField&&Number(selectedColourIndexField.value)>=0?colourVariants[Number(selectedColourIndexField.value)]:null;
    const colour=selectedColourVariant?selectedColourVariant.name:"";
    if (colourVariants.length&&!selectedColourVariant) { showToast("Please choose a colour first."); return; }
    const chosenDesign = document.getElementById("selectedPrintDesign");
    if (printDesigns.length && (!chosenDesign || chosenDesign.value === "")) { showToast("Please choose a print design first."); return; }
    const design = chosenDesign && chosenDesign.value !== "" ? printDesigns[Number(chosenDesign.value)] : null;
    const key = p.id || p.name;
    const cartKey = key + (colour ? "::" + colour : "") + (design ? "::" + design.name : "");
    const found = cart.find(function(item){ return (item.cartKey || item.key) === cartKey; });
    if (found) found.quantity++;
    else cart.push({key:key,cartKey:cartKey,name:p.name,category:p.category,colour:colour,colour_image:selectedColourVariant?selectedColourVariant.image_url:"",print_design:design?design.name:"",print_design_image:design?design.image_url:"",price:p.price || "",quantity:1});
    saveCart();
    closeProductModal();
    openCart();
    showToast(p.name + " added to your cart.");
  });
  document.getElementById("modalEnquire").addEventListener("click",function() {
    const selectedColourIndexField=document.getElementById("modalSelectedColourIndex");
    const selectedColourVariant=selectedColourIndexField&&Number(selectedColourIndexField.value)>=0?colourVariants[Number(selectedColourIndexField.value)]:null;
    if (colourVariants.length&&!selectedColourVariant) { showToast("Please choose a colour first."); return; }
    const chosenDesign = document.getElementById("selectedPrintDesign");
    if (printDesigns.length && (!chosenDesign || chosenDesign.value === "")) { showToast("Please choose a print design first."); return; }
    const design = chosenDesign && chosenDesign.value !== "" ? printDesigns[Number(chosenDesign.value)] : null;
    openWhatsApp("Hello BINJO Home & Beyond, I'm interested in: " + p.name + (selectedColourVariant ? " in " + selectedColourVariant.name : "") + (design ? ", print design: " + design.name : "") + ". Please confirm the current price, availability, photos and delivery options.");
  });
  document.getElementById("productModalBackdrop").classList.add("open");
  document.getElementById("productModalBackdrop").setAttribute("aria-hidden","false");
}
document.getElementById("productModalClose").addEventListener("click",closeProductModal);
document.getElementById("productModalBackdrop").addEventListener("click",function(e) {
  if (e.target === this) closeProductModal();
});
document.addEventListener("keydown",function(e) {
  if (e.key === "Escape") closeProductModal();
});
function renderProducts() {
  const term = search.value.trim().toLowerCase();
  const shown = products.filter(function(p) {
    return (activeCategory === "All" || p.category === activeCategory) &&
      (p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term));
  });
  grid.innerHTML = shown.map(function(p) {
    const index = products.indexOf(p);
    const colourVariants = Array.isArray(p.colour_variants) ? p.colour_variants : [];
    const selectedColourIndex = selectedCardColours[p.id || p.name];
    const activeVariant = selectedColourIndex === undefined ? null : colourVariants[selectedColourIndex];
    const designsForCard = Array.isArray(p.print_designs) ? p.print_designs : [];
    const selectedDesignForCard = selectedCardDesigns[p.id || p.name];
    const imageMode = selectedCardImageMode[p.id || p.name];
    const cardImage = imageMode === "design" && designsForCard[selectedDesignForCard] ? designsForCard[selectedDesignForCard].image_url : imageMode === "colour" && activeVariant ? activeVariant.image_url : p.image;
    const art = cardImage ? '<img class="product-card-main-image" src="' + escapeProductText(cardImage) + '" alt="' + escapeProductText(p.name) + '" loading="lazy">' : '<span class="product-placeholder">B.</span>';
    const inStock = p.stock_status !== "sold_out";
    const stockBadge = inStock ? '<span class="stock-badge in-stock">In stock</span>' : '<span class="stock-badge sold-out">Sold out</span>';
    const colourControls = colourVariants.length ? '<div class="card-colour-area"><div class="card-colour-label">Colours</div><div class="card-colour-buttons">' + colourVariants.map(function(v,i){var initials=String(v.name||"").trim();return '<button type="button" class="card-colour-option '+(selectedColourIndex===i?'is-selected':'')+'" data-card-colour="'+index+'" data-colour-option="'+i+'" title="'+escapeProductText(v.name)+'" aria-label="'+escapeProductText(v.name)+'" aria-pressed="'+(selectedColourIndex===i?'true':'false')+'">'+escapeProductText(initials)+'</button>';}).join("")+'</div></div>' : '';
    const designs = Array.isArray(p.print_designs) ? p.print_designs : [];
    const selectedIndex = selectedCardDesigns[p.id || p.name];
    const designControls = designs.length ? '<div class="card-design-area"><div class="card-design-label">Print designs</div><div class="card-design-buttons">' + designs.map(function(d,i){return '<button type="button" class="card-design-option ' + (selectedIndex === i ? 'is-selected' : '') + '" data-card-design="' + index + '" data-design-option="' + i + '" aria-pressed="' + (selectedIndex === i ? 'true' : 'false') + '">Design ' + (i+1) + '</button>';}).join('') + '</div></div>' : '';
    return '<article class="product-card" data-view-product="' + index + '" tabindex="0" role="button" aria-label="View ' + escapeProductText(p.name) + '"><div class="product-art">' + art + stockBadge + '</div>' + colourControls + designControls + '<div class="product-info"><span class="product-category">' + escapeProductText(p.label) + '</span><h3>' + escapeProductText(p.name) + '</h3><p>' + escapeProductText(p.description) + '</p><div class="product-actions"><span class="muted">' + (p.price !== null && p.price !== undefined && p.price !== "" ? "KSh " + escapeProductText(p.price) : "Price on enquiry") + '</span><button class="add-to-cart" data-add-cart="' + index + '" ' + (inStock ? "" : "disabled") + '>' + (inStock ? "Add to cart +" : "Sold out") + '</button><button class="enquire" data-product="' + index + '">Enquire ↗</button></div></div></article>';
  }).join("");
  if (!shown.length) grid.innerHTML = '<p class="muted">No products match your search. Try another word or collection.</p>';
}
grid.addEventListener("keydown", function(e) {
  if (e.target.closest("button")) return;
  const card = e.target.closest("[data-view-product]");
  if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); showProductDetails(Number(card.dataset.viewProduct)); }
});
grid.addEventListener("click", function(e) {
  const colourBtn=e.target.closest("[data-card-colour]");
  if(colourBtn){
    e.preventDefault();e.stopPropagation();
    const product=products[Number(colourBtn.dataset.cardColour)],variants=Array.isArray(product&&product.colour_variants)?product.colour_variants:[];
    const option=Number(colourBtn.dataset.colourOption);if(!product||!variants[option])return;
    selectedCardColours[product.id||product.name]=option;
    selectedCardImageMode[product.id||product.name]="colour";
    const card=colourBtn.closest(".product-card"),image=card.querySelector(".product-card-main-image");
    if(image){image.src=variants[option].image_url;image.alt=product.name+" - "+variants[option].name;}
    card.querySelectorAll("[data-card-colour]").forEach(function(button){const chosen=button===colourBtn;button.classList.toggle("is-selected",chosen);button.setAttribute("aria-pressed",chosen?"true":"false");});
    return;
  }
  const designBtn = e.target.closest("[data-card-design]");
  if (designBtn) {
    e.preventDefault();
    e.stopPropagation();
    const product = products[Number(designBtn.dataset.cardDesign)];
    const designs = Array.isArray(product && product.print_designs) ? product.print_designs : [];
    const option = Number(designBtn.dataset.designOption);
    if (!product || !designs[option]) return;
    const designKey = product.id || product.name;
    selectedCardDesigns[designKey] = option;
    selectedCardImageMode[designKey] = "design";
    const card = designBtn.closest(".product-card");
    card.querySelectorAll("[data-card-design]").forEach(function(button){const selected=button===designBtn;button.classList.toggle("is-selected",selected);button.setAttribute("aria-pressed",selected?"true":"false");});
    const mainImage = card.querySelector(".product-card-main-image");
    if (mainImage) { mainImage.src = designs[option].image_url; mainImage.alt = product.name + " - Design " + (option+1); }
    return;
  }
  const addBtn = e.target.closest("[data-add-cart]");
  if (addBtn) {
    const p = products[Number(addBtn.dataset.addCart)];
    if (!p || p.stock_status === "sold_out") { showToast("This product is currently sold out."); return; }
    const designs = Array.isArray(p.print_designs) ? p.print_designs : [];
    const variants = Array.isArray(p.colour_variants) ? p.colour_variants : [];
    const selectedColourIndex = selectedCardColours[p.id || p.name];
    if (variants.length && selectedColourIndex === undefined) { showToast("Please choose a colour below the product photo first."); return; }
    const selectedIndex = selectedCardDesigns[p.id || p.name];
    if (designs.length && selectedIndex === undefined) { showToast("Please choose a print design below the product photo first."); return; }
    const colourVariant = variants.length ? variants[selectedColourIndex] : null;
    const design = designs.length ? designs[selectedIndex] : null;
    const key = p.id || p.name;
    const cartKey = key + (colourVariant ? "::" + colourVariant.name : "") + (design ? "::" + design.name : "");
    const found = cart.find(function(item){ return (item.cartKey || item.key) === cartKey; });
    if (found) found.quantity++;
    else cart.push({key:key,cartKey:cartKey,name:p.name,category:p.category,colour:colourVariant ? colourVariant.name : "",colour_image:colourVariant ? colourVariant.image_url : "",print_design:design ? design.name : "",print_design_image:design ? design.image_url : "",price:p.price || "",quantity:1});
    saveCart();
    openCart();
    showToast(p.name + " added to your cart.");
    return;
  }
  const btn = e.target.closest("[data-product]");
  if (btn) {
    const p = products[Number(btn.dataset.product)];
    const designs = Array.isArray(p && p.print_designs) ? p.print_designs : [];
    const variants = Array.isArray(p && p.colour_variants) ? p.colour_variants : [];
    const selectedColourIndex = selectedCardColours[p && (p.id || p.name)];
    if (variants.length && selectedColourIndex === undefined) { showToast("Please choose a colour below the product photo first."); return; }
    const selectedColour = variants.length ? variants[selectedColourIndex] : null;
    const selectedIndex = selectedCardDesigns[p && (p.id || p.name)];
    if (designs.length && selectedIndex === undefined) { showToast("Please choose a print design below the product photo first."); return; }
    const design = designs.length ? designs[selectedIndex] : null;
    openWhatsApp("Hello BINJO Home & Beyond, I'm interested in: " + p.name + (selectedColour ? ", colour: " + selectedColour.name : "") + (design ? ", print design: " + design.name : "") + ". Please confirm the current price, availability, photos and delivery options.");
    return;
  }
  const viewCard = e.target.closest("[data-view-product]");
  if (viewCard) { const p=products[Number(viewCard.dataset.viewProduct)];showProductDetails(Number(viewCard.dataset.viewProduct),selectedCardDesigns[p&&(p.id||p.name)],selectedCardColours[p&&(p.id||p.name)]);return; }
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
renderCart();
(async function loadLiveCatalogue(){
  const {data,error}=await db.from("products").select("id,name,category,description,price,image_url,is_active,stock_status,available_colours,colour_variants,print_designs").eq("is_active",true).order("created_at",{ascending:false});
  if(error){console.warn("BINJO catalogue could not be refreshed from Supabase:",error.message);return;}
  if(data && data.length){
    products=data.map(function(p){return {id:p.id,name:p.name,category:p.category,description:p.description||"",label:p.category+" edit",image:p.image_url||"",price:p.price,stock_status:p.stock_status||"in_stock",available_colours:p.available_colours||"",colour_variants:Array.isArray(p.colour_variants)?p.colour_variants:[],print_designs:Array.isArray(p.print_designs)?p.print_designs:[]};});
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
