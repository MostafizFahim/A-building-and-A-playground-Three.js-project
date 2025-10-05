// Scene setup and management
class SceneManager {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.objects = [];
  }

  init() {
    // Add fog for depth
    this.scene.fog = new THREE.Fog(0x87ceeb, 10, 100);

    return this.scene;
  }

  addObject(object) {
    this.scene.add(object);
    this.objects.push(object);
  }

  removeObject(object) {
    this.scene.remove(object);
    const index = this.objects.indexOf(object);
    if (index > -1) {
      this.objects.splice(index, 1);
    }
  }

  getScene() {
    return this.scene;
  }

  update() {
    // Update any scene-wide animations or effects
    this.objects.forEach((obj) => {
      if (obj.update) {
        obj.update();
      }
    });
  }
}
