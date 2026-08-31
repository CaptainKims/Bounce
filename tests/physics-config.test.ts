import { describe, expect, it } from "vitest";
import { createPhysicsBody } from "../src/physics/model/body-factory";
import {
  removeBodyByNodeId,
  syncConfigWithChildren,
  upsertBody,
} from "../src/physics/model/config-sync";
import { createEmptyPhysicsDocument } from "../src/physics/model/physics-document";
import {
  clampBody,
  parsePhysicsDocument,
  serializePhysicsDocument,
} from "../src/physics/model/serialization";
import {
  applyBodyAssignment,
  applyBodyProperties,
  applyWorldSettings,
} from "../src/main/handlers/config-handlers";

describe("parsePhysicsDocument", () => {
  it("parses valid config JSON", () => {
    const config = createEmptyPhysicsDocument("frame-1");
    const result = parsePhysicsDocument(serializePhysicsDocument(config));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.sceneFrameId).toBe("frame-1");
      expect(result.config.world.fps).toBe(60);
    }
  });

  it("rejects malformed JSON", () => {
    const result = parsePhysicsDocument("{ not json");
    expect(result.ok).toBe(false);
  });

  it("rejects unsupported version", () => {
    const result = parsePhysicsDocument(
      JSON.stringify({ version: 99, sceneFrameId: "x", world: {}, bodies: {}, joints: [] }),
    );
    expect(result.ok).toBe(false);
  });
});

describe("syncConfigWithChildren", () => {
  it("removes bodies for deleted child nodes", () => {
    const body = createPhysicsBody("node-1", "RECTANGLE", "dynamic");
    expect(body).not.toBeNull();

    const config = upsertBody(createEmptyPhysicsDocument("frame-1"), body!);
    const synced = syncConfigWithChildren(config, "frame-1", ["node-2"]);

    expect(synced.prunedBodyIds).toHaveLength(1);
    expect(Object.keys(synced.config.bodies)).toHaveLength(0);
  });

  it("repairs scene frame id without wiping bodies", () => {
    const body = createPhysicsBody("node-1", "RECTANGLE", "static");
    expect(body).not.toBeNull();

    const config = upsertBody(createEmptyPhysicsDocument("frame-a"), body!);
    const synced = syncConfigWithChildren(config, "frame-b", ["node-1"]);

    expect(synced.wasReset).toBe(false);
    expect(synced.repairedFrameId).toBe(true);
    expect(synced.config.sceneFrameId).toBe("frame-b");
    expect(Object.keys(synced.config.bodies)).toHaveLength(1);
    expect(Object.values(synced.config.bodies)[0].role).toBe("static");
  });

  it("does not wipe all bodies when frame children are temporarily unavailable", () => {
    const body = createPhysicsBody("node-1", "RECTANGLE", "dynamic");
    expect(body).not.toBeNull();

    const config = upsertBody(createEmptyPhysicsDocument("frame-1"), body!);
    const synced = syncConfigWithChildren(config, "frame-1", []);

    expect(synced.prunedBodyIds).toHaveLength(0);
    expect(Object.keys(synced.config.bodies)).toHaveLength(1);
  });
});

describe("config handlers", () => {
  it("assigns and updates a dynamic body", () => {
    let config = createEmptyPhysicsDocument("frame-1");

    const assigned = applyBodyAssignment(
      config,
      "node-1",
      "RECTANGLE",
      "dynamic",
    );
    expect(assigned.error).toBeUndefined();
    config = assigned.config;

    const updated = applyBodyProperties(config, "node-1", {
      restitution: 0.9,
    });
    expect(updated.error).toBeUndefined();
    config = updated.config;

    const body = Object.values(config.bodies)[0];
    expect(body.role).toBe("dynamic");
    expect(body.restitution).toBe(0.9);
  });

  it("unassigns a body", () => {
    const assigned = applyBodyAssignment(
      createEmptyPhysicsDocument("frame-1"),
      "node-1",
      "ELLIPSE",
      "static",
    );
    const cleared = applyBodyAssignment(
      assigned.config,
      "node-1",
      "ELLIPSE",
      "none",
    );
    expect(Object.keys(cleared.config.bodies)).toHaveLength(0);
  });

  it("clamps world settings", () => {
    const config = applyWorldSettings(createEmptyPhysicsDocument("frame-1"), {
      gravityX: 999,
      gravityY: -999,
      duration: 999,
      fps: 999,
      frameBoundsAsWalls: true,
      wallThickness: 48,
    });

    expect(config.world.gravity.x).toBeLessThanOrEqual(50);
    expect(config.world.fps).toBeLessThanOrEqual(240);
    expect(config.world.frameBoundsAsWalls).toBe(true);
    expect(config.world.wallThickness).toBe(48);
  });

  it("assigns kinematic (Animated) bodies", () => {
    const assigned = applyBodyAssignment(
      createEmptyPhysicsDocument("frame-1"),
      "node-1",
      "RECTANGLE",
      "kinematic",
    );
    expect(assigned.error).toBeUndefined();
    expect(Object.values(assigned.config.bodies)[0].role).toBe("kinematic");
  });

  it("clamps restitution to 0..1", () => {
    const assigned = applyBodyAssignment(
      createEmptyPhysicsDocument("frame-1"),
      "node-1",
      "RECTANGLE",
      "dynamic",
    );
    const updated = applyBodyProperties(assigned.config, "node-1", {
      restitution: 5,
    });
    expect(Object.values(updated.config.bodies)[0].restitution).toBe(1);
  });
});

describe("removeBodyByNodeId", () => {
  it("removes an existing body", () => {
    const body = clampBody(createPhysicsBody("node-1", "RECTANGLE", "dynamic")!);
    const config = upsertBody(createEmptyPhysicsDocument("frame-1"), body);
    const next = removeBodyByNodeId(config, "node-1");
    expect(Object.keys(next.bodies)).toHaveLength(0);
  });
});
