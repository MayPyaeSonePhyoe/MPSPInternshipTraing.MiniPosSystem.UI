document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        const username = document.getElementById("username").value;
        const password = document.getElementById("password").value;

        const data = await apiRequest("/user/login", "POST", { username, password }, false);
        localStorage.setItem("token", data.token);
        window.location.href = "dashboard.html";
    } catch (err) {
        document.getElementById("alert").innerText = err.message;
    }
});
