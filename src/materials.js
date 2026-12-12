'use strict';
// The standalone build embeds these same maps. Rendering has a procedural fallback while they decode.
const photoMaps = {
  coastline: 'assets/range.png',
  overcast: 'assets/squall.jpg',
  sunsetSky: 'assets/dusk.jpg',
  plating: 'assets/metal_plate_02.jpg',
  plateNormal: 'assets/metal_plate_02-n.jpg',
  blueSheet: 'assets/blue_metal_plate.jpg',
  blueNormal: 'assets/blue_metal_plate-n.jpg',
  chipped: 'assets/green_metal_rust.jpg',
  worn: 'assets/concrete_floor_painted.jpg',
  equipmentColor: 'assets/equipment-color.jpg',
  equipmentNormal: 'assets/equipment-normal.jpg',
  equipmentMask: 'assets/equipment-arm.jpg',
};
async function loadSurfaces(renderer) {
  if (typeof Image === 'undefined') return;
  // Context recovery can draw a paused frame before the images finish decoding.
  // Publish one complete set so the CPU renderer never caches a partial sky.
  const images = renderer.software ? {} : null;
  const equipment = loadEquipment().catch(() => null);
  const maps = await Promise.all(
    Object.entries(photoMaps).map(async ([key, path]) => {
      const image = new Image();
      image.src = path;
      await image.decode();
      if (images) images[key] = image;
      if (!renderer.gl) return [key, image];
      return [key, renderer.texture(image.naturalWidth, image.naturalHeight, image, false, true, true)];
    })
  );
  renderer.equipment = await equipment;
  renderer.surfaces = Object.fromEntries(maps);
  if (images) renderer.images = { ...images, equipment: renderer.equipment };
}
