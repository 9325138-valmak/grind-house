// Opens the AI assistant from the site's own "Order Ahead" and "Order Online" buttons.
document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-open-chat]");
  if (!trigger) return;
  const chat = document.querySelector("aiconnect-chat");
  if (chat && typeof chat.show === "function") {
    event.preventDefault();
    chat.show();
  } else {
    // The chat script did not load: fall back to calling the cafe.
    event.preventDefault();
    window.location.href = "contact.html";
  }
});
