const sessionUser = (() => {
  try { return JSON.parse(sessionStorage.getItem("maison-sillage-user")); }
  catch { return null; }
})();

if (document.body.dataset.requiresAuth === "true" && !sessionUser) {
  location.href = "login.html?next=loggedin.html";
}

if (sessionUser) {
  const displayName = `${sessionUser.firstName}`;
  const accountName = document.getElementById("accountName");
  const welcomeName = document.getElementById("welcomeName");
  if (accountName) accountName.textContent = `Hello, ${displayName}`;
  if (welcomeName) welcomeName.textContent = `, ${displayName}`;
}

document.getElementById("logoutButton")?.addEventListener("click", () => {
  sessionStorage.removeItem("maison-sillage-user");
  location.href = "index.html";
});
