// Playground creation and management
class Playground {
  constructor(sceneManager, textureLoader) {
    this.sceneManager = sceneManager;
    this.textureLoader = textureLoader;
    this.playground = null;
    this.playgroundTextures = [];
    this.currentTextureIndex = 0;
    this.playgroundGroup = new THREE.Group();
    this.boundaryTexture = null;
    this.playgroundSize = 30;
    this.boundaryHeight = 1.5;
  }

  async loadTextures() {
    // Local playground textures
    const textureUrls = [
      "textures/grass-texture2.avif",
      "textures/grass-texture1.avif",
    ];

    for (const url of textureUrls) {
      const texture = await new Promise((resolve) => {
        this.textureLoader.load(url, resolve);
      });

      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(4, 4); // Adjusted for smaller playground
      this.playgroundTextures.push(texture);
    }

    // Load boundary texture
    this.boundaryTexture = await new Promise((resolve) => {
      this.textureLoader.load("textures/wall-texture.jpg", resolve);
    });
    this.boundaryTexture.wrapS = THREE.RepeatWrapping;
    this.boundaryTexture.wrapT = THREE.RepeatWrapping;
  }

  create() {
    const buildingSize = 10;

    // Ground area
    const groundGeometry = new THREE.PlaneGeometry(
      this.playgroundSize,
      this.playgroundSize
    );
    const groundMaterial = new THREE.MeshPhongMaterial({
      map: this.playgroundTextures[this.currentTextureIndex],
      shininess: 10,
    });

    this.playground = new THREE.Mesh(groundGeometry, groundMaterial);
    this.playground.rotation.x = -Math.PI / 2;
    this.playground.position.y = 0.1;
    this.playground.receiveShadow = true;
    this.playground.castShadow = true;
    this.playground.userData = { type: "playground", object: this };
    this.playgroundGroup.add(this.playground);

    // Add boundaries on three sides
    this.addBoundaries(buildingSize);

    // Playground equipment
    this.addSwingSet();
    this.addSlide();
    this.addJungleGym();

    // Move the whole playground outside the building
    this.playgroundGroup.position.set(20, 0, 0);

    this.sceneManager.addObject(this.playgroundGroup);
    return this.playgroundGroup;
  }

  addBoundaries(buildingSize) {
    const boundaryMaterial = new THREE.MeshPhongMaterial({
      map: this.boundaryTexture,
      shininess: 20,
    });

    const boundaryThickness = 0.3;
    const halfSize = this.playgroundSize / 2;

    // Left boundary (full length on negative Z side)
    const leftBoundary = new THREE.Mesh(
      new THREE.BoxGeometry(
        this.playgroundSize,
        this.boundaryHeight,
        boundaryThickness
      ),
      boundaryMaterial
    );
    leftBoundary.position.set(0, this.boundaryHeight / 2, -halfSize);
    leftBoundary.castShadow = true;
    leftBoundary.receiveShadow = true;
    this.playgroundGroup.add(leftBoundary);

    // Right boundary (full length on positive Z side)
    const rightBoundary = new THREE.Mesh(
      new THREE.BoxGeometry(
        this.playgroundSize,
        this.boundaryHeight,
        boundaryThickness
      ),
      boundaryMaterial
    );
    rightBoundary.position.set(0, this.boundaryHeight / 2, halfSize);
    rightBoundary.castShadow = true;
    rightBoundary.receiveShadow = true;
    this.playgroundGroup.add(rightBoundary);

    // Back boundary (full length on positive X side)
    const backBoundary = new THREE.Mesh(
      new THREE.BoxGeometry(
        this.playgroundSize,
        this.boundaryHeight,
        boundaryThickness
      ),
      boundaryMaterial
    );
    backBoundary.position.set(halfSize, this.boundaryHeight / 2, 0);
    backBoundary.rotation.y = Math.PI / 2;
    backBoundary.castShadow = true;
    backBoundary.receiveShadow = true;
    this.playgroundGroup.add(backBoundary);

    // Apply texture repeating
    this.applyBoundaryTextureScaling();
  }

