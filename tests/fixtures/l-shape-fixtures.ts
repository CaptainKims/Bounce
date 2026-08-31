/** Uncentered L-shape pieces in local space (two rectangles). */
export function lShapeFixturesUncentered() {
  return [
    {
      localVertices: [
        { x: -20, y: -20 },
        { x: 20, y: -20 },
        { x: 20, y: -10 },
        { x: -20, y: -10 },
      ],
    },
    {
      localVertices: [
        { x: -20, y: -10 },
        { x: -10, y: -10 },
        { x: -10, y: 20 },
        { x: -20, y: 20 },
      ],
    },
  ];
}
