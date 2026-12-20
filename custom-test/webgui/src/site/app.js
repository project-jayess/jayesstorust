const form = document.querySelector("#greeting");
const nameInput = document.querySelector("#name");
const reply = document.querySelector("#reply");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const value = nameInput.value.trim();
  if (!value) {
    reply.textContent = "Enter a name.";
    return;
  }
  try {
    reply.textContent = await window.jayess.request("greet", value);
  } catch (error) {
    reply.textContent = error.message;
  }
});
