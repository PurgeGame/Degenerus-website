var r=Object.defineProperty;var t=(n,e)=>r(n,"name",{value:e,configurable:!0});const s=new Set([5,17e3,560048,11155111,84532,421614,11155420,1337,31337]);export function isTestnetChain(n){const e=Number(n);return Number.isSafeInteger(e)&&s.has(e)}t(isTestnetChain,"isTestnetChain");
//# sourceMappingURL=testnet-chains.js.map
