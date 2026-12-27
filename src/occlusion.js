const INV_SQRT2 = Math.SQRT1_2;

export function createOcclusion({ width = 64, height = 36 } = {}) {
  const depth = new Float32Array(width * height);
  let V, P, near = 0.1;
  // out: [depth, x0, x1, y0, y1] pixel range for a sphere; returns false if unusable
  const out = [0, 0, 0, 0, 0];

  function project(c, r, frac, conservative) {
    const v = V.elements, p = P.elements;
    const vx = v[0] * c.x + v[4] * c.y + v[8] * c.z + v[12];
    const vy = v[1] * c.x + v[5] * c.y + v[9] * c.z + v[13];
    const d = -(v[2] * c.x + v[6] * c.y + v[10] * c.z + v[14]);
    if (d - r <= near) return false;
    const cx = (p[0] * vx / d * 0.5 + 0.5) * width;
    const cy = (0.5 - p[5] * vy / d * 0.5) * height;
    // off-axis spheres project wider by ~1/cos^2 (cos = angle to view axis); occludee also gets 2px padding
    let k = 1, pad = 0;
    if (conservative) {
      const cos = Math.max(d / Math.sqrt(vx * vx + vy * vy + d * d), 0.05);
      k = 1 / (cos * cos); pad = 2;
    }
    const hx = r * frac * k * p[0] / d * 0.5 * width + pad;
    const hy = r * frac * k * p[5] / d * 0.5 * height + pad;
    let x0, x1, y0, y1;
    if (conservative) {
      x0 = Math.floor(cx - hx); x1 = Math.ceil(cx + hx) - 1;
      y0 = Math.floor(cy - hy); y1 = Math.ceil(cy + hy) - 1;
    } else {
      x0 = Math.ceil(cx - hx - 0.5); x1 = Math.floor(cx + hx - 0.5);
      y0 = Math.ceil(cy - hy - 0.5); y1 = Math.floor(cy + hy - 0.5);
    }
    out[0] = d;
    out[1] = Math.max(x0, 0); out[2] = Math.min(x1, width - 1);
    out[3] = Math.max(y0, 0); out[4] = Math.min(y1, height - 1);
    return out[1] <= out[2] && out[3] <= out[4];
  }

  return {
    begin(camera) {
      camera.updateMatrixWorld();
      V = camera.matrixWorldInverse;
      P = camera.projectionMatrix;
      near = camera.near;
      depth.fill(Infinity);
    },
    addOccluder(c, r) {
      if (!project(c, r, INV_SQRT2, false)) return;
      const z = out[0] + r;
      for (let y = out[3]; y <= out[4]; y++)
        for (let x = out[1], i = y * width + x; x <= out[2]; x++, i++)
          if (z < depth[i]) depth[i] = z;
    },
    isOccluded(c, r) {
      if (!project(c, r, 1, true)) return false;
      const z = out[0] - r;
      for (let y = out[3]; y <= out[4]; y++)
        for (let x = out[1], i = y * width + x; x <= out[2]; x++, i++)
          if (!(depth[i] < z)) return false;
      return true;
    },
  };
}
