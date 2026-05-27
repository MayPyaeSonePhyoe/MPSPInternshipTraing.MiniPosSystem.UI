async function loadDashboard() {
    try {
        const products = await apiRequest("/product");
        const categories = await apiRequest("/category");
        const sales = await apiRequest("/sale");
        const today = new Date().toISOString().split("T")[0];
        const daily = await apiRequest(`/report/daily?date=${today}`);
        const monthly = await apiRequest(`/report/monthly?month=${new Date().getMonth()+1}&year=${new Date().getFullYear()}`);

        document.getElementById("totalProducts").innerText = `Products: ${products.length}`;
        document.getElementById("totalCategories").innerText = `Categories: ${categories.length}`;
        document.getElementById("totalSales").innerText = `Sales: ${sales.length}`;
        document.getElementById("dailyRevenue").innerText = `Daily Revenue: ${daily.totalRevenue}`;
        document.getElementById("monthlyRevenue").innerText = `Monthly Revenue: ${monthly.totalRevenue}`;
    } catch (err) {
        alert(err.message);
    }
}
loadDashboard();
