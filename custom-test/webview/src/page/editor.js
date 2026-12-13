const ready = getComputedStyle(document.body).backgroundColor === "rgb(237, 245, 255)";
document.querySelector("button").disabled = !ready;
document.querySelector("#status").textContent = ready ? "Ready to submit" : "Style could not load";
