/* LEONE · Boîte à Jeux : ouvre les règles (bouton « ? » ou « 📖 Règles ») sans script en ligne. */
document.addEventListener("click", (e) => {
  const b = e.target.closest(".regles, [data-regles]");
  const d = document.getElementById("dlg");
  if (b && d && d.showModal) d.showModal();
});
