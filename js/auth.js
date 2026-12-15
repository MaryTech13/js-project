const usersKey = "maison-sillage-users";
const currentUserKey = "maison-sillage-user";
const errorMessage = document.getElementById("authError");

function readUsers() {
  try { return JSON.parse(localStorage.getItem(usersKey)) || {}; }
  catch { return {}; }
}

function setError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function clearError() {
  errorMessage.textContent = "";
  errorMessage.hidden = true;
}

function toBase64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" }, key, 256);
}

function bytesFromBase64(value) {
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

const registeredMessage = document.getElementById("registeredMessage");
if (registeredMessage && new URLSearchParams(location.search).has("registered")) {
  registeredMessage.hidden = false;
}

document.getElementById("registerForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  clearError();
  const firstName = document.getElementById("firstName").value.trim();
  const lastName = document.getElementById("lastName").value.trim();
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (!firstName || !lastName || !email || !password) return setError("Please complete every field.");
  if (password.length < 8) return setError("Use a password with at least 8 characters.");
  if (password !== confirmPassword) return setError("The passwords do not match.");

  try {
    const users = readUsers();
    if (users[email]) return setError("An account with this email already exists. Please log in.");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await hashPassword(password, salt);
    users[email] = { firstName, lastName, salt: toBase64(salt), passwordHash: toBase64(hash) };
    localStorage.setItem(usersKey, JSON.stringify(users));
    location.href = "login.html?registered=1";
  } catch {
    setError("Could not create the demo account in this browser. Try the local server.");
  }
});

document.getElementById("loginForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  clearError();
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value;
  const user = readUsers()[email];

  if (!user || !password) return setError("Check your email and password, then try again.");
  try {
    const hash = await hashPassword(password, bytesFromBase64(user.salt));
    if (toBase64(hash) !== user.passwordHash) return setError("Check your email and password, then try again.");
    sessionStorage.setItem(currentUserKey, JSON.stringify({ email, firstName: user.firstName, lastName: user.lastName }));
    const requestedPage = new URLSearchParams(location.search).get("next");
    location.href = requestedPage === "index.html" ? "index.html" : "loggedin.html";
  } catch {
    setError("Could not sign in in this browser. Try the local server.");
  }
});
