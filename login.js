// login.js

const SUPABASE_URL = "https://kgbzdjepgpddmpvbafia.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtnYnpkamVwZ3BkZG1wdmJhZmlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNzYyMDMsImV4cCI6MjA3NzY1MjIwM30.CZx7qRA85FiNTsa3Zzhguq_Vnd6Rzp4wEpaOlp9vLEs";

// CORRECT: Use createClient from global supabase
const { createClient } = supabase;  // supabase CDN se aaya hai
const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Check if already logged in
const checkIfLoggedIn = async () => {
  const { data } = await client.auth.getSession();
  if (data.session) {
    window.location.href = "index.html";
  }
};

// Login function
const loginUser = async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!email || !password) {
    Swal.fire("Error", "Both fields required!", "error");
    return;
  }

  const { data, error } = await client.auth.signInWithPassword({ email, password });

  if (error) {
    Swal.fire("Login Failed", error.message, "error");
  } else {
    Swal.fire({
      icon: "success",
      title: "Login Success!",
      timer: 1200,
      showConfirmButton: false
    }).then(() => {
      window.location.href = "index.html";
    });
  }
};

// DOM Load hone ke baad sab chalao
document.addEventListener("DOMContentLoaded", () => {
  // Already logged in?
  checkIfLoggedIn();

  // Login button
  const loginBtn = document.getElementById("loginbtn");
  if (loginBtn) {
    loginBtn.addEventListener("click", (e) => {
      e.preventDefault(); // Form reload rokne ke liye
      loginUser();
    });
  }
});