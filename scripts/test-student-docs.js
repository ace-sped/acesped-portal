const fs = require("fs");
const path = require("path");

(async () => {
  const sample = path.join(process.cwd(), "public", "uploads", "students", "test-doc.txt");
  fs.mkdirSync(path.dirname(sample), { recursive: true });
  fs.writeFileSync(sample, "ACE-SPED test document content");

  const login = await fetch("http://localhost:3000/api/students/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ matricNumber: "ACE/TEST/2026/0001", password: "student123" }),
  });
  const loginBody = await login.json();
  const setCookie = typeof login.headers.getSetCookie === "function" ? login.headers.getSetCookie() : [];
  const cookie = setCookie.map((c) => c.split(";")[0]).join("; ");
  console.log("login", login.status, loginBody.success, "cookie?", Boolean(cookie));

  const form = new FormData();
  form.append("file", new Blob(["hello student document"], { type: "text/plain" }), "sample-doc.txt");
  form.append("type", "OTHER");
  form.append("description", "Sample Document");

  const upload = await fetch("http://localhost:3000/api/students/documents", {
    method: "POST",
    headers: cookie ? { Cookie: cookie } : {},
    body: form,
  });
  const uploadBody = await upload.json();
  console.log("upload", upload.status, JSON.stringify(uploadBody));

  if (uploadBody?.document?.id) {
    const view = await fetch(`http://localhost:3000/api/students/documents/${uploadBody.document.id}`, {
      headers: cookie ? { Cookie: cookie } : {},
    });
    const download = await fetch(`http://localhost:3000/api/students/documents/${uploadBody.document.id}?download=1`, {
      headers: cookie ? { Cookie: cookie } : {},
    });
    console.log("view", view.status, view.headers.get("content-type"), view.headers.get("content-disposition"));
    console.log("download", download.status, download.headers.get("content-disposition"));
    console.log("view text", await view.text());
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
