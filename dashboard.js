const SUPABASE_URL = "https://kgbzdjepgpddmpvbafia.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtnYnpkamVwZ3BkZG1wdmJhZmlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNzYyMDMsImV4cCI6MjA3NzY1MjIwM30.CZx7qRA85FiNTsa3Zzhguq_Vnd6Rzp4wEpaOlp9vLEs";

const { createClient } = supabase;
const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ✅ Session Check
client.auth.getSession().then(({ data: { session } }) => {
  if (!session) {
    Swal.fire("Error", "Login first to access dashboard!", "warning");
    window.location.href = "login.html";
  } else {
    // ✅ Session details ko localStorage mein save kar do (email + basic info)
    localStorage.setItem("userSession", JSON.stringify({
      email: session.user.email,
      userId: session.user.id,
      accessToken: session.access_token, // Security ke liye optional, but agar chahiye to
      createdAt: new Date().toISOString()
    }));
  }
});

const doctorTables = {
  dil: "dil_doctor",
  ankh: "eyes_doctor",
  haddi: "bones_doctor",
};

// ✅ Load doctors when page loads
loadDoctors();

async function loadDoctors() {
  for (const [key, table] of Object.entries(doctorTables)) {
    const { data, error } = await client.from(table).select("id, name, day, time");
    if (error) {
      console.error(`Error loading ${table}:`, error);
      continue;
    }

    const docSelect = document.getElementById(`${key}DoctorSelect`);
    const daySelect = document.getElementById(`${key}DaySelect`);
    const timeSelect = document.getElementById(`${key}TimeSelect`);

    // Clear existing options except first
    docSelect.innerHTML = `<option value="">Select Doctor</option>`;

    data.forEach(doc => {
      const opt = document.createElement("option");
      opt.value = doc.id;
      opt.textContent = doc.name;
      opt.dataset.days = JSON.stringify(doc.day || []);
      opt.dataset.times = JSON.stringify(doc.time || []);
      docSelect.appendChild(opt);
    });

    // Doctor change event
    docSelect.addEventListener("change", () => {
      const selected = docSelect.selectedOptions[0];
      const days = JSON.parse(selected?.dataset.days || "[]");
      const times = JSON.parse(selected?.dataset.times || "[]");

      // Reset
      daySelect.innerHTML = `<option value="">Select Day</option>`;
      timeSelect.innerHTML = `<option value="">Select Time</option>`;
      daySelect.disabled = true;
      timeSelect.disabled = true;

      // Populate day
      if (days.length > 0) {
        days.forEach(d => {
          const opt = document.createElement("option");
          opt.value = d;
          opt.textContent = d;
          daySelect.appendChild(opt);
        });
        daySelect.disabled = false;
      }

      // Store time options (assuming times match days 1:1, ya simple all times)
      daySelect.dataset.times = JSON.stringify(times);
    });

    // Day change event
    daySelect.addEventListener("change", () => {
      const times = JSON.parse(daySelect.dataset.times || "[]");
      timeSelect.innerHTML = `<option value="">Select Time</option>`;
      timeSelect.disabled = true;

      if (times.length > 0) {
        times.forEach(t => {
          if (t) { // Skip empty times
            const opt = document.createElement("option");
            opt.value = t;
            opt.textContent = t;
            timeSelect.appendChild(opt);
          }
        });
        timeSelect.disabled = false;
      }
    });
  }
}

// ✅ Book Appointment
document.getElementById("btnBook").addEventListener("click", async () => {
  let selected = null;
  let dept = null;

  for (const [key, table] of Object.entries(doctorTables)) {
    const doc = document.getElementById(`${key}DoctorSelect`).value;
    const day = document.getElementById(`${key}DaySelect`).value;
    const time = document.getElementById(`${key}TimeSelect`).value;

    if (doc && day && time) {
      selected = { table, doc, day, time };
      dept = key;
      break; // Only one appointment at a time
    }
  }

  if (!selected) {
    return Swal.fire("Error", "Please select doctor, day, and time!", "error");
  }

  try {
    // 1. Get Doctor Name
    const { data: doctor, error: docError } = await client
      .from(selected.table)
      .select("name")
      .eq("id", selected.doc)
      .single();

    if (docError) throw new Error(docError.message);

    // 2. Get Current User Email (Supabase Auth se, aur localStorage check bhi)
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError || !user) throw new Error("User not logged in. Please login again.");

    const userEmail = user.email;
    if (!userEmail) throw new Error("User email not found.");

    // ✅ Booking details ko localStorage mein temporarily save kar do (confirmation ke liye)
    const bookingDetails = {
      doctorName: doctor.name,
      day: selected.day,
      time: selected.time,
      userEmail: userEmail,
      department: dept.toUpperCase(),
      bookedAt: new Date().toISOString()
    };
    localStorage.setItem("lastBooking", JSON.stringify(bookingDetails));

    // 3. Insert Appointment (Table ke exact column names se)
    const { error: insertError } = await client.from("appointments").insert({
      Dr_name: doctor.name,        // ← Table column
      email: userEmail,            // ← Table column
      day: selected.day,           // ← Table column (json, string store ho jayega)
      time: selected.time,         // ← Table column (json, string store ho jayega)
      created_at: new Date().toISOString(),
    });

    if (insertError) throw new Error(insertError.message);

    // Success
    Swal.fire({
      icon: "success",
      title: "Booked!",
      html: `Appointment with <strong>${doctor.name}</strong><br>
             on <strong>${selected.day}</strong> at <strong>${selected.time}</strong><br>
             Email: <strong>${userEmail}</strong>`,
      timer: 4000,
    });

    // Optional: Reset all selects
    document.querySelectorAll("select").forEach(s => s.selectedIndex = 0);

    // ✅ LocalStorage se last booking ko console mein dikhao (debug ke liye)
    console.log("Last Booking Saved in localStorage:", bookingDetails);

  } catch (error) {
    console.error("Booking Error:", error);
    Swal.fire("Error", error.message, "error");
  }
});

// ✅ Logout
document.getElementById("btnLogout").addEventListener("click", async () => {
  await client.auth.signOut();
  
  // ✅ Logout par localStorage clear kar do
  localStorage.removeItem("userSession");
  localStorage.removeItem("lastBooking");
  
  Swal.fire("Logged out", "You have been logged out.", "info");
  window.location.href = "login.html";
});