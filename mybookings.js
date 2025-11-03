const SUPABASE_URL = "https://kgbzdjepgpddmpvbafia.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtnYnpkamVwZ3BkZG1wdmJhZmlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNzYyMDMsImV4cCI6MjA3NzY1MjIwM30.CZx7qRA85FiNTsa3Zzhguq_Vnd6Rzp4wEpaOlp9vLEs";

const { createClient } = supabase;
const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Session Check & Load Bookings
client.auth.getSession().then(({ data: { session } }) => {
  if (!session) {
    Swal.fire("Error", "Login first to view bookings!", "warning");
    window.location.href = "login.html";
    return;
  }
  loadBookings();
});

// Load User's Bookings
async function loadBookings() {
  try {
    const { data: { user } } = await client.auth.getUser();
    if (!user) throw new Error("User not found");

    const { data, error } = await client
      .from("appointments")
      .select("*")
      .eq("email", user.email)
      .order("created_at", { ascending: false });

    // Hide loading
    document.getElementById("loading").style.display = "none";

    if (error) throw error;

    const list = document.getElementById("bookingsList");
    const noBookings = document.getElementById("noBookings");

    if (data.length === 0) {
      list.innerHTML = "";
      noBookings.classList.remove("d-none");
      return;
    }

    noBookings.classList.add("d-none");
    list.innerHTML = "";

    data.forEach(booking => {
      const card = createBookingCard(booking);
      list.appendChild(card);
    });

  } catch (error) {
    document.getElementById("loading").style.display = "none";
    Swal.fire("Error", error.message || "Failed to load bookings!", "error");
  }
}

// Create Booking Card (with Delete Button)
function createBookingCard(booking) {
  const col = document.createElement("div");
  col.className = "col-md-6 col-lg-4";

  col.innerHTML = `
    <div class="card shadow-sm h-100">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-start mb-2">
          <h6 class="card-title mb-0">
            <i class="fa-solid fa-user-md text-primary me-1"></i>
            ${booking.Dr_name}
          </h6>
          <button class="btn btn-danger btn-sm delete-btn" data-id="${booking.id}">
            <i class="fa-solid fa-trash"></i> Delete
          </button>
        </div>
        <div class="mb-2">
          <small class="text-muted">
            <i class="fa-solid fa-calendar-day text-info me-1"></i>
            ${booking.day}
          </small><br>
          <small class="text-muted">
            <i class="fa-solid fa-clock text-warning me-1"></i>
            ${booking.time}
          </small>
        </div>
        <small class="text-muted">
          Booked on: ${new Date(booking.created_at).toLocaleDateString()}
        </small>
      </div>
    </div>
  `;

  // Add Delete Event Listener
  const deleteBtn = col.querySelector(".delete-btn");
  deleteBtn.addEventListener("click", () => deleteBooking(booking.id));

  return col;
}

// Delete Booking Function
async function deleteBooking(bookingId) {
  const result = await Swal.fire({
    title: "Delete Booking?",
    text: "This action cannot be undone!",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#dc3545",
    cancelButtonColor: "#6c757d",
    confirmButtonText: "<i class='fa fa-trash'></i> Yes, Delete!",
    cancelButtonText: "<i class='fa fa-times'></i> Cancel"
  });

  if (!result.isConfirmed) return;

  try {
    const { data: { user } } = await client.auth.getUser();
    const { error } = await client
      .from("appointments")
      .delete()
      .eq("id", bookingId)
      .eq("email", user.email);  // RLS safe: Only own booking

    if (error) throw error;

    Swal.fire("Deleted!", "Booking removed successfully.", "success");
    loadBookings();  // Reload list

  } catch (error) {
    Swal.fire("Error", error.message || "Failed to delete booking!", "error");
  }
}