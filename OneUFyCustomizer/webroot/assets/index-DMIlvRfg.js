(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))s(i);new MutationObserver(i=>{for(const o of i)if(o.type==="childList")for(const a of o.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&s(a)}).observe(document,{childList:!0,subtree:!0});function n(i){const o={};return i.integrity&&(o.integrity=i.integrity),i.referrerPolicy&&(o.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?o.credentials="include":i.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function s(i){if(i.ep)return;i.ep=!0;const o=n(i);fetch(i.href,o)}})();const b=[{category:"icons",title:"Icon Packs",subtitle:"Install an LSPosed icon pack for the complete status bar",folderName:"IconPack",icon:"Sparkles",defaultItemId:""},{category:"wifi",title:"Wi-Fi Icons",subtitle:"Install an LSPosed Wi-Fi icon style",folderName:"Wifi",icon:"Wifi",defaultItemId:""},{category:"signal",title:"Signal Icons",subtitle:"Install an LSPosed cellular signal icon style",folderName:"Signal",icon:"Signal",defaultItemId:""}],E={ios:"iOS",emui:"EMUI",dnd:"DND",oxygenosold:"OxygenOS Old",inline:"InLine",inline2:"InLine 2"};function B(e){const t=e.replace(/\.apk$/i,"").replace(/-(?:wifi|signal|pack|iconpack)$/i,"").replace(/[_\-]+/g," ").trim(),n=t.toLowerCase().replace(/\s+/g,"");return E[n]?E[n]:t.split(" ").map(s=>E[s.toLowerCase()]||s.charAt(0).toUpperCase()+s.slice(1)).join(" ")}let z=0;function j(e){return`${e}_callback_${Date.now()}_${z++}`}function _(e,t){return typeof t>"u"&&(t={}),new Promise((n,s)=>{const i=j("exec");window[i]=(a,r,c)=>{n({errno:a,stdout:r,stderr:c}),o(i)};function o(a){delete window[a]}try{ksu.exec(e,JSON.stringify(t),i)}catch(a){s(a),o(i)}})}function C(e){ksu.toast(e)}let Y=0;function q(e){return`${e}_callback_${Date.now()}_${Y++}`}function M(e,t={}){return new Promise((n,s)=>{const i=q("exec");window[i]=(a,r,c)=>{n({errno:a,stdout:r,stderr:c}),o(i)};function o(a){delete window[a]}try{typeof ksu<"u"?ksu.exec(e,JSON.stringify(t),i):n({errno:1,stdout:"",stderr:"ksu is not defined"})}catch(a){s(a),o(i)}})}function T(e){typeof ksu<"u"?ksu.toast(e):console.log(e)}function y(){return typeof window.ksu<"u"}async function d(e){if(y())try{if(typeof M=="function"){const n=await M(e);return{errno:n.errno??n.code??0,stdout:n.stdout||"",stderr:n.stderr||""}}if(typeof _=="function"){const n=await _(e);return{errno:n.errno??n.code??0,stdout:n.stdout||"",stderr:n.stderr||""}}const t=window.ksu;if(t&&typeof t.exec=="function"){const n=await t.exec(e);return typeof n=="string"?{errno:0,stdout:n,stderr:""}:n}}catch(t){return console.error("[OneUFy Bridge] Root exec failed:",t),{errno:1,stdout:"",stderr:t instanceof Error?t.message:String(t)}}return console.log("[OneUFy Mock Bridge] Executing command:",e),Q(e)}function N(e){if(y())try{if(typeof T=="function"){T(e);return}if(typeof C=="function"){C(e);return}const t=window.ksu;if(t!=null&&t.toast){t.toast(e);return}}catch(t){console.warn("[OneUFy Bridge] Toast call failed:",t)}console.log("[OneUFy Mock Bridge] Toast:",e)}function J(){var e,t,n;if(y())try{const s=window;(e=s.ksu)!=null&&e.enableEdgeToEdge?s.ksu.enableEdgeToEdge():(t=s.ksu)!=null&&t.enableInsets&&s.ksu.enableInsets(),(n=s.ksu)!=null&&n.fullScreen&&s.ksu.fullScreen(!0)}catch(s){console.warn("[OneUFy Bridge] Inset initialization warning:",s)}}const h={"assets/Wifi/.on":"true","assets/Wifi/.selected":"OneUFy-AirrO-Wifi.apk"};async function Q(e){if(await new Promise(t=>setTimeout(t,120)),e.includes("getprop ro.product.model"))return{errno:0,stdout:`SM-S928B (Galaxy S24 Ultra)
`,stderr:""};if(e.includes("getprop ro.product.brand"))return{errno:0,stdout:`Samsung
`,stderr:""};if(e.includes("getprop ro.build.version.release"))return{errno:0,stdout:`14
`,stderr:""};if(e.includes("getprop ro.build.version.sep"))return{errno:0,stdout:`150100
`,stderr:""};if(e.includes("getprop ro.build.version.oneui"))return{errno:0,stdout:`6.1
`,stderr:""};if(e.startsWith("[ -f")||e.startsWith("test -f")){const t=e.match(/(?:assets|overlay|modules\/OneUFy)\/([^'"]+)/),n=t?t[1]:"";return{errno:Object.keys(h).some(i=>i.includes(n))?0:1,stdout:"",stderr:""}}return e.includes("ls")&&e.includes("/assets/")?{errno:0,stdout:"",stderr:""}:e.includes("touch")||e.includes("echo")?(e.includes(".on")&&(e.includes("assets/Wifi")&&(h["assets/Wifi/.on"]="true"),e.includes("assets/Signal")&&(h["assets/Signal/.on"]="true"),e.includes("assets/IconPack")&&(h["assets/IconPack/.on"]="true")),{errno:0,stdout:"",stderr:""}):e.includes("rm -f")||e.includes("rm -rf")?(e.includes("assets/Wifi/.on")&&delete h["assets/Wifi/.on"],e.includes("assets/Signal/.on")&&delete h["assets/Signal/.on"],e.includes("assets/IconPack/.on")&&delete h["assets/IconPack/.on"],{errno:0,stdout:"",stderr:""}):e.includes("systemui")||e.includes("killall")?{errno:0,stdout:`SystemUI restarted
`,stderr:""}:{errno:0,stdout:`OK
`,stderr:""}}const D=`
MODDIR="/data/adb/modules/OneUFy"
if [ ! -d "$MODDIR" ] && [ -d "/data/adb/modules_update/OneUFy" ]; then
  MODDIR="/data/adb/modules_update/OneUFy"
fi
`,X={icons:"IconPack",wifi:"Wifi",signal:"Signal"};function Z(e,t){const n=X[e],s=B(t);return{id:t.replace(/\.apk$/i,""),name:s,category:e,filename:t,folderName:n,description:`LSPosed ${e==="icons"?"icon pack":`${e} icon`} application`,previewVariant:t.replace(/\.apk$/i,"")}}async function ee(){y()?(N("Rebooting device..."),await d("/system/bin/svc power reboot || reboot")):(N("Simulating device reboot..."),console.log("[OneUFy Mock] Reboot triggered"))}async function U(){if(!y()){console.log("[OneUFy Mock] SystemUI restarted");return}N("Restarting SystemUI..."),await d("killall com.android.systemui 2>/dev/null || pkill -f com.android.systemui 2>/dev/null || true")}function te(e,t){const n=parseInt(e,10);if(!isNaN(n)&&n>0){if(n>=1e4){const o=Math.floor(n/1e4),a=n%1e4,r=a>=5e3||a>=500?5:a>0?Math.floor(a/1e3)||1:0;return{display:`One UI ${o}.${r}`,numeric:o+r/10}}const i=parseFloat(e);return{display:`One UI ${e}`,numeric:isNaN(i)?7:i}}const s=parseInt(t,10);if(!isNaN(s)&&s>9e4){const i=Math.floor((s-9e4)/1e4),o=(s-9e4)%1e4,a=o>=5e3||o===500?5:o>0?Math.floor(o/1e3)||1:0;return{display:`One UI ${i}.${a}`,numeric:i+a/10}}return{display:"One UI 7.0",numeric:7}}async function ne(){const e=await d("getprop ro.product.brand; getprop ro.product.manufacturer"),t=await d("getprop ro.product.model; getprop ro.product.device; getprop ro.product.marketname"),n=await d("getprop ro.build.version.release"),s=await d("getprop ro.build.version.sdk"),i=await d("getprop ro.build.version.sep"),o=await d("getprop ro.build.version.oneui"),a=e.stdout.split(`
`)[0].trim()||"Samsung",r=t.stdout.split(`
`).map(O=>O.trim()).filter(Boolean)[0]||"Galaxy S24 Ultra",c=n.stdout.trim()||"15",I=s.stdout.trim()||"35",S=te(o.stdout.trim(),i.stdout.trim());let $="Preview Environment";if(y()){const O=await d("which apd 2>/dev/null; which magisk 2>/dev/null; which su 2>/dev/null");$=O.stdout.includes("apd")?"APatch":O.stdout.includes("magisk")?"Magisk":"KernelSU"}const L=(await d(`${D}[ -f "$MODDIR/module.prop" ] && grep '^version=' "$MODDIR/module.prop" | head -n 1 | cut -d= -f2`)).stdout.trim()||"v1.0.0";return{model:r,brand:a,androidVersion:`v${c} (API ${I})`,oneUiVersion:S.display,oneUiNumeric:S.numeric,moduleVersion:L,isSamsung:a.toLowerCase().includes("samsung")||r.toLowerCase().includes("sm-"),rootBackend:$}}async function se(e){const t={icons:[],wifi:[],signal:[]},n=`${D}
for DIR in IconPack Wifi Signal; do
  echo "---\${DIR}_FILES---"
  ls -1 "$MODDIR/assets/$DIR" 2>/dev/null | grep -i '\\.apk$'
done`;try{const s=await d(n);let i=null;const o={IconPack:"icons",Wifi:"wifi",Signal:"signal"};for(const a of s.stdout.split(`
`)){const r=a.trim(),c=r.match(/^---(IconPack|Wifi|Signal)_FILES---$/);if(c){i=o[c[1]];continue}i&&r.toLowerCase().endsWith(".apk")&&t[i].push(Z(i,r))}Object.keys(t).forEach(a=>t[a].sort((r,c)=>r.name.localeCompare(c.name)))}catch(s){console.warn("[OneUFy] APK scan failed:",s)}return t}async function ie(e){var o,a,r;const t={};for(const c of b){const I=e[c.category];t[c.category]={category:c.category,enabled:!1,selectedId:((o=I[0])==null?void 0:o.id)||null,selectedName:((a=I[0])==null?void 0:a.name)||null,selectedFilename:((r=I[0])==null?void 0:r.filename)||null,itemCount:I.length}}const n=`${D}
for DIR in IconPack Wifi Signal; do
  [ -f "$MODDIR/assets/$DIR/.on" ] && echo "\${DIR}_ON=1"
  [ -f "$MODDIR/assets/$DIR/.selected" ] && echo "\${DIR}_SEL=$(cat "$MODDIR/assets/$DIR/.selected")"
done`,s=await d(n),i={IconPack:"icons",Wifi:"wifi",Signal:"signal"};for(const c of s.stdout.split(`
`)){const S=c.trim().match(/^(IconPack|Wifi|Signal)_(ON|SEL)=(.*)$/);if(!S)continue;const $=i[S[1]];if(S[2]==="ON")t[$].enabled=!0;else{const k=e[$].find(L=>L.filename.toLowerCase()===S[3].trim().toLowerCase());k&&(t[$].selectedId=k.id,t[$].selectedName=k.name,t[$].selectedFilename=k.filename)}}return t}async function W(e){const t=`${D}
APK="$MODDIR/assets/${e.folderName}/${e.filename}"
if [ ! -f "$APK" ]; then echo "APK_NOT_FOUND"; exit 1; fi
if ! pm install -r "$APK" >/tmp/oneufy_pm_install.$$ 2>&1; then cat /tmp/oneufy_pm_install.$$; rm -f /tmp/oneufy_pm_install.$$; exit 1; fi
rm -f /tmp/oneufy_pm_install.$$
HASH=$(sha256sum "$APK" 2>/dev/null | awk '{print $1}')
PKG=""
while IFS= read -r ENTRY; do
  INSTALLED=$(printf '%s' "$ENTRY" | sed -n 's/^package:\\(.*\\)=.*$/\\1/p')
  CANDIDATE=$(printf '%s' "$ENTRY" | sed -n 's/^package:.*=//p')
  [ -z "$INSTALLED" ] && continue
  INSTALLED_HASH=$(sha256sum "$INSTALLED" 2>/dev/null | awk '{print $1}')
  if [ "$HASH" = "$INSTALLED_HASH" ]; then PKG="$CANDIDATE"; break; fi
done <<EOF
$(pm list packages -f 2>/dev/null)
EOF
if [ -z "$PKG" ]; then echo "LSPOSED_PACKAGE_NOT_FOUND"; exit 0; fi
CLI="/data/adb/lspd/bin/cli"
if [ ! -x "$CLI" ]; then echo "LSPOSED_CLI_MISSING"; exit 0; fi
MODULE_RESULT=$("$CLI" modules set -e "$PKG" 2>&1)
if [ $? -ne 0 ]; then
  echo "$MODULE_RESULT"
  echo "LSPOSED_CLI_DISABLED"
  exit 0
fi
SCOPE_RESULT=$("$CLI" scope set -s "$PKG" com.android.systemui/0 2>&1)
if [ $? -ne 0 ]; then
  echo "$SCOPE_RESULT"
  echo "LSPOSED_CLI_DISABLED"
  exit 0
fi
echo "LSPOSED_ACTIVATED"
echo "LSPOSED_PACKAGE=$PKG"`,n=await d(t);if(n.errno!==0||/APK_NOT_FOUND|Failure/i.test(n.stdout+n.stderr))throw new Error(n.stderr||n.stdout||"APK installation failed");return n.stdout.includes("LSPOSED_PACKAGE_NOT_FOUND")?"package-not-found":n.stdout.includes("LSPOSED_CLI_MISSING")?"cli-missing":n.stdout.includes("LSPOSED_CLI_DISABLED")?"cli-disabled":"activated"}async function G(e,t){const n=`${D}
mkdir -p "$MODDIR/assets/${e.folderName}"
echo "${e.filename}" > "$MODDIR/assets/${e.folderName}/.selected"
${t?`touch "$MODDIR/assets/${e.folderName}/.on"`:`rm -f "$MODDIR/assets/${e.folderName}/.on"`}`,s=await d(n);if(s.errno!==0)throw new Error(s.stderr||"Failed to save selection")}async function oe(e,t,n,s){const i=n[e],o=s[e].find(c=>c.id===i.selectedId)||s[e][0];if(!o)throw new Error("No APKs found in this category");const a=t?await W(o):"activated";await G(o,t);const r={...n,[e]:{...i,enabled:t,selectedId:o.id,selectedName:o.name,selectedFilename:o.filename}};return t&&await U(),{success:!0,updatedStates:r,activationStatus:a}}async function ae(e,t,n){const s=await W(e);await G(e,!0);const i={...t,[e.category]:{...t[e.category],enabled:!0,selectedId:e.id,selectedName:e.name,selectedFilename:e.filename}};return await U(),{success:!0,updatedStates:i,activationStatus:s}}async function re(){if(!y())return console.log("[OneUFy Mock] Uninstall all styles"),{removed:0,failed:0};const e=`${D}
TMP="/data/local/tmp/oneufy_uninstall.$$"
: > "$TMP"
for DIR in IconPack Wifi Signal; do
  find "$MODDIR/assets/$DIR" -maxdepth 1 -type f -iname '*.apk' -print 2>/dev/null | while IFS= read -r APK; do
    HASH=$(sha256sum "$APK" 2>/dev/null | awk '{print $1}')
    [ -z "$HASH" ] && continue
    pm list packages -f 2>/dev/null | while IFS= read -r ENTRY; do
      INSTALLED=$(printf '%s' "$ENTRY" | sed -n 's/^package:(.*)=.*$/\\1/p')
      PKG=$(printf '%s' "$ENTRY" | sed -n 's/^package:.*=//p')
      [ -z "$PKG" ] && continue
      INSTALLED_HASH=$(sha256sum "$INSTALLED" 2>/dev/null | awk '{print $1}')
      [ "$HASH" = "$INSTALLED_HASH" ] && printf '%s\\n' "$PKG" >> "$TMP"
    done
  done
done
REMOVED=0
FAILED=0
sort -u "$TMP" 2>/dev/null | while IFS= read -r PKG; do
  [ -z "$PKG" ] && continue
  if pm uninstall "$PKG" >/dev/null 2>&1; then echo "REMOVED=$PKG"; else echo "FAILED=$PKG"; fi
done
rm -f "$TMP"
for DIR in IconPack Wifi Signal; do rm -f "$MODDIR/assets/$DIR/.on" "$MODDIR/assets/$DIR/.selected"; done`,t=await d(e);if(t.errno!==0)throw new Error(t.stderr||"Cleanup command failed");const n=t.stdout.split(`
`).filter(i=>i.startsWith("REMOVED=")).length,s=t.stdout.split(`
`).filter(i=>i.startsWith("FAILED=")).length;return await U(),{removed:n,failed:s}}const H=()=>({icons:{category:"icons",enabled:!1,selectedId:null,selectedName:null,selectedFilename:null,itemCount:0},wifi:{category:"wifi",enabled:!1,selectedId:null,selectedName:null,selectedFilename:null,itemCount:0},signal:{category:"signal",enabled:!1,selectedId:null,selectedName:null,selectedFilename:null,itemCount:0}}),R={icons:"Icon Pack",wifi:"Wi-Fi",signal:"Signal"},K={icons:"✦",wifi:"⌁",signal:"▥"},F=document.getElementById("root");let p=null,v={icons:[],wifi:[],signal:[]},g=H(),l=!0,P=!0,A={icons:!0,wifi:!1,signal:!1},w=null,x=0;function u(e){return String(e??"").replace(/[&<>'"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"})[t]||t)}function V(e){return e==="activated"?"LSPosed enabled with com.android.systemui scope.":e==="cli-missing"?"LSPosed CLI was not found. Enable the app and scope manually in LSPosed Manager.":e==="cli-disabled"?"Enable LSPosed CLI once in Manager Settings, then select this app again.":"The package could not be identified. Enable it and set SystemUI scope manually in LSPosed Manager."}function m(e,t,n="info"){w={title:e,message:t,kind:n},window.clearTimeout(x),x=window.setTimeout(()=>{w=null,f()},5200),f()}function le(e,t){const n=g[e],s=v[e]||[],i=A[e],o=s.length?s.map(a=>`
    <button class="app-card ${n.selectedId===a.id?"selected":""}" data-action="select" data-id="${u(a.id)}" data-category="${e}" ${l?"disabled":""}>
      <span class="app-glyph">${K[e]}</span><span class="app-name">${u(a.name)}</span>
      <small>${u(a.filename)}</small>${n.selectedId===a.id?"<i>✓</i>":""}
    </button>`).join(""):`<p class="empty">No APKs found in <code>/assets/${u(t)}</code>.</p>`;return`<section class="style-section ${n.enabled?"active":""}">
    <button class="section-head" data-action="expand" data-category="${e}">
      <span class="section-glyph">${K[e]}</span><span class="section-copy"><b>${R[e]}</b><small>${u(n.enabled?n.selectedName:`${s.length} available apps`)}</small></span><span class="chevron">${i?"−":"+"}</span>
    </button>
    ${i?`<div class="section-body"><div class="app-grid">${o}</div>
      <label class="switch-row"><span>Enable ${R[e]}</span>
        <input type="checkbox" data-action="toggle" data-category="${e}" ${n.enabled?"checked":""} ${l||!s.length?"disabled":""}/><span class="switch"></span>
      </label></div>`:""}
  </section>`}function f(){const e=b.filter(s=>{var i;return(i=g[s.category])==null?void 0:i.enabled}).length,t=b.map(s=>le(s.category,s.folderName)).join(""),n=w?`<div class="notice ${u(w.kind)}"><b>${u(w.title)}</b><span>${u(w.message)}</span></div>`:"";F.innerHTML=`<main class="app-shell">
    <header class="topbar"><div class="brand"><div class="brand-mark">O</div><div><strong>One<span>UFy</span></strong><small>Status Customizer</small></div></div>
      <div class="actions"><button class="round danger" data-action="cleanup" ${l?"disabled":""} title="Uninstall all OneUFy LSPosed apps">⌫</button>
        <button class="round" data-action="reboot" ${l?"disabled":""} title="Restart SystemUI">↻</button>
        <button class="round" data-action="theme" title="Toggle theme">${P?"☼":"☾"}</button></div></header>
    <section class="status-card ${l?"loading":""}"><div><span class="status-dot"></span><div><h1>${l?"Working…":"OneUI Customizer Ready"}</h1><p>${l?"Reading assets or applying changes":`${e} of ${b.length} styles active`}</p></div></div>
      ${p?`<div class="device-line"><span>${u(p.model)}</span><span>${u(p.oneUiVersion)}</span><span>${u(p.androidVersion)}</span><span>${u(p.rootBackend)}</span></div>`:""}</section>
    <div class="intro"><div><h2>LSPosed styles</h2><p>Choose a style to install and apply it to SystemUI.</p></div><span class="order">Icon Pack · Wi-Fi · Signal</span></div>
    <div class="sections">${t}</div>
    <footer><span>OneUFy ${u((p==null?void 0:p.moduleVersion)||"v1.0.0")}</span><span>${y()?"Root connected":"Preview mode"}</span></footer>
    ${n}</main>`}async function ce(){l=!0,f();try{p=await ne(),v=await se(!0),g=await ie(v)}catch(e){console.error("[OneUFy] Initialization failed",e),m("Load failed","Could not read OneUFy assets or device state.","error")}finally{l=!1,f()}}async function de(e){l=!0,f();try{const t=await ae(e,g,v);g=t.updatedStates;const n=t.activationStatus==="activated";m(n?"Activated":"Installed",`Installed ${e.name}. ${V(t.activationStatus)}`,n?"success":"warning")}catch(t){console.error("[OneUFy] Select failed",t),m("Installation failed","The selected APK could not be installed.","error")}finally{l=!1,f()}}async function ue(e,t){l=!0,f();try{const n=await oe(e,t,g,v);if(g=n.updatedStates,t){const s=n.activationStatus==="activated";m(s?"Activated":"Installed",V(n.activationStatus),s?"success":"warning")}else m("Disabled",`${R[e]} style disabled.`)}catch(n){console.error("[OneUFy] Toggle failed",n),m("Action failed","Could not update this LSPosed style.","error")}finally{l=!1,f()}}async function fe(){if(window.confirm("Uninstall every OneUFy LSPosed style app and clear all saved selections?")){l=!0,f();try{const e=await re();g=H(),m("Cleanup complete",`${e.removed} app${e.removed===1?"":"s"} removed${e.failed?`; ${e.failed} failed`:""}.`,e.failed?"warning":"success")}catch(e){console.error("[OneUFy] Cleanup failed",e),m("Cleanup failed","Could not finish uninstalling the style apps.","error")}finally{l=!1,f()}}}F.addEventListener("click",e=>{const t=e.target.closest("[data-action]");if(!t)return;const n=t.dataset.action;if(n==="expand"){const s=t.dataset.category;A[s]=!A[s],f()}else if(n==="theme")P=!P,document.documentElement.dataset.theme=P?"dark":"light",f();else if(n==="reboot"&&!l)ee();else if(n==="cleanup"&&!l)fe();else if(n==="select"&&!l){const s=t.dataset.category,i=v[s].find(o=>o.id===t.dataset.id);i&&de(i)}});F.addEventListener("change",e=>{const t=e.target;t.dataset.action==="toggle"&&!l&&ue(t.dataset.category,t.checked)});J();document.documentElement.dataset.theme="dark";f();ce();
