// Building creation and management
class Building {
  constructor(sceneManager, textureLoader) {
    this.sceneManager = sceneManager;
    this.textureLoader = textureLoader;
    this.building = null;
    this.buildingTextures = [];
    this.currentTextureIndex = 0;
    this.buildingGroup = new THREE.Group();

    // Custom shader materials
    this.customShaderMaterials = new Map();
    this.isUsingCustomShaders = false;

    // Store references to original materials for restoration
    this.originalMaterials = new Map();
  }

  async loadTextures() {
    const textureUrls = [
      "textures/building-texture1.avif",
      "textures/building-texture2.avif",
      "textures/building-texture3.avif",
    ];

    for (const url of textureUrls) {
      try {
        const texture = await new Promise((resolve, reject) => {
          this.textureLoader.load(url, resolve, undefined, reject);
        });
        this.buildingTextures.push(texture);
      } catch (error) {
        console.warn(`Failed to load texture: ${url}`, error);
        // Create a fallback colored texture
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 256;
        const context = canvas.getContext("2d");
        context.fillStyle = "#888888";
        context.fillRect(0, 0, 256, 256);
        const fallbackTexture = new THREE.CanvasTexture(canvas);
        this.buildingTextures.push(fallbackTexture);
      }
    }

    // Pre-create custom shader materials after textures are loaded
    this.createCustomShaderMaterials();
  }

