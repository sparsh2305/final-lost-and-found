/* app.js - updated: global theme + safe DOMContentLoaded + admin hooks */
(function () {
  const $ = s => document.querySelector(s);

  // ----------------- GLOBAL THEME SYSTEM -----------------
  document.addEventListener("DOMContentLoaded", () => {
    const html = document.documentElement;
    const themeToggle = document.getElementById("themeToggle");
    const themeIcon = document.getElementById("themeIcon");

    // run only on pages that have theme button
    if (themeToggle && themeIcon) {
      const saved = localStorage.getItem("lf-theme");
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

      function applyTheme(name) {
        if (name === "dark") {
          html.classList.add("dark");

          document.body.classList.remove(
            "bg-gradient-to-br",
            "from-slate-900",
            "to-slate-800"
          );
          document.body.classList.add(
            "bg-gradient-to-br",
            "from-slate-950",
            "to-slate-900"
          );

          themeIcon.textContent = "☀️";
          themeToggle.title = "Switch to light";
        } else {
          html.classList.remove("dark");

          document.body.classList.remove(
            "bg-gradient-to-br",
            "from-slate-950",
            "to-slate-900"
          );
          document.body.classList.add(
            "bg-gradient-to-br",
            "from-slate-900",
            "to-slate-800"
          );

          themeIcon.textContent = "🌙";
          themeToggle.title = "Switch to dark";
        }
      }

      const initial = saved || (prefersDark ? "dark" : "light");
      applyTheme(initial);

      themeToggle.addEventListener("click", () => {
        const next = html.classList.contains("dark") ? "light" : "dark";
        localStorage.setItem("lf-theme", next);
        applyTheme(next);
      });
    }
  });

  // ----------------- PAGE LOGIC -----------------
  document.addEventListener("DOMContentLoaded", () => {
    const isLogin = !!document.getElementById("loginForm");
    const isSignup = !!document.getElementById("signupForm");
    const isDashboard = !!document.getElementById("itemForm");

    // ---------- LOGIN ----------
    if (isLogin) {
      const form = $("#loginForm");
      const msg = $("#msg");

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const u = $("#username").value.trim();
        const p = $("#password").value.trim();
        const users = LF.readUsers();
        const found = users.find((x) => x.user === u && x.pass === p);
        if (!found) {
          msg.textContent = "Invalid credentials";
          msg.className = "text-red-400 text-center";
          return;
        }
        LF.setSession({ user: found.user, role: found.role || "user" });
        LF.log("login", { user: found.user });
        msg.textContent = "Login successful — redirecting...";
        msg.className = "text-green-400 text-center";
        setTimeout(() => (window.location.href = "dashboard.html"), 600);
      });
    }

    // ---------- DASHBOARD ----------
    if (isDashboard) {
      const session = LF.getSession();
      const currentUser = session ? session.user : null;
      const currentRole = session ? session.role : null;

      const userStatus = $("#userStatus");
      const logoutBtn = $("#logoutBtn");

      const list = $("#list");
      const empty = $("#empty");
      const search = $("#search");
      const filterType = $("#filterType");

      const itemForm = $("#itemForm");
      const typeInput = $("#type");
      const lostBtn = $("#lostBtn");
      const foundBtn = $("#foundBtn");

      const adminArea = $("#adminArea");
      const openBin = $("#openBin");
      const binModal = $("#binModal");
      const binList = $("#binList");
      const closeBin = $("#closeBin");

      const formMsg = $("#formMsg");

      userStatus.textContent = currentUser
        ? `Signed in as ${currentUser} (${currentRole})`
        : "Viewing as guest (read-only)";

      if (currentRole === "admin") adminArea.classList.remove("hidden");

      logoutBtn.onclick = () => {
        LF.clearSession();
        window.location.href = "login.html";
      };

      function setType(t) {
        typeInput.value = t;
        lostBtn.style.opacity = t === "lost" ? "1" : "0.6";
        foundBtn.style.opacity = t === "found" ? "1" : "0.6";
      }
      lostBtn.onclick = () => setType("lost");
      foundBtn.onclick = () => setType("found");
      setType("lost");

      function render() {
        const raw = LF.readItems().filter((i) => !i.deleted);
        const q = (search.value || "").toLowerCase();
        let visible = raw.slice().reverse();
        if (filterType.value)
          visible = visible.filter((i) => i.type === filterType.value);
        if (q)
          visible = visible.filter(
            (i) =>
              (i.title || "").toLowerCase().includes(q) ||
              (i.location || "").toLowerCase().includes(q)
          );

        list.innerHTML = "";
        if (!visible.length) {
          empty.classList.remove("hidden");
          return;
        }
        empty.classList.add("hidden");

        visible.forEach((item) => {
          const card = document.createElement("div");
          card.className =
            "bg-white/5 p-4 rounded-xl border border-white/10 flex gap-4";
          card.innerHTML = `
            <div class="w-20 h-20 bg-slate-700 rounded overflow-hidden">
              <img src="${item.photo || "https://via.placeholder.com/160"}" class="w-full h-full object-cover"/>
            </div>
            <div class="flex-1">
              <div class="font-semibold">${item.type.toUpperCase()}: ${
            item.title
          }</div>
              <div class="text-sm text-slate-300 mt-1">📍 ${
                item.location
              } • ${item.date}</div>
              <p class="text-sm text-slate-200 mt-3">${item.description}</p>
              <div class="mt-3 flex gap-2">
                <button class="px-3 py-1 bg-white/10 rounded viewBtn">View</button>
                <button class="px-3 py-1 bg-green-600/20 rounded markBtn">${
                  item.resolved ? "Unresolve" : "Mark Found"
                }</button>
                <button class="px-3 py-1 bg-yellow-600/20 rounded moveBtn">Move to Bin</button>
                <button class="px-3 py-1 bg-red-600/20 rounded permBtn ${
                  currentRole === "admin" ? "" : "hidden"
                }">Delete</button>
              </div>
            </div>
          `;
          list.appendChild(card);

          card.querySelector(".viewBtn").onclick = () => {
            alert(
              `${item.title}\n\n${item.description}\n\nLocation: ${
                item.location
              }\nContact: ${item.contact || "—"}`
            );
          };

          card.querySelector(".markBtn").onclick = () => {
            if (!currentUser)
              return alert("Sign in to change item state.");
            const arr = LF.readItems();
            const idx = arr.findIndex((x) => x.id === item.id);
            if (idx !== -1) {
              arr[idx].resolved = !arr[idx].resolved;
              LF.writeItems(arr);
              LF.log("toggle-found", { id: item.id, by: currentUser });
              render();
            }
          };

          card.querySelector(".moveBtn").onclick = () => {
            if (!currentUser) return alert("Sign in to move items.");
            if (
              currentRole !== "admin" &&
              item.createdBy !== currentUser
            )
              return alert("You can only move your own items.");
            const arr = LF.readItems();
            const idx = arr.findIndex((x) => x.id === item.id);
            if (idx === -1) return;
            arr[idx].deleted = true;
            LF.writeItems(arr);
            const d = LF.readDeleted();
            d.push({ ...arr[idx], deletedAt: Date.now() });
            LF.writeDeleted(d);
            LF.log("move-to-bin", { id: item.id, by: currentUser });
            render();
          };

          card.querySelector(".permBtn").onclick = () => {
            const pw = prompt("Enter admin action password:");
            if (pw !== LF.getAdminPass()) return alert("Wrong password.");
            if (!confirm("Permanently delete this item?")) return;
            const arr = LF.readItems().filter((x) => x.id !== item.id);
            LF.writeItems(arr);
            LF.log("delete-perm", { id: item.id, by: currentUser });
            render();
          };
        });
      }

      render();
      search.oninput = render;
      filterType.onchange = render;

      // Post item
      itemForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!currentUser) return alert("Sign in to post.");

        const t = typeInput.value;
        const title = $("#title").value.trim();
        const date = $("#date").value;
        const location = $("#location").value.trim();
        const desc = $("#desc").value.trim();
        const contact = $("#contact").value.trim();
        const file = $("#photo").files[0];
        const category = $("#category")
          ? $("#category").value
          : "Other";

        if (!title || !date || !location || !desc || !contact) {
          formMsg.textContent = "Fill all fields";
          formMsg.className = "text-red-400 text-center";
          return;
        }

        let photoData = "";
        if (file) {
          photoData = await new Promise((res) => {
            const fr = new FileReader();
            fr.onload = () => res(fr.result);
            fr.readAsDataURL(file);
          });
        }

        const item = {
          id: Math.random().toString(36).slice(2),
          type: t,
          title,
          date,
          location,
          description: desc,
          contact,
          category: category || "Other",
          photo: photoData,
          resolved: false,
          createdBy: currentUser,
          createdAt: Date.now(),
          deleted: false,
        };

        const arr = LF.readItems();
        arr.push(item);
        LF.writeItems(arr);
        LF.log("create", { id: item.id, by: currentUser });

        formMsg.textContent = "Posted!";
        formMsg.className = "text-green-400 text-center";
        setTimeout(() => (formMsg.textContent = ""), 1200);
        itemForm.reset();
        setType("lost");
        render();
      });

      // admin controls
      $("#viewAllBtn")?.addEventListener("click", () => render());

      $("#clearAllData")?.addEventListener("click", () => {
        if (currentRole !== "admin") return alert("Admin only");
        const pw = prompt(
          "Enter admin action password to clear all data:"
        );
        if (pw !== LF.getAdminPass()) return alert("Wrong password.");
        if (!confirm("Delete ALL items and logs?")) return;
        LF.writeItems([]);
        LF.writeDeleted([]);
        localStorage.removeItem("lf-logs");
        LF.log("clear-all", { by: currentUser });
        render();
        alert("All cleared.");
      });

      $("#changeAdminPass")?.addEventListener("click", () => {
        if (currentRole !== "admin") return alert("Admin only");
        const p = prompt("Enter new admin action password:");
        if (!p) return;
        LF.setAdminPass(p);
        alert("Admin action password updated.");
      });

      // recycle bin modal open/close
      openBin?.addEventListener("click", () => {
        if (currentRole !== "admin") return alert("Admin only");
        binModal.classList.remove("hidden");
        binModal.style.display = "flex";

        const del = LF.readDeleted().slice().reverse();
        binList.innerHTML = "";
        if (!del.length) {
          binList.innerHTML =
            '<div class="text-slate-400">No deleted items</div>';
          return;
        }

        del.forEach((item) => {
          const row = document.createElement("div");
          row.className =
            "flex gap-3 items-start bg-white/6 p-3 rounded";
          row.innerHTML = `
            <div class="w-16 h-16 rounded overflow-hidden"><img src="${
              item.photo || "https://via.placeholder.com/160"
            }" class="w-full h-full object-cover"/></div>
            <div class="flex-1">
              <div class="font-semibold">${item.title}</div>
              <div class="text-xs text-slate-300">
                Deleted: ${new Date(
                  item.deletedAt || Date.now()
                ).toLocaleString()}
              </div>
              <div class="mt-2 flex gap-2">
                <button class="px-2 py-1 bg-green-600/20 rounded restoreBtn">Restore</button>
                <button class="px-2 py-1 bg-red-600/20 rounded permBtn">Delete forever</button>
              </div>
            </div>
          `;
          binList.appendChild(row);

          row.querySelector(".restoreBtn").onclick = () => {
            if (!confirm("Restore this item?")) return;
            let deleted = LF.readDeleted().filter(
              (d) => d.id !== item.id
            );
            LF.writeDeleted(deleted);
            let items = LF.readItems();
            const idx = items.findIndex((x) => x.id === item.id);
            if (idx !== -1) items[idx].deleted = false;
            else items.push({ ...item, deleted: false });
            LF.writeItems(items);
            LF.log("restore", { id: item.id, by: currentUser });
            openBin.click();
          };

          row.querySelector(".permBtn").onclick = () => {
            const pw = prompt("Enter admin action password:");
            if (pw !== LF.getAdminPass()) return alert("Wrong password.");
            if (!confirm("Permanently delete?")) return;
            const deleted = LF.readDeleted().filter(
              (d) => d.id !== item.id
            );
            LF.writeDeleted(deleted);
            LF.log("delete-perm-bin", { id: item.id });
            openBin.click();
          };
        });
      });

      closeBin?.addEventListener("click", () => {
        binModal.classList.add("hidden");
      });

      // populate category
      const catSelect = $("#category");
      if (catSelect && Array.isArray(LF.CATEGORIES)) {
        catSelect.innerHTML =
          '<option value="">Choose category</option>' +
          LF.CATEGORIES.map((c) => `<option>${c}</option>`).join("");
      }
    }
  });
})();