  applyBoundaryTextureScaling() {
    this.playgroundGroup.children.forEach((child) => {
      if (child.material && child.material.map === this.boundaryTexture) {
        child.material.map.repeat.set(2, 1);
        child.material.needsUpdate = true;
      }
    });
  }

  addSwingSet() {
    const swingSetMaterial = new THREE.MeshPhongMaterial({ color: 0xcd5c5c });

    // Poles
    const leftPole = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 3, 0.2),
      swingSetMaterial
    );
    leftPole.position.set(-1.5, 1.5, 0);
    leftPole.castShadow = true;
    leftPole.receiveShadow = true;
    this.playgroundGroup.add(leftPole);

    const rightPole = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 3, 0.2),
      swingSetMaterial
    );
    rightPole.position.set(1.5, 1.5, 0);
    rightPole.castShadow = true;
    rightPole.receiveShadow = true;
    this.playgroundGroup.add(rightPole);

    // Top bar
    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.2, 0.2),
      swingSetMaterial
    );
    topBar.position.set(0, 3, 0);
    topBar.castShadow = true;
    topBar.receiveShadow = true;
    this.playgroundGroup.add(topBar);

    // Swings
    const swingMaterial = new THREE.MeshPhongMaterial({ color: 0x8b4513 });

    for (let i = -1; i <= 1; i++) {
      const swingSeat = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.05, 0.3),
        swingMaterial
      );
      swingSeat.position.set(i * 1, 2, 0);
      swingSeat.castShadow = true;
      swingSeat.receiveShadow = true;
      this.playgroundGroup.add(swingSeat);
    }
  }

  addSlide() {
    const slideMaterial = new THREE.MeshPhongMaterial({ color: 0x1e90ff });

    // Slide base
    const slideBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.2, 1.5),
      slideMaterial
    );
    slideBase.position.set(4, 0.1, -3);
    slideBase.castShadow = true;
    slideBase.receiveShadow = true;
    this.playgroundGroup.add(slideBase);

    // Slide surface
    const slideSurface = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.1, 3),
      slideMaterial
    );
    slideSurface.position.set(4.5, 1, -2);
    slideSurface.rotation.z = -Math.PI / 6;
    slideSurface.castShadow = true;
    slideSurface.receiveShadow = true;
    this.playgroundGroup.add(slideSurface);
  }

  addJungleGym() {
    const gymMaterial = new THREE.MeshPhongMaterial({ color: 0x32cd32 });

    // Base frame
    const baseFrame = new THREE.Mesh(
      new THREE.BoxGeometry(3, 0.2, 3),
      gymMaterial
    );
    baseFrame.position.set(-4, 0.1, 3);
    baseFrame.castShadow = true;
    baseFrame.receiveShadow = true;
    this.playgroundGroup.add(baseFrame);

    // Vertical poles
    const poleGeometry = new THREE.CylinderGeometry(0.1, 0.1, 2, 8);
    const polePositions = [
      [-1.2, 1, -1.2],
      [1.2, 1, -1.2],
      [-1.2, 1, 1.2],
      [1.2, 1, 1.2],
    ];

    polePositions.forEach(([x, y, z]) => {
      const pole = new THREE.Mesh(poleGeometry, gymMaterial);
      pole.position.set(-4 + x, y, 3 + z);
      pole.castShadow = true;
      pole.receiveShadow = true;
      this.playgroundGroup.add(pole);
    });
  }

  changeTexture() {
    this.currentTextureIndex =
      (this.currentTextureIndex + 1) % this.playgroundTextures.length;
    this.playground.material.map =
      this.playgroundTextures[this.currentTextureIndex];
    this.playground.material.needsUpdate = true;

    return `Playground Texture ${this.currentTextureIndex + 1}`;
  }

  getObject() {
    return this.playgroundGroup;
  }
}
