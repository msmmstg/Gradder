import * as THREE from 'three';

const frustum = new THREE.Frustum();
const projView = new THREE.Matrix4();
const sphere = new THREE.Sphere();

export function createFrustumCuller(camera) {
  return {
    update() {
      camera.updateMatrixWorld();
      projView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projView);
    },
    isVisible(center, radius) {
      sphere.center.set(center.x, center.y, center.z);
      sphere.radius = radius;
      return frustum.intersectsSphere(sphere);
    },
  };
}
