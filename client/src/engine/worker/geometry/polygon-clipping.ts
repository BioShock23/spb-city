// @ts-nocheck
import ClipperLib from 'clipper-lib';
import { triangulate } from './triangulation.ts';

export const clipperScale = 100;

export const toClipperPath = (points, originX: number, originY: number) => {
  const path = [];
  for (let i = 0; i < points.length; i += 2) {
    path.push({
      X: Math.round((points[i] - originX) * clipperScale),
      Y: Math.round((points[i + 1] - originY) * clipperScale),
    });
  }
  return path;
};

export const clipPaths = (operation: number, subjects, clips, fillType = 1) => {
  const clipper = new ClipperLib.Clipper();
  const solution = new ClipperLib.Paths();
  clipper.AddPaths(subjects, 0, true);
  if (clips.length) {
    clipper.AddPaths(clips, 1, true);
  }
  clipper.Execute(operation, solution, fillType, fillType);
  return solution;
};

export const clipToPolygons = (operation: number, subjects, clips) => {
  const clipper = new ClipperLib.Clipper();
  const tree = new ClipperLib.PolyTree();
  clipper.AddPaths(subjects, 0, true);
  if (clips.length) {
    clipper.AddPaths(clips, 1, true);
  }
  clipper.Execute(operation, tree, 1, 1);
  return ClipperLib.JS.PolyTreeToExPolygons(tree);
};

export const offsetPaths = (paths, distance: number, endStyle: number, joinType = 1) => {
  const offsetter = new ClipperLib.ClipperOffset(2, 12);
  const solution = new ClipperLib.Paths();
  offsetter.AddPaths(paths, joinType, endStyle ? (endStyle == 2 ? 2 : 1) : 4);
  offsetter.Execute(solution, distance * clipperScale);
  return solution;
};

/** триангулирует многоугольник с дырами в меш */
export const triangulatePolygon = (builder, polygon, addVertex) => {
  const flat = [];
  const holes = [];
  const pushRing = (ring) => {
    for (const point of ring) {
      flat.push(point.X / clipperScale, point.Y / clipperScale);
    }
  };
  pushRing(polygon.outer);
  for (const hole of polygon.holes) {
    holes.push(flat.length / 2);
    pushRing(hole);
  }
  const triangles = triangulate(flat, holes);
  const vertices = [];
  for (let i = 0; i < flat.length; i += 2) {
    vertices.push(addVertex(flat[i], flat[i + 1]));
  }
  for (let i = 0; i < triangles.length; i += 3) {
    addUpwardTriangle(builder, vertices[triangles[i]], vertices[triangles[i + 1]], vertices[triangles[i + 2]]);
  }
};

export const addUpwardTriangle = (builder, cornerA: number, cornerB: number, cornerC: number) => {
  const positions = builder.positions;
  const pointAt = (index: number) => [positions[index * 4], positions[index * 4 + 2]];
  const [ax, az] = pointAt(cornerA);
  const [bx, bz] = pointAt(cornerB);
  const [cx, cz] = pointAt(cornerC);
  if ((bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0) {
    builder.indices.pushTriangle(cornerA, cornerC, cornerB);
  } else {
    builder.indices.pushTriangle(cornerA, cornerB, cornerC);
  }
};
