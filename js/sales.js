// sales.js
// Sales creation, cart management, sales history, stock decrement

const PROD_KEY = "pos_products";
const SALES_KEY = "pos_sales";

function getProducts() { return JSON.parse(localStorage.getItem(PROD_KEY) || "[]"); }
function saveProducts(list) { localStorage.setItem(PROD_KEY, JSON.stringify(list)); }
function getSales() { return JSON.parse(localStorage.getItem(SALES_KEY) || "[]"); }
function saveSales(list) { localStorage.setItem(SALES_KEY, JSON.stringify(list)); }
function nextSaleId() {
  const list = getSales();
  return list.length ? Math.max(...list.map(s => s.saleId)) + 1 : 1;
}

let cart = [];

function findProductById(id) {
  const products = getProducts();
  return products.find(p => String(p.id) === String(id));
}

function updateSaleProductFields() {
  const pid = document.getElementById("saleProductId").value.trim();
  const nameEl = document.getElementById("saleProductName");
  const priceEl = document.getElementById("saleProductPrice");
  if (!pid) { nameEl.value = ""; priceEl.value = ""; return; }
  const p = findProductById(pid);
  if (!p) { nameEl.value = "Not found"; priceEl.value = ""; return; }
  nameEl.value = p.name;
  priceEl.value = p.price.toFixed(2);
}

document.getElementById("saleProductId")?.addEventListener("input", updateSaleProductFields);

document.getElementById("btnAddSaleItem")?.addEventListener("click", function(e){
  e.preventDefault();
  const pid = document.getElementById("saleProductId").value.trim();
  const qty = parseInt(document.getElementById("saleProductQty").value || "0");
  if (!pid) return alert("Enter product id");
  if (!qty || qty <= 0) return alert("Enter valid quantity");
  const p = findProductById(pid);
  if (!p) return alert("Product not found");
  if (qty > p.stock) return alert("Quantity exceeds available stock");
  // add to cart
  const existing = cart.find(i => String(i.productId) === String(p.id));
  if (existing) {
    if (existing.quantity + qty > p.stock) return alert("Total quantity exceeds available stock");
    existing.quantity += qty;
    existing.subtotal = existing.quantity * p.price;
  } else {
    cart.push({
      productId: p.id,
      productName: p.name,
      price: p.price,
      quantity: qty,
      subtotal: qty * p.price
    });
  }
  renderCart();
  // clear inputs
  document.getElementById("saleProductId").value = "";
  document.getElementById("saleProductName").value = "";
  document.getElementById("saleProductPrice").value = "";
  document.getElementById("saleProductQty").value = 1;
});

function renderCart() {
  const tbody = document.querySelector("#saleCartTable tbody");
  tbody.innerHTML = cart.map((it, idx) => `
    <tr>
      <td>${escapeHtml(it.productName)}</td>
      <td>${it.price.toFixed(2)}</td>
      <td>${it.quantity}</td>
      <td>${it.subtotal.toFixed(2)}</td>
      <td><button class="btn btn-sm btn-outline-danger" onclick="removeCartItem(${idx})">Remove</button></td>
    </tr>
  `).join("");
  document.getElementById("saleTotal").innerText = cart.reduce((s,i)=>s+i.subtotal,0).toFixed(2);
}

function escapeHtml(s){ return String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;"); }

function removeCartItem(index) {
  cart.splice(index,1);
  renderCart();
}

document.getElementById("btnClearCart")?.addEventListener("click", function(){
  if (!confirm("Clear cart?")) return;
  cart = [];
  renderCart();
});

document.getElementById("btnCompleteSale")?.addEventListener("click", function(){
  if (!cart.length) return alert("Cart is empty");
  // validate stock again and decrement
  const products = getProducts();
  for (const item of cart) {
    const p = products.find(x => x.id === item.productId);
    if (!p) return alert(`Product ${item.productName} not found`);
    if (item.quantity > p.stock) return alert(`Insufficient stock for ${item.productName}`);
  }
  // decrement stock
  for (const item of cart) {
    const p = products.find(x => x.id === item.productId);
    p.stock -= item.quantity;
    if (p.stock < 0) p.stock = 0; // safety
  }
  saveProducts(products);

  // create sale record
  const sale = {
    saleId: nextSaleId(),
    date: new Date().toISOString(),
    items: cart.map(i => ({...i})),
    totalAmount: parseFloat(cart.reduce((s,i)=>s+i.subtotal,0).toFixed(2))
  };
  const sales = getSales();
  sales.push(sale);
  saveSales(sales);

  // clear cart and refresh UI
  cart = [];
  renderCart();
  renderSalesHistory();
  alert(`Sale completed. Sale ID: ${sale.saleId}`);
  // notify other pages
  localStorage.setItem("pos_event", JSON.stringify({type:"products_changed", time:Date.now()}));
  localStorage.setItem("pos_event", JSON.stringify({type:"sales_changed", time:Date.now()}));
});

function renderSalesHistory(filterDate = null) {
  const tbody = document.querySelector("#salesHistoryTable tbody");
  const sales = getSales().slice().reverse();
  const rows = sales.filter(s => {
    if (!filterDate) return true;
    const d = new Date(s.date).toISOString().split("T")[0];
    return d === filterDate;
  }).map(s => {
    const itemsHtml = s.items.map(it => `${escapeHtml(it.productName)} x${it.quantity}`).join("<br>");
    return `<tr>
      <td>${s.saleId}</td>
      <td>${new Date(s.date).toLocaleString()}</td>
      <td>${itemsHtml}</td>
      <td>${s.totalAmount.toFixed(2)}</td>
    </tr>`;
  }).join("");
  tbody.innerHTML = rows || `<tr><td colspan="4" class="text-muted">No sales found</td></tr>`;
}

document.getElementById("btnFilterSales")?.addEventListener("click", function(){
  const date = document.getElementById("filterSaleDate").value;
  if (!date) return alert("Select date");
  renderSalesHistory(date);
});
document.getElementById("btnResetFilter")?.addEventListener("click", function(){
  document.getElementById("filterSaleDate").value = "";
  renderSalesHistory();
});

// Listen for storage events to refresh products/sales if changed in other tabs
window.addEventListener("storage", (e) => {
  if (e.key === "pos_event") {
    try {
      const ev = JSON.parse(e.newValue);
      if (ev.type === "products_changed" || ev.type === "sales_changed") {
        renderSalesHistory();
      }
    } catch {}
  }
});

// initial render
renderCart();
renderSalesHistory();
