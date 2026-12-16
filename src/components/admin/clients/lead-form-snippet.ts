import { HONEYPOT_FIELD } from "@/lib/validation/lead";

/** A working form for a client's website, to paste and style. */
export function leadFormSnippet(endpoint: string) {
  return `<form id="lead-form">
  <label>Name <input name="name" required></label>
  <label>Phone <input name="phone" type="tel" required></label>
  <label>Email <input name="email" type="email"></label>
  <label>I'm interested in <input name="interest"></label>
  <label>Message <textarea name="message"></textarea></label>
  <!-- Catches bots. Keep it hidden and empty. -->
  <input name="${HONEYPOT_FIELD}" tabindex="-1" autocomplete="off"
    aria-hidden="true" style="position:absolute;left:-9999px">
  <button>Send</button>
  <p role="status"></p>
</form>
<script>
  const form = document.getElementById("lead-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = form.querySelector("[role=status]");
    const lead = Object.fromEntries(new FormData(form));
    const url = new URLSearchParams(location.search);
    for (const key of ["utm_source", "utm_medium", "utm_campaign"]) {
      if (url.get(key)) lead[key] = url.get(key);
    }
    lead.page = location.pathname;
    try {
      const response = await fetch("${endpoint}", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead),
      });
      const result = await response.json();
      status.textContent = result.ok
        ? "Thank you. We'll be in touch soon."
        : result.message;
      if (result.ok) form.reset();
    } catch {
      status.textContent = "That didn't send. Please try again.";
    }
  });
</script>`;
}
