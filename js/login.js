document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  const loginForm = document.getElementById("loginForm");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const loginError = document.getElementById("loginError");

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    if (username === "" || password === "") {
      loginError.textContent = "Username dan password harus diisi.";
      loginError.classList.remove("hidden");
      return;
    }

    // contoh login dummy
    if (username === "admin" && password === "123") {
      localStorage.setItem("isLogin", "true");
      window.location.href = "dashboard.html";
    } else {
      loginError.textContent = "Username atau password salah.";
      loginError.classList.remove("hidden");
    }
    
  });
});