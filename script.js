document.getElementById("copy-btn").onclick = () => {
	navigator.clipboard.writeText(document.getElementById("cmd").innerText);
};

const builderLink = document.createElement("a");
builderLink.href = "./builder.html";
builderLink.textContent = "Open visual builder";
builderLink.setAttribute(
	"aria-label",
	"Open the Mini Interactions visual flow builder",
);
builderLink.style.cssText = [
	"position:fixed",
	"right:20px",
	"bottom:20px",
	"z-index:50",
	"display:inline-flex",
	"align-items:center",
	"justify-content:center",
	"padding:12px 18px",
	"border-radius:999px",
	"background:#7d6153",
	"color:#fff",
	"font:600 13px Inter,system-ui,sans-serif",
	"text-decoration:none",
	"box-shadow:0 14px 32px rgba(57,35,23,.22)",
	"transition:transform .18s ease,box-shadow .18s ease",
].join(";");
builderLink.addEventListener("mouseenter", () => {
	builderLink.style.transform = "translateY(-2px)";
	builderLink.style.boxShadow = "0 18px 38px rgba(57,35,23,.28)";
});
builderLink.addEventListener("mouseleave", () => {
	builderLink.style.transform = "translateY(0)";
	builderLink.style.boxShadow = "0 14px 32px rgba(57,35,23,.22)";
});
document.body.append(builderLink);
