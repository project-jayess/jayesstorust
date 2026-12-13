const preview = document.querySelector("#preview");
document.querySelector("#toggle").addEventListener("click", () => {
  const enabled = preview.dataset.enabled !== "true";
  preview.dataset.enabled = String(enabled);
  preview.textContent = enabled ? "Preview is on" : "Preview is off";
});

window.verifyForm = () => {
  document.querySelector("#toggle").click();
  if (preview.textContent !== "Preview is on" || getComputedStyle(preview).backgroundColor !== "rgb(207, 233, 229)") {
    location.href = "result.html?check=form-failed";
    return;
  }
  document.querySelector("#name").value = "Jayess";
  document.querySelector("#sample").requestSubmit();
};