  createCustomShaderMaterials() {
    // Custom vertex shader with subtle wave animation
    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPosition;
      
      uniform float time;
      uniform float waveIntensity;
      
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        
        // Subtle wave effect on building walls
        vec3 pos = position;
        if (abs(normal.y) < 0.5) { // Only affect vertical surfaces (walls)
          float wave = sin(position.y * 2.0 + time * 0.001) * waveIntensity;
          pos.x += wave * normal.x;
          pos.z += wave * normal.z;
        }
        
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    // Custom fragment shader with enhanced lighting and color effects
    const fragmentShader = `
      uniform sampler2D map;
      uniform vec3 color;
      uniform float time;
      uniform float brightness;
      uniform float contrast;
      uniform float saturation;
      
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPosition;
      
      void main() {
        vec4 texColor = texture2D(map, vUv);
        
        // Apply color adjustments
        vec3 adjustedColor = texColor.rgb * color;
        
        // Enhance contrast
        adjustedColor = (adjustedColor - 0.5) * contrast + 0.5;
        
        // Adjust brightness
        adjustedColor *= brightness;
        
        // Apply saturation
        float luminance = dot(adjustedColor, vec3(0.299, 0.587, 0.114));
        adjustedColor = mix(vec3(luminance), adjustedColor, saturation);
        
        // Subtle pulsing effect based on time
        float pulse = sin(time * 0.002) * 0.05 + 0.95;
        adjustedColor *= pulse;
        
        // Enhanced lighting based on normals
        float lightIntensity = max(dot(vNormal, vec3(0.0, 1.0, 0.0)), 0.3);
        adjustedColor *= lightIntensity;
        
        // Add subtle rim lighting
        float rim = 1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0);
        rim = pow(rim, 2.0) * 0.2;
        adjustedColor += rim;
        
        gl_FragColor = vec4(adjustedColor, texColor.a);
      }
    `;

    // Create custom shader material for building
    this.customShaderMaterials.set(
      "building",
      new THREE.ShaderMaterial({
        uniforms: {
          map: { value: this.buildingTextures[this.currentTextureIndex] },
          color: { value: new THREE.Color(0xffffff) },
          time: { value: 0 },
          waveIntensity: { value: 0.02 },
          brightness: { value: 1.1 },
          contrast: { value: 1.2 },
          saturation: { value: 1.1 },
        },
        vertexShader: vertexShader,
        fragmentShader: fragmentShader,
        lights: true,
        transparent: true,
      })
    );

    // Custom shader for windows with refraction effect
    const windowVertexShader = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const windowFragmentShader = `
      uniform vec3 color;
      uniform float opacity;
      uniform float time;
      uniform float reflectivity;
      
      varying vec3 vNormal;
      varying vec3 vPosition;
      
      void main() {
        // Refraction effect based on normal
        vec3 refracted = refract(vec3(0.0, 0.0, 1.0), vNormal, 0.8);
        
        // Animated ripple effect
        float ripple = sin(vPosition.x * 10.0 + time * 0.005) * 
                      cos(vPosition.y * 10.0 + time * 0.003) * 0.1;
        
        // Glass color with refraction
        vec3 glassColor = color * (0.8 + ripple);
        
        // Reflection based on normal
        float reflection = pow(1.0 - abs(vNormal.z), 3.0) * reflectivity;
        glassColor += reflection;
        
        gl_FragColor = vec4(glassColor, opacity * (0.9 + ripple * 0.5));
      }
    `;

    this.customShaderMaterials.set(
      "window",
      new THREE.ShaderMaterial({
        uniforms: {
          color: { value: new THREE.Color(0xa0d0ff) },
          opacity: { value: 0.15 },
          time: { value: 0 },
          reflectivity: { value: 0.3 },
        },
        vertexShader: windowVertexShader,
        fragmentShader: windowFragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
      })
    );

    // Custom shader for roof with parallax effect
    const roofVertexShader = `
      varying vec2 vUv;
      varying vec3 vNormal;
      
      void main() {
        vUv = uv;
        vNormal = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const roofFragmentShader = `
      uniform vec3 color;
      uniform float time;
      
      varying vec2 vUv;
      varying vec3 vNormal;
      
      void main() {
        // Parallax-like effect based on UV coordinates
        vec2 displacedUV = vUv + sin(vUv * 10.0 + time * 0.001) * 0.01;
        
        // Simple noise pattern for roof texture
        float noise = fract(sin(dot(displacedUV, vec2(12.9898, 78.233))) * 43758.5453);
        noise = noise * 0.1 + 0.9; // Reduce intensity
        
        vec3 finalColor = color * noise;
        
        // Add subtle specular highlight based on normal
        float specular = pow(max(dot(vNormal, vec3(0.0, 1.0, 0.0)), 4.0)) * 0.3;
        finalColor += specular;
        
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `;

    this.customShaderMaterials.set(
      "roof",
      new THREE.ShaderMaterial({
        uniforms: {
          color: { value: new THREE.Color(0xffffff) },
          time: { value: 0 },
        },
        vertexShader: roofVertexShader,
        fragmentShader: roofFragmentShader,
      })
    );

    // Custom shader for trees and plants
    const treeVertexShader = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      uniform float time;
      
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        
        // Gentle swaying effect for trees
        vec3 pos = position;
        if (position.y > 0.5) { // Only affect upper parts of trees
          float sway = sin(time * 0.5 + position.x * 2.0) * 0.02;
          pos.x += sway;
          pos.z += sway * 0.5;
        }
        
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;

    const treeFragmentShader = `
      uniform vec3 color;
      uniform float time;
      
      varying vec3 vNormal;
      varying vec3 vPosition;
      
      void main() {
        // Natural color variation for trees
        float variation = sin(vPosition.y * 5.0 + time * 0.1) * 0.1 + 0.9;
        vec3 treeColor = color * variation;
        
        // Enhanced lighting for natural look
        float light = max(dot(vNormal, vec3(0.0, 1.0, 0.0)), 0.4);
        treeColor *= light;
        
        gl_FragColor = vec4(treeColor, 1.0);
      }
    `;

    this.customShaderMaterials.set(
      "tree",
      new THREE.ShaderMaterial({
        uniforms: {
          color: { value: new THREE.Color(0x228b22) },
          time: { value: 0 },
        },
        vertexShader: treeVertexShader,
        fragmentShader: treeFragmentShader,
      })
    );

    // Custom shader for structural elements (door, frames, etc.)
    const structureVertexShader = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const structureFragmentShader = `
      uniform vec3 color;
      uniform float time;
      
      varying vec3 vNormal;
      varying vec3 vPosition;
      
      void main() {
        // Wood grain effect for structural elements
        float grain = sin(vPosition.x * 20.0 + time * 0.01) * 0.05 + 0.95;
        vec3 finalColor = color * grain;
        
        // Enhanced lighting
        float light = max(dot(vNormal, vec3(0.0, 1.0, 0.0)), 0.5);
        finalColor *= light;
        
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `;

    this.customShaderMaterials.set(
      "structure",
      new THREE.ShaderMaterial({
        uniforms: {
          color: { value: new THREE.Color(0x8b4513) },
          time: { value: 0 },
        },
        vertexShader: structureVertexShader,
        fragmentShader: structureFragmentShader,
      })
    );
  }

  updateShaders(time) {
    if (!this.isUsingCustomShaders) return;

    // Update uniform values for all shader materials
    this.customShaderMaterials.forEach((material, key) => {
      if (material.uniforms.time) {
        material.uniforms.time.value = time;
      }
    });
  }

  toggleCustomShaders() {
    this.isUsingCustomShaders = !this.isUsingCustomShaders;
    this.applyCurrentShaderState();
    return this.isUsingCustomShaders
      ? "Custom Shaders Enabled"
      : "Custom Shaders Disabled";
  }

  applyCurrentShaderState() {
    if (!this.buildingGroup) return;

    this.buildingGroup.traverse((child) => {
      if (child.isMesh) {
        if (this.isUsingCustomShaders) {
          // Store original material for restoration if not already stored
          if (!this.originalMaterials.has(child.uuid)) {
            this.originalMaterials.set(child.uuid, child.material);
          }

          // Apply appropriate custom shader based on object type and properties
          if (child.material.transparent && child.material.opacity < 1.0) {
            // Windows and transparent elements
            child.material = this.customShaderMaterials.get("window").clone();
            child.material.uniforms.color.value = new THREE.Color(
              child.userData.originalColor || 0xa0d0ff
            );
          } else if (this.isRoofElement(child)) {
            // Roof elements
            child.material = this.customShaderMaterials.get("roof").clone();
            child.material.uniforms.color.value = new THREE.Color(
              child.userData.originalColor || 0xffffff
            );
          } else if (this.isTreeElement(child)) {
            // Trees and plants
            child.material = this.customShaderMaterials.get("tree").clone();
            child.material.uniforms.color.value = new THREE.Color(
              child.userData.originalColor || this.getOriginalColor(child)
            );
          } else if (this.isStructuralElement(child)) {
            // Structural elements (door, frames, etc.)
            child.material = this.customShaderMaterials
              .get("structure")
              .clone();
            child.material.uniforms.color.value = new THREE.Color(
              child.userData.originalColor || this.getOriginalColor(child)
            );
          } else {
            // Main building walls and other elements
            child.material = this.customShaderMaterials.get("building").clone();
            child.material.uniforms.map.value =
              this.buildingTextures[this.currentTextureIndex];
            child.material.uniforms.color.value = new THREE.Color(0xffffff);
          }
        } else {
          // Restore original material
          if (this.originalMaterials.has(child.uuid)) {
            child.material = this.originalMaterials.get(child.uuid);
          }
        }

        // Ensure material updates
        child.material.needsUpdate = true;
      }
    });
  }

  // Helper methods to identify different element types
  isRoofElement(child) {
    // Check if element is part of the roof structure
    const localY = child.position.y;
    return localY > 9.5 || child.userData.isRoof;
  }

  isTreeElement(child) {
    // Check if element is a tree or plant
    const geometryType = child.geometry.type;
    return (
      geometryType === "CylinderGeometry" ||
      geometryType === "SphereGeometry" ||
      child.userData.isTree ||
      child.userData.isPlant
    );
  }

  isStructuralElement(child) {
    // Check if element is structural (door, frames, etc.)
    return child.userData.isStructural || child === this.building;
  }

  getOriginalColor(child) {
    // Extract color from original material
    if (child.material && child.material.color) {
      return child.material.color;
    }
    return 0x888888; // Default fallback color
  }

  // Store original colors for shader materials
  storeOriginalColors() {
    this.buildingGroup.traverse((child) => {
      if (child.isMesh && child.material && child.material.color) {
        child.userData.originalColor = child.material.color.getHex();
      }
    });
  }

  create() {
    // Main building structure
    const buildingGeometry = new THREE.BoxGeometry(8, 10, 8);
    const buildingMaterial = new THREE.MeshPhongMaterial({
      map: this.buildingTextures[this.currentTextureIndex],
      shininess: 30,
    });

    this.building = new THREE.Mesh(buildingGeometry, buildingMaterial);
    this.building.position.y = 5;
    this.building.castShadow = true;
    this.building.receiveShadow = true;
    this.building.userData = {
      type: "building",
      object: this,
      isStructural: true,
    };
    this.buildingGroup.add(this.building);

    // Modern flat roof with border (reduced size)
    const roofGeometry = new THREE.BoxGeometry(10, 0.5, 10);
    const roofMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff });
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.y = 10 + 0.25;
    roof.receiveShadow = true;
    roof.userData = { isRoof: true };
    this.buildingGroup.add(roof);

    // Roof border (reduced to match smaller roof)
    const borderGeometry = new THREE.BoxGeometry(11, 0.3, 11);
    const borderMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });
    const border = new THREE.Mesh(borderGeometry, borderMaterial);
    border.position.y = 10 + 0.5 + 0.15;
    border.userData = { isRoof: true };
    this.buildingGroup.add(border);

    // Inner border cutout to create the border effect
    const innerBorderGeometry = new THREE.BoxGeometry(10.2, 0.4, 10.2);
    const innerBorderMaterial = new THREE.MeshPhongMaterial({
      color: 0xffffff,
    });
    const innerBorder = new THREE.Mesh(
      innerBorderGeometry,
      innerBorderMaterial
    );
    innerBorder.position.y = 10 + 0.5 + 0.15;
    innerBorder.userData = { isRoof: true };
    this.buildingGroup.add(innerBorder);

    // Tree tubs (planters) - reduced height
    const createTreeTub = (x, z) => {
      // Tub base
      const tubGeometry = new THREE.CylinderGeometry(0.8, 0.8, 0.4, 16);
      const tubMaterial = new THREE.MeshPhongMaterial({ color: 0x8b4513 });
      const tub = new THREE.Mesh(tubGeometry, tubMaterial);
      tub.position.set(x, 10 + 0.5 + 0.2, z);
      tub.castShadow = true;
      tub.userData = { isStructural: true };
      this.buildingGroup.add(tub);

      // Soil
      const soilGeometry = new THREE.CylinderGeometry(0.7, 0.7, 0.15, 16);
      const soilMaterial = new THREE.MeshPhongMaterial({ color: 0x5d4037 });
      const soil = new THREE.Mesh(soilGeometry, soilMaterial);
      soil.position.set(x, 10 + 0.5 + 0.35, z);
      soil.userData = { isStructural: true };
      this.buildingGroup.add(soil);

      // Tree trunk - reduced height
      const trunkGeometry = new THREE.CylinderGeometry(0.08, 0.12, 1.2, 8);
      const trunkMaterial = new THREE.MeshPhongMaterial({ color: 0x8b4513 });
      const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
      trunk.position.set(x, 10 + 0.5 + 0.9, z);
      trunk.castShadow = true;
      trunk.userData = { isTree: true };
      this.buildingGroup.add(trunk);

      // Tree foliage (sphere) - reduced size
      const foliageGeometry = new THREE.SphereGeometry(0.5, 8, 6);
      const foliageMaterial = new THREE.MeshPhongMaterial({ color: 0x228b22 });
      const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
      foliage.position.set(x, 10 + 0.5 + 1.8, z);
      foliage.castShadow = true;
      foliage.userData = { isTree: true };
      this.buildingGroup.add(foliage);
    };

    // Add trees in strategic positions on the smaller roof
    createTreeTub(-2.5, -2.5);
    createTreeTub(2.5, -2.5);
    createTreeTub(-2.5, 2.5);
    createTreeTub(2.5, 2.5);
    createTreeTub(0, 0);

    // Optional: Add some smaller plants or decorative elements
    const createSmallPlant = (x, z) => {
      // Planter
      const planterGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.3, 12);
      const planterMaterial = new THREE.MeshPhongMaterial({ color: 0xcd853f });
      const planter = new THREE.Mesh(planterGeometry, planterMaterial);
      planter.position.set(x, 10 + 0.5 + 0.15, z);
      planter.userData = { isStructural: true };
      this.buildingGroup.add(planter);

      // Plant sphere - reduced size
      const plantGeometry = new THREE.SphereGeometry(0.3, 6, 4);
      const plantMaterial = new THREE.MeshPhongMaterial({ color: 0x32cd32 });
      const plant = new THREE.Mesh(plantGeometry, plantMaterial);
      plant.position.set(x, 10 + 0.5 + 0.5, z);
      plant.userData = { isPlant: true };
      this.buildingGroup.add(plant);
    };

    // Add some smaller plants - adjusted positions for smaller roof
    createSmallPlant(-1.2, -1.2);
    createSmallPlant(1.2, 1.2);
    createSmallPlant(-1.2, 1.2);
    createSmallPlant(1.2, -1.2);

    // Windows
    this.addWindows();

    // Door
    this.addDoor();

    // Store original colors for shader materials
    this.storeOriginalColors();

    this.sceneManager.addObject(this.buildingGroup);
    return this.buildingGroup;
  }

  addWindows() {
    // Modern window materials - much more transparent
    const windowGlassMaterial = new THREE.MeshPhongMaterial({
      color: 0xa0d0ff,
      transparent: true,
      opacity: 0.15, // Much more transparent
      specular: 0xffffff,
      shininess: 150,
      side: THREE.DoubleSide,
    });

    const windowFrameMaterial = new THREE.MeshPhongMaterial({
      color: 0x1a1a1a, // Darker frame for better contrast
    });

    // Building dimensions
    const buildingWidth = 9.5;
    const buildingDepth = 9.5;
    const wallThickness = 0.3;

    // Window placement settings - push windows further inside the wall
    const xOffset = 2.5;
    const zOffset = 2.5;
    const windowSize = 1.5;
    const frameSize = 1.7;
    const windowInset = -0.5; // How deep the window is set into the wall

    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) {
        // ------------------- FRONT side windows (facing -Z) -------------------
        const frontX = j === 0 ? -xOffset : xOffset;
        const frontZ = -buildingDepth / 2 + wallThickness / 2 - windowInset; // Pushed inside

        const frameGeometry = new THREE.BoxGeometry(
          frameSize,
          frameSize,
          wallThickness - 0.1
        );
        const frame = new THREE.Mesh(frameGeometry, windowFrameMaterial);
        frame.position.set(frontX, 3 + i * 3, frontZ);
        frame.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(frame);

        const glassGeometry = new THREE.PlaneGeometry(windowSize, windowSize);
        const glass = new THREE.Mesh(glassGeometry, windowGlassMaterial);
        glass.position.set(
          frontX,
          3 + i * 3,
          frontZ - (wallThickness / 2 - 0.05)
        );
        glass.userData = { isWindow: true, isGlass: true }; // ← ADD THIS
        this.buildingGroup.add(glass);

        // Divider
        const dividerGeometry = new THREE.BoxGeometry(
          windowSize - 0.1,
          0.03,
          0.01
        );
        const dividerHorizontal = new THREE.Mesh(
          dividerGeometry,
          windowFrameMaterial
        );
        dividerHorizontal.position.set(
          frontX,
          3 + i * 3,
          frontZ - (wallThickness / 2 - 0.06)
        );
        dividerHorizontal.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(dividerHorizontal);

        const dividerVertical = new THREE.Mesh(
          dividerGeometry,
          windowFrameMaterial
        );
        dividerVertical.rotation.z = Math.PI / 2;
        dividerVertical.position.set(
          frontX,
          3 + i * 3,
          frontZ - (wallThickness / 2 - 0.06)
        );
        dividerVertical.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(dividerVertical);

        // ------------------- RIGHT side windows (facing +X) -------------------
        const rightZ = j === 0 ? -zOffset : zOffset;
        const rightX = buildingWidth / 2 - wallThickness / 2 + windowInset; // Pushed inside

        const frame2 = new THREE.Mesh(frameGeometry, windowFrameMaterial);
        frame2.position.set(rightX, 3 + i * 3, rightZ);
        frame2.rotation.y = Math.PI / 2;
        frame2.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(frame2);

        const glass2 = new THREE.Mesh(glassGeometry, windowGlassMaterial);
        glass2.position.set(
          rightX + (wallThickness / 2 - 0.05),
          3 + i * 3,
          rightZ
        );
        glass2.rotation.y = Math.PI / 2;
        glass2.userData = { isWindow: true, isGlass: true }; // ← ADD THIS
        this.buildingGroup.add(glass2);

        const dividerHorizontal2 = new THREE.Mesh(
          dividerGeometry,
          windowFrameMaterial
        );
        dividerHorizontal2.position.set(
          rightX + (wallThickness / 2 - 0.06),
          3 + i * 3,
          rightZ
        );
        dividerHorizontal2.rotation.y = Math.PI / 2;
        dividerHorizontal2.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(dividerHorizontal2);

        const dividerVertical2 = new THREE.Mesh(
          dividerGeometry,
          windowFrameMaterial
        );
        dividerVertical2.rotation.y = Math.PI / 2;
        dividerVertical2.rotation.z = Math.PI / 2;
        dividerVertical2.position.set(
          rightX + (wallThickness / 2 - 0.06),
          3 + i * 3,
          rightZ
        );
        dividerVertical2.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(dividerVertical2);

        // ------------------- BACK side windows (facing +Z) -------------------
        const backX = j === 0 ? -xOffset : xOffset;
        const backZ = buildingDepth / 2 - wallThickness / 2 + windowInset; // Pushed inside

        const frame3 = new THREE.Mesh(frameGeometry, windowFrameMaterial);
        frame3.position.set(backX, 3 + i * 3, backZ);
        frame3.rotation.y = Math.PI;
        frame3.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(frame3);

        const glass3 = new THREE.Mesh(glassGeometry, windowGlassMaterial);
        glass3.position.set(
          backX,
          3 + i * 3,
          backZ + (wallThickness / 2 - 0.05)
        );
        glass3.rotation.y = Math.PI;
        glass3.userData = { isWindow: true, isGlass: true }; // ← ADD THIS
        this.buildingGroup.add(glass3);

        // Divider for back windows
        const dividerHorizontal3 = new THREE.Mesh(
          dividerGeometry,
          windowFrameMaterial
        );
        dividerHorizontal3.position.set(
          backX,
          3 + i * 3,
          backZ + (wallThickness / 2 - 0.06)
        );
        dividerHorizontal3.rotation.y = Math.PI;
        dividerHorizontal3.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(dividerHorizontal3);

        const dividerVertical3 = new THREE.Mesh(
          dividerGeometry,
          windowFrameMaterial
        );
        dividerVertical3.rotation.y = Math.PI;
        dividerVertical3.rotation.z = Math.PI / 2;
        dividerVertical3.position.set(
          backX,
          3 + i * 3,
          backZ + (wallThickness / 2 - 0.06)
        );
        dividerVertical3.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(dividerVertical3);

        // ------------------- LEFT side windows (facing -X) -------------------
        const leftZ = j === 0 ? -zOffset : zOffset;
        const leftX = -buildingWidth / 2 + wallThickness / 2 - windowInset; // Pushed inside

        const frame4 = new THREE.Mesh(frameGeometry, windowFrameMaterial);
        frame4.position.set(leftX, 3 + i * 3, leftZ);
        frame4.rotation.y = -Math.PI / 2;
        frame4.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(frame4);

        const glass4 = new THREE.Mesh(glassGeometry, windowGlassMaterial);
        glass4.position.set(
          leftX - (wallThickness / 2 - 0.05),
          3 + i * 3,
          leftZ
        );
        glass4.rotation.y = -Math.PI / 2;
        glass4.userData = { isWindow: true, isGlass: true }; // ← ADD THIS
        this.buildingGroup.add(glass4);

        const dividerHorizontal4 = new THREE.Mesh(
          dividerGeometry,
          windowFrameMaterial
        );
        dividerHorizontal4.position.set(
          leftX - (wallThickness / 2 - 0.06),
          3 + i * 3,
          leftZ
        );
        dividerHorizontal4.rotation.y = -Math.PI / 2;
        dividerHorizontal4.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(dividerHorizontal4);

        const dividerVertical4 = new THREE.Mesh(
          dividerGeometry,
          windowFrameMaterial
        );
        dividerVertical4.rotation.y = -Math.PI / 2;
        dividerVertical4.rotation.z = Math.PI / 2;
        dividerVertical4.position.set(
          leftX - (wallThickness / 2 - 0.06),
          3 + i * 3,
          leftZ
        );
        dividerVertical4.userData = { isWindow: true, isFrame: true }; // ← ADD THIS
        this.buildingGroup.add(dividerVertical4);
      }
    }

    this.addWindowReflections();
  }

  addWindowReflections() {
    const reflectionMaterial = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08, // More subtle reflections
    });

    const reflectionGeometry = new THREE.PlaneGeometry(1.0, 0.5);

    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) {
        const offset = j === 0 ? -2.5 : 2.5;

        // Front reflections
        const reflection1 = new THREE.Mesh(
          reflectionGeometry,
          reflectionMaterial
        );
        reflection1.position.set(offset, 3.2 + i * 3, -4.75);
        reflection1.userData = { isWindow: true, isReflection: true }; // ← ADD THIS
        this.buildingGroup.add(reflection1);

        // Right reflections
        const reflection2 = new THREE.Mesh(
          reflectionGeometry,
          reflectionMaterial
        );
        reflection2.position.set(4.75, 3.2 + i * 3, offset);
        reflection2.rotation.y = -Math.PI / 2;
        reflection2.userData = { isWindow: true, isReflection: true }; // ← ADD THIS
        this.buildingGroup.add(reflection2);

        // Back reflections
        const reflection3 = new THREE.Mesh(
          reflectionGeometry,
          reflectionMaterial
        );
        reflection3.position.set(offset, 3.2 + i * 3, 4.75);
        reflection3.rotation.y = Math.PI;
        reflection3.userData = { isWindow: true, isReflection: true }; // ← ADD THIS
        this.buildingGroup.add(reflection3);

        // Left reflections
        const reflection4 = new THREE.Mesh(
          reflectionGeometry,
          reflectionMaterial
        );
        reflection4.position.set(-4.75, 3.2 + i * 3, offset);
        reflection4.rotation.y = Math.PI / 2;
        reflection4.userData = { isWindow: true, isReflection: true }; // ← ADD THIS
        this.buildingGroup.add(reflection4);
      }
    }
  }

  addDoor() {
    const doorGeometry = new THREE.BoxGeometry(2, 3, 0.1);
    const doorMaterial = new THREE.MeshPhongMaterial({
      color: 0x654321,
      shininess: 30,
    });
    const door = new THREE.Mesh(doorGeometry, doorMaterial);

    const buildingWidth = 9.5;
    const wallThickness = 0.3;
    const doorInset = -0.5;

    // Place door on the right side wall (positive X)
    door.position.set(
      buildingWidth / 2 - wallThickness / 2 + doorInset,
      1.5,
      0.0
    );
    door.rotation.y = Math.PI / 2;
    door.userData = { isStructural: true }; // ← ADD THIS LINE

    this.buildingGroup.add(door);

    // Add door frame with -0.5 inset
    this.addDoorFrame(doorInset);

    // Add door handle with -0.5 inset
    this.addDoorHandle(doorInset);

    // Add door panel details with -0.5 inset
    this.addDoorPanels(doorInset);
  }

  addDoorFrame(doorInset) {
    const frameMaterial = new THREE.MeshPhongMaterial({ color: 0x2f2f2f });

    const doorX = 9.5 / 2 - 0.3 / 2 + doorInset;

    // Top frame
    const topFrameGeometry = new THREE.BoxGeometry(2.2, 0.1, 0.15);
    const topFrame = new THREE.Mesh(topFrameGeometry, frameMaterial);
    topFrame.position.set(doorX, 3.0, 0.0);
    topFrame.rotation.y = Math.PI / 2;
    topFrame.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(topFrame);

    // Side frames
    const sideFrameGeometry = new THREE.BoxGeometry(0.1, 3.1, 0.15);

    const leftFrame = new THREE.Mesh(sideFrameGeometry, frameMaterial);
    leftFrame.position.set(doorX, 1.5, -1.05);
    leftFrame.rotation.y = Math.PI / 2;
    leftFrame.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(leftFrame);

    const rightFrame = new THREE.Mesh(sideFrameGeometry, frameMaterial);
    rightFrame.position.set(doorX, 1.5, 1.05);
    rightFrame.rotation.y = Math.PI / 2;
    rightFrame.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(rightFrame);
  }

  addDoorHandle(doorInset) {
    const handleMaterial = new THREE.MeshPhongMaterial({ color: 0x888888 });

    const doorX = 9.5 / 2 - 0.3 / 2 + doorInset;

    // Handle base
    const baseGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8);
    const base = new THREE.Mesh(baseGeometry, handleMaterial);
    base.position.set(doorX + 0.07, 1.5, -0.8);
    base.rotation.z = Math.PI / 2;
    base.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(base);

    // Handle lever
    const leverGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.15, 6);
    const lever = new THREE.Mesh(leverGeometry, handleMaterial);
    lever.position.set(doorX + 0.07, 1.5, -0.725);
    lever.rotation.z = Math.PI / 2;
    lever.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(lever);

    // Handle knob
    const knobGeometry = new THREE.SphereGeometry(0.03, 8, 6);
    const knob = new THREE.Mesh(knobGeometry, handleMaterial);
    knob.position.set(doorX + 0.07, 1.5, -0.65);
    knob.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(knob);
  }

  addDoorPanels(doorInset) {
    const panelMaterial = new THREE.MeshPhongMaterial({ color: 0x543210 });

    const doorX = 9.5 / 2 - 0.3 / 2 + doorInset;

    // Main vertical panel groove
    const grooveGeometry = new THREE.BoxGeometry(0.05, 2.6, 0.02);
    const groove = new THREE.Mesh(grooveGeometry, panelMaterial);
    groove.position.set(doorX + 0.06, 1.5, 0.0);
    groove.rotation.y = Math.PI / 2;
    groove.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(groove);

    // Horizontal panels
    const horizontalGrooveGeometry = new THREE.BoxGeometry(1.8, 0.05, 0.02);

    const topPanel = new THREE.Mesh(horizontalGrooveGeometry, panelMaterial);
    topPanel.position.set(doorX + 0.06, 2.3, 0.0);
    topPanel.rotation.y = Math.PI / 2;
    topPanel.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(topPanel);

    const middlePanel = new THREE.Mesh(horizontalGrooveGeometry, panelMaterial);
    middlePanel.position.set(doorX + 0.06, 1.5, 0.0);
    middlePanel.rotation.y = Math.PI / 2;
    middlePanel.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(middlePanel);

    const bottomPanel = new THREE.Mesh(horizontalGrooveGeometry, panelMaterial);
    bottomPanel.position.set(doorX + 0.06, 0.7, 0.0);
    bottomPanel.rotation.y = Math.PI / 2;
    bottomPanel.userData = { isStructural: true }; // ← ADD THIS
    this.buildingGroup.add(bottomPanel);
  }

  changeTexture() {
    this.currentTextureIndex =
      (this.currentTextureIndex + 1) % this.buildingTextures.length;

    if (this.isUsingCustomShaders) {
      // Update all building shader materials with new texture
      this.buildingGroup.traverse((child) => {
        if (
          child.isMesh &&
          child.material.uniforms &&
          child.material.uniforms.map
        ) {
          child.material.uniforms.map.value =
            this.buildingTextures[this.currentTextureIndex];
        }
      });
    } else {
      // Update standard material texture
      this.building.material.map =
        this.buildingTextures[this.currentTextureIndex];
      this.building.material.needsUpdate = true;
    }

    return `Building Texture ${this.currentTextureIndex + 1}`;
  }

  getObject() {
    return this.buildingGroup;
  }
}
