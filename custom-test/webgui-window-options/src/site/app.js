const controls = window.jayess.controls;
const title = document.querySelector("#title");
const caption = document.querySelector("#caption");

title.addEventListener("pointerdown", (event) => {
  if (event.button === 0) controls.drag();
});
caption.addEventListener("input", () => { title.textContent = caption.value; });
document.querySelector("#minimize").addEventListener("click", controls.minimize);
document.querySelector("#maximize").addEventListener("click", controls.toggleMaximize);
document.querySelector("#close").addEventListener("click", controls.close);
