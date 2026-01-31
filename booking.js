// async function payNow(doctorId, doctorName, amount) {

//   const pname = document.getElementById("pname").value.trim();
//   const age = document.getElementById("age").value;
//   const gender = document.getElementById("gender").value;
//   const symptoms = document.getElementById("symptoms").value.trim();
//   const appointmentDate = document.getElementById("appointmentDate").value;

//   if (!pname || !age || !gender || !symptoms || !appointmentDate) {
//     alert("❌ Please fill all patient details before payment");
//     return;
//   }

//   // save booking temporarily
//   localStorage.setItem("pendingBooking", JSON.stringify({
//     doctorId,
//     doctorName,
//     amount,
//     patientName: pname,
//     age,
//     gender,
//     symptoms,
//     appointmentDate
//   }));

//   try {
//     const res = await fetch(
//       "http://localhost:4242/create-checkout-session",
//       {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ doctorName, amount })
//       }
//     );

//     const data = await res.json();

//     if (!data.id) {
//       alert("❌ Stripe session failed");
//       return;
//     }

//     await stripe.redirectToCheckout({ sessionId: data.id });

//   } catch (err) {
//     console.error(err);
//     alert("❌ Payment failed. Try again.");
//   }
// }
