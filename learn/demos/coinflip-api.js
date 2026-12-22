// Replaces /app/app/api.js in the demo: JSON reads come from the in-memory game.
export * from 'demo-app-api';
import { apiJSON } from '/learn/demos/coinflip-game.js';
export const fetchJSON = (path) => apiJSON(path);
