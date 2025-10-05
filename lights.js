// Lighting setup and management
class Lighting {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
    this.directionalLight = null;
    this.pointLight = null;
    this.ambientLight = null;
    this.animationEnabled = true;
  }

  setup() {
    // Ambient light
    this.ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    this.sceneManager.addObject(this.ambientLight);

    // Directional light (sun) - expanded shadow coverage
    this.directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    this.directionalLight.position.set(20, 30, 10);
    this.directionalLight.castShadow = true;

    // Higher quality shadow map
    this.directionalLight.shadow.mapSize.width = 2048;
    this.directionalLight.shadow.mapSize.height = 2048;

    // Expand shadow camera to cover both building and playground
    this.directionalLight.shadow.camera.near = 0.5;
    this.directionalLight.shadow.camera.far = 100;
    this.directionalLight.shadow.camera.left = -50;
    this.directionalLight.shadow.camera.right = 50;
    this.directionalLight.shadow.camera.top = 50;
    this.directionalLight.shadow.camera.bottom = -50;

    this.sceneManager.addObject(this.directionalLight);

    // Point light (indoor/evening light)
    this.pointLight = new THREE.PointLight(0xffaa00, 0.6, 50);
    this.pointLight.position.set(0, 5, 0);
    this.pointLight.castShadow = true;

    // Point light shadow settings
    this.pointLight.shadow.mapSize.width = 1024;
    this.pointLight.shadow.mapSize.height = 1024;
    this.pointLight.shadow.camera.near = 0.5;
    this.pointLight.shadow.camera.far = 50;

    this.sceneManager.addObject(this.pointLight);

    // Optional: Add a fill light for better playground illumination
    this.fillLight = new THREE.DirectionalLight(0x4477ff, 0.3);
    this.fillLight.position.set(-10, 5, -10);
    this.sceneManager.addObject(this.fillLight);

    return {
      directional: this.directionalLight,
      point: this.pointLight,
      ambient: this.ambientLight,
      fill: this.fillLight,
    };
  }

  update(time) {
    if (!this.animationEnabled) return;

    // Rotate directional light around the entire scene (building + playground)
    const radius = 25; // Larger radius to cover playground area
    this.directionalLight.position.x = Math.cos(time * 0.2) * radius;
    this.directionalLight.position.z = Math.sin(time * 0.2) * radius;
    this.directionalLight.position.y = 15 + Math.sin(time * 0.3) * 5; // Higher elevation

    // Make directional light always look at scene center
    this.directionalLight.lookAt(15, 0, 0); // Look at area between building and playground

    // Add subtle point light animation (indoor light)
    this.pointLight.intensity = 0.6 + Math.sin(time * 1.5) * 0.2;

    // Animate fill light for more dynamic lighting
    this.fillLight.intensity = 0.2 + Math.sin(time * 0.8) * 0.1;
  }

  toggleAnimation() {
    this.animationEnabled = !this.animationEnabled;
    return this.animationEnabled;
  }

  setAnimationEnabled(enabled) {
    this.animationEnabled = enabled;
  }

  // Helper method to debug shadow camera (call this if needed)
  addShadowHelper() {
    const helper = new THREE.CameraHelper(this.directionalLight.shadow.camera);
    this.sceneManager.addObject(helper);
    return helper;
  }

  // Method to adjust lighting for different times of day
  setTimeOfDay(time) {
    // time: 0 = night, 1 = day
    this.directionalLight.intensity = time * 0.8;
    this.ambientLight.intensity = 0.3 + time * 0.2;
    this.pointLight.intensity = 0.8 - time * 0.6;
  }
}
