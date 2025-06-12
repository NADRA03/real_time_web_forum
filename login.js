import { showToast } from "/posts.js";

export function setupSignupForm() {
    const form = document.querySelector('form[action="/api/signup"]');
  
    if (!form) return;
  
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
  
      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
  
      try {
        const res = await fetch("/api/signup", {
          method: "POST",
          body: new URLSearchParams(payload), 
        });
  
        if (!res.ok) {
          const errorText = await res.text();
          showToast(errorText);
          return;
        }
  
        window.location.href = "/";
      } catch (err) {
        console.error("Signup failed:", err);
        showToast("An error occurred during signup.");
      }
    });
  }

  export function setupLoginForm() {
    const form = document.querySelector('form[action="/api/login"]');
    if (!form) return;
  
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
  
      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
  
      try {
        const res = await fetch("/api/login", {
          method: "POST",
          body: new URLSearchParams(payload), 
        });
  
        if (!res.ok) {
          const errorText = await res.text();
          showToast(errorText); 
          return;
        }
  
        window.location.href = "/";
      } catch (err) {
        console.error("Login failed:", err);
        showToast("An unexpected error occurred during login.");
      }
    });
  }