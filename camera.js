// Camera setup and controls
class CameraController {
  constructor() {
    this.camera = null;
    this.rotateSpeed = 0.01;
    this.zoomSpeed = 0.1;
    this.panSpeed = 0.05;

    // Orbital camera parameters
    this.target = new THREE.Vector3(0, 5, 0); // Focus on building center (adjusted height)
    this.radius = 15;
    this.theta = Math.PI / 4; // Horizontal angle
    this.phi = Math.PI / 4; // Vertical angle

    this.isMouseDown = false;
    this.prevMouseX = 0;
    this.prevMouseY = 0;
    this.keys = {};
  }

  init() {
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.updateCameraPosition();
    return this.camera;
  }

  updateCameraPosition() {
    // Calculate camera position based on spherical coordinates
    const x =
      this.target.x + this.radius * Math.sin(this.phi) * Math.cos(this.theta);
    const y = this.target.y + this.radius * Math.cos(this.phi);
    const z =
      this.target.z + this.radius * Math.sin(this.phi) * Math.sin(this.theta);

    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.target);
  }

  setupEventListeners() {
    // Keyboard events for zoom and reset
    document.addEventListener("keydown", (event) => {
      this.keys[event.key.toLowerCase()] = true;
    });

    document.addEventListener("keyup", (event) => {
      this.keys[event.key.toLowerCase()] = false;
    });

    // Mouse events for orbiting
    document.addEventListener("mousedown", (event) => {
      this.isMouseDown = true;
      this.prevMouseX = event.clientX;
      this.prevMouseY = event.clientY;
    });

    document.addEventListener("mouseup", () => {
      this.isMouseDown = false;
    });

    document.addEventListener("mousemove", (event) => {
      if (!this.isMouseDown) return;

      const deltaX = event.clientX - this.prevMouseX;
      const deltaY = event.clientY - this.prevMouseY;

      // Orbit around target
      this.theta -= deltaX * this.rotateSpeed;
      this.phi -= deltaY * this.rotateSpeed;

      // Limit vertical angle to avoid flipping
      this.phi = Math.max(0.1, Math.min(Math.PI - 0.1, this.phi));

      this.updateCameraPosition();

      this.prevMouseX = event.clientX;
      this.prevMouseY = event.clientY;
    });

    // Mouse wheel for zoom
    document.addEventListener("wheel", (event) => {
      event.preventDefault();
      this.radius += event.deltaY * this.zoomSpeed;
      this.radius = Math.max(5, Math.min(50, this.radius)); // Limit zoom range
      this.updateCameraPosition();
    });

    // Window resize
    window.addEventListener("resize", () => this.onWindowResize());
  }

  update() {
    // Handle keyboard controls for additional movement
    if (this.keys["arrowup"] || this.keys["w"]) {
      this.phi -= 0.02; // Orbit up
      this.updateCameraPosition();
    }
    if (this.keys["arrowdown"] || this.keys["s"]) {
      this.phi += 0.02; // Orbit down
      this.phi = Math.max(0.1, Math.min(Math.PI - 0.1, this.phi));
      this.updateCameraPosition();
    }
    if (this.keys["arrowleft"] || this.keys["a"]) {
      this.theta -= 0.02; // Orbit left
      this.updateCameraPosition();
    }
    if (this.keys["arrowright"] || this.keys["d"]) {
      this.theta += 0.02; // Orbit right
      this.updateCameraPosition();
    }
    if (this.keys["q"]) {
      this.radius -= 0.5; // Zoom in
      this.radius = Math.max(5, Math.min(50, this.radius));
      this.updateCameraPosition();
    }
    if (this.keys["e"]) {
      this.radius += 0.5; // Zoom out
      this.radius = Math.max(5, Math.min(50, this.radius));
      this.updateCameraPosition();
    }
    if (this.keys["r"]) {
      this.reset();
    }

    // Panning controls (move target)
    if (this.keys["i"]) {
      this.target.y += this.panSpeed;
      this.updateCameraPosition();
    }
    if (this.keys["k"]) {
      this.target.y -= this.panSpeed;
      this.updateCameraPosition();
    }
    if (this.keys["j"]) {
      // Pan left (rotate target around Y-axis)
      const angle = 0.02;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const x = this.target.x * cos - this.target.z * sin;
      const z = this.target.x * sin + this.target.z * cos;
      this.target.x = x;
      this.target.z = z;
      this.updateCameraPosition();
    }
    if (this.keys["l"]) {
      // Pan right (rotate target around Y-axis)
      const angle = -0.02;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const x = this.target.x * cos - this.target.z * sin;
      const z = this.target.x * sin + this.target.z * cos;
      this.target.x = x;
      this.target.z = z;
      this.updateCameraPosition();
    }
  }

  reset() {
    this.target.set(0, 5, 0);
    this.radius = 15;
    this.theta = Math.PI / 4;
    this.phi = Math.PI / 4;
    this.updateCameraPosition();
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  getCamera() {
    return this.camera;
  }

  getRaycaster(mouse) {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    return raycaster;
  }
}
