// Main application controller
class ThreeJSApp {
  constructor() {
    this.sceneManager = null;
    this.cameraController = null;
    this.lighting = null;
    this.building = null;
    this.playground = null;
    this.renderer = null;
    this.clock = new THREE.Clock();
    this.textureLoader = new THREE.TextureLoader();
    this.animationEnabled = true;
    this.mouse = new THREE.Vector2(); // Reuse mouse vector
    this.raycaster = new THREE.Raycaster(); // Reuse raycaster
  }

  async init() {
    try {
      // Show loading progress
      this.updateLoadingProgress(10);

      // Initialize core components
      this.sceneManager = new SceneManager();
      this.cameraController = new CameraController();
      this.lighting = new Lighting(this.sceneManager);

      this.updateLoadingProgress(30);

      // Create renderer with better settings
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
      });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Limit pixel ratio for performance
      document
        .getElementById("container")
        .appendChild(this.renderer.domElement);

      this.updateLoadingProgress(50);

      // Initialize scene and camera
      this.sceneManager.init();
      this.cameraController.init();
      this.cameraController.setupEventListeners();

      // Setup lighting
      this.lighting.setup();

      this.updateLoadingProgress(70);

      // Create building and playground
      this.building = new Building(this.sceneManager, this.textureLoader);
      this.playground = new Playground(this.sceneManager, this.textureLoader);

      // Load textures with progress tracking
      await Promise.all([
        this.building.loadTextures(),
        this.playground.loadTextures(),
      ]);

      this.updateLoadingProgress(90);

      // Create objects
      this.building.create();
      this.playground.create();

      // Add ground
      this.addGround();

      // Setup UI events
      this.setupUIEvents();
      this.setupClickEvents();

      // Handle window resize
      window.addEventListener("resize", () => this.onWindowResize());

      // Start animation loop
      this.animate();

      this.updateLoadingProgress(100);

      // Hide loading screen
      this.hideLoadingScreen();
    } catch (error) {
      console.error("Error initializing application:", error);
      this.showNotification("Error loading scene. Please refresh the page.");
    }
  }

  updateLoadingProgress(percent) {
    const progressBar = document.getElementById("progress");
    if (progressBar) {
      progressBar.style.width = percent + "%";
    }
  }

  addGround() {
    const groundGeometry = new THREE.PlaneGeometry(100, 100);

    // Load grass texture
    const grassTexture = this.textureLoader.load(
      "textures/grass-texture1.avif"
    );
    grassTexture.wrapS = THREE.RepeatWrapping;
    grassTexture.wrapT = THREE.RepeatWrapping;
    grassTexture.repeat.set(10, 10);

    const groundMaterial = new THREE.MeshPhongMaterial({
      map: grassTexture,
      shininess: 10,
    });

    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.castShadow = true; // Allow ground to cast shadows too
    this.sceneManager.addObject(ground);

    // Add grid helper
    const gridHelper = new THREE.GridHelper(100, 20, 0x000000, 0x000000);
    gridHelper.material.opacity = 0.2;
    gridHelper.material.transparent = true;
    this.sceneManager.addObject(gridHelper);

    // Store reference for texture changing
    this.ground = ground;
    this.groundTexture = grassTexture;
  }

  setupUIEvents() {
    // Texture change buttons
    document
      .getElementById("change-building-texture")
      .addEventListener("click", () => {
        this.changeBuildingTexture();
      });

    document
      .getElementById("change-playground-texture")
      .addEventListener("click", () => {
        this.changePlaygroundTexture();
      });

    // Animation toggle
    document.addEventListener("keydown", (event) => {
      if (event.code === "Space") {
        event.preventDefault();
        this.toggleAnimation();
      }

      // Add escape key to reset camera
      if (event.code === "Escape") {
        this.cameraController.reset();
      }
    });
  }

  setupClickEvents() {
    this.renderer.domElement.addEventListener("click", (event) => {
      // Calculate mouse position in normalized device coordinates
      this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

      // Update the raycaster
      this.raycaster.setFromCamera(
        this.mouse,
        this.cameraController.getCamera()
      );

      const intersects = this.raycaster.intersectObjects(
        this.sceneManager.getScene().children,
        true
      );

      for (let intersect of intersects) {
        const userData = intersect.object.userData;
        if (userData.type === "building") {
          this.changeBuildingTexture();
          break;
        } else if (userData.type === "playground") {
          this.changePlaygroundTexture();
          break;
        }
      }
    });
  }

  changeBuildingTexture() {
    try {
      const textureName = this.building.changeTexture();
      this.showNotification(`Building: ${textureName}`);
    } catch (error) {
      console.error("Error changing building texture:", error);
      this.showNotification("Error changing building texture");
    }
  }

  changePlaygroundTexture() {
    try {
      const textureName = this.playground.changeTexture();
      this.showNotification(`Playground: ${textureName}`);
    } catch (error) {
      console.error("Error changing playground texture:", error);
      this.showNotification("Error changing playground texture");
    }
  }

  toggleAnimation() {
    this.animationEnabled = !this.animationEnabled;
    this.lighting.setAnimationEnabled(this.animationEnabled);
    this.showNotification(
      `Animation ${this.animationEnabled ? "enabled" : "disabled"}`
    );
  }

  showNotification(message) {
    const notification = document.getElementById("texture-notification");
    if (notification) {
      notification.textContent = message;
      notification.style.opacity = 1;

      setTimeout(() => {
        notification.style.opacity = 0;
      }, 2000);
    }
  }

  hideLoadingScreen() {
    setTimeout(() => {
      const loadingElement = document.getElementById("loading");
      if (loadingElement) {
        loadingElement.style.opacity = "0";
        setTimeout(() => {
          loadingElement.style.display = "none";
        }, 500);
      }
    }, 500);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const delta = this.clock.getDelta();
    const elapsedTime = this.clock.getElapsedTime();

    // Update components
    this.cameraController.update();

    if (this.animationEnabled) {
      this.lighting.update(elapsedTime);
      this.sceneManager.update(elapsedTime);
    }

    // Render scene
    this.renderer.render(
      this.sceneManager.getScene(),
      this.cameraController.getCamera()
    );
  }

  onWindowResize() {
    this.cameraController.onWindowResize();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

// Initialize the application when the window loads
window.addEventListener("load", () => {
  const app = new ThreeJSApp();
  app.init();

  // Make app globally available for debugging
  window.app = app;
});

// Handle page visibility change (pause animation when tab is not visible)
document.addEventListener("visibilitychange", () => {
  if (window.app) {
    window.app.animationEnabled = !document.hidden;
    if (window.app.lighting) {
      window.app.lighting.setAnimationEnabled(!document.hidden);
    }
  }
});
