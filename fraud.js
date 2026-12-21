const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// theme + mode (consistent with homepage, persisted)
const root=document.documentElement;
if(localStorage.theme)root.dataset.theme=localStorage.theme;
$('#theme').onclick=()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light';localStorage.theme=root.dataset.theme};
const modes={explore:'Explore mode: simple words first, technical proof one click deeper.',recruiter:'Recruiter mode: live demo, real ULB PR-AUC 0.752, public code, 27 tests.',engineer:'Engineer mode: causal velocity features, time split, cost thresholds 0.446/0.837, failure lab below.'};
const modeSel=$('#mode');modeSel.value=localStorage.mode||'explore';
const setMode=()=>{$$('[data-mode-text]').forEach(e=>e.textContent=modes[modeSel.value]);localStorage.mode=modeSel.value};
modeSel.onchange=setMode;setMode();

// Recorded model results: actual local model run 2026-12-21 (scripts/demo.py)
const SCEN={
normal:{amount:42.50,merchant:'groceries',device:'Recognised',country:'IN (home)',channel:'card_present',age:'1,400 days',activity:'Normal',score:0.000564,decision:'APPROVE',factors:['No risk factors triggered'],latency:'Recorded latency 25.8 ms (local, single run — not a load test).'},
takeover:{amount:1250,merchant:'crypto',device:'Unrecognised',country:'US (home: IN)',channel:'online',age:'1,400 days',activity:'Amount 29.4× recent median, 2:40am',score:0.997948,decision:'BLOCK',factors:['Transaction country differs from account home country','Unrecognised device','Amount is 29.4× the account recent median','Transaction at an unusual hour (23:00–05:00)','High-risk merchant category (crypto)'],latency:'Recorded latency 9.6 ms (local, single run — not a load test).'},
burst:{amount:1.99,merchant:'online_services',device:'Unrecognised',country:'GB (home: IN)',channel:'online',age:'1,400 days',activity:'5 attempts, 1 minute apart',score:0.998,decision:'BLOCK',factors:['Repeated small payments (card-testing pattern)','Unrecognised device','Country differs from home','Scores across attempts: 0.998, 0.999, 0.999, 0.999, 0.999'],latency:'Recorded from streaming replay in scripts/demo.py.'}};
function showScenario(k){
 const s=SCEN[k];
 $('#f-amount').value=s.amount;$('#f-merchant').value=s.merchant;$('#f-device').value=s.device;
 $('#f-country').value=s.country;$('#f-channel').value=s.channel;$('#f-age').value=s.age;$('#f-activity').value=s.activity;
 const d=$('#decision');d.textContent=s.decision;d.className='decision'+(s.decision==='BLOCK'?' block':s.decision==='REVIEW'?' review':'');
 $('#score').textContent=s.score.toFixed(3);
 $('#meter-fill').style.left=`calc(${(s.score*100).toFixed(1)}% - 3px)`;
 $('#factors').innerHTML=s.factors.map(f=>`<li>${f}</li>`).join('');
 $('#latency').textContent=s.latency;
 $('#card-status').textContent=s.decision.toLowerCase()+' · '+s.score.toFixed(3);
 $$('[data-scenario]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scenario===k));
}
$$('[data-scenario]').forEach(b=>b.onclick=()=>showScenario(b.dataset.scenario));
$('#reset-demo').onclick=()=>showScenario('normal');
$('#demo-form').onsubmit=e=>e.preventDefault();
showScenario('normal');

// Illustrative simulation (labelled, not the model)
function sim(){
 const amt=+$('#s-amount').value,vel=+$('#s-velocity').value;
 $('#s-amount-v').textContent=amt;$('#s-velocity-v').textContent=vel;
 let s=0.03+Math.min(.25,amt/8000)+Math.min(.45,vel*0.045)+($('#s-device').checked?.14:0)+($('#s-country').checked?.14:0)+($('#s-night').checked?.08:0);
 s=Math.min(.99,s);
 const d=s>=0.837?'BLOCK':s>=0.446?'REVIEW':'APPROVE';
 const el=$('#sim-decision');el.textContent=d;el.className='decision sim'+(d==='BLOCK'?' block':d==='REVIEW'?' review':'');
 $('#sim-score').textContent=s.toFixed(2);$('#sim-fill').style.left=`calc(${(s*100).toFixed(1)}% - 3px)`;
}
['s-amount','s-velocity','s-device','s-country','s-night'].forEach(id=>$('#'+id).addEventListener('input',sim));sim();

// Explanation levels
const EX={
simple:'<h3>Simple</h3><p>The system looks at how unusual a payment is — new device, foreign country, strange hour, sudden burst — and combines the clues. One clue alone is fine. Many clues together means block. Middle ground goes to a human reviewer.</p>',
technical:'<h3>Technical</h3><p>HistGradientBoosting over causal velocity features (txn counts and amount sums over 1h/24h, amount ratio to median, device/country mismatch, merchant risk, hour). Class-weighted for 0.8% synthetic prevalence. Review threshold 0.446 chosen on validation by business cost; block 0.837 at ≥90% validation precision. Same methodology benchmarked on real ULB data: PR-AUC 0.752.</p>',
advanced:'<h3>Advanced</h3><p>Scores are uncalibrated ranking scores from a class-weighted model — do not read 0.998 as “99.8% probability of fraud”. Real-data test has only 75 frauds, so precision/recall differences vs logistic regression are within noise. PCA-anonymised V1–V28 prevent velocity/geo features on ULB, which partly explains the synthetic→real PR-AUC drop. Production would need calibration, drift monitoring, chargeback-delay handling and review-capacity optimisation.</p>'};
function showLevel(k){$('#explain').innerHTML=EX[k];$$('[data-level]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.level===k))}
$$('[data-level]').forEach(b=>b.onclick=()=>showLevel(b.dataset.level));showLevel('simple');

// Chart (verified metrics only)
const CH={
real:{note:'Real ULB test (56,962 txns, 75 fraud): HistGB PR-AUC 0.752, precision 84.6%, recall 73.3%. Logistic regression: 0.747 / 50.4% / 80.0%.',rows:[['PR-AUC',75.2,'0.752'],['Precision',84.6,'84.6%'],['Recall',73.3,'73.3%']]},
synthetic:{note:'Synthetic test (16,000 txns, 99 fraud): PR-AUC 0.962, precision 76.6%, recall 96.0%. Cleaner authored patterns — do not expect this in production.',rows:[['PR-AUC',96.2,'0.962'],['Precision',76.6,'76.6%'],['Recall',96.0,'96.0%']]}};
function showChart(k){const c=CH[k];$('#chart').innerHTML=c.rows.map(r=>`<div class="bar-row"><span>${r[0]}</span><div class="bar-track"><div class="bar" style="width:${r[1]}%"></div></div><b class="metric">${r[2]}</b></div>`).join('');$('#chart-note').textContent=c.note;$$('[data-chart]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.chart===k))}
$$('[data-chart]').forEach(b=>b.onclick=()=>showChart(b.dataset.chart));showChart('real');
