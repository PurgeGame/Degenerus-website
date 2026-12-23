// The battle window of the /learn/craps/ demo: the app's real <app-craps-table>, full size over the page. The
// shell (craps.js) calls `crapsDemo.prepare()` with the visitor's chips. craps-field-worker.js then makes a
// battle, and the app's own replay path (`prepareCrapsReplayTable`) reads it through an in-memory fetch.
// No wallet, no RPC, no API.
//
// If the app's engine version moves on, update the engine name in craps-field-worker.js and the pins in
// craps-table.html.

import { prepareCrapsReplayTable } from '/app/craps/replay-adapter.js';
import { simAvatarUrl } from '/app/app/sim-avatar.js';
import '/app/components/app-craps-table.js';

const YOU = '0x00000000000000000000000000000000000000fe';
const host = document.querySelector('app-craps-table');

// Invented names with the app's own generated avatars; the visitor gets the Degenerus flame.
const cast = fetch('/learn/demos/data/craps-cast.json').then((response) => response.json());
const profiles = cast.then((members) => new Map([
  [YOU, { name: 'You', avatar: '/whitepaper/flame-logo.svg' }],
  ...members.map(({ address, name, sim }) => [address, { name, avatar: simAvatarUrl(address, sim, name) }]),
]));

let worker = null;
let jobs = 0;

function generate(request) {
  worker ??= new Worker('/learn/demos/craps-field-worker.js', { type: 'module' });
  const id = ++jobs;
  return new Promise((resolve, reject) => {
    const done = ({ data }) => {
      if (data.id !== id) return;
      worker.removeEventListener('message', done);
      if (data.error) reject(new Error(data.error)); else resolve(data.battle);
    };
    worker.addEventListener('message', done);
    worker.addEventListener('error', (event) => reject(new Error(event.message || 'worker failed')), { once: true });
    worker.postMessage({ id, request });
  });
}

/**
 * Make one battle on fresh dice: the visitor's chips against `entrants - 1` other players. Resolves with a
 * function that opens it on the table and calls `onClose` when the visitor leaves.
 */
async function prepare({ entrants, ...request }) {
  const rivals = (await cast).map((member) => member.address);
  for (let index = rivals.length - 1; index > 0; index -= 1) {
    const pick = Math.floor(Math.random() * (index + 1));
    [rivals[index], rivals[pick]] = [rivals[pick], rivals[index]];
  }
  const battle = await generate({ ...request, players: [YOU, ...rivals.slice(0, entrants - 1)] });
  const files = new Map(battle.files);
  const prepared = await prepareCrapsReplayTable({
    battleKey: battle.battleKey,
    viewerBetId: battle.viewerBetId,
    chainId: battle.chainId,
    contract: battle.contract,
    runtimeCodeHashes: [battle.runtimeCodeHash],
    fetchImpl: async (path) => {
      const body = files.get(new URL(path, location.origin).pathname) ?? JSON.stringify(battle.pointer);
      return { ok: true, status: 200, json: async () => JSON.parse(body) };
    },
    battleWinner: battle.winner,
    battleWinnerBetId: battle.winnerBetId,
    battleWinningStop: battle.winningStop,
    hottestShooterAward: battle.hottest,
    loadProfiles: async () => profiles,
    loadEntryBoonPercent: async () => 0,
    loadSettlementWord: async () => { throw new Error('offline'); },
  });
  if (!prepared.ready) throw new Error('replay not ready');
  return (onClose) => prepared.open({
    open: (options) => host.open({ ...options, onResolutionAcknowledged: undefined, onClose }),
  });
}

window.crapsDemo = Object.freeze({ prepare });
