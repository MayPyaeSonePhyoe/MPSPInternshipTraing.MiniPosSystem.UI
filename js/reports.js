// reports.js
// Daily and monthly reports based on sales in localStorage

const SALES_KEY = "pos_sales";

function getSales() { return JSON.parse(localStorage.getItem(SALES_KEY) || "[]"); }

function loadDailyReport() {
  const date = document.getElementById("reportDate").value;
  if (!date) return alert("Select a date");
  const sales = getSales().filter(s => new Date(s.date).toISOString().split("T")[0] === date);
  const totalRevenue = sales.reduce((s,x)=>s + x.totalAmount, 0);
  const totalItems = sales.reduce((s,x)=> s + x.items.reduce((a,i)=>a + i.quantity,0), 0);
  const html = `
    <div class="card">
      <div class="card-body">
        <h5>Report for ${date}</h5>
        <p><strong>Total Revenue:</strong> ${totalRevenue.toFixed(2)}</p>
        <p><strong>Total Items Sold:</strong> ${totalItems}</p>
        <p><strong>Total Transactions:</strong> ${sales.length}</p>
        <h6>Sales</h6>
        ${sales.length ? sales.map(s => `
          <div class="border rounded p-2 mb-2">
            <div><strong>Sale ID:</strong> ${s.saleId} <small class="text-muted">(${new Date(s.date).toLocaleString()})</small></div>
            <div>${s.items.map(it => `${escapeHtml(it.productName)} x${it.quantity} @ ${it.price.toFixed(2)} = ${it.subtotal.toFixed(2)}`).join("<br>")}</div>
            <div class="mt-1"><strong>Total:</strong> ${s.totalAmount.toFixed(2)}</div>
          </div>
        `).join("") : `<div class="text-muted">No sales for this date</div>`}
      </div>
    </div>
  `;
  document.getElementById("dailyReportResult").innerHTML = html;
}

function loadMonthlyReport() {
  const month = parseInt(document.getElementById("reportMonth").value || "0");
  const year = parseInt(document.getElementById("reportYear").value || "0");
  if (!month || !year) return alert("Select month and year");
  const sales = getSales().filter(s => {
    const d = new Date(s.date);
    return d.getMonth() + 1 === month && d.getFullYear() === year;
  });
  const totalRevenue = sales.reduce((s,x)=>s + x.totalAmount, 0);
  const totalItems = sales.reduce((s,x)=> s + x.items.reduce((a,i)=>a + i.quantity,0), 0);
  const transactions = sales.length;
  const html = `
    <div class="card">
      <div class="card-body">
        <h5>Report for ${month}/${year}</h5>
        <p><strong>Monthly Total Revenue:</strong> ${totalRevenue.toFixed(2)}</p>
        <p><strong>Total Products Sold:</strong> ${totalItems}</p>
        <p><strong>Total Transactions:</strong> ${transactions}</p>
        <h6>Sales</h6>
        ${sales.length ? sales.map(s => `
          <div class="border rounded p-2 mb-2">
            <div><strong>Sale ID:</strong> ${s.saleId} <small class="text-muted">(${new Date(s.date).toLocaleString()})</small></div>
            <div>${s.items.map(it => `${escapeHtml(it.productName)} x${it.quantity} = ${it.subtotal.toFixed(2)}`).join("<br>")}</div>
            <div class="mt-1"><strong>Total:</strong> ${s.totalAmount.toFixed(2)}</div>
          </div>
        `).join("") : `<div class="text-muted">No sales for this month</div>`}
      </div>
    </div>
  `;
  document.getElementById("monthlyReportResult").innerHTML = html;
}

function escapeHtml(s){ return String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;"); }

document.getElementById("btnLoadDaily")?.addEventListener("click", loadDailyReport);
document.getElementById("btnLoadMonthly")?.addEventListener("click", loadMonthlyReport);

// If reports page loaded from dashboard, set default date/year
document.addEventListener("DOMContentLoaded", () => {
  const today = new Date().toISOString().split("T")[0];
  const dateInput = document.getElementById("reportDate");
  if (dateInput) dateInput.value = today;
  const yearInput = document.getElementById("reportYear");
  if (yearInput) yearInput.value = new Date().getFullYear();
});
