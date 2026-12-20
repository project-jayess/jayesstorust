const nameInput = document.querySelector("#name");
const reply = document.querySelector("#reply");
document.querySelector("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    reply.textContent = await window.jayess.request("greet", nameInput.value);
  } catch (error) {
    reply.textContent = error.message;
  }
});
