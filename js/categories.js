// categories.js
// Manages categories CRUD in localStorage

const CAT_KEY = "pos_categories";
const PROD_KEY = "pos_products";

function getCategories() {
  return JSON.parse(localStorage.getItem(CAT_KEY) || "[]");
}
function saveCategories(list) {
  localStorage.setItem(CAT_KEY, JSON.stringify(list));
}
function nextCategoryId() {
  const list = getCategories();
  return list.length ? Math.max(...list.map(c => c.id)) + 1 : 1;
}

function showAlert(message, type = "danger", timeout = 3000) {
  const placeholder = document.getElementById("alertPlaceholder");
  placeholder.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
  if (timeout) setTimeout(()=> placeholder.innerHTML = "", timeout);
}

function renderCategoriesTable() {
  const tbody = document.querySelector("#categoriesTable tbody");
  const categories = getCategories();
  tbody.innerHTML = categories.map(c => `
    <tr>
      <td>${c.id}</td>
      <td>${escapeHtml(c.name)}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary" onclick="editCategory(${c.id})">Edit</button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteCategory(${c.id})">Delete</button>
      </td>
    </tr>
  `).join("");
}

// Escape helper
function escapeHtml(s){ return String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;"); }

function openAddCategoryModal() {
  document.getElementById("categoryModalTitle").innerText = "Add Category";
  document.getElementById("categoryId").value = "";
  document.getElementById("categoryName").value = "";
}

function editCategory(id) {
  const cat = getCategories().find(c => c.id === id);
  if (!cat) return showAlert("Category not found", "warning");
  document.getElementById("categoryModalTitle").innerText = "Edit Category";
  document.getElementById("categoryId").value = cat.id;
  document.getElementById("categoryName").value = cat.name;
  const modal = new bootstrap.Modal(document.getElementById("categoryModal"));
  modal.show();
}

async function deleteCategory(id) {
  if (!confirm("Delete this category?")) return;
  // Business rule: cannot delete if products exist under category
  const products = JSON.parse(localStorage.getItem(PROD_KEY) || "[]");
  const hasProducts = products.some(p => p.categoryId === id);
  if (hasProducts) {
    showAlert("There are still products in this category, the category can't be deleted!", "danger", 5000);
    return;
  }
  const categories = getCategories().filter(c => c.id !== id);
  saveCategories(categories);
  renderCategoriesTable();
  showAlert("Category deleted", "success", 2000);
  // notify products page via storage event (if open in other tab)
  localStorage.setItem("pos_event", JSON.stringify({type:"categories_changed", time:Date.now()}));
}

document.getElementById("btnAddCategory")?.addEventListener("click", openAddCategoryModal);

document.getElementById("categoryForm")?.addEventListener("submit", function(e){
  e.preventDefault();
  const id = parseInt(document.getElementById("categoryId").value || "0");
  const name = document.getElementById("categoryName").value.trim();
  if (!name) return showAlert("Name is required", "warning");
  const categories = getCategories();
  if (id) {
    // update
    const idx = categories.findIndex(c => c.id === id);
    if (idx === -1) return showAlert("Category not found", "warning");
    categories[idx].name = name;
    saveCategories(categories);
    showAlert("Category updated", "success", 2000);
  } else {
    // create
    const newCat = { id: nextCategoryId(), name };
    categories.push(newCat);
    saveCategories(categories);
    showAlert("Category added", "success", 2000);
  }
  const modalEl = document.getElementById("categoryModal");
  const modal = bootstrap.Modal.getInstance(modalEl);
  modal.hide();
  renderCategoriesTable();
  localStorage.setItem("pos_event", JSON.stringify({type:"categories_changed", time:Date.now()}));
});

window.addEventListener("storage", (e) => {
  if (e.key === "pos_event") {
    try {
      const ev = JSON.parse(e.newValue);
      if (ev.type === "categories_changed") renderCategoriesTable();
    } catch {}
  }
});

// initial render
renderCategoriesTable();
