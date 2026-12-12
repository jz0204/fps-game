'use strict';
// Standard Gamepad mapping, shared between USB and Bluetooth controllers.
// Analog sticks use a radial dead zone. Buttons are edge-triggered only once
// per animation frame, even when the physics loop takes several substeps.
class PadInput {
  constructor() {
    this.active = false;
    this.previous = 0;
    this.reset();
  }
  reset() {
    this.f = this.s = this.pitch = this.yaw = 0;
    this.buttons = this.taps = 0;
  }
  held(key) {
    return !!(this.buttons & (1 << key));
  }
  pressed(key) {
    return !!(this.taps & (1 << key));
  }
  stick(x = 0, y = 0, curve = 1) {
    const radius = Math.hypot(x, y);
    if (!Number.isFinite(radius) || radius < 0.17) return [0, 0];
    const gain = Math.pow(clamp((radius - 0.17) / 0.83), curve) / radius;
    return [x * gain, y * gain];
  }
  sample(device) {
    this.reset();
    if (!device || device.connected === false) {
      this.active = false;
      this.previous = 0;
      return;
    }
    [this.s, this.f] = this.stick(device.axes[0], -device.axes[1]);
    [this.yaw, this.pitch] = this.stick(device.axes[2], -device.axes[3], 1.66);
    for (let i = 0; i < 16; i++) {
      const b = device.buttons[i];
      if (b && (b.pressed || b.value > 0.36)) this.buttons |= 1 << i;
    }
    this.taps = this.buttons & ~this.previous;
    this.previous = this.buttons;
    if (this.buttons || this.s || this.f || this.yaw || this.pitch) this.active = true;
  }
}
