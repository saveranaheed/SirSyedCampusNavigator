import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const container = document.getElementById("campusMap");
const detailsBox = document.getElementById("locationDetails");
const routeInstructionsBox = document.getElementById("routeInstructions");
const startSelect = document.getElementById("startSelect");
const endSelect = document.getElementById("endSelect");
const routeBtn = document.getElementById("routeBtn");
const resetRouteBtn = document.getElementById("resetRouteBtn");
const resetViewBtn = document.getElementById("resetViewBtn");
const darkModeBtn = document.getElementById("darkModeBtn");
const darkModeIcon = document.getElementById("darkModeIcon");

if (container) {
  container.innerHTML = "";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#dbeafe");

  const w = container.clientWidth || 800;
  const h = container.clientHeight || 500;

  const defaultCamPos = new THREE.Vector3(20, 25, 36);
  const defaultTarget = new THREE.Vector3(0, 1, -2);

  const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 320);
  camera.position.copy(defaultCamPos);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.copy(defaultTarget);

  scene.add(new THREE.AmbientLight(0xffffff, 0.88));
  const sun = new THREE.DirectionalLight(0xffffff, 0.95);
  sun.position.set(25, 45, 20);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(58, 0.5, 76),
    new THREE.MeshStandardMaterial({ color: "#cbd5e1" })
  );
  ground.position.set(0, -0.25, -2);
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ color: "#64748b" });
  const outerRoad = new THREE.Mesh(new THREE.BoxGeometry(52, 0.08, 4), roadMat);
  outerRoad.position.set(0, 0.04, 22);

  const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 54), roadMat);
  mainRoad.position.set(0, 0.04, -2);

  const innerCrossRoad = new THREE.Mesh(new THREE.BoxGeometry(48, 0.08, 3.8), roadMat);
  innerCrossRoad.position.set(0, 0.04, -18.5);
  scene.add(outerRoad, mainRoad, innerCrossRoad);

  const meshes = [];
  const locationMap = new Map();
  let routeLine = null;
  let selected = null;

  const palette = {
    "car-parking": "#475569",
    "main-gate": "#0f766e",
    "bike-parking": "#334155",
    "left-garden": "#22c55e",
    "main-block": "#123b63",
    "volleyball-area": "#16a34a",
    "sitting-lawn": "#4ade80",
    "football-ground": "#15803d",
    "medical-admin-block": "#0284c7",
    "back-gate": "#991b1b",
    canteen: "#d97706"
  };

  function createLabel(text, x, y, z) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
    );
    sprite.position.set(x, y + 1.2, z);
    sprite.scale.set(10.5, 2.6, 1);
    sprite.renderOrder = 10;
    scene.add(sprite);
  }

  function renderDetails(item, extraNote = "") {
    if (!detailsBox || !item) return;
    const floorsHtml = Array.isArray(item.floors)
      ? `<ul class="detail-list">${item.floors.map((f) => `<li>${f}</li>`).join("")}</ul>`
      : "";

    detailsBox.innerHTML = `
      <p class="detail-title">${item.name}</p>
      <span class="detail-tag">${item.category}</span>
      <div class="detail-meta">
        <strong>Building:</strong><span>${item.building || "Campus"}</span>
        <strong>Floor:</strong><span>${item.floor || "Ground Floor"}</span>
      </div>
      <p>${item.description}</p>
      ${floorsHtml}
      ${extraNote ? `<p class="helper-note">${extraNote}</p>` : ""}
    `;
  }

  function highlightBuilding(id) {
    if (selected) selected.material.emissive?.setHex(0x000000);
    const target = meshes.find((m) => m.userData.id === id);
    if (target) {
      selected = target;
      selected.material.emissive?.setHex(0x38bdf8);
    }
  }

  function clearRouteInstructions() {
    if (routeInstructionsBox) {
      routeInstructionsBox.innerHTML = "";
      routeInstructionsBox.hidden = true;
    }
  }

  function clearRoute() {
    if (routeLine) {
      scene.remove(routeLine);
      routeLine.geometry.dispose();
      routeLine.material.dispose();
      routeLine = null;
    }
    if (selected) selected.material.emissive?.setHex(0x000000);
    selected = null;
    clearRouteInstructions();
  }

  function renderRouteInstructions(start, end) {
    if (!routeInstructionsBox) return;
    const steps = [
      `Start at <strong>${start.name}</strong> (${start.building || "Campus"}, ${start.floor || "Ground Floor"}).`
    ];
    if (start.sampleCoords.x < 0) steps.push("Move east toward the central campus road.");
    else if (start.sampleCoords.x > 0) steps.push("Move west toward the central campus road.");

    if (end.sampleCoords.z < start.sampleCoords.z) {
      steps.push("Walk straight north along the central road toward the Back Gate axis.");
    } else if (end.sampleCoords.z > start.sampleCoords.z) {
      steps.push("Walk straight south along the central road toward the Main Entry Gate axis.");
    }

    if (end.sampleCoords.x < 0) steps.push(`Turn left (west) to reach <strong>${end.name}</strong>.`);
    else if (end.sampleCoords.x > 0) steps.push(`Turn right (east) to reach <strong>${end.name}</strong>.`);
    else steps.push(`Stay on the central axis to reach <strong>${end.name}</strong>.`);

    routeInstructionsBox.innerHTML = `
      <strong>Step-by-Step Route Instructions (Demo)</strong>
      <ol>${steps.map((s) => `<li>${s}</li>`).join("")}</ol>
    `;
    routeInstructionsBox.hidden = false;
  }

  function drawRoute(startId, endId) {
    const start = locationMap.get(startId);
    const end = locationMap.get(endId);
    if (!start || !end) return;

    clearRoute();
    const points = [
      new THREE.Vector3(start.sampleCoords.x, 0.45, start.sampleCoords.z),
      new THREE.Vector3(0, 0.45, start.sampleCoords.z),
      new THREE.Vector3(0, 0.45, end.sampleCoords.z),
      new THREE.Vector3(end.sampleCoords.x, 0.45, end.sampleCoords.z)
    ];

    routeLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: 0xdc2626 })
    );
    scene.add(routeLine);

    highlightBuilding(endId);
    renderDetails(end, `Route: ${start.name} → ${end.name} (Demo)`);
    renderRouteInstructions(start, end);
  }

  fetch("./data/locations.json")
    .then((r) => r.json())
    .then((data) => {
      if (startSelect) startSelect.length = 1;
      if (endSelect) endSelect.length = 1;

      (data.locations || []).forEach((loc) => {
        if (!loc.sampleCoords) return;
        locationMap.set(loc.id, loc);
        startSelect?.add(new Option(loc.name, loc.id));
        endSelect?.add(new Option(loc.name, loc.id));

        const c = loc.sampleCoords;
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(c.w, c.h, c.d),
          new THREE.MeshStandardMaterial({ color: palette[loc.id] || "#334155" })
        );
        mesh.position.set(c.x, c.h / 2, c.z);
        mesh.userData = loc;
        scene.add(mesh);
        meshes.push(mesh);

        if (loc.id === "medical-admin-block") {
          const divider = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, c.h + 0.15, c.d + 0.2),
            new THREE.MeshStandardMaterial({ color: "#f8fafc" })
          );
          divider.position.set(c.x + 1.5, c.h / 2, c.z);
          scene.add(divider);
        }

        createLabel(loc.name.split(" (")[0], c.x, c.h + 1.8, c.z);
      });
    })
    .catch(() => {});

  routeBtn?.addEventListener("click", () => {
    const startId = startSelect?.value;
    const endId = endSelect?.value;
    if (!startId || !endId || startId === endId) {
      if (detailsBox) detailsBox.innerHTML = `<p class="helper-note">Please select two different locations.</p>`;
      clearRouteInstructions();
      return;
    }
    drawRoute(startId, endId);
  });

  resetRouteBtn?.addEventListener("click", () => {
    if (startSelect) startSelect.value = "";
    if (endSelect) endSelect.value = "";
    clearRoute();
    if (detailsBox) detailsBox.innerHTML = `<p class="muted">Route reset. Select a building or route.</p>`;
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  renderer.domElement.addEventListener("click", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes)[0];
    if (hit) {
      const item = hit.object.userData;
      highlightBuilding(item.id);
      renderDetails(item);
    }
  });

  window.addEventListener("resize", () => {
    const nw = container.clientWidth || 800;
    const nh = container.clientHeight || 500;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(nw, nh);
  });

  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  window.focusCampusLocation = function (queryOrId, note = "") {
    if (!queryOrId) return;
    const key = String(queryOrId).toLowerCase();
    const matched =
      Array.from(locationMap.values()).find(
        (loc) =>
          loc.id.toLowerCase() === key ||
          loc.name.toLowerCase().includes(key) ||
          (loc.building || "").toLowerCase().includes(key) ||
          (loc.floors || []).some((f) => f.toLowerCase().includes(key))
      ) || locationMap.get("main-block");

    if (!matched) return;
    highlightBuilding(matched.id);
    renderDetails(matched, note);
    const c = matched.sampleCoords;
    controls.target.set(c.x, c.h * 0.4, c.z);
    camera.position.set(c.x + 13, c.h + 13, c.z + 17);
  };

  window.filterCampusByFloor = function (floorLabel) {
    meshes.forEach((m) => {
      const locFloor = String(m.userData.floor || "");
      const match = floorLabel === "all" || locFloor.includes(floorLabel);
      m.material.transparent = !match;
      m.material.opacity = match ? 1 : 0.25;
      m.material.needsUpdate = true;
    });
  };

  resetViewBtn?.addEventListener("click", () => {
    camera.position.copy(defaultCamPos);
    controls.target.copy(defaultTarget);
    controls.update();
    clearRoute();
    window.filterCampusByFloor("all");
    document.querySelectorAll(".floor-nav .btn-chip").forEach((b) => {
      b.classList.toggle("active", b.dataset.floor === "all");
    });
    if (detailsBox) detailsBox.innerHTML = `<p class="muted">View reset. Select a building or route.</p>`;
  });

  const moonSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/></svg>`;
  const sunSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;

  function syncThemeButton(isDark) {
    darkModeBtn?.setAttribute("aria-pressed", String(isDark));
    const nextLabel = isDark ? "Switch to light mode" : "Switch to dark mode";
    darkModeBtn?.setAttribute("aria-label", nextLabel);
    darkModeBtn?.setAttribute("title", nextLabel);
    if (darkModeIcon) darkModeIcon.innerHTML = isDark ? sunSvg : moonSvg;
  }

  syncThemeButton(document.body.classList.contains("dark-mode"));

  darkModeBtn?.addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark-mode");
    syncThemeButton(isDark);
    scene.background = new THREE.Color(isDark ? "#0b1120" : "#dbeafe");
  });
}