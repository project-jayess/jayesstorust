const form = document.querySelector("form");
const nameInput = document.querySelector("#name");
const reply = document.querySelector("#reply");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    reply.textContent = "Enter your name.";
    return;
  }

  try {
    reply.textContent = await window.jayess.request("greet", name);
  } catch (error) {
    reply.textContent = `Request failed. ${error.message}`;
  }
});
