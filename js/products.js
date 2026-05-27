// products.js
// Manages products CRUD and dynamic category dropdown

const PROD_KEY = "pos_products";
const CAT_KEY = "pos_categories";

function getProducts() {
  return JSON.parse(localStorage.getItem(PROD_KEY) || "[]");
}
function saveProducts(list) {
  localStorage.setItem(PROD_KEY, JSON.stringify(list));
}
function nextProductId() {
  const list = getProducts();
  return list.length ? Math.max(...list.map(p => p.id)) + 1 : 1;
}

function getCategories() {
  return JSON.parse(localStorage.getItem(CAT_KEY) || "[]");
}

function showProductAlert(msg, type="danger", timeout=3000) {
  const el = document.getElementById("productAlert");
  el.innerHTML = `<div class="alert alert-${type}">${msg}</div>`;
  if (timeout) setTimeout(()=> el.innerHTML = "", timeout);
}

function populateCategorySelect() {
  const select = document.getElementById("productCategory");
  const categories = getCategories();
  if (!select) return;
  select.innerHTML = `<option value="">Select category</option>` + categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
}

function escapeHtml(s){ return String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;"); }

function renderProductsGrouped() {
  const container = document.getElementById("productsContainer");
  const categories = getCategories();
  const products = getProducts();
  if (!container) return;
  if (!categories.length) {
    container.innerHTML = `<div class="col-12"><div class="alert alert-info">No categories yet. Add categories first.</div></div>`;
    return;
  }
  container.innerHTML = categories.map(cat => {
    const items = products.filter(p => p.categoryId === cat.id);
    const rows = items.length ? items.map(p => `
      <tr>
        <td>${p.id}</td>
        <td>${escapeHtml(p.name)}</td>
        <td>${p.price.toFixed(2)}</td>
        <td>${p.stock}</td>
        <td>
          <button class="btn btn-sm btn-outline-primary" onclick="editProduct(${p.id})">Edit</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteProduct(${p.id})">Delete</button>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="5" class="text-muted">No products in this category</td></tr>`;

    return `
      <div class="col-md-6">
        <div class="card">
          <div class="card-header d-flex justify-content-between align-items-center">
            <strong>Category: ${escapeHtml(cat.name)}</strong>
            <span class="badge bg-secondary">${items.length} products</span>
          </div>
          <div class="card-body p-0">
            <div class="table-responsive">
              <table class="table table-sm mb-0">
                <thead><tr><th>ID</th><th>Name</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                <tbody>${rows}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function openAddProductModal() {
  document.getElementById("productModalTitle").innerText = "Add Product";
  document.getElementById("productId").value = "";
  document.getElementById("productName").value = "";
  document.getElementById("productPrice").value = "";
  document.getElementById("productStock").value = 0;
  populateCategorySelect();
}

function editProduct(id) {
  const p = getProducts().find(x => x.id === id);
  if (!p) return showProductAlert("Product not found", "warning");
  document.getElementById("productModalTitle").innerText = "Edit Product";
  document.getElementById("productId").value = p.id;
  document.getElementById("productName").value = p.name;
  document.getElementById("productPrice").value = p.price;
  document.getElementById("productStock").value = p.stock;
  populateCategorySelect();
  document.getElementById("productCategory").value = p.categoryId;
  const modal = new bootstrap.Modal(document.getElementById("productModal"));
  modal.show();
}

function deleteProduct(id) {
  if (!confirm("Delete this product?")) return;
  const products = getProducts().filter(p => p.id !== id);
  saveProducts(products);
  renderProductsGrouped();
  showProductAlert("Product deleted", "success", 2000);
  localStorage.setItem("pos_event", JSON.stringify({type:"products_changed", time:Date.now()}));
}

document.getElementById("btnAddProduct")?.addEventListener("click", openAddProductModal);
document.getElementById("btnRefreshCategories")?.addEventListener("click", populateCategorySelect);

document.getElementById("productForm")?.addEventListener("submit", function(e){
  e.preventDefault();
  const id = parseInt(document.getElementById("productId").value || "0");
  const name = document.getElementById("productName").value.trim();
  const categoryId = parseInt(document.getElementById("productCategory").value || "0");
  const price = parseFloat(document.getElementById("productPrice").value || "0");
  const stock = parseInt(document.getElementById("productStock").value || "0");

  if (!name) return showProductAlert("Name is required", "warning");
  if (!categoryId) return showProductAlert("Category is required", "warning");
  if (isNaN(price) || price < 0) return showProductAlert("Price must be >= 0", "warning");
  if (isNaN(stock) || stock < 0) return showProductAlert("Stock must be >= 0", "warning");

  const products = getProducts();
  if (id) {
    const idx = products.findIndex(p => p.id === id);
    if (idx === -1) return showProductAlert("Product not found", "warning");
    products[idx] = { id, name, categoryId, price, stock };
    saveProducts(products);
    showProductAlert("Product updated", "success", 2000);
  } else {
    const newP = { id: nextProductId(), name, categoryId, price, stock };
    products.push(newP);
    saveProducts(products);
    showProductAlert("Product added", "success", 2000);
  }
  const modalEl = document.getElementById("productModal");
  const modal = bootstrap.Modal.getInstance(modalEl);
  modal.hide();
  renderProductsGrouped();
  localStorage.setItem("pos_event", JSON.stringify({type:"products_changed", time:Date.now()}));
});

// Listen for category changes from other tabs
window.addEventListener("storage", (e) => {
  if (e.key === "pos_event") {
    try {
      const ev = JSON.parse(e.newValue);
      if (ev.type === "categories_changed") populateCategorySelect();
      if (ev.type === "products_changed") renderProductsGrouped();
    } catch {}
  }
});

// initial load
populateCategorySelect();
renderProductsGrouped();
