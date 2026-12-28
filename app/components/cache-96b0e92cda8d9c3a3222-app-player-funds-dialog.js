var $=Object.defineProperty;var u=(a,t)=>$(a,"name",{value:t,configurable:!0});import{formatEther as L,parseEther as T}from"ethers";import{ETH_DIVISOR as C}from"../app/chain-config.js";import{dismissOnBackdrop as N}from"../app/backdrop-dismiss.js";import{claimEthAmount as F,claimFlip as O,readClaimableEth as P}from"../app/claims.js";import{readClaimableCoinflip as M}from"../app/coinflip.js";import{bafCover as R,readVisibleClaimableFlip as B,RESULT_COVER_EVENT as I}from"../app/result-cover.js";import{resultWaiting as D}from"../app/unwatched-results.js";import{donateVrf as U,vrfDonationCredit as V,readVrfDonationState as W}from"../app/vrf-donation.js?rev=native-vrf-20261025";import{normalizePlayerFundsMode as G,PLAYER_FUNDS_OPEN_EVENT as w}from"../app/player-funds.js";import{get as Y,getActingAddress as z,subscribe as Q}from"../app/store.js";import{compactUiError as X}from"../app/ui-error.js";function q(a){return String(a??"").replace(/0+$/,"").replace(/\.$/,"")||"0"}u(q,"_trim");function m(a){try{return q(L(BigInt(a||0)*C))}catch{return"0"}}u(m,"_ethInput");function h(a){try{return q(L(BigInt(a||0)))}catch{return"0"}}u(h,"_tokenInput");function E(a){try{return T(String(a??"").trim())/C}catch{return null}}u(E,"_parseEthInput");function g(a){try{return T(String(a??"").trim())}catch{return null}}u(g,"_parseTokenInput");const S=[[1000000000000n,"T"],[1000000000n,"B"],[1000000n,"M"],[1000n,"K"]];function A(a,t){const i=/^(\d+)(?:\.(\d+))?$/.exec(String(a??"").trim());if(!i)return`0 ${t}`;const e=BigInt(i[1]||0),s=i[2]||"";let n=S.findIndex(([l])=>e>=l);if(n>=0){const l=e*1000000n+BigInt((s+"000000").slice(0,6));let[r,f]=S[n],c=(l*100n+r*500000n)/(r*1000000n);c>=100000n&&n>0&&([r,f]=S[--n],c=(l*100n+r*500000n)/(r*1000000n));const d=c/100n,p=String(c%100n).padStart(2,"0").replace(/0+$/,"");return`${d.toLocaleString("en-US")}${p?`.${p}`:""}${f} ${t}`}const o=s.slice(0,4).replace(/0+$/,"");return e===0n&&!o&&/[1-9]/.test(s)?`<0.0001 ${t}`:`${e.toLocaleString("en-US")}${o?`.${o}`:""} ${t}`}u(A,"_compactAmountLabel");function v(a,t,i){if(!a)return;if(t==null){a.textContent="—",a.removeAttribute("title"),a.removeAttribute("aria-label");return}const e=`${t} ${i}`;a.textContent=A(t,i),a.setAttribute("title",`Exact balance: ${e}`),a.setAttribute("aria-label",`Available balance: ${e}`)}u(v,"_paintBalance");class j extends HTMLElement{static{u(this,"AppPlayerFundsDialog")}#b=!1;#r=!1;#a="flip";#s=null;#e=null;#i=null;#n=null;#t=null;#d={eth:!1,flip:!1};#f=!1;#g=!1;#S=!1;#m=0;#o=null;#u=null;#v=null;connectedCallback(){this.#b||(this.#b=!0,this.#_(),this.#L(),globalThis.location?.hash==="#fund-rng"&&this.open("vrf"),this.#o=t=>this.open(t?.detail?.mode),typeof document<"u"&&(document.addEventListener?.(w,this.#o),this.#u=()=>{this.#r&&!this.#s&&this.#c({seed:this.#i==null})},document.addEventListener?.(I,this.#u)),this.#v=Q("connected.address",()=>{this.#r&&this.#c({seed:!1})}))}disconnectedCallback(){this.#o&&typeof document<"u"&&(document.removeEventListener?.(w,this.#o),document.removeEventListener?.(I,this.#u));try{this.#v?.()}catch{}this.#o=null,this.#u=null,this.#v=null,this.#m+=1,this.#b=!1}open(t="flip"){this.#a=G(t),this.#r=!0,this.#f=!1,this.#h(""),this.#p(),this.#c({seed:!0})}#y(){this.#s||(this.#r=!1,this.#h(""),this.#p())}#_(){this.innerHTML=`
      <div class="pfd-backdrop" data-bind="pfd-backdrop" hidden>
        <section class="pfd-card" role="dialog" aria-modal="true" aria-labelledby="pfd-title">
          <button type="button" class="pfd-close" data-bind="pfd-close" aria-label="Close funds popup">×</button>
          <header class="pfd-head">
            <span class="pfd-head__mark"><img src="/whitepaper/flame-logo-split.svg" alt="" aria-hidden="true"></span>
            <span class="pfd-head__copy">
              <small data-bind="pfd-kicker">PROTOCOL FUNDS</small>
              <h2 id="pfd-title" data-bind="pfd-title">Claim FLIP</h2>
              <p data-bind="pfd-subtitle">Move settled winnings to your wallet.</p>
            </span>
          </header>
          <div class="pfd-section" data-bind="pfd-eth-section" hidden>
            <article class="pfd-balance pfd-balance--eth">
              <header class="pfd-asset-head">
                <span class="pfd-asset">
                  <span class="pfd-asset__icon"><img src="/shared/eth-blue.svg" alt="" aria-hidden="true"></span>
                  <span class="pfd-asset__name"><strong>ETH</strong></span>
                </span>
                <span class="pfd-available"><small>AVAILABLE</small><strong data-bind="pfd-eth-balance">—</strong></span>
              </header>
              <div class="pfd-input-row">
                <label class="pfd-amount-field">
                  <input type="text" inputmode="decimal" name="pfd-eth" value="0" autocomplete="off" spellcheck="false" aria-label="ETH amount to claim">
                  <span aria-hidden="true">ETH</span>
                </label>
                <button type="button" data-bind="pfd-eth-max">MAX</button>
                <button type="button" data-write data-bind="pfd-eth-claim">CLAIM ETH</button>
              </div>
            </article>
          </div>
          <div class="pfd-section" data-bind="pfd-flip-section">
            <article class="pfd-balance pfd-balance--flip">
              <header class="pfd-asset-head">
                <span class="pfd-asset">
                  <span class="pfd-asset__icon"><img src="/whitepaper/flame-logo-split.svg" alt="" aria-hidden="true"></span>
                  <span class="pfd-asset__name"><strong>FLIP</strong><small>SETTLED COINFLIP WINS</small></span>
                </span>
                <span class="pfd-available"><small>AVAILABLE</small><strong data-bind="pfd-flip-balance">—</strong></span>
              </header>
              <div class="pfd-input-row">
                <label class="pfd-amount-field">
                  <input type="text" inputmode="decimal" name="pfd-flip" value="0" autocomplete="off" spellcheck="false" aria-label="FLIP amount to claim">
                  <span aria-hidden="true">FLIP</span>
                </label>
                <button type="button" data-bind="pfd-flip-max">MAX</button>
                <button type="button" data-write data-bind="pfd-flip-claim">CLAIM FLIP</button>
              </div>
            </article>
          </div>
          <div class="pfd-section pfd-vrf" data-bind="pfd-vrf-section" hidden>
            <div class="pfd-vrf__stats">
              <span><small>WALLET</small><strong data-bind="pfd-vrf-balance">—</strong></span>
              <span><small>RNG CREDIT</small><strong data-bind="pfd-vrf-credit">—</strong></span>
            </div>
            <div class="pfd-vrf__quote" data-bind="pfd-vrf-quote" data-state="ready" aria-live="polite">
              <span><small>CREDIT RATE</small><strong data-bind="pfd-vrf-multiplier">—</strong></span>
              <span class="pfd-vrf__conversion">
                <small>YOUR QUOTE</small>
                <strong><output data-bind="pfd-vrf-quote-input">0 ETH</output><i aria-hidden="true">→</i><output data-bind="pfd-vrf-quote-reward">— ETH credit</output></strong>
              </span>
            </div>
            <p>Funds the Chainlink subscription with network ETH. You receive 25% as nonwithdrawable RNG credit.</p>
            <div class="pfd-input-row">
              <label class="pfd-amount-field">
                <input type="text" inputmode="decimal" name="pfd-vrf" value="0" autocomplete="off" spellcheck="false" aria-label="ETH amount to donate">
                <span aria-hidden="true">ETH</span>
              </label>

              <button type="button" data-write data-bind="pfd-vrf-donate">DONATE ETH</button>
            </div>
          </div>
          <p class="pfd-waiting" data-bind="pfd-waiting" hidden>
            <span data-bind="pfd-waiting-copy">Today's flip isn't counted here until you watch it land.</span>
            <button type="button" data-bind="pfd-waiting-show">SHOW IT NOW</button>
          </p>
          <p class="pfd-error" data-bind="pfd-error" hidden role="alert"></p>
        </section>
      </div>
    `}#L(){this.querySelector('[data-bind="pfd-close"]')?.addEventListener("click",()=>this.#y()),N(this.querySelector('[data-bind="pfd-backdrop"]'),()=>this.#y()),this.querySelector('[data-bind="pfd-eth-max"]')?.addEventListener("click",()=>{const t=this.querySelector('[name="pfd-eth"]');t&&(t.value=m(this.#i??0n)),this.#l()}),this.querySelector('[data-bind="pfd-flip-max"]')?.addEventListener("click",()=>{const t=this.querySelector('[name="pfd-flip"]');t&&(t.value=h(this.#n??0n)),this.#l()}),this.querySelector('[data-bind="pfd-waiting-show"]')?.addEventListener("click",()=>{this.#s||(this.#f=!0,this.#c({seed:!0}))});for(const t of["pfd-eth","pfd-flip","pfd-vrf"])this.querySelector(`[name="${t}"]`)?.addEventListener("input",()=>this.#l());this.querySelector('[data-bind="pfd-eth-claim"]')?.addEventListener("click",()=>this.#E("eth")),this.querySelector('[data-bind="pfd-flip-claim"]')?.addEventListener("click",()=>this.#E("flip")),this.querySelector('[data-bind="pfd-vrf-donate"]')?.addEventListener("click",()=>this.#E("vrf")),this.addEventListener("keydown",t=>{t?.key==="Escape"&&this.#y()})}async#c({seed:t=!1}={}){const i=z(),e=i?String(i).toLowerCase():null;e!==this.#e&&(this.#i=this.#n=null,this.#t=null,this.#d={eth:!1,flip:!1},this.#f=!1),this.#e=e,this.#p();const s=++this.#m;if(!this.#e){this.#i=0n,this.#n=0n,this.#t={balanceWei:0n,creditWei:0n},this.#p();return}const n=this.#f,[o,l,r,f]=await Promise.allSettled([P({player:this.#e,live:n}),n?M({player:this.#e}).then(d=>({wei:d,covered:!1})):B({player:this.#e}),W({player:Y("connected.address")}),n?null:R(this.#e)]);if(s!==this.#m)return;const c=!n&&D("eth",this.#e);if(this.#d={eth:f.value!=null||c,flip:l.value?.covered===!0},this.#S=c,this.#g=f.value?.unknown===!0&&!this.#d.flip&&!c,this.#i=o.status==="fulfilled"&&o.value!=null?BigInt(o.value):null,this.#n=l.status==="fulfilled"&&l.value?.wei!=null?BigInt(l.value.wei):null,this.#t=r.status==="fulfilled"?r.value:null,t){const d=this.querySelector('[name="pfd-eth"]'),p=this.querySelector('[name="pfd-flip"]');d&&(d.value=m(this.#i??0n)),p&&(p.value=h(this.#n??0n))}this.#p()}#h(t){const i=this.querySelector('[data-bind="pfd-error"]');i&&(i.textContent=String(t||""),i.hidden=!t)}#p(){const t=this.querySelector('[data-bind="pfd-backdrop"]');t&&(t.hidden=!this.#r);const i=this.querySelector('[data-bind="pfd-eth-section"]'),e=this.querySelector('[data-bind="pfd-flip-section"]'),s=this.querySelector('[data-bind="pfd-vrf-section"]'),n=this.#a==="cashout";i&&(i.hidden=!n&&this.#a!=="eth"),e&&(e.hidden=!n&&this.#a!=="flip"),s&&(s.hidden=this.#a!=="vrf");const o=this.querySelector('[data-bind="pfd-waiting"]');if(o){o.hidden=!(this.#d.eth&&(n||this.#a==="eth")||this.#d.flip&&(n||this.#a==="flip"));const _=this.querySelector('[data-bind="pfd-waiting-copy"]');_&&(_.textContent=this.#g?"Still checking today's flip.":this.#S&&this.#a!=="flip"?"Results you haven't watched aren't counted here yet.":"Today's flip isn't counted here until you watch it land.")}const l={cashout:["ETH & FLIP","Cash out","Send ETH and FLIP to your wallet."],eth:["ETH CASHOUT","Claim ETH","Move claimable ETH to your wallet."],flip:["COINFLIP FUNDS","Claim FLIP","Move settled winnings to your wallet."],vrf:["GAME RANDOMNESS","Fund RNG","Top up the protocol RNG subscription."]},[r,f,c]=l[this.#a]||l.flip,d=this.querySelector('[data-bind="pfd-kicker"]'),p=this.querySelector('[data-bind="pfd-title"]'),b=this.querySelector('[data-bind="pfd-subtitle"]');d&&(d.textContent=r),p&&(p.textContent=f),b&&(b.textContent=c);const y=this.querySelector('[data-bind="pfd-eth-balance"]'),k=this.querySelector('[data-bind="pfd-flip-balance"]'),H=this.querySelector('[data-bind="pfd-vrf-balance"]'),x=this.querySelector('[data-bind="pfd-vrf-credit"]');v(y,this.#i==null?null:m(this.#i),"ETH"),v(k,this.#n==null?null:h(this.#n),"FLIP"),v(H,this.#t==null?null:h(this.#t.balanceWei),"ETH"),v(x,this.#t==null?null:h(this.#t.creditWei),"ETH"),this.#l()}#l(){const t=!!this.#e,i=E(this.querySelector('[name="pfd-eth"]')?.value),e=g(this.querySelector('[name="pfd-flip"]')?.value),s=g(this.querySelector('[name="pfd-vrf"]')?.value);this.#T(s);const n=[["pfd-eth-claim",i,this.#i,"CLAIM ETH","CLAIMING…","eth"],["pfd-flip-claim",e,this.#n,"CLAIM FLIP","CLAIMING…","flip"],["pfd-vrf-donate",s,this.#t?.balanceWei,"DONATE ETH","DONATING…","vrf"]];for(const[o,l,r,f,c,d]of n){const p=this.querySelector(`[data-bind="${o}"]`);if(!p)continue;const b=d!=="vrf"||this.#t?.subscriptionReady&&!this.#t?.gameOver,y=t&&b&&l!=null&&l>0n&&r!=null&&(d==="vrf"?l<r:l<=r);p.disabled=!!this.#s||!y,p.textContent=this.#s===d?c:f}}#T(t){const i=this.querySelector('[data-bind="pfd-vrf-quote-input"]'),e=this.querySelector('[data-bind="pfd-vrf-quote-reward"]'),s=this.querySelector('[data-bind="pfd-vrf-multiplier"]');s&&(s.textContent="25%"),i&&(i.textContent=t==null?"— ETH":`${h(t)} ETH`),e&&(e.textContent=t==null?"— ETH credit":`${h(V(t))} ETH credit`)}async#E(t){if(this.#s||!this.#e||t==="vrf"&&(!this.#t?.subscriptionReady||this.#t?.gameOver))return;const i=this.querySelector(`[name="pfd-${t}"]`),e=t==="eth"?E(i?.value):g(i?.value),s=t==="eth"?this.#i:t==="flip"?this.#n:this.#t?.balanceWei;if(!(e==null||e<=0n||s==null||e>s)){this.#s=t,this.#h(""),this.#l();try{t==="eth"?await F({player:this.#e,amount:e}):t==="flip"?await O({player:this.#e,amount:e}):await U({amount:e}),await this.#c({seed:!0})}catch(n){this.#h(X(n,`${t==="vrf"?"Donation":"Claim"} did not go through.`))}finally{this.#s=null,this.#l()}}}}typeof customElements<"u"&&!customElements.get("app-player-funds-dialog")&&customElements.define("app-player-funds-dialog",j);export{A as formatCompactFundsLabel,m as formatClaimEthInput,E as parseClaimEthInput};
//# sourceMappingURL=app-player-funds-dialog.js.map
