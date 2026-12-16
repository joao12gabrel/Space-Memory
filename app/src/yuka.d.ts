// Yuka 0.7.8 (MIT) não traz tipos TS — declaração mínima do que usamos.
declare module 'yuka' {
  export class Vector3 { constructor(x?: number, y?: number, z?: number); x: number; y: number; z: number; set(x: number, y: number, z: number): this }
  export class Vehicle {
    position: Vector3; velocity: Vector3; maxSpeed: number; maxForce: number;
    steering: { add(behavior: unknown): void; clear(): void };
    update(delta: number): void;
  }
  export class ArriveBehavior { constructor(target: Vector3, deceleration?: number, tolerance?: number); weight: number }
  export class SeparationBehavior { constructor(entities?: Vehicle[]); weight: number }
  export class SeekBehavior { constructor(target: Vector3); weight: number }
  export class FleeBehavior { constructor(target: Vector3, panicDistance?: number); weight: number }
  export class WanderBehavior { constructor(); weight: number }
}
