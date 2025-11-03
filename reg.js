const SUPABASE_URL = "https://kgbzdjepgpddmpvbafia.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtnYnpkamVwZ3BkZG1wdmJhZmlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNzYyMDMsImV4cCI6MjA3NzY1MjIwM30.CZx7qRA85FiNTsa3Zzhguq_Vnd6Rzp4wEpaOlp9vLEs";

const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
console.log(supabaseClient);

async function signUpUser(email, password) {
  if (!email || !password) {
    Swal.fire("Error", "Both email and password are required!", "error");
    return;
  }

  try {
    const { data, error } = await supabaseClient.auth.signUp({ email, password });

    if (error) {
      Swal.fire("Registration Failed", error.message, "error");
    } else {
      // 🔹 Logout immediately after registration
      await supabaseClient.auth.signOut();

      Swal.fire({
        icon: "success",
        title: "Account Created!",
        text: "Please login to continue",
        timer: 1500,
        showConfirmButton: false
      }).then(() => {
        window.location.href = "login.html";
      });
    }
  } catch (err) {
    console.error("Unexpected Error:", err);
    Swal.fire("Error", "Something went wrong!", "error");
  }
}

document.getElementById("regbtn").addEventListener("click", () => {
  const email = document.getElementById("regemail").value.trim();
  const password = document.getElementById("regpass").value.trim();
  signUpUser(email, password);
});
