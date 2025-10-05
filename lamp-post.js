import * as THREE from "three";

export class LampPost {
  constructor() {
    this.mesh = new THREE.Group();
    this.light = null;
    this.init();
  }

  init() {
    // Create pole
    const poleGeometry = new THREE.CylinderGeometry(0.3, 0.4, 8, 8);
    const poleMaterial = new THREE.MeshStandardMaterial({
      color: 0x444444,
      metalness: 0.5,
      roughness: 0.7,
    });
    const pole = new THREE.Mesh(poleGeometry, poleMaterial);
    pole.position.y = 4;
    pole.castShadow = true;
    pole.receiveShadow = true;
    this.mesh.add(pole);

    // Create lamp head
    const lampGeometry = new THREE.SphereGeometry(1.2, 16, 16);
    // Remove bottom half of the sphere to make it a dome
    lampGeometry.scale(1, 0.5, 1);
    const lampMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffcc,
      emissive: 0xfff5cc,
      metalness: 0.3,
      roughness: 0.7,
      transparent: true,
      opacity: 0.9,
    });
    const lamp = new THREE.Mesh(lampGeometry, lampMaterial);
    lamp.position.y = 8.5;
    lamp.castShadow = true;
    lamp.receiveShadow = true;
    this.mesh.add(lamp);

    // Add light that will illuminate the playground
    this.light = new THREE.PointLight(0xfff5cc, 0.8, 15, 1.5);
    this.light.position.y = 8;
    this.light.castShadow = true;
    this.light.shadow.mapSize.width = 512;
    this.light.shadow.mapSize.height = 512;
    this.light.shadow.camera.near = 0.5;
    this.light.shadow.camera.far = 20;
    this.mesh.add(this.light);

    // Add a subtle glow effect
    const glowGeometry = new THREE.SphereGeometry(1.5, 16, 16);
    glowGeometry.scale(1, 0.5, 1);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xfff5cc,
      transparent: true,
      opacity: 0.2,
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    glow.position.y = 8.5;
    this.mesh.add(glow);
  }
}
